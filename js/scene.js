// Darstellung in Phaser 3. Die Szene kennt keine Regeln: sie zeichnet, was die Events melden,
// und meldet nur zurück, wenn sich zwei Kämpfer berühren ('fight').
const HEAD = { fontFamily: 'Lilita One, Arial Black, sans-serif', color: '#ffffff' };
const TEXT = { fontFamily: 'Nunito, Arial, sans-serif', fontStyle: '800', color: '#ffffff' };
const CX = 540, CY = 1500, R = 366; // Arena
const GATES = [[0, -1], [1, 0], [-1, 0], [0, 1]].map(([x, y]) => ({ x: CX + x * 400, y: CY + y * 400 }));
const fmt = n => n.toLocaleString('de-DE');
const clock = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

globalThis.ArenaScene = class extends Phaser.Scene {
  constructor(bus, getConfig) { super('arena'); this.bus = bus; this.cfg = getConfig; this.fighters = new Map(); this.cells = new Map(); this.banners = []; }

  create() {
    Art.build(this);
    this.add.image(0, 0, 'bg').setOrigin(0);
    this.crowd = this.add.image(0, 0, 'crowd').setOrigin(0);
    this.add.particles(0, 0, 'bubble', { x: { min: 40, max: 1040 }, y: 600, speedY: { min: -80, max: -45 }, scale: { min: 0.25, max: 0.7 }, alpha: { start: 0.7, end: 0 }, lifespan: 8000, frequency: 900 });
    this.mascot = new Mascot(this, CX, 330);
    this.add.rectangle(0, 600, 1080, 390, 0x12355a).setOrigin(0); // verdeckt Lottis Unterkörper und die Strahlen
    this.add.image(0, 566, 'ledge').setOrigin(0);
    this.add.image(CX, CY, 'arena'); this.lamps = this.add.image(CX, CY, 'lamps');
    this.callText = this.add.container(CX, 1330, [this.add.text(0, -42, 'Schreib dein Land', { ...HEAD, fontSize: 74, color: '#17324d' }).setOrigin(0.5), this.add.text(0, 42, 'in den Chat!', { ...HEAD, fontSize: 74, color: '#e8324f' }).setOrigin(0.5)]).setVisible(false);
    this.ballLayer = this.add.container();

    const em = (key, o) => this.add.particles(0, 0, key, { emitting: false, maxAliveParticles: 90, ...o });
    this.fx = {
      star: em('star', { speed: { min: 120, max: 420 }, scale: { start: 0.9, end: 0 }, rotate: { min: 0, max: 360 }, lifespan: 750 }),
      heart: em('heart', { speedY: { min: -260, max: -120 }, speedX: { min: -110, max: 110 }, scale: { start: 0.42, end: 0.1 }, lifespan: 850 }),
      flake: em('flake', { speed: { min: 60, max: 260 }, scale: { start: 0.8, end: 0 }, lifespan: 1100, rotate: { min: 0, max: 180 } }),
      dot: em('dot', { speed: { min: 150, max: 380 }, scale: { start: 1, end: 0 }, lifespan: 420 }),
      confetti: em('confetti', { emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-380, -40, 760, 160) }, speedY: { min: 200, max: 420 }, speedX: { min: -60, max: 60 }, rotate: { start: 0, end: 720 }, lifespan: 2600, tint: [0xff5f7e, 0xffe14d, 0x58d3ff, 0x6fd069, 0xffffff], maxAliveParticles: 160 }).setDepth(12),
    };
    this.ring = this.add.image(CX, CY, 'ring').setVisible(false);
    this.makeHud(); this.makeChat(); this.makeWinner();
    // Feste Vorräte statt ständig neuer Objekte: bleibt auch nach Stunden schnell.
    this.flyers = this.pool(16, () => this.add.image(0, 0, 'gift-rose').setDepth(15));
    this.shots = this.pool(20, () => this.add.image(0, 0, 'bubble').setDepth(7));
    this.floats = this.pool(18, () => this.add.text(0, 0, '', { ...HEAD, fontSize: 60, stroke: Art.INK, strokeThickness: 12 }).setOrigin(0.5).setDepth(9));

    this.bus.on('round:start', d => this.onStart(d)).on('round:go', () => this.shout('Los!')).on('round:tick', d => this.onTick(d)).on('round:end', d => this.onEnd(d))
      .on('round:pause', d => this.onPause(d)).on('enter', d => this.onEnter(d)).on('state', d => this.onState(d)).on('blow', d => this.onBlow(d))
      .on('action', d => this.onAction(d)).on('out', d => this.onOut(d))
      .on('live:gifts', () => this.drawTable()).on('wins', d => { this.wins = d.wins; this.drawTable(); })
      .on('join', d => this.live(`${this.nick(d.user)} ist im Team ${Conf.team(d.team).name.replace('Team ', '')}`))
      .on('chat', d => { const text = Conf.chatText(this.cfg(), d.text); if (text) this.say(d.user, text); })
      .on('visit', d => { this.setGuest(d.team, d.user, d.pic); this.live(`${this.nick(d.user)} bringt ${Conf.team(d.team).name} in die Arena!`); }).on('config', () => { this.drawTable(); this.drawBonus(); this.placeChat(); })
      .on('wish', d => { this.drawTable(); this.live(`Neu dabei: ${Conf.team(d.team).name}!`); })
      .on('wished', d => { const n = Conf.team(d.team).name, rest = d.need - d.count; this.live(rest > 0 ? `${n} gewünscht! Noch ${rest}× schreiben, dann ist es dabei` : `${n} kommt in der nächsten Runde dazu!`); })
      .on('welcome', d => this.onWelcome(d)).on('captain', d => this.onCaptain(d)).on('finale', d => this.onFinale(d)).on('likes:state', d => this.drawBonus(d)).on('bonus', d => this.onBonus(d));
    this.bus.emit('scene:ready');
  }
  pool(n, make) { return Array.from({ length: n }, () => make().setVisible(false)); }
  take(pool) { return pool.find(o => !o.visible); }
  fit(t, w) { t.setScale(1); if (t.width > w) t.setScale(w / t.width); return t; }

  // ---------- Feste Anzeigen ----------
  makeHud() {
    this.table = this.add.container(); this.drawTable();
    this.liveText = this.add.text(540, 607, 'Welches Land gewinnt heute?', { ...TEXT, fontSize: 36 }).setOrigin(0.5); this.liveIcon = this.add.image(60, 607, 'gift-rose').setScale(0.5).setVisible(false);
    this.likeBox = this.add.graphics(); this.likeText = this.add.text(216, 526, '', { ...HEAD, fontSize: 34 }).setOrigin(0.5); this.likeHeart = this.add.image(48, 526, 'heart').setScale(0.5);
    this.followBox = this.add.graphics(); this.followText = this.add.text(888, 526, '', { ...HEAD, fontSize: 34 }).setOrigin(0.5); this.drawBonus();
    const g = this.add.graphics();
    g.fillStyle(0x17324d).fillRoundedRect(362, 976, 356, 118, 28); g.fillStyle(0xffc14a).fillRoundedRect(369, 983, 342, 104, 22); g.fillStyle(0x0d2547).fillRoundedRect(379, 993, 322, 84, 15);
    g.fillStyle(0x24507f).fillRoundedRect(24, 1000, 300, 70, 35).fillRoundedRect(756, 1000, 300, 70, 35);
    this.timeText = this.add.text(540, 1034, '3:00', { ...HEAD, fontSize: 86 }).setOrigin(0.5);
    this.roundText = this.add.text(174, 1034, 'Runde 1', { ...HEAD, fontSize: 40 }).setOrigin(0.5);
    this.sideBall = this.add.image(802, 1035, 'ball-DE').setScale(0.36).setVisible(false);
    this.sideText = this.add.text(906, 1034, '', { ...HEAD, fontSize: 34 }).setOrigin(0.5);
    this.ribbon = this.add.container(CX, 1196, [this.add.image(0, 0, 'ribbon'), this.ribbonText = this.add.text(0, -8, '', { ...HEAD, fontSize: 58 }).setOrigin(0.5)]).setDepth(8).setVisible(false);
    this.pauseText = this.add.text(CX, CY, 'Pause', { ...HEAD, fontSize: 130, stroke: Art.INK, strokeThickness: 24 }).setOrigin(0.5).setDepth(30).setVisible(false);
  }
  // ---------- Profilbilder ----------
  // Je Zuschauer eine Textur. Bis das Bild geladen ist (oder wenn es keins gibt), steht dort der erste Buchstabe des Namens.
  faceKey(user) {
    this.faces ??= new Map(); let e = this.faces.get(user);
    if (!e) {
      e = { key: 'face-' + (this.faceNo = (this.faceNo ?? 0) + 1) }; this.textures.addCanvas(e.key, Art.face(null, this.nick(user))); this.faces.set(user, e);
      if (this.faces.size > 80) { // älteste, gerade nicht gezeigte Bilder freigeben
        const used = new Set([...this.lines.map(l => l.id), ...[...this.fighters.values()].map(f => f.guest), this.winFanUser, user]);
        for (const [u, x] of this.faces) { if (this.faces.size <= 60) break; if (!used.has(u)) { this.textures.remove(x.key); this.faces.delete(u); } }
      }
    }
    return e.key;
  }
  async loadFace(user, pic) {
    if (!pic || !this.cfg().photo.on || !Conf.okUser(this.cfg(), user)) return;
    const key = this.faceKey(user), e = this.faces.get(user); if (e.done) return; e.done = true;
    try {
      const r = await fetch(pic, { referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status);
      const src = URL.createObjectURL(await r.blob()), im = new Image(); try { im.src = src; await im.decode(); } finally { URL.revokeObjectURL(src); }
      if (this.faces.get(user) !== e) return;
      const t = this.textures.get(key), c = t.getContext(); c.clearRect(0, 0, 160, 160); c.drawImage(Art.face(im, user), 0, 0); t.refresh();
    } catch { e.done = false; } // beim nächsten Geschenk noch einmal versuchen
  }
  // Wer zuletzt etwas für das Land getan hat, erscheint auf dem Ball
  setGuest(team, user, pic) {
    this.loadFace(user, pic); const f = this.fighters.get(team); if (!f || !this.cfg().photo.on) return;
    f.guest = user; f.guestAt = this.time.now; f.photo.setTexture(this.faceKey(user)); f.capText = null;
  }
  label(f, face) {
    const text = face ? this.nick(f.guest) : f.captain ? '★ ' + this.nick(f.captain) : ''; if (text === f.capText) return;
    f.capText = text; f.cap.setColor(face ? '#ffffff' : '#ffe14d'); this.cut(f.cap, text, 250);
  }
  // ---------- Chat im Bild ----------
  nick(u) { return Conf.nick(this.cfg(), u); }
  makeChat() {
    this.lines = []; this.chatBg = this.add.graphics();
    this.rows = Array.from({ length: 5 }, (_, i) => { const y = 176 + i * 64; return { y, face: this.add.image(52, y, 'dot').setScale(0.3), icon: this.add.image(52, y, 'gift-rose').setScale(0.46), name: this.add.text(0, y, '', { ...TEXT, fontSize: 30, color: '#ffe14d' }).setOrigin(0, 0.5), text: this.add.text(0, y, '', { ...TEXT, fontSize: 30 }).setOrigin(0, 0.5) }; });
    this.thanksBg = this.add.graphics(); this.thanksIcon = this.add.image(-205, 0, 'gift-rose').setScale(0.8); this.thanksText = this.add.text(32, 0, '', { ...HEAD, fontSize: 40 }).setOrigin(0.5);
    this.thanksBg.fillStyle(0x17324d).fillRoundedRect(-262, -50, 524, 100, 34).fillStyle(0xe8324f).fillRoundedRect(-254, -42, 508, 84, 27);
    this.thanks = this.add.container(780, 432, [this.thanksBg, this.thanksIcon, this.thanksText]).setVisible(false);
    this.placeChat();
  }
  placeChat() { const on = this.cfg().chat.on; this.mascot.place(on ? 780 : CX, on ? 0.8 : 1); this.thanks.x = on ? 780 : CX; this.drawChat(); }
  // Neue Zeilen kommen unten dazu, die ältesten fallen oben raus. Höchstens fünfmal pro Sekunde neu zeichnen.
  // Eine Geschenkserie bleibt eine Zeile, deren Zahl hochzählt.
  say(user, text, gift) {
    const same = gift?.n && this.lines.find(l => l.id === user && l.gift?.key === gift.key && l.gift.n && this.time.now - l.at < 12000);
    if (same) { same.gift.n += gift.n; same.at = this.time.now; same.text = fmt(same.gift.n) + '×'; } else this.lines.push({ id: user, at: this.time.now, user: this.nick(user), text: gift?.n ? fmt(gift.n) + '×' : text, gift }); if (this.lines.length > 5) this.lines.shift();
    if (!this.chatTimer) this.chatTimer = this.time.delayedCall(200, () => { this.chatTimer = null; this.drawChat(); });
  }
  cut(t, str, w) { t.setText(str); let a = Array.from(str); while (t.width > w && a.length > 1) { a = a.slice(0, Math.max(1, Math.min(a.length - 1, Math.floor(a.length * w / t.width)))); t.setText(a.join('').trimEnd() + '…'); } }
  drawChat() {
    const on = this.cfg().chat.on, skip = 5 - this.lines.length; this.chatBg.clear();
    this.rows.forEach((r, i) => {
      const l = on ? this.lines[i - skip] : null, show = !!l; r.icon.setVisible(show && !!l.gift); r.face.setVisible(show && !!l.gift?.n && this.cfg().photo.on); r.name.setVisible(show); r.text.setVisible(show); if (!l) return;
      const x = l.gift ? 84 : 36; if (l.gift) { const big = l.gift.scale ?? 0.46; r.icon.setTexture(l.gift.key).setScale(big); }
      this.cut(r.name, l.gift ? l.user : l.user + ':', 170); r.name.x = x; r.text.x = x + r.name.width + 10; this.cut(r.text, l.text, 452 - r.text.x); let end = r.text.x + r.text.width; r.icon.x = 52;
      if (r.face.visible) { r.face.setTexture(this.faceKey(l.id)); r.icon.x = end + 34; end += 60; }
      this.chatBg.fillStyle(l.gift ? 0xe8324f : 0x17324d, l.gift ? 0.92 : 0.72).fillRoundedRect(18, r.y - 28, end + 4, 56, 24);
    });
  }
  thank(text, key, scale) {
    this.tweens.killTweensOf(this.thanks); this.thanksIcon.setTexture(key).setScale(scale); this.fit(this.thanksText.setText(text), 390);
    this.thanks.setVisible(true).setAlpha(1).setScale(0.3); this.tweens.add({ targets: this.thanks, scale: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: this.thanks, alpha: 0, delay: 2200, duration: 250, onComplete: () => this.thanks.setVisible(false) });
  }
  // Zähler bis zum nächsten Like-Bonus und Hinweis auf den Follow-Bonus
  drawBonus(d = this.likeState ?? { now: 0 }) {
    const c = this.cfg(), l = c.likes, now = Math.min(d.now, l.every), key = JSON.stringify([now, l, c.follow]); if (key === this.bonusKey) return; this.bonusKey = key; this.likeState = d;
    this.likeBox.clear(); this.followBox.clear(); [this.likeText, this.likeHeart].forEach(o => o.setVisible(l.on)); this.followText.setVisible(c.follow.on);
    if (l.on) {
      this.likeBox.fillStyle(0x17324d).fillRoundedRect(20, 496, 368, 60, 30); const w = 356 * now / l.every; if (w > 48) this.likeBox.fillStyle(0xe8447a).fillRoundedRect(26, 502, w, 48, 24);
      this.fit(this.likeText.setText(`Noch ${fmt(l.every - now)} bis +${fmt(l.points)}`), 270);
    }
    if (c.follow.on) { this.followBox.fillStyle(0x17324d).fillRoundedRect(716, 496, 344, 60, 30); this.fit(this.followText.setText(`Folgen: +${fmt(c.follow.points)} Leben`), 310); }
  }
  onBonus({ kind, teams, points, user, total, taps }) {
    const land = Conf.team(teams[0]).name, own = kind === 'taps';
    if (user) { user = this.nick(user); this.say(user, own ? `${fmt(taps)} Likes: ${land} +${fmt(points)}` : 'folgt dir jetzt!', { key: 'heart', scale: 0.42 }); }
    this.live(own ? `${user}: ${fmt(taps)} Likes  •  ${land} +${fmt(points)}` : kind === 'follow' ? `${user} folgt jetzt!  •  ${land} +${fmt(points)}` : `${fmt(total)} Likes!  •  Alle Länder +${fmt(points)}`);
    if (document.hidden) return;
    if (kind === 'follow') this.thank(`Danke, ${user}!`, 'heart', 0.8);
    this.mascot.react(own ? 1 : kind === 'follow' ? 2 : 3); if (kind === 'likes') { this.shout(`${fmt(total)} Likes!`); this.pulse(this.likeHeart, 0.5); }
    for (const id of teams) { const f = this.fighters.get(id); if (!f) continue; f.safe = Math.max(f.safe, this.time.now + 1100); this.grow(f, 1.25, 250); this.fx.heart.explode(kind === 'likes' ? 12 : 8, f.x, f.y - 40); this.float(f.x, f.y - 120, '+' + fmt(points), '#ff9ec4', 1.1); }
  }
  // Oben die Länder, darunter je Stufe das Geschenk, das den Kämpfer stärkt.
  drawTable() {
    const c = this.cfg(), cols = c.columns, x0 = 116, w = (1080 - x0 - 6) / cols.length;
    this.table.removeAll(true); this.cells.clear();
    const g = this.add.graphics(); this.table.add(g);
    Conf.T.forEach((t, i) => {
      const y = 732 + i * 82; g.fillStyle([0x1f6f9c, 0xb8477a, 0x5a3fb8][i]).fillRoundedRect(6, y, 1068, 76, 20);
      this.table.add(this.fit(this.add.text(60, y + 38, '+' + fmt(c.tiers[t].points * (this.finale ?? 1)), { ...HEAD, fontSize: 40, color: '#ffe14d' }).setOrigin(0.5), 94));
    });
    this.table.add(this.fit(this.add.text(60, 690, 'Leben', { ...HEAD, fontSize: 34 }).setOrigin(0.5), 94));
    const best = Math.max(0, ...cols.map(col => this.wins?.[col.team] ?? 0));
    cols.forEach((col, k) => {
      const x = x0 + (k + 0.5) * w, z = Math.min(1, w / 116), n = this.wins?.[col.team] ?? 0; this.table.add(this.add.image(x, 688, 'flag-' + col.team).setScale(z));
      if (n) { // gesammelte Siege an der Flagge, Krone für das Land mit den meisten
        const t = this.add.text(x + 30 * z, 712, fmt(n), { ...HEAD, fontSize: 32, color: '#17324d' }).setOrigin(0.5), b = Math.max(42, t.width + 20);
        this.table.add([this.add.graphics().fillStyle(0x17324d).fillRoundedRect(t.x - b / 2 - 4, 690, b + 8, 44, 22).fillStyle(0xffd52e).fillRoundedRect(t.x - b / 2, 694, b, 36, 18), t]);
        if (n === best) this.table.add(this.add.image(x - 34 * z, 660, 'crown').setScale(0.42).setAngle(-14));
      }
      col.gifts.forEach((gift, i) => { if (!gift.name) return; const im = this.add.image(x, 770 + i * 82, this.giftKey({ icon: gift.icon, img: Conf.picture(gift) })).setScale(0.72); this.table.add(im); this.cells.set(col.team + i, im); });
    });
  }
  // Eigenes Bild, falls hochgeladen und schon geladen, sonst die gezeichnete Grafik
  giftKey({ icon, img }) {
    if (!img) return 'gift-' + icon;
    this.own ??= new Map();
    if (!this.own.has(img)) {
      const key = `own-${this.own.size}`; this.own.set(img, key);
      this.textures.once(`addtexture-${key}`, () => this.drawTable()); this.textures.addBase64(key, img);
    }
    const key = this.own.get(img); return this.textures.exists(key) ? key : 'gift-' + icon;
  }
  live(text, key) {
    this.liveAt = this.time.now; this.fit(this.liveText.setText(text), key ? 920 : 1010).setX(key ? 574 : 540);
    this.liveIcon.setVisible(!!key); if (key) this.liveIcon.setTexture(key).setX(574 - this.liveText.displayWidth / 2 - 40);
  }
  // Ist gerade nichts los, erzählt das Band vom Spiel. Es fordert nie zu Geschenken, Likes oder Follows auf (TikTok-Regel).
  hint() {
    const lead = this.ranks?.[0], n = this.hintNo = (this.hintNo ?? 0) + 1, wins = Object.entries(this.wins ?? {}).sort((a, b) => b[1] - a[1])[0];
    const say = [
      () => 'Aus welchem Land schaust du zu?',
      () => lead && `${Conf.team(lead.id).name} liegt vorn mit ${fmt(lead.hp)} Leben`,
      () => this.cfg().wish.on && 'Dein Land fehlt? Schreib es in den Chat!',
      () => wins && Conf.team(wins[0]) && `Die meisten Siege: ${Conf.team(wins[0]).name} (${fmt(wins[1])})`,
      () => 'Wer gewinnt diese Runde? Schreib deinen Tipp!',
    ];
    for (let i = 0; i < say.length; i++) { const t = say[(n + i) % say.length](); if (t) return this.live(t); }
  }
  // Neue Zuschauer mit Namen begrüßen, aber nur, wenn gerade keine andere Meldung läuft
  onWelcome({ user }) {
    if (!this.cfg().welcome.on || !this.running || this.halted || document.hidden || this.time.now - (this.liveAt ?? 0) < 2500) return;
    this.live(`Hi ${this.nick(user)}! Aus welchem Land schaust du zu?`); this.mascot.react(1);
  }
  // Name des besten Helfers unter dem Kämpfer
  onCaptain({ team, user, old }) {
    const f = this.fighters.get(team); if (!f) return; f.captain = user;
    if (document.hidden) return; this.pulse(f.cap);
  }
  onFinale({ factor }) { this.finale = factor; this.drawTable(); this.roundText.setText(`Geschenke ×${factor}`).setColor('#ffe14d'); this.fit(this.roundText, 270); this.timeText.setColor('#ffe14d'); this.shout(`Endspurt! Geschenke ×${factor}`); }
  side(text, team) { const k = text + team; if (k === this.sideKey) return; this.sideKey = k; this.sideBall.setVisible(!!team); if (team) this.sideBall.setTexture('ball-' + team); this.fit(this.sideText.setText(text), team ? 210 : 270).setX(team ? 936 : 906); }
  pulse(o, s = 1) { this.tweens.killTweensOf(o); o.setScale(s); this.tweens.add({ targets: o, scale: s * 1.18, duration: 110, yoyo: true }); }

  // Rotes Band; mehrere Meldungen kommen nacheinander.
  shout(text) { if (document.hidden) return; if (this.banners.length < 3) this.banners.push(text); if (!this.ribbon.visible) this.nextBanner(); }
  nextBanner() {
    const text = this.banners.shift(); if (!text) return void this.ribbon.setVisible(false);
    this.fit(this.ribbonText.setText(text), 580); this.ribbon.setVisible(true).setAlpha(1).setScale(0.2);
    this.tweens.add({ targets: this.ribbon, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: this.ribbon, alpha: 0, delay: this.banners.length ? 800 : 1500, duration: 180, onComplete: () => this.nextBanner() });
  }

  // ---------- Runde ----------
  onStart({ round }) {
    this.winner.setVisible(false); for (const f of this.fighters.values()) this.drop(f); this.fighters.clear(); this.running = true;
    if (this.finale) { this.finale = null; this.drawTable(); } this.ranks = [];
    this.mascot.setMood('ruhig'); this.mascot.rest(); this.roundText.setScale(1).setColor('#ffffff').setText(`Runde ${round}`); this.timeText.setColor('#ffffff'); this.shout(`Runde ${round}`);
  }
  onPause({ paused }) {
    if (paused && !this.halted) this.haltedAt = this.time.now;
    if (!paused && this.halted) for (const f of this.fighters.values()) { const d = this.time.now - this.haltedAt; f.frozen += d; f.safe += d; f.next += d; }
    this.halted = paused; this.pauseText.setVisible(paused);
  }
  onTick({ phase, left, alone, chatOpen }) {
    const t = clock(left);
    if (t !== this.shown) { this.shown = t; this.timeText.setText(t); if (phase === 'run' && left <= 20000 && left > 0) { this.timeText.setColor('#ff6b6b'); if (left <= 10000) this.pulse(this.timeText); } }
    const call = alone && (chatOpen || !this.ranks?.length) && phase !== 'end' && !this.cfg().autoFill.on && !this.halted;
    const solo = this.ranks?.[0]?.id, ck = chatOpen + (solo ?? '');
    if (call && ck !== this.callKey) { this.callKey = ck; const [a, b] = this.callText.list; this.fit(a.setText(solo ? `Wer stoppt ${Conf.den(solo)}?` : 'Welches Land gewinnt?'), 560); this.fit(b.setText(chatOpen ? 'Schreib dein Land!' : 'Gleich öffnet der Chat!'), 560); }
    if (phase !== 'end' && !this.halted && this.time.now - (this.liveAt ?? 0) > 5000) this.hint();

    if (call !== this.callText.visible) { this.callText.setVisible(call); this.mascot.calling = call; }
    if (phase === 'end') { this.nextText.setText(`Nächste Runde in ${Math.ceil(left / 1000)}`); return; }
    this.mascot.setMood(phase === 'run' && left <= 10000 ? 'nervös' : 'ruhig');
    if (alone) this.side('Gegner gesucht', null); else if (this.leader) this.side('führt', this.leader);
  }

  // ---------- Kämpfer ----------
  onEnter({ id, champion: champ, wins, captain }) {
    const shark = id === Conf.SHARK.id, im = (k, x, y) => this.add.image(x, y, k), old = this.fighters.get(id); if (old) this.drop(old);
    const gate = Phaser.Utils.Array.GetRandom(GATES), label = this.winLabel(wins);
    const f = { id, shark, x: champ ? CX : gate.x, y: champ ? CY : gate.y, vx: 0, vy: 0, kx: 0, ky: 0, size: 1, boost: 1, hurt: 0, frozen: 0, safe: this.time.now + 1500, next: 0, wait: 0, tx: CX, ty: CY, swing: 0, seed: Math.random() * 6, face: 1 };
    f.shadow = im('shadow', 0, 66); f.footL = im('foot', -26, 62); f.footR = im('foot', 26, 62);
    f.ball = im('ball-' + id, 0, 0).setScale(shark ? 0.86 : 0.82); f.eyes = im('eyes', 0, -8).setScale(0.86).setVisible(!shark);
    f.weapon = im('trident', 62, 34).setOrigin(0.5, 0.8).setScale(0.78).setVisible(!shark); f.buckler = im('buckler', -54, 26).setScale(0.66).setVisible(!shark);
    f.crown = im('crown', 0, -80).setScale(0.66).setVisible(champ); f.photo = im('eyes', 0, 0).setScale(0.82).setVisible(false); f.ice = im('ice', 0, 0).setScale(0.9).setVisible(false); f.bubble = im('shield', 0, 0).setScale(0.84);
    f.body = this.add.container(0, 0, [f.footL, f.footR, f.ball, f.eyes, f.photo, f.buckler, f.weapon, f.crown, f.ice, f.bubble]);
    f.plate = this.add.graphics(); f.name = this.add.text(0, 91, Conf.team(id).name.toUpperCase(), { ...HEAD, fontSize: 28 }).setOrigin(0.5); f.num = this.add.text(0, 124, '', { ...HEAD, fontSize: 34, stroke: Art.INK, strokeThickness: 7 }).setOrigin(0.5);
    f.captain = captain; f.cap = this.add.text(0, 168, '', { ...HEAD, fontSize: 32, color: '#ffe14d', stroke: Art.INK, strokeThickness: 9 }).setOrigin(0.5); 
    f.sign = this.add.container(0, -152, champ ? [this.add.graphics().fillStyle(0x17324d).fillRoundedRect(-84, -30, 168, 60, 18).fillStyle(0xe8324f).fillRoundedRect(-78, -24, 156, 48, 13), this.add.text(0, 0, label, { ...HEAD, fontSize: 36, color: '#ffe14d' }).setOrigin(0.5)] : []);
    f.box = this.add.container(f.x, f.y, [f.shadow, f.body, f.plate, f.name, f.num, f.cap, f.sign]).setScale(0.2);
    this.tweens.add({ targets: f.box, scale: 1, duration: 320, ease: 'Back.out' });
    if (!champ) { f.kx = (CX - f.x) * 1.5; f.ky = (CY - f.y) * 1.5; }
    this.ballLayer.add(f.box); this.fighters.set(id, f);
    if (shark) this.shout('Hai in der Arena!');
  }
  winLabel(n) { return n === 1 ? '1 SIEG' : `${fmt(n)} SIEGE`; }
  drop(f) { this.tweens.killTweensOf([f, f.box]); f.box.destroy(true); }
  onState({ fighters }) {
    this.ranks = fighters.filter(f => f.id !== Conf.SHARK.id);
    this.leader = fighters[0] && fighters[0].id !== Conf.SHARK.id ? fighters[0].id : null;
    for (const { id, hp, max } of fighters) {
      const f = this.fighters.get(id); if (!f || (f.hp === hp && f.max === max)) continue;
      f.hp = hp; f.max = max; f.size = 1 + Math.min(0.4, Math.log10(Math.max(1, hp)) * 0.13);
      const w = Math.max(132, f.name.width + 28), p = hp / max; f.num.setText(fmt(hp));
      f.plate.clear().fillStyle(0x17324d).fillRoundedRect(-w / 2, 72, w, 74, 14).fillStyle(0x3b5876).fillRoundedRect(-w / 2 + 7, 107, w - 14, 32, 9);
      if (p * (w - 14) > 10) f.plate.fillStyle(p > 0.5 ? 0x3fc45a : p > 0.25 ? 0xffa928 : 0xf0433f).fillRoundedRect(-w / 2 + 7, 107, (w - 14) * p, 32, Math.min(9, p * (w - 14) / 2));
    }
  }
  onOut({ team, by }) {
    const f = this.fighters.get(team); if (!f) return; this.fighters.delete(team);
    if (document.hidden) return this.drop(f);
    if (by) this.shout(`${Conf.team(team).name} scheidet aus!`);
    f.photo.setVisible(false); f.eyes.setVisible(!f.shark).setTexture('eyesHurt'); [f.plate, f.name, f.num, f.cap, f.sign, f.shadow, f.bubble, f.ice].forEach(o => o.setVisible(false));
    this.fx.star.explode(10, f.x, f.y); const dir = f.x < CX ? -1 : 1;
    this.tweens.add({ targets: f.box, x: f.x + dir * 420, angle: dir * 640, scale: 0.4, duration: 800, onComplete: () => this.drop(f) });
    this.tweens.add({ targets: f.box, y: f.y - 260, duration: 400, yoyo: true, ease: 'Quad.out' });
  }
  onBlow({ a, b, hits, shot }) {
    if (document.hidden) return; const A = this.fighters.get(a), B = this.fighters.get(b); if (!A || !B) return;
    if (shot) { this.fx.dot.explode(4, B.x, B.y); this.knock(A, B, 110); hits.forEach(h => this.showHit(h)); return; }
    this.fx.dot.explode(7, (A.x + B.x) / 2, (A.y + B.y) / 2);
    for (const h of hits) { const from = this.fighters.get(h.from); from.swing = 1; this.showHit(h); }
    this.knock(A, B, 330); this.knock(B, A, 330);
  }
  // Blasenschuss: fliegt zum Gegner, der Treffer wird erst bei Ankunft gemeldet
  shoot(f, foe) {
    const s = this.take(this.shots); if (!s) return;
    const x = f.x + f.face * 70 * f.size, y = f.y + 14, q = { t: 0 }; f.recoil = 1;
    s.setPosition(x, y).setScale(0.75 + (f.size - 1) * 1.4).setTint(0xb8f4ff).setVisible(true);
    this.tweens.add({ targets: q, t: 1, duration: Math.max(140, Math.hypot(foe.x - x, foe.y - y) * 0.9), onUpdate: () => s.setPosition(x + (foe.x - x) * q.t, y + (foe.y - y) * q.t), onComplete: () => { s.setVisible(false); if (this.running && !this.halted && this.fighters.get(f.id) === f && this.fighters.get(foe.id) === foe) this.bus.emit('fight', { a: f.id, b: foe.id, shot: true }); } });
  }
  showHit(h) {
    const f = this.fighters.get(h.team); if (!f) return;
    if (h.blocked) return this.float(f.x, f.y - 95, 'Block!', '#b9f3ff', 0.75);
    if (h.loss) { f.hurt = this.time.now + 500; this.float(f.x, f.y - 95, '-' + fmt(h.loss), '#ff8a8a', 0.95); }
  }

  // ---------- Geschenke ----------
  onAction(a) {
    const who = this.nick(a.user), key = this.giftKey(a); this.setGuest(a.team, a.user, a.pic); this.say(a.user, '', { key, n: a.count });
    this.live(`${Conf.team(a.team).name} +${fmt(a.points)}  •  ${who}: ${fmt(a.count)}× ${a.gift}`);
    if (document.hidden) return; // im Hintergrund zählt nur der Spielstand
    this.thank(`Danke, ${who}!`, key, 0.8); this.mascot.react({ klein: 1, mittel: 2, gross: 3 }[a.tier]);
    const f = this.fighters.get(a.team), power = Math.min(3, 1 + Math.log10(a.count)), g = this.take(this.flyers), cell = this.cells.get(a.team + Conf.T.indexOf(a.tier));
    // Getroffene sofort zeigen, denn sie können durch die Aktion schon ausscheiden
    a.hits.forEach(h => { this.showHit(h); const t = this.fighters.get(h.team); if (!t) return; if (a.action === 'eis') t.frozen = this.time.now + a.ms; else if (!h.blocked) this.knock(f, t, a.action === 'welle' ? 1200 : 600); });
    if (cell) this.pulse(cell, 0.72);
    const run = () => { if (this.fighters.get(a.team) === f && this.running) this.play(a, f, power); };
    if (!g) return run();
    const sx = cell?.x ?? CX, sy = cell?.y ?? 600, size = { klein: 0.9, mittel: 1.3, gross: 1.9 }[a.tier] * (0.8 + power * 0.2), q = { t: 0 };
    g.setTexture(this.giftKey(a)).setPosition(sx, sy).setScale(0.7).setAngle(0).setVisible(true);
    this.tweens.add({ targets: q, t: 1, duration: 420, ease: 'Sine.in', onUpdate: () => g.setPosition(sx + (f.x - sx) * q.t, sy + (f.y - sy) * q.t - Math.sin(q.t * Math.PI) * 70).setScale(0.7 + (size - 0.7) * Math.min(1, q.t * 2)).setAngle(q.t * 360), onComplete: () => { g.setVisible(false); run(); } });
  }
  float(x, y, text, color, size = 1) {
    const t = this.take(this.floats); if (!t) return;
    t.setText(text).setColor(color).setPosition(x, y).setScale(0.4 * size).setAlpha(1).setVisible(true);
    this.tweens.add({ targets: t, scale: size, duration: 160, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 100, alpha: 0, delay: 350, duration: 600, onComplete: () => t.setVisible(false) });
  }
  grow(f, to, hold) { this.tweens.killTweensOf(f); f.boost = 1; this.tweens.add({ targets: f, boost: to, duration: 200, yoyo: true, hold, ease: 'Back.out' }); }
  wave(x, y, to, ms) { this.tweens.killTweensOf(this.ring); this.ring.setPosition(x, y).setScale(0.2).setAlpha(1).setVisible(true); this.tweens.add({ targets: this.ring, scale: to, alpha: 0, duration: ms, ease: 'Quad.out', onComplete: () => this.ring.setVisible(false) }); }
  knock(from, t, force) { const d = Math.hypot(t.x - from.x, t.y - from.y) || 1; t.kx += (t.x - from.x) / d * force; t.ky += (t.y - from.y) / d * force; }

  // Eine Grafik je Aktion aus Conf.ACTIONS
  play(a, f, power) {
    const now = this.time.now; f.safe = Math.max(f.safe, now + 1100);
    this.float(f.x, f.y - 120, '+' + fmt(a.points), '#7dff8f', 0.9 + power * 0.2);
    ({
      push: () => { this.grow(f, 1.15 + power * 0.1, 140); this.fx.heart.explode(4 * power, f.x, f.y - 40); },
      wurf: () => {
        this.grow(f, 1.3, 250); f.swing = 1; this.fx.star.explode(10, f.x, f.y); const t = this.fighters.get(a.hits[0]?.team), b = t && this.take(this.flyers); if (!b) return;
        const x = f.x, y = f.y, q = { t: 0 }; b.setTexture(this.giftKey(a)).setPosition(x, y).setScale(0.8).setVisible(true);
        this.tweens.add({ targets: q, t: 1, duration: 280, onUpdate: () => b.setPosition(x + (t.x - x) * q.t, y + (t.y - y) * q.t).setAngle(q.t * 540), onComplete: () => { b.setVisible(false); this.fx.dot.explode(12, t.x, t.y); } });
      },
      schild: () => { f.safe = now + a.ms; this.grow(f, 1.2, 200); this.wave(f.x, f.y, 0.9, 500); },
      eis: () => { this.wave(f.x, f.y, 4, 800); this.fx.flake.explode(30, f.x, f.y); this.grow(f, 1.3, 400); },
      welle: () => { this.grow(f, 1.75 + power * 0.1, 1800); this.wave(f.x, f.y, 4.4, 900); this.fx.star.explode(45, f.x, f.y); this.cameras.main.shake(280, 0.008); },
    })[a.action]();
  }

  // ---------- Siegerehrung ----------
  makeWinner() {
    const T = (y, size, o) => this.add.text(0, y, '', { ...HEAD, fontSize: size, align: 'center', ...o }).setOrigin(0.5);
    this.winRays = this.add.image(0, -90, 'rays').setScale(0.7); this.winBall = this.add.image(0, -96, 'ball-DE').setScale(1.45);
    this.winEyes = this.add.image(0, -108, 'eyes').setScale(1.5); this.winPhoto = this.add.image(0, -96, 'eyes').setScale(1.45).setVisible(false); this.winCrown = this.add.image(0, -232, 'crown').setScale(1.2);
    this.winSign = T(-318, 50, { color: '#ffe14d' }); this.winName = T(76, 84, { color: '#ffe14d' }); this.winInfo = T(152, 48); this.winFan = T(208, 36, TEXT); this.nextText = T(275, 36, TEXT);
    const disc = this.add.graphics().fillStyle(0x16365f, 0.95).fillCircle(0, 0, 379); this.winParts = [this.winRays, this.winBall, this.winEyes, this.winCrown];
    this.winner = this.add.container(CX, CY, [disc, this.winRays, this.winBall, this.winEyes, this.winPhoto, this.winCrown, this.winSign, this.winName, this.winInfo, this.winFan, this.nextText]).setDepth(10).setVisible(false);
  }
  onEnd({ round, winner, points, wins, fan, top = [] }) {
    if (this.finale) { this.finale = null; this.drawTable(); this.roundText.setScale(1).setColor('#ffffff').setText(`Runde ${round}`); }
    this.running = false; this.banners = []; this.ribbon.setVisible(false); this.tweens.killTweensOf(this.ribbon); this.timeText.setColor('#ffffff'); this.leader = null;
    this.winFanUser = winner && fan && this.cfg().photo.on ? fan.user : null; this.winAt = this.time.now; this.winPhoto.setVisible(false); if (this.winFanUser) this.winPhoto.setTexture(this.faceKey(fan.user));
    this.winParts.forEach(o => o.setVisible(!!winner)); this.mascot.setMood('ruhig');
    if (winner) {
      const d = Conf.team(winner); this.winBall.setTexture('ball-' + winner); this.winSign.setText(this.winLabel(wins));
      this.fit(this.winName.setText(`${d.name} gewinnt!`), 640); this.winInfo.setText(`${fmt(points)} Leben übrig`);
      this.fit(this.winFan.setText(top.length ? `Danke an ${top.map(t => this.nick(t.user).slice(0, 14)).join(', ')}!` : ''), 600);
      this.live(`${d.name} gewinnt!`); this.side('Sieger', winner); this.mascot.react(4); if (!document.hidden) this.fx.confetti.explode(110, CX, 1130);
    } else { this.winSign.setText(''); this.winName.setText('Kein Sieger'); this.winInfo.setText('Niemand blieb übrig'); this.winFan.setText(''); this.side('Kein Sieger', null); }
    this.winner.setVisible(true).setScale(0.2); this.tweens.add({ targets: this.winner, scale: 1, duration: 420, ease: 'Back.out' });
  }

  // ---------- Bewegung: auf den nächsten Gegner zu, anstoßen, zurückprallen. Keine Physik-Engine. ----------
  update(now, delta) {
    if (this.halted) return;
    const dt = Math.min(delta, 50) / 1000, list = [...this.fighters.values()];
    this.mascot.update(now, delta); if (this.callText.visible) this.callText.setScale(1 + Math.sin(now / 260) * 0.035); this.lamps.alpha = 0.7 + Math.sin(now / 300) * 0.3; this.crowd.y = Math.abs(Math.sin(now / 260)) * -5; if (this.winner.visible) { this.winRays.rotation += dt * 0.4; if (this.winFanUser) { const p = (now - this.winAt) % 4000 > 1800; this.winPhoto.setVisible(p); this.winEyes.setVisible(!p); } }
    if (!this.running) return;
    const guns = this.cfg().fight === 'blasen';
    for (const f of list) {
      f.r = 68 * f.size * f.boost; if (f.frozen > now) continue;
      let foe = null, bd = 1e9; for (const o of list) if (o !== f) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < bd) { bd = d; foe = o; } }
      if (foe) { f.tx = foe.x; f.ty = foe.y; } else if ((f.wait -= dt) <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 20) { const a = Math.random() * 6.28, q = Math.random() * 230; f.tx = CX + Math.cos(a) * q; f.ty = CY + Math.sin(a) * q; f.wait = 2.5; }
      const d = Math.hypot(f.tx - f.x, f.ty - f.y) || 1, k = Math.min(1, dt * 4), far = guns && !f.shark && foe && !foe.shark, gap = f.r + (foe?.r ?? 68) + 150;
      // mit Blasenpistolen Abstand halten, sonst direkt drauf zu
      const v = far ? Phaser.Math.Clamp((d - gap) * 2.5, -170, 170) : foe ? 210 : 130;
      // leicht seitlich anlaufen, damit die Kämpfe durch die Arena wandern
      const turn = Math.sin(now / 1900 + f.seed), side = foe && !far ? Math.sin(now / 700 + f.seed) * 0.7 : 0, sway = far ? 95 * (turn < 0 ? -1 : 1) : 0, ux = (f.tx - f.x) / d, uy = (f.ty - f.y) / d;
      f.vx += ((ux - uy * side) * v - uy * sway - f.vx) * k; f.vy += ((uy + ux * side) * v + ux * sway - f.vy) * k;
      const slow = Math.exp(-3.2 * dt); f.kx *= slow; f.ky *= slow; f.x += (f.vx + f.kx) * dt; f.y += (f.vy + f.ky) * dt;
      if (guns && !f.shark && foe && now > f.next) { f.next = now + 850 + Math.random() * 250; f.face = foe.x < f.x ? -1 : 1; this.shoot(f, foe); }
      if (foe) f.face = foe.x < f.x ? -1 : 1; else if (Math.abs(f.vx) > 20) f.face = Math.sign(f.vx);
    }
    const blows = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy * 0.8) || 1, over = a.r + b.r + 30 - d; // senkrecht mehr Platz fürs Namensschild
      if (over < 0) continue;
      const p = over / 2 * Math.min(1, dt * 14); a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p;
      if (guns && !a.shark && !b.shark) continue;
      // Mit Pistolen beißt nur der Hai, die anderen treffen aus der Entfernung
      if (guns) { const s = a.shark ? a : b, t = a.shark ? b : a; if (now > s.next) { s.next = now + 900; s.swing = 1; blows.push({ a: s.id, b: t.id, shot: true }); } } else if (now > a.next && now > b.next) { a.next = b.next = now + 750; blows.push({ a: a.id, b: b.id }); }
    }
    for (const f of list) {
      const m = R - Math.min(f.r, 125), dx = f.x - CX, dy = f.y - CY, d = Math.hypot(dx, dy);
      if (d > m) { f.x = CX + dx / d * m; f.y = CY + dy / d * m; const dot = (f.kx * dx + f.ky * dy) / d; if (dot > 0) { f.kx -= 1.6 * dot * dx / d; f.ky -= 1.6 * dot * dy / d; } }
      const icy = f.frozen > now, step = icy ? 0 : Math.sin(now / 90 + f.seed), z = f.size * f.boost; f.swing = Math.max(0, f.swing - dt * 3.2);
      f.box.setPosition(f.x, f.y).setDepth(f.y); f.body.setScale(z * f.face, z).setY(-Math.abs(step) * 9 - (z - 1) * 62); f.body.rotation = step * 0.07 + Math.sin(f.swing * Math.PI) * 0.22 * f.face; f.shadow.setScale(z);
      f.footL.y = 62 + step * 7; f.footR.y = 62 - step * 7; f.eyes.x = 8; f.recoil = Math.max(0, (f.recoil ?? 0) - dt * 6);
      if (f.guns !== guns) { f.guns = guns; f.weapon.setTexture(guns ? 'blaster' : 'trident').setOrigin(guns ? 0.3 : 0.5, guns ? 0.6 : 0.8).setScale(guns ? 0.62 : 0.78); }
      if (guns) { f.weapon.rotation = -f.recoil * 0.35; f.weapon.x = 58 - f.recoil * 14; } else { f.weapon.rotation = 0.35 + Math.sin(f.swing * Math.PI) * 1.2; f.weapon.x = 62 + Math.sin(f.swing * Math.PI) * 26; }
      const face = !!f.guest && this.cfg().photo.on && (now - f.guestAt) % 8000 < 4500; f.photo.setVisible(face).setScale(0.82 * f.face, 0.82); f.eyes.setVisible(!f.shark && !face); this.label(f, face);
      f.ice.setVisible(icy); f.bubble.setVisible(f.safe > now); f.eyes.setTexture(f.hurt > now ? 'eyesHurt' : 'eyes'); f.sign.y = -112 - z * 40 - (z - 1) * 100;
    }
    this.ballLayer.sort('depth');
    blows.forEach(b => this.bus.emit('fight', b));
  }
};
