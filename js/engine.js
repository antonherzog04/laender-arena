// Spielregeln, ohne Grafik.
// Eingang: gift, chat, follow, likes, taps, fight, cmd:*. Ausgang: round:*, state, enter, action, bonus, likes:state, visit, captain, finale, wish, wished, blow, out, join.
globalThis.Engine = class {
  constructor(bus, getConfig, random = Math.random, wins = {}) {
    this.wins = { ...wins }; // Siege je Land, bleiben über alle Runden erhalten
    this.bus = bus; this.cfg = getConfig; this.rnd = random;
    this.phase = 'idle'; this.paused = false; this.round = 0; this.clock = 0; this.left = 0; this.alone = 0;
    this.fighters = new Map(); this.users = new Map(); this.pending = []; this.champion = null; this.lastWinner = null;
    this.followed = new Set(); this.visits = new Map(); this.wishes = new Map(); this.busy = new Set(); this.tapped = new Map(); this.likeBase = null; this.likeRoom = null;
    bus.on('cmd:resetwins', () => { this.wins = {}; bus.emit('wins', { wins: {} }); this.state(); });
    bus.on('gift', g => this.gift(g)).on('chat', c => this.chat(c)).on('fight', f => this.fight(f)).on('follow', f => this.follow(f)).on('likes', l => this.likes(l)).on('taps', l => l.forEach(t => this.taps(t)))
      .on('cmd:restart', () => { this.champion = null; this.start(); }).on('cmd:end', () => ['wait', 'run'].includes(this.phase) && this.end())
      .on('cmd:pause', () => this.setPaused(!this.paused));
  }
  get active() { return (this.phase === 'wait' || this.phase === 'run') && !this.paused; }
  countries() { return [...this.fighters.values()].filter(f => f.id !== Conf.SHARK.id); }
  ranking() { return this.countries().sort((a, b) => b.hp - a.hp || b.gifted - a.gifted || a.since - b.since); }

  // Neue Runde: Der Champion bleibt mit 1 Leben. Der Countdown startet mit dem ersten Land, auch ohne Gegner.
  start() {
    this.round++; this.phase = 'wait'; this.left = this.cfg().roundSec * 1000; this.alone = 0;
    this.grant(); this.fighters.clear(); this.fans = new Map(); this.busy = new Set(); this.tapped = new Map(); this.finale = false;
    this.caps = new Map(this.champion?.user ? [[this.champion.id, { user: this.champion.user, points: 0 }]] : []); // wer je Land am meisten geschenkt hat
    this.bus.emit('round:start', { round: this.round, champion: this.champion });
    if (this.champion) this.enter(this.champion.id, 1);
    this.state();
    if (this.paused) this.setPaused(false); else this.flush();
  }
  // Wunschland: tauscht das meistgewünschte Land gegen eins, das zuletzt niemand gespielt hat. Die ersten fünf Länder bleiben immer, ebenso die Geschenke der Spalte.
  grant() {
    const c = this.cfg(), [id, users] = [...this.wishes].sort((a, b) => b[1].size - a[1].size)[0] ?? [];
    if (!id || !c.wish.on || users.size < c.wish.users) return;
    const col = c.columns.findLast((k, i) => i >= 5 && !this.busy.has(k.team) && k.team !== this.champion?.id); if (!col) return;
    const old = col.team; col.team = id; this.wishes.delete(id); this.bus.emit('wish', { team: id, old });
  }
  setPaused(p) { this.paused = p; this.bus.emit('round:pause', { paused: p }); if (!p) this.flush(); }
  // Geschenke aus Pause und Siegerehrung gehen nicht verloren.
  flush() { if (!this.active) return; const p = this.pending; this.pending = []; p.forEach(g => (typeof g === 'function' ? g() : this.gift(g))); }

  tick(ms) {
    if (this.paused || this.phase === 'idle') return;
    this.clock += ms;
    if (this.phase !== 'wait') this.left = Math.max(0, this.left - ms);
    if (this.left === 0) return this.phase === 'run' ? this.end() : this.start();
    if (this.phase === 'run' && !this.finale && this.factor > 1) { this.finale = true; this.bus.emit('finale', { factor: this.factor }); }
    if (this.phase !== 'end') this.fillArena(ms);
    this.bus.emit('round:tick', { round: this.round, phase: this.phase, left: this.left, alone: this.countries().length < 2, chatOpen: this.chatOpen });
  }
  // Endspurt: höchstens das letzte Drittel der Runde
  get factor() { const c = this.cfg(); return c.finale.on && this.phase === 'run' && this.left <= Math.min(c.finale.sec, c.roundSec / 3) * 1000 ? 2 : 1; }
  // Fehlt ein Gegner, kommt erst der Hai und später ein Land von selbst.
  fillArena(ms) {
    const c = this.cfg(), list = this.countries();
    if (list.length > 1) { this.alone = 0; return; }
    const before = this.alone; this.alone += ms;
    const reached = s => before < s * 1000 && this.alone >= s * 1000;
    if (c.shark.on && list.length === 1 && !this.fighters.has(Conf.SHARK.id) && reached(c.shark.waitSec)) this.enter(Conf.SHARK.id, c.shark.hp);
    // Schickt gerade niemand etwas, geht es schneller weiter, damit immer gekämpft wird
    const quiet = this.clock - (this.giftAt ?? -1e9) > 60000, wait = quiet ? Math.min(c.autoFill.waitSec, 3) : c.autoFill.waitSec;
    if (c.autoFill.on && before < wait * 1000 && this.alone >= wait * 1000) {
      const free = c.columns.map(k => k.team).filter(t => !this.fighters.has(t));
      for (let i = list.length; i < 2 && free.length; i++) this.enter(free.splice(Math.floor(this.rnd() * free.length), 1)[0], 5);
      this.state();
    }
  }

  enter(id, hp) {
    const f = { id, hp, max: hp, gifted: 0, since: this.clock, safe: this.clock + 1500, frozen: 0, champion: this.champion?.id === id, wins: this.wins[id] ?? 0 };
    this.fighters.set(id, f); this.bus.emit('enter', { ...f, captain: this.caps.get(id)?.user });
    if (this.phase === 'wait' && this.countries().length) { this.phase = 'run'; this.bus.emit('round:go', { round: this.round }); }
    return f;
  }
  hurt(f, n) { const loss = Math.min(f.hp, n); f.hp -= loss; return loss; }
  check(f, by) {
    if (f.hp > 0 || !this.fighters.delete(f.id)) return;
    if (this.champion?.id === f.id) this.champion = null; // Die Krone geht verloren, die gesammelten Siege bleiben
    this.bus.emit('out', { team: f.id, by: by.id });
    if (f.id === Conf.SHARK.id && by.hp > 0) { by.hp += 5; by.max = Math.max(by.max, by.hp); }
    // Ohne Gegner zieht der Hai wieder ab
    if (by.id === Conf.SHARK.id && !this.countries().length) { this.fighters.delete(by.id); this.bus.emit('out', { team: by.id, by: null }); }
    this.alone = 0;
  }
  // Die Szene meldet eine Berührung (beide schlagen) oder mit shot einen Treffer von a auf b.
  fight({ a, b, shot }) {
    const pair = [this.fighters.get(a), this.fighters.get(b)];
    if (!this.active || !pair[0] || !pair[1] || a === b) return;
    if (!shot && this.rnd() < 0.5) pair.reverse();
    const hits = [];
    for (const [from, to] of shot ? [pair] : [pair, [pair[1], pair[0]]]) {
      if (from.hp <= 0 || from.frozen > this.clock) continue;
      const chance = from.id === Conf.SHARK.id ? 0.45 : 0.75, blocked = to.safe > this.clock || this.rnd() >= chance;
      const loss = blocked ? 0 : this.hurt(to, 1 + Math.floor(from.hp / 20));
      hits.push({ from: from.id, team: to.id, loss, blocked });
    }
    this.bus.emit('blow', { a, b, hits, shot: !!shot });
    pair.forEach((f, i) => this.check(f, pair[1 - i])); this.state();
  }

  end() {
    const best = this.ranking()[0] ?? null; let fan = null;
    if (best) {
      this.champion = { id: best.id }; this.lastWinner = best.id;
      this.wins[best.id] = (this.wins[best.id] ?? 0) + 1; this.bus.emit('wins', { wins: { ...this.wins } });
      for (const [k, points] of this.fans) { const [team, user] = JSON.parse(k); if (team === best.id && (!fan || points > fan.points)) fan = { user, points }; }
    } else this.champion = null;
    const sums = new Map(); for (const [k, points] of this.fans) { const u = JSON.parse(k)[1]; sums.set(u, (sums.get(u) ?? 0) + points); }
    const top = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([user, points]) => ({ user, points }));
    if (best && fan) this.champion.user = fan.user; else if (best) this.champion.user = this.caps.get(best.id)?.user;
    this.phase = 'end'; this.left = this.cfg().breakSec * 1000;
    this.bus.emit('round:end', { round: this.round, winner: best?.id ?? null, points: best?.hp ?? 0, wins: best ? this.wins[best.id] : 0, fan, top });
  }
  state() { this.bus.emit('state', { fighters: [...this.ranking(), ...[this.fighters.get(Conf.SHARK.id)].filter(Boolean)].map(({ id, hp, max }) => ({ id, hp, max, wins: this.wins[id] ?? 0 })) }); }

  // Jeder neue Follower stärkt einmalig sein Land aus dem Kommentar, sonst das schwächste.
  follow({ user, id }) {
    const c = this.cfg(); if (!c.follow.on) return;
    user = this.cleanUser(user); const key = String(id ?? user);
    if (this.followed.has(key)) return;
    this.followed.add(key); if (this.followed.size > 20000) this.followed.delete(this.followed.values().next().value);
    this.whenActive(() => {
      const ids = this.cfg().columns.map(k => k.team), fav = this.users.get(user), team = ids.includes(fav) ? fav : this.ranking().at(-1)?.id ?? ids[Math.floor(this.rnd() * ids.length)];
      this.bonus('follow', [team], this.cfg().follow.points, { user });
    });
  }
  // TikTok meldet den Gesamtstand des Lives. Jede volle Stufe stärkt alle Länder in der Arena.
  likes({ total, room = '' }) {
    const c = this.cfg().likes; total = Math.floor(Number(total)); if (!(total >= 0)) return;
    if (this.likeBase === null || room !== this.likeRoom) { this.likeBase = total; this.likeRoom = room; }
    if (total < this.likeBase) return; // verspätete Meldung
    const steps = Math.floor(total / c.every) - Math.floor(this.likeBase / c.every); this.likeBase = total;
    this.bus.emit('likes:state', { total, now: total % c.every, every: c.every });
    if (c.on && steps > 0) this.whenActive(() => {
      if (!this.countries().length) { const ids = this.cfg().columns.map(k => k.team); this.enter(ids[Math.floor(this.rnd() * ids.length)], 0); }
      this.bonus('likes', this.countries().map(f => f.id), this.cfg().likes.points * Math.min(steps, 10), { total: total - (total % c.every) });
    });
  }
  // Eigene Likes stärken das eigene Land, ohne bekanntes Land das schwächste in der Arena.
  taps({ user, count }) {
    const c = this.cfg().taps; if (!c.on || !this.active || !(count > 0)) return;
    user = this.cleanUser(user); const t = this.tapped.get(user) ?? { sum: 0, got: 0 }; if (!this.tapped.has(user) && this.tapped.size >= 5000) return;
    t.sum += Math.min(count, 1000); this.tapped.set(user, t);
    const due = Math.min(c.max, Math.floor(t.sum / c.every)) - t.got; if (due <= 0) return;
    const fav = this.users.get(user), known = this.cfg().columns.some(k => k.team === fav), team = known ? (this.fighters.has(fav) || this.chatOpen ? fav : null) : this.ranking().at(-1)?.id;
    if (!team) return; t.got += due; this.bonus('taps', [team], c.points * due, { user, taps: c.every * due });
  }
  whenActive(fn) { if (this.active) fn(); else if (this.pending.length < 2000) this.pending.push(fn); }
  bonus(kind, teams, points, extra) {
    this.giftAt = this.clock;
    for (const id of teams) { const f = this.fighters.get(id) ?? this.enter(id, 0); f.hp = Math.min(9999999, f.hp + points); f.max = Math.max(f.max, f.hp); f.safe = Math.max(f.safe, this.clock + 1500); }
    this.bus.emit('bonus', { kind, teams, points, ...extra }); this.state();
  }

  // Ein Kommentar mit Ländername merkt das Land für Geschenke, die keiner Spalte zugeordnet sind.
  // Spendet gerade niemand, bringt der Kommentar das Land mit wenig Leben in die Arena.
  get chatOpen() { const c = this.cfg().comment; return c.on && this.clock - (this.paidAt ?? -1e12) >= c.quietSec * 1000; }
  chat({ user, text, pic }) {
    const flags = new Set(); // 🇹🇷 zählt wie TR
    text = String(text ?? '').replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, f => { flags.add([...f].map(x => String.fromCharCode(x.codePointAt(0) - 0x1F1E6 + 65)).join('')); return ' '; });
    const words = text.toLowerCase().match(/[\p{L}]+/gu) ?? [], line = ` ${words.join(' ')} `;
    const cols = this.cfg().columns.map(c => c.team), all = Conf.TEAMS.filter(t => !t.flag.c || t.id.length === 2).map(t => t.id), id = [...cols, ...all.filter(t => !cols.includes(t))].find(t => { const d = Conf.team(t); return flags.has(t) || [d.name, d.id, ...d.alias].some(a => { a = a.toLowerCase(); return words.length === 1 ? words[0] === a : a.length > 2 && line.includes(` ${a} `); }); });
    if (!id) return;
    user = this.cleanUser(user);
    if (!cols.includes(id)) {
      if (!this.cfg().wish.on) return;
      const set = this.wishes.get(id) ?? new Set(), n = set.size; if (n < 500) set.add(user); this.wishes.set(id, set);
      if (set.size > n) this.bus.emit('wished', { team: id, count: set.size, need: this.cfg().wish.users }); return;
    }
    this.busy.add(id);
    if (this.users.get(user) !== id) {
      this.users.delete(user); this.users.set(user, id); if (this.users.size > 5000) this.users.delete(this.users.keys().next().value);
      this.bus.emit('join', { user, team: id });
    }
    if (!this.chatOpen || this.fighters.has(id) || this.clock - (this.visits.get(user) ?? -1e9) < 20000) return;
    this.visits.delete(user); this.visits.set(user, this.clock); if (this.visits.size > 5000) this.visits.delete(this.visits.keys().next().value);
    this.whenActive(() => { if (this.fighters.has(id) || !this.chatOpen) return; this.enter(id, this.cfg().comment.points); this.bus.emit('visit', { user, team: id, pic }); this.state(); });
  }
  cleanUser(u) { return String(u ?? '').trim().slice(0, 24) || 'Zuschauer'; }

  gift(g) {
    if (!this.active) { if (this.pending.length < 2000) this.pending.push(g); return; }
    const c = this.cfg(), name = String(g.gift ?? '').trim(); if (!name) return;
    this.giftAt = this.paidAt = this.clock;
    const user = this.cleanUser(g.user), ids = c.columns.map(k => k.team);
    let def = Conf.findGift(c, name); // nicht zugeordnete Geschenke zählen nach ihrem Preis
    if (!def) { const fav = this.users.get(user), weak = this.ranking().at(-1)?.id, coins = Math.max(0, Number(g.coins) || 0); def = { tier: coins >= 400 ? 'gross' : coins >= 15 ? 'mittel' : 'klein', icon: 'paket', img: Conf.liveGift(name)?.data, team: ids.includes(fav) ? fav : weak ?? ids[0], points: Math.floor(coins / 10) }; }
    const { action, points: tierPoints } = c.tiers[def.tier], base = Math.max(tierPoints, def.points ?? 0), count = Math.min(9999, Math.max(1, Math.floor(Number(g.count)) || 1)), points = base * count * this.factor;
    this.busy.add(def.team); const f = this.fighters.get(def.team) ?? this.enter(def.team, 0), hits = []; let ms = 0;
    f.hp = Math.min(9999999, f.hp + points); f.max = Math.max(f.max, f.hp); f.gifted += points; f.safe = Math.max(f.safe, this.clock + 1500);
    const rivals = [...this.fighters.values()].filter(x => x !== f).sort((a, b) => b.hp - a.hp);
    const hit = (x, n) => { const blocked = x.safe > this.clock; hits.push({ team: x.id, blocked, loss: blocked ? 0 : this.hurt(x, Math.max(1, Math.round(n))) }); };
    if (action === 'wurf' && rivals[0]) hit(rivals[0], points / 2);
    if (action === 'welle') rivals.forEach(x => hit(x, points / 10));
    if (action === 'schild') { ms = 15000; f.safe = this.clock + ms; }
    if (action === 'eis') { ms = 5000; rivals.forEach(x => { x.frozen = this.clock + ms; hits.push({ team: x.id, blocked: false, loss: 0 }); }); }
    const key = JSON.stringify([f.id, user]); this.fans.set(key, (this.fans.get(key) ?? 0) + points);
    const cap = this.caps.get(f.id), sum = this.fans.get(key);
    if (!cap || cap.user === user || sum > cap.points) { this.caps.set(f.id, { user, points: sum }); if (cap?.user !== user) this.bus.emit('captain', { team: f.id, user, old: cap?.user }); }
    this.bus.emit('action', { user, pic: g.pic, gift: name, icon: def.icon, img: def.img, tier: def.tier, action, count, team: f.id, points, hits, ms });
    rivals.forEach(x => this.check(x, f)); this.state();
  }
};
