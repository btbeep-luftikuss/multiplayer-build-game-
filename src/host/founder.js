// The mad scientist builder who founded Claw Inc.: the model (with a face that changes and arms that bend), how
// they hold themselves in each mood, and how they come and go. Pictures only, like the rest of the delivery. When
// they're there, and what they say: cutscene.js.
import * as THREE from 'three';
import { Kit } from './shapes.js';
import { build, shade } from './delivery.js';

const SKIN = '#ffd3ae', COAT = '#ffffff', HAIR = '#ffffff', HAIR2 = '#dfe6f5', BLACK = '#1e1533', YELLOW = '#ffc928', ORANGE = '#ff8a2b', BRASS = '#e0a030', GLOVE = '#ff8a2b', BOOT = '#b06a35', RED = '#ff4d5e';
const SHIRT = '#7a52d6', TIE = '#b6f03c';
const HEAD = 0.47;                 // the head's radius
const flat = { ink: false };
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const damp = (k, dt) => 1 - Math.exp(-dt * k);

// a lock of hair (or an eyebrow): a tapered tube along a curve from a, out by way of b, to its tip at c
function lock(a, b, c, r) {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c));
  const N = 6, S = 7, geo = new THREE.TubeGeometry(curve, N, 1, S, false), p = geo.attributes.position, mid = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N, w = r * (u < 0.3 ? 0.78 + 0.22 * Math.sin((u / 0.3) * Math.PI / 2) : Math.cos(((u - 0.3) / 0.7) * Math.PI / 2) ** 0.85) + 0.004;
    curve.getPointAt(u, mid);
    for (let j = 0; j <= S; j++) { const k = i * (S + 1) + j; q.fromBufferAttribute(p, k).sub(mid).multiplyScalar(w).add(mid); p.setXYZ(k, q.x, q.y, q.z); }
  }
  geo.computeVertexNormals();
  return geo;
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
const poly = (g, pts, fill, line = 7) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.stroke(); } };
const dot = (g, x, y, r, fill, line = 0) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.stroke(); } };

// the lab coat, all the way round (its front in the middle): shirt and tie, lapels, buttons, full pockets, and
// what's left of a few experiments
const coatPaint = () => paint(1024, 512, (g) => {
  g.fillStyle = COAT; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#e9eef9'; // (soft folds towards the hem)
  for (const [x, w] of [[90, 46], [270, 38], [392, 26], [640, 30], [770, 40], [940, 48]]) poly(g, [[x, 250], [x + w, 512], [x - w, 512]], '#e9eef9', 0);
  poly(g, [[330, 0], [694, 0], [592, 112], [512, 300], [432, 112]], SHIRT);
  poly(g, [[470, 0], [554, 0], [540, 44], [484, 44]], shade(TIE, 0.86), 6);
  poly(g, [[488, 46], [536, 46], [556, 190], [512, 262], [468, 190]], TIE, 6);
  g.save(); g.clip(); g.strokeStyle = '#5fae1e'; g.lineWidth = 13;
  for (let y = 70; y < 270; y += 42) { g.beginPath(); g.moveTo(450, y + 34); g.lineTo(574, y - 14); g.stroke(); }
  g.restore();
  for (const s of [-1, 1]) {
    const X = (x) => 512 + s * x;
    poly(g, [[X(186), 0], [X(82), 112], [X(4), 304], [X(74), 226], [X(150), 176], [X(118), 140], [X(206), 118], [X(262), 0]], '#dbe3f3');
    // the big pockets, with a flap
    poly(g, [[X(120), 372], [X(236), 366], [X(240), 470], [X(118), 474]], '#f4f7fd', 6);
    poly(g, [[X(114), 366], [X(242), 360], [X(240), 394], [X(116), 400]], '#dbe3f3', 6);
  }
  g.lineWidth = 7; g.beginPath(); g.moveTo(512, 304); g.lineTo(512, 512); g.stroke();
  for (const y of [340, 402, 464]) dot(g, 532, y, 11, YELLOW, 5);
  // pens in the breast pocket, and the company badge
  for (const [x, c, y] of [[650, RED, 160], [672, '#3d8bff', 148], [694, '#2fd27a', 166]]) { g.fillStyle = c; g.lineWidth = 5; g.beginPath(); g.roundRect(x - 8, y, 16, 70, 5); g.fill(); g.stroke(); }
  poly(g, [[632, 206], [716, 202], [716, 276], [674, 292], [634, 278]], '#f4f7fd', 6);
  g.save(); g.translate(352, 236); g.rotate(-0.06);
  g.fillStyle = YELLOW; g.lineWidth = 6; g.beginPath(); g.roundRect(-46, -30, 92, 60, 9); g.fill(); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -8); g.moveTo(-18, 16); g.quadraticCurveTo(-28, -8, 0, -8); g.quadraticCurveTo(28, -8, 18, 16); g.stroke();
  g.restore();
  // a green splash, a scorch mark, and a patch sewn on
  g.fillStyle = '#9be33a'; for (const [x, y, r] of [[806, 318, 20], [832, 300, 10], [786, 344, 9], [822, 346, 12], [842, 326, 6]]) dot(g, x, y, r, '#9be33a');
  g.fillStyle = '#c9b8a6'; for (const [x, y, r] of [[196, 440, 24], [222, 456, 13], [172, 460, 12]]) dot(g, x, y, r, '#cbbba9');
  poly(g, [[866, 400], [940, 392], [946, 462], [872, 468]], ORANGE, 5);
  // the back: a half belt with two buttons
  for (const x of [0, 1024]) { g.fillStyle = '#dbe3f3'; g.lineWidth = 6; g.beginPath(); g.rect(x - 130, 226, 260, 40); g.fill(); g.stroke(); }
  for (const x of [96, 928]) dot(g, x, 246, 10, YELLOW, 5);
});

// the mouths (on a transparent patch that lies on the face), with rosy cheeks either side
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
    g.lineWidth = 13; g.beginPath(); g.moveTo(88, 128); g.quadraticCurveTo(110, 62, 160, 66); g.quadraticCurveTo(212, 62, 234, 128); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(134, 108); g.quadraticCurveTo(160, 96, 186, 108); g.stroke();
  },
  talk(g) {
    const p = new Path2D('M104 44 Q160 14 216 44 Q240 160 160 170 Q80 160 104 44 Z');
    g.fillStyle = '#7a1f3a'; g.fill(p); g.save(); g.clip(p); dot(g, 160, 182, 46, '#ff7f8f'); g.fillStyle = '#ffffff'; g.fillRect(90, 10, 140, 42); g.restore(); g.lineWidth = 11; g.stroke(p);
  },
};
const mouthPaint = (name) => paint(320, 192, (g) => {
  for (const x of [26, 294]) { const c = g.createRadialGradient(x, 34, 4, x, 34, 34); c.addColorStop(0, 'rgba(255,110,100,0.55)'); c.addColorStop(1, 'rgba(255,110,100,0)'); g.fillStyle = c; g.fillRect(x - 40, 0, 80, 76); }
  MOUTHS[name](g);
});

const made = {}; // materials, shared by the title's founder and the round's
const once = (k, f) => (made[k] ||= f());

// ---------- the model ----------

export class FounderFigure {
  constructor(r) {
    const root = this.root = new THREE.Group(), body = this.body = new THREE.Group();
    root.add(body);

    // legs, from the hips
    this.legs = [-1, 1].map((s) => {
      const k = new Kit().tube(0.115, 0.13, 0.36, '#3d3a5c', [0, -0.16, 0], { sides: 12 });
      k.add(ball(0.16), BOOT, [0, -0.4, 0.05], { scale: [0.95, 0.72, 1.45] }).tube(0.15, 0.15, 0.13, BOOT, [0, -0.29, 0], { sides: 12 }).box(0.29, 0.05, 0.46, BLACK, [0, -0.49, 0.05], flat);
      const g = build(r, k, { ink: 0.032 });
      g.position.set(s * 0.19, 0.51, 0);
      body.add(g);
      return g;
    });

    // the coat: one turned shape, flared at the hem, with everything on it painted
    const profile = new THREE.SplineCurve([[0.53, 0.36], [0.47, 0.52], [0.39, 0.74], [0.355, 0.92], [0.37, 1.08], [0.33, 1.22], [0.2, 1.33], [0.13, 1.4]].map((p) => new THREE.Vector2(...p)));
    const coat = new THREE.LatheGeometry(profile.getPoints(12), 26, -Math.PI, Math.PI * 2);
    { // (v by height, so what's painted keeps its proportions)
      const { position: p, uv } = coat.attributes;
      for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - 0.36) / 1.04);
    }
    const torso = this.torso = new THREE.Group();
    const mesh = new THREE.Mesh(coat, once('coat', () => new THREE.MeshToonMaterial({ map: coatPaint(), gradientMap: r.ramp })));
    mesh.castShadow = true;
    // (the kit under it gives the coat its outline, the collar and the lining seen under the hem)
    const under = new Kit().add(coat.clone(), COAT, [0, 0, 0], { scale: [0.985, 0.995, 0.985] }).tube(0.5, 0.5, 0.02, '#8b93b5', [0, 0.38, 0], { sides: 20, ink: false });
    under.add(new THREE.TorusGeometry(0.16, 0.055, 6, 16), '#dbe3f3', [0, 1.36, 0.01], { turn: [Math.PI / 2 - 0.12, 0, 0] });
    // a flask on the hip, of something that glows
    under.tube(0.035, 0.035, 0.13, '#dff6ff', [0.27, 0.86, 0.34], { sides: 10 }).add(new THREE.ConeGeometry(0.11, 0.18, 14), '#7dff4a', [0.27, 0.75, 0.35]).tube(0.048, 0.048, 0.035, '#a0612e', [0.27, 0.935, 0.34], { sides: 10 });
    torso.add(mesh, build(r, under, { ink: 0.034 }));
    body.add(torso);

    // arms: a sleeve to the elbow, then the cuff and a big rubber glove
    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group(), fore = new THREE.Group();
      arm.add(build(r, new Kit().add(new THREE.CapsuleGeometry(0.105, 0.24, 3, 12), COAT, [0, -0.14, 0]), { ink: 0.03 }));
      const k = new Kit().tube(0.1, 0.14, 0.27, COAT, [0, -0.13, 0], { sides: 12 }).tube(0.15, 0.15, 0.05, '#dbe3f3', [0, -0.26, 0], { sides: 12 });
      k.tube(0.09, 0.125, 0.09, GLOVE, [0, -0.31, 0], { sides: 12 }).add(ball(0.13), GLOVE, [0, -0.42, 0], { scale: [1, 1, 0.82] });
      for (const [x, y, a] of [[-0.075, -0.54, -0.25], [0, -0.565, 0], [0.075, -0.54, 0.25]]) k.add(new THREE.CapsuleGeometry(0.044, 0.08, 2, 7), GLOVE, [x, y, 0.01], { turn: [0, 0, a] });
      k.add(new THREE.CapsuleGeometry(0.044, 0.07, 2, 7), GLOVE, [-s * 0.14, -0.42, 0.04], { turn: [0, 0, -s * 0.8] });
      fore.add(build(r, k, { ink: 0.028 }));
      fore.position.y = -0.31;
      arm.add(fore);
      arm.position.set(s * 0.32, 1.22, 0);
      arm.userData.fore = fore;
      body.add(arm);
      return arm;
    });
    // the big spanner, for the moments that call for one
    const wrench = new Kit().box(0.1, 0.72, 0.07, '#a9b4c8', [0, 0, 0]);
    for (const e of [-1, 1]) wrench.add(new THREE.TorusGeometry(0.12, 0.05, 6, 12, Math.PI * 1.5), '#a9b4c8', [0, e * 0.44, 0], { turn: [0, 0, e > 0 ? Math.PI * 0.75 : -Math.PI * 0.25] });
    this.wrench = build(r, wrench, { ink: 0.026 });
    this.wrench.position.set(0, -0.47, 0.1);
    this.wrench.rotation.z = Math.PI / 2;
    this.arms[1].userData.fore.add(this.wrench);

    // the head, on its neck
    const head = this.head = new THREE.Group();
    head.position.set(0, 1.37, 0);
    body.add(head);
    const cy = 0.47, k = new Kit();
    k.tube(0.12, 0.13, 0.16, shade(SKIN, 0.9), [0, 0.0, 0], { sides: 12 });
    k.add(ball(HEAD, 24, 16), SKIN, [0, cy, 0], { scale: [1, 1.04, 0.95] });
    for (const s of [-1, 1]) k.add(ball(0.11), SKIN, [s * 0.47, cy - 0.04, 0.02], { scale: [0.6, 1, 0.8] });
    k.add(ball(0.12), '#ff9d86', [0, cy - 0.06, 0.48], { scale: [1.05, 0.95, 0.9] });
    // the hair: a cap round the back, and thick locks swept out and up on both sides
    k.add(ball(0.485, 18, 12), HAIR2, [0, cy + 0.06, -0.08], { scale: [1, 1, 0.94] });
    for (const s of [-1, 1]) {
      const L = [
        [[0.34, 0.62, 0.02], [0.66, 0.74, 0.04], [0.8, 1.16, -0.02], 0.17, HAIR],
        [[0.38, 0.5, 0.0], [0.82, 0.52, 0.04], [1.06, 0.86, 0.0], 0.185, HAIR],
        [[0.38, 0.38, -0.04], [0.8, 0.3, 0.0], [1.08, 0.46, 0.0], 0.165, HAIR],
        [[0.36, 0.28, -0.08], [0.66, 0.1, -0.04], [0.9, 0.12, -0.02], 0.13, HAIR],
        [[0.26, 0.64, -0.26], [0.56, 0.9, -0.3], [0.58, 1.24, -0.3], 0.17, HAIR2],
        [[0.3, 0.42, -0.3], [0.7, 0.5, -0.4], [0.88, 0.72, -0.42], 0.18, HAIR2],
        [[0.22, 0.26, -0.32], [0.46, 0.12, -0.5], [0.64, 0.1, -0.56], 0.15, HAIR2],
      ];
      for (const [a, b, c, w, col] of L) k.add(lock([s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], [s * c[0], c[1], c[2]], w), col);
    }
    k.add(lock([0, 0.5, -0.4], [0, 0.4, -0.7], [0.05, 0.62, -0.84], 0.18), HAIR).add(lock([0, 0.26, -0.36], [0, 0.1, -0.6], [-0.06, 0.12, -0.74], 0.15), HAIR2);
    // the goggles: a strap, brass rims, and big pale lenses
    const ey = cy + 0.11, ex = 0.2, ez = 0.37;
    k.add(new THREE.TorusGeometry(HEAD + 0.005, 0.045, 5, 24), '#4a3a4c', [0, ey, 0], { turn: [Math.PI / 2, 0, 0], scale: [1, 0.97, 1.5], ink: false });
    k.box(0.12, 0.07, 0.08, BRASS, [0, ey + 0.01, ez + 0.1]);
    for (const s of [-1, 1]) {
      const tilt = [0, s * 0.16, 0];
      k.add(new THREE.CylinderGeometry(0.185, 0.2, 0.13, 18), '#4a3a4c', [s * ex, ey, ez + 0.02], { turn: [Math.PI / 2, 0, s * -0.16] });
      k.add(new THREE.TorusGeometry(0.178, 0.04, 6, 20), BRASS, [s * ex, ey, ez + 0.09], { turn: tilt });
      k.add(ball(0.17), '#e9fff6', [s * ex, ey, ez + 0.06], { scale: [1, 1, 0.42], ink: false });
      for (const a of [0.8, 2.35, 3.95, 5.5]) k.add(ball(0.022, 5, 4), '#8a5a10', [s * ex + Math.cos(a) * 0.178, ey + Math.sin(a) * 0.178, ez + 0.125], flat);
    }
    head.add(build(r, k, { ink: 0.032 }));
    // eyes that look about (one always a bit wilder than the other), each with a glint
    const black = once('black', () => new THREE.MeshBasicMaterial({ color: BLACK })), white = once('white', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    this.eyes = [-1, 1].map((s) => {
      const g = new THREE.Group(), size = s < 0 ? 0.074 : 0.06;
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(size, 20), black), glint = new THREE.Mesh(new THREE.CircleGeometry(size * 0.36, 12), white);
      glint.position.set(size * 0.35, size * 0.38, 0.004);
      g.add(pupil, glint);
      g.position.set(s * ex, ey, ez + 0.137);
      g.rotation.y = s * 0.1;
      g.userData = { x: s * ex, y: ey };
      head.add(g);
      return g;
    });
    this.brows = [-1, 1].map((s) => {
      const g = build(r, new Kit().add(lock([-s * 0.13, 0, 0], [s * 0.04, 0.05, 0.04], [s * 0.24, 0.02, -0.03], 0.062), HAIR), { ink: 0.026 });
      g.userData = { x: s * 0.2, y: ey + 0.235 };
      g.position.set(s * 0.2, ey + 0.235, 0.44);
      head.add(g);
      return g;
    });
    // the mouth: a patch of the head's own surface, with a picture for each mood
    const patch = new THREE.SphereGeometry(HEAD * 1.012, 20, 12, Math.PI / 2 - 0.72, 1.44, 1.66, 0.86);
    this.mouth = new THREE.Mesh(patch, black);
    this.mouth.scale.set(1, 1.04, 0.95);
    this.mouth.position.y = cy;
    head.add(this.mouth);
    this.ramp = r.ramp;
    this.face('grin');

    // a hard hat, at an angle, with a propeller
    const hat = this.hat = new THREE.Group();
    hat.position.set(-0.02, cy + 0.34, -0.03);
    hat.rotation.set(-0.16, 0, 0.13);
    const h = new Kit().add(new THREE.SphereGeometry(0.42, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), YELLOW, [0, 0.02, 0], { scale: [1, 0.86, 1.04] });
    h.add(new THREE.CylinderGeometry(0.475, 0.485, 0.055, 22), YELLOW, [0, 0.02, 0.02], { scale: [1, 1, 1.06] }).add(ball(0.3, 16, 6), YELLOW, [0, 0.02, 0.34], { scale: [1.05, 0.13, 0.85] });
    for (const x of [-0.13, 0, 0.13]) h.add(new THREE.TorusGeometry(0.425, 0.03, 5, 14, Math.PI), ORANGE, [x, 0.02, 0], { turn: [0, Math.PI / 2, 0], scale: [Math.sqrt(1 - (x / 0.42) ** 2) * 1.04, Math.sqrt(1 - (x / 0.42) ** 2) * 0.87, 1], ink: false });
    h.tube(0.03, 0.045, 0.2, '#5b5470', [0, 0.46, 0], { sides: 10 });
    hat.add(build(r, h, { ink: 0.032 }));
    const blades = new Kit().add(ball(0.065), YELLOW, [0, 0.01, 0]);
    for (const s of [-1, 1]) blades.add(ball(0.3, 12, 6), RED, [s * 0.31, 0, 0], { scale: [1, 0.09, 0.36], turn: [s * 0.3, 0, 0] });
    this.propeller = build(r, blades, { ink: 0.026 });
    this.propeller.position.y = 0.57;
    hat.add(this.propeller);
    head.add(hat);

    this.now = {};
    this.held = 0;
    this.spin = 0;
  }

  face(name) {
    if (this.said === name) return;
    this.said = name;
    this.mouth.material = once('mouth-' + name, () => new THREE.MeshToonMaterial({ map: mouthPaint(name), gradientMap: this.ramp, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  }

  // hold themselves as the mood has it (talk: the mouth is open just now)
  pose(mood, dt, t, { flying = false, look = 0, talk = false } = {}) {
    const s = damp(11, dt), n = this.now, ease = (k, v, q = s) => (n[k] = n[k] === undefined ? v : n[k] + (v - n[k]) * q);
    const wave = Math.sin(t * 9), jitter = Math.sin(t * 34);
    // each arm: [out to the side, to the front (for a raised arm: −), elbow (+ on outwards, − back in), forearm to the
    // front]. Raised hands stay in front of the hair, or they'd be lost in it.
    let L, R, brow = [0, 0], lift = 0, eye = [look * 0.05, 0.01, 1], mouth = 'grin', nod = 0, tilt = 0, turn = look * 0.5, lean = 0, tool = 0;
    if (mood === 'happy') {
      L = [2.3 + 0.2 * wave, -0.62, 0.3 - 0.3 * wave, 0]; R = [2.3 - 0.2 * wave, -0.62, 0.25 + 0.3 * wave, 0];
      mouth = 'joy'; lift = 0.05; brow = [0.1, 0.1]; eye = [0, 0.02, 1.2]; nod = -0.2; tool = 1; tilt = 0.12 * wave; turn = 0;
    } else if (mood === 'fret') { // both hands to the head, and shaking
      L = [1.45, -0.7, 1.95 + 0.03 * jitter, -0.35]; R = [1.45, -0.7, 1.95 - 0.03 * jitter, -0.35];
      mouth = 'grit'; lift = 0.045; brow = [0.42, 0.42]; eye = [look * 0.06 + 0.006 * jitter, 0.025, 0.62]; nod = -0.08; tilt = 0.025 * jitter; lean = 0.06;
    } else if (mood === 'sad') {
      L = [0.16, 0.3, -0.12, 0]; R = [0.16, 0.3, -0.12, 0];
      mouth = 'sad'; lift = -0.01; brow = [0.52, 0.52]; eye = [0, -0.03, 0.9]; nod = 0.2; turn = 0.3 * Math.sin(t * 2.6); lean = 0.12;
    } else if (mood === 'ride') { // one hand on the hip, a big wave with the other
      L = [2.0, -0.6, 0.55 + 0.45 * wave, 0]; R = [0.98, -0.1, -1.5, 0.25];
      mouth = 'joy'; lift = 0.045; brow = [0.08, -0.12]; eye = [0.03 * Math.sin(t * 0.9), 0.01, 1.05]; tilt = 0.07 * Math.sin(t * 2.2); nod = -0.06;
    } else if (mood === 'pitch') { // telling it with one hand, the spanner in the other
      const beat = Math.sin(t * 5.2), slow = Math.sin(t * 2.3);
      L = [1.3 + 0.28 * slow, -0.6, 0.95 + 0.4 * beat, -0.2]; R = [0.7 + 0.1 * slow, -0.3, 1.5 + 0.12 * beat, 0];
      lift = 0.03 + 0.02 * beat; brow = [-0.05, 0.14]; tilt = 0.08 * slow; nod = -0.04 + 0.05 * beat; tool = 1; lean = 0.03;
    } else { // scheming: rubbing the hands together, up to something
      const rub = 0.14 * Math.sin(t * 10);
      L = [0.3, 0.55, -1.62 + rub, 0.55]; R = [0.3, 0.55, -1.62 - rub, 0.55];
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
    this.head.position.y = 1.37 + 0.012 * Math.sin(t * 2.4);
    this.body.rotation.x = ease('lean', lean);
    // blinking, now and then (and the two eyes not quite together)
    const size = ease('size', eye[2]), x = ease('ex', eye[0]), y = ease('ey', eye[1]);
    this.eyes.forEach((e, i) => {
      const b = (t + i * 0.04) % 3.7, shut = b < 0.13 ? 0.1 : 1;
      e.position.x = e.userData.x + x;
      e.position.y = e.userData.y + y;
      e.scale.set(size, size * shut, 1);
    });
    const up = ease('lift', lift);
    this.brows.forEach((b, i) => { const side = i ? 1 : -1, a = ease('b' + i, brow[i]); b.rotation.z = -side * a; b.position.y = b.userData.y + up + (i && mood === 'scheme' ? 0.03 : 0); });
    this.held += (tool - this.held) * s;
    this.wrench.visible = this.held > 0.03;
    this.wrench.scale.setScalar(Math.max(0.01, this.held));
    this.spin += dt * (flying || mood === 'happy' ? 27 : mood === 'fret' ? 13 : 3.5);
    this.propeller.rotation.y = this.spin;
  }
}

// ---------- coming and going ----------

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
  leave() { if (this.act) { this.act = 'leave'; this.v = 0; this.talking = false; this.mood = 'ride'; } }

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
      p.x += this.v * 0.4 * dt;
      flying = true;
      if (this.v > 34) { this.off(); return; }
    }
    root.visible = true;
    root.position.set(p.x, p.y + up, p.z);
    root.scale.setScalar(1.12);
    this.figure.body.rotation.y = this.act === 'leave' ? 0.5 : -0.12; // (towards what's on their left: the tower, and what they say)
    this.figure.pose(this.mood, dt, t, { flying, talk: this.talking && Math.sin(t * 24) > -0.2, look: this.mood === 'fret' ? 0.6 * Math.sin(t * 3) : -0.15 });
  }
}
