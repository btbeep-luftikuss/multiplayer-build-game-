// The mad scientist builder who founded Claw Inc.: the model (built of the same chunky blocks as everything else in
// the game, with a hat like the claws' and claws for hands; its parts never
// run into each other, whatever the mood: tests/boss.test.mjs), how they hold themselves in each mood, and how they come
// and go. Pictures only, like the rest of the delivery. When they're there, and what they say: cutscene.js.
import * as THREE from 'three';
import { Kit, extrude, roundedRect } from './shapes.js';
import { build, shade } from './delivery.js';

const SKIN = '#ffc99a', COAT = '#ffffff', HAIR = '#ffffff', HAIR2 = '#dfe6f5', BLACK = '#1e1533', DARK = '#3d3a5c', YELLOW = '#ffc928', ORANGE = '#ff9f1c', STEEL = '#aab2c4', BOOT = '#b06a35', RED = '#ff4d5e';
const SHIRT = '#7a52d6', TIE = '#4be27f';
const HEAD = { w: 1.16, h: 1.14, d: 0.84, y: 0.67 }; // (y: its middle, above the top of the neck's joint)
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const damp = (k, dt) => 1 - Math.exp(-dt * k);

// a block with rounded corners and edges, like the game's pieces (top: how wide it is up there, 1 = as at the bottom)
function block(w, h, d, { r = 0.1, bevel = 0.05, top = 1 } = {}) {
  return extrude(roundedRect(w, h, r).map(([x, y]) => [x * (1 + (top - 1) * (y / h + 0.5)), y]), bevel, d);
}

// ---------- painted parts ----------

function paint(w, h, draw) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = w; c.height = h;
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = BLACK;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const poly = (g, pts, fill, line = 10) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.stroke(); } };
const dot = (g, x, y, r, fill, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.stroke(); } };

// the front of the lab coat: shirt and tie, big lapels, the way it buttons up, a pocket with a pen
const coatPaint = () => paint(512, 448, (g) => {
  poly(g, [[136, -20], [376, -20], [256, 226]], SHIRT);
  poly(g, [[222, -20], [290, -20], [306, 104], [256, 178], [206, 104]], TIE);
  for (const s of [-1, 1]) { const X = (x) => 256 + s * x; poly(g, [[X(96), -20], [X(186), -20], [X(172), 78], [X(4), 236]], '#dfe6f5'); }
  g.lineWidth = 10; g.beginPath(); g.moveTo(256, 236); g.lineTo(256, 470); g.stroke();
  for (const y of [292, 372]) dot(g, 292, y, 17, YELLOW, 8);
  g.lineWidth = 9; g.fillStyle = RED; g.beginPath(); g.roundRect(386, 236, 26, 60, 9); g.fill(); g.stroke();
  poly(g, [[350, 278], [456, 278], [450, 372], [404, 388], [358, 372]], '#f1f4fc');
});

// the mouths (on a clear patch on the front of the face)
const MOUTHS = {
  grin(g) { // a wide, scheming grin, up on one side
    const p = new Path2D('M66 58 Q160 104 262 34 Q250 142 160 146 Q84 142 66 58 Z');
    g.fillStyle = '#ffffff'; g.fill(p); g.save(); g.clip(p); g.lineWidth = 5; g.globalAlpha = 0.55;
    for (const x of [104, 138, 172, 206, 238]) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x + (x - 160) * 0.06, 150); g.stroke(); }
    g.globalAlpha = 1; g.restore(); g.lineWidth = 11; g.stroke(p);
    g.lineWidth = 9; g.beginPath(); g.moveTo(52, 62); g.quadraticCurveTo(62, 58, 72, 48); g.moveTo(252, 24); g.quadraticCurveTo(264, 32, 278, 34); g.stroke();
  },
  joy(g) {
    const p = new Path2D('M62 36 Q160 62 258 36 Q262 170 160 172 Q58 170 62 36 Z');
    g.fillStyle = '#7a1f3a'; g.fill(p); g.save(); g.clip(p);
    dot(g, 160, 176, 58, '#ff7f8f'); g.fillStyle = '#ffffff'; g.fillRect(40, 20, 240, 52);
    g.fillStyle = '#7a1f3a'; g.fillRect(166, 46, 12, 28); g.restore(); g.lineWidth = 11; g.stroke(p);
  },
  grit(g) { // teeth chattering
    const p = new Path2D('M70 64 Q92 40 118 54 Q160 38 204 54 Q232 40 250 64 Q262 108 238 126 Q204 112 160 126 Q116 112 84 126 Q58 106 70 64 Z');
    g.fillStyle = '#ffffff'; g.fill(p); g.save(); g.clip(p); g.lineWidth = 6;
    g.beginPath(); g.moveTo(50, 92); for (let x = 50, i = 0; x <= 270; x += 17, i++) g.lineTo(x, i % 2 ? 84 : 98); g.stroke();
    for (const x of [100, 130, 160, 190, 220]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x, 130); g.stroke(); }
    g.restore(); g.lineWidth = 11; g.stroke(p);
  },
  sad(g) {
    g.lineWidth = 13; g.beginPath(); g.moveTo(88, 150); g.quadraticCurveTo(110, 92, 160, 94); g.quadraticCurveTo(212, 92, 234, 150); g.stroke();
  },
  talk(g) {
    const p = new Path2D('M104 44 Q160 14 216 44 Q240 160 160 170 Q80 160 104 44 Z');
    g.fillStyle = '#7a1f3a'; g.fill(p); g.save(); g.clip(p); dot(g, 160, 182, 46, '#ff7f8f'); g.fillStyle = '#ffffff'; g.fillRect(90, 10, 140, 42); g.restore(); g.lineWidth = 11; g.stroke(p);
  },
};
const mouthPaint = (name) => paint(320, 192, MOUTHS[name]);

const made = {}; // materials, shared by every one of them
const once = (k, f) => (made[k] ||= f());

// ---------- the model ----------

export class FounderFigure {
  constructor(r) {
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group();
    root.add(body);
    const ink = 0.042;

    // legs, from the hips: short, in big boots
    this.legs = [-1, 1].map((s) => {
      const k = new Kit().add(block(0.24, 0.3, 0.26, { r: 0.06 }), DARK, [0, -0.1, 0]).add(block(0.36, 0.24, 0.5, { r: 0.09 }), BOOT, [0, -0.28, 0.07]);
      const g = build(r, k, { ink });
      g.position.set(s * 0.23, 0.4, 0);
      body.add(g);
      return g;
    });

    // the coat: one white block, a bit wider at the hem, with its front painted on
    const torso = this.torso = new THREE.Group(), front = 0.31;
    const flat = (map) => new THREE.MeshToonMaterial({ map, gradientMap: r.ramp, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    torso.add(build(r, new Kit().add(block(1.0, 0.84, front * 2, { r: 0.13, bevel: 0.06, top: 0.84 }), COAT, [0, 0.76, 0]), { ink }));
    const coat = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), once('coat', () => flat(coatPaint())));
    coat.position.set(0, 0.775, front + 0.004);
    torso.add(coat);
    body.add(torso);

    // arms: a sleeve to the elbow, then the cuff and a claw (its fingers can turn, to close round something)
    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group(), fore = new THREE.Group();
      arm.add(build(r, new Kit().add(block(0.25, 0.3, 0.26, { r: 0.1 }), COAT, [0, -0.09, 0]), { ink }));
      const k = new Kit().add(block(0.25, 0.24, 0.26, { r: 0.08 }), COAT, [0, -0.16, 0]);
      k.tube(0.12, 0.18, 0.15, ORANGE, [0, -0.36, 0], { sides: 14 });
      const fingers = new Kit();
      for (const q of [-1, 1]) {
        fingers.add(new THREE.TorusGeometry(0.15, 0.046, 7, 10, Math.PI * 0.86), STEEL, [q * 0.02, -0.12, 0], { turn: [0, 0, q > 0 ? -Math.PI * 0.42 : Math.PI * 0.56] });
        fingers.add(ball(0.06, 10, 8), ORANGE, [q * 0.085, -0.27, 0]);
      }
      const hand = build(r, fingers, { ink: 0.034 });
      hand.position.y = -0.44;
      fore.add(build(r, k, { ink: 0.034 }), hand);
      fore.position.y = -0.25;
      arm.add(fore);
      arm.position.set(s * 0.64, 1.03, 0.04);
      arm.userData = { fore, hand };
      body.add(arm);
      return arm;
    });
    // the big spanner, for the moments that call for one
    const wrench = new Kit().add(block(0.13, 0.62, 0.11, { r: 0.05, bevel: 0.03 }), STEEL, [0, 0, 0]);
    for (const e of [-1, 1]) wrench.add(new THREE.TorusGeometry(0.14, 0.065, 6, 12, Math.PI * 1.5), STEEL, [0, e * 0.42, 0], { turn: [0, 0, e > 0 ? Math.PI * 0.75 : -Math.PI * 0.25] });
    this.wrench = build(r, wrench, { ink: 0.034 });
    this.wrench.position.set(0, -0.57, 0);
    this.wrench.rotation.z = Math.PI / 2;
    this.arms[1].userData.fore.add(this.wrench);

    // the head, on a short neck: a block too, with hair stacked up beside it like more of them
    const head = this.head = new THREE.Group(), cy = HEAD.y, z = HEAD.d / 2, side = HEAD.w / 2, k = new Kit();
    head.position.set(0, 1.18, 0);
    body.add(head);
    k.tube(0.17, 0.17, 0.14, shade(SKIN, 0.86), [0, 0.05, 0], { sides: 14 });
    k.add(block(HEAD.w, HEAD.h, HEAD.d, { r: 0.2, bevel: 0.07 }), SKIN, [0, cy, 0]);
    k.add(block(0.92, 0.86, 0.22, { r: 0.18 }), HAIR2, [0, cy + 0.06, -z - 0.17]);
    for (const s of [-1, 1]) {
      // [from the head's side, bottom, size, colour, how crooked]
      for (const [x, y, w, c, a] of [[0.06, 0.16, 0.36, HAIR, 0.03], [0.06, 0.58, 0.46, HAIR, -0.03], [0.12, 1.1, 0.36, HAIR, 0.04], [0.58, 0.7, 0.3, HAIR2, 0.05]]) {
        k.add(block(w, w, 0.38, { r: 0.1, bevel: 0.06 }), c, [s * (side + x + w / 2), y + w / 2, -0.21], { turn: [0, 0, s * a] });
      }
    }
    // the goggles, on a strap
    const ey = cy + 0.01, ex = 0.25;
    k.add(block(HEAD.w + 0.05, 0.15, HEAD.d + 0.05, { r: 0.05, bevel: 0.03 }), DARK, [0, ey, 0], { ink: false });
    for (const s of [-1, 1]) {
      k.add(new THREE.CylinderGeometry(0.215, 0.228, 0.17, 22), ORANGE, [s * ex, ey, z + 0.05], { turn: [Math.PI / 2, 0, 0] });
      k.add(new THREE.CylinderGeometry(0.168, 0.168, 0.02, 22), '#ffffff', [s * ex, ey, z + 0.135], { turn: [Math.PI / 2, 0, 0], ink: false });
    }
    head.add(build(r, k, { ink }));
    // eyes that look about (one always a bit wilder than the other), each with a glint
    const black = once('black', () => new THREE.MeshBasicMaterial({ color: BLACK })), white = once('white', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    this.eyes = [-1, 1].map((s) => {
      const g = new THREE.Group(), size = s < 0 ? 0.09 : 0.072;
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(size, 22), black), glint = new THREE.Mesh(new THREE.CircleGeometry(size * 0.36, 12), white);
      glint.position.set(size * 0.35, size * 0.38, 0.004);
      g.add(pupil, glint);
      g.position.set(s * ex, ey, z + 0.152);
      g.userData = { x: s * ex, y: ey };
      head.add(g);
      return g;
    });
    // the eyebrows have the forehead to themselves: between the goggles and the hat, however they move
    this.brows = [-1, 1].map((s) => {
      const g = build(r, new Kit().add(block(0.33, 0.1, 0.12, { r: 0.045, bevel: 0.03 }), HAIR, [0, 0, 0]), { ink: 0.028 });
      g.userData = { x: s * 0.26, y: cy + 0.4 };
      g.position.set(s * 0.26, cy + 0.4, z + 0.06);
      head.add(g);
      return g;
    });
    // the mouth: a patch on the front of the face, with a picture for each mood
    this.mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.348), black);
    this.mouth.position.set(0, cy - 0.385, z + 0.004);
    head.add(this.mouth);
    this.flat = flat;
    this.face('grin');

    // the hard hat: the shape of the game's claws, stripe, lamp and all, with a propeller on top
    const hat = this.hat = new THREE.Group();
    hat.position.set(0, cy + HEAD.h / 2 + 0.02, 0);
    const dome = [[0, 0], [0.49, 0], [0.45, 0.2], [0.36, 0.35], [0.2, 0.44], [0, 0.46]].map((p) => new THREE.Vector2(...p));
    const h = new Kit().add(new THREE.LatheGeometry(dome, 26), YELLOW, [0, 0.05, 0]).add(new THREE.CylinderGeometry(0.58, 0.6, 0.09, 26), YELLOW, [0, 0.045, 0]);
    h.add(new THREE.CylinderGeometry(0.462, 0.488, 0.085, 26, 1, true), '#ffffff', [0, 0.18, 0], { ink: false });
    h.add(ball(0.075, 12, 8), '#4be27f', [0, 0.32, 0.36], { scale: [1, 1, 0.7] });
    h.tube(0.05, 0.06, 0.16, DARK, [0, 0.56, 0], { sides: 10 });
    hat.add(build(r, h, { ink }));
    const blades = new Kit().add(ball(0.09), ORANGE, [0, 0.01, 0]);
    for (const s of [-1, 1]) blades.add(block(0.5, 0.2, 0.06, { r: 0.09, bevel: 0.02 }), RED, [s * 0.32, 0, 0], { turn: [Math.PI / 2 + s * 0.35, 0, 0] });
    this.propeller = build(r, blades, { ink: 0.034 });
    this.propeller.position.y = 0.66;
    hat.add(this.propeller);
    head.add(hat);

    this.now = {};
    this.held = 0;
    this.spin = 0;
  }

  face(name) {
    if (this.said === name) return;
    this.said = name;
    this.mouth.material = once('mouth-' + name, () => this.flat(mouthPaint(name)));
  }

  // hold themselves as the mood has it (talk: the mouth is open just now)
  pose(mood, dt, t, { flying = false, look = 0, talk = false } = {}) {
    const s = damp(11, dt), n = this.now, ease = (k, v, q = s) => (n[k] = n[k] === undefined ? v : n[k] + (v - n[k]) * q);
    const wave = Math.sin(t * 9), jitter = Math.sin(t * 34);
    // each arm: [out to the side, to the front (for a raised arm: −), elbow (+ on outwards, − back in), forearm to the
    // front]. Raised hands stay in front of the hair, or they'd be lost in it.
    let L, R, brow = [0, 0], lift = 0, eye = [look * 0.05, 0.01, 1], mouth = 'grin', nod = 0, tilt = 0, turn = look * 0.5, lean = 0, tool = 0;
    if (mood === 'happy') {
      L = [2.3 + 0.2 * wave, -0.62, 0.3 - 0.3 * wave, 0]; R = [2.0 - 0.2 * wave, -0.5, -0.1 + 0.3 * wave, 0];
      mouth = 'joy'; lift = 0.05; brow = [0.1, 0.1]; eye = [0, 0.02, 1.2]; nod = -0.2; tool = 1; tilt = 0.12 * wave; turn = 0;
    } else if (mood === 'fret') { // both hands to the head, and shaking
      L = [1.45, -0.7, 1.95 + 0.03 * jitter, -0.35]; R = [1.45, -0.7, 1.95 - 0.03 * jitter, -0.35];
      mouth = 'grit'; lift = 0.045; brow = [0.42, 0.42]; eye = [look * 0.06 + 0.006 * jitter, 0.025, 0.62]; nod = -0.08; tilt = 0.025 * jitter; lean = 0.06;
    } else if (mood === 'sad') {
      L = [0.16, 0.3, -0.12, 0]; R = [0.16, 0.3, -0.12, 0];
      mouth = 'sad'; lift = -0.01; brow = [0.52, 0.52]; eye = [0, -0.03, 0.9]; nod = 0.2; turn = 0.3 * Math.sin(t * 2.6); lean = 0.12;
    } else if (mood === 'ride') { // one hand by the hip, a big wave with the other
      L = [2.0, -0.6, 0.55 + 0.45 * wave, 0]; R = [0.95, 0.05, -1.05, 0.1];
      mouth = 'joy'; lift = 0.045; brow = [0.08, -0.12]; eye = [0.03 * Math.sin(t * 0.9), 0.01, 1.05]; tilt = 0.07 * Math.sin(t * 2.2); nod = -0.06;
    } else if (mood === 'pitch') { // telling it with one hand, the spanner in the other
      const beat = Math.sin(t * 5.2), slow = Math.sin(t * 2.3);
      L = [1.3 + 0.28 * slow, -0.6, 0.95 + 0.4 * beat, -0.2]; R = [0.75 + 0.1 * slow, -0.3, 0.75 + 0.12 * beat, 0];
      lift = 0.03 + 0.02 * beat; brow = [-0.05, 0.14]; tilt = 0.08 * slow; nod = -0.04 + 0.05 * beat; tool = 1; lean = 0.03;
    } else { // scheming: rubbing the hands together, up to something
      const rub = 0.14 * Math.sin(t * 10);
      L = [0.34, 1.15, -1.12 + rub, 0.1]; R = [0.34, 1.15, -1.12 - rub, 0.1];
      brow = [-0.2, 0.1]; lift = 0.01; tilt = 0.09 * Math.sin(t * 1.7); lean = 0.05;
    }
    if (flying && (mood === 'ride' || mood === 'pitch')) { L = [1.25 + 0.12 * wave, 0, 0.35, 0]; R = [1.25 - 0.12 * wave, 0, 0.35, 0]; mouth = 'joy'; }
    if (talk) mouth = 'talk';
    this.face(mouth);
    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1, [out, front, elbow, across] = i ? R : L, f = arm.userData.fore, q = mood === 'fret' || mood === 'sad' ? s : damp(16, dt);
      arm.rotation.set(-ease('f' + i, front, q), 0, side * ease('o' + i, out, q));
      f.rotation.set(0, side * ease('a' + i, across, q), side * ease('e' + i, elbow, q));
    });
    this.legs.forEach((leg, i) => {
      const side = i ? 1 : -1;
      leg.rotation.x = ease('l' + i, flying ? 0.25 + 0.3 * Math.sin(t * 4 + i * 2.4) : 0, damp(20, dt));
      leg.rotation.z = side * ease('w' + i, mood === 'happy' ? 0.28 : 0.05);
    });
    this.torso.scale.y = 1 + 0.012 * Math.sin(t * 2.4);
    this.head.rotation.set(ease('nod', nod), ease('turn', turn), ease('tilt', tilt));
    this.head.position.y = 1.18 + 0.012 * Math.sin(t * 2.4);
    this.body.rotation.x = ease('lean', lean);
    // blinking, now and then (and the two eyes not quite together)
    const size = ease('size', eye[2]), x = ease('ex', eye[0]), y = ease('ey', eye[1]);
    this.eyes.forEach((e, i) => {
      const b = (t + i * 0.04) % 3.7, shut = b < 0.13 ? 0.1 : 1;
      e.position.x = e.userData.x + x;
      e.position.y = e.userData.y + y;
      e.scale.set(size, size * shut, 1);
    });
    const up = clamp(ease('lift', lift) * 0.5, -0.015, 0.02);
    this.brows.forEach((b, i) => { const side = i ? 1 : -1, a = clamp(ease('b' + i, brow[i]) * 0.5, -0.24, 0.24); b.rotation.z = -side * a; b.position.y = b.userData.y + up; });
    this.held += (tool - this.held) * s;
    this.wrench.visible = this.held > 0.03;
    this.wrench.scale.setScalar(Math.max(0.01, this.held));
    this.arms[1].userData.hand.rotation.y = this.held * Math.PI / 2; // (its fingers go round it, front and back)
    this.spin += dt * (flying || mood === 'happy' ? 27 : mood === 'fret' ? 13 : 3.5);
    this.propeller.rotation.y = this.spin;
  }
}

// ---------- coming and going ----------

// how far from the middle of a helicopter (its nose to the right) they stand on the bar, to its left: clear of its tail
export const BESIDE = 6.1;

export class Founder {
  constructor(r) {
    this.r = r;
    this.figure = new FounderFigure(r);
    this.root = this.figure.root;
    this.p = { x: 0, y: 0, z: 0 };
    this.mood = 'ride';
    this.talking = false;
    this.off();
  }

  off() { this.act = null; this.root.visible = false; }

  // on the helicopters' bar, x along it from the middle
  ride(x) { this.act = 'ride'; this.x = x; this.mood = 'ride'; }

  // flying in to a place, with the propeller hat (hover: and staying in the air there)
  visit(goal, hover) {
    Object.assign(this, { act: 'visit', goal, hover, from: { x: goal.x + 6, y: goal.y + 9, z: goal.z }, u: 0 });
  }

  // and away
  leave() { if (this.act) { this.drift = this.act === 'ride' ? -0.12 : 0.4; this.act = 'leave'; this.v = 0; this.talking = false; this.mood = 'ride'; } }

  update(dt, air) {
    if (!this.act) return;
    const { p, root } = this, t = this.r.time;
    let flying = false, up = 0;
    if (this.act === 'ride') Object.assign(p, { x: this.x + air.x, y: air.top + 0.36 + air.y, z: 0 });
    else if (this.act === 'visit') {
      this.u = Math.min(1, this.u + dt / 0.95);
      const k = 1 - (1 - this.u) ** 3;
      for (const a of ['x', 'y', 'z']) p[a] = this.from[a] + (this.goal[a] - this.from[a]) * k;
      flying = this.hover || this.u < 0.9;
      if (this.hover) up = 0.16 * Math.sin(t * 2.1);
      else if (this.mood === 'happy' && this.u === 1) up = Math.abs(Math.sin(t * 6.3)) * 0.5;
    } else {
      this.v += dt * 22;
      p.y += this.v * dt;
      p.x += this.v * this.drift * dt; // (clear of the helicopters)
      flying = true;
      if (this.v > 34) { this.off(); return; }
    }
    root.visible = true;
    root.position.set(p.x, p.y + up, p.z);
    root.scale.setScalar(1.12);
    this.figure.body.rotation.y = this.act === 'leave' && this.drift > 0 ? 0.5 : -0.12; // (towards what's on their left: the tower, and what they say)
    this.figure.pose(this.mood, dt, t, { flying, talk: this.talking && Math.sin(t * 24) > -0.2, look: this.mood === 'fret' ? 0.6 * Math.sin(t * 3) : -0.15 });
  }
}
