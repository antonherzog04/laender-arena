// Lotti reagiert auf Geschenke. Ruhebewegung läuft über update(), Reaktionen über Tweens.
globalThis.Mascot = class {
  constructor(scene, x, y) {
    this.s = scene; this.x = x; this.y = y; this.level = 0; this.until = 0; this.blinkAt = 2000; this.mood = 'ruhig';
    const im = (k, px, py, ox = 0.5, oy = 0.5) => scene.add.image(px, py, k).setOrigin(ox, oy);
    this.rays = im('rays', 0, -40).setVisible(false);
    this.tail = im('tail', 60, 230, 0.1, 0.85);
    this.gillL = im('gill', -170, -20, 0.9, 0.5); this.gillR = im('gill', 170, -20, 0.1, 0.5).setFlipX(true);
    this.body = im('body', 0, 190); this.armL = im('arm', -92, 140, 0.5, 0.1); this.armR = im('arm', 92, 140, 0.5, 0.1);
    this.head = im('head', 0, 0); this.eyeL = im('eyeOpen', -122, 6); this.eyeR = im('eyeOpen', 122, 6); this.mouth = im('mouthSmile', 0, 74);
    this.face = scene.add.container(0, 0, [this.gillL, this.gillR, this.head, this.eyeL, this.eyeR, this.mouth]);
    this.box = scene.add.container(x, y, [this.rays, this.tail, this.body, this.armL, this.armR, this.face]);
    this.arm = { l: 0.35, r: -0.35 };
  }
  look(eye, mouth) { this.eyeL.setTexture('eye' + eye); this.eyeR.setTexture('eye' + eye); this.mouth.setTexture('mouth' + mouth); }
  rest() {
    this.level = 0; this.rays.setVisible(false); this.s.tweens.killTweensOf([this.box, this.arm]);
    this.box.setPosition(this.x, this.y).setAngle(0).setScale(1); this.arm.l = 0.35; this.arm.r = -0.35;
    this.look('Open', this.mood === 'nervös' ? 'Worry' : 'Smile');
  }
  setMood(m) { if (this.mood !== m) { this.mood = m; if (!this.level) this.rest(); } }
  // Kleine Gesten zwischendurch, damit Lotti nie stillsteht
  gesture() {
    const t = c => this.s.tweens.add({ targets: this.arm, duration: 260, ease: 'Sine.inOut', yoyo: true, hold: 900, ...c });
    [() => t({ r: -2.6, duration: 200, hold: 60, repeat: 2 }), () => t({ l: 2.5 }), () => t({ r: -1.9 }), () => t({ l: 2.7, r: -2.7, hold: 500 })][Math.floor(Math.random() * 4)]();
  }
  // 1 klein: Wink und Hüpfer, 2 mittel: Jubeldrehung, 3 groß: Sternenaugen, 4: Siegtanz
  react(level) {
    if (level < this.level) return;
    this.rest(); this.level = level; const { box, arm, s } = this, t = c => s.tweens.add(c);
    this.until = s.time.now + [0, 750, 1300, 3000, 6000][level];
    if (level === 1) {
      this.look('Happy', 'Smile'); t({ targets: box, y: this.y - 36, duration: 170, yoyo: true, ease: 'Quad.out' });
      t({ targets: arm, r: -2.5, duration: 160, yoyo: true, hold: 320 });
    } else if (level === 2) {
      this.look('Happy', 'Open'); t({ targets: box, y: this.y - 62, duration: 240, yoyo: true, repeat: 1, ease: 'Quad.out' });
      t({ targets: box, scaleX: -1, duration: 200, yoyo: true, repeat: 1 }); t({ targets: arm, l: 2.6, r: -2.6, duration: 180, yoyo: true, hold: 700 });
    } else {
      this.look(level === 3 ? 'Star' : 'Happy', 'Open'); this.rays.setVisible(true).setAlpha(1);
      t({ targets: box, scale: 1.12, y: this.y - 26, duration: 260, ease: 'Back.out' });
      t({ targets: box, angle: { from: -7, to: 7 }, duration: 210, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      t({ targets: arm, l: { from: 2.2, to: 2.9 }, r: { from: -2.9, to: -2.2 }, duration: 210, yoyo: true, repeat: -1 });
    }
  }
  update(now, dt) {
    if (this.level && now > this.until) this.rest();
    const w = Math.sin(now / 520), quick = this.mood === 'nervös' ? 90 : 420;
    this.body.scaleY = 1 + w * 0.02; this.face.y = w * 6; this.face.angle = Math.sin(now / 900) * 2;
    this.gillL.rotation = Math.sin(now / quick) * 0.09; this.gillR.rotation = -this.gillL.rotation; this.tail.rotation = Math.sin(now / 380) * 0.14;
    this.armL.rotation = this.arm.l + w * 0.04; this.armR.rotation = this.arm.r - w * 0.04;
    if (this.rays.visible) this.rays.rotation += dt * 0.0007;
    if (!this.level) {
      if (now > (this.gestureAt ??= now + 2500)) { this.gesture(); this.gestureAt = now + 3200 + Math.random() * 2500; }
      if (now > this.blinkAt + 130) { this.look('Open', this.mood === 'nervös' ? 'Worry' : 'Smile'); this.blinkAt = now + 1800 + Math.random() * 3000; }
      else if (now > this.blinkAt) this.look('Shut', this.mood === 'nervös' ? 'Worry' : 'Smile');
    }
  }
};
