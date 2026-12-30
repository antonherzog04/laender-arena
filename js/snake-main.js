// Startet Snake. Mit Server kommen echte Zuschauer, sonst simulierte.
{
  // /snake#ruhig: ohne Geschenktabelle und ohne Regeln im Bild, alles wirkt wie sonst
  if (location.hash === '#ruhig') Object.assign(SNAKE, { giftTable: false, showRules: false, tapTip: { ...SNAKE.tapTip, on: false } });
  // /snake#tabelle: Geschenktabelle ja, Regeln für Likes und Follows nein
  if (location.hash === '#tabelle') Object.assign(SNAKE, { showRules: false, tapTip: { ...SNAKE.tapTip, on: false } });
  addEventListener('hashchange', () => location.reload());
  const KEY = 'snake-live-v1', bus = new Bus(); let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* ohne Speicher */ }
  const num = v => (Number.isInteger(v) && v > 0 ? v : 0), engine = new SnakeEngine(bus, SNAKE, Math.random, { apfel: num(saved.apfel), bombe: num(saved.bombe), best: num(saved.best) });
  const view = new SnakeView(bus, engine, document.getElementById('board')), sound = new SnakeSound(bus, document.getElementById('sound'));
  bus.on('snake:end', d => { try { localStorage.setItem(KEY, JSON.stringify({ ...d.wins, best: d.best })); } catch { /* ohne Speicher */ } });
  engine.start(); if (globalThis.LIVE) new Live(bus, () => SNAKE, true); else demo();
  let last = performance.now();
  const frame = now => { const dt = Math.min(250, Math.max(0, now - last)); last = now; try { engine.tick(dt); view.draw(dt); } catch (e) { console.error(e); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame); // im Hintergrund pausiert das Spiel, Geschenke warten so lange
  // Tippen schaltet auf Tablets und Android-Handys echtes Vollbild ein; als App vom Home-Bildschirm ist es das schon.
  // Safari meldet „click“ nur auf Knöpfen, deshalb zählt auch das Loslassen, und ein eigener Knopf erinnert daran.
  const root = document.documentElement, go = root.requestFullscreen ?? root.webkitRequestFullscreen, button = document.getElementById('full'), isFull = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
  if (go && navigator.maxTouchPoints > 1 && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches) {
    const full = () => { if (!isFull()) try { go.call(root)?.catch?.(() => {}); } catch { /* nicht unterstützt */ } }; for (const t of ['touchend', 'click']) addEventListener(t, full);
    // Der Knopf erscheint nach dem Ton-Knopf und verschwindet nach 20 Sekunden, damit er nicht im Live stehen bleibt
    let left = 20; setInterval(() => { const soundOff = !document.getElementById('sound').hidden; if (isFull()) left = 20; button.hidden = soundOff || isFull() || left <= 0; if (!button.hidden) left--; }, 1000);
  }
  let lock = null; const awake = async () => { if (document.hidden || (lock && !lock.released)) return; try { lock = await navigator.wakeLock.request('screen'); } catch { /* nicht unterstützt */ } };
  awake(); document.addEventListener('visibilitychange', awake); addEventListener('pointerup', awake);
  function demo() {
    const pick = a => a[Math.floor(Math.random() * a.length)], names = ['mia.live', 'leon_07', 'Emre', 'sofiaaa', 'Kuba', 'Nele', 'Aylin', 'Giulia', 'Jonas', 'Zoe'];
    setInterval(() => { if (document.hidden) return; const r = Math.random(), user = pick(names); if (Math.random() < 0.5) bus.emit(pick(['welcome', 'chat']), { user: pick(names), text: pick(['Apfel', 'Bombe', 'Hallo!', 'Weiter so 😂', 'Wie lang ist die Schlange gerade?', 'Los, das ganze Feld!']) }); if (r < 0.45) bus.emit('taps', [{ user, count: 45 }]); else if (r < 0.5) bus.emit('follow', { user, id: Math.random() }); else bus.emit('gift', { user, gift: r < 0.7 ? 'Rose' : r < 0.92 ? 'GG' : r < 0.95 ? 'Donut' : r < 0.99 ? 'Perfume' : pick(['Galaxy', 'Fireworks']), count: 1 }); }, 2600);
  }
  globalThis.snake = { bus, engine, view, sound };
}
