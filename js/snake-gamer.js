// Gezeichnete Gamer-Figur im Fenster oben links. Sie reagiert auf das Spiel und ist klar als Zeichnung zu erkennen.
{
  const INK = '#1b0d26', SKIN = '#f0b98d', DARK = '#d5946a', HAIR = '#3a2219', HOOD = '#1fa58c', DEEP = '#14776a', mix = (a, b, t) => a + (b - a) * t;
  // Ellenbogen und Hand je Haltung, rechte Seite; links gespiegelt um die Mitte
  const POSE = { tippen: [66, 178, 34, 206], jubel: [84, 112, 72, 46], schreck: [82, 122, 46, 84] };
  const MOOD = { freude: ['jubel', 1700], schreck: ['schreck', 1500], sieg: ['jubel', 7000], traurig: ['schreck', 5000] };
  globalThis.SnakeGamer = class {
    constructor(w, h) { this.w = w; this.h = h; this.room = this.paint(); this.pose = [...POSE.tippen]; this.mood = null; this.until = 0; this.eye = [0, 0]; }
    feel(mood, t) { if (['sieg', 'traurig'].includes(this.mood) && t < this.until && !['sieg', 'traurig'].includes(mood)) return; this.mood = mood; this.until = t + MOOD[mood][1]; }
    calm() { this.mood = null; }
    paint() {
      const e = document.createElement('canvas'); e.width = this.w; e.height = this.h; const c = e.getContext('2d'), g = c.createLinearGradient(0, 0, 0, this.h); g.addColorStop(0, '#2a1a4d'); g.addColorStop(1, '#4b2468'); c.fillStyle = g; c.fillRect(0, 0, this.w, this.h);
      const box = (x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); };
      // Fenster mit Nachthimmel
      box(18, 34, 82, 84, 6, INK); box(23, 39, 72, 74, 3, '#15265c'); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(76, 58, 9, 0, 7); c.fill(); c.fillStyle = '#15265c'; c.beginPath(); c.arc(72, 55, 8, 0, 7); c.fill(); for (const [x, y] of [[34, 50], [52, 62], [42, 74], [62, 80]]) box(x, y, 2.5, 2.5, 1, '#fff');
      for (const [x, y, w] of [[23, 92, 15], [40, 84, 13], [55, 96, 16], [73, 88, 22]]) { box(x, y, w, 113 - y, 0, '#0b1433'); for (let i = 0; i < 3; i++) box(x + 3 + i * 4, y + 5 + (i * 7) % 12, 2.4, 3, 0, '#ffd45c'); } box(57, 39, 4, 74, 0, INK);
      // Regal mit Pokal, Büchern und Pflanze
      box(w0(this.w) - 96, 84, 82, 7, 3, '#7a4b2c'); let x = this.w - 92; for (const [w, h, f] of [[8, 30, '#e8455f'], [7, 25, '#4aa3ff'], [9, 33, '#ffc23d']]) { box(x, 84 - h, w, h, 1.5, f); x += w + 1; }
      c.fillStyle = '#ffd04a'; c.beginPath(); c.moveTo(this.w - 60, 52); c.lineTo(this.w - 40, 52); c.quadraticCurveTo(this.w - 41, 71, this.w - 50, 72); c.quadraticCurveTo(this.w - 59, 71, this.w - 60, 52); c.fill(); box(this.w - 52, 71, 4, 8, 0, '#d99b1e'); box(this.w - 58, 78, 16, 6, 2, '#d99b1e');
      box(this.w - 33, 70, 15, 14, 3, '#c4663c'); c.strokeStyle = '#4fb357'; c.lineWidth = 5; c.lineCap = 'round'; for (const a of [-9, -2, 6, 11]) { c.beginPath(); c.moveTo(this.w - 26, 70); c.quadraticCurveTo(this.w - 26 + a / 3, 60, this.w - 26 + a, 52 + Math.abs(a) / 2); c.stroke(); }
      // Poster mit Schlange
      box(this.w - 88, 100, 58, 50, 4, INK); box(this.w - 85, 103, 52, 44, 2, '#153d2f'); c.strokeStyle = '#7ed957'; c.lineWidth = 7; c.beginPath(); c.moveTo(this.w - 77, 138); c.bezierCurveTo(this.w - 50, 146, this.w - 82, 114, this.w - 54, 118); c.bezierCurveTo(this.w - 40, 120, this.w - 42, 130, this.w - 48, 134); c.stroke(); c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(this.w - 62, 134, 4.5, 0, 7); c.fill();
      return e; function w0(w) { return w; }
    }
    draw(c, x, y, t, look) {
      if (this.mood && t > this.until) this.mood = null; const w = this.w, h = this.h, m = this.mood, up = m === 'freude' || m === 'sieg', bad = m === 'schreck' || m === 'traurig', want = POSE[m ? MOOD[m][0] : 'tippen']; this.pose = this.pose.map((v, i) => mix(v, want[i], 0.2));
      this.eye = this.eye.map((v, i) => mix(v, look[i], 0.12));
      const cx = w / 2, hop = up ? Math.abs(Math.sin(t / 130)) * 9 : 0, jit = m === 'schreck' ? Math.sin(t / 22) * 2 : 0, bob = Math.sin(t / 420) * 1.6, tilt = up ? Math.sin(t / 170) * 0.08 : m === 'traurig' ? 0.1 : Math.sin(t / 1300) * 0.035;
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, 22); c.clip(); c.translate(x, y); c.drawImage(this.room, 0, 0); c.lineJoin = c.lineCap = 'round';
      // Lichtleiste an der Decke, wechselt langsam die Farbe
      const hue = t / 25 % 360; for (const [l, a] of [[26, 0.12], [13, 0.25], [5, 1]]) { const g = c.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 3; i++) g.addColorStop(i / 3, `hsla(${hue + i * 50},95%,${a === 1 ? 72 : 60}%,${a})`); c.strokeStyle = g; c.lineWidth = l; c.beginPath(); c.moveTo(12, 16); c.lineTo(w - 12, 16); c.stroke(); }
      const line = (f, lw, ink = 3.5) => { c.lineWidth = lw + ink * 2; c.strokeStyle = INK; c.stroke(); c.lineWidth = lw; c.strokeStyle = f; c.stroke(); }, shape = (f, lw = 3.5) => { c.lineWidth = lw * 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = f; c.fill(); };
      // Stuhl
      c.beginPath(); c.roundRect(cx - 62, 48, 124, 190, 34); shape('#2b2f45'); c.beginPath(); c.roundRect(cx - 44, 60, 88, 170, 24); c.fillStyle = '#383e5c'; c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 53, 78); c.lineTo(cx + s * 53, 220); c.lineWidth = 6; c.strokeStyle = `hsl(${hue},85%,62%)`; c.stroke(); }
      c.translate(jit, bob - hop);
      // Körper
      c.beginPath(); c.moveTo(cx - 72, 250); c.bezierCurveTo(cx - 74, 170, cx - 58, 154, cx - 24, 146); c.lineTo(cx + 24, 146); c.bezierCurveTo(cx + 58, 154, cx + 74, 170, cx + 72, 250); c.closePath(); shape(HOOD);
      c.beginPath(); c.moveTo(cx - 34, 150); c.quadraticCurveTo(cx, 186, cx + 34, 150); c.quadraticCurveTo(cx, 134, cx - 34, 150); shape(DEEP, 2.5); c.beginPath(); c.roundRect(cx - 13, 128, 26, 32, 11); shape(DARK, 2);
      c.strokeStyle = '#e9fff9'; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * 12, 168); c.lineTo(cx + s * 13, 190); c.stroke(); }
      // Kopf
      c.save(); c.translate(cx, 142); c.rotate(tilt); c.translate(-cx, -142);
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 38, 104, 8, 11, 0, 0, 7); shape(SKIN, 2.5); }
      c.beginPath(); c.moveTo(cx - 37, 88); c.bezierCurveTo(cx - 38, 128, cx - 20, 146, cx, 146); c.bezierCurveTo(cx + 20, 146, cx + 38, 128, cx + 37, 88); c.bezierCurveTo(cx + 34, 52, cx - 34, 52, cx - 37, 88); shape(SKIN);
      c.save(); c.clip(); c.fillStyle = 'rgba(120,255,170,.16)'; c.beginPath(); c.ellipse(cx, 152, 40, 32 + Math.sin(t / 300) * 3, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { c.fillStyle = `rgba(255,90,90,${up ? 0.38 : 0.2})`; c.beginPath(); c.ellipse(cx + s * 24, 118, 8, 5, 0, 0, 7); c.fill(); } c.restore();
      // Gesicht
      const wide = bad ? 1.25 : up ? 1.05 : 1, blink = !m && t % 3700 < 120, ey = 101;
      for (const s of [-1, 1]) {
        const ex = cx + s * 15; if (blink || (up && t % 1200 < 700)) { c.beginPath(); up ? c.arc(ex, ey + 3, 7, 3.5, 5.9) : (c.moveTo(ex - 7, ey), c.lineTo(ex + 7, ey)); c.lineWidth = 3.6; c.strokeStyle = INK; c.stroke(); }
        else { c.beginPath(); c.ellipse(ex, ey, 8.5 * wide, 9.5 * wide, 0, 0, 7); shape('#fff', 1.6); const px = ex + this.eye[0] * 3.4, py = ey + 1 + this.eye[1] * 3.4; c.beginPath(); c.arc(px, py, bad ? 3.6 : 5, 0, 7); c.fillStyle = '#4a2a18'; c.fill(); c.beginPath(); c.arc(px + 1.6, py - 1.8, 1.7, 0, 7); c.fillStyle = '#fff'; c.fill(); }
        const by = bad ? 80 : up ? 82 : 86; c.beginPath(); c.moveTo(ex - s * 8, by + (bad ? -4 : 1)); c.quadraticCurveTo(ex, by - 4, ex + s * 9, by + (bad ? 4 : 1)); c.lineWidth = 5; c.strokeStyle = HAIR; c.stroke();
      }
      c.beginPath(); c.moveTo(cx - 1, 107); c.quadraticCurveTo(cx + 6, 116, cx - 2, 117); c.lineWidth = 2.6; c.strokeStyle = '#b8744c'; c.stroke();
      c.beginPath(); if (up) { c.moveTo(cx - 13, 123); c.quadraticCurveTo(cx, 126, cx + 13, 123); c.quadraticCurveTo(cx + 9, 141, cx, 141); c.quadraticCurveTo(cx - 9, 141, cx - 13, 123); shape('#8d1f3a', 1.6); c.beginPath(); c.ellipse(cx, 137, 6, 3, 0, 0, 7); c.fillStyle = '#ff7d8c'; c.fill(); } else if (m === 'schreck') { c.ellipse(cx, 131, 7, 9, 0, 0, 7); shape('#6d1630', 1.6); } else { m ? c.arc(cx, 137, 9, 3.6, 5.8) : c.arc(cx + 2, 120, 11, 0.6, 2.3); c.lineWidth = 3.4; c.strokeStyle = '#7d3524'; c.stroke(); }
      // Haare und Headset
      c.beginPath(); c.moveTo(cx - 40, 96); c.bezierCurveTo(cx - 50, 60, cx - 34, 38, cx - 8, 42); c.bezierCurveTo(cx - 2, 32, cx + 14, 34, cx + 14, 42); c.bezierCurveTo(cx + 40, 42, cx + 48, 66, cx + 40, 96); c.quadraticCurveTo(cx + 36, 80, cx + 28, 74); c.quadraticCurveTo(cx + 20, 84, cx + 6, 73); c.quadraticCurveTo(cx - 4, 86, cx - 16, 73); c.quadraticCurveTo(cx - 32, 80, cx - 40, 96); shape(HAIR); c.beginPath(); c.moveTo(cx - 24, 56); c.quadraticCurveTo(cx - 8, 48, cx + 6, 52); c.lineWidth = 4; c.strokeStyle = '#6a4231'; c.stroke();
      c.beginPath(); c.arc(cx, 90, 47, 3.35, 6.07); line('#eceaf5', 7); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(cx + s * 46 - 10, 82, 20, 36, 9); shape('#eceaf5'); c.beginPath(); c.roundRect(cx + s * 47 - 4, 91, 8, 18, 4); c.fillStyle = `hsl(${hue + 120},90%,58%)`; c.fill(); }
      c.beginPath(); c.moveTo(cx - 45, 116); c.quadraticCurveTo(cx - 42, 138, cx - 22, 137); line('#4b4960', 4, 2); c.beginPath(); c.ellipse(cx - 20, 137, 7, 5, 0, 0, 7); shape('#2b2a38', 2); c.restore();
      // Arme
      const [ax, ay, hx, hy] = this.pose; for (const s of [-1, 1]) {
        const tap = m ? 0 : Math.max(0, Math.sin(t / 85 + s * 1.7)) * 5, wave = up ? Math.sin(t / 120 + s) * 7 : 0, X = cx + s * (hx + wave), Y = hy - tap; c.beginPath(); c.moveTo(cx + s * 58, 176); c.quadraticCurveTo(cx + s * (ax + 8), ay + 6, X, Y); line(HOOD, 21); c.beginPath(); c.moveTo(mix(cx + s * ax, X, 0.72), mix(ay, Y, 0.72)); c.lineTo(X, Y); line(DEEP, 21, 0);
        c.beginPath(); c.arc(X, Y - (up ? 7 : 2), 13, 0, 7); shape(SKIN, 3); if (up || bad) for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(X + i * 7, Y - 14); c.lineTo(X + i * 8.5, Y - 23); line(SKIN, 6, 2); }
      }
      c.translate(-jit, hop - bob);
      // Tisch mit leuchtender Tastatur
      c.fillStyle = INK; c.fillRect(0, h - 19, w, 19); c.fillStyle = '#3b2352'; c.fillRect(0, h - 15, w, 15); c.beginPath(); c.roundRect(cx - 62, h - 20, 124, 14, 5); shape('#1c1a2b', 2); for (let i = 0; i < 11; i++) { c.beginPath(); c.roundRect(cx - 56 + i * 10.3, h - 17, 8, 8, 2); c.fillStyle = `hsl(${hue + i * 22},85%,62%)`; c.fill(); }
      c.restore(); c.beginPath(); c.roundRect(x, y, w, h, 22); c.lineWidth = 5; c.strokeStyle = bad ? '#ff4d5e' : up ? '#7ed957' : '#8a5cff'; c.stroke();
    }
  };
}
