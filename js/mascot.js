// Lotti reagiert auf Geschenke. Ruhebewegung läuft über update(), Reaktionen über Tweens.
globalThis.Mascot = class {
  constructor(scene, x, y) {
    this.s = scene; this.x = x; this.y = y; this.level = 0; this.until = 0; this.blinkAt = 2000; this.mood = 'ruhig'; this.k = 1; this.calling = false;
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
    this.box.setPosition(this.x, this.y).setAngle(0).setScale(this.k); this.arm.l = 0.35; this.arm.r = -0.35;
    this.look('Open', this.mood === 'nervös' ? 'Worry' : 'Smile');
  }
  place(x, k) { if (this.x === x && this.k === k) return; this.x = x; this.k = k; this.rest(); }
  setMood(m) { if (this.mood !== m) { this.mood = m; if (!this.level) this.rest(); } }
  // Kleine Gesten zwischendurch, damit Lotti nie stillsteht
  gesture() {
    const t = c => this.s.tweens.add({ targets: this.arm, duration: 260, ease: 'Sine.inOut', yoyo: true, hold: 900, ...c });
    [() => t({ r: -2.6, duration: 200, hold: 60, repeat: 2 }), () => t({ l: 2.5 }), () => t({ r: -1.9 }), () => t({ l: 2.7, r: -2.7, hold: 500 })][this.calling ? 0 : Math.floor(Math.random() * 4)]();
  }
  // 1 klein: Hüpftanz mit beiden Armen, 2 mittel: Jubeldrehung, 3 groß: Sternenaugen, 4: Siegtanz
  react(level) {
    if (level < this.level) return;
    if (level === 1 && this.level === 1) { this.until = this.s.time.now + 1600; return; } // Geschenkserie: einfach weitertanzen
    this.rest(); this.level = level; const { box, arm, s } = this, t = c => s.tweens.add(c);
    this.until = s.time.now + [0, 1600, 2400, 4000, 6000][level];
    if (level === 1) {
      this.look('Happy', 'Open'); t({ targets: box, y: this.y - 42, duration: 190, yoyo: true, repeat: -1, ease: 'Quad.out' });
      t({ targets: box, angle: { from: -6, to: 6 }, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      t({ targets: arm, l: { from: 1.6, to: 2.6 }, r: { from: -2.6, to: -1.6 }, duration: 190, yoyo: true, repeat: -1 });
    } else if (level === 2) {
      this.look('Happy', 'Open'); t({ targets: box, y: this.y - 62, duration: 240, yoyo: true, repeat: -1, ease: 'Quad.out' });
      t({ targets: box, scaleX: -this.k, duration: 200, yoyo: true, repeat: 2, repeatDelay: 250 }); t({ targets: arm, l: { from: 2, to: 2.8 }, r: { from: -2.8, to: -2 }, duration: 200, yoyo: true, repeat: -1 });
    } else {
      this.look(level === 3 ? 'Star' : 'Happy', 'Open'); this.rays.setVisible(true).setAlpha(1);
      t({ targets: box, scale: this.k * 1.12, y: this.y - 26, duration: 260, ease: 'Back.out' });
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
      this.box.x = this.x + Math.sin(now / 1100) * 20; this.box.angle = Math.sin(now / 760) * 3; // wiegt sich ständig hin und her
      if (now > (this.gestureAt ??= now + 2500)) { this.gesture(); this.gestureAt = now + (this.calling ? 1600 : 1500 + Math.random() * 1500); }
      if (now > this.blinkAt + 130) { this.look('Open', this.mood === 'nervös' ? 'Worry' : 'Smile'); this.blinkAt = now + 1800 + Math.random() * 3000; }
      else if (now > this.blinkAt) this.look('Shut', this.mood === 'nervös' ? 'Worry' : 'Smile');
    }
  }
};
