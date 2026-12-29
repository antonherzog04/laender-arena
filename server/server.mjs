// Liefert das Spiel aus und leitet echte TikTok-Geschenke per WebSocket weiter.
// Start: TIKTOK_USER=deinname npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent, RouteConfig } from 'tiktok-live-connector';
import { GiftCounter, shortList, userName, userPic } from './bridge.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), USER = (process.env.TIKTOK_USER ?? '').trim().replace(/^@/, '');
const PORT = Number(process.env.PORT) || 8080, BOOT = randomUUID();
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };

const http = createServer(async (req, res) => {
  const end = (code, body = '', type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': type === 'audio/mpeg' || type === 'font/woff2' ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff' }); res.end(req.method === 'HEAD' ? undefined : body); };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/health') return end(200, 'ok');
    if (path === '/') path = '/index.html'; if (path === '/snake') path = '/snake.html';
    // Nur die Dateien des Spiels, nichts vom Server
    const file = normalize(path); if (file !== path || !(path === '/index.html' || path === '/snake.html' || path === '/style.css' || /^\/(js|vendor|music)\/[\w.-]+$/.test(path)) || !TYPES[extname(path)]) return end(404, 'Nicht gefunden');
    let body = await readFile(join(ROOT, file.split(sep).join('/')));
    // Diese Zeile sagt dem Spiel, dass es eine Verbindung gibt
    if (extname(path) === '.html') body = body.toString().replace('</head>', '<script>window.LIVE = true;</script></head>');
    end(200, body, TYPES[extname(path)]);
  } catch (e) { end(e.code === 'ENOENT' ? 404 : e instanceof URIError || e instanceof TypeError ? 400 : 500); }
});

// ---- Spielfenster ----
const wss = new WebSocketServer({ server: http, path: '/live', maxPayload: 1024 });
let status = { state: USER ? 'wartet' : 'kein-name', user: USER }, gifts = [], likes = null, seq = 0; const recent = [];
const send = (ws, type, data) => ws.readyState === 1 && ws.send(JSON.stringify({ type, data }));
const keep = (type, data) => { recent.push({ type, data }); if (recent.length > 500) recent.shift(); all(type, data); };
const all = (type, data) => wss.clients.forEach(ws => send(ws, type, data));
const setStatus = (state, info) => { if (status.state !== state) console.log('TikTok:', state, info ?? ''); status = { state, user: USER }; all('status', status); };
wss.on('connection', (ws, req) => {
  if (wss.clients.size > 20) return ws.close(1013);
  const q = new URL(req.url, 'http://x').searchParams, since = q.get('boot') === BOOT ? Number(q.get('since')) || 0 : seq;
  ws.alive = true; ws.on('message', () => { ws.alive = true; }).on('error', () => {});
  send(ws, 'hello', { boot: BOOT, seq: since }); send(ws, 'status', status); if (gifts.length) send(ws, 'gifts', gifts);
  recent.filter(r => r.data.seq > since).forEach(r => send(ws, r.type, r.data)); if (likes) send(ws, 'likes', likes); // nach einem Funkloch nachliefern
  wake();
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; }), 70000);

// ---- TikTok ---- (nur verbunden, solange ein Spiel offen ist)
const counter = new GiftCounter(); let running = false, skip = null;
const pause = ms => new Promise(r => { const t = setTimeout(r, ms); skip = () => { clearTimeout(t); r(); }; });
function wake() { if (!USER) return; if (!running) { running = true; loop().finally(() => { running = false; if (wss.clients.size) wake(); }); } else if (status.state !== 'verbunden') skip?.(); }
async function loop() {
  let wait = 10000;
  while (wss.clients.size) {
    const began = Date.now(), why = await session();
    if (Date.now() - began > 60000) wait = 5000;
    if (!wss.clients.size) break;
    setStatus(why); await pause(wait); wait = Math.min(60000, wait * 1.5);
  }
  setStatus('wartet');
}
// Fragt zuerst TikTok selbst. Der Signaturdienst (begrenzte Abfragen) kommt nur dran, wenn das nicht reicht.
// "user_not_found" kommt auch bei Accounts, die noch nie live waren. Jede fünfte Prüfung fragt deshalb alle Quellen.
let checks = 0;
async function notLive(c) {
  try {
    const r = await RouteConfig.fetchRoomInfoFromApiLive({ webClient: c.webClient, uniqueId: USER }), s = r?.data?.liveRoom?.status;
    if (s !== undefined) return s === 4 ? 'offline' : null;
  } catch (e) { if (/user_not_found/.test(e?.message) && ++checks % 5) return 'nie-live'; }
  try { return await c.fetchIsLive() ? null : 'offline'; } catch (e) { if (/user_not_found/.test(e?.message)) return 'nie-live'; throw e; }
}
async function session() {
  const c = new TikTokLiveConnection(USER, { processInitialData: false, ...(process.env.EULER_API_KEY && { apiKey: process.env.EULER_API_KEY }) });
  let done, idle = 0; const over = new Promise(r => { done = r; });
  c.on(ControlEvent.ERROR, e => console.error('TikTok-Fehler:', e?.info ?? e?.message ?? e));
  c.on(ControlEvent.DISCONNECTED, () => done('getrennt'));
  c.on(WebcastEvent.STREAM_END, () => done('offline'));
  c.on(WebcastEvent.CHAT, d => all('chat', { user: userName(d.user), text: String(d.content ?? '').slice(0, 200), pic: userPic(d.user) }));
  c.on(WebcastEvent.FOLLOW, d => { if (d.user?.id) keep('follow', { seq: ++seq, user: userName(d.user), id: String(d.user.id), pic: userPic(d.user) }); });
  let sent = 0; c.on(WebcastEvent.LIKE, d => { // höchstens zweimal pro Sekunde weitergeben
    const total = Number(d.total) || 0, room = String(c.roomId); if (!total || (likes?.room === room && total <= likes.total)) return;
    likes = { total, room }; if (sent) return; sent = setTimeout(() => { sent = 0; all('likes', likes); }, 500);
  });
  const taps = new Map(); let flush = 0; c.on(WebcastEvent.LIKE, d => { // Likes je Zuschauer, gesammelt einmal pro Sekunde
    const n = Number(d.count) || 0, u = userName(d.user); if (!n || !d.user?.id || (taps.size >= 300 && !taps.has(u))) return;
    taps.set(u, { count: (taps.get(u)?.count ?? 0) + n, pic: userPic(d.user) }); flush ||= setTimeout(() => { flush = 0; all('taps', [...taps].map(([user, t]) => ({ user, ...t }))); taps.clear(); }, 1000);
  });
  let greeted = 0; c.on(WebcastEvent.MEMBER, d => { if (!d.user?.id || !d.user.nickname || Date.now() - greeted < 1000) return; greeted = Date.now(); all('welcome', { user: userName(d.user), pic: userPic(d.user) }); });
  c.on(WebcastEvent.GIFT, d => {
    const count = counter.count(d); if (!count) return;
    const known = gifts.find(g => g.id === String(d.giftId)), g = { seq: ++seq, user: userName(d.user), gift: known?.name ?? d.gift?.name ?? '', coins: known?.coins ?? (Number(d.gift?.diamondCount) || 0), count, pic: userPic(d.user) };
    if (!g.gift) return console.error('Geschenk ohne Namen:', d.giftId);
    keep('gift', g);
  });
  const watch = setInterval(() => { idle = wss.clients.size ? 0 : idle + 1; if (idle > 11) done('wartet'); }, 10000); // 2 Minuten ohne Spiel
  try {
    const off = await notLive(c); if (off) return off;
    await c.connect(); setStatus('verbunden');
    c.fetchAvailableGifts().then(l => { const s = shortList(l); if (s.length) all('gifts', gifts = s); }).catch(e => console.error('Geschenkliste:', e.message));
    return await over;
  } catch (e) { console.error('Verbindung:', e?.message ?? e); return 'fehler'; } finally { clearInterval(watch); await c.disconnect().catch(() => {}); }
}

http.listen(PORT, () => console.log(`Spiel läuft auf Port ${PORT}${USER ? `, TikTok-Name: ${USER}` : '. TIKTOK_USER fehlt noch.'}`));
