// Simulierte Zuschauer für die Demo. Sendet genau die Events, die später die TikTok-Verbindung sendet.
globalThis.Simulator = class {
  constructor(bus, getConfig) { this.bus = bus; this.cfg = getConfig; bus.on('round:pause', d => { this.halted = d.paused; }); this.plan(); }
  plan() {
    const t = { 1: 5000, 2: 2400, 3: 800 }[this.cfg().sim.tempo];
    setTimeout(() => { if (this.cfg().sim.on && !this.halted && !document.hidden) this.step(); this.plan(); }, t * (0.5 + Math.random()));
  }
  step() {
    const pick = a => a[Math.floor(Math.random() * a.length)], r = Math.random(), col = pick(this.cfg().columns);
    const user = pick(['mia.live', 'leon_07', 'Emre', 'sofiaaa', 'Kuba', 'lucagamer', 'Nele', 'pablo.x', 'Chloe', 'tim_tv', 'Aylin', 'Giulia', 'max3000', 'Jonas', 'Zoe', 'vikki', 'Ben', 'Lara_S', 'Noah', 'fynn']);
    if (r < 0.16) return this.bus.emit('chat', { user, text: pick([Conf.team(col.team).name, Conf.team(col.team).name, 'Hallo zusammen!', 'Wer gewinnt heute?', 'Haha der Hai 😂', `Los ${Conf.team(col.team).name}!`]) });
    if (r < 0.2) return this.bus.emit('follow', { user, id: Math.random() });
    this.bus.emit('likes', { total: this.total = (this.total ?? 0) + 10 + Math.floor(Math.random() * 60), room: 'demo' });
    this.bus.emit('taps', [{ user, count: 20 + Math.floor(Math.random() * 100) }]); if (Math.random() < 0.15) this.bus.emit('welcome', { user });
    const tier = r < 0.82 ? 0 : r < 0.97 ? 1 : 2, gift = col.gifts[tier].name.split(',')[0].trim();
    if (gift) this.bus.emit('gift', { user, gift, count: tier === 0 ? pick([1, 1, 1, 2, 3, 5, 10]) : 1 });
  }
};
