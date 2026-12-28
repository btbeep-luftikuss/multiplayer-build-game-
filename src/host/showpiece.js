// The scene behind the title screen: a finished tower on the pad (settled with the game's own physics, then
// written down here), three claws at work round it, and the pieces dropping in one by one when it opens.
import * as THREE from 'three';
import * as TX from './textures.js';
import { groundSlab, tufts } from './backdrop.js';
import { Airlift, easeOut, founderFigure, makeTruck } from './delivery.js';

const PAD = 0.3, TOP = 12.6; // the pad's height and the top bar's
// [piece, x, y above the pad, angle], bottom to top
const TOWER = [
  ['stone-slab', 0, 0.41, 0], ['crate', -0.78, 1.53, 0], ['crate', 0.78, 1.53, 0], ['metal-girder', 0, 2.44, 0], ['rubber-ball', 0, 3.03, 0], ['clay-arch', 0, 3.31, 0],
  ['wood-beam', 0, 4.22, 0], ['candy-cube', -1.25, 4.99, 0], ['glass-cube', 0, 4.99, 0], ['foam-cube', 1.25, 4.99, 0], ['foam-plank', 0, 5.65, 0],
  ['wood-cube', -0.86, 6.32, 0], ['rubber-cube', 0.86, 6.31, 0], ['stone-brick', -0.87, 7.08, 0], ['candy-beam', 0.66, 7.08, 0], ['gold-spire', 0.62, 7.88, 0],
];
const LOOSE = [['stone-pyramid', 3.4, 0.31, 0]]; // lying about on the pad
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, t) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const bounce = (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };

export class Showpiece {
  constructor(r) {
    this.r = r;
    this.t = 0;        // seconds since it opened
    this.out = 0;      // 0: on show … 1: gone
    this.on = false;
    const g = this.stage = new THREE.Group();
    const mat = (c, o) => r.toon(c, o);
    g.add(groundSlab(mat, -70, 70), tufts(r.ramp, -40, 40));
    const stripes = mat('#ffffff', { map: TX.stripesTexture() }), side = mat('#bdb6aa');
    const pad = new THREE.Mesh(new THREE.BoxGeometry(24, PAD, 2.2), [stripes, stripes, mat('#ffffff', { map: TX.concreteTexture() }), side, mat('#ffffff', { map: TX.signTexture('BUILD HERE       ·       BUILD HERE       ·       BUILD HERE', '#ffc21a', '#2a2a2a', 2048, 26) }), side]);
    pad.position.y = PAD / 2;
    pad.castShadow = pad.receiveShadow = true;
    // the delivery: two helicopters with the bar, a truck with more pieces, and the founder, very pleased
    this.airlift = new Airlift(r, { half: 11.5, top: TOP, at: [-4.6, 6.6] });
    const truck = this.truck = makeTruck(r, { x0: -4.9, side: -1, w: 3.4, top: 1, color: '#ff4d5e', text: 'CLAW INC.' });
    [['crate', -5.7, 0.62], ['stone-cube', -6.9, 0.5], ['wood-cube', -7.75, 0.5], ['rubber-ball', -6.95, 1.45]].forEach(([type, x, y]) => { const c = r.pieceGroup(type).group; c.position.set(x, 1 + y, 0); truck.group.add(c); });
    this.founder = founderFigure(r);
    this.founder.root.scale.setScalar(1.25);
    g.add(pad, this.airlift.group, truck.group, this.founder.root);
    r.scene.add(g);

    this.pieces = [...TOWER, ...LOOSE].map(([type, x, y, a], i) => {
      const group = r.pieceGroup(type).group;
      group.position.set(x, PAD + y, 0);
      group.rotation.z = a;
      r.scene.add(group);
      const loose = i >= TOWER.length;
      return { group, x, y: PAD + y, at: loose ? 0.1 + (i - TOWER.length) * 0.12 : 0.35 + i * 0.1, landed: false };
    });
    // three claws: one picks a crate up and puts it down again, one carries a star about, one waits
    this.claws = [
      { x: -4, y: 5, color: '#ff4d5e', carry: 'crate', size: 1.4, move: (t, c) => { const k = t % 11, up = smooth(3, 5.2, k) - smooth(8.4, 10.4, k); c.tx = -3.9 - 0.8 * (smooth(4.6, 6, k) - smooth(7, 8.4, k)); c.y = PAD + 1.4 + 0.3 + 4.7 * up; c.sway = 0.05 * Math.sin(t * 1.7) * up; } },
      { x: 4.4, y: 7.6, color: '#3d8bff', carry: 'foam-star', size: 1.3, move: (t, c) => { c.tx = 4.3 + 0.8 * Math.sin(t * 0.5); c.y = 7.4 + 0.8 * Math.sin(t * 0.37 + 1); c.sway = 0.09 * Math.sin(t * 1.5); } },
      { x: 7.6, y: 9.6, color: '#ffc928', carry: null, size: 0, move: (t, c) => { c.tx = 7.7 + 0.9 * Math.sin(t * 0.42 + 2); c.y = 9.4 + 0.5 * Math.sin(t * 0.6); c.sway = 0.12 * Math.sin(t * 1.3 + 1); c.grip = Math.sin(t * 0.9) > 0.55 ? 0.2 : 1; } },
    ].map((c, i) => {
      const v = r.makeClawView(i, c.color);
      v.aim.visible = v.ring.visible = false;
      let held = null;
      if (c.carry) { held = r.pieceGroup(c.carry).group; r.scene.add(held); }
      return { ...c, v, held, tx: c.x, sway: 0, grip: c.carry ? 0.35 : 1 };
    });
    this.show(false, true);
  }

  // nothing: true to leave no trace at once (no farewell)
  show(on, nothing = false) {
    if (on && !this.on) { this.t = 0; this.out = 0; for (const p of this.pieces) p.landed = false; }
    if (!on && nothing) this.out = 1;
    this.on = on;
    this.place();
  }

  get visible() { return this.on || this.out < 1; }

  update(dt) {
    if (!this.visible) return;
    this.t += dt;
    if (!this.on) {
      if (this.out === 0) for (const p of this.pieces) this.r.puff(p.x, p.y, { n: 3, color: '#fff6e0', size: 0.2, speed: 2.4, life: 0.5 });
      this.out = Math.min(1, this.out + dt * 3.2);
    }
    this.airlift.update(dt, this.r.time);
    this.place();
  }

  place() {
    const seen = this.visible, k = 1 - this.out;
    this.stage.visible = this.on;
    // everyone arrives: the bar with its claws, and the truck
    const air = this.airlift;
    if (this.on) {
      air.place(this.t / 2.2);
      const drive = -15 * (1 - easeOut(this.t / 2.4));
      this.truck.group.position.set(drive, 0, -2.75);
      this.truck.roll(drive);
      // the founder rides in on the bar, and stays up there: waving, and now and then a jump for joy
      const { root, body, arms, propeller } = this.founder, t = this.t;
      root.position.set(0.9 + air.x, TOP + 0.36 + air.y + (Math.sin(t * 0.7) > 0.3 ? Math.abs(Math.sin(t * 5)) * 0.35 : 0), 0);
      propeller.rotation.y = t * 12;
      body.rotation.y = -0.25 + 0.2 * Math.sin(t * 0.9);
      arms[0].rotation.z = -2.5 + 0.3 * Math.sin(t * 9);
      arms[1].rotation.z = 0.7 + 0.12 * Math.sin(t * 2);
    }
    for (const p of this.pieces) {
      const t = (this.t - p.at) / 0.75, drop = this.on ? 1 - bounce(clamp01(t)) : 0;
      p.group.visible = seen && (!this.on || t > 0);
      p.group.position.y = p.y + drop * 9;
      const squash = this.on && t > 0.36 && t < 1 ? 0.12 * Math.sin(((t - 0.36) / 0.64) * Math.PI * 3) * (1 - t) : 0;
      p.group.scale.set(k * (1 + squash), k * (1 - squash), k);
      if (this.on && !p.landed && t > 0.36) { p.landed = true; this.r.puff(p.x, p.y - 0.4, { n: 4, color: '#efe6d6', size: 0.16, speed: 1.4, life: 0.5 }); }
    }
    for (const c of this.claws) {
      c.move(this.t, c);
      // (they come in on the bar, and leave up their ropes)
      const top = TOP + (this.on ? air.y : 0), tx = c.tx + (this.on ? air.x : 0);
      const L = Math.max(0.6, TOP - c.y - (this.on ? 0 : smooth(0, 1, this.out) * 9)), hx = tx + L * Math.sin(c.sway), hy = top - L * Math.cos(c.sway);
      const { v } = c;
      v.trolley.visible = v.head.visible = seen;
      v.trolley.position.set(tx, top - 0.05, 0);
      v.head.position.set(hx, hy, 0);
      v.head.rotation.z = c.sway;
      v.open += (c.grip - v.open) * 0.15;
      const o = v.open, H = 0.35, swing = o >= H ? 0.06 + (o - H) / (1 - H) * 0.3 : 0.06 - (H - o) / H * 0.7;
      for (const s of v.prongs) s.rotation.z = swing;
      v.lampMat.color.set(c.held ? '#3dff7a' : '#ffffff');
      if (c.held) {
        const d = 0.24 + c.size / 2;
        c.held.visible = seen;
        c.held.position.set(hx + d * Math.sin(c.sway), hy - d * Math.cos(c.sway), 0);
        c.held.rotation.z = c.sway;
      }
      c.rope = [tx, top - 0.28, hx, hy + 0.22];
    }
  }
}
