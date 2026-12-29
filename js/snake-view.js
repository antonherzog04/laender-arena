// Zeichnet das Spiel auf eine Leinwand (1080 × 1920). Kennt keine Regeln.
{
  const INK = '#2b1236', S = 63, Q = S / 84, X0 = 36, Y0 = 512, HEAD = '"Lilita One", "Arial Black", sans-serif', TEXT = '800 34px Nunito, Arial, sans-serif', fmt = n => n.toLocaleString('de-DE');
  const mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3;
  globalThis.SnakeView = class {
    constructor(bus, engine, canvas) {
      this.e = engine; this.cfg = engine.cfg; this.cv = canvas; this.c = canvas.getContext('2d'); this.faces = new Map(); this.pics = new Map(); this.bits = []; this.floats = []; this.shake = 0; this.t = 0; this.dir = 0; this.say('Wie lang wird die Schlange?');
      this.bg = this.board();
      bus.on('snake:item', d => { if (d.user) this.face(d); this.born ??= new Map(); this.born.set(d.cell, this.t); })
        .on('snake:gift', d => { (this.pops ??= {})[d.kind + d.tier] = this.t; this.say(`${this.nick(d.user)} schickt ${this.what(d.kind, d.tier, d.count)}`, d); })
        .on('snake:free', d => this.say(d.kind === 'follow' ? `${this.nick(d.user)} ist neu dabei und bringt Äpfel` : `${this.nick(d.user)} bringt ${this.what('apfel', 'klein', d.count)}`, d))
        .on('snake:eat', d => { const [x, y] = this.at(d.cell); this.gulp = this.t; this.spray(x, y, d.value > 5 ? 26 : 8, ['#ff4d5e', '#ffd84a', '#8fe36b']); if (d.user) this.float(x, y - 50, `+${fmt(d.value)} ${this.nick(d.user)}`, '#c9ff8f'); })
        .on('snake:boom', d => this.onBoom(d)).on('snake:start', () => { this.fin = null; }).on('snake:end', d => { this.fin = d; this.finAt = this.t; if (d.winner === 'apfel') for (let i = 0; i < 90; i++) this.bit(Math.random() * 1080, Y0 - 60, (Math.random() - 0.5) * 200, 200 + Math.random() * 500, 2600, ['#ff4d5e', '#ffd84a', '#8fe36b', '#5bd6ff'][i % 4], 16); });
    }
    nick(u) { return Conf.nick(this.cfg, u); }
    what(kind, tier, n) { const w = { apfel: { klein: ['Apfel', 'Äpfel'], mittel: ['Goldapfel', 'Goldäpfel'], gross: ['Riesenapfel', 'Riesenäpfel'] }, bombe: { klein: ['Bombe', 'Bomben'], mittel: ['dicke Bombe', 'dicke Bomben'], gross: ['Riesenbombe', 'Riesenbomben'] } }; return `${fmt(n)} ${w[kind][tier][n === 1 ? 0 : 1]}`; }
    say(text, who) { this.msg = { text, who: who?.user, at: this.t ?? 0 }; }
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
      const [x, y] = this.at(d.cell), big = d.tier === 'gross'; this.shake = big ? 34 : d.hit ? 16 : 6; this.spray(x, y, big ? 70 : 26, ['#ffd84a', '#ff8a3c', '#ff4d5e', '#fff3c4']); this.rings ??= []; this.rings.push({ x, y, at: this.t, r: big ? 900 : (d.radius + 0.6) * S });
      for (const c of d.lost) { const [a, b] = this.at(c); this.spray(a, b, 5, ['#35c9b4', '#1d9c93', '#baf5dc']); }
      if (d.hit && !d.dead) { const [a, b] = this.at(this.e.body[0]); this.hurt = this.t; this.float(a, b - 70, `−${fmt(d.lost.length)}`, '#ff9aa5', 1.5); } else if (!d.hit) this.float(x, y - 40, 'Ausgewichen!', '#ffffff');
    }
    bit(x, y, vx, vy, life, color, size) { if (this.bits.length < 500) this.bits.push({ x, y, vx, vy, life, max: life, color, size }); }
    spray(x, y, n, colors) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 120 + Math.random() * 420; this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v, 350 + Math.random() * 400, colors[i % colors.length], 9 + Math.random() * 12); } }
    float(x, y, text, color, k = 1) { if (this.floats.length > 14) this.floats.shift(); this.floats.push({ x: Math.min(930, Math.max(150, x)), y: Math.max(Y0 + 40, y), text, color, k, at: this.t }); }

    // ---------- Bausteine ----------
    rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); }
    text(str, x, y, size, color, { max = 1000, align = 'center', line = 0, font = HEAD } = {}) {
      const c = this.c; c.font = `${font === HEAD ? '' : '800 '}${size}px ${font}`; const w = c.measureText(str).width; if (w > max) c.font = `${font === HEAD ? '' : '800 '}${size * max / w}px ${font}`;
      c.textAlign = align; c.textBaseline = 'middle'; if (line) { c.lineWidth = line; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(str, x, y); } c.fillStyle = color; c.fillText(str, x, y); return Math.min(w, max);
    }
    board() {
      const e = document.createElement('canvas'); e.width = 1080; e.height = 1920; const c = e.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#5b2a68'); g.addColorStop(1, '#371640'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
      const w = this.cfg.w * S, h = this.cfg.h * S; this.rr(c, X0 - 20, Y0 - 20, w + 40, h + 52, 44, INK); this.rr(c, X0 - 14, Y0 - 14, w + 28, h + 28, 38, '#ff9d5c'); this.rr(c, X0 - 4, Y0 - 4, w + 8, h + 8, 28, INK);
      c.save(); c.beginPath(); c.roundRect(X0, Y0, w, h, 24); c.clip(); for (let y = 0; y < this.cfg.h; y++) for (let x = 0; x < this.cfg.w; x++) { c.fillStyle = (x + y) % 2 ? '#fbe9c3' : '#f5dcab'; c.fillRect(X0 + x * S, Y0 + y * S, S, S); } c.restore(); return e;
    }
    apple(x, y, k, tier) {
      const c = this.c, r = 32 * k, [a, b] = { klein: ['#f0384c', '#ff7a80'], mittel: ['#ffb81f', '#ffe680'], gross: ['#b04dff', '#e3b3ff'] }[tier]; c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -r * 0.6); c.quadraticCurveTo(2, -r * 1.1, r * 0.25, -r * 1.25); c.stroke();
      c.beginPath(); c.moveTo(0, -r * 0.62); c.bezierCurveTo(r * 0.6, -r * 1.15, r * 1.25, -r * 0.6, r, r * 0.2); c.bezierCurveTo(r * 0.8, r * 0.95, r * 0.3, r * 1.1, 0, r * 0.88); c.bezierCurveTo(-r * 0.3, r * 1.1, -r * 0.8, r * 0.95, -r, r * 0.2); c.bezierCurveTo(-r * 1.25, -r * 0.6, -r * 0.6, -r * 1.15, 0, -r * 0.62); c.closePath(); c.stroke(); c.fillStyle = a; c.fill();
      c.beginPath(); c.ellipse(-r * 0.5, -r * 0.25, r * 0.17, r * 0.32, 0.5, 0, 7); c.fillStyle = b; c.fill(); c.beginPath(); c.ellipse(r * 0.45, -r * 1.05, r * 0.34, r * 0.17, -0.5, 0, 7); c.stroke(); c.fillStyle = '#6fce4e'; c.fill(); c.restore();
    }
    bomb(x, y, k, tier, left = 1) {
      const c = this.c, r = 30 * k, hot = left < 0.4 && Math.sin(this.t / 45) > 0; c.save(); c.translate(x, y); c.lineWidth = 6; c.strokeStyle = INK; c.lineCap = 'round';
      c.beginPath(); c.moveTo(r * 0.5, -r * 0.75); c.quadraticCurveTo(r * 0.8, -r * 1.35, r * 1.2, -r * 1.15); c.lineWidth = 11; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#f2c48a'; c.stroke(); c.strokeStyle = INK; c.lineWidth = 6;
      c.beginPath(); c.arc(0, r * 0.1, r, 0, 7); c.stroke(); c.fillStyle = hot ? '#ff5a4d' : { klein: '#4a4660', mittel: '#3a3f8f', gross: '#8d1f4a' }[tier]; c.fill(); c.beginPath(); c.ellipse(-r * 0.4, -r * 0.3, r * 0.2, r * 0.32, 0.7, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
      const s = 9 * k * (1 + Math.sin(this.t / 40) * 0.35); c.translate(r * 1.2, -r * 1.15); c.rotate(this.t / 120); for (const [q, f] of [[1.7, '#ff7a2e'], [1, '#fff0a0']]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, z = s * q * (i % 2 ? 0.45 : 1); c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } c.closePath(); c.fillStyle = f; c.fill(); } c.restore();
    }

    // ---------- Schlange ----------
    snake(p) {
      const e = this.e, c = this.c, n = e.body.length, spots = e.body.map((b, i) => { const [x, y] = this.at(b), [a, d] = this.at(e.prev[i] ?? b); return [mix(a, x, p), mix(d, y, p)]; }), path = [spots[0], ...e.body.slice(1).map(b => this.at(b)), spots[n - 1]];
      if (n > 1) path.splice(n, 1); // das letzte Feld ersetzt der gleitende Schwanz
      if (n > 1 && e.prev.length >= n) path.splice(n, 0, this.at(e.body[n - 1])); 
      const line = (w, col, dash) => { c.beginPath(); path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash ?? []); c.stroke(); c.setLineDash([]); }, hurt = this.t - (this.hurt ?? -1e9) < 350;
      c.lineJoin = c.lineCap = 'round'; line(70 * Q, INK); line(58 * Q, hurt ? '#ff8f8f' : '#22b3a4'); c.lineCap = 'butt'; line(58 * Q, hurt ? '#ffb3b3' : '#37cfba', [S / 2, S / 2]); c.lineCap = 'round'; line(12 * Q, 'rgba(255,255,255,.28)');
      for (let i = n - 1; i > 0; i--) if (e.owners[i]) c.drawImage(this.face(e.owners[i]), spots[i][0] - 29 * Q, spots[i][1] - 29 * Q, 58 * Q, 58 * Q);
      // Kopf
      const [x, y] = spots[0], [ax, ay] = this.at(e.body[0]), [bx, by] = this.at(e.prev[0]), want = Math.atan2(ay - by, ax - bx); let turn = want - this.dir; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.dir += turn * 0.35;
      let scared = false; for (const [k, it] of e.items) if (it.kind === 'bombe' && e.dist(k, e.body[0]) <= 2) scared = true;
      const chew = Math.max(0, 1 - (this.t - (this.gulp ?? -1e9)) / 220), k = Q * (1.12 + chew * 0.22); c.save(); c.translate(x, y); c.rotate(this.dir); c.scale(k, k); c.strokeStyle = INK; c.lineWidth = 7;
      if (this.t % 2600 < 420) { c.beginPath(); c.moveTo(38, 0); c.lineTo(66, 0); c.lineTo(78, -9); c.moveTo(66, 0); c.lineTo(78, 9); c.lineWidth = 6; c.strokeStyle = '#ff4d6d'; c.stroke(); c.strokeStyle = INK; c.lineWidth = 7; }
      c.beginPath(); c.ellipse(4, 0, 44, 40, 0, 0, 7); c.stroke(); c.fillStyle = hurt ? '#ff8f8f' : '#37cfba'; c.fill();
      for (const s of [-1, 1]) { c.beginPath(); c.arc(8, s * 25, scared ? 19 : 17, 0, 7); c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff'; c.fill(); if (this.t % 3400 < 110) { c.fillStyle = '#22b3a4'; c.fill(); } else { c.beginPath(); c.arc(scared ? 10 : 14, s * 25, scared ? 6 : 9, 0, 7); c.fillStyle = INK; c.fill(); } }
      c.restore();
    }

    // ---------- Anzeigen ----------
    hud() {
      const e = this.e, c = this.c, n = e.body.length, pill = (x, w, bg) => { this.rr(c, x - 6, 146, w + 12, 100, 50, INK); this.rr(c, x, 152, w, 88, 44, bg); };
      pill(36, 210, '#5fa83c'); pill(834, 210, '#8d1f4a'); this.apple(92, 200, 0.85, 'klein'); this.bomb(890, 196, 0.85, 'klein'); this.text(fmt(e.wins.apfel), 172, 198, 58, '#fff', { max: 100 }); this.text(fmt(e.wins.bombe), 974, 198, 58, '#fff', { max: 100 });
      this.text('Länge ' + fmt(n), 540, 178, 72, '#ffffff', { max: 540, line: 14 }); this.text(`Rekord ${fmt(Math.max(e.best, e.top))}`, 540, 236, 34, '#ffd9a8', { font: 'Nunito, Arial, sans-serif', line: 8 });
      this.cfg.columns.forEach((col, k) => {
        const x = 24 + k * 522, bomb = col.team === 'bombe'; this.rr(c, x, 276, 510, 196, 34, INK); this.rr(c, x + 7, 283, 496, 182, 28, bomb ? '#8d1f4a' : '#5fa83c'); this.text(bomb ? 'Bomben' : 'Äpfel', x + 255, 312, 42, '#fff');
        col.gifts.forEach((g, i) => {
          const cx = x + 92 + i * 163, src = Conf.picture(g) ?? Art.iconUrl(g.icon), im = this.pic(src), tier = Conf.T[i], pop = this.pops?.[col.team + tier] > this.t - 300 ? 1.2 : 1;
          this.rr(c, cx - 74, 338, 148, 118, 22, 'rgba(43,18,54,.38)'); if (im.complete && im.naturalWidth) c.drawImage(im, cx - 66 - 4 * pop, 352 - 4 * pop, 74 * pop, 74 * pop); bomb ? this.bomb(cx + 38, 388, 0.72, tier) : this.apple(cx + 38, 392, 0.72, tier);
          this.text(`${bomb ? '−' : '+'}${fmt(this.cfg.tiers[tier][col.team])}`, cx, 436, 34, '#fff', { line: 8 });
        });
      });
      const age = Math.min(1, (this.t - this.msg.at) / 180), who = this.msg.who; c.save(); c.translate(540, 1836); c.scale(0.9 + 0.1 * ease(age), 0.9 + 0.1 * ease(age)); this.rr(c, -504, -42, 1008, 84, 42, INK);
      c.font = TEXT; const w = Math.min(860, c.measureText(this.msg.text).width); if (who) { c.drawImage(this.face({ user: who }), -w / 2 - 46, -34, 68, 68); } this.text(this.msg.text, who ? 34 : 0, 2, 34, '#fff', { max: 860, font: 'Nunito, Arial, sans-serif' }); c.restore();
      if (this.t - this.msg.at > 6000) { this.no = (this.no ?? 0) + 1; this.say(['Wie lang wird die Schlange?', `Bisheriger Rekord: ${fmt(Math.max(e.best, e.top))}`, `Äpfel gegen Bomben: ${fmt(e.wins.apfel)} zu ${fmt(e.wins.bombe)}`, 'Schafft sie das ganze Feld?'][this.no % 4]); }
    }
    finish() {
      const d = this.fin, c = this.c, k = ease(Math.min(1, (this.t - this.finAt) / 350)), y = 1080, won = d.winner === 'apfel'; c.fillStyle = `rgba(43,18,54,${0.62 * k})`; c.beginPath(); c.roundRect(X0, Y0, this.cfg.w * S, this.cfg.h * S, 24); c.fill(); c.save(); c.translate(540, y); c.scale(k, k);
      won ? this.apple(0, -270, 3.4, 'mittel') : this.bomb(0, -270, 3.4, 'gross'); if (!won && d.user) c.drawImage(this.face(d), -85, -345, 170, 170);
      this.text(won ? 'Feld geschafft!' : 'Bumm! Aus.', 0, -80, 120, '#ffe14d', { max: 920, line: 26 }); this.text(d.record ? `Neuer Rekord: ${fmt(d.length)}` : `Länge ${fmt(d.length)}`, 0, 24, 66, '#fff', { max: 900, line: 16 });
      if (won ? d.top.length : d.user) this.text(won ? `Danke an ${d.top.map(u => this.nick(u)).join(', ')}` : `Letzte Bombe: ${this.nick(d.user)}`, 0, 104, 44, '#ffd9a8', { max: 900, line: 12 }); this.text(`Neue Runde in ${Math.max(1, Math.ceil(this.e.left / 1000))}`, 0, 186, 44, '#fff', { line: 12 }); c.restore();
    }
    draw(dt) {
      const c = this.c, e = this.e; this.t += dt; c.setTransform(1, 0, 0, 1, 0, 0); this.shake *= Math.exp(-dt / 110); if (this.shake > 0.5) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); c.drawImage(this.bg, 0, 0); this.hud();
      for (const [cell, it] of e.items) {
        const [x, y] = this.at(cell), age = Math.min(1, (this.t - (this.born?.get(cell) ?? 0)) / 260), k = Q * ease(age) * { klein: 1, mittel: 1.15, gross: 1.4 }[it.tier] * (1 + Math.sin(this.t / 260 + cell) * 0.04);
        if (it.kind === 'bombe') { if (it.tier !== 'gross') { const r = (this.cfg.tiers[it.tier].radius + 0.5) * S; c.save(); c.beginPath(); c.rect(X0, Y0, this.cfg.w * S, this.cfg.h * S); c.clip(); c.fillStyle = `rgba(232,50,79,${0.1 + 0.12 * (1 - it.fuse / it.total)})`; c.beginPath(); c.roundRect(x - r, y - r, r * 2, r * 2, 22); c.fill(); c.restore(); } this.bomb(x, y, k, it.tier, it.fuse / it.total); } else this.apple(x, y, k, it.tier);
        if (it.user) { const s = 40 * k; c.drawImage(this.face(it), x - s / 2, y - s / 2 + 3, s, s); }
      }
      this.snake(e.phase === 'run' ? Math.min(1, e.acc / this.cfg.stepMs) : 1);
      for (const r of this.rings ?? []) { const a = (this.t - r.at) / 380; if (a < 1) { c.beginPath(); c.arc(r.x, r.y, r.r * ease(a), 0, 7); c.lineWidth = 26 * (1 - a); c.strokeStyle = `rgba(255,240,170,${1 - a})`; c.stroke(); } } this.rings = this.rings?.filter(r => this.t - r.at < 380);
      for (const b of this.bits) { b.life -= dt; b.vy += dt * 0.7; b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; c.globalAlpha = Math.max(0, Math.min(1, b.life / b.max * 1.6)); c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size / 2, 0, 7); c.fill(); } c.globalAlpha = 1; this.bits = this.bits.filter(b => b.life > 0 && b.y < 1950);
      for (const f of this.floats) { const a = (this.t - f.at) / 1100; c.globalAlpha = Math.max(0, Math.min(1, 2.4 - a * 2.4)); this.text(f.text, f.x, f.y - a * 70, 46 * f.k, f.color, { max: 460, line: 13 }); } c.globalAlpha = 1; this.floats = this.floats.filter(f => this.t - f.at < 1100);
      if (this.fin) this.finish();
    }
  };
}
