// Übersetzt TikTok-Meldungen in die Events des Spiels. Ohne Netzwerk, damit testbar.

// Bei Serien meldet TikTok den Gesamtstand (1, 4, 6 ... und am Ende noch einmal). Es zählt nur der Zuwachs.
export class GiftCounter {
  constructor() { this.runs = new Map(); this.seen = new Set(); }
  count(d) {
    const id = String(d.common?.msgId ?? '');
    if (id && id !== '0') { if (this.seen.has(id)) return 0; this.trim(this.seen.add(id), 5000); }
    const total = Math.max(1, Number(d.repeatCount) || 1);
    if (!(d.gift?.combo ?? d.gift?.type === 1)) return total; // Einzelgeschenk, keine Serie
    const key = [d.user?.id, d.giftId, d.groupId].join('|'), before = this.runs.get(key) ?? 0;
    this.runs.delete(key); this.runs.set(key, Math.max(before, total)); this.trim(this.runs, 5000);
    return Math.max(0, total - before);
  }
  trim(m, n) { while (m.size > n) m.delete(m.keys().next().value); }
}
export const userName = u => String(u?.nickname || u?.displayId || 'Zuschauer').slice(0, 24);

// Profilbild, nur von TikToks eigenen Bildservern
export const userPic = u => (u?.avatarThumb?.urlList ?? u?.avatarThumb?.url ?? []).find(x => { try { const l = new URL(x); return l.protocol === 'https:' && /(^|\.)tiktokcdn(-\w+)?\.com$/.test(l.hostname); } catch { return false; } });

// Geschenkliste auf das Nötige kürzen: Name, Preis, Bild
export const shortList = list => {
  const out = new Map();
  for (const g of Array.isArray(list) ? list : []) {
    const img = (g.image?.url_list ?? g.icon?.url_list ?? []).find(u => /^https:\/\//.test(u));
    if (g.name && !out.has(g.name.toLowerCase())) out.set(g.name.toLowerCase(), { id: String(g.id), name: g.name, coins: Number(g.diamond_count) || 0, img });
  }
  return [...out.values()];
};
