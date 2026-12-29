// Töne und leise Begleitmusik, komplett im Browser erzeugt (keine fremden Aufnahmen)
globalThis.SnakeSound = class {
  constructor(bus, button) {
    this.button = button; const wake = () => this.unlock(); addEventListener('pointerup', wake); addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.ac) this.ac.resume().catch(() => {}).finally(() => this.show()); });
    let up = 0, at = 0;
    bus.on('snake:eat', d => { const now = Date.now(); up = now - at < 1500 ? Math.min(12, up + 1) : 0; at = now; this.note(520 * 2 ** (up / 12), 0.09, 'triangle', 0.25); if (d.value > 5) [0, 4, 7, 12].forEach((s, i) => this.note(660 * 2 ** (s / 12), 0.14, 'triangle', 0.22, i * 0.07)); })
      .on('snake:item', d => d.kind === 'bombe' && this.note(170, 0.12, 'square', 0.07))
      .on('snake:boom', d => this.boom(d.hit ? 0.55 : 0.25))
      .on('snake:end', d => (d.winner === 'apfel' ? [0, 4, 7, 12, 16] : [7, 4, 1, -5]).forEach((s, i) => this.note(392 * 2 ** (s / 12), 0.3, 'triangle', 0.28, i * 0.14)));
  }
  unlock() {
    if (!this.ac) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ältere Geräte */ } // Ton trotz Stummschalter
      this.ac = new AC(); this.out = this.ac.createGain(); this.out.gain.value = 0.7; this.out.connect(this.ac.destination);
      const n = this.ac.sampleRate * 0.6, b = this.ac.createBuffer(1, n, this.ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; this.noise = b;
      this.beat = 0; this.nextAt = 0; setInterval(() => this.play(), 100);
    }
    this.ac.resume().then(() => this.show()).catch(() => {});
  }
  show() { this.button.hidden = this.ac?.state === 'running'; }
  note(f, len, type, vol, wait = 0) {
    if (this.ac?.state !== 'running') return; const t = this.ac.currentTime + wait, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + len + 0.05); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + 0.08);
  }
  boom(vol) {
    if (this.ac?.state !== 'running') return; const t = this.ac.currentTime, s = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), g = this.ac.createGain();
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.5); g.gain.value = vol; s.connect(f).connect(g).connect(this.out); s.start(t);
  }
  // Ruhige Zupfmelodie über vier Akkorde
  play() {
    if (this.ac.state !== 'running') return; const now = this.ac.currentTime, step = 0.27; if (this.nextAt < now) this.nextAt = now + 0.05;
    while (this.nextAt < now + 0.3) {
      const bar = Math.floor(this.beat / 8) % 4, root = [0, -3, 5, 7][bar], i = this.beat % 8, tone = [0, 7, 12, 16, 12, 7, 16, 12][i] - (bar === 1 && (i === 3 || i === 6) ? 1 : 0);
      this.note(196 * 2 ** ((root + tone) / 12), 0.2, 'sine', 0.055, this.nextAt - now); if (i % 4 === 0) this.note(98 * 2 ** (root / 12), 0.35, 'triangle', 0.09, this.nextAt - now); this.beat++; this.nextAt += step;
    }
  }
};
