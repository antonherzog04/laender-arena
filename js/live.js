// Verbindung zum eigenen Server (server/server.mjs). Ohne Server bleibt das Spiel eine Demo.
globalThis.Live = class {
  constructor(bus, getConfig, playing) {
    this.bus = bus; this.cfg = getConfig; this.playing = playing; this.seq = 0; this.boot = ''; this.busy = new Set(); this.delay = 1000;
    bus.on('config', () => this.pictures());
    this.open();
    setInterval(() => this.ws.readyState === 1 && this.ws.send('ping'), 25000); // hält die Leitung und den kostenlosen Server wach
    addEventListener('online', () => this.ws.readyState > 1 && this.open());
  }
  open() {
    clearTimeout(this.timer);
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live?boot=${this.boot}&since=${this.seq}`);
    ws.onopen = () => { this.delay = 1000; };
    ws.onmessage = e => { const { type, data } = JSON.parse(e.data); this.take(type, data); };
    ws.onclose = () => { if (ws !== this.ws) return; this.bus.emit('live:status', { state: 'server-weg' }); this.timer = setTimeout(() => this.open(), this.delay); this.delay = Math.min(15000, this.delay * 2); };
  }
  take(type, d) {
    if (type === 'hello') { this.boot = d.boot; this.seq = d.seq; }
    if (type === 'status') this.bus.emit('live:status', d);
    if (type === 'gifts') { Conf.setLive(d); Conf.repair(this.cfg()); this.pictures(); this.bus.emit('live:gifts', {}); }
    if (type === 'gift' || type === 'follow') { if (d.seq <= this.seq) return; this.seq = d.seq; if (d.gift) this.picture(d.gift); }
    if (this.playing && ['gift', 'chat', 'follow', 'likes', 'taps', 'welcome'].includes(type)) this.bus.emit(type, d);
  }
  // Echte Geschenkbilder von TikTok laden, zuerst die aus der Tabelle
  pictures() { for (const col of this.cfg().columns) for (const g of col.gifts) for (const n of Conf.names(g.name)) this.picture(n); }
  async picture(name) {
    const g = Conf.liveGift(name); if (!g?.img || g.data || this.busy.has(g.id)) return;
    this.busy.add(g.id);
    try {
      const r = await fetch(g.img, { referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status);
      g.data = await Art.square(await r.blob());
      clearTimeout(this.redraw); this.redraw = setTimeout(() => this.bus.emit('live:gifts', {}), 200);
    } catch { setTimeout(() => { this.busy.delete(g.id); this.picture(name); }, 8000); } // solange bleibt das gezeichnete Bild
  }
};
