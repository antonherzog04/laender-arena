// Spielt durchgehend die Hymne des führenden Landes. Ein einziges <audio>-Element,
// weil iPhones nach dem ersten Tipp nur dieses Element weiter von selbst abspielen lassen.
globalThis.Music = class {
  constructor(bus, getConfig, button) {
    this.cfg = getConfig; this.button = button; this.audio = new Audio(); this.audio.preload = 'auto'; this.audio.setAttribute('playsinline', '');
    this.current = null; this.want = null; this.startedAt = 0; this.failedAt = 0;
    this.files = new Map(); this.pos = {}; // vorab geladene Hymnen und die Stelle, an der jede zuletzt stand
    bus.on('state', d => { const top = d.fighters.find(f => this.has(f.id)); if (top) this.lead(top.id); })
      .on('round:end', d => { if (this.has(d.winner)) { this.lead(d.winner); if (this.cfg().music.on && this.current !== d.winner) this.play(d.winner); } })
      .on('config', () => this.apply()).on('wish', () => this.cfg().music.on && this.preload());
    // Hymne zu Ende: weiter mit dem Land, das jetzt führt
    this.audio.addEventListener('ended', () => this.play(this.want ?? this.current));
    this.audio.addEventListener('error', () => { this.failedAt = performance.now(); });
    addEventListener('pointerup', () => { if (this.cfg().music.on && this.audio.paused) this.play(this.want ?? this.current ?? this.any()); });
    setInterval(() => this.check(), 500); this.apply();
  }
  has(id) { return Conf.ANTHEMS.includes(id); }
  any() { return this.cfg().columns.map(c => c.team).find(t => this.has(t)) ?? 'DE'; }
  lead(id) { if (id !== this.want) { this.want = id; this.check(); } }
  apply() {
    const m = this.cfg().music; if (m.on) this.preload(); this.audio.volume = m.volume / 100; // auf iPhones regeln nur die Lautstärketasten
    if (!m.on) { this.audio.pause(); this.button.hidden = true; } else if (this.audio.paused) this.play(this.want ?? this.current ?? this.any());
  }
  // Lädt die Hymnen der gewählten Länder vorab, damit der Wechsel ohne Ladepause klappt.
  async preload() {
    for (const { team } of this.cfg().columns) {
      if (!this.has(team) || this.files.has(team)) continue;
      this.files.set(team, null);
      try { const r = await fetch(`music/${team}.mp3`); if (!r.ok) throw 0; this.files.set(team, URL.createObjectURL(await r.blob())); } catch { this.files.delete(team); }
    }
  }
  // Wechselt sofort mit der Führung. Eine Mindestspielzeit ist im Dashboard einstellbar (Standard 0).
  check() {
    if (!this.cfg().music.on) return;
    const now = performance.now();
    if (this.failedAt) { if (now - this.failedAt > 4000) { this.failedAt = 0; this.play(this.want ?? this.any()); } return; }
    if (this.audio.paused) { if (this.button.hidden && !document.hidden && now - this.startedAt > 3000) this.play(this.want ?? this.current ?? this.any()); return; }
    if (this.want && this.want !== this.current && now - this.startedAt >= this.cfg().music.minSec * 1000) this.play(this.want);
  }
  async play(id) {
    if (this.current !== id || this.audio.error) {
      const a = this.audio, src = this.files.get(id) ?? `music/${id}.mp3`;
      if (this.current && !a.ended) this.pos[this.current] = a.currentTime;
      this.current = id; a.src = src;
      // Bei schnellem Hin und Her geht jede Hymne dort weiter, wo sie war
      const at = this.pos[id] ?? 0; delete this.pos[id];
      if (at > 1) a.addEventListener('loadedmetadata', () => { if (this.current === id && at < a.duration - 2) a.currentTime = at; }, { once: true });
    }
    this.startedAt = performance.now();
    try { await this.audio.play(); this.button.hidden = true; }
    catch (e) { if (e.name === 'NotAllowedError') this.button.hidden = !this.cfg().music.on; else if (e.name !== 'AbortError') this.failedAt = performance.now(); }
  }
};
