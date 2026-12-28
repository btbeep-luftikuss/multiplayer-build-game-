// Claw Inc. delivers towers: the helicopters that carry the bar with the claws, the trucks that bring the
// pieces (they're the players' shelves), and the mad scientist builder who founded the company, and can only
// watch: its success is in the players' hands.
// Only pictures: the physics knows a bar, solid steps and nobody in the grass.
import * as THREE from 'three';
import { INK, Kit } from './shapes.js';
import * as TX from './textures.js';

const YELLOW = '#ffc928', DARK = '#3a3a48', GLASS = '#bfe8ff', CREAM = '#fffaf0';
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
const shade = (color, k) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString();

const mats = {};
const inkMat = () => mats.ink || (mats.ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
function build(r, kit, { ink = 0.04, material = null, shadow = true } = {}) {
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

  update(dt, time) {
    for (const h of this.helis) {
      h.update(dt, time, this.lean);
      const y = this.top + 2.95 + h.bob;
      h.group.position.set(h.x, y, 0);
      for (const c of h.cables) this.r.placeSegment(c, h.x, y - 0.9, h.x + c.userData.dx, this.top + 0.34);
    }
  }
}

// ---------- a delivery truck: a player's shelf ----------

// A flatbed, and on it as many containers as it takes to reach the shelf's height. It backs up to the pad, so
// its cab is on the outside; the next truck further out stands right behind it, and then there's no room for one.
const DECK = 1.0, WHEEL = 0.33;
export function makeTruck(r, { x0, side, w, top, color, text, cab = true, floats = false }) {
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
  // (on the lava: a float along each side)
  if (floats) for (const z of [-1.02, 1.02]) k.tube(0.2, 0.2, w + 0.1, '#ff9f1c', [xc, 0.42, z], { turn: [0, 0, Math.PI / 2] }).tube(0.21, 0.21, 0.3, CREAM, [xc, 0.42, z], { turn: [0, 0, Math.PI / 2], ink: false });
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
  // the same again, see-through: for when a claw or a piece is where the cab is
  const ghost = (on) => {
    if (!front || front.userData.ghost === on) return;
    front.userData.ghost = on;
    mats.ghost ||= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: r.ramp, transparent: true, opacity: 0.3, depthWrite: false });
    front.traverse((o) => { if (o.isMesh) { if (o.material === inkMat()) o.visible = !on; else o.material = on ? mats.ghost : mats.kit; } });
  };
  return { group, sign, wheels, front, ghost, roll: (dx) => { for (const m of wheels) m.rotation.z = -dx / WHEEL; } };
}

// ---------- the founder ----------

const turnTo = (o, k, v, s) => { o.rotation[k] += (v - o.rotation[k]) * s; };

// The mad scientist builder: a lab coat over a shirt and tie, with a spanner in its pocket; wild white hair,
// goggles, and a hard hat with a propeller (which spins, so it's a part of its own). Arms hang from the shoulders.
export function founderFigure(r) {
  const k = new Kit(), skin = '#ffd9b8', coat = '#ffffff', hair = '#f4f4fb', black = '#1e1533', flat = { ink: false };
  for (const s of [-1, 1]) k.tube(0.14, 0.14, 0.5, '#3b3a55', [s * 0.2, 0.32, 0]).box(0.27, 0.16, 0.42, '#2a2633', [s * 0.2, 0.08, 0.06]);
  k.tube(0.32, 0.45, 0.82, coat, [0, 0.93, 0]).tube(0.45, 0.56, 0.42, coat, [0, 0.6, 0]);
  k.box(0.2, 0.62, 0.08, '#35c77b', [0, 1.0, 0.36], flat).box(0.1, 0.42, 0.05, '#a53cff', [0, 1.04, 0.41], flat);
  k.tube(0.035, 0.035, 0.34, '#8a93a5', [0.24, 1.02, 0.42], { ink: false, sides: 6 }).ball(0.08, '#8a93a5', [0.24, 1.2, 0.42], flat);
  k.ball(0.45, skin, [0, 1.68, 0]).ball(0.09, shade(skin, 0.9), [0, 1.64, 0.45], flat);
  k.add(new THREE.TorusGeometry(0.13, 0.03, 6, 12, Math.PI), black, [0, 1.55, 0.4], { turn: [0, 0, Math.PI], ink: false });
  for (const s of [-1, 1]) {
    for (const [x, y, a, l] of [[0.44, 1.62, 1.25, 0.5], [0.46, 1.8, 0.95, 0.56], [0.42, 1.96, 0.6, 0.46], [0.38, 1.48, 1.7, 0.36]]) k.add(new THREE.ConeGeometry(0.17, l, 7), hair, [s * (x + 0.08), y, -0.06], { turn: [0, 0, -s * a] });
    k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 14), DARK, [s * 0.18, 1.74, 0.42], { turn: [Math.PI / 2, 0, 0] });
    k.add(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 14), '#8ff0c8', [s * 0.18, 1.74, 0.425], { turn: [Math.PI / 2, 0, 0], ink: false }).ball(0.045, black, [s * 0.17, 1.74, 0.5], flat);
    k.box(0.2, 0.05, 0.1, hair, [s * 0.11, 1.585, 0.46], { turn: [0, 0, -s * 0.35], ink: false });
  }
  k.ball(0.47, YELLOW, [0, 1.92, -0.02], { scale: [1, 0.68, 1] }).tube(0.56, 0.56, 0.06, YELLOW, [0, 1.95, 0.05], { sides: 20 }).tube(0.05, 0.05, 0.22, DARK, [0, 2.3, 0], { sides: 8 });
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  body.add(build(r, k));
  const propeller = build(r, new Kit().box(1.15, 0.05, 0.17, '#ff5d6c', [0, 0, 0]).ball(0.08, '#ff5d6c', [0, 0.02, 0]), { ink: 0.025 });
  propeller.position.y = 2.42;
  body.add(propeller);
  const arms = [-1, 1].map((s) => { const g = build(r, new Kit().tube(0.1, 0.12, 0.55, coat, [0, -0.27, 0], { sides: 8 }).ball(0.14, skin, [0, -0.6, 0])); g.position.set(s * 0.42, 1.26, 0); body.add(g); return g; });
  return { root, body, arms, propeller };
}

// They ride in on the bar, fly down with the propeller hat, and then it's out of their hands: they fret during
// the five-second check, and cheer or despair with the players.
export class Founder {
  constructor(r, sim) {
    this.r = r;
    this.sim = sim;
    Object.assign(this, founderFigure(r));
    this.floats = !!sim.vs || !!sim.mods.lava || sim.padTop > 0.9; // (behind a raised pad nobody would see them)
    this.home = sim.vs ? sim.layout.vs.walls[sim.layout.vs.walls.length - 1] + 3 : Math.min(6.4, sim.layout.padHalf * 0.58);
    this.p = { x: 0, y: 0, z: 0 };
    this.size = 0;
    this.spin = 0;
    this.step = 0;
    this.root.visible = false;
  }

  beside(sim) {
    let x = -Infinity;
    for (const q of sim.tower.set) x = Math.max(x, q.body.getPosition().x);
    if (!Number.isFinite(x)) x = sim.tower.x || 0;
    return Math.min(sim.layout.padHalf, Math.max(1 - sim.layout.padHalf, x) + 2.1);
  }

  update(dt, game, hidden) {
    const { sim, root, body, arms, p } = this, ph = game.phase, res = game.result, t = this.r.time;
    const riding = ph === 'lobby' || ph === 'countdown', here = !hidden;
    this.size += ((here ? 1 : 0) - this.size) * (1 - Math.exp(-dt * 9));
    root.visible = this.size > 0.02;
    if (!root.visible) return;
    const won = res?.vs ? res.winner >= 0 : !!res?.success;
    const mood = riding ? 'ride' : ph === 'hold' || ph === 'judge' ? 'fret' : ph === 'result' && !game.smashing ? (won ? 'happy' : 'sad') : ph === 'play' && game.timeLeft < 30 ? 'hurry' : 'wait';
    if (mood !== this.mood) {
      this.mood = mood;
      this.goal = mood === 'fret' && !sim.vs ? this.beside(sim) : mood === 'happy' || mood === 'sad' ? (this.goal ?? this.home) : this.home;
    }
    let going = false, flying = this.floats;
    if (riding) {
      const a = this.r.airlift;
      Object.assign(p, { x: 4.4 + a.x, y: sim.topY + 0.36 + a.y, z: 0 });
    } else {
      // down from the bar (behind the pad, out of the claws' way), then on foot; or hovering, where there's no
      // ground to stand on. In VS they stay up there, above both teams.
      const ground = sim.vs ? sim.topY + 0.36 : this.floats ? Math.max(sim.padTop + 0.5, sim.mods.lava ? sim.lavaY + 0.9 : 0) : 0;
      p.z += ((sim.vs ? 0 : -2.5) - p.z) * (1 - Math.exp(-dt * 4));
      const drop = p.y - ground;
      if (drop > 0.02) { p.y -= Math.min(drop, dt * Math.min(13, 1.5 + drop * 2.2)); flying ||= drop > 0.15; } else p.y = Math.max(p.y, ground);
      if (sim.vs) flying = false;
      const far = this.goal - p.x;
      going = Math.abs(far) > 0.08;
      if (going) { const v = Math.min(5, Math.abs(far) * 2 + 0.5) * dt; p.x += Math.sign(far) * Math.min(Math.abs(far), v); this.step += v * 3.2; this.way = Math.sign(far); }
    }
    this.spin += dt * (flying || mood === 'happy' ? 26 : mood === 'hurry' || mood === 'fret' ? 12 : 3);
    this.propeller.rotation.y = this.spin;
    const hop = mood === 'happy' ? Math.abs(Math.sin(t * 6.3 + 1)) * 0.6 : mood === 'hurry' ? Math.abs(Math.sin(t * 8)) * 0.18 : going && !flying ? Math.abs(Math.sin(this.step)) * 0.12 : 0;
    root.position.set(p.x, p.y + hop + (this.floats && !sim.vs && !riding ? 0.18 * Math.sin(t * 1.9) : 0), p.z);
    root.scale.setScalar(1.12 * this.size);
    const s = 1 - Math.exp(-dt * 10), wave = Math.sin(t * 13) * 0.3, [L, R] = arms;
    turnTo(body, 'y', going && !flying ? this.way * 1.1 : mood === 'fret' ? -0.6 + 0.12 * Math.sin(t * 21) : mood === 'sad' ? Math.sin(t * 5) * 0.4 : mood === 'wait' ? -0.35 + 0.25 * Math.sin(t * 0.8) : 0.05, s);
    turnTo(body, 'x', mood === 'sad' ? 0.18 : mood === 'fret' ? 0.05 : 0, s);
    turnTo(body, 'z', mood === 'ride' ? 0.05 * Math.sin(t * 2.3) : flying ? 0.1 * Math.sin(t * 2.6) : 0, s);
    // riding: one hand on the hat, the other waving; fretting and beaten: both hands to the head
    const held = mood === 'fret' || mood === 'sad';
    turnTo(L, 'z', mood === 'ride' ? -2.45 + wave : mood === 'happy' ? -2.6 + wave : held ? -2.75 : mood === 'hurry' ? -2.1 + wave * 2 : flying ? -1.3 : -0.35, s);
    turnTo(R, 'z', mood === 'ride' ? 0.9 : mood === 'happy' ? 2.6 + wave : held ? 2.75 : mood === 'hurry' ? 2.1 - wave * 2 : flying ? 1.3 : 0.35, s);
  }
}
