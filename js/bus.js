// Zentraler Event-Verteiler. Alles im Spiel läuft über diese Events (Liste: README.md).
globalThis.Bus = class {
  constructor() { this.map = new Map(); }
  on(type, fn) { (this.map.get(type) ?? this.map.set(type, []).get(type)).push(fn); return this; }
  emit(type, data = {}) {
    for (const fn of this.map.get(type) ?? []) {
      // Ein Fehler in einem Empfänger darf den Dauerbetrieb nicht stoppen.
      try { fn(data); } catch (e) { console.error(`Event "${type}":`, e); }
    }
  }
};
