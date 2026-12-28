// Claw Inc. delivers towers: the helicopters that carry the bar with the claws, the trucks that bring the
// pieces (they're the players' shelves). The company's founder has a file of their own: founder.js.
// Only pictures: the physics knows a bar, solid steps and nobody in the grass.
import * as THREE from 'three';
import { INK, Kit } from './shapes.js';
import * as TX from './textures.js';

const YELLOW = '#ffc928', DARK = '#3a3a48', GLASS = '#bfe8ff', CREAM = '#fffaf0';
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
export const shade = (color, k) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString();

const mats = {};
const inkMat = () => mats.ink || (mats.ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
export function build(r, kit, { ink = 0.04, material = null, shadow = true } = {}) {
  mats.kit ||= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: r.ramp });
  const g = kit.build(material || mats.kit, r.outlines ? inkMat() : null, ink);
  g.children[0].castShadow = shadow;
  return g;
}

// ---------- a helicopter, its nose to the right ----------

export class Helicopter {
  constructor(r) {
    this.r = r;
    const g = this.group = new THREE.Group();
    const k = new Kit();
    k.ball(1, YELLOW, [0, 0, 0], { scale: [1.6, 0.98, 0.95] });
    k.ball(0.8, GLASS, [0.95, 0.12, 0], { scale: [0.95, 0.86, 0.98] });
    k.box(1.5, 0.42, 0.95, DARK, [-0.25, 0.95, 0]);
    k.tube(0.09, 0.09, 0.5, DARK, [-0.1, 1.35, 0]);
    k.tube(0.13, 0.4, 2.7, YELLOW, [-2.35, 0.22, 0], { turn: [0, 0, Math.PI / 2] });
    k.box(0.5, 1.05, 0.12, '#ff9f1c', [-3.6, 0.6, 0], { turn: [0, 0, 0.25] });
    for (const z of [-0.62, 0.62]) {
      k.tube(0.07, 0.07, 2.5, DARK, [0.1, -1.28, z], { turn: [0, 0, Math.PI / 2], sides: 8 });
      for (const x of [-0.55, 0.65]) k.tube(0.05, 0.05, 0.6, DARK, [x, -1.0, z], { sides: 6, ink: false });
    }
    g.add(build(r, k));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.46), new THREE.MeshBasicMaterial({ map: (mats.sign ||= TX.signTexture('CLAW INC.', INK, '#ffffff', 512, 134)) }));
    sign.position.set(-0.55, -0.12, 0.97);
    g.add(sign);
    // the big rotor and the little one: blades, and a blur
    const blur = (mats.blur ||= new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
    this.rotor = new THREE.Group();
    this.rotor.position.set(-0.1, 1.62, 0);
    const blades = new Kit().box(5.4, 0.06, 0.26, DARK, [0, 0, 0]).box(0.26, 0.06, 5.4, DARK, [0, 0, 0]).ball(0.16, '#ff9f1c', [0, 0.03, 0]);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.75, 28), blur);
    disc.rotation.x = -Math.PI / 2;
    this.rotor.add(build(r, blades, { ink: 0.025, shadow: false }), disc);
    this.tail = new THREE.Group();
    this.tail.position.set(-3.68, 0.72, 0.16);
    this.tail.add(build(r, new Kit().box(1.2, 0.12, 0.04, DARK, [0, 0, 0]).box(0.12, 1.2, 0.04, DARK, [0, 0, 0]), { ink: 0.02, shadow: false }), new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), blur));
    g.add(this.rotor, this.tail);
    this.seed = Math.random() * 10;
  }

  // lean: how fast it's flying forwards (−1 … 1)
  update(dt, time, lean = 0) {
    this.rotor.rotation.y += dt * 21;
    this.tail.rotation.z += dt * 26;
    this.bob = 0.1 * Math.sin(time * 1.7 + this.seed);
    this.group.rotation.z = -0.22 * lean + 0.025 * Math.sin(time * 1.3 + this.seed);
  }
}

// The bar with the claws, carried by two helicopters: everything hangs in one group, so it can fly in.
export class Airlift {
  // half: half the bar's length; top: its lower edge; at: where the helicopters are along it
  constructor(r, { half, top, at }) {
    this.r = r;
    this.top = top;
    const g = this.group = new THREE.Group();
    // (stripes of the same size whatever the bar's length, so each length has its own)
    const stripes = 'bar' + half.toFixed(2);
    if (!mats[stripes]) {
      const map = TX.stripesTexture('#ff9f1c', '#3a3a48', 8).clone();
      map.repeat.set(half / 2, 1);
      map.needsUpdate = true;
      mats[stripes] = new THREE.MeshToonMaterial({ map, gradientMap: r.ramp });
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.36, 0.7), mats[stripes]);
    bar.position.y = top + 0.18;
    bar.castShadow = true;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.08, 0.9), r.toon('#5b5b6e'));
    rail.position.y = top + 0.02;
    g.add(bar, rail);
    for (const sx of [-1, 1]) { // (a stop at each end, so no trolley rolls off)
      const end = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.75, 1.05), r.toon('#ff9f1c'));
      end.position.set(sx * half, top + 0.14, 0);
      g.add(end);
    }
    this.helis = at.map((x) => {
      const h = new Helicopter(r);
      h.x = x;
      h.cables = [-1.5, 1.5].map((dx) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), r.toon('#4b4658')); c.userData.dx = dx; g.add(c); return c; });
      g.add(h.group);
      return h;
    });
    this.x = this.y = 0;
    this.place(1);
    this.update(0, 0);
  }

  // on its way in: t from 0 (out of sight, up on the left) to 1 (in place)
  place(t) {
    const e = easeOut(t);
    this.x = -9 * (1 - e);
    this.y = 13 * (1 - e) - 0.35 * Math.sin(clamp01((t - 0.6) / 0.4) * Math.PI); // (it dips a little as it stops)
    this.lean = t < 1 ? Math.cos(clamp01(t) * Math.PI * 0.75) : 0;
    this.group.position.set(this.x, this.y, 0);
  }

  // still on the way, with s seconds to go before that
  fly(s) {
    this.place(0);
    this.x -= 45 * (1 - Math.exp(-s / 9)); // (never too far out: the scenery ends somewhere)
    this.lean = 0.7;
    this.group.position.x = this.x;
  }

  update(dt, time) {
    for (const h of this.helis) {
      h.update(dt, time, this.lean);
      const y = this.top + 2.95 + h.bob;
      h.group.position.set(h.x, y, 0);
      for (const c of h.cables) this.r.placeSegment(c, h.x, y - 0.9, h.x + c.userData.dx, this.top + 0.34);
    }
  }
}

// the same again, see-through: for when a claw or a piece is where the cab is
const ghosted = (r, front) => (on) => {
  if (!front || front.userData.ghost === on) return;
  front.userData.ghost = on;
  mats.ghost ||= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: r.ramp, transparent: true, opacity: 0.3, depthWrite: false });
  front.traverse((o) => { if (o.isMesh) { if (o.material === inkMat()) o.visible = !on; else o.material = on ? mats.ghost : mats.kit; } });
};

// ---------- a delivery truck: a player's shelf ----------

// A flatbed, and on it as many containers as it takes to reach the shelf's height. It backs up to the pad, so
// its cab is on the outside; the next truck further out stands right behind it, and then there's no room for one.
const DECK = 1.0, WHEEL = 0.33;
export function makeTruck(r, { x0, side, w, top, color, text, cab = true }) {
  const group = new THREE.Group(), xc = x0 + side * w / 2, dark = shade(color, 0.72);
  const k = new Kit();
  k.box(w - 0.1, 0.16, 1.5, '#2e2b3a', [xc, 0.5, 0]);
  k.box(w, 0.44, 2.0, color, [xc, 0.76, 0]);
  const n = top > DECK + 0.05 ? Math.max(1, Math.round((top - DECK) / 2.8)) : 0, h = n ? (top - DECK) / n : 0;
  for (let i = 0; i < n; i++) {
    const y = DECK + i * h, body = i % 2 ? shade(color, 0.86) : color;
    k.box(w - 0.06, h - 0.04, 1.96, body, [xc, y + h / 2, 0]);
    for (const e of [-1, 1]) k.box(0.13, h, 2.05, dark, [xc + e * (w / 2 - 0.065), y + h / 2, 0], { ink: false });
    k.box(w, 0.13, 2.05, dark, [xc, y + 0.065, 0], { ink: false });
    const ribs = Math.max(2, Math.round((w - 0.5) / 0.4));
    if (h > 0.7) for (let j = 0; j < ribs; j++) k.box(0.1, h - 0.45, 0.05, shade(body, 0.86), [xc + ((j + 0.5) / ribs - 0.5) * (w - 0.4), y + h / 2, 1.0], { ink: false });
  }
  k.box(w + 0.12, 0.14, 2.12, CREAM, [xc, top - 0.07, 0]);
  k.box(0.1, 0.14, 0.06, '#ff3b46', [x0 + side * 0.14, 0.7, 1.02], { ink: false }); // a tail light
  const body = build(r, k);
  body.children[0].receiveShadow = true;
  group.add(body);
  // the name: on the side of the truck, or of the top container
  const signH = n ? Math.min(0.55, h - 0.24) : 0.34, signW = w - (n ? 0.3 : 0.44);
  const sign = TX.signTexture(text, color, '#ffffff', 512, Math.round(512 * signH / signW));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), new THREE.MeshBasicMaterial({ map: sign }));
  plate.position.set(xc, n ? top - 0.2 - signH / 2 : 0.735, n ? 1.04 : 1.01);
  group.add(plate);
  const wheels = [];
  const wheel = (x, into) => {
    const m = build(r, new Kit().tube(WHEEL, WHEEL, 2.08, '#2a2633', [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 16 })
      .tube(0.17, 0.17, 2.14, '#e8e4da', [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 8, ink: false }).box(0.3, 0.07, 2.17, '#8a8794', [0, 0, 0], { ink: false }), { ink: 0.03 });
    m.position.set(x, WHEEL, 0);
    into.add(m);
    wheels.push(m);
  };
  for (const e of w > 2.4 ? [-1, 1] : [0]) wheel(xc + e * (w / 2 - 0.45), group);
  let front = null;
  if (cab) {
    front = new THREE.Group();
    const c = x0 + side * (w + 0.8), q = new Kit();
    q.box(0.5, 0.18, 0.9, '#2e2b3a', [c - side * 0.75, 0.5, 0]);
    q.box(1.2, 1.4, 1.86, color, [c, 1.2, 0]);
    q.box(0.55, 0.62, 1.7, color, [c + side * 0.8, 0.8, 0]);
    q.box(1.28, 0.16, 1.94, CREAM, [c, 1.96, 0]);
    q.box(0.62, 0.52, 0.06, GLASS, [c + side * 0.14, 1.48, 0.94]);
    q.box(0.06, 0.58, 1.5, GLASS, [c + side * 0.6, 1.5, 0]);
    q.box(0.14, 0.24, 1.96, DARK, [c + side * 1.1, 0.52, 0]);
    for (const z of [-0.6, 0.6]) q.ball(0.13, '#fff3a0', [c + side * 1.08, 0.9, z]);
    q.tube(0.07, 0.07, 1.1, '#8a8794', [c - side * 0.5, 2.1, 0.72], { sides: 8 });
    front.add(build(r, q));
    wheel(c + side * 0.42, front);
    group.add(front);
    front.userData = { x: c + side * 0.2, exhaust: c - side * 0.5 };
  }
  const ghost = ghosted(r, front);
  return { group, sign, wheels, front, ghost, roll: (dx) => { for (const m of wheels) m.rotation.z = -dx / WHEEL; } };
}

// ---------- a hover boat: the shelf where there's lava ----------

// The deck's top is at 1 m, and the lava (or the ground) about 0.9 m below that: the hull never touches it, but rides
// on three jets, each with a bright patch under it. The bow, with the cabin, is on the outside, where a truck has its cab.
export function makeHoverBoat(r, { x0, side, w, top, color, text, cab = true }) {
  const group = new THREE.Group(), xc = x0 + side * w / 2, dark = shade(color, 0.66), k = new Kit();
  // a slice of hull through the points [out from the pad, up], with a flat bottom part that's narrower
  const slab = (pts, d, y = 0) => {
    const s = new THREE.Shape(pts.map(([x, h]) => new THREE.Vector2(side * x, h + y)));
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x0, 0, -d / 2);
  };
  k.add(slab([[0, top - 0.42], [0, top - 0.06], [w, top - 0.06], [w, top - 0.42]], 2.06), color);
  k.add(slab([[0.28, top - 0.62], [0.05, top - 0.4], [w, top - 0.4], [w, top - 0.62]], 1.7), dark);
  k.box(w + 0.06, 0.12, 2.16, CREAM, [xc, top - 0.06, 0]);
  k.box(0.1, 0.14, 0.06, '#ff3b46', [x0 + side * 0.16, top - 0.24, 1.05], { ink: false }); // a tail light
  // the jets under it
  const at = [0.2, 0.5, 0.8].map((u) => x0 + side * w * u);
  for (const x of at) k.tube(0.3, 0.36, 0.16, DARK, [x, top - 0.67, 0]);
  const body = build(r, k);
  body.children[0].receiveShadow = true;
  group.add(body);
  const signH = 0.31, signW = w - 0.6, sign = TX.signTexture(text, color, '#ffffff', 512, Math.round(512 * signH / signW));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), new THREE.MeshBasicMaterial({ map: sign }));
  plate.position.set(xc + side * 0.08, top - 0.26, 1.045);
  group.add(plate);
  mats.jet ||= new THREE.MeshBasicMaterial({ color: '#8ff4ff', transparent: true, opacity: 0.9, depthWrite: false });
  mats.patch ||= new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.55, depthWrite: false });
  const jets = at.map((x) => {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.17, 14, 1, true).translate(0, -0.085, 0), mats.jet), patch = new THREE.Mesh(new THREE.CircleGeometry(0.62, 22).rotateX(-Math.PI / 2), mats.patch);
    jet.position.set(x, top - 0.74, 0); patch.position.set(x, top - 0.875, 0);
    group.add(jet, patch);
    return { jet, patch };
  });
  let front = null;
  if (cab) {
    front = new THREE.Group();
    const q = new Kit(), c = x0 + side * (w + 0.62);
    q.add(slab([[w, top - 0.42], [w, top], [w + 2.15, top + 0.3], [w + 1.5, top - 0.42]], 1.96), color);
    q.add(slab([[w, top - 0.62], [w, top - 0.4], [w + 1.52, top - 0.4], [w + 1.2, top - 0.62]], 1.6), dark);
    q.add(slab([[w, top - 0.03], [w, top + 0.1], [w + 2.22, top + 0.41], [w + 2.18, top + 0.27]], 2.08), CREAM);
    // the cabin: its windscreen leans back, and it has a lamp on its roof
    q.add(slab([[w + 0.1, top], [w + 0.1, top + 0.98], [w + 0.92, top + 0.98], [w + 1.3, top + 0.15]], 1.5), color);
    q.add(slab([[w + 0.3, top + 0.42], [w + 0.3, top + 0.86], [w + 0.84, top + 0.86], [w + 1.04, top + 0.42]], 1.56), GLASS, [0, 0, 0], { ink: false });
    q.add(slab([[w + 0.98, top + 0.9], [w + 1.04, top + 0.93], [w + 1.3, top + 0.36], [w + 1.24, top + 0.33]], 1.3), GLASS, [0, 0, 0], { ink: false });
    q.box(1.06, 0.13, 1.66, CREAM, [x0 + side * (w + 0.52), top + 1.03, 0]);
    q.ball(0.13, '#ffb52e', [c - side * 0.1, top + 1.17, 0]);
    q.ball(0.12, '#fff3a0', [x0 + side * (w + 1.98), top + 0.1, 0.55]);
    // a life ring on the side of the bow
    q.add(new THREE.TorusGeometry(0.2, 0.08, 8, 18), '#ff7a2e', [x0 + side * (w + 0.62), top - 0.2, 1.02]);
    front.add(build(r, q));
    group.add(front);
    front.userData = { x: c + side * 0.2, exhaust: x0, exhaustY: top - 0.6 };
  }
  // (called every frame, like a truck's wheels: the jets flicker and the patches under them breathe)
  const roll = () => jets.forEach(({ jet, patch }, i) => { const t = r.time * 17 + i * 2.1; jet.scale.set(1 + 0.08 * Math.sin(t), 1 + 0.12 * Math.sin(t * 1.3), 1); patch.scale.setScalar(0.9 + 0.12 * Math.sin(r.time * 5 + i * 2)); });
  return { group, sign, wheels: [], front, ghost: ghosted(r, front), roll };
}
