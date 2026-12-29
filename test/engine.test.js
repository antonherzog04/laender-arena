// Start: node --test test/engine.test.js
const test = require('node:test'), eq = require('node:assert').strictEqual;
require('../js/config.js'); require('../js/bus.js'); require('../js/engine.js');
// Feste Tabelle, damit die Regeln unabhängig von der Standard-Aufstellung geprüft werden
const COLS = () => ['DE', 'AT', 'CH', 'TR', 'IT', 'FR', 'PL', 'ES'].map((team, i) => ({ team, gifts: Conf.SETS[i] }));
function setup(over = {}, rnd = () => 0.6) {
  const cfg = Conf.clean({ ...Conf.DEFAULTS, columns: COLS(), roundSec: 180, comment: { on: false }, finale: { on: false }, ...over }), bus = new Bus(), log = [];
  for (const t of ['round:start', 'round:go', 'round:end', 'action', 'out', 'enter', 'blow', 'join', 'visit', 'captain', 'finale', 'wish', 'wished', 'bonus']) bus.on(t, d => log.push([t, d]));
  const e = new Engine(bus, () => cfg, rnd); e.start();
  return { e, bus, cfg, all: t => log.filter(l => l[0] === t).map(l => l[1]), last: t => log.filter(l => l[0] === t).at(-1)?.[1], g: (gift, count = 1, user = 'a') => bus.emit('gift', { user, gift, count }), hp: id => e.fighters.get(id)?.hp };
}
test('Geschenk bestimmt das Land, Anzahl multipliziert', () => { const { g, hp } = setup(); g('rose', 5); eq(hp('DE'), 5); g('Doughnut'); eq(hp('DE'), 15); g('Swan'); eq(hp('AT'), 100); });
test('Countdown startet mit dem ersten Land', () => { const { e, g } = setup({ autoFill: { on: false }, shark: { on: false } }); e.tick(5000); eq(e.left, 180000); g('Rose'); e.tick(5000); eq(e.left, 175000); });
test('Kampf: Schaden, Schutz nach Geschenk, Ausscheiden', () => {
  const { e, bus, g, hp, last } = setup(); g('Rose', 2); g('GG'); bus.emit('fight', { a: 'DE', b: 'TR' }); eq(hp('TR'), 1); eq(last('blow').hits[0].blocked, true);
  e.tick(2000); bus.emit('fight', { a: 'DE', b: 'TR' }); eq(hp('TR'), undefined); eq(hp('DE'), 2); eq(last('out').team, 'TR');
});
test('Zwei Schwache schlagen sich nie beide raus', () => { const { e, bus, g } = setup(); g('Rose'); g('GG'); e.tick(2000); bus.emit('fight', { a: 'DE', b: 'TR' }); eq(e.countries().length, 1); });
test('Wurf trifft den Stärksten, Welle alle, Schutz blockt', () => {
  const { e, g, hp } = setup(); g('Rose', 50); g('GG', 20); e.tick(2000); g('Perfume'); eq(hp('DE'), 45); eq(hp('TR'), 20); g('Swan'); eq(hp('DE'), 35); eq(hp('TR'), 10); g('Rose'); g('Swan'); eq(hp('DE'), 36); eq(hp('TR'), undefined);
});
test('Hai kommt bei fehlendem Gegner, Sieg gibt 5 Leben', () => { const { e, bus, g, hp } = setup(); g('Rose', 200); e.tick(10000); eq(hp('HAI'), 10); eq(e.phase, 'run'); e.tick(2000); bus.emit('fight', { a: 'DE', b: 'HAI' }); eq(hp('HAI'), undefined); eq(hp('DE'), 205); });
test('Hai verschwindet, wenn er den Letzten besiegt', () => { const { e, bus, g } = setup({}, () => 0.1); g('Rose'); e.tick(10000); e.tick(2000); for (let i = 0; i < 3; i++) bus.emit('fight', { a: 'HAI', b: 'DE' }); eq(e.fighters.size <= 1, true); eq(e.countries().length + (e.fighters.has('HAI') ? 1 : 0) <= 1, true); });
test('Ohne Zuschauer startet das Spiel von selbst', () => { const { e } = setup({ shark: { on: false } }); e.tick(25000); eq(e.countries().length, 2); eq(e.phase, 'run'); });
test('Sieger bleibt als Champion mit 1 Leben, Siege bleiben nach dem Ausscheiden', () => {
  const { e, bus, g, hp, last } = setup(); g('Rose', 9, 'mia'); g('GG'); e.tick(180000); eq(last('round:end').winner, 'DE'); eq(last('round:end').fan.user, 'mia'); eq(last('round:end').wins, 1);
  g('GG', 5); eq(hp('TR'), 1); e.tick(8000); eq(e.round, 2); eq(hp('DE'), 1); eq(hp('TR'), 5); e.tick(2000); bus.emit('fight', { a: 'TR', b: 'DE' }); bus.emit('fight', { a: 'TR', b: 'DE' }); eq(hp('DE'), undefined); eq(e.champion, null); eq(e.wins.DE, 1);
});
test('Siege sammeln sich an und lassen sich löschen', () => { const { e, bus, g, last } = setup(); g('Rose', 9); g('GG'); e.tick(180000); e.tick(8000); g('Rose', 9); g('GG'); e.tick(180000); eq(last('round:end').wins, 2); bus.emit('cmd:resetwins'); eq(e.wins.DE, undefined); });
test('Pause hält alles an, Geschenke zählen danach', () => { const { e, bus, g, hp } = setup(); g('Rose'); g('GG'); bus.emit('cmd:pause'); g('Rose'); e.tick(5000); eq(e.left, 180000); eq(hp('DE'), 1); bus.emit('cmd:pause'); eq(hp('DE'), 2); });
test('Unbekanntes Geschenk geht ans Land aus dem Kommentar', () => { const { bus, g, hp } = setup(); bus.emit('chat', { user: 'x', text: 'Los Frankreich!!' }); g('Irgendwas', 1, 'x'); eq(hp('FR'), 1); });
test('Leere Runde hat keinen Sieger', () => { const { e, last } = setup(); e.end(); eq(last('round:end').winner, null); });
test('Kaputte Konfiguration wird repariert', () => { const c = Conf.clean({ roundSec: '', columns: [{ team: 'DE' }, { team: 'DE' }, { team: 'AT', gifts: [{ icon: '?', name: 5 }] }], tiers: { klein: { points: -4 } } }); eq(c.roundSec, 300); eq(c.columns.length, 2); eq(c.columns[1].gifts[0].name, '5'); eq(c.columns[1].gifts[2].icon, 'paket'); eq(c.tiers.klein.points, 1); eq(Conf.clean({}).columns.length, 10); });
test('Schuss trifft nur das Ziel', () => { const { e, bus, g, hp } = setup(); g('Rose', 5); g('GG', 5); e.tick(2000); bus.emit('fight', { a: 'DE', b: 'TR', shot: true }); eq(hp('TR'), 4); eq(hp('DE'), 5); });
test('Nicht zugeordnetes Geschenk zählt nach Preis', () => { const { bus, e, hp } = setup(); bus.emit('chat', { user: 'a', text: 'Polen' }); bus.emit('gift', { user: 'a', gift: 'Lion', coins: 29999, count: 1 }); eq(hp('PL'), 2999); });
test('Ohne Zuschauer wird fast immer gekämpft und es gibt einen Sieger', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; let alone = 0, n = 0, wins = 0;
  for (let r = 0; r < 20; r++) { const { e, bus, last } = setup({}, rnd); while (!last('round:end')) { e.tick(1000); const l = [...e.fighters.keys()]; n++; if (l.length < 2) alone++; else for (const a of l) bus.emit('fight', { a, b: l.find(x => x !== a), shot: true }); } if (last('round:end').winner) wins++; }
  eq(wins >= 18, true, `Siege ${wins}/20`); eq(alone / n < 0.45, true, `allein ${alone / n}`);
});
test('Follow stärkt das kommentierte Land, jeder nur einmal', () => { const { bus, g, hp, e } = setup(); g('Rose', 20); g('GG', 2); bus.emit('chat', { user: 'mia', text: 'Deutschland' }); const f = (user, id) => bus.emit('follow', { user, id }); f('mia', 1); eq(hp('DE'), 25); f('mia', 1); eq(hp('DE'), 25); f('leo', 2); eq(hp('TR'), 7); });
test('Alle 2000 Likes bekommen alle Länder Leben', () => {
  const { bus, g, hp, all, e } = setup(); g('Rose', 5); g('GG', 5); const l = (total, room = 'a') => bus.emit('likes', { total, room });
  l(5900); eq(hp('DE'), 5); l(5999); l(6000); eq([hp('DE'), hp('TR')].join(), '15,15'); l(5990); l(6100); eq(hp('DE'), 15); l(10001); eq(hp('DE'), 35); l(50, 'b'); eq(hp('DE'), 35); l(2000, 'b'); eq(hp('DE'), 45);
  bus.emit('cmd:pause'); l(4000, 'b'); bus.emit('follow', { user: 'x', id: 9 }); eq(hp('DE'), 45); bus.emit('cmd:pause'); eq(hp('DE') + hp('TR'), 115);
});
test('Kommentar bringt ein Land in die Arena, auch als Flagge', () => {
  const { e, bus, hp, all } = setup({ comment: { on: true, points: 3 }, autoFill: { on: false }, shark: { on: false } }), c = (user, text) => bus.emit('chat', { user, text });
  e.tick(60000); eq(e.fighters.size, 0); c('a', 'Hallo'); eq(e.fighters.size, 0); c('a', 'Go Türkei!'); eq(hp('TR'), 3); c('b', 'los 🇩🇪🇩🇪'); eq(hp('DE'), 3); eq(e.phase, 'run');
  c('b', 'Türkei'); eq(hp('TR'), 3); c('b', 'Polen'); eq(hp('PL'), undefined); e.tick(21000); c('b', 'Polen'); eq(hp('PL'), 3); eq(all('visit').length, 3);
  bus.emit('cmd:pause'); c('z', 'Italien'); eq(hp('IT'), undefined); bus.emit('cmd:pause'); eq(hp('IT'), 3);
});
test('Chat im Bild ohne Links und Beleidigungen', () => { const c = Conf.clean({ chat: { block: 'Banane' } }); eq(Conf.chatText(c, 'schau  www.x.de/abc hier'), 'schau hier'); eq(Conf.chatText(c, 'du Hurensohn'), ''); eq(Conf.chatText(c, 'bananenbrot'), ''); eq(Conf.chatText(c, 'jaaaaaaaaa'), 'jaaa'); eq(Conf.chatText(c, 'Gewinnt Deutschland?'), 'Gewinnt Deutschland?'); eq(Conf.nick(c, 'Hitler88'), 'Zuschauer'); eq(Conf.nick(c, 'Mia'), 'Mia'); });
test('Kommentare zählen nur, wenn niemand spendet', () => {
  const { e, bus, g, hp } = setup({ comment: { on: true, points: 3, quietSec: 60 }, autoFill: { on: false }, shark: { on: false } }), c = (user, text) => bus.emit('chat', { user, text });
  g('Rose', 50); c('a', 'Türkei'); eq(hp('TR'), undefined); e.tick(59000); c('a', 'Türkei'); eq(hp('TR'), undefined); e.tick(1000); c('a', 'Türkei'); eq(hp('TR'), 3);
  g('Rose'); c('b', 'Polen'); eq(hp('PL'), undefined); bus.emit('follow', { user: 'b', id: 1 }); eq(hp('PL'), 5);
});
test('Ein Land allein: Zeit läuft, kein Gegner kommt, am Ende gewinnt es', () => {
  const { e, g, last } = setup({ autoFill: { on: false }, shark: { on: false } });
  e.tick(600000); eq(e.left, 180000); eq(e.phase, 'wait'); g('Rose', 5); eq(e.phase, 'run'); e.tick(100000); eq(e.left, 80000); eq(e.fighters.size, 1);
  e.tick(80000); eq(last('round:end').winner, 'DE'); e.tick(8000); eq(e.round, 2); eq(e.phase, 'run'); eq(e.fighters.size, 1);
});
test('Endspurt: Geschenke zählen am Ende doppelt', () => {
  const { e, g, hp, all } = setup({ autoFill: { on: false }, shark: { on: false }, finale: { on: true, sec: 60 } });
  g('Rose', 5); e.tick(119000); g('Rose'); eq(hp('DE'), 6); e.tick(1000); eq(all('finale').length, 1); g('Rose', 2); eq(hp('DE'), 10); e.tick(5000); eq(all('finale').length, 1);
  e.tick(55000); e.tick(8000); eq(e.factor, 1); g('Rose'); eq(hp('DE'), 2);
});
test('Der beste Helfer steht am Land und wird überholt', () => {
  const { e, g, all, last } = setup({ autoFill: { on: false }, shark: { on: false } });
  g('Rose', 5, 'Mia'); eq(last('captain').user, 'Mia'); g('Rose', 5, 'Ben'); eq(all('captain').length, 1); g('Rose', 1, 'Ben'); eq(last('captain').user, 'Ben'); eq(last('captain').old, 'Mia');
  g('GG', 1, 'Emre'); eq(last('captain').team, 'TR'); e.tick(180000); e.tick(8000); eq(last('enter').captain, 'Ben'); g('Rose', 1, 'Mia'); eq(last('captain').user, 'Mia');
});
test('Wunschland ersetzt in der nächsten Runde ein ungenutztes Land', () => {
  const { e, bus, g, hp, cfg, all, last } = setup({ autoFill: { on: false }, shark: { on: false } }), c = (user, text) => bus.emit('chat', { user, text });
  g('Rose', 5); c('a', 'Spanien'); c('a', 'Ägypten'); c('a', 'egypt'); eq(all('wished').length, 1); c('b', 'مصر'); eq(last('wished').count, 2); eq(cfg.columns.some(k => k.team === 'EG'), false);
  e.tick(180000); e.tick(8000); eq(last('wish').team, 'EG'); eq(last('wish').old, 'PL'); eq(cfg.columns.length, 8); g('Thumbs Up', 3); eq(hp('EG'), 3);
});
test('Fehlende Geschenke werden durch echte mit ähnlichem Preis ersetzt', () => {
  const c = Conf.clean({ columns: COLS().slice(0, 3) }), img = 'https://x/y'; c.columns[2].gifts[0].name = 'Gibt es nicht';
  Conf.setLive([['Rose', 1], ['Ice Cream Cone', 1], ['Tulip', 1], ['Doughnut', 30], ['Perfume', 20], ['Rosa', 10], ['Little Crown', 99], ['Galaxy', 1000], ['Swan', 699], ['Train', 899]].map(([name, coins], id) => ({ id, name, coins, img })));
  Conf.repair(c); eq(c.columns[2].gifts[0].name, 'Tulip'); eq(c.columns[0].gifts[0].name, 'Rose'); eq(c.columns[2].gifts[1].name, 'Little Crown'); Conf.live.clear();
});
test('Die ersten fünf Länder ersetzt das Wunschland nie', () => {
  const { e, bus, g, cfg, all } = setup({ autoFill: { on: false }, shark: { on: false }, wish: { on: true, users: 1 } });
  ['Starfish', 'Thumbs Up', 'Basketball'].forEach(n => g(n)); bus.emit('chat', { user: 'a', text: 'Mexiko' }); e.tick(180000); e.tick(8000); eq(all('wish').length, 0); eq(cfg.columns[0].team, 'DE');
});
test('Eigene Likes stärken das eigene Land, begrenzt pro Runde', () => {
  const { e, bus, g, hp, all, last } = setup({ autoFill: { on: false }, shark: { on: false } }), t = (user, count) => bus.emit('taps', [{ user, count }]);
  t('a', 500); eq(e.fighters.size, 0); g('Rose', 10, 'x'); g('GG', 5, 'y'); t('a', 100); eq(hp('TR'), 8); bus.emit('chat', { user: 'b', text: 'Deutschland' }); t('b', 199); eq(hp('DE'), 10); t('b', 1); eq(hp('DE'), 11); eq(last('bonus').taps, 200);
  for (let i = 0; i < 20; i++) t('b', 900); eq(hp('DE'), 15); bus.emit('chat', { user: 'c', text: 'Polen' }); t('c', 400); eq(hp('PL'), undefined);
  e.tick(180000); eq(last('round:end').top.map(x => x.user + x.points).join(), 'x10,y5'); t('b', 900); eq(all('bonus').length, 3);
});
