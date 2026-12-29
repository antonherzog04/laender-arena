// Startet alles. Ansichten: ohne # = Spiel und Dashboard, #spiel = nur Spiel, #dashboard = nur Dashboard.
{
  const bus = new Bus(), view = () => (['spiel', 'dashboard'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'beides');
  let mode = view(), config = Conf.load();
  document.body.classList.add(mode);
  const store = { get: () => config, set(c) { config = Conf.clean(c); const ok = Conf.save(config); bus.emit('config', config); return ok; } };
  bus.on('config', c => { config = c; });
  new Dashboard(bus, store);

  // Zwei Fenster im selben Browser: #dashboard schickt Befehle, #spiel meldet den Spielstand.
  const TO_GAME = ['gift', 'chat', 'follow', 'likes', 'cmd:pause', 'cmd:end', 'cmd:restart', 'cmd:resetwins', 'config', 'hello'];
  const TO_DASH = ['round:start', 'round:tick', 'round:end', 'round:pause', 'state', 'wins', 'enter', 'out', 'action', 'bonus', 'likes:state', 'visit', 'join'];
  if (globalThis.BroadcastChannel && mode !== 'beides') {
    const ch = new BroadcastChannel('arena-live'), send = mode === 'spiel' ? TO_DASH : TO_GAME, take = mode === 'spiel' ? TO_GAME : TO_DASH;
    send.forEach(t => bus.on(t, d => ch.postMessage([t, d])));
    ch.onmessage = ({ data: [t, d] }) => { if (take.includes(t)) bus.emit(t, d); };
  }
  function loadWins(key) { try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(key)) ?? {}).filter(([t, n]) => Conf.team(t) && Number.isInteger(n) && n > 0)); } catch { return {}; } }
  if (mode === 'dashboard') {
    document.getElementById('status').textContent = 'Kein Spielfenster verbunden. Öffne die Seite mit #spiel im selben Browser.';
    bus.emit('hello'); if (globalThis.LIVE) new Live(bus, store.get, false); // nur Status und Geschenkliste
  } else {
    const WINS = 'arena-live-wins-v1', engine = new Engine(bus, store.get, Math.random, loadWins(WINS)), scene = new ArenaScene(bus, store.get);
    bus.on('wins', d => { try { localStorage.setItem(WINS, JSON.stringify(d.wins)); } catch { /* dann nur bis zum Neuladen */ } });
    bus.on('hello', () => { bus.emit('wins', { wins: engine.wins }); if (engine.phase !== 'idle') { engine.state(); bus.emit('round:pause', { paused: engine.paused }); } });
    bus.on('scene:ready', () => {
      document.getElementById('loading')?.remove();
      bus.emit('wins', { wins: engine.wins }); engine.start(); if (globalThis.LIVE) new Live(bus, store.get, true); else new Simulator(bus, store.get);
      let last = performance.now();
      setInterval(() => { const now = performance.now(); engine.tick(now - last); last = now; }, 100);
    });
    const wait = Promise.all(['60px "Lilita One"', '800 30px Nunito'].map(f => document.fonts.load(f, 'Äß0'))).catch(() => {});
    Promise.race([wait, new Promise(r => setTimeout(r, 3000))]).then(() => new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: 1080, height: 1920, backgroundColor: '#30b6c6', scene, banner: false, audio: { noAudio: true },
      input: { mouse: false, touch: false, keyboard: false }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    }));
    const music = new Music(bus, store.get, document.getElementById('sound'));
    // Hält das Handy-Display an, solange das Spiel sichtbar ist (manche Browser erlauben das erst nach einem Tipp)
    let lock = null;
    const awake = async () => { if (document.hidden || (lock && !lock.released)) return; try { lock = await navigator.wakeLock.request('screen'); } catch { /* nicht unterstützt */ } };
    awake(); document.addEventListener('visibilitychange', awake); addEventListener('pointerup', awake);
    // Zum Testen in der Konsole:
    // arena.bus.emit('gift', { user: 'Mia', gift: 'Rose', count: 5 })
    globalThis.arena = { bus, engine, scene, music };
  }

  addEventListener('hashchange', () => {
    const next = view(); if (next === mode) return;
    if (next === 'dashboard' || mode === 'dashboard' || globalThis.BroadcastChannel) return location.reload();
    document.body.classList.replace(mode, next); mode = next;
  });
  const back = () => { if (mode === 'spiel') location.hash = ''; };
  addEventListener('keydown', e => e.key === 'Escape' && back());
  document.getElementById('game').addEventListener('dblclick', back);
}
