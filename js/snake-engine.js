// Regeln für „Snake: Apfel oder Bombe“, ohne Grafik.
// Die Schlange folgt einem Rundweg durch alle Felder und kürzt nur ab, wenn der Weg vor ihrem Schwanz bleibt.
// Alle Körperteile liegen deshalb immer in Reihenfolge auf dem Rundweg: Sie kann nie in sich selbst laufen.
globalThis.SnakeEngine = class {
  constructor(bus, cfg, random = Math.random, saved = {}) {
    this.bus = bus; this.cfg = cfg; this.rnd = random; this.W = cfg.w; this.H = cfg.h; this.N = cfg.w * cfg.h;
    this.wins = { apfel: saved.apfel || 0, bombe: saved.bombe || 0 }; this.best = saved.best || 0;
    this.queue = []; this.likes = new Map(); this.followed = new Set(); this.board = { apfel: new Map(), bombe: new Map() }; this.quiet = 0; this.round = 0; this.clock = 0;
    bus.on('gift', g => this.gift(g)).on('taps', l => l.forEach(t => this.taps(t))).on('follow', f => this.follow(f)).on('chat', m => this.chat(m)); this.wrote = new Map();
  }
  // Zufälliger Rundweg: Außenkante eines Zufallsbaums auf einem halb so feinen Raster
  makeCycle() {
    const { W, H } = this, w = W / 2, h = H / 2, seen = new Set([0]), stack = [0], open = new Set(); // open: verbundene Nachbarn "a>b"
    while (stack.length) {
      const c = stack.at(-1), x = c % w, y = c / w | 0, to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h).map(([a, b]) => b * w + a).filter(n => !seen.has(n));
      if (!to.length) { stack.pop(); continue; }
      const n = to[Math.floor(this.rnd() * to.length)]; seen.add(n); open.add(c + '>' + n).add(n + '>' + c); stack.push(n);
    }
    // Im Uhrzeigersinn an der Wand entlang; offene Seiten führen in die Nachbarzelle
    this.next = Array.from({ length: this.N }, (_, i) => {
      const x = i % W, y = i / W | 0, a = x >> 1, b = y >> 1, c = b * w + a, L = x % 2 === 0, T = y % 2 === 0, has = (dx, dy) => open.has(c + '>' + (c + dy * w + dx));
      if (T && L) return has(0, -1) ? i - W : i + 1;
      if (T) return has(1, 0) ? i + 1 : i + W;
      if (!L) return has(0, 1) ? i + W : i - 1;
      return has(-1, 0) ? i - 1 : i - W;
    });
    this.pos = new Array(this.N); for (let c = 0, i = 0; i < this.N; i++, c = this.next[c]) this.pos[c] = i;
  }
  ahead(from, to) { return (this.pos[to] - this.pos[from] + this.N) % this.N || this.N; } // Schritte auf dem Rundweg
  get heading() { const d = this.body[0] - this.prev[0]; return d === 1 ? 'rechts' : d === -1 ? 'links' : d > 0 ? 'runter' : d < 0 ? 'hoch' : null; }
  near(c) { const x = c % this.W; return [x + 1 < this.W && c + 1, x > 0 && c - 1, c + this.W < this.N && c + this.W, c >= this.W && c - this.W].filter(n => n !== false); }
  dist(a, b) { const W = this.W; return Math.max(Math.abs(a % W - b % W), Math.abs((a / W | 0) - (b / W | 0))); }

  start() {
    this.round++; this.makeCycle(); this.items = new Map(); this.grow = []; this.phase = 'run'; this.acc = 0; this.helped = new Map();
    let c = Math.floor(this.rnd() * this.N); this.body = [c]; for (let i = 1; i < this.cfg.start; i++) this.body.unshift(c = this.next[c]);
    this.owners = this.body.map(() => null); this.prev = [...this.body]; this.top = this.body.length;
    this.bus.emit('snake:start', { round: this.round }); this.fill();
  }
  tick(ms) {
    if (!this.phase) return; this.clock += ms;
    if (this.phase === 'end') { if ((this.left -= ms) <= 0) this.start(); return; }
    for (const [c, it] of [...this.items]) if (it.kind === 'bombe' && this.items.get(c) === it && (it.fuse -= ms) <= 0) { this.boom(c, it, false); if (this.phase !== 'run') return; }
    this.acc += ms; while (this.phase === 'run' && this.acc >= this.pace) { this.acc -= this.pace; this.step(); }
    if (this.phase !== 'run') return;
    // Ist gerade nichts los, kommen von selbst ein paar Äpfel dazu
    this.quiet = this.queue.length || this.count('apfel') > 1 ? 0 : this.quiet + ms;
    if (this.quiet >= this.cfg.wave.everyMs) { this.quiet = 0; for (let i = 0; i < this.cfg.wave.apples; i++) this.queue.push({ kind: 'apfel', tier: 'klein', value: 1 }); this.bus.emit('snake:wave', { count: this.cfg.wave.apples }); }
    this.fill();
  }

  // Liegt viel Futter da, wird die Schlange schneller
  get pace() { return this.cfg.stepMs - (this.cfg.stepMs - this.cfg.fastMs) * Math.min(1, this.count('apfel') / 25); }
  count(k) { let n = 0; for (const i of this.items.values()) if (i.kind === k) n++; return n; }

  // ---------- Weg ----------
  target() {
    const h = this.body[0]; let best = null, score = 1e9;
    for (const [c, it] of this.items) if (it.kind === 'apfel') { const s = this.ahead(h, c) / (1 + Math.log2(it.value)); if (s < score) { score = s; best = c; } }
    return best;
  }
  // Kommt man von hier noch ein paar Schritte ohne Bombe weiter?
  clear(c, tail, depth) { return depth === 0 || this.near(c).some(n => this.ahead(c, n) < this.ahead(c, tail) && this.items.get(n)?.kind !== 'bombe' && this.clear(n, tail, depth - 1)); }
  choose() {
    const h = this.body[0], tail = this.body.at(-1), room = this.ahead(h, tail), food = this.target(), goal = food === null ? 1 : this.ahead(h, food);
    const safe = this.near(h).filter(n => this.ahead(h, n) < room), free = safe.filter(n => this.items.get(n)?.kind !== 'bombe'), good = free.filter(n => this.clear(n, tail, 3));
    const pick = l => { const on = l.filter(n => this.ahead(h, n) <= goal).sort((a, b) => this.ahead(h, b) - this.ahead(h, a)); return on[0] ?? l.sort((a, b) => this.ahead(h, a) - this.ahead(h, b))[0]; };
    return pick(good) ?? pick(free) ?? this.next[h]; // der nächste Schritt auf dem Rundweg ist nie der eigene Körper
  }
  step() {
    const to = this.choose(), tail = this.body.at(-1), it = this.items.get(to); this.prev = [...this.body];
    if (this.grow.length && to !== tail) this.owners.push(this.grow.shift()); else this.body.pop();
    if (this.body.includes(to)) throw new Error('Schlange in sich selbst'); // darf nie passieren, siehe Tests
    this.body.unshift(to); this.top = Math.max(this.top, this.body.length);
    if (it) {
      if (it.kind === 'bombe') this.boom(to, it, true);
      else { this.items.delete(to); for (let i = 0; i < it.value && this.body.length + this.grow.length < this.N; i++) this.grow.push(it.user ? { user: it.user, pic: it.pic } : null); this.bus.emit('snake:eat', { cell: to, ...it }); }
    }
    if (this.phase === 'run' && this.body.length === this.N) this.end('apfel');
  }
  boom(cell, it, touched) {
    this.items.delete(cell); const r = this.cfg.tiers[it.tier].radius, hit = touched || this.body.some(c => this.dist(c, cell) <= r);
    // Kleine Geschenkbomben kürzen nur bis zur Mindestlänge; dicke Bomben und Bomben aus dem Chat können die Runde beenden
    const left = this.body.length - it.value, dead = hit && left < this.cfg.min && (it.tier !== 'klein' || it.chat), lost = dead || !hit ? [] : this.body.splice(Math.max(this.cfg.min, left));
    if (lost.length) { this.owners.length = this.body.length; this.prev.length = Math.min(this.prev.length, this.body.length); }
    this.bus.emit('snake:boom', { cell, hit, radius: r, lost, ...it, dead });
    if (dead) this.end('bombe', it.user, it.pic);
  }
  end(winner, user, pic) {
    this.phase = 'end'; this.left = this.cfg.breakMs; this.wins[winner]++; const record = this.top > this.best; if (record) this.best = this.top;
    const star = [...this.helped.values()].sort((a, b) => b.n - a.n)[0] ?? null;
    this.bus.emit('snake:end', { winner, user, pic, length: this.top, record, wins: { ...this.wins }, best: this.best, star });
  }

  // ---------- Äpfel und Bomben ----------
  // Sehr große Mengen werden zu höchstens 320 stärkeren Teilen gebündelt, es geht nichts verloren.
  add(kind, tier, pieces, user, pic, value = 1, extra = {}) {
    const parts = Math.min(320, pieces); for (let i = 0; i < parts; i++) if (this.queue.length < 5000) this.queue.push({ kind, tier, value: value * (Math.floor(pieces / parts) + (i < pieces % parts ? 1 : 0)), user, pic, ...extra });
    const list = this.board[kind], old = list.get(user); list.set(user, { user, pic: pic ?? old?.pic, n: (old?.n ?? 0) + pieces * value });
    if (list.size > 3000) list.delete([...list.values()].sort((a, b) => a.n - b.n)[0].user);
    if (kind === 'apfel') { const h = this.helped?.get(user); this.helped?.set(user, { user, pic: pic ?? h?.pic, n: (h?.n ?? 0) + pieces * value }); }
    this.best5 = null;
  }
  top5(kind) { this.best5 ??= {}; return this.best5[kind] ??= [...this.board[kind].values()].sort((a, b) => b.n - a.n).slice(0, 5); }
  put(it, cell) { if (it.kind === 'bombe') it.fuse = it.total = this.cfg.fuseMs; this.items.set(cell, it); this.bus.emit('snake:item', { cell, ...it }); }
  fill() {
    const count = k => this.count(k), free = () => { const b = new Set(this.body), l = []; for (let c = 0; c < this.N; c++) if (!b.has(c) && !this.items.has(c)) l.push(c); return l; };
    for (const kind of ['apfel', 'bombe']) {
      let n = count(kind), drop = 0;
      while (n < this.cfg.max[kind] && drop++ < 2) { // fallen nacheinander, nicht alle auf einmal
        const i = this.queue.findIndex(q => q.kind === kind); if (i < 0) break;
        const f = free(), h = this.body[0], away = f.filter(c => this.dist(c, h) >= 2); if (!f.length) break;
        const r = this.cfg.tiers[this.queue[i].tier].radius, close = kind === 'bombe' ? away.filter(c => this.body.some(b => this.dist(b, c) <= r)) : [], l = close.length ? close : away.length ? away : f;
        this.put(this.queue.splice(i, 1)[0], l[Math.floor(this.rnd() * l.length)]); n++;
      }
    }
    if (!count('apfel')) { const f = free(); if (f.length) this.put({ kind: 'apfel', tier: 'klein', value: 1 }, f[Math.floor(this.rnd() * f.length)]); }
  }

  // ---------- Zuschauer ----------
  name(u) { return String(u ?? '').trim().slice(0, 24) || 'Zuschauer'; }
  gift({ user, pic, gift, count, coins }) {
    gift = String(gift ?? '').trim(); if (!gift) return; user = this.name(user); coins = Number(coins) || 0;
    // Geschenke außerhalb der Tabelle bringen nach ihrem Preis Äpfel
    const def = Conf.findGift(this.cfg, gift) ?? { team: 'apfel', tier: coins >= 400 ? 'gross' : coins >= 15 ? 'mittel' : 'klein' };
    const n = Math.min(9999, Math.max(1, Math.floor(Number(count)) || 1)); const [pieces, value] = this.cfg.tiers[def.tier][def.team]; this.add(def.team, def.tier, n * pieces, user, pic, value);
    this.bus.emit('snake:gift', { user, pic, gift, kind: def.team, tier: def.tier, count: n, total: n * pieces, value });
  }
  taps({ user, pic, count }) {
    if (!(count > 0)) return; user = this.name(user); const sum = (this.likes.get(user) ?? 0) + Math.min(1000, count), n = Math.floor(sum / this.cfg.likesPerApple);
    this.likes.delete(user); this.likes.set(user, sum % this.cfg.likesPerApple); if (this.likes.size > 5000) this.likes.delete(this.likes.keys().next().value);
    if (n && this.queue.length < 600) { this.add('apfel', 'klein', n, user, pic, 1, { like: true }); this.bus.emit('snake:free', { kind: 'likes', user, pic, count: n }); }
  }
  // Kommentar „Apfel“ oder „Bombe“: kostenlos, je Zuschauer nur alle paar Sekunden. Nur mit chatPlay.on
  chat({ user, text, pic }) {
    const o = this.cfg.chatPlay; if (!o.on) return; const t = String(text ?? '').trim().toLowerCase(), b = /bomb|💣/.test(t) || /^b+[!. ]*$/.test(t), a = /[aä]pfel|apple|🍎/.test(t) || /^a+[!. ]*$/.test(t); if (a === b) return;
    user = this.name(user); if (this.clock - (this.wrote.get(user) ?? -1e9) < o.everyMs || this.queue.length > 600) return;
    this.wrote.delete(user); this.wrote.set(user, this.clock); if (this.wrote.size > 5000) this.wrote.delete(this.wrote.keys().next().value);
    b ? this.add('bombe', 'klein', 1, user, pic, o.bomb, { chat: true }) : this.add('apfel', 'klein', o.apples, user, pic); this.bus.emit('snake:free', { kind: 'chat', item: b ? 'bombe' : 'apfel', user, pic, count: b ? 1 : o.apples });
  }
  follow({ user, id, pic }) {
    user = this.name(user); const key = String(id ?? user); if (this.followed.has(key)) return; this.followed.add(key); if (this.followed.size > 20000) this.followed.delete(this.followed.values().next().value);
    this.add('apfel', 'klein', this.cfg.followApples, user, pic, 1, { like: true }); this.bus.emit('snake:free', { kind: 'follow', user, pic, count: this.cfg.followApples });
  }
};
globalThis.SNAKE = {
  w: 18, h: 18, start: 8, min: 3, stepMs: 110, fastMs: 62, fuseMs: 3500, breakMs: 7000, max: { apfel: 130, bombe: 24 }, likesPerApple: 20, followApples: 10, chatPlay: { on: false, everyMs: 8000, apples: 2, bomb: 5 }, // Kommentare „Apfel“ und „Bombe“ statt Geschenktabelle, solange keine Geschenke möglich sind
  tapTip: { on: false, everyMs: 80000, showMs: 5000 }, // Hinweis „Doppelt tippen“, nur wenn gerade keine Likes kommen
  giftTable: true, // false zeigt statt der Geschenke nur den Spielstand; Geschenke wirken trotzdem
  showRules: true, // false blendet die Like- und Follow-Regel im Bild aus
  wave: { everyMs: 15000, apples: 4 },
  // [Stück, Wirkung je Stück]
  tiers: { klein: { apfel: [20, 1], bombe: [6, 2], radius: 1 }, mittel: { apfel: [100, 1], bombe: [15, 5], radius: 2 }, gross: { apfel: [320, 1], bombe: [1, 200], radius: 99 } },
  chat: { block: '' },
  columns: [{ team: 'apfel', gifts: [['rose', 'Rose'], ['donut', 'Donut, Doughnut'], ['galaxy', 'Galaxy']] }, { team: 'bombe', gifts: [['gg', 'GG'], ['parfum', 'Perfume'], ['feuerwerk', 'Fireworks']] }]
    .map(c => ({ ...c, gifts: c.gifts.map(([icon, name]) => ({ icon, name })) })),
};
