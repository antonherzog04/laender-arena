// Alle Grafiken werden hier im Code gezeichnet, es gibt keine Bilddateien.
(() => {
  const INK = '#17324d', TAU = Math.PI * 2;
  const fill = (c, col, p) => { c.fillStyle = col; c.fill(p); };
  const line = (c, w, p, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); };
  const oval = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
  const shape = d => new Path2D(d);
  const inked = (c, p, col, w) => { fill(c, col, p); line(c, w, p); };
  const inside = (c, p, fn) => { c.save(); c.clip(p); fn(); c.restore(); };
  function star(x, y, r, inner = 0.5, n = 5) {
    const p = new Path2D();
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    p.closePath(); return p;
  }

  // Geschenk-Symbole, je 100 x 100
  const HEART = shape('M50 86 C10 58 8 36 18 25 C30 12 45 19 50 32 C55 19 70 12 82 25 C92 36 90 58 50 86Z');
  const icons = {
    rose(c) {
      line(c, 15, shape('M50 52 Q55 74 48 92')); line(c, 7, shape('M50 52 Q55 74 48 92'), '#3fae5a');
      inked(c, shape('M52 74 Q70 58 84 66 Q74 84 52 78Z'), '#3fae5a', 5);
      inked(c, shape('M22 28 Q34 32 36 14 Q50 2 64 14 Q66 32 78 28 Q82 60 50 62 Q18 60 22 28Z'), '#f23b57', 6);
      line(c, 5, shape('M37 33 Q50 48 63 33 M43 22 Q51 32 58 21'), '#a81538');
    },
    donut(c) {
      inked(c, oval(50, 52, 42, 39), '#e9a55b', 6);
      fill(c, '#ff7fb5', shape('M12 48 Q14 14 50 14 Q86 14 88 48 Q84 60 76 54 Q70 70 60 62 Q50 76 40 63 Q30 72 25 56 Q15 62 12 48Z'));
      inked(c, oval(50, 47, 14, 12), '#fff3d6', 6);
      [['#fff', 'M26 38l6-7'], ['#ffe14d', 'M44 23l8 2'], ['#58d3ff', 'M68 28l5 7'], ['#fff', 'M74 47l1-8'], ['#ffe14d', 'M30 54l-6-5'], ['#58d3ff', 'M62 62l7-4']].forEach(([k, d]) => line(c, 6, shape(d), k));
    },
    galaxy(c) {
      inked(c, oval(50, 50, 43), '#4a2fb8', 6);
      inside(c, oval(50, 50, 40), () => { line(c, 14, shape('M50 50 q12 -12 20 2 q2 26 -24 24 q-34 -6 -24 -38 q16 -32 52 -18'), '#a96bff'); line(c, 6, shape('M50 50 q12 -12 20 2 q2 26 -24 24 q-34 -6 -24 -38 q16 -32 52 -18'), '#ff9be8'); });
      fill(c, '#fff6b8', oval(50, 50, 9)); fill(c, '#ffe14d', star(78, 68, 11)); fill(c, '#fff', star(28, 24, 8));
    },
    herz(c) { inked(c, HEART, '#ff4f6d', 6); line(c, 7, shape('M27 34 Q30 27 36 27'), '#ffb3c1'); },
    krone(c) { inked(c, shape('M14 78 L10 30 L32 50 L50 18 L68 50 L90 30 L86 78Z'), '#ffc928', 6); fill(c, '#f0433f', oval(50, 63, 7)); },
    eis(c) { inked(c, shape('M30 48 L70 48 L50 94Z'), '#e9a55b', 6); inked(c, oval(50, 34, 27, 25), '#8be3f0', 6); fill(c, '#fff', oval(41, 25, 6)); },
    parfum(c) { inked(c, shape('M40 10H60V34H40Z'), '#ffc928', 6); inked(c, shape('M24 34H76Q88 60 78 90H22Q12 60 24 34Z'), '#c58bff', 6); fill(c, '#fff', oval(50, 64, 15, 13)); fill(c, '#ff5f9e', oval(50, 64, 7)); },
    schwan(c) { inked(c, shape('M12 62 Q30 44 52 58 Q66 46 58 34 Q50 14 68 12 Q90 14 80 36 Q92 64 78 80 Q50 98 24 84 Q10 76 12 62Z'), '#fff', 6); inked(c, shape('M80 22L96 30L80 34Z'), '#ff9a3d', 4); fill(c, INK, oval(70, 24, 4)); line(c, 5, shape('M28 66Q44 78 62 68'), '#a9d8ef'); },
    zug(c) { inked(c, shape('M12 34H58V74H12Z'), '#2f9ff0', 6); inked(c, shape('M50 16H88V74H50Z'), '#f0433f', 6); inked(c, shape('M20 16H34V34H20Z'), '#ffc928', 6); inked(c, shape('M60 26H78V44H60Z'), '#c9f1ff', 5); [26, 50, 74].forEach(x => inked(c, oval(x, 80, 11), '#ffc928', 6)); },
    gg(c) { inked(c, shape('M8 24Q50 6 92 24V72Q50 92 8 72Z'), '#ff4f9a', 6); [[31, 0], [69, 0]].forEach(([x]) => { line(c, 10, shape(`M${x + 11} 40Q${x} 28 ${x - 11} 42Q${x - 16} 62 ${x} 65Q${x + 12} 64 ${x + 11} 52H${x + 2}`), '#fff'); }); },
    kranich(c) { inked(c, shape('M50 52L10 16L30 62Z'), '#7fd4ff', 5); inked(c, shape('M50 52L84 10L74 60Z'), '#a9e6ff', 5); inked(c, shape('M30 62L50 46L74 60L52 90Z'), '#4aa8f0', 5); inked(c, shape('M74 60L94 48L86 66Z'), '#7fd4ff', 5); inked(c, shape('M30 62L6 74L40 74Z'), '#a9e6ff', 5); },
    feuerwerk(c) { ['#ff4f6d', '#ffe14d', '#58d3ff', '#6fd069'].forEach((k, j) => { for (let i = 0; i < 3; i++) { const a = (i * 4 + j) * TAU / 12, d = shape(`M${50 + Math.cos(a) * 16} ${50 + Math.sin(a) * 16}L${50 + Math.cos(a) * 38} ${50 + Math.sin(a) * 38}`); line(c, 14, d); line(c, 8, d, k); } }); inked(c, oval(50, 50, 9), '#fff', 5); },
    torte(c) { inked(c, shape('M8 50L70 26Q92 32 92 50V84H8Z'), '#ffe6ab', 6); fill(c, '#ff7fb5', shape('M11 51H89V62Q80 72 70 62Q60 72 50 62Q40 72 30 62Q20 72 11 62Z')); fill(c, '#fff', shape('M16 49L70 29Q88 34 89 49Z')); inked(c, oval(66, 22, 10), '#f0433f', 5); },
    kappe(c) { inked(c, shape('M16 62Q16 22 50 22Q80 24 80 60L98 70Q80 80 16 72Z'), '#2f7bf0', 6); line(c, 5, shape('M18 60Q50 52 80 60')); inked(c, oval(48, 21, 6), '#ffc928', 5); fill(c, '#fff', star(46, 43, 11)); },
    wal(c) { inked(c, shape('M8 56Q10 30 44 30Q72 32 76 52L74 34Q62 26 66 16Q78 16 82 26Q88 14 98 18Q98 30 88 36Q96 84 48 86Q10 84 8 56Z'), '#3d9be0', 6); fill(c, '#d9f3ff', shape('M12 64Q40 78 74 70Q62 84 46 83Q18 82 12 64Z')); fill(c, INK, oval(28, 50, 5)); line(c, 6, shape('M40 28V18M40 18Q30 6 24 14M40 18Q50 6 56 14'), '#8fe0ff'); },
    finger(c) { inked(c, shape('M30 94V58Q28 40 42 42L50 46Q64 34 72 44Q78 52 62 60L64 94Z'), '#ffcf9f', 6); line(c, 5, shape('M42 60Q52 62 60 56')); c.save(); c.translate(34, 0); c.scale(0.42, 0.42); inked(c, HEART, '#ff4f6d', 11); c.restore(); },
    hut(c) { inked(c, shape('M26 12H74V48H26Z'), '#3a3f63', 6); inked(c, shape('M10 46H90V58H10Z'), '#3a3f63', 6); fill(c, '#f0433f', shape('M29 34H71V43H29Z')); inked(c, shape('M50 72Q34 62 28 76Q20 84 10 76Q18 98 50 84Q82 98 90 76Q80 84 72 76Q66 62 50 72Z'), '#8a4f2a', 5); },
    geld(c) { inked(c, shape('M14 34L78 14L90 52L26 72Z'), '#8be08f', 6); inked(c, shape('M8 46H82V86H8Z'), '#3fae5a', 6); inked(c, oval(45, 66, 12), '#d8ffd9', 5); fill(c, '#d8ffd9', oval(20, 66, 4)); fill(c, '#d8ffd9', oval(70, 66, 4)); },
    daumen(c) { inked(c, shape('M8 48H28V88H8Z'), '#2f7bf0', 6); inked(c, shape('M28 50Q46 38 46 14Q62 8 62 28L58 42H84Q94 46 88 56Q94 64 86 70Q88 80 78 82Q74 90 64 88H28Z'), '#ffcf3f', 6); },
    brille(c) { line(c, 8, shape('M8 40Q50 28 92 40')); [[29, 52], [71, 52]].forEach(([x, y]) => { inked(c, shape(`M${x - 20} ${y - 14}H${x + 20}Q${x + 20} ${y + 18} ${x} ${y + 18}Q${x - 20} ${y + 18} ${x - 20} ${y - 14}Z`), '#7a3ff0', 7); line(c, 6, shape(`M${x - 10} ${y + 2}L${x} ${y - 7}`), '#fff'); }); },
    motorrad(c) { [22, 78].forEach(x => { inked(c, oval(x, 70, 17), '#4b5a78', 6); fill(c, '#fff', oval(x, 70, 6)); }); inked(c, shape('M16 44H44L56 34H72L80 62H60L52 72H36Q34 54 16 54Z'), '#f0433f', 6); line(c, 7, shape('M66 34L62 18H76')); },
    ball(c) { inked(c, oval(50, 50, 41), '#fff', 6); inside(c, oval(50, 50, 38), () => { fill(c, INK, star(50, 50, 17, 0.82)); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; line(c, 5, shape(`M50 50L${50 + Math.cos(a) * 30} ${50 + Math.sin(a) * 30}`)); fill(c, INK, oval(50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38, 11)); } }); },
    konfetti(c) { inked(c, shape('M10 92L34 38L64 68Z'), '#ffc928', 6); line(c, 7, shape('M24 62L42 80'), '#f0433f'); [['#ff4f9a', 54, 24], ['#58d3ff', 78, 20], ['#6fd069', 84, 50], ['#f0433f', 68, 40], ['#a96bff', 34, 16], ['#ff9a3d', 86, 76]].forEach(([k, x, y]) => inked(c, oval(x, y, 7), k, 4)); },
    loewe(c) { inked(c, star(50, 50, 46, 0.84, 12), '#c9702a', 5); inked(c, oval(50, 52, 29), '#ffc94d', 5); [38, 62].forEach(x => fill(c, INK, oval(x, 46, 5))); fill(c, INK, shape('M43 56H57L50 64Z')); line(c, 4, shape('M40 68Q50 76 60 68')); },
    kaffee(c) { inked(c, shape('M22 34H78L70 92H30Z'), '#fff', 6); inked(c, shape('M16 22H84V36H16Z'), '#8a4f2a', 6); inked(c, shape('M25 52H75L72 74H28Z'), '#c98b54', 5); },
    corgi(c) { inked(c, shape('M14 8L42 26H58L86 8L84 52Q82 90 50 90Q18 90 16 52Z'), '#f2a04a', 6); fill(c, '#fff', shape('M44 28H56L62 56Q76 62 68 78Q50 92 32 78Q24 62 38 56Z')); [33, 67].forEach(x => fill(c, INK, oval(x, 50, 5))); fill(c, INK, oval(50, 62, 8, 6)); fill(c, '#ff7f9f', oval(50, 77, 6, 8)); },
    auto(c) { inked(c, shape('M6 70V52L26 46Q38 24 60 28Q74 30 80 48L94 54V70Z'), '#ff4f4f', 6); inked(c, shape('M34 46Q42 34 56 36L62 47Z'), '#c9f1ff', 5); [27, 74].forEach(x => { inked(c, oval(x, 72, 12), '#4b5a78', 6); fill(c, '#fff', oval(x, 72, 4)); }); },
    regenbogen(c) { [['#f0433f', 42], ['#ffc928', 32], ['#6fd069', 22], ['#58a8ff', 12]].forEach(([k, r], i) => { const p = shape(`M${50 - r} 74A${r} ${r} 0 0 1 ${50 + r} 74`); if (!i) line(c, 22, p); line(c, 11, p, k); }); [18, 82].forEach(x => inked(c, oval(x, 78, 15, 10), '#fff', 5)); },
    gitarre(c) { line(c, 18, shape('M56 44L84 14')); line(c, 8, shape('M56 44L84 14'), '#8a4f2a'); inked(c, shape('M30 48Q44 34 54 44Q64 54 58 66Q56 92 32 92Q8 90 10 66Q14 52 30 48Z'), '#ff9a3d', 6); fill(c, INK, oval(38, 64, 9)); },
    pokal(c) { line(c, 8, shape('M26 24Q6 24 12 42Q18 56 32 54M74 24Q94 24 88 42Q82 56 68 54')); inked(c, shape('M26 12H74Q76 58 56 64V76H70V90H30V76H44V64Q24 58 26 12Z'), '#ffc928', 6); fill(c, '#fff3b0', shape('M34 20H42Q42 42 46 52Q36 46 34 20Z')); },
    stern(c) { inked(c, star(50, 53, 44, 0.54), '#ffd52e', 6); [40, 60].forEach(x => fill(c, INK, oval(x, 48, 4, 6))); line(c, 4, shape('M42 60Q50 68 58 60')); },
    diamant(c) { inked(c, shape('M26 18H74L94 42L50 90L6 42Z'), '#58d3ff', 6); line(c, 4, shape('M8 42H92M32 42L50 88L68 42L50 18L32 42'), '#e6fbff'); },
    rakete(c) { inked(c, shape('M40 78L50 98L60 78Z'), '#ffb000', 5); inked(c, shape('M32 50L14 78L36 74ZM68 50L86 78L64 74Z'), '#f0433f', 6); inked(c, shape('M50 4Q74 26 68 78H32Q26 26 50 4Z'), '#fff', 6); inked(c, oval(50, 40, 10), '#58d3ff', 5); },
    paket(c) { inked(c, shape('M14 40H86V88H14Z'), '#2f9ff0', 6); inked(c, shape('M8 26H92V44H8Z'), '#58bcff', 6); fill(c, '#ffe14d', shape('M43 26H57V88H43Z')); line(c, 7, shape('M50 25 Q24 2 22 16 Q24 27 50 25 Q76 2 78 16 Q76 27 50 25'), '#ffb000'); },
  };

  // Wappen und Sonderformen. Ursprung ist die Mitte, Zahlen gelten für 100 = kürzere Seite, W und H sind die halben Maße.
  const cres = (c, col, bg, x, r, dx) => { fill(c, col, oval(x, 0, r)); fill(c, bg, oval(x + dx, 0, r * 0.8)); };
  const EM = {
    adler(c) { fill(c, '#c9962a', shape('M0 -15L4 -12L3 -7L14 -12V8L5 6L6 14H-6L-5 6L-14 8V-12L-3 -7L-4 -13Z')); },
    siegel(c) { const p = [0, 2, 4, 1, 3].map(i => { const a = -Math.PI / 2 + i * Math.PI * 0.4; return `${Math.cos(a) * 26} ${Math.sin(a) * 26}`; }); line(c, 5, shape(`M${p.join('L')}Z`), '#0b6b3c'); },
    doppeladler(c) { fill(c, '#1b1b1b', shape('M0 -14L-5 -26L-16 -27L-10 -21L-14 -17L-8 -13L-32 -20L-27 -10L-32 -8L-25 -1L-29 2L-20 7L-9 5L-13 17L-6 13L0 30L6 13L13 17L9 5L20 7L29 2L25 -1L32 -8L27 -10L32 -20L8 -13L14 -17L10 -21L16 -27L5 -26Z')); },
    kosovo(c) { fill(c, '#e0b23c', shape('M-4 -12L6 -14L10 -4L18 0L14 10L6 12L2 24L-6 16L-16 10L-14 0L-6 -4Z')); for (let i = 0; i < 6; i++) fill(c, '#fff', star(-30 + i * 12, -24 - Math.sin((i + 0.5) / 6 * Math.PI) * 8, 6, 0.42)); },
    schild(c, W) { c.translate(-W * 0.28, -2); inked(c, shape('M-15 -20H15V4Q14 18 0 24Q-14 18 -15 4Z'), '#d2303d', 3); fill(c, '#fff', shape('M0 -10L4 -15L12 -8V4L5 6L0 16L-5 6L-12 4V-8L-4 -15Z')); fill(c, '#ffc928', shape('M-9 -20L-10 -30L-4 -25L0 -32L4 -25L10 -30L9 -20Z')); },
    bosnien(c, W) { fill(c, '#ffd21a', shape(`M${-W * 0.36} -50H${W * 0.75}V50Z`)); for (let i = 0; i < 7; i++) fill(c, '#fff', star(-W * 0.52 + i * W * 0.185, -46 + i * 16.5, 8, 0.42)); },
    schach(c) { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#e2231a'; c.fillRect(-17.5 + i * 7, -17 + j * 7, 7.2, 7.2); } line(c, 3, shape('M-17.5 -17H17.5V18H-17.5Z')); },
    dreisterne(c, W) { [-0.5, 0, 0.5].forEach(k => fill(c, '#d3202b', star(k * W, 0, 13, 0.42))); },
    mondrot(c) { fill(c, '#d3202b', new Path2D('M10 -17A23 23 0 1 0 10 17A18 18 0 1 1 10 -17Z')); fill(c, '#d3202b', star(8, 0, 12, 0.42)); },
    mondkreis(c) { fill(c, '#fff', oval(0, 0, 30)); cres(c, '#e2231a', '#fff', -2, 21, 6); fill(c, '#e2231a', star(7, 0, 11, 0.42)); },
    zeder(c) { fill(c, '#168a4c', shape('M0 -24L10 -13H5L18 -3H9L25 9H4V22H-4V9H-25L-9 -3H-18L-5 -13H-10Z')); },
    griechen(c, W) { const s = 55.6; c.fillStyle = '#1d63b0'; c.fillRect(-W, -50, s, s); c.fillStyle = '#fff'; c.fillRect(-W, -50 + s * 0.4, s, s * 0.2); c.fillRect(-W + s * 0.4, -50, s * 0.2, s); },
    portugal(c, W) { c.translate(-W * 0.2, 0); inked(c, oval(0, 0, 20), '#ffd21a', 2); fill(c, '#e2231a', shape('M-11 -12H11V3Q10 13 0 16Q-10 13 -11 3Z')); fill(c, '#fff', shape('M-7 -8H7V2Q6 9 0 11Q-6 9 -7 2Z')); },
    usa(c, W) { c.fillStyle = '#2b3f7e'; c.fillRect(-W, -50, W * 0.95, 57.2); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) fill(c, '#fff', star(-W + W * 0.95 * (i + 0.5) / 3, -41 + j * 19, 7, 0.42)); },
    raute(c, W) { fill(c, '#ffd21a', shape(`M0 -40L${W * 0.86} 0L0 40L${-W * 0.86} 0Z`)); fill(c, '#23408f', oval(0, 0, 20)); line(c, 4, shape('M-19 -4Q2 -8 18 8'), '#fff'); },
    union(c, W) { const d = shape(`M${-W} -50L${W} 50M${W} -50L${-W} 50`), k = shape(`M0 -50V50M${-W} 0H${W}`); line(c, 20, d, '#fff'); line(c, 7, d, '#d3202b'); line(c, 32, k, '#fff'); line(c, 18, k, '#d3202b'); },
    strahlen(c, W) { const R = 120; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = 0.13; fill(c, '#ffd21a', shape(`M0 0L${Math.cos(a - b) * R} ${Math.sin(a - b) * R}L${Math.cos(a + b) * R} ${Math.sin(a + b) * R}Z`)); } fill(c, '#d8232a', oval(0, 0, 19)); fill(c, '#ffd21a', oval(0, 0, 15)); },
    schwarzstern(c) { fill(c, '#1b1b1b', star(0, 0, 18, 0.42)); },
    mexiko(c) { fill(c, '#8a5a2b', shape('M0 -16L5 -10L16 -8L8 0L10 10L2 7L-4 14L-6 4L-14 0L-6 -5L-4 -13Z')); line(c, 4, shape('M-14 14Q0 22 14 14'), '#168a4c'); },
    philippinen(c, W) { fill(c, '#fff', shape(`M${-W} -50L${-W * 0.05} 0L${-W} 50Z`)); fill(c, '#ffc928', star(-W * 0.68, 0, 15, 0.6, 8)); },
    gelbstern(c) { fill(c, '#ffe14d', star(0, 2, 30, 0.42)); },
    punkt(c, W) { fill(c, '#e8324f', oval(-W * 0.08, 0, 29)); },
    maisonne(c) { fill(c, '#f2b22e', star(0, 0, 15, 0.65, 12)); },
    mondweiss(c, W) { c.translate(W * 0.22, 0); c.rotate(-0.6); cres(c, '#fff', '#12603a', 0, 24, 8); fill(c, '#fff', star(14, 0, 9, 0.42)); },
  };
  const EMBLEM = Object.fromEntries(Object.entries(EM).map(([k, draw]) => [k, (c, w, h, m) => { c.scale(m / 100, m / 100); draw(c, w * 50, h * 50); }]));

  // Flagge in ein Feld w x h
  function flag(c, f, w, h = w) {
    const rect = (col, x, y, a, b) => { c.fillStyle = col; c.fillRect(x, y, a, b); }, m = Math.min(w, h), X = w / 2, Y = h / 2;
    if (f.h) f.h.forEach((k, i) => rect(k, 0, i * h / f.h.length, w, h / f.h.length + 1));
    if (f.v) f.v.forEach((k, i) => rect(k, i * w / f.v.length, 0, w / f.v.length + 1, h));
    if (f.n) { rect(f.n[0], 0, 0, w, h); const t = m * 0.24; f.n.slice(1).forEach((k, i) => { const b = i ? t * 0.5 : t; rect(k, w * 0.38 - b / 2, 0, b, h); rect(k, 0, Y - b / 2, w, b); }); }
    if (f.c) rect(f.c, 0, 0, w, h);
    if (f.x === 'kreuz') { rect('#e2231a', 0, 0, w, h); rect('#fff', X - m * 0.1, Y - m * 0.32, m * 0.2, m * 0.64); rect('#fff', X - m * 0.32, Y - m * 0.1, m * 0.64, m * 0.2); }
    if (f.x === 'mond') { rect('#e2231a', 0, 0, w, h); fill(c, '#fff', oval(X - m * 0.07, Y, m * 0.26)); fill(c, '#e2231a', oval(X, Y, m * 0.21)); fill(c, '#fff', star(X + m * 0.2, Y, m * 0.12, 0.42)); }
    if (f.e) { c.save(); c.translate(X, Y); EMBLEM[f.e](c, w / m, h / m, m); c.restore(); }
    if (f.x === 'sonne') { rect('#fff', 0, 0, w, h); fill(c, '#d5213c', oval(X, Y, m * 0.28)); }
  }
  function flagCard(c, f) { const p = new Path2D(); p.roundRect(5, 5, 98, 66, 14); inside(c, p, () => flag(c, f, 108, 76)); line(c, 7, p, '#fff'); }
  function ball(c, f, s = 160) {
    const p = oval(s / 2, s / 2, s / 2 - 5);
    inside(c, p, () => {
      flag(c, f, s);
      c.fillStyle = 'rgba(16,30,60,.2)'; c.fill(shape(`M0 0H${s}V${s}H0Z M${s * 0.95} ${s * 0.43}A${s * 0.5} ${s * 0.5} 0 1 0 ${-s * 0.05} ${s * 0.43}A${s * 0.5} ${s * 0.5} 0 1 0 ${s * 0.95} ${s * 0.43}Z`), 'evenodd');
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fill(oval(s * 0.3, s * 0.17, s * 0.13, s * 0.06, -0.6));
    });
    line(c, 8, p);
  }

  const CROWD = ['#ff8a5c', '#ffe14d', '#6fd069', '#ff7fb5', '#58d3ff', '#c58bff', '#ffffff'];
  function background(c) {
    c.fillStyle = '#5fd9d6'; c.fillRect(0, 0, 1080, 1920);
    fill(c, '#46cbd0', shape('M0 190 Q270 130 540 190 T1080 190 V700 H0Z'));
    fill(c, '#30b6c6', shape('M0 380 Q270 320 540 380 T1080 380 V700 H0Z'));
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(shape('M150 0H290L90 640H-140Z M480 0H560L500 640H360Z M800 0H960L1080 520V640H900Z'));
    fill(c, '#1b83a4', shape('M0 440 Q90 380 170 470 Q250 520 260 640 H0Z M1080 410 Q980 360 910 460 Q840 520 830 640 H1080Z'));
    const weed = (x, y, h, k) => { const d = `M${x} ${y} q-34 -${h * 0.25} 0 -${h * 0.5} t0 -${h * 0.5}`; line(c, 34, shape(d)); line(c, 20, shape(d), k); };
    weed(60, 620, 300, '#35b36b'); weed(118, 620, 190, '#6fd069'); weed(1024, 620, 260, '#35b36b'); weed(968, 620, 160, '#6fd069');
    const coral = (x, y, s, k) => { c.save(); c.translate(x, y); c.scale(s, 1); const d = shape('M0 0V-110 M0 -40 Q50 -50 50 -104 M0 -64 Q-46 -72 -46 -120 M50 -76 Q78 -84 78 -112'); line(c, 42, d); line(c, 27, d, k); c.restore(); };
    coral(200, 600, 1, '#ff8a5c'); coral(882, 600, -1, '#ffc14a');
    // Tribüne
    c.fillStyle = '#12355a'; c.fillRect(0, 600, 1080, 1320);
    for (let r = 480; r < 1000; r += 62) line(c, 5, oval(540, 1500, r), '#1c4a78');
  }
  // Publikum: kleine Fische rund um die Arena
  function crowd(c) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 1010, row = 0; y < 1950; y += 50, row++) for (let x = (row % 2) * 32 - 10; x < 1110; x += 64) {
      const px = x + rnd() * 14 - 7, py = y + rnd() * 10 - 5, k = CROWD[Math.floor(rnd() * CROWD.length)], left = px < 540 ? 1 : -1;
      if (Math.hypot(px - 540, py - 1500) < 474 || (py < 1100 && px > 330 && px < 750) || (py < 1090 && (px < 360 || px > 720))) continue;
      c.save(); c.translate(px, py); c.scale(left, 1);
      inked(c, shape('M-18 0L-32 -13V13Z'), k, 5); inked(c, oval(0, 0, 23, 20), k, 5); fill(c, '#fff', oval(8, -4, 8)); fill(c, INK, oval(10, -4, 4)); line(c, 4, shape(rnd() < 0.5 ? 'M6 9Q12 14 17 8' : 'M9 10h6')); c.restore();
    }
  }
  function ledge(c) { // 1080 x 80, Lottis Balkon
    c.fillStyle = INK; c.fillRect(0, 0, 1080, 80); c.fillStyle = '#ff6f5b'; c.fillRect(0, 8, 1080, 64); c.fillStyle = '#ff9180'; c.fillRect(0, 8, 1080, 12);
  }
  function arena(c) { // 960 x 960
    const o = (r, k) => fill(c, k, oval(480, 480, r)), G = 'M390 66 V6 Q480 -34 570 6 V66Z';
    o(446, INK); o(436, '#ff6f5b'); o(428, '#ff8472'); o(388, INK); o(379, '#ffe6ab'); o(300, '#ffdc92'); o(205, '#ffe6ab');
    line(c, 8, oval(480, 480, 112), '#f6c766'); fill(c, '#f6c766', star(480, 480, 80, 0.52));
    // vier Tore
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(480, 480); c.rotate(i * Math.PI / 2); c.translate(-480, -406);
      inked(c, shape('M396 -30H564V52H396Z'), '#ffc14a', 9); inked(c, shape('M420 52V4Q480 -34 540 4V52Z'), '#0d2547', 8);
      for (let x = 442; x < 535; x += 25) line(c, 8, shape(`M${x} -8V34`), '#7fa6c9'); c.restore();
    }
  }
  function lamps(c) { for (let i = 0; i < 24; i++) { if (i % 6 === 0) continue; const a = i * TAU / 24; fill(c, i % 2 ? '#fff' : '#ffe14d', oval(480 + Math.cos(a) * 408, 480 + Math.sin(a) * 408, 11)); } }
  function shark(c) { // 200 x 200
    inked(c, shape('M76 40Q92 4 122 2Q116 30 128 46Z'), '#6d86a3', 9); inked(c, shape('M24 104L-4 146L38 142ZM176 104L204 146L162 142Z'), '#6d86a3', 9);
    const p = oval(100, 108, 78, 74); fill(c, '#7f9bb8', p); inside(c, p, () => fill(c, '#eaf4fb', oval(100, 172, 74, 62))); line(c, 9, p);
    line(c, 9, shape('M48 70L84 86M152 70L116 86')); [68, 132].forEach(x => { fill(c, '#fff', oval(x, 97, 14, 13)); fill(c, INK, oval(x + (x < 100 ? 3 : -3), 98, 7)); });
    const m = shape('M50 122Q100 142 150 122Q142 168 100 168Q58 168 50 122Z'); fill(c, '#8e1f45', m); inside(c, m, () => { for (let x = 50; x < 150; x += 17) { fill(c, '#fff', shape(`M${x} 122L${x + 17} 122L${x + 8.5} 146Z`)); fill(c, '#fff', shape(`M${x} 170L${x + 17} 170L${x + 8.5} 150Z`)); } }); line(c, 7, m);
  }
  function ribbon(c) { // 760 x 130
    inked(c, shape('M10 36H120V122H10L40 79Z M750 36H640V122H750L720 79Z'), '#a81538', 8); inked(c, shape('M70 10H690V104H70Z'), '#e8324f', 9); line(c, 4, shape('M84 22H676M84 92H676'), '#ff8a9b');
  }

  // Lotti, das Axolotl
  const PINK = '#ffa3cb', LIGHT = '#ffd0e4', CORAL = '#ff5f7e';
  const parts = {
    head: [480, 340, c => {
      const p = shape('M240 22 C380 22 462 86 462 176 C462 270 370 318 240 318 C110 318 18 270 18 176 C18 86 100 22 240 22Z');
      fill(c, PINK, p);
      inside(c, p, () => { fill(c, '#f387b6', shape('M0 210 Q240 350 480 210 V340 H0Z')); fill(c, PINK, oval(240, 150, 236, 144)); fill(c, LIGHT, oval(150, 72, 62, 22, -0.35)); });
      line(c, 12, p); fill(c, CORAL, oval(72, 214, 34, 20)); fill(c, CORAL, oval(408, 214, 34, 20));
      [[214, 60], [240, 48], [268, 62]].forEach(([x, y]) => fill(c, '#f387b6', oval(x, y, 7)));
    }],
    gill: [220, 280, c => { // Ansatz rechts bei (200,140)
      [['M200 140 Q130 110 96 34', [[96, 34], [84, 74], [126, 58], [112, 104]]], ['M200 146 Q110 150 34 140', [[34, 140], [66, 112], [72, 166], [112, 122]]], ['M200 152 Q140 190 92 244', [[92, 244], [80, 204], [126, 224], [118, 180]]]].forEach(([d, dots]) => {
        const s = shape(d); dots.forEach(([x, y]) => line(c, 11, oval(x, y, 15))); line(c, 42, s);
        dots.forEach(([x, y]) => fill(c, CORAL, oval(x, y, 16))); line(c, 27, s, CORAL); line(c, 8, s, '#ff93a8');
      });
    }],
    body: [300, 300, c => {
      const p = shape('M150 14 C220 14 252 90 268 170 C284 250 230 288 150 288 C70 288 16 250 32 170 C48 90 80 14 150 14Z');
      fill(c, PINK, p); inside(c, p, () => { fill(c, '#f387b6', shape('M0 0H300V70H0Z')); fill(c, LIGHT, oval(150, 200, 78, 100)); }); line(c, 12, p);
    }],
    arm: [90, 180, c => { const p = shape('M45 12 C66 12 72 30 72 60 L76 128 C82 158 66 170 45 170 C24 170 8 158 14 128 L18 60 C18 30 24 12 45 12Z'); inked(c, p, PINK, 11); line(c, 7, shape('M35 150V164 M55 150V164')); }],
    tail: [260, 200, c => { const p = shape('M20 150 Q120 170 160 100 Q190 30 244 20 Q256 110 200 160 Q130 210 20 186Z'); inked(c, p, '#ff7f9f', 11); }],
    eyeOpen: [90, 100, c => { fill(c, INK, oval(45, 50, 32, 38)); fill(c, '#fff', oval(35, 34, 13, 15)); fill(c, '#fff', oval(56, 66, 7)); }],
    eyeShut: [90, 100, c => line(c, 12, shape('M14 50 Q45 72 76 50'))],
    eyeHappy: [90, 100, c => line(c, 13, shape('M12 64 Q45 14 78 64'))],
    eyeStar: [90, 100, c => inked(c, star(45, 52, 40, 0.52), '#ffe14d', 8)],
    mouthSmile: [160, 110, c => line(c, 11, shape('M36 30 Q80 74 124 30'))],
    mouthOpen: [160, 110, c => { const p = shape('M26 18 H134 Q132 98 80 98 Q28 98 26 18Z'); fill(c, '#8e1f45', p); inside(c, p, () => fill(c, '#ff7f9f', oval(80, 92, 38, 26))); line(c, 11, p); }],
    mouthOh: [160, 110, c => inked(c, oval(80, 50, 23, 29), '#8e1f45', 10)],
    mouthWorry: [160, 110, c => line(c, 11, shape('M34 50 q12 -20 24 0 t24 0 t24 0 t20 -4'))],
  };
  const fx = {
    star: [60, 60, c => inked(c, star(30, 32, 25, 0.54), '#ffd52e', 5)],
    heart: [100, 100, icons.herz],
    bubble: [60, 60, c => { fill(c, 'rgba(255,255,255,.28)', oval(30, 30, 25)); line(c, 4, oval(30, 30, 25), 'rgba(255,255,255,.9)'); fill(c, '#fff', oval(21, 20, 6)); }],
    flake: [60, 60, c => { for (let i = 0; i < 3; i++) { c.save(); c.translate(30, 30); c.rotate(i * Math.PI / 3); line(c, 7, shape('M0 -24V24 M-8 -20L0 -12L8 -20 M-8 20L0 12L8 20'), '#fff'); c.restore(); } }],
    dot: [24, 24, c => fill(c, '#fff', oval(12, 12, 11))],
    confetti: [24, 16, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 24, 16); }],
    ring: [400, 400, c => { line(c, 26, oval(200, 200, 182), 'rgba(255,255,255,.95)'); line(c, 10, oval(200, 200, 160), 'rgba(255,225,77,.95)'); }],
    shield: [240, 240, c => { fill(c, 'rgba(120,225,255,.3)', oval(120, 120, 112)); line(c, 10, oval(120, 120, 112), '#e6fbff'); line(c, 10, shape('M52 88 Q66 56 96 46'), '#fff'); }],
    ice: [200, 200, c => { const p = shape('M34 40 L100 16 L168 42 L186 120 L150 178 L52 180 L14 118Z'); fill(c, 'rgba(150,230,255,.6)', p); line(c, 9, p, '#eafcff'); line(c, 9, shape('M50 66L82 52 M44 96L56 90'), '#fff'); }],
    rays: [1000, 1000, c => { c.fillStyle = 'rgba(255,236,120,.5)'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(500, 500); c.lineTo(500 + Math.cos(a) * 500, 500 + Math.sin(a) * 500); c.lineTo(500 + Math.cos(a + 0.26) * 500, 500 + Math.sin(a + 0.26) * 500); c.fill(); } }],
    eyes: [100, 60, c => { [28, 72].forEach(x => { inked(c, oval(x, 30, 21, 25), '#fff', 6); fill(c, INK, oval(x + 3, 33, 10, 13)); fill(c, '#fff', oval(x, 27, 4)); }); }],
    eyesHurt: [100, 60, c => { [28, 72].forEach(x => { inked(c, oval(x, 30, 21, 25), '#fff', 6); line(c, 7, shape(`M${x - 9} 21L${x + 9} 39M${x + 9} 21L${x - 9} 39`)); }); }],
    foot: [50, 34, c => inked(c, oval(25, 17, 20, 12), '#ff9a3d', 6)],
    shadow: [140, 44, c => fill(c, 'rgba(122,78,18,.28)', oval(70, 22, 68, 20))],
    crown: [100, 100, icons.krone],
    bg: [1080, 1920, background], crowd: [1080, 1920, crowd], ledge: [1080, 80, ledge], arena: [960, 960, arena], lamps: [960, 960, lamps], ribbon: [760, 130, ribbon], 'ball-HAI': [200, 200, shark],
    trident: [60, 160, c => { const d = shape('M30 150V46M10 14V34Q10 50 30 50Q50 50 50 34V14M30 50V10'); line(c, 19, d); line(c, 9, d, '#ffd52e'); }],
    blaster: [130, 84, c => { inked(c, shape('M34 40H58L52 76H30Z'), '#ff9a3d', 7); inked(c, shape('M12 18H84V46H12Z'), '#ff5f7e', 7); inked(c, shape('M84 12L118 6V56L84 50Z'), '#ffd52e', 7); inked(c, oval(40, 18, 17, 13), '#8fe6ff', 6); fill(c, '#fff', oval(35, 14, 5, 3)); }],
    buckler: [90, 90, c => { inked(c, oval(45, 45, 37), '#ffb35c', 7); line(c, 5, shape('M45 80V12M45 80L22 18M45 80L68 18M45 80L10 38M45 80L80 38'), '#c9702a'); }],
  };

  globalThis.Art = {
    INK,
    build(scene) {
      const add = (key, w, h, draw) => { if (scene.textures.exists(key)) return; const t = scene.textures.createCanvas(key, w, h); draw(t.getContext()); t.refresh(); };
      for (const [k, a] of Object.entries({ ...parts, ...fx })) add(k, ...a);
      for (const [k, d] of Object.entries(icons)) add('gift-' + k, 100, 100, d);
      for (const t of Conf.TEAMS) { add('ball-' + t.id, 160, 160, c => ball(c, t.flag)); add('flag-' + t.id, 108, 76, c => flagCard(c, t.flag)); }
    },
    iconUrl: memo(k => url(100, icons[k])), ballUrl: memo(id => (id === 'HAI' ? url(200, shark) : url(160, c => ball(c, Conf.team(id).flag)))),
  };
  // Macht aus einer Bilddatei ein 100 x 100 großes Symbol ohne durchsichtigen Rand
  Art.square = async file => {
    const src = URL.createObjectURL(file), im = new Image();
    try { im.src = src; await im.decode(); } finally { URL.revokeObjectURL(src); }
    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), k = Math.min(1, 500 / Math.max(im.width, im.height));
    const a = canvas(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))), ac = a.getContext('2d'); ac.drawImage(im, 0, 0, a.width, a.height);
    const px = ac.getImageData(0, 0, a.width, a.height).data; let x0 = a.width, y0 = a.height, x1 = -1, y1 = -1;
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (px[(y * a.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) throw new Error('leer');
    const w = x1 - x0 + 1, h = y1 - y0 + 1, s = 100 / Math.max(w, h), b = canvas(100, 100), bc = b.getContext('2d'); bc.imageSmoothingQuality = 'high';
    bc.drawImage(a, x0, y0, w, h, (100 - w * s) / 2, (100 - h * s) / 2, w * s, h * s);
    return b.toDataURL('image/png');
  };
  // Rundes Gesicht für den Ball: Profilbild, ohne Bild der erste Buchstabe des Namens
  Art.face = (im, name) => {
    const e = document.createElement('canvas'), c = e.getContext('2d'), R = 74, disc = r => { c.beginPath(); c.arc(80, 80, r, 0, 7); }; e.width = e.height = 160;
    disc(R + 4); c.fillStyle = Art.INK; c.fill(); disc(R); c.fillStyle = '#ffd52e'; c.fill(); c.save(); disc(R - 7); c.clip();
    if (im) { const s = Math.min(im.width, im.height); c.imageSmoothingQuality = 'high'; c.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 13, 13, 134, 134); }
    else {
      const ch = Array.from(String(name).replace(/[^\p{L}\d]/gu, ''))[0] ?? '?', hue = [...String(name)].reduce((a, x) => (a * 31 + x.codePointAt(0)) % 360, 7);
      c.fillStyle = `hsl(${hue} 55% 42%)`; c.fillRect(0, 0, 160, 160); c.fillStyle = '#fff'; c.font = '84px "Lilita One", "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch.toUpperCase(), 80, 85);
    }
    c.restore(); return e;
  };
  function url(s, draw) { const e = document.createElement('canvas'); e.width = e.height = s; draw(e.getContext('2d')); return e.toDataURL(); }
  function memo(fn) { const m = {}; return k => m[k] ??= fn(k); }
})();
