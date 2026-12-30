// Zeichnet das Spiel auf eine Leinwand (1080 × 1920). Kennt keine Regeln.
{
  const INK = '#2b1236', S = 56, Q = S / 84, W = 46, PER = 98, SK = 1, X0 = 36, Y0 = 452, BAR = 168, HEAD = '"Lilita One", "Arial Black", sans-serif', TEXT = '800 34px Nunito, Arial, sans-serif', fmt = n => n.toLocaleString('de-DE');
  const mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3;
  globalThis.SnakeView = class {
    constructor(bus, engine, canvas) {
      this.e = engine; this.cfg = engine.cfg; this.cv = canvas; this.c = canvas.getContext('2d'); this.faces = new Map(); this.pics = new Map(); this.bits = []; this.floats = []; this.log = []; this.shake = 0; this.t = 0; this.dir = 0; this.say('Wie lang wird die Schlange?');
      this.fit(); addEventListener('resize', () => this.fit());
      this.bg = this.board(); this.tipAt = -1e9; this.tipNext = this.cfg.tapTip.everyMs / 2; bus.on('taps', () => { this.tipNext = Math.max(this.tipNext, this.t + 25000); });
      bus.on('snake:item', d => { if (d.user) this.face(d); this.born ??= new Map(); this.born.set(d.cell, this.t); })
        .on('snake:gift', d => { (this.pops ??= {})[d.kind + d.tier] = this.t; this.say(`${this.nick(d.user)} schickt ${this.what(d.kind, d.total, d.tier)}`, d); this.thanks = { ...d, at: this.t }; })
        .on('snake:free', d => { if (d.kind === 'chat') (this.pops ??= {})['chat' + d.item] = this.t; this.say(d.kind === 'follow' ? `${this.nick(d.user)} ist neu dabei und bringt Äpfel` : `${this.nick(d.user)} bringt ${d.item === 'bombe' ? 'eine Bombe' : this.what('apfel', d.count)}`, d); })
        .on('chat', d => { const text = Conf.chatText(this.cfg, d.text); if (text) this.note({ ...d, text }); })
        .on('taps', l => l.forEach(d => this.likes(d)))
        .on('welcome', d => this.note({ ...d, kind: 'join', text: 'ist da' }))
        .on('follow', d => this.note({ ...d, kind: 'follow', text: 'folgt jetzt' }))
        .on('snake:gift', d => { const old = this.log.find(l => l.gift === d.gift && l.user === d.user && this.t - l.at < 12000); if (old) { old.n += d.count; old.at = this.t; old.text = `${fmt(old.n)}×`; old.rows = null; } else this.note({ user: d.user, pic: d.pic, kind: d.kind, gift: d.gift, n: d.count, text: `${fmt(d.count)}×` }); })
        .on('snake:wave', () => this.say('Neue Äpfel sind da!'))
        .on('snake:eat', d => { const [x, y] = this.at(d.cell); this.gulp = this.t; this.bulges ??= []; if (this.t - (this.bulges.at(-1) ?? -1e9) > 260) this.bulges.push(this.t); this.spray(x, y, d.value > 5 ? 26 : 8, ['#ff4d5e', '#ffd84a', '#8fe36b']); if (this.t - (this.bubble?.at ?? -1e9) > 5000 && Math.random() < 0.3) this.talk(['Lecker!', 'Mjam!', 'Mehr davon!'][Math.random() * 3 | 0]); })
        .on('snake:boom', d => this.onBoom(d)).on('snake:start', () => { this.fin = null; }).on('snake:end', d => { this.fin = d; this.finAt = this.t; if (d.winner === 'apfel') for (let i = 0; i < 90; i++) this.bit(Math.random() * 1080, Y0 - 60, (Math.random() - 0.5) * 200, 200 + Math.random() * 500, 2600, ['#ff4d5e', '#ffd84a', '#8fe36b', '#5bd6ff'][i % 4], 16); });
    }
    // Hochkant-Tablets: Kopfzeile und Feld liegen in den oberen drei Vierteln. Darunter bleibt Platz für den Chat von TikTok,
    // der dort alles verdeckt. Unser Chatfenster steht deshalb über dem Feld, Laufzeile und Bestenlisten entfallen. Der Hintergrund füllt die ganze Breite.
    fit() {
      const r = innerWidth / innerHeight; this.tablet = navigator.maxTouchPoints > 1 && r > 0.62 && r < 0.9; const h = this.tablet ? 1838 + BAR : 1920, w = this.tablet ? Math.round(h * r) : 1080; this.top = this.tablet ? 82 - BAR : 0; this.side = (w - 1080) / 2;
      if (this.cv.height !== h || this.cv.width !== w) { this.cv.width = w; this.cv.height = h; }
    }
    nick(u) { return Conf.nick(this.cfg, u); }
    what(kind, n, tier) { return kind === 'bombe' ? (tier === 'gross' ? (n === 1 ? 'eine Riesenbombe' : `${fmt(n)} Riesenbomben`) : `${fmt(n)} ${n === 1 ? 'Bombe' : 'Bomben'}`) : `${fmt(n)} ${n === 1 ? 'Apfel' : 'Äpfel'}`; }
    say(text, who) { this.msg = { text, who: who?.user, at: this.t ?? 0 }; }
    // Chat im Bild: höchstens 8 Einträge im Speicher, die neuesten stehen unten
    note(l) { this.log.push({ ...l, user: this.e.name(l.user), at: this.t }); if (this.log.length > 8) this.log.shift(); }
    // Likes stehen ab dem ersten Herz im Chatfenster, je Zuschauer in einer Zeile gesammelt
    likes(d) {
      const n = Number(d.count) || 0, user = this.e.name(d.user), old = this.log.find(l => l.likes && l.user === user && this.t - l.at < 12000), text = k => `${fmt(k)} ${k === 1 ? 'Like' : 'Likes'}`; if (n <= 0) return;
      if (old) { old.likes += n; old.at = this.t; old.text = text(old.likes); old.rows = null; } else this.note({ user, pic: d.pic, kind: 'follow', likes: n, text: text(n) });
    }
    chat(x, y, w, h) {
      const c = this.c, font = '800 28px Nunito, Arial, sans-serif'; this.rr(c, x, y, w, h, 28, INK); let z = y + h - 12;
      if (!this.log.length) return void this.text('Willkommen im Live!', x + w / 2, y + h / 2, 30, '#e6cdee', { font: 'Nunito, Arial, sans-serif' });
      for (let i = this.log.length - 1; i >= 0; i--) {
        const l = this.log[i], x0 = x + 60, max = w - 74; c.font = font; c.textAlign = 'left'; c.textBaseline = 'middle';
        if (!l.rows) { // einmal umbrechen, höchstens zwei Zeilen
          const cut = (s, m) => { if (c.measureText(s).width <= m) return s; const a = Array.from(s); while (a.length > 1 && c.measureText(a.join('') + '…').width > m) a.pop(); return a.join('').trimEnd() + '…'; };
          l.head = cut(this.nick(l.user), l.kind ? max - 150 : 190); l.dx = c.measureText(l.head).width + 10; const words = l.text.split(' '); let a = ''; while (words.length && c.measureText(a + words[0]).width <= max - l.dx) a += words.shift() + ' '; l.rows = words.length ? [a.trim(), cut(words.join(' '), max)] : [a.trim()];
        }
        const high = l.rows.length === 2 ? 78 : 46; if (z - high < y + 6) break; z -= high; const age = Math.min(1, (this.t - l.at) / 200), bg = { apfel: '#5fa83c', bombe: '#8d1f4a', follow: '#b8366b' }[l.kind];
        if (bg) this.rr(c, x + 7, z + 1, w - 14, high - 3, 20, bg); c.globalAlpha = 0.3 + 0.7 * age; c.drawImage(this.face(l), x + 13, z + 3, 38, 38);
        c.font = font; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = l.kind === 'join' ? '#bfa3cc' : '#ffe14d'; c.fillText(l.head, x0, z + 23); c.fillStyle = l.kind === 'join' ? '#bfa3cc' : '#fff'; l.rows.forEach((r, k) => c.fillText(r, k ? x0 : x0 + l.dx, z + 23 + k * 32));
        if (l.gift) { const def = Conf.findGift(this.cfg, l.gift), src = Conf.liveGift(l.gift)?.data ?? (def && Art.iconUrl(def.icon)), im = src && this.pic(src); if (im?.complete && im.naturalWidth) c.drawImage(im, x0 + l.dx + c.measureText(l.rows[0]).width + 8, z + 3, 38, 38); }
        c.globalAlpha = 1;
      }
    }
    talk(text) { this.bubble = { text, at: this.t }; }
    at(c) { return [X0 + (c % this.cfg.w + 0.5) * S, Y0 + ((c / this.cfg.w | 0) + 0.5) * S]; }

    // Profilbild oder erster Buchstabe, höchstens 200 gleichzeitig im Speicher
    face(o) {
      let f = this.faces.get(o.user);
      if (f) { this.faces.delete(o.user); this.faces.set(o.user, f); } else { this.faces.set(o.user, f = { im: Art.face(null, this.nick(o.user)) }); if (this.faces.size > 200) this.faces.delete(this.faces.keys().next().value); }
      if (o.pic && !f.done && Conf.okUser(this.cfg, o.user)) {
        f.done = true; fetch(o.pic, { referrerPolicy: 'no-referrer' }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(async b => { const u = URL.createObjectURL(b), im = new Image(); try { im.src = u; await im.decode(); } finally { URL.revokeObjectURL(u); } f.im = Art.face(im, o.user); }).catch(() => {});
      }
      return f.im;
    }
    pic(src) { let i = this.pics.get(src); if (!i) { i = new Image(); i.src = src; this.pics.set(src, i); } return i; }

    onBoom(d) {
      const [x, y] = this.at(d.cell), big = d.tier === 'gross'; this.shake = Math.max(this.shake, big ? 34 : 11); this.spray(x, y, big ? 70 : 26, ['#ffd84a', '#ff8a3c', '#ff4d5e', '#fff3c4']); this.rings ??= []; this.rings.push({ x, y, at: this.t, r: big ? 900 : 1.5 * S });
      for (const c of d.lost) { const [a, b] = this.at(c); this.spray(a, b, 5, ['#62a83a', '#2c5f22', '#f0dc8c']); }
      if (!d.dead) { const [a, b] = this.at(this.e.body[0]); this.hurt = this.t; if (d.lost.length) this.float(a, b - 70, `−${fmt(d.lost.length)}`, '#ff9aa5', 1.2); if (this.t - (this.bubble?.at ?? -1e9) > 1500) this.talk('Autsch!'); }
    }
    bit(x, y, vx, vy, life, color, size) { if (this.bits.length < 500) this.bits.push({ x, y, vx, vy, life, max: life, color, size }); }
    spray(x, y, n, colors) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 120 + Math.random() * 420; this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v, 350 + Math.random() * 400, colors[i % colors.length], 9 + Math.random() * 12); } }
    float(x, y, text, color, k = 1) { if (this.floats.length > 14) this.floats.shift(); this.floats.push({ x: Math.min(930, Math.max(150, x)), y: Math.max(Y0 + 40, y), text, color, k, at: this.t }); }

    // ---------- Bausteine ----------
    rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); }
    text(str, x, y, size, color, { max = 1000, align = 'center', line = 0, font = HEAD, cut } = {}) {
      const c = this.c; c.font = `${font === HEAD ? '' : '800 '}${size}px ${font}`; const w = c.measureText(str).width; if (w > max && cut) { let a = Array.from(str); while (a.length > 1 && c.measureText(a.join('') + '…').width > max) a.pop(); str = a.join('').trimEnd() + '…'; } else if (w > max) c.font = `${font === HEAD ? '' : '800 '}${size * max / w}px ${font}`;
      c.textAlign = align; c.textBaseline = 'middle'; if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(str, x, y); } c.fillStyle = color; c.fillText(str, x, y); return Math.min(w, max);
    }
    board() {
      const e = document.createElement('canvas'); e.width = 1080; e.height = 1920; const c = e.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#5b2a68'); g.addColorStop(1, '#371640'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
      const w = this.cfg.w * S, h = this.cfg.h * S; this.rr(c, X0 - 20, Y0 - 20, w + 40, h + 52, 44, INK); this.rr(c, X0 - 14, Y0 - 14, w + 28, h + 28, 38, '#ff9d5c'); this.rr(c, X0 - 4, Y0 - 4, w + 8, h + 8, 28, INK);
      c.save(); c.beginPath(); c.roundRect(X0, Y0, w, h, 24); c.clip(); for (let y = 0; y < this.cfg.h; y++) for (let x = 0; x < this.cfg.w; x++) { c.fillStyle = (x + y) % 2 ? '#fbe9c3' : '#f5dcab'; c.fillRect(X0 + x * S, Y0 + y * S, S, S); } c.restore(); return e;
    }
    apple(x, y, k, tier) {
      const c = this.c, r = 32 * k, [a, b] = { klein: ['#f0384c', '#ff7a80'], mittel: ['#ffb81f', '#ffe680'], gross: ['#b04dff', '#e3b3ff'], like: ['#2196ff', '#a5dcff'] }[tier]; c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -r * 0.6); c.quadraticCurveTo(2, -r * 1.1, r * 0.25, -r * 1.25); c.stroke();
      c.beginPath(); c.moveTo(0, -r * 0.62); c.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.25, -r * 0.6, r, r * 0.2); c.bezierCurveTo(r * 0.8, r * 0.95, r * 0.3, r * 1.1, 0, r * 0.88); c.bezierCurveTo(-r * 0.3, r * 1.1, -r * 0.8, r * 0.95, -r, r * 0.2); c.bezierCurveTo(-r * 1.25, -r * 0.6, -r * 0.6, -r * 1.15, 0, -r * 0.62); c.closePath(); c.stroke(); c.fillStyle = a; c.fill();
      c.beginPath(); c.ellipse(-r * 0.5, -r * 0.25, r * 0.17, r * 0.32, 0.5, 0, 7); c.fillStyle = b; c.fill(); c.beginPath(); c.ellipse(r * 0.45, -r * 1.05, r * 0.34, r * 0.17, -0.5, 0, 7); c.stroke(); c.fillStyle = '#6fce4e'; c.fill(); c.restore();
    }
    bomb(x, y, k, tier) {
      const c = this.c, r = 30 * k; c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round';
      c.beginPath(); c.moveTo(r * 0.5, -r * 0.75); c.quadraticCurveTo(r * 0.8, -r * 1.35, r * 1.2, -r * 1.15); c.lineWidth = 11; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#f2c48a'; c.stroke(); c.strokeStyle = INK; c.lineWidth = 6;
      c.beginPath(); c.arc(0, r * 0.1, r, 0, 7); c.stroke(); c.fillStyle = { klein: '#4a4660', mittel: '#3a3f8f', gross: '#8d1f4a' }[tier]; c.fill(); c.beginPath(); c.ellipse(-r * 0.4, -r * 0.3, r * 0.2, r * 0.32, 0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      const s = 9 * k * (1 + Math.sin(this.t / 40) * 0.35); c.translate(r * 1.2, -r * 1.15); c.rotate(this.t / 120); for (const [q, f] of [[1.7, '#ff7a2e'], [1, '#fff0a0']]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, z = s * q * (i % 2 ? 0.45 : 1); c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } c.closePath(); c.fillStyle = f; c.fill(); } c.restore();
    }

    // ---------- Schlange ----------
    // Haut als vorgezeichneter Streifen (Auflösung SK): einzelne Schuppen, Rautenmuster, runder Schatten
    skin(hurt) {
      const L = PER + S * 9, e = document.createElement('canvas'); e.width = L * SK; e.height = W * SK; const c = e.getContext('2d'); c.scale(SK, SK); c.fillStyle = '#1d4a20'; c.fillRect(0, 0, L, W);
      const step = PER / 14, rows = 9, high = W / rows;
      for (let i = -1; i * step < L + step; i++) for (let r = 0; r <= rows; r++) {
        const x = (i + (r % 2) / 2) * step, y = r * high, v = Math.abs(y / W * 2 - 1), u = ((x % PER) + PER) % PER, d = Math.abs(u - PER / 2) / 27 + v / 0.86, side = Math.hypot(Math.min(u, PER - u) / 13, (v - 0.72) / 0.3);
        const col = d < 0.52 ? '#f0dc8c' : d < 0.72 ? '#d3a94a' : d < 1.02 ? '#1c3a1c' : side < 0.6 ? '#e6cf7a' : side < 1.05 ? '#24491f' : v < 0.35 ? '#7fbf45' : v < 0.7 ? '#62a83a' : '#4c8f33';
        const w = step * 0.62, h = high * 1.02; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.2, y - h, x + w, y); c.quadraticCurveTo(x - w * 0.2, y + h, x - w, y); c.fillStyle = col; c.fill(); c.lineWidth = 0.7; c.strokeStyle = 'rgba(12,32,12,.5)'; c.stroke();
        c.beginPath(); c.ellipse(x - w * 0.1, y - h * 0.22, w * 0.4, h * 0.16, 0, 0, 7); c.fillStyle = 'rgba(255,255,235,.22)'; c.fill();
      }
      const g = c.createLinearGradient(0, 0, 0, W); for (const [o, f] of [[0, 'rgba(6,22,8,.85)'], [0.14, 'rgba(6,22,8,.42)'], [0.34, 'rgba(6,22,8,0)'], [0.42, 'rgba(255,255,225,.26)'], [0.5, 'rgba(255,255,225,.3)'], [0.58, 'rgba(255,255,225,.12)'], [0.7, 'rgba(6,22,8,.06)'], [0.87, 'rgba(6,22,8,.46)'], [1, 'rgba(6,22,8,.88)']]) g.addColorStop(o, f); c.fillStyle = g; c.fillRect(0, 0, L, W);
      c.fillStyle = '#12260f'; c.fillRect(0, 0, L, 2); c.fillRect(0, W - 2, L, 2); if (hurt) { c.fillStyle = 'rgba(255,60,60,.5)'; c.fillRect(0, 0, L, W); } return e;
    }
    // Ganze Kurven einmal vorzeichnen (je Musterstelle und Richtung) und danach nur noch als ein Bild setzen
    bend(im, phase, m) {
      const key = `${phase}|${m}`; im.bends ??= new Map(); let e = im.bends.get(key); if (e) return e;
      e = document.createElement('canvas'); e.width = e.height = 58; const c = e.getContext('2d'), d = S / 2, k = 12, l = d * Math.PI / 2 / k, long = l * (1 + W / 2 / d) + 1;
      for (let j = 0; j < k; j++) { const t = (j + 0.5) / k * Math.PI / 2, u = Math.cos(t), v = Math.sin(t); c.setTransform(u, m * v, -m * v, u, 2 + v * d, (m > 0 ? 26 : 32) + m * (1 - u) * d); c.drawImage(im, (phase + j * l) % PER * SK, 0, long * SK, W * SK, -long / 2, -W / 2, long, W); }
      im.bends.set(key, e); return e;
    }
    // Körper als Kette aus geraden Stücken und Viertelkreisen; Schwanz, Hals und Schluckbeule ändern die Breite
    snake(p) {
      const e = this.e, c = this.c, n = e.body.length, move = (b, i) => { const [x, y] = this.at(b), [a, d] = this.at(e.prev[i] ?? b); return [mix(a, x, p), mix(d, y, p)]; }, hurt = this.t - (this.hurt ?? -1e9) < 350;
      this.skins ??= [this.skin(false), this.skin(true)]; const im = this.skins[+hurt], pts = [];
      for (const q of [move(e.body[0], 0), ...e.body.slice(1).map(b => this.at(b)), move(e.body[n - 1], n - 1)]) if (!pts.length || Math.hypot(q[0] - pts.at(-1)[0], q[1] - pts.at(-1)[1]) > 0.5) pts.push(q);
      const segs = pts.slice(1).map((q, i) => { const [x, y] = pts[i], l = Math.hypot(q[0] - x, q[1] - y); return { x, y, l, a: (q[0] - x) / l, b: (q[1] - y) / l }; }), last = segs.length - 1;
      const cut = segs.map((g, i) => { const o = segs[i - 1]; return !o || Math.abs(o.a * g.a + o.b * g.b) > 0.5 ? 0 : Math.min(S / 2, o.l * (i === 1 ? 1 : 0.5), g.l * (i === last ? 1 : 0.5)); });
      const total = segs.reduce((t, g) => t + g.l, 0) - cut.reduce((t, d) => t + d * (2 - Math.PI / 2), 0), tail = Math.min(S * 3, total * 0.65);
      this.bulges = (this.bulges ?? []).filter(t => this.t - t < 1100); const lumps = this.bulges.map(t => (this.t - t) / 1100 * Math.min(total, S * 9));
      const wide = s => { let w = Math.min(1, 0.76 + 0.24 * s / S) * (s > total - tail ? 0.08 + 0.92 * Math.sin(Math.max(0, total - s) / tail * Math.PI / 2) : 1); for (const b of lumps) w *= 1 + 0.2 * Math.exp(-(((s - b) / 24) ** 2)) * (1 - b / (S * 9.5)); return w; };
      const calm = (s, l) => s > S && s + l < total - tail && lumps.every(b => s > b + 55 || s + l < b - 55), slabs = [], floor = [];
      let s = 0; const run = (x, y, a, b, l) => { if (l < 0.05) return; const k = calm(s, l) ? 1 : Math.ceil(l / 9), q = l / k; const z = slabs.at(-1); if (k === 1 && z?.[7] && z[2] === a && z[3] === b && z[5] + l < S * 8) { z[0] += a * l / 2; z[1] += b * l / 2; z[5] += l; z[6] += l; s += l; return; } for (let i = 0; i < k; i++, s += q) slabs.push([x + a * (i + 0.5) * q, y + b * (i + 0.5) * q, a, b, s, q, q + 1.4, k === 1]); };
      segs.forEach((g, i) => {
        const d = cut[i], o = segs[i - 1];
        if (d === S / 2 && calm(s, d * Math.PI / 2)) {
          const l = d * Math.PI / 2, m = Math.sign(o.a * g.b - o.b * g.a), x = g.x - o.a * d, y = g.y - o.b * d, mid = f => { const t = f * Math.PI / 2, u = Math.sin(t) * d, v = (1 - Math.cos(t)) * d; return [x + o.a * u + g.a * v, y + o.b * u + g.b * v]; };
          slabs.push([x, y, o.a, o.b, s, l, 0, false, m, mid]); floor.push([x, y, s], [...mid(0.5), s + l / 2], [...mid(1), s + l]); s += l;
        } else if (d > 0.05) { const l = d * Math.PI / 2, k = Math.max(2, Math.ceil(l / 7.4)), mx = g.x - o.a * d + g.a * d, my = g.y - o.b * d + g.b * d; for (let j = 0; j < k; j++, s += l / k) { const t = (j + 0.5) / k * Math.PI / 2, u = Math.cos(t), v = Math.sin(t); slabs.push([mx + (o.a * v - g.a * u) * d, my + (o.b * v - g.b * u) * d, o.a * u + g.a * v, o.b * u + g.b * v, s, l / k, Math.min(S, l / k * (1 + W / 2 / d) + 1)]); } }
        floor.push([g.x + g.a * d, g.y + g.b * d, s]); run(g.x + g.a * d, g.y + g.b * d, g.a, g.b, g.l - d - (cut[i + 1] ?? 0));
      });
      // Weicher Schatten auf dem Boden, dann die Haut vom Schwanz zum Kopf
      c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (const [x, y, q] of floor) if (q < total - tail * 0.45) c.lineTo(x + 4, y + 9); c.lineWidth = W * 0.9; c.strokeStyle = 'rgba(60,30,10,.24)'; c.stroke();
      const m = c.getTransform(); for (let i = slabs.length - 1; i >= 0; i--) { const [x, y, a, b, q, l, long, , turn] = slabs[i]; if (turn) { c.setTransform(a, b, -b, a, x + m.e, y + m.f); c.drawImage(this.bend(im, Math.floor(q % PER / 2) * 2, turn), -2, turn > 0 ? -26 : -32); continue; } const w = W * wide(q + l / 2), len = long; c.setTransform(a, b, -b, a, x + m.e, y + m.f); c.drawImage(im, (q % PER) * SK, 0, len * SK, W * SK, -len / 2, -w / 2, len, w); } c.setTransform(m);
      // Profilbilder der Helfer: jedes erste und danach jedes dritte Körperteil, damit die Haut sichtbar bleibt
      let same = 0, j = 0; const z = 40;
      for (let i = 1; i * S < total - tail * 0.7; i++) { const o = e.owners[i]; same = o && o.user === e.owners[i - 1]?.user ? same + 1 : 0; if (!o || same % 3) continue; const at = i * S; while (j < slabs.length - 1 && slabs[j][4] + slabs[j][5] < at) j++; const [x, y, a, b, q, l, , , , mid] = slabs[j], m = at - q - l / 2, [u, v] = mid ? mid(Math.min(1, (at - q) / l)) : [x + a * m, y + b * m]; c.drawImage(this.face(o), u - z / 2, v - z / 2, z, z); }
      this.head(...pts[0], hurt);
    }
    head(x, y, hurt) {
      const e = this.e, c = this.c, [ax, ay] = this.at(e.body[0]), [bx, by] = this.at(e.prev[0]), want = Math.atan2(ay - by, ax - bx); let turn = want - this.dir; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.dir += turn * 0.35;
      let scared = false; for (const [k, it] of e.items) if (it.kind === 'bombe' && e.dist(k, e.body[0]) <= 2) scared = true;
      const chew = Math.max(0, 1 - (this.t - (this.gulp ?? -1e9)) / 220), k = 1.06 + chew * 0.12, shape = () => { c.beginPath(); c.moveTo(-30, -15); c.bezierCurveTo(-20, -22, -12, -28, 0, -27); c.bezierCurveTo(16, -26, 26, -17, 36, -12); c.bezierCurveTo(45, -7, 45, 7, 36, 12); c.bezierCurveTo(26, 17, 16, 26, 0, 27); c.bezierCurveTo(-12, 28, -20, 22, -30, 15); c.closePath(); };
      c.save(); c.translate(x + 4, y + 9); c.rotate(this.dir); c.scale(k, k); shape(); c.fillStyle = 'rgba(60,30,10,.24)'; c.fill(); c.restore();
      c.save(); c.translate(x, y); c.rotate(this.dir); c.scale(k, k * (1 + chew * 0.08)); c.lineCap = c.lineJoin = 'round';
      const lick = this.t % 1900; if (lick < 520) { const o = Math.sin(lick / 520 * Math.PI), w = Math.sin(lick / 38) * 5 * o; c.beginPath(); c.moveTo(38, 0); c.quadraticCurveTo(48, 0, 42 + 16 * o, w * 0.5); c.lineTo(42 + 30 * o, w - 6 * o); c.moveTo(42 + 16 * o, w * 0.5); c.lineTo(42 + 30 * o, w + 6 * o); c.lineWidth = 3.4; c.strokeStyle = '#c3123c'; c.stroke(); }
      shape(); const g = c.createLinearGradient(0, -28, 0, 28); for (const [o, f] of [[0, '#2c5f22'], [0.25, '#5fa537'], [0.5, '#93cf55'], [0.75, '#5fa537'], [1, '#2c5f22']]) g.addColorStop(o, f); c.fillStyle = g; c.fill();
      c.save(); shape(); c.clip();
      // Kopfschilde, Nackenzeichnung und dunkler Streifen hinter den Augen
      c.fillStyle = '#1c3a1c'; c.beginPath(); c.moveTo(-34, -9); c.quadraticCurveTo(-8, -13, 8, 0); c.quadraticCurveTo(-8, 13, -34, 9); c.fill(); c.fillStyle = '#e6c766'; c.beginPath(); c.moveTo(-34, -4); c.quadraticCurveTo(-12, -7, -1, 0); c.quadraticCurveTo(-12, 7, -34, 4); c.fill();
      for (const m of [-1, 1]) { c.beginPath(); c.moveTo(12, m * 19); c.quadraticCurveTo(-8, m * 27, -32, m * 17); c.lineWidth = 6; c.strokeStyle = '#1c3a1c'; c.stroke(); c.beginPath(); c.moveTo(42, m * 9); c.quadraticCurveTo(26, m * 21, 10, m * 27); c.lineWidth = 3; c.strokeStyle = '#e9dca0'; c.stroke(); }
      c.lineWidth = 1; c.strokeStyle = 'rgba(14,40,14,.5)'; for (let i = -30; i < 34; i += 7) for (let r = -24; r <= 24; r += 7) { const o = (Math.round((r + 24) / 7) % 2) * 3.5; c.beginPath(); c.arc(i + o, r, 4, 1.9, 4.4); c.stroke(); }
      c.beginPath(); c.ellipse(14, -5, 17, 5, 0.12, 0, 7); c.fillStyle = 'rgba(255,255,235,.24)'; c.fill(); if (hurt) { c.fillStyle = 'rgba(255,60,60,.5)'; c.fillRect(-40, -40, 100, 80); } c.restore();
      shape(); c.lineWidth = 2.4; c.strokeStyle = '#12260f'; c.stroke();
      for (const m of [-1, 1]) {
        c.beginPath(); c.ellipse(36, m * 5, 2.4, 1.6, m * 0.5, 0, 7); c.fillStyle = '#12260f'; c.fill();
        const r = scared ? 9.2 : 8; c.beginPath(); c.arc(16, m * 17, r + 2, 0, 7); c.fillStyle = '#12260f'; c.fill();
        if (this.t % 3400 < 110) { c.beginPath(); c.arc(16, m * 17, r, 0, 7); c.fillStyle = '#5fa537'; c.fill(); continue; }
        const q = c.createRadialGradient(16, m * 17, 1, 16, m * 17, r); q.addColorStop(0, '#ffe36a'); q.addColorStop(1, '#e88a12'); c.beginPath(); c.arc(16, m * 17, r, 0, 7); c.fillStyle = q; c.fill(); c.beginPath(); c.ellipse(17, m * 17, r * 0.78, scared ? 1.6 : 2.7, 0, 0, 7); c.fillStyle = '#120c06'; c.fill(); c.beginPath(); c.arc(19, m * 17 - 3, 2, 0, 7); c.fillStyle = '#fff'; c.fill();
      }
      c.restore();
    }

    // ---------- Anzeigen ----------
    hud() {
      this.c.save(); if (this.tablet) this.c.translate(0, -BAR); this.header(); this.c.restore(); if (this.tablet) this.chat(26, Y0 - 18 - BAR + 2, 1028, 156); else this.below();
    }
    header() {
      const e = this.e, c = this.c, n = e.body.length, pill = (x, w, bg) => { this.rr(c, x - 6, 118, w + 12, 88, 44, INK); this.rr(c, x, 124, w, 76, 38, bg); };
      pill(36, 170, '#5fa83c'); pill(604, 170, '#8d1f4a'); for (const [x, label, v] of [[121, 'Wins', e.wins.apfel], [689, 'Losses', e.wins.bombe]]) { this.text(label, x, 142, 28, '#ffe9a8', { max: 140 }); this.text(fmt(v), x, 177, 46, '#fff', { max: 140 }); }
      this.text('Länge ' + fmt(n), 405, 146, 62, '#ffffff', { max: 350, line: 14 }); this.text(`Rekord ${fmt(Math.max(e.best, e.top))}`, 405, 198, 30, '#ffd9a8', { max: 350, font: 'Nunito, Arial, sans-serif', line: 8 });
      this.keys();
      const play = this.cfg.chatPlay.on && this.cfg.chatPlay; if (play) [['apfel', 'APFEL', '#5fa83c', 26], ['bombe', 'BOMBE', '#8d1f4a', 415]].forEach(([kind, word, bg, x]) => {
        const bomb = kind === 'bombe', pop = this.pops?.['chat' + kind] > this.t - 300 ? 8 : 0; this.rr(c, x - pop / 2, 236 - pop / 2, 381 + pop, 128 + pop, 30, INK); this.rr(c, x + 6, 242, 369, 116, 25, bg); this.text('Kommentiere', x + 24, 268, 28, '#ffe9a8', { align: 'left', font: 'Nunito, Arial, sans-serif' }); this.text(word, x + 24, 318, 60, '#fff', { align: 'left', line: 10, max: 210 });
        bomb ? this.bomb(x + 302, 286, 1.05, 'klein') : this.apple(x + 306, 288, 1.0, 'klein'); this.text((bomb ? '−' : '+') + fmt(bomb ? play.bomb : play.apples), x + 338, 330, 40, '#ffe14d', { line: 10 });
      });
      const cards = play || !this.cfg.giftTable ? [] : this.cfg.columns.flatMap(col => col.gifts.map((g, i) => ({ kind: col.team, tier: Conf.T[i], g })));
      cards.forEach((k, i) => {
        const x = 26 + i * 129.5, bomb = k.kind === 'bombe', pop = this.pops?.[k.kind + k.tier] > this.t - 300 ? 8 : 0; this.rr(c, x - pop / 2, 236 - pop / 2, 122 + pop, 128 + pop, 26, INK); this.rr(c, x + 5, 241, 112, 118, 21, bomb ? '#8d1f4a' : '#5fa83c');
        { const im = this.pic(Conf.picture(k.g) ?? Art.iconUrl(k.g.icon)); if (im.complete && im.naturalWidth) c.drawImage(im, x + 23, 243, 76, 76); }
        const [p, v] = this.cfg.tiers[k.tier][k.kind]; c.font = `34px ${HEAD}`; const t = (bomb ? '−' : '+') + fmt(p * v), w = c.measureText(t).width; this.text(t, x + 46, 338, 34, '#fff', { line: 8, max: 72 }); const ix = x + 46 + Math.min(72, w) / 2 + 20; bomb ? this.bomb(ix, 338, 0.42, k.tier) : this.apple(ix, 340, 0.42, 'klein');
      });
      if (!play && !this.cfg.giftTable) this.stats();
      if (this.cfg.showRules) this.rules(); else this.progress();
    }
    below() {
      const e = this.e, c = this.c;
      const by = Y0 + this.cfg.h * S + 64, age = Math.min(1, (this.t - this.msg.at) / 180), who = this.msg.who; c.save(); c.translate(540, by); c.scale(0.9 + 0.1 * ease(age), 0.9 + 0.1 * ease(age)); this.rr(c, -504, -40, 1008, 80, 40, INK);
      c.font = TEXT; const w = Math.min(860, c.measureText(this.msg.text).width); if (who) c.drawImage(this.face({ user: who }), -w / 2 - 46, -34, 68, 68); this.text(this.msg.text, who ? 34 : 0, 2, 34, '#fff', { max: 860, font: 'Nunito, Arial, sans-serif' }); c.restore();
      if (this.t - this.msg.at > 5000) { this.no = (this.no ?? 0) + 1; this.say(['Wie lang wird die Schlange?', 'Schafft sie das ganze Feld?', this.cfg.chatPlay.on ? 'Apfel oder Bombe? Schreib es in den Chat' : this.cfg.giftTable ? 'Team Apfel oder Team Bombe?' : `Der Rekord liegt bei ${fmt(Math.max(e.best, e.top))}`][this.no % 3]); }
      this.chat(30, by + 50, 474, 326);
      // Bestenlisten rechts daneben
      [['apfel', 'Helfer', '#3f7a26', 516], ['bombe', 'Saboteure', '#8d1f4a', 786]].forEach(([kind, title, bg, x]) => {
        const y = by + 50, l = e.top5(kind); this.rr(c, x, y, 260, 326, 28, INK); this.rr(c, x + 5, y + 5, 250, 56, 24, bg); kind === 'bombe' ? this.bomb(x + 42, y + 33, 0.5, 'klein') : this.apple(x + 42, y + 35, 0.5, 'klein'); this.text(title, x + 72, y + 35, 34, '#fff', { align: 'left', max: 176 });
        l.forEach((u, i) => { const z = y + 90 + i * 51; c.drawImage(this.face(u), x + 14, z - 20, 40, 40); this.text(fmt(u.n), x + 247, z + 1, 28, '#ffe14d', { align: 'right', max: 70 }); this.text(this.nick(u.user), x + 60, z + 1, 26, '#fff', { align: 'left', max: 108, font: 'Nunito, Arial, sans-serif', cut: true }); });
        if (!l.length) this.text('Noch niemand', x + 130, y + 190, 28, '#e6cdee', { max: 230, font: 'Nunito, Arial, sans-serif' });
      });
    }
    // Reiner Spielstand für die ruhige Ansicht
    stats() {
      const e = this.e, c = this.c; [['Runde', e.round], ['Äpfel im Feld', e.count('apfel')], ['Bomben im Feld', e.count('bombe')]].forEach(([label, v], i) => { const x = 26 + i * 259; this.rr(c, x, 236, 251, 128, 26, INK); this.rr(c, x + 5, 241, 241, 118, 21, '#6d3a7c'); this.text(label, x + 125, 272, 28, '#ffe9a8', { max: 225, font: 'Nunito, Arial, sans-serif' }); this.text(fmt(v), x + 125, 323, 56, '#fff', { max: 220, line: 9 }); });
    }
    progress() {
      const c = this.c, p = Math.min(1, this.e.body.length / (this.cfg.w * this.cfg.h)); this.rr(c, 26, 370, 1028, 58, 29, INK); this.rr(c, 31, 375, Math.max(48, 1018 * p), 48, 24, '#5fa83c'); this.text(`${Math.floor(p * 100)} % vom Feld geschafft`, 540, 400, 34, '#fff', { line: 8 });
    }
    rules() {
      const c = this.c, chip = (x, label, n, look) => { this.rr(c, x, 370, 506, 58, 29, INK); this.rr(c, x + 5, 375, 496, 48, 24, '#b8366b'); this.text(label, x + 66, 400, 34, '#fff', { align: 'left', max: 260 }); this.text(`+${fmt(n)}`, x + 436, 400, 38, '#ffe14d', { align: 'right' }); this.apple(x + 466, 402, 0.56, look); };
      chip(26, `${fmt(this.cfg.likesPerApple)} Likes`, 1, 'like'); chip(548, 'Follow', this.cfg.followApples, 'like'); c.fillStyle = '#fff';
      c.save(); c.translate(64, 388); c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-32, 6, -16, -16, 0, 0); c.bezierCurveTo(16, -16, 32, 6, 0, 26); c.fill(); c.restore(); c.beginPath(); c.arc(584, 390, 9, 0, 7); c.fill(); c.beginPath(); c.roundRect(568, 402, 32, 15, [12, 12, 3, 3]); c.fill();
    }
    // Pfeiltasten: Die Taste der aktuellen Richtung leuchtet und federt bei jedem Schritt der Schlange
    keys() {
      const c = this.c, e = this.e, on = e.phase === 'run' ? e.heading : null, p = Math.min(1, e.acc / e.pace), down = p < 0.55 ? 9 : 4; this.rr(c, 802, 118, 248, 246, 34, INK);
      for (const [k, x, y, a] of [['hoch', 926, 184, -90], ['links', 850, 266, 180], ['runter', 926, 266, 90], ['rechts', 1002, 266, 0]]) {
        const hit = k === on, d = hit ? down : 0; c.save(); c.translate(x, y + 12); this.rr(c, -35, -26, 70, 70, 16, hit ? '#c46a22' : '#7d6790'); this.rr(c, -35, -36 + d, 70, 70, 16, hit ? '#ffc23d' : '#f3e9f7');
        c.translate(0, -1 + d); c.rotate(a * Math.PI / 180); c.beginPath(); c.moveTo(15, 0); c.lineTo(-10, -16); c.lineTo(-10, 16); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = c.fillStyle = hit ? INK : '#7d6790'; c.stroke(); c.fill(); c.restore();
      }
    }
    // Dankeskarte mit Profilbild und echtem Geschenkbild oben im Feld
    card() {
      const d = this.thanks, a = this.t - (d?.at ?? -1e9); if (a > 2800 || this.fin) return; const c = this.c, k = a < 220 ? ease(a / 220) : a > 2550 ? (2800 - a) / 250 : 1, def = Conf.findGift(this.cfg, d.gift), src = Conf.liveGift(d.gift)?.data ?? (def && Art.iconUrl(def.icon)), im = src && this.pic(src);
      c.save(); c.globalAlpha = Math.max(0, k); c.translate(540, Y0 + 92); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); this.rr(c, -330, -68, 660, 136, 40, INK); this.rr(c, -322, -60, 644, 120, 33, d.kind === 'bombe' ? '#8d1f4a' : '#5fa83c'); c.drawImage(this.face(d), -310, -52, 104, 104); if (im?.complete && im.naturalWidth) c.drawImage(im, 214, -48, 96, 96);
      this.text(`Danke, ${this.nick(d.user)}!`, -192, -22, 42, '#fff', { align: 'left', max: 390 }); this.text(this.what(d.kind, d.total, d.tier), -192, 28, 34, '#ffe9a8', { align: 'left', max: 390, font: 'Nunito, Arial, sans-serif' }); c.restore();
    }
    // Kurzer Hinweis oben oder unten im Feld, wo der Kopf gerade nicht ist: Ein Herz wird zweimal angetippt
    tip() {
      const o = this.cfg.tapTip; if (!o.on) return; const busy = this.fin || this.t - (this.thanks?.at ?? -1e9) < 3500;
      if (this.t >= this.tipNext && !busy) { this.tipAt = this.t; this.tipTop = this.at(this.e.body[0])[1] > Y0 + this.cfg.h * S / 2; this.tipNext = this.t + o.everyMs; }
      const a = this.t - this.tipAt; if (a > o.showMs || this.fin) return; const c = this.c, k = a < 260 ? ease(a / 260) : a > o.showMs - 260 ? (o.showMs - a) / 260 : 1, beat = a % 1250, hit = q => { const z = (beat - q) / 260; return z > 0 && z < 1 ? Math.sin(z * Math.PI) : 0; }, push = Math.max(hit(150), hit(430));
      c.save(); c.globalAlpha = Math.max(0, k); c.translate(540, this.tipTop ? Y0 + 92 - (1 - k) * 60 : Y0 + this.cfg.h * S - 92 + (1 - k) * 60); this.rr(c, -330, -66, 660, 132, 42, INK); this.rr(c, -322, -58, 644, 116, 35, '#b8366b');
      for (const q of [150, 430]) { const z = (beat - q) / 600; if (z > 0 && z < 1) { c.beginPath(); c.arc(-246, 0, 30 + z * 34, 0, 7); c.lineWidth = 7 * (1 - z); c.strokeStyle = `rgba(255,255,255,${1 - z})`; c.stroke(); } }
      c.save(); c.translate(-246, 2); c.scale(1.9 - push * 0.45, 1.9 - push * 0.45); c.beginPath(); c.moveTo(0, 17); c.bezierCurveTo(-32, -3, -16, -25, 0, -9); c.bezierCurveTo(16, -25, 32, -3, 0, 17); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore();
      this.text('Doppelt tippen', -170, -19, 52, '#fff', { align: 'left', max: 400, line: 9 }); this.text(`${fmt(this.cfg.likesPerApple)} Likes = 1 blauer Apfel`, -170, 29, 32, '#ffe9a8', { align: 'left', max: 400, font: 'Nunito, Arial, sans-serif' }); this.apple(272, 4, 1.05 + push * 0.12, 'like'); c.restore();
    }
    say2() {
      const b = this.bubble; if (!b || this.t - b.at > 1300 || this.fin) return; const c = this.c, [x, y] = this.at(this.e.body[0]), k = ease(Math.min(1, (this.t - b.at) / 160)), up = y - Y0 > 110 ? -1 : 1; c.font = `34px ${HEAD}`; const w = c.measureText(b.text).width + 40, bx = Math.min(1040 - w / 2, Math.max(40 + w / 2, x));
      c.save(); c.translate(bx, y + up * 66); c.scale(k, k); this.rr(c, -w / 2 - 5, -31, w + 10, 62, 28, INK); this.rr(c, -w / 2, -26, w, 52, 23, '#fff'); this.text(b.text, 0, 2, 34, INK); c.restore();
    }
    finish() {
      const d = this.fin, c = this.c, k = ease(Math.min(1, (this.t - this.finAt) / 350)), y = 960, won = d.winner === 'apfel'; c.fillStyle = `rgba(43,18,54,${0.62 * k})`; c.beginPath(); c.roundRect(X0, Y0, this.cfg.w * S, this.cfg.h * S, 24); c.fill(); c.save(); c.translate(540, y); c.scale(k, k);
      won ? this.apple(0, -270, 3.4, 'mittel') : this.bomb(0, -270, 3.4, 'gross'); if (!won && d.user) c.drawImage(this.face(d), -85, -345, 170, 170);
      this.text(won ? 'Feld geschafft!' : 'Bumm! Aus.', 0, -80, 120, '#ffe14d', { max: 920, line: 26 }); this.text(d.record ? `Neuer Rekord: ${fmt(d.length)}` : `Länge ${fmt(d.length)}`, 0, 24, 66, '#fff', { max: 900, line: 16 });
      const best = won ? d.star : d.user && { user: d.user, pic: d.pic };
      if (best) { this.rr(c, -320, 78, 640, 124, 38, INK); this.rr(c, -312, 86, 624, 108, 31, won ? '#5fa83c' : '#8d1f4a'); c.drawImage(this.face(best), -298, 92, 96, 96); this.text(won ? 'Bester Helfer' : 'Letzte Bombe', -184, 116, 32, '#ffe9a8', { align: 'left', font: 'Nunito, Arial, sans-serif' }); this.text(this.nick(best.user) + (won ? `: ${fmt(best.n)} Äpfel` : ''), -184, 160, 42, '#fff', { align: 'left', max: 480 }); }
      this.text(`Neue Runde in ${Math.max(1, Math.ceil(this.e.left / 1000))}`, 0, 254, 44, '#fff', { line: 12 }); c.restore();
    }
    draw(dt) {
      const c = this.c, e = this.e; this.t += dt; c.setTransform(1, 0, 0, 1, this.side, -this.top); if (this.side) c.drawImage(this.bg, 0, 0, 2, 1920, -this.side - 40, 0, this.side * 2 + 1160, 1920); if (this.tablet) c.drawImage(this.bg, 0, 0, 2, 2, -this.side - 40, -BAR - 40, this.side * 2 + 1160, BAR + 42); this.shake *= Math.exp(-dt / 110); if (this.shake > 0.5) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); c.drawImage(this.bg, 0, 0); this.hud();
      for (const [cell, it] of e.items) {
        const [x, y] = this.at(cell), age = Math.min(1, (this.t - (this.born?.get(cell) ?? 0)) / 260), k = Q * ease(age) * (it.kind === 'bombe' ? { klein: 1, mittel: 1.15, gross: 1.7 }[it.tier] : { klein: 1, mittel: 1.05, gross: 1.1 }[it.tier]) * (1 + Math.sin(this.t / 260 + cell) * 0.04);
        if (it.kind === 'bombe') this.bomb(x, y, k, it.tier); else this.apple(x, y, k, it.like ? 'like' : it.tier);
        if (it.user && (it.kind === 'bombe' || e.items.size < 60)) { const s = 40 * k; c.drawImage(this.face(it), x - s / 2, y - s / 2 + 3, s, s); }
      }
      this.snake(e.phase === 'run' ? Math.min(1, e.acc / e.pace) : 1);
      for (const r of this.rings ?? []) { const a = (this.t - r.at) / 380; if (a < 1) { c.beginPath(); c.arc(r.x, r.y, r.r * ease(a), 0, 7); c.lineWidth = 26 * (1 - a); c.strokeStyle = `rgba(255,240,170,${1 - a})`; c.stroke(); } } this.rings = this.rings?.filter(r => this.t - r.at < 380);
      for (const b of this.bits) { b.life -= dt; b.vy += dt * 0.7; b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; c.globalAlpha = Math.max(0, Math.min(1, b.life / b.max * 1.6)); c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size / 2, 0, 7); c.fill(); } c.globalAlpha = 1; this.bits = this.bits.filter(b => b.life > 0 && b.y < 1950);
      for (const f of this.floats) { const a = (this.t - f.at) / 1100; c.globalAlpha = Math.max(0, Math.min(1, 2.4 - a * 2.4)); this.text(f.text, f.x, f.y - a * 70, 46 * f.k, f.color, { max: 460, line: 13 }); } c.globalAlpha = 1; this.floats = this.floats.filter(f => this.t - f.at < 1100);
      this.say2(); this.card(); this.tip(); if (this.fin) this.finish();
    }
  };
}
