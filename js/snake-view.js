// Zeichnet das Spiel auf einer Bühne von 1080 × 1920. Kennt keine Regeln.
// Ebenen von hinten: Mauer (steht still), Boden und Feld (per CSS gekippt), Anzeigen.
{
  const INK = '#2b1236', S = 56, Q = S / 84, W = 50, PER = 98, SK = 1, X0 = 36, Y0 = 452, N = S * 18, PAD = 30, OUT = 140, TOP = 462, LOW = 1246, HEAD = '"Lilita One", "Arial Black", sans-serif', TEXT = '800 34px Nunito, Arial, sans-serif', fmt = n => n.toLocaleString('de-DE');
  const mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3;
  // Perspektive: Ecken des Feldes im Bild (oben links, oben rechts, unten rechts, unten links)
  const H = ((q) => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, z = a * e - b * d, g = (c * e - b * f) / z, h = (a * f - c * d) / z;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h].map((v, i) => (i % 3 === 2 && i < 6 ? v : v / N));
  })([[122, TOP], [958, TOP], [1016, LOW], [64, LOW]]);
  // Feldpunkt (wie bei at) → Bildpunkt, dritter Wert ist die Größe an dieser Stelle
  const P = (x, y) => { const u = x - X0, v = y - Y0, w = H[6] * u + H[7] * v + 1; return [(H[0] * u + H[1] * v + H[2]) / w, (H[3] * u + H[4] * v + H[5]) / w, 0.85 / w]; };
  const TILT = `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2] - (H[0] + H[1]) * PAD, H[5] - (H[3] + H[4]) * PAD, 0, 1 - (H[6] + H[7]) * PAD].map(v => +v.toFixed(9)).join()})`;
  globalThis.SnakeView = class {
    constructor(bus, engine, canvas) {
      this.e = engine; this.cfg = engine.cfg; this.cv = canvas; this.hc = this.c = canvas.getContext('2d'); this.stage = canvas.parentElement; this.faces = new Map(); this.pics = new Map(); this.bits = []; this.floats = []; this.log = []; this.shake = 0; this.t = 0; this.dir = 0;
      const layer = (w, h, tilt) => { const e = document.createElement('canvas'); e.width = w; e.height = h; if (tilt) e.style.transform = TILT; this.stage.insertBefore(e, canvas); return e.getContext('2d'); };
      this.wall(layer(1080, 1920)); this.floor(layer(N + PAD * 2, N + PAD * 2, true)); this.fc = layer(N + PAD * 2, N + PAD * 2, true);
      canvas.height = LOW + 40; this.head2 = layer(1080, 400); this.foot = layer(1080 + OUT, 420); this.foot.canvas.style.top = '1250px'; this.stage.append(canvas); this.n = 0; this.gamer = new SnakeGamer(372, 226);
      this.fit(); addEventListener('resize', () => this.fit());
      this.tipAt = -1e9; this.tipNext = this.cfg.tapTip.everyMs / 2; bus.on('taps', () => { this.tipNext = Math.max(this.tipNext, this.t + 25000); });
      bus.on('snake:item', d => { if (d.user) this.face(d); this.born ??= new Map(); this.born.set(d.cell, this.t); })
        .on('snake:gift', d => { (this.pops ??= {})[d.kind + d.tier] = this.t; this.gamer.feel(d.kind === 'bombe' ? 'schreck' : 'freude', this.t); this.thanks = { ...d, at: this.t }; })
        .on('snake:free', d => { if (d.kind === 'chat') (this.pops ??= {})['chat' + d.item] = this.t; if (d.kind === 'follow') this.gamer.feel('freude', this.t); })
        .on('chat', d => { const text = Conf.chatText(this.cfg, d.text); if (text) this.note({ ...d, text }); })
        .on('taps', l => l.forEach(d => this.likes(d)))
        .on('welcome', d => this.note({ ...d, kind: 'join', text: 'ist da' }))
        .on('follow', d => this.note({ ...d, kind: 'follow', text: 'folgt jetzt' }))
        .on('snake:gift', d => { const old = this.log.find(l => l.gift === d.gift && l.user === d.user && this.t - l.at < 12000); if (old) { old.n += d.count; old.at = this.t; old.text = `${fmt(old.n)}×`; old.rows = null; } else this.note({ user: d.user, pic: d.pic, kind: d.kind, gift: d.gift, n: d.count, text: `${fmt(d.count)}×` }); })
        .on('snake:eat', d => { const [x, y] = this.at(d.cell); this.gulp = this.t; this.bulges ??= []; if (this.t - (this.bulges.at(-1) ?? -1e9) > 260) this.bulges.push(this.t); this.spray(x, y, d.value > 5 ? 26 : 8, ['#ff4d5e', '#ffd84a', '#8fe36b']); if (this.t - (this.bubble?.at ?? -1e9) > 5000 && Math.random() < 0.3) this.talk(['Lecker!', 'Mjam!', 'Mehr davon!'][Math.random() * 3 | 0]); })
        .on('snake:boom', d => this.onBoom(d)).on('snake:start', () => { this.fin = null; this.gamer.calm(); }).on('snake:end', d => { this.fin = d; this.finAt = this.t; this.gamer.feel(d.winner === 'apfel' ? 'sieg' : 'traurig', this.t); if (d.winner === 'apfel') for (let i = 0; i < 90; i++) this.bit(Math.random() * 1080, TOP - 60, (Math.random() - 0.5) * 200, 200 + Math.random() * 500, 2600, ['#ff4d5e', '#ffd84a', '#8fe36b', '#5bd6ff'][i % 4], 16); });
    }
    // Die Bühne füllt das Bild. Hochkant-Tablets zeigen nur den Ausschnitt ab der Kopfzeile, dadurch wird alles größer
    // und das Feld liegt über dem Chat von TikTok. Außerhalb ist alles schwarz, Ränder fallen also nicht auf.
    // 1195 ist an einem echten Live ausgemessen: Die vordere Mauer endet genau dort, wo der Chat anfängt; oben bleibt Platz für die Statuszeile.
    fit() {
      const { width: w, height: h } = this.stage.parentElement.getBoundingClientRect(), r = w / h, tablet = navigator.maxTouchPoints > 1 && r > 0.62 && r < 0.9, high = tablet ? Math.max(1530, 1195 / r) : 1920;
      this.k = Math.min(w / 1080, h / high); this.ox = (w - 1080 * this.k) / 2; this.oy = tablet ? -108 * this.k : (h - 1920 * this.k) / 2; this.place(0, 0);
    }
    place(x, y) { this.stage.style.transform = `translate(${this.ox + x * this.k}px,${this.oy + y * this.k}px) scale(${this.k})`; }
    nick(u) { return Conf.nick(this.cfg, u); }
    what(kind, n, tier) { return kind === 'bombe' ? (tier === 'gross' ? (n === 1 ? 'eine Riesenbombe' : `${fmt(n)} Riesenbomben`) : `${fmt(n)} ${n === 1 ? 'Bombe' : 'Bomben'}`) : `${fmt(n)} ${n === 1 ? 'Apfel' : 'Äpfel'}`; }
    // Meldungen (Beitritt, Kommentar, Like, Follow, Geschenk) erscheinen nacheinander als kurze Einblendung
    note(l) { this.log.push({ ...l, user: this.e.name(l.user), at: this.t }); if (this.log.length > 8) this.log.shift(); }
    // Likes stehen ab dem ersten Herz in der Einblendung, je Zuschauer gesammelt
    likes(d) {
      const n = Number(d.count) || 0, user = this.e.name(d.user), old = this.log.find(l => l.likes && l.user === user && this.t - l.at < 12000), text = k => `${fmt(k)} ${k === 1 ? 'Like' : 'Likes'}`; if (n <= 0) return;
      if (old) { old.likes += n; old.at = this.t; old.text = text(old.likes); old.rows = null; } else this.note({ user, pic: d.pic, kind: 'follow', likes: n, text: text(n) });
    }
    toast() {
      const l = this.log, now = l.find(m => m.seen), wait = l.filter(m => !m.seen).length; let m = now;
      if (!now || this.t - Math.max(now.seen, now.at) > (wait ? (wait > 3 ? 700 : 1300) : 3200)) { if (now) l.splice(l.indexOf(now), 1); m = l.find(q => !q.seen); if (m) m.seen = this.t; }
      if (!m || this.fin) return; const c = this.c, k = ease(Math.min(1, (this.t - m.seen) / 180)), font = '800 30px Nunito, Arial, sans-serif', bg = { apfel: '#4b8f2e', bombe: '#8d1f4a', follow: '#b8366b' }[m.kind] ?? '#3b2a55';
      const short = (s, max) => { c.font = font; if (c.measureText(s).width <= max) return s; const a = Array.from(s); while (a.length > 1 && c.measureText(a.join('') + '…').width > max) a.pop(); return a.join('').trimEnd() + '…'; };
      const def = m.gift && Conf.findGift(this.cfg, m.gift), src = m.gift && (Conf.liveGift(m.gift)?.data ?? (def && Art.iconUrl(def.icon))), im = src && this.pic(src), head = short(this.nick(m.user), 230), text = short(m.text, 460), a = c.measureText(head).width, b = c.measureText(text).width, w = 58 + a + 12 + b + (im ? 48 : 0) + 24;
      c.save(); c.globalAlpha = k; c.translate(540, TOP - 27); c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); this.rr(c, -w / 2 - 4, -29, w + 8, 58, 29, '#000'); this.rr(c, -w / 2, -25, w, 50, 25, bg); c.drawImage(this.face(m), -w / 2 + 6, -20, 40, 40);
      c.font = font; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#ffe14d'; c.fillText(head, -w / 2 + 56, 2); c.fillStyle = '#fff'; c.fillText(text, -w / 2 + 68 + a, 2); if (im?.complete && im.naturalWidth) c.drawImage(im, w / 2 - 62, -21, 42, 42); c.restore();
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
      if (!d.dead) { const [a, b] = this.at(this.e.body[0]); this.hurt = this.t; this.gamer.feel('schreck', this.t); if (d.lost.length) this.float(a, b - 70, `−${fmt(d.lost.length)}`, '#ff9aa5', 1.2); if (this.t - (this.bubble?.at ?? -1e9) > 1500) this.talk('Autsch!'); }
    }
    bit(x, y, vx, vy, life, color, size) { if (this.bits.length < 500) this.bits.push({ x, y, vx, vy, life, max: life, color, size }); }
    spray(u, v, n, colors) { const [x, y] = P(u, v); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 120 + Math.random() * 420; this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v, 350 + Math.random() * 400, colors[i % colors.length], 9 + Math.random() * 12); } }
    float(u, v, text, color, k = 1) { const [x, y] = P(u, v); if (this.floats.length > 14) this.floats.shift(); this.floats.push({ x: Math.min(930, Math.max(150, x)), y: Math.max(TOP + 40, y), text, color, k, at: this.t }); }

    // ---------- Bausteine ----------
    rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); }
    text(str, x, y, size, color, { max = 1000, align = 'center', line = 0, font = HEAD, cut } = {}) {
      const c = this.c; c.font = `${font === HEAD ? '' : '800 '}${size}px ${font}`; const w = c.measureText(str).width; if (w > max && cut) { let a = Array.from(str); while (a.length > 1 && c.measureText(a.join('') + '…').width > max) a.pop(); str = a.join('').trimEnd() + '…'; } else if (w > max) c.font = `${font === HEAD ? '' : '800 '}${size * max / w}px ${font}`;
      c.textAlign = align; c.textBaseline = 'middle'; if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(str, x, y); } c.fillStyle = color; c.fillText(str, x, y); return Math.min(w, max);
    }
    // Steinboden, flach gezeichnet und danach gekippt
    floor(c) {
      const G = this.cfg.w, rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(7); c.fillStyle = '#4d4a50'; c.translate(PAD, PAD); c.fillRect(-2, -2, N + 4, N + 4);
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
        const l = 66 + ((x + y) % 2) * 5 + rnd() * 5, X = x * S, Y = y * S; this.rr(c, X + 1, Y + 1, S - 2, S - 2, 5, `hsl(38,9%,${l - 15}%)`); this.rr(c, X + 1.5, Y + 1.5, S - 4, S - 5, 5, `hsl(40,12%,${l}%)`); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 5, Y + 4); c.lineTo(X + S - 7, Y + 4); c.stroke();
        for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(40,34,30,${0.05 + rnd() * 0.09})`; c.beginPath(); c.arc(X + 6 + rnd() * 44, Y + 8 + rnd() * 40, 1 + rnd() * 2, 0, 7); c.fill(); }
        if (rnd() < 0.09) { c.strokeStyle = 'rgba(50,44,40,.32)'; c.lineWidth = 1.6; c.beginPath(); let a = X + 8 + rnd() * 20, b = Y + 6; c.moveTo(a, b); for (let i = 0; i < 4; i++) c.lineTo(a += 2 + rnd() * 9, b += 6 + rnd() * 5); c.stroke(); }
        if (rnd() < 0.05) for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(86,140,62,${0.25 + rnd() * 0.3})`; c.beginPath(); c.arc(X + rnd() * 16, Y + S - 4 - rnd() * 12, 2 + rnd() * 4, 0, 7); c.fill(); }
      }
      // Schatten der Mauer am Rand
      for (const [x0, y0, x1, y1, a] of [[0, 0, 0, 46, 0.42], [0, 0, 34, 0, 0.3], [N, 0, N - 34, 0, 0.3], [0, N, 0, N - 16, 0.2]]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(20,14,24,${a})`); g.addColorStop(1, 'rgba(20,14,24,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N); }
    }
    // Steinmauer um das Feld: Blöcke mit Oberseite, Vorderseite und Innenseite
    wall(c) {
      const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(11), B = 40, x0 = X0 - B, y0 = Y0 - B, x1 = X0 + N, y1 = Y0 + N + 30, end = y1 + 38; c.lineJoin = 'round';
      const quad = (p, f) => { c.beginPath(); for (const q of p) c.lineTo(q[0], q[1]); c.closePath(); c.fillStyle = c.strokeStyle = f; c.lineWidth = 3; c.stroke(); c.fill(); }, lift = ([x, y, k], h) => [x, y - h * k];
      const block = (a, b, w, d, h) => {
        const l = 58 + rnd() * 12, p = [P(a + 3, b + 3), P(a + w - 3, b + 3), P(a + w - 3, b + d - 3), P(a + 3, b + d - 3)], t = p.map(q => lift(q, h)), col = (v, s = 7) => `hsl(${262 + rnd() * 14},${s}%,${v}%)`;
        quad([p[1], p[2], t[2], t[1]], col(l - 34)); quad([p[0], p[3], t[3], t[0]], col(l - 34)); quad([p[3], p[2], t[2], t[3]], col(l - 24)); quad(t, col(l));
        c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(t[0][0] + 3, t[0][1] + 2); c.lineTo(t[1][0] - 3, t[1][1] + 2); c.stroke();
        for (let i = 0; i < 5; i++) { const u = rnd(), v = 0.2 + rnd() * 0.7; c.fillStyle = 'rgba(30,22,40,.16)'; c.beginPath(); c.arc(mix(t[0][0], t[1][0], u), mix(t[0][1], t[3][1], v), 1 + rnd() * 1.6, 0, 7); c.fill(); }
        if (rnd() < 0.3) for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(92,150,66,${0.35 + rnd() * 0.35})`; c.beginPath(); c.arc(mix(t[3][0], t[2][0], rnd() * 0.5), t[3][1] + rnd() * 9 - 3, 2 + rnd() * 3, 0, 7); c.fill(); }
      };
      // Sockel, läuft unten ins Schwarze aus
      const L = P(x0 - 4, end), R = P(x1 + B + 4, end), g = c.createLinearGradient(0, L[1], 0, L[1] + 46); g.addColorStop(0, '#4c4656'); g.addColorStop(1, '#0a080d'); c.fillStyle = g; c.beginPath(); c.moveTo(L[0], L[1] - 6); c.lineTo(R[0], R[1] - 6); c.lineTo(R[0] - 26, R[1] + 34); c.quadraticCurveTo(540, R[1] + 58, L[0] + 26, L[1] + 34); c.fill();
      quad([P(x0, y0), P(x1 + B, y0), P(x1 + B, end), P(x0, end)], '#37323f');
      const n = 13, long = N / n; for (let i = 0; i < n; i++) block(X0 + i * long, y0, long, B, 26); for (let i = 0; i < n; i++) { const d = (N + 30) / n; block(x0, Y0 + i * d, B, d, 26); block(x1, Y0 + i * d, B, d, 26); } for (let i = 0; i < n; i++) block(X0 + i * long, y1, long, 38, 24);
      // Ecken mit leuchtendem Kristall
      for (const [a, b] of [[x0 - 5, y0 - 5], [x1 - 5, y0 - 5], [x0 - 5, y1 - 7], [x1 - 5, y1 - 7]]) {
        block(a, b, 50, 50, 40); const [x, y, k] = P(a + 25, b + 25), Y = y - 46 * k, r = 15 * k, q = c.createRadialGradient(x, Y, 2, x, Y, r * 2.6); q.addColorStop(0, 'rgba(120,255,140,.75)'); q.addColorStop(1, 'rgba(120,255,140,0)'); c.fillStyle = q; c.beginPath(); c.arc(x, Y, r * 2.6, 0, 7); c.fill();
        c.beginPath(); c.moveTo(x, Y - r * 1.5); c.lineTo(x + r, Y - r * 0.3); c.lineTo(x + r * 0.6, Y + r); c.lineTo(x - r * 0.6, Y + r); c.lineTo(x - r, Y - r * 0.3); c.closePath(); c.fillStyle = '#57d86a'; c.fill(); c.strokeStyle = '#17401f'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(x, Y - r * 1.4); c.lineTo(x + r * 0.2, Y + r * 0.9); c.lineTo(x - r * 0.9, Y - r * 0.3); c.closePath(); c.fillStyle = 'rgba(225,255,225,.6)'; c.fill();
      }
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
      c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (const [x, y, q] of floor) if (q < total - tail * 0.45) c.lineTo(x + 5, y + 13); c.lineWidth = W * 0.92; c.strokeStyle = 'rgba(18,12,20,.42)'; c.stroke();
      const m = c.getTransform(); for (let i = slabs.length - 1; i >= 0; i--) { const [x, y, a, b, q, l, long, , turn] = slabs[i]; if (turn) { c.setTransform(a, b, -b, a, x + m.e, y + m.f); c.drawImage(this.bend(im, Math.floor(q % PER / 2) * 2, turn), -2, turn > 0 ? -26 : -32); continue; } const w = W * wide(q + l / 2), len = long; c.setTransform(a, b, -b, a, x + m.e, y + m.f); c.drawImage(im, (q % PER) * SK, 0, len * SK, W * SK, -len / 2, -w / 2, len, w); } c.setTransform(m);
      // Profilbilder der Helfer: jedes erste und danach jedes dritte Körperteil, damit die Haut sichtbar bleibt
      let same = 0, j = 0; const z = 40;
      for (let i = 1; i * S < total - tail * 0.7; i++) { const o = e.owners[i]; same = o && o.user === e.owners[i - 1]?.user ? same + 1 : 0; if (!o || same % 3) continue; const at = i * S; while (j < slabs.length - 1 && slabs[j][4] + slabs[j][5] < at) j++; const [x, y, a, b, q, l, , , , mid] = slabs[j], m = at - q - l / 2, [u, v] = mid ? mid(Math.min(1, (at - q) / l)) : [x + a * m, y + b * m]; c.drawImage(this.face(o), u - z / 2, v - z / 2, z, z); }
      this.head(...pts[0], hurt);
    }
    head(x, y, hurt) {
      const e = this.e, c = this.c, [ax, ay] = this.at(e.body[0]), [bx, by] = this.at(e.prev[0]), want = Math.atan2(ay - by, ax - bx); let turn = want - this.dir; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.dir += turn * 0.35;
      let scared = false; for (const [k, it] of e.items) if (it.kind === 'bombe' && e.dist(k, e.body[0]) <= 2) scared = true;
      const chew = Math.max(0, 1 - (this.t - (this.gulp ?? -1e9)) / 220), k = 1.14 + chew * 0.12, shape = () => { c.beginPath(); c.moveTo(-30, -15); c.bezierCurveTo(-20, -22, -12, -28, 0, -27); c.bezierCurveTo(16, -26, 26, -17, 36, -12); c.bezierCurveTo(45, -7, 45, 7, 36, 12); c.bezierCurveTo(26, 17, 16, 26, 0, 27); c.bezierCurveTo(-12, 28, -20, 22, -30, 15); c.closePath(); };
      c.save(); c.translate(x + 5, y + 14); c.rotate(this.dir); c.scale(k, k); shape(); c.fillStyle = 'rgba(18,12,20,.42)'; c.fill(); c.restore();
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
      const e = this.e, c = this.c, n = e.body.length, small = 'Nunito, Arial, sans-serif', [hx, hy] = this.at(e.body[0]); this.gamer.draw(c, 24, 160, this.t, [(hx - 540) / 504, 0.35 + (hy - Y0) / N * 0.65]); this.keys(424, 160);
      this.rr(c, 682, 160, 374, 226, 26, '#17131f'); this.text('Länge ' + fmt(n), 869, 206, 58, '#fff', { max: 340 }); this.text(`Rekord ${fmt(Math.max(e.best, e.top))}`, 869, 254, 30, '#cbb9e6', { max: 340, font: small });
      for (const [x, label, v, bg] of [[694, 'Wins', e.wins.apfel, '#4b8f2e'], [872, 'Losses', e.wins.bombe, '#a3224f']]) { this.rr(c, x, 286, 172, 88, 20, bg); this.text(label, x + 86, 307, 26, '#ffe9a8', { max: 150, font: small }); this.text(fmt(v), x + 86, 346, 46, '#fff', { max: 150 }); }
    }
    info() {
      const e = this.e, c = this.c, small = 'Nunito, Arial, sans-serif', play = this.cfg.chatPlay.on && this.cfg.chatPlay, table = !play && this.cfg.giftTable, wide = table ? 810 : 1032; if (table) this.table(858 + Math.min(OUT, Math.max(0, this.ox / this.k)), 1352); // rückt nach rechts, wenn neben der Bühne Platz ist
      if (play) this.words(play); else if (this.cfg.showRules) this.rules(76, 1253, 928); else this.progress(24, 1352, wide);
      const y = this.cfg.showRules && !play ? 1356 : 1418; ['apfel', 'bombe'].forEach((kind, i) => { const u = e.top5(kind)[0]; if (!u) return; const x = 24 + i * 376, bomb = kind === 'bombe'; this.rr(c, x, y, 366, 54, 27, '#17131f'); bomb ? this.bomb(x + 28, y + 30, 0.48, 'klein') : this.apple(x + 28, y + 30, 0.48, 'klein'); c.drawImage(this.face(u), x + 56, y + 7, 40, 40); this.text(this.nick(u.user), x + 106, y + 28, 28, '#fff', { align: 'left', max: 160, font: small, cut: true }); this.text(fmt(u.n), x + 350, y + 29, 30, '#ffe14d', { align: 'right', max: 76 }); });
    }
    // Geschenktabelle: klein, rechts neben dem Chat von TikTok
    table(x, y) {
      const c = this.c, rows = this.cfg.columns.flatMap(col => col.gifts.map((g, i) => ({ kind: col.team, tier: Conf.T[i], g }))); this.rr(c, x, y, 198, rows.length * 48 + 14, 22, '#8a5cff'); this.rr(c, x + 3, y + 3, 192, rows.length * 48 + 8, 19, '#120e19');
      rows.forEach((k, i) => {
        const z = y + 31 + i * 48, bomb = k.kind === 'bombe', im = this.pic(Conf.picture(k.g) ?? Art.iconUrl(k.g.icon)), [p, v] = this.cfg.tiers[k.tier][k.kind]; if (this.pops?.[k.kind + k.tier] > this.t - 500) this.rr(c, x + 7, z - 22, 184, 44, 14, bomb ? '#8d1f4a' : '#4b8f2e');
        if (im.complete && im.naturalWidth) c.drawImage(im, x + 9, z - 21, 42, 42); this.text((bomb ? '−' : '+') + fmt(p * v), x + 139, z + 1, 34, bomb ? '#ff8fa3' : '#a6f07c', { align: 'right', max: 84 }); bomb ? this.bomb(x + 165, z + 2, 0.52, k.tier) : this.apple(x + 168, z + 3, 0.52, 'klein');
      });
    }
    words(play) {
      const c = this.c; [['apfel', 'APFEL', '#4b8f2e', play.apples], ['bombe', 'BOMBE', '#8d1f4a', play.bomb]].forEach(([kind, word, bg, n], i) => { const x = 24 + i * 521; this.rr(c, x, 1352, 511, 56, 28, bg); this.text(`Schreib ${word}`, x + 28, 1381, 34, '#fff', { align: 'left', max: 300 }); this.text((i ? '−' : '+') + fmt(n), x + 430, 1381, 38, '#ffe14d', { align: 'right' }); i ? this.bomb(x + 466, 1382, 0.55, 'klein') : this.apple(x + 466, 1382, 0.55, 'klein'); });
    }
    progress(x, y, w) {
      const c = this.c, p = Math.min(1, this.e.body.length / this.e.N); this.rr(c, x, y, w, 56, 28, '#17131f'); this.rr(c, x + 4, y + 4, Math.max(48, (w - 8) * p), 48, 24, '#4b8f2e'); this.text(`${Math.floor(p * 100)} % vom Feld geschafft`, x + w / 2, y + 29, 32, '#fff', { max: w - 40, line: 8 });
    }
    rules(x, y, w) {
      const c = this.c, q = (w - 10) / 2, chip = (a, label, n) => { this.rr(c, a, y, q, 56, 28, '#17131f'); this.text(label, a + 58, y + 29, 32, '#fff', { align: 'left', max: 160 }); this.text(`+${fmt(n)}`, a + q - 62, y + 29, 36, '#7cc8ff', { align: 'right' }); this.apple(a + q - 32, y + 31, 0.54, 'like'); };
      chip(x, `${fmt(this.cfg.likesPerApple)} Likes`, 1); chip(x + q + 10, 'Follow', this.cfg.followApples); c.save(); c.translate(x + 33, y + 19); c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-32, 6, -16, -16, 0, 0); c.bezierCurveTo(16, -16, 32, 6, 0, 26); c.fillStyle = '#ff4d6d'; c.fill(); c.restore();
      const a = x + q + 43; c.fillStyle = '#ffe14d'; c.beginPath(); c.arc(a, y + 19, 9, 0, 7); c.fill(); c.beginPath(); c.roundRect(a - 16, y + 31, 32, 15, [12, 12, 3, 3]); c.fill();
    }
    // Pfeiltasten: Die Taste der aktuellen Richtung leuchtet und federt bei jedem Schritt der Schlange
    keys(X, Y) {
      const c = this.c, e = this.e, on = e.phase === 'run' ? e.heading : null, p = Math.min(1, e.acc / e.pace), down = p < 0.55 ? 8 : 3; this.rr(c, X, Y, 230, 226, 26, '#17131f');
      for (const [k, x, y, a] of [['hoch', 115, 64, -90], ['links', 43, 152, 180], ['runter', 115, 152, 90], ['rechts', 187, 152, 0]]) {
        const hit = k === on, d = hit ? down : 0; c.save(); c.translate(X + x, Y + y + 8); this.rr(c, -32, -24, 64, 66, 15, hit ? '#2f7a1e' : '#2a2338'); this.rr(c, -32, -34 + d, 64, 66, 15, hit ? '#7ed957' : '#463a5e');
        c.translate(0, -1 + d); c.rotate(a * Math.PI / 180); c.beginPath(); c.moveTo(14, 0); c.lineTo(-9, -15); c.lineTo(-9, 15); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = c.fillStyle = hit ? '#10240a' : '#cbb9e6'; c.stroke(); c.fill(); c.restore();
      }
    }
    // Dankeskarte mit Profilbild und echtem Geschenkbild oben im Feld
    card() {
      const d = this.thanks, a = this.t - (d?.at ?? -1e9); if (a > 2800 || this.fin) return; const c = this.c, k = a < 220 ? ease(a / 220) : a > 2550 ? (2800 - a) / 250 : 1, def = Conf.findGift(this.cfg, d.gift), src = Conf.liveGift(d.gift)?.data ?? (def && Art.iconUrl(def.icon)), im = src && this.pic(src);
      c.save(); c.globalAlpha = Math.max(0, k); c.translate(540, TOP + 84); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); this.rr(c, -330, -68, 660, 136, 40, INK); this.rr(c, -322, -60, 644, 120, 33, d.kind === 'bombe' ? '#8d1f4a' : '#5fa83c'); c.drawImage(this.face(d), -310, -52, 104, 104); if (im?.complete && im.naturalWidth) c.drawImage(im, 214, -48, 96, 96);
      this.text(`Danke, ${this.nick(d.user)}!`, -192, -22, 42, '#fff', { align: 'left', max: 390 }); this.text(this.what(d.kind, d.total, d.tier), -192, 28, 34, '#ffe9a8', { align: 'left', max: 390, font: 'Nunito, Arial, sans-serif' }); c.restore();
    }
    // Kurzer Hinweis oben oder unten im Feld, wo der Kopf gerade nicht ist: Ein Herz wird zweimal angetippt
    tip() {
      const o = this.cfg.tapTip; if (!o.on) return; const busy = this.fin || this.t - (this.thanks?.at ?? -1e9) < 3500;
      if (this.t >= this.tipNext && !busy) { this.tipAt = this.t; this.tipTop = this.at(this.e.body[0])[1] > Y0 + this.cfg.h * S / 2; this.tipNext = this.t + o.everyMs; }
      const a = this.t - this.tipAt; if (a > o.showMs || this.fin) return; const c = this.c, k = a < 260 ? ease(a / 260) : a > o.showMs - 260 ? (o.showMs - a) / 260 : 1, beat = a % 1250, hit = q => { const z = (beat - q) / 260; return z > 0 && z < 1 ? Math.sin(z * Math.PI) : 0; }, push = Math.max(hit(150), hit(430));
      c.save(); c.globalAlpha = Math.max(0, k); c.translate(540, this.tipTop ? TOP + 84 - (1 - k) * 60 : LOW - 84 + (1 - k) * 60); this.rr(c, -330, -66, 660, 132, 42, INK); this.rr(c, -322, -58, 644, 116, 35, '#b8366b');
      for (const q of [150, 430]) { const z = (beat - q) / 600; if (z > 0 && z < 1) { c.beginPath(); c.arc(-246, 0, 30 + z * 34, 0, 7); c.lineWidth = 7 * (1 - z); c.strokeStyle = `rgba(255,255,255,${1 - z})`; c.stroke(); } }
      c.save(); c.translate(-246, 2); c.scale(1.9 - push * 0.45, 1.9 - push * 0.45); c.beginPath(); c.moveTo(0, 17); c.bezierCurveTo(-32, -3, -16, -25, 0, -9); c.bezierCurveTo(16, -25, 32, -3, 0, 17); c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore();
      this.text('Doppelt tippen', -170, -19, 52, '#fff', { align: 'left', max: 400, line: 9 }); this.text(`${fmt(this.cfg.likesPerApple)} Likes = 1 blauer Apfel`, -170, 29, 32, '#ffe9a8', { align: 'left', max: 400, font: 'Nunito, Arial, sans-serif' }); this.apple(272, 4, 1.05 + push * 0.12, 'like'); c.restore();
    }
    say2() {
      const b = this.bubble; if (!b || this.t - b.at > 1300 || this.fin) return; const c = this.c, [x, y] = P(...this.at(this.e.body[0])), k = ease(Math.min(1, (this.t - b.at) / 160)), up = y - TOP > 110 ? -1 : 1; c.font = `34px ${HEAD}`; const w = c.measureText(b.text).width + 40, bx = Math.min(1040 - w / 2, Math.max(40 + w / 2, x));
      c.save(); c.translate(bx, y + up * 66); c.scale(k, k); this.rr(c, -w / 2 - 5, -31, w + 10, 62, 28, INK); this.rr(c, -w / 2, -26, w, 52, 23, '#fff'); this.text(b.text, 0, 2, 34, INK); c.restore();
    }
    finish() {
      const d = this.fin, c = this.c, k = ease(Math.min(1, (this.t - this.finAt) / 350)), y = 880, won = d.winner === 'apfel'; c.fillStyle = `rgba(43,18,54,${0.62 * k})`; c.beginPath(); for (const [a, b] of [[0, 0], [N, 0], [N, N], [0, N]]) { const q = P(X0 + a, Y0 + b); c.lineTo(q[0], q[1]); } c.fill(); c.save(); c.translate(540, y); c.scale(k, k);
      won ? this.apple(0, -270, 3.4, 'mittel') : this.bomb(0, -270, 3.4, 'gross'); if (!won && d.user) c.drawImage(this.face(d), -85, -345, 170, 170);
      this.text(won ? 'Feld geschafft!' : 'Bumm! Aus.', 0, -80, 120, '#ffe14d', { max: 920, line: 26 }); this.text(d.record ? `Neuer Rekord: ${fmt(d.length)}` : `Länge ${fmt(d.length)}`, 0, 24, 66, '#fff', { max: 900, line: 16 });
      const best = won ? d.star : d.user && { user: d.user, pic: d.pic };
      if (best) { this.rr(c, -320, 78, 640, 124, 38, INK); this.rr(c, -312, 86, 624, 108, 31, won ? '#5fa83c' : '#8d1f4a'); c.drawImage(this.face(best), -298, 92, 96, 96); this.text(won ? 'Bester Helfer' : 'Letzte Bombe', -184, 116, 32, '#ffe9a8', { align: 'left', font: 'Nunito, Arial, sans-serif' }); this.text(this.nick(best.user) + (won ? `: ${fmt(best.n)} Äpfel` : ''), -184, 160, 42, '#fff', { align: 'left', max: 480 }); }
      this.text(`Neue Runde in ${Math.max(1, Math.ceil(this.e.left / 1000))}`, 0, 254, 44, '#fff', { line: 12 }); c.restore();
    }
    draw(dt) {
      const e = this.e, c = this.c = this.fc; this.t += dt; this.dt = dt; this.shake *= Math.exp(-dt / 110); if (this.shake > 0.5) { this.moved = true; this.place((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); } else if (this.moved) { this.moved = false; this.place(0, 0); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N + PAD * 2, N + PAD * 2); c.translate(PAD - X0, PAD - Y0);
      c.fillStyle = 'rgba(18,12,20,.34)'; for (const [cell] of e.items) { const [x, y] = this.at(cell); c.beginPath(); c.ellipse(x + 3, y + 19, 20, 9, 0, 0, 7); c.fill(); }
      for (const [cell, it] of e.items) {
        const [x, y] = this.at(cell), age = Math.min(1, (this.t - (this.born?.get(cell) ?? 0)) / 260), k = Q * ease(age) * (it.kind === 'bombe' ? { klein: 1, mittel: 1.15, gross: 1.7 }[it.tier] : { klein: 1, mittel: 1.05, gross: 1.1 }[it.tier]) * (1 + Math.sin(this.t / 260 + cell) * 0.04);
        if (it.kind === 'bombe') this.bomb(x, y, k, it.tier); else this.apple(x, y, k, it.like ? 'like' : it.tier);
        if (it.user && (it.kind === 'bombe' || e.items.size < 60)) { const s = 40 * k; c.drawImage(this.face(it), x - s / 2, y - s / 2 + 3, s, s); }
      }
      this.snake(e.phase === 'run' ? Math.min(1, e.acc / e.pace) : 1);
      for (const r of this.rings ?? []) { const a = (this.t - r.at) / 380; if (a < 1) { c.beginPath(); c.arc(r.x, r.y, r.r * ease(a), 0, 7); c.lineWidth = 26 * (1 - a); c.strokeStyle = `rgba(255,240,170,${1 - a})`; c.stroke(); } } this.rings = this.rings?.filter(r => this.t - r.at < 380);
      this.top();
    }
    // Alles, was nicht gekippt ist
    // Kopfzeile und Fußzeile haben eigene kleine Ebenen und werden seltener gezeichnet, das spart viel Rechenzeit
    top() {
      const dt = this.dt; if (this.n % 2 === 0) { this.c = this.head2; this.c.clearRect(0, 0, 1080, 400); this.hud(); }
      if (this.n % 6 === 1) { const c = this.c = this.foot; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1080 + OUT, 420); c.translate(0, -1250); this.info(); }
      this.n++; const c = this.c = this.hc, busy = this.fin || this.log.length || this.bits.length || this.floats.length || this.t - Math.max(this.bubble?.at ?? -1e9, this.thanks?.at ?? -1e9, this.tipAt) < 6000 || this.cfg.tapTip.on;
      if (!busy && !this.dirty) return; this.dirty = busy; c.clearRect(0, 0, 1080, LOW + 40); if (!busy) return; this.toast();
      for (const b of this.bits) { b.life -= dt; b.vy += dt * 0.7; b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; c.globalAlpha = Math.max(0, Math.min(1, b.life / b.max * 1.6)); c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size / 2, 0, 7); c.fill(); } c.globalAlpha = 1; this.bits = this.bits.filter(b => b.life > 0 && b.y < LOW + 60);
      for (const f of this.floats) { const a = (this.t - f.at) / 1100; c.globalAlpha = Math.max(0, Math.min(1, 2.4 - a * 2.4)); this.text(f.text, f.x, f.y - a * 70, 46 * f.k, f.color, { max: 460, line: 13 }); } c.globalAlpha = 1; this.floats = this.floats.filter(f => this.t - f.at < 1100);
      this.say2(); this.card(); this.tip(); if (this.fin) this.finish();
    }
  };
}
