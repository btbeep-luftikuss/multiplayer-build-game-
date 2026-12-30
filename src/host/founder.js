// The mad scientist builder who founded Claw Inc.: the model (built of the same chunky blocks as everything else in
// the game, with a builder's hard hat, a mad scientist's hair and big rubber gloves; its parts never run into each
// other, whatever the mood: tests/boss.test.mjs), how he holds himself in each mood, and the round window in the
// corner of the picture that he pops up out of. When he's there, and what he says: cutscene.js.
import * as THREE from 'three';
import { Kit, extrude, roundedRect } from './shapes.js';
import { build, shade } from './delivery.js';
import { stripesTexture } from './textures.js';

const SKIN = '#ffc99a', COAT = '#ffffff', HAIR = '#ffffff', HAIR2 = '#cfd9ee', BLACK = '#1e1533', DARK = '#3d3a5c', YELLOW = '#ffc928', YELLOW2 = '#ffdb5c', ORANGE = '#ff9f1c', BOOT = '#b06a35', RED = '#ff4d5e';
const SHIRT = '#7a52d6', TIE = '#4be27f', GLOVE = '#ff9f1c', GLOVE2 = '#e07f0a';
const ARM = { upper: 0.25 };
const HEAD = { w: 1.16, h: 1.14, d: 0.84, y: 0.67 }; // (y: its middle, above the top of the neck's joint)
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const damp = (k, dt) => 1 - Math.exp(-dt * k);

// a block with rounded corners and edges, like the game's pieces (top: how wide it is up there, 1 = as at the bottom)
function block(w, h, d, { r = 0.1, bevel = 0.05, top = 1 } = {}) {
  return extrude(roundedRect(w, h, r).map(([x, y]) => [x * (1 + (top - 1) * (y / h + 0.5)), y]), bevel, d);
}

// a limb: round, along y from the joint at 0 downwards; [y, radius] down it, with round ends
function limb(points, sides = 16) {
  const [y0, r0] = points[0], [y1, r1] = points.at(-1), at = [], end = (y, r, a, b) => { for (let i = 0; i <= 5; i++) { const q = a + (b - a) * (i / 5); at.push(new THREE.Vector2(Math.max(0, Math.cos(q) * r), y + Math.sin(q) * r * 0.85)); } };
  end(y1, r1, -Math.PI / 2, 0);
  for (const [y, r] of points.slice(1, -1).reverse()) at.push(new THREE.Vector2(r, y));
  end(y0, r0, 0, Math.PI / 2);
  return new THREE.LatheGeometry(at, sides);
}

// a tuft of hair: fat near the root, bent through `mid`, thin at the tip
const TUFT = { rings: 9, sides: 9 };
function tuft(root, mid, tip, r) {
  const curve = new THREE.QuadraticBezierCurve3(...[root, mid, tip].map((q) => new THREE.Vector3(...q))), { rings, sides } = TUFT, at = [], index = [], side = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < rings; i++) {
    const u = i / (rings - 1), c = curve.getPoint(u), d = curve.getTangent(u), w = Math.max(0.016, r * (1 - u) ** 0.8 * (0.8 + u));
    side.set(0, 0, 1).addScaledVector(d, -d.z).normalize(); up.crossVectors(d, side);
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; at.push(c.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * w, c.y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * w, c.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * w); }
  }
  const end = curve.getPoint(1).addScaledVector(curve.getTangent(1), 0.02), first = curve.getPoint(0), top = rings * sides;
  at.push(first.x, first.y, first.z, end.x, end.y, end.z);
  for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides;
    for (let i = 0; i < rings - 1; i++) { const a = i * sides + k, b = i * sides + l; index.push(a, b, a + sides, b, b + sides, a + sides); }
    index.push(top, l, k, top + 1, top - sides + k, top - sides + l);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
  geo.computeVertexNormals();
  geo.parameters = TUFT; // (for the test: it's in pieces between its rings)
  return geo;
}
// a mad scientist's: nothing up top (that's where the hat is), and everything else standing on end. [root, bend, tip,
// how fat, grey?], x from the side of the head outwards, y from the neck; the back ones first
const HAIR_SIDE = [
  [[-0.1, 0.5, -0.28], [0.3, 0.42, -0.32], [0.56, 0.2, -0.36], 0.19, 1], [[-0.1, 0.78, -0.3], [0.44, 0.62, -0.34], [0.78, 0.86, -0.4], 0.2, 1], [[-0.1, 1.0, -0.3], [0.46, 1.08, -0.32], [0.66, 1.46, -0.4], 0.2, 1],
  [[-0.06, 0.4, -0.06], [0.2, 0.42, -0.02], [0.32, 0.17, 0], 0.15], [[-0.08, 0.6, -0.06], [0.36, 0.66, -0.02], [0.64, 0.42, -0.03], 0.18], [[-0.08, 0.82, -0.08], [0.42, 0.7, -0.03], [0.76, 1.08, -0.06], 0.2],
  [[-0.04, 1.0, -0.1], [0.4, 1.08, -0.06], [0.48, 1.52, -0.1], 0.18], [[0.16, 1.04, -0.2], [0.3, 1.34, -0.2], [0.13, 1.7, -0.24], 0.13],
];
const HAIR_BACK = [ // (x from the middle)
  [[-0.32, 0.46, -0.36], [-0.36, 0.42, -0.64], [-0.5, 0.2, -0.74], 0.2], [[0, 0.42, -0.36], [0.02, 0.4, -0.66], [0.1, 0.16, -0.78], 0.21, 1], [[0.32, 0.46, -0.36], [0.36, 0.44, -0.64], [0.42, 0.18, -0.72], 0.2],
  [[-0.3, 0.8, -0.36], [-0.36, 0.76, -0.68], [-0.48, 0.98, -0.86], 0.21, 1], [[0.02, 0.76, -0.36], [0, 0.72, -0.72], [-0.06, 0.92, -0.92], 0.22], [[0.32, 0.8, -0.36], [0.36, 0.8, -0.7], [0.5, 1.02, -0.84], 0.21, 1],
  [[-0.2, 1.02, -0.4], [-0.22, 1.08, -0.72], [-0.3, 1.42, -0.86], 0.18], [[0.2, 1.02, -0.4], [0.2, 1.1, -0.74], [0.18, 1.46, -0.84], 0.18],
];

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

// the badge on the hat: one of the game's claws
const badgePaint = () => paint(208, 160, (g) => {
  g.lineWidth = 15; g.strokeStyle = BLACK;
  g.beginPath(); g.moveTo(104, 8); g.lineTo(104, 46); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(104 + s * 18, 60); g.quadraticCurveTo(104 + s * 74, 74, 104 + s * 52, 116); g.lineTo(104 + s * 26, 142); g.stroke(); }
  dot(g, 104, 60, 25, ORANGE, 11);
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

    // arms: a sleeve from the shoulder to the elbow, another to its turned-up cuff, and a rubber glove
    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group(), fore = new THREE.Group(), hand = new THREE.Group();
      arm.add(build(r, new Kit().add(limb([[0, 0.15], [-0.14, 0.142], [-ARM.upper, 0.122]]), COAT), { ink: 0.036 }));
      const k = new Kit().add(limb([[0, 0.122], [-0.08, 0.13], [-0.13, 0.14]]), COAT);
      k.tube(0.166, 0.172, 0.1, HAIR2, [0, -0.185, 0], { sides: 16 }); // (the cuff)
      k.tube(0.118, 0.138, 0.09, GLOVE2, [0, -0.28, 0], { sides: 16 });
      fore.add(build(r, k, { ink: 0.034 }), hand);
      fore.position.y = -ARM.upper;
      hand.position.y = -0.33;
      hand.scale.setScalar(0.94);
      // the hand, open: fingers a little apart, the thumb to the outside (which is up, with the arm held out)
      const open = new Kit().add(block(0.29, 0.22, 0.17, { r: 0.085, bevel: 0.05 }), GLOVE, [0, -0.1, 0]);
      for (const q of [-1, 0, 1]) open.add(limb([[0, 0.05], [-0.1 - (q ? 0 : 0.025), 0.05]], 10), GLOVE, [q * 0.106, -0.235, 0], { turn: [0, 0, q * 0.2] });
      open.add(limb([[0, 0.052], [-0.1, 0.05]], 10), GLOVE, [s * 0.185, -0.085, 0.01], { turn: [0, 0, s * 1.05] });
      const palm = build(r, open, { ink: 0.03 });
      hand.add(palm);
      arm.add(fore);
      arm.position.set(s * 0.6, 1.02, 0.03);
      arm.userData = { fore, hand, open: palm };
      body.add(arm);
      return arm;
    });

    // the head, on a short neck: a block too, with wild white hair on both sides, and more of it behind
    const head = this.head = new THREE.Group(), cy = HEAD.y, z = HEAD.d / 2, side = HEAD.w / 2, k = new Kit();
    head.position.set(0, 1.18, 0);
    body.add(head);
    k.tube(0.17, 0.17, 0.14, shade(SKIN, 0.86), [0, 0.05, 0], { sides: 14 });
    k.add(block(HEAD.w, HEAD.h, HEAD.d, { r: 0.2, bevel: 0.07 }), SKIN, [0, cy, 0]);
    for (const [root, mid, tip, r_, grey] of HAIR_BACK) k.add(tuft(root, mid, tip, r_), grey ? HAIR2 : HAIR);
    for (const s of [-1, 1]) HAIR_SIDE.forEach(([root, mid, tip, r_, grey], i) => {
      const off = s < 0 ? 0.05 * Math.sin(i * 2.4 + 1) : 0; // (the two sides aren't quite the same)
      k.add(tuft(...[root, mid, tip].map(([x, y, z_], n) => [s * (side + x + (n === 2 ? off * 0.8 : 0)), y + off * n, z_]), r_), grey ? HAIR2 : HAIR);
    });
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

    // the hard hat, a builder's: a round shell with three ridges from front to back, a brim with a peak, and a badge
    const hat = this.hat = new THREE.Group(), deep = 0.86;
    hat.position.set(0, cy + HEAD.h / 2 + 0.02, 0);
    const dome = [[0.6, 0], [0.59, 0.14], [0.54, 0.29], [0.43, 0.41], [0.25, 0.495], [0, 0.52]], shell = [[0, 0], ...dome].map((q) => new THREE.Vector2(...q));
    const h = new Kit().add(new THREE.LatheGeometry(shell, 30), YELLOW, [0, 0.06, 0], { scale: [1, 1, deep] });
    h.add(new THREE.CylinderGeometry(0.67, 0.69, 0.085, 30), YELLOW, [0, 0.043, 0], { scale: [1, 1, deep] });
    h.add(block(0.86, 0.46, 0.075, { r: 0.2, bevel: 0.03 }), YELLOW, [0, 0.043, 0.55], { turn: [Math.PI / 2, 0, 0] });
    for (const [x, w, out] of [[0, 0.17, 0.055], [-0.27, 0.11, 0.035], [0.27, 0.11, 0.035]]) {
      const k = Math.sqrt(1 - (x / 0.6) ** 2), arc = dome.map(([a, b]) => [(a * k + out) * deep, b * k + (b ? out : 0)]);
      h.add(extrude([...arc, ...arc.slice(0, -1).reverse().map(([a, b]) => [-a, b])], 0.02, w), YELLOW2, [x, 0.06, 0], { turn: [0, Math.PI / 2, 0], ink: false });
    }
    h.add(block(0.34, 0.27, 0.07, { r: 0.07, bevel: 0.03 }), '#ffffff', [0, 0.27, 0.535], { turn: [-0.22, 0, 0] });
    hat.add(build(r, h, { ink }));
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), once('badge', () => flat(badgePaint())));
    badge.position.set(0, 0.279, 0.576);
    badge.rotation.x = -0.22;
    hat.add(badge);
    head.add(hat);

    this.now = {};
  }

  face(name) {
    if (this.said === name) return;
    this.said = name;
    this.mouth.material = once('mouth-' + name, () => this.flat(mouthPaint(name)));
  }

  // hold themselves as the mood has it (talk: the mouth is open just now)
  pose(mood, dt, t, { look = 0, talk = false } = {}) {
    const s = damp(11, dt), n = this.now, ease = (k, v, q = s) => (n[k] = n[k] === undefined ? v : n[k] + (v - n[k]) * q);
    const wave = Math.sin(t * 9), jitter = Math.sin(t * 34);
    // each arm: [out to the side, to the front (for a raised arm: −), elbow (+ on outwards, − back in), forearm to the
    // front]. Raised hands stay in front of the hair, or they'd be lost in it.
    let L, R, brow = [0, 0], lift = 0, eye = [look * 0.05, 0.01, 1], mouth = 'grin', nod = 0, tilt = 0, turn = look * 0.5, lean = 0, thumb = [0, 0]; // (thumbs: 0 to the outside, 1 to the front, 2 to the inside)
    if (mood === 'happy') {
      L = [1.42 + 0.1 * wave, -0.8, 1.55 + 0.22 * wave, -0.25]; R = [1.42 - 0.1 * wave, -0.8, 1.55 - 0.22 * wave, -0.25];
      mouth = 'joy'; lift = 0.05; brow = [0.1, 0.1]; eye = [0, 0.02, 1.2]; nod = -0.1; tilt = 0.07 * wave; turn = 0;
    } else if (mood === 'fret') { // both hands to the head, and shaking
      L = [1.5, -0.72, 1.75 + 0.03 * jitter, -0.3]; R = [1.5, -0.72, 1.75 - 0.03 * jitter, -0.3];
      mouth = 'grit'; lift = 0.045; brow = [0.42, 0.42]; eye = [look * 0.06 + 0.006 * jitter, 0.025, 0.62]; nod = -0.08; tilt = 0.025 * jitter; lean = 0.06;
    } else if (mood === 'sad') {
      L = [0.18, 0.3, -0.12, 0]; R = [0.18, 0.3, -0.12, 0]; thumb = [0.5, 0.5];
      mouth = 'sad'; lift = -0.01; brow = [0.52, 0.52]; eye = [0, -0.03, 0.9]; nod = 0.2; turn = 0.3 * Math.sin(t * 2.6); lean = 0.12;
    } else if (mood === 'wave') { // one hand by the hip, a big wave with the other
      L = [1.4, -0.8, 1.5 + 0.3 * wave, -0.25]; R = [0.5, 0.3, -0.55, 0.1]; thumb = [0, 0.5];
      mouth = 'joy'; lift = 0.045; brow = [0.08, -0.12]; eye = [0.03 * Math.sin(t * 0.9), 0.01, 1.05]; tilt = 0.07 * Math.sin(t * 2.2); nod = -0.06;
    } else if (mood === 'pitch') { // telling it with one hand, the other by the hip
      const beat = Math.sin(t * 5.2), slow = Math.sin(t * 2.3);
      L = [1.25 + 0.12 * slow, -0.8, 1.6 + 0.24 * beat, -0.25]; R = [0.5, 0.3, -0.55, 0.1]; thumb = [0, 0.5];
      lift = 0.03 + 0.02 * beat; brow = [-0.05, 0.14]; tilt = 0.08 * slow; nod = -0.04 + 0.05 * beat; lean = 0.03;
    } else { // scheming: rubbing the hands together, up to something
      const rub = 0.14 * Math.sin(t * 10);
      L = [0.5, 1.2, -1.15 + rub, 0.3]; R = [0.5, 1.2, -1.15 - rub, 0.3]; thumb = [2, 2];
      brow = [-0.2, 0.1]; lift = 0.01; tilt = 0.09 * Math.sin(t * 1.7); lean = 0.05;
    }
    if (talk) mouth = 'talk';
    this.face(mouth);
    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1, [out, front, elbow, across] = i ? R : L, f = arm.userData.fore, q = mood === 'fret' || mood === 'sad' ? s : damp(16, dt);
      arm.rotation.set(-ease('f' + i, front, q), 0, side * ease('o' + i, out, q));
      f.rotation.set(0, side * ease('a' + i, across, q), side * ease('e' + i, elbow, q));
      arm.userData.hand.rotation.y = ease('h' + i, -side * thumb[i] * Math.PI / 2, q);
    });
    this.legs.forEach((leg, i) => {
      const side = i ? 1 : -1;
      leg.rotation.x = 0;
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
  }
}

// ---------- coming and going ----------

// The round window he comes out of, in the bottom right corner: a striped rim and something bright behind him. He pops
// up from below, and what's above the middle of it stands out over the rim. It's a little picture of its own, drawn over
// the game's (metres, from the middle of the window; the camera is `EYE` in front of it).
const RIM = 1.5, EYE = 15, BACK = 4.1;
const far = (EYE + BACK) / EYE; // (how much bigger things at the back have to be, to fit the front)
const TALL = 1.36, STAND = -2.07; // (how big he is, and where his boots are: well below the rim)
export const DEEP = { tall: TALL, at: -2.3, back: -BACK }; // (he stands between the back and the rim, at 0: tests/boss.test.mjs)
const swing = (u) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; // (0 … 1, a little too far on the way)
const part = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

const windowPaint = () => paint(512, 512, (g) => {
  g.fillStyle = '#5b35c9'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#7148e6';
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.beginPath(); g.moveTo(256, 290); g.lineTo(256 + 600 * Math.cos(a), 290 + 600 * Math.sin(a)); g.lineTo(256 + 600 * Math.cos(a + 0.224), 290 + 600 * Math.sin(a + 0.224)); g.fill(); }
  g.fillStyle = 'rgba(30, 21, 51, 0.22)';
  for (let y = 0; y < 9; y++) for (let x = 0; x < 24; x++) dot(g, x * 22 + (y % 2) * 11, 512 - y * 19, 9 - y, 'rgba(30, 21, 51, 0.22)');
});

export class Founder {
  constructor(r) {
    this.r = r;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(20, 1, 1, 40);
    this.camera.position.z = EYE;
    const sun = new THREE.DirectionalLight('#fff3df', 2.1);
    sun.position.set(-5, 8, 12);
    this.scene.add(new THREE.HemisphereLight('#f2f4ff', '#d9c2ff', 1.35), sun);
    const root = this.root = new THREE.Group(); // (all of it: it grows as the window opens)
    this.scene.add(root);
    const back = new THREE.Mesh(new THREE.CircleGeometry(RIM * far, 48), new THREE.MeshBasicMaterial({ map: windowPaint() }));
    back.position.z = -BACK;
    // what hides him below the middle, outside the window: it isn't seen, but nothing behind it is either
    const hole = new THREE.Shape([[-9, 0], [-RIM, 0], ...Array.from({ length: 31 }, (_, i) => { const a = Math.PI * (1 + (i + 1) / 32); return [RIM * Math.cos(a), RIM * Math.sin(a)]; }), [RIM, 0], [9, 0], [9, -9], [-9, -9]].map((q) => new THREE.Vector2(...q)));
    const mask = new THREE.Mesh(new THREE.ShapeGeometry(hole), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
    mask.renderOrder = -1;
    // the rim: all of it behind him, and the lower half again in front
    const tape = stripesTexture('#ffc928', BLACK, 2).clone();
    tape.repeat.set(12, 1);
    tape.needsUpdate = true;
    const ring = (arc) => {
      const g = new THREE.Group(), n = arc > 4 ? 72 : 36;
      g.add(new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.12, 12, n, arc), arc > 4 ? tapes[0] : tapes[1]), new THREE.Mesh(new THREE.TorusGeometry(RIM, 0.165, 10, n, arc), new THREE.MeshBasicMaterial({ color: BLACK, side: THREE.BackSide })));
      g.rotation.z = Math.PI;
      return g;
    };
    const half = tape.clone();
    half.repeat.set(6, 1);
    half.needsUpdate = true;
    const tapes = [tape, half].map((map) => new THREE.MeshToonMaterial({ map, gradientMap: r.ramp }));
    const behind = ring(Math.PI * 2);
    behind.position.z = 0.2 - BACK;
    behind.scale.setScalar((EYE + BACK - 0.2) / EYE);
    this.figure = new FounderFigure(r);
    this.figure.root.position.z = DEEP.at;
    this.figure.root.scale.setScalar(TALL);
    const front = ring(Math.PI); // (in front of what hides him, outline and all)
    front.position.z = 0.3;
    front.scale.setScalar((EYE - 0.3) / EYE);
    root.add(mask, back, behind, front, this.figure.root);
    this.spot = { x: 0, y: 0, r: 1 };
    this.off();
  }

  off() { Object.assign(this, { act: null, mood: 'wave', talking: false, u: 0 }); this.root.visible = false; }

  // the window opens and he pops up (late: seconds before it does)
  come(late = 0) { Object.assign(this, { act: 'in', u: -late, mood: 'wave', talking: false }); }

  // and down again
  leave() { if (this.act === 'in') { this.act = 'out'; this.u = Math.min(1, Math.max(0, this.u)); this.talking = false; this.mood = 'wave'; } }

  update(dt) {
    if (!this.act) return;
    const t = this.r.time, f = this.figure;
    this.u = this.act === 'in' ? Math.min(1, this.u + dt / 0.85) : this.u - dt / 0.6;
    if (this.act === 'out' && this.u <= 0) { this.off(); return; }
    const up = part(this.u, 0.35, 1), open = part(this.u, 0, 0.45), hop = this.mood === 'happy' && this.u === 1 ? 0.13 * Math.abs(Math.sin(t * 6.3)) : 0;
    this.root.visible = open > 0;
    this.root.scale.setScalar(Math.max(0.001, swing(open)));
    f.root.position.y = STAND - 3.9 * (1 - swing(up)) + hop;
    f.body.rotation.y = -0.16; // (towards the game, and what he says)
    f.pose(this.mood, dt, t, { talk: this.talking && Math.sin(t * 24) > -0.2, look: this.mood === 'fret' ? 0.6 * Math.sin(t * 3) : -0.15 });
  }

  // over the game's picture; W, H: the screen, and the window's middle and radius on it (`spot`), all in CSS pixels
  draw(gl, W, H) {
    if (!this.root.visible) return;
    const { x, y, r } = this.spot, c = this.camera;
    c.aspect = W / H;
    c.fov = 2 * Math.atan((H * RIM / r) / 2 / EYE) * 180 / Math.PI;
    c.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H);
    gl.autoClear = false;
    gl.clearDepth();
    gl.render(this.scene, c);
    gl.autoClear = true;
  }
}
