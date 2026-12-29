// Alle einstellbaren Werte. Das Dashboard ändert sie, localStorage merkt sie sich.
(() => {
  // Flaggen: h = Querstreifen, v = Längsstreifen, n = Nordisches Kreuz, x = Sonderform, c = Teamfarbe
  const TEAMS = [
    ['DE', 'Deutschland', { h: ['#222222', '#e2231a', '#ffce00'] }, 'germany'],
    ['AT', 'Österreich', { h: ['#e5253b', '#ffffff', '#e5253b'] }, 'austria oesterreich'],
    ['CH', 'Schweiz', { x: 'kreuz' }, 'switzerland suisse schweitz'],
    ['TR', 'Türkei', { x: 'mond' }, 'turkey tuerkei türkiye turkiye turkei'],
    ['IT', 'Italien', { v: ['#12994b', '#ffffff', '#d92b3a'] }, 'italy italia'],
    ['FR', 'Frankreich', { v: ['#2348b5', '#ffffff', '#ee3340'] }, 'france'],
    ['PL', 'Polen', { h: ['#ffffff', '#e01f47'] }, 'poland polska'],
    ['ES', 'Spanien', { h: ['#d3202b', '#ffc71f', '#ffc71f', '#d3202b'] }, 'spain españa espana'],
    ['NL', 'Holland', { h: ['#c42032', '#ffffff', '#27509e'] }, 'niederlande netherlands'],
    ['UA', 'Ukraine', { h: ['#1f6bd0', '#ffd91a'] }, ''],
    ['SE', 'Schweden', { n: ['#1769b0', '#ffcf1a'] }, 'sweden'],
    ['DK', 'Dänemark', { n: ['#d2203a', '#ffffff'] }, 'denmark daenemark'],
    ['NO', 'Norwegen', { n: ['#cf1f33', '#ffffff', '#12305f'] }, 'norway'],
    ['FI', 'Finnland', { n: ['#ffffff', '#1c4a94'] }, 'finland'],
    ['BE', 'Belgien', { v: ['#222222', '#ffdd33', '#ee3340'] }, 'belgium'],
    ['RO', 'Rumänien', { v: ['#16429c', '#ffd21a', '#d0202f'] }, 'romania rumaenien'],
    ['HU', 'Ungarn', { h: ['#cf2b3e', '#ffffff', '#3d7a52'] }, 'hungary'],
    ['BG', 'Bulgarien', { h: ['#ffffff', '#149b72', '#d73a26'] }, 'bulgaria'],
    ['IE', 'Irland', { v: ['#189a5e', '#ffffff', '#ff8b3d'] }, 'ireland'],
    ['JP', 'Japan', { x: 'sonne' }, ''],
    // e: Wappen oder Sonderform, gezeichnet in art.js
    ['EG', 'Ägypten', { h: ['#d01c2e', '#ffffff', '#222222'], e: 'adler' }, 'egypt aegypten agypten egypte misir masr مصر'],
    ['MA', 'Marokko', { c: '#c8202f', e: 'siegel' }, 'morocco maroc maroko marokko المغرب'],
    ['AL', 'Albanien', { c: '#e2231a', e: 'doppeladler' }, 'albania shqiperi shqipëri shqiperia shqipëria shqip'],
    ['XK', 'Kosovo', { c: '#2a55b0', e: 'kosovo' }, 'kosova'],
    ['RS', 'Serbien', { h: ['#cf2f3c', '#1d4a8c', '#ffffff'], e: 'schild' }, 'serbia srbija србија'],
    ['BA', 'Bosnien', { c: '#1f3f9c', e: 'bosnien' }, 'bosnia bosna'],
    ['HR', 'Kroatien', { h: ['#e2231a', '#ffffff', '#23479c'], e: 'schach' }, 'croatia hrvatska'],
    ['SY', 'Syrien', { h: ['#168a4c', '#ffffff', '#222222'], e: 'dreisterne' }, 'syria suriye سوريا'],
    ['DZ', 'Algerien', { v: ['#12803f', '#ffffff'], e: 'mondrot' }, 'algeria algerie algérie الجزائر'],
    ['TN', 'Tunesien', { c: '#e2231a', e: 'mondkreis' }, 'tunisia tunisie تونس'],
    ['LB', 'Libanon', { h: ['#e2231a', '#ffffff', '#ffffff', '#e2231a'], e: 'zeder' }, 'lebanon liban لبنان'],
    ['GR', 'Griechenland', { h: ['#1d63b0', '#ffffff', '#1d63b0', '#ffffff', '#1d63b0', '#ffffff', '#1d63b0', '#ffffff', '#1d63b0'], e: 'griechen' }, 'greece hellas ellada ελλάδα ελλαδα'],
    ['PT', 'Portugal', { v: ['#14773c', '#14773c', '#e2231a', '#e2231a', '#e2231a'], e: 'portugal' }, ''],
    ['RU', 'Russland', { h: ['#ffffff', '#2350a8', '#d92b3a'] }, 'russia россия rossiya'],
    ['US', 'USA', { h: ['#c0283c', '#ffffff', '#c0283c', '#ffffff', '#c0283c', '#ffffff', '#c0283c'], e: 'usa' }, 'amerika america'],
    ['BR', 'Brasilien', { c: '#179b48', e: 'raute' }, 'brazil brasil'],
    ['GB', 'England', { c: '#23408f', e: 'union' }, 'großbritannien grossbritannien uk britain'],
    ['MK', 'Nordmazedonien', { c: '#d8232a', e: 'strahlen' }, 'mazedonien macedonia makedonija македонија'],
    ['NG', 'Nigeria', { v: ['#148a52', '#ffffff', '#148a52'] }, 'naija'],
    ['GH', 'Ghana', { h: ['#d52032', '#ffd21a', '#167a45'], e: 'schwarzstern' }, ''],
    ['PK', 'Pakistan', { v: ['#ffffff', '#12603a', '#12603a', '#12603a'], e: 'mondweiss' }, 'پاکستان'],
    ['ID', 'Indonesien', { h: ['#e2231a', '#ffffff'] }, 'indonesia'],
    ['MX', 'Mexiko', { v: ['#12704a', '#ffffff', '#cf2033'], e: 'mexiko' }, 'mexico méxico'],
    ['PH', 'Philippinen', { h: ['#2350b0', '#d3202f'], e: 'philippinen' }, 'philippines pilipinas pinoy'],
    ['VN', 'Vietnam', { c: '#da251d', e: 'gelbstern' }, ''],
    ['BD', 'Bangladesch', { c: '#0f6b4c', e: 'punkt' }, 'bangladesh বাংলাদেশ'],
    ['AR', 'Argentinien', { h: ['#79b8e8', '#ffffff', '#79b8e8'], e: 'maisonne' }, 'argentina'],
    ['CO', 'Kolumbien', { h: ['#ffd21a', '#ffd21a', '#23408f', '#d3202f'] }, 'colombia'],
    ['ROT', 'Team Rot', { c: '#f0433f' }, 'rot red'],
    ['BLAU', 'Team Blau', { c: '#2f7bf0' }, 'blau blue'],
    ['GRÜN', 'Team Grün', { c: '#2fae4e' }, 'grün gruen green'],
    ['GELB', 'Team Gelb', { c: '#ffc928' }, 'gelb yellow'],
  ].map(([id, name, flag, alias]) => ({ id, name, flag, alias: alias.split(' ').filter(Boolean) }));

  const ACTIONS = {
    push: { name: 'Stärken', info: 'Der Kämpfer bekommt Leben und ist kurz geschützt.' },
    wurf: { name: 'Wurf', info: 'Leben, und der stärkste Gegner verliert die Hälfte davon.' },
    schild: { name: 'Schutzblase', info: 'Leben, und 15 Sekunden lang kein Schaden.' },
    eis: { name: 'Einfrieren', info: 'Leben, und alle Gegner stehen 5 Sekunden still.' },
    welle: { name: 'Riesenwelle', info: 'Leben, der Kämpfer wird riesig und jeder Gegner verliert ein Zehntel davon.' },
  };
  const TIERS = { klein: 'Klein', mittel: 'Mittel', gross: 'Groß' };
  const ICONS = {
    rose: 'Rose', donut: 'Donut', galaxy: 'Galaxy', eis: 'Eis', parfum: 'Parfüm', schwan: 'Schwan', herz: 'Herz', krone: 'Krone', zug: 'Zug',
    gg: 'GG', kranich: 'Kranich', feuerwerk: 'Feuerwerk', torte: 'Torte', kappe: 'Kappe', wal: 'Wal', finger: 'Fingerherz', hut: 'Hut', geld: 'Geld',
    daumen: 'Daumen', brille: 'Brille', motorrad: 'Motorrad', ball: 'Fußball', konfetti: 'Konfetti', loewe: 'Löwe', kaffee: 'Kaffee', corgi: 'Corgi', auto: 'Auto',
    regenbogen: 'Regenbogen', gitarre: 'Gitarre', pokal: 'Pokal', stern: 'Stern', diamant: 'Diamant', rakete: 'Rakete', paket: 'Paket',
  };
  // Geschenke je Spalte (klein, mittel, groß): [Symbol, Namen]. Mehrere Namen mit Komma, z. B. deutsch und englisch.
  const SETS = [
    [['rose', 'Rose'], ['donut', 'Donut, Doughnut'], ['galaxy', 'Galaxy']],
    [['eis', 'Ice Cream Cone'], ['parfum', 'Perfume'], ['schwan', 'Swan']],
    [['herz', 'Heart Me'], ['krone', 'Little Crown'], ['zug', 'Train']],
    [['gg', 'GG'], ['kranich', 'Paper Crane'], ['feuerwerk', 'Fireworks']],
    [['torte', 'Cake Slice'], ['kappe', 'Cap'], ['auto', 'Silver Sports Car']],
    [['stern', 'Starfish'], ['hut', 'Hat and Mustache'], ['geld', 'Money Gun']],
    [['daumen', 'Thumbs Up'], ['brille', 'Sunglasses'], ['motorrad', 'Cafe Racer']],
    [['ball', 'Basketball'], ['konfetti', 'Confetti'], ['corgi', 'Corgi Lifeguard']],
    [['kaffee', 'Coffee'], ['hut', 'Birthday Hat'], ['pokal', 'Trophy']],
    [['regenbogen', 'Rainbow'], ['gitarre', 'Guitar'], ['krone', 'Dragon Crown']],
  ].map(col => col.map(([icon, name]) => ({ icon, name })));

  const DEFAULTS = {
    v: 8, roundSec: 300, breakSec: 8, fight: 'blasen', // oder 'nah'
    tiers: { klein: { action: 'push', points: 1 }, mittel: { action: 'wurf', points: 10 }, gross: { action: 'welle', points: 100 } },
    columns: ['DE', 'TR', 'UA', 'RU', 'US', 'EG', 'MA', 'PL', 'AL', 'IT'].map((team, i) => ({ team, gifts: SETS[i] })),
    // Mit TikTok-Verbindung kommen Länder nur durch echte Zuschauer
    shark: { on: !globalThis.LIVE, hp: 10, waitSec: 10 },
    autoFill: { on: !globalThis.LIVE, waitSec: 25 },
    comment: { on: true, points: 3, quietSec: 60 }, // Ländername im Chat bringt das Land in die Arena, wenn so lange niemand gespendet hat
    wish: { on: true, users: 2 }, // So viele Zuschauer müssen ein fehlendes Land schreiben, dann ist es ab der nächsten Runde dabei
    // TikTok verbietet, Geschenke einzufordern oder Likes und Follows gegen Belohnung zu tauschen.
    // Deshalb sind Endspurt, eigene Likes, Follow- und Like-Bonus im echten Live aus.
    finale: { on: !globalThis.LIVE, sec: 60 }, // Endspurt: am Ende der Runde zählen Geschenke doppelt
    photo: { on: true }, // Profilbild des Zuschauers auf dem Ball, im Wechsel mit der Flagge
    chat: { on: true, block: '' }, // Chat im Bild, gesperrte Wörter mit Komma
    follow: { on: !globalThis.LIVE, points: 5 }, // Leben für das Land des neuen Followers
    likes: { on: !globalThis.LIVE, every: 2000, points: 10 }, // alle 2.000 Likes: Leben für alle in der Arena
    taps: { on: !globalThis.LIVE, every: 200, points: 1, max: 5 }, // eigene Likes: je 200 ein Leben fürs eigene Land, höchstens 5-mal pro Runde
    welcome: { on: true }, // neue Zuschauer mit Namen begrüßen
    music: { on: true, volume: 80, minSec: 0 },
    sim: { on: true, tempo: 2 },
  };
  const ANTHEMS = TEAMS.filter(t => t.id.length === 2).map(t => t.id); // music/<id>.mp3, Teamfarben haben keine Hymne

  const KEY = 'arena-live-config-v2', T = Object.keys(TIERS);
  const int = (v, lo, hi, d) => { v = v === '' || v == null ? NaN : Math.round(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const names = s => String(s).toLowerCase().split(',').map(n => n.trim()).filter(Boolean);

  // Eigenes Geschenkbild: nur kleine, eingebettete Bilder
  const okImg = s => typeof s === 'string' && s.length < 90000 && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);

  // Macht aus beliebigen Daten eine gültige Konfiguration.
  function clean(c) {
    const d = clone(DEFAULTS);
    if (!c || typeof c !== 'object') return d;
    const used = new Set();
    const columns = (Array.isArray(c.columns) ? c.columns : []).filter(k => k && TEAMS.some(t => t.id === k.team) && !used.has(k.team) && used.add(k.team)).slice(0, 10)
      .map(k => ({ team: k.team, gifts: T.map((_, i) => ({ icon: ICONS[k.gifts?.[i]?.icon] ? k.gifts[i].icon : 'paket', name: String(k.gifts?.[i]?.name ?? '').trim().slice(0, 60), ...(okImg(k.gifts?.[i]?.img) && { img: k.gifts[i].img }) })) }));
    return {
      v: 8, roundSec: int(c.roundSec, 10, 3600, d.roundSec), breakSec: int(c.breakSec, 3, 120, d.breakSec),
      fight: c.fight === 'nah' ? 'nah' : 'blasen',
      tiers: Object.fromEntries(T.map(t => [t, { action: ACTIONS[c.tiers?.[t]?.action] ? c.tiers[t].action : d.tiers[t].action, points: int(c.tiers?.[t]?.points, 1, 100000, d.tiers[t].points) }])),
      columns: columns.length >= 2 ? columns : d.columns,
      shark: { on: (c.shark?.on ?? d.shark.on) !== false, hp: int(c.shark?.hp, 1, 10000, d.shark.hp), waitSec: int(c.shark?.waitSec, 3, 600, d.shark.waitSec) },
      autoFill: { on: (c.autoFill?.on ?? d.autoFill.on) !== false, waitSec: int(c.autoFill?.waitSec, 3, 600, d.autoFill.waitSec) },
      comment: { on: c.comment?.on !== false, points: int(c.comment?.points, 1, 1000, d.comment.points), quietSec: int(c.comment?.quietSec, 0, 3600, d.comment.quietSec) },
      wish: { on: c.wish?.on !== false, users: int(c.wish?.users, 1, 100, d.wish.users) },
      finale: { on: (c.finale?.on ?? d.finale.on) !== false, sec: int(c.finale?.sec, 5, 600, d.finale.sec) },
      photo: { on: c.photo?.on !== false },
      chat: { on: c.chat?.on !== false, block: String(c.chat?.block ?? '').slice(0, 1000) },
      follow: { on: (c.follow?.on ?? d.follow.on) !== false, points: int(c.follow?.points, 1, 100000, d.follow.points) },
      likes: { on: (c.likes?.on ?? d.likes.on) !== false, every: int(c.likes?.every, 10, 1000000, d.likes.every), points: int(c.likes?.points, 1, 100000, d.likes.points) },
      taps: { on: (c.taps?.on ?? d.taps.on) !== false, every: int(c.taps?.every, 10, 100000, d.taps.every), points: int(c.taps?.points, 1, 1000, d.taps.points), max: int(c.taps?.max, 1, 1000, d.taps.max) },
      welcome: { on: c.welcome?.on !== false },
      music: { on: c.music?.on !== false, volume: int(c.music?.volume, 0, 100, d.music.volume), minSec: int(c.music?.minSec, 0, 300, d.music.minSec) },
      sim: { on: c.sim?.on !== false, tempo: int(c.sim?.tempo, 1, 3, 2) },
    };
  }
  // Geschenkname -> Land, Stufe, Symbol
  // Geschenkliste von TikTok (nur mit Verbindung): Name, Preis in Coins, Bild
  const live = new Map();
  const setLive = list => list.forEach(g => { const k = g.name.trim().toLowerCase(); live.set(k, { ...g, data: live.get(k)?.data }); });
  const liveGift = name => live.get(String(name ?? '').trim().toLowerCase());
  // Gibt es ein Geschenk im eigenen Live nicht, nimmt das Spiel ein echtes, das etwa gleich viel kostet.
  function repair(c) {
    if (!live.size) return;
    const real = g => names(g.name).some(n => live.get(n)?.img), used = new Set(c.columns.flatMap(k => k.gifts.flatMap(g => names(g.name))));
    T.forEach((_, i) => {
      const cells = c.columns.map(k => k.gifts[i]), have = cells.flatMap(g => names(g.name).map(n => live.get(n)?.coins).filter(Boolean)).sort((a, b) => a - b), goal = have[have.length >> 1] ?? [1, 99, 500][i];
      for (const g of cells) if (g.name && !g.img && !real(g)) {
        const pick = [...live.values()].filter(l => l.img && l.coins > 0 && !l.name.includes(',') && !used.has(l.name.trim().toLowerCase())).sort((a, b) => Math.abs(a.coins - goal) - Math.abs(b.coins - goal))[0];
        if (pick) { g.name = pick.name.trim(); used.add(g.name.toLowerCase()); }
      }
    });
  }
  // Bild eines Geschenks: eigenes, sonst das echte von TikTok, sonst keins (dann gilt das gezeichnete Symbol)
  const picture = g => g.img ?? names(g.name).map(n => liveGift(n)?.data).find(Boolean);
  function findGift(c, name) {
    const n = String(name ?? '').trim().toLowerCase();
    if (n) for (const col of c.columns) { const i = col.gifts.findIndex(g => names(g.name).includes(n)); if (i >= 0) return { team: col.team, tier: T[i], icon: col.gifts[i].icon, img: picture(col.gifts[i]) }; }
    return null;
  }
  // Diese Geschenke waren im Vergleich zu den anderen viel zu teuer (Löwe: 29.999 Coins)
  function swapOld(c) {
    const swap = { 'Whale Diving': ['auto', 'Silver Sports Car'], 'Finger Heart': ['stern', 'Starfish'], Motorcycle: ['motorrad', 'Cafe Racer'], Lion: ['corgi', 'Corgi Lifeguard'] };
    for (const k of c.columns ?? []) for (const g of k?.gifts ?? []) if (swap[g?.name] && !g.img) [g.icon, g.name] = swap[g.name];
  }
  // Gespeicherte Einstellungen von früher: alte Standardwerte werden auf die neuen gehoben
  function load() { try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && !c.v && c.roundSec === 180) c.roundSec = 300; if (c && !(c.v >= 4) && c.music?.minSec === 12) c.music.minSec = 0; if (c && !(c.v >= 5)) swapOld(c); if (c && !(c.v >= 6) && globalThis.LIVE) { delete c.shark; delete c.autoFill; }
    if (c && !(c.v >= 8) && globalThis.LIVE) for (const k of ['finale', 'follow', 'likes', 'taps']) delete c[k]?.on;
    if (c && !(c.v >= 7)) { // nie geänderte Tabelle bekommt die neuen Länder, sonst wird nur das fehlende Geschenk ersetzt
      if (c.columns?.map(k => k.team).join() === 'DE,AT,CH,TR,IT,FR,PL,ES' && c.columns.every((k, i) => k.gifts.every((g, j) => !g.img && (g.name === SETS[i][j].name || g.name === 'Football')))) delete c.columns;
      else for (const k of c.columns ?? []) for (const g of k?.gifts ?? []) if (g?.name === 'Football' && !g.img) g.name = 'Basketball';
    }
    return clean(c); } catch { return clean(null); } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); return true; } catch { return false; } } // ohne Speicher läuft es trotzdem

  // Was im Bild erscheint: keine Links, keine groben Beleidigungen
  const BAD = ['hurensohn', 'hure', 'fotze', 'nazi', 'hitler', 'nigger', 'nigga', 'faggot', 'schwuchtel', 'kanake', 'fick', 'fuck', 'bitch', 'wichser', 'missgeburt', 'spast'];
  const isBad = (c, s) => { const words = String(s).toLowerCase().normalize('NFKC').match(/[\p{L}\d]+/gu) ?? []; return [...BAD, ...names(c.chat.block)].some(b => words.some(w => w.startsWith(b)) || (b.includes(' ') && words.join(' ').includes(b))); };
  const okUser = (c, u) => !isBad(c, u);
  const nick = (c, u) => (isBad(c, u) ? 'Zuschauer' : u);
  const chatText = (c, s) => { s = String(s ?? '').replace(/(https?:\/\/|www\.)\S+|\b[\w-]+\.(com|de|net|org|gg|me|ly|io|ru|link|shop)\b\S*/gi, '').replace(/\s+/g, ' ').replace(/(.)\1{4,}/gu, '$1$1$1').trim().slice(0, 120); return isBad(c, s) ? '' : s; };

  // Name im Satz: „Wer stoppt die Türkei?“
  const ART = { TR: 'die ', UA: 'die ', CH: 'die ', US: 'die ', PH: 'die ', LB: 'den ' };
  const den = id => (ART[id] ?? '') + TEAMS.find(t => t.id === id).name;
  const SHARK = { id: 'HAI', name: 'Hai' };
  globalThis.Conf = { TEAMS, ANTHEMS, ACTIONS, TIERS, T, ICONS, SETS, DEFAULTS, KEY, SHARK, clean, load, save, names, findGift, live, setLive, repair, liveGift, picture, nick, okUser, chatText, den, team: id => (id === 'HAI' ? SHARK : TEAMS.find(t => t.id === id)) };
})();
