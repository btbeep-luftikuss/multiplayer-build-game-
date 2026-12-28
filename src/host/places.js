// Where each level is built. Claw Inc. delivers anywhere: a windy ridge, a mushroom wood, the moon… Each place is
// a set of models behind the field, made when it's first needed (see Backdrop.setPlace in backdrop.js, which
// swaps them), and the kind of ground the field has there. No people anywhere, and the middle stays calm, so the
// tower is easy to see. Places are at the field's scale: the fence is at z -6, the camera sees about 30 m to
// either side at z -30, 60 at -95 and 95 at -150.
import * as THREE from 'three';
import { Kit, extrude } from './shapes.js';
import { Flats, addForest, addHill, hillCurve, seeded } from './scenery.js';

export const LEVEL_PLACES = {
  1: 'meadow', 2: 'windfarm', 3: 'mushrooms', 4: 'fair', 5: 'scrapyard', 6: 'volcano', 7: 'moon', 8: 'harbour', 9: 'castle', 10: 'eruption', 11: 'snow',
  12: 'alps', 13: 'factory', 14: 'ruins', 15: 'downtown', 16: 'desert', 17: 'canyon', 18: 'camp', 19: 'candy', 20: 'headquarters', 21: 'toys',
};
const TOUR = ['fair', 'harbour', 'castle', 'windfarm', 'toys', 'desert', 'mushrooms', 'downtown', 'ruins', 'factory', 'candy', 'moon']; // the Endless Remix goes round these

// the place for what's being played: each level has its own; Free Play and VS are at home, on the meadow
export function placeFor(sim, game) {
  if (game?.mode !== 'levels') return 'meadow';
  if (game.levelId !== 'remix') return LEVEL_PLACES[game.levelId] || 'meadow';
  const m = sim.mods;
  return m.lava ? 'volcano' : m.ice ? 'snow' : m.bridge ? 'canyon' : m.hill ? 'alps' : TOUR[(game.progress?.remix?.wins || 0) % TOUR.length];
}

const PI = Math.PI, TAU = PI * 2;
const dome = (r, n = 18) => new THREE.SphereGeometry(r, n, 8, 0, TAU, 0, PI / 2);
const wedge = (r0, r1, h, n, i, open = true) => new THREE.CylinderGeometry(r0, r1, h, 2, 1, open, (i / n) * TAU, TAU / n);
const gear = (r, teeth, depth) => extrude(Array.from({ length: teeth * 4 }, (_, i) => { const a = (i / (teeth * 4)) * TAU, R = i % 4 < 2 ? r : r * 0.8; return [Math.cos(a) * R, Math.sin(a) * R]; }), 0.05, depth);
const prism = (w, h, d, peak = 0.5) => extrude([[-w / 2, 0], [w / 2, 0], [-w / 2 + w * peak, h]], 0.04, d);
const FLAGS = ['#ff5d6c', '#ffc928', '#4a9dff', '#3fd07f', '#b98cff'];

// what a place is built with: models, hills, flat shapes on the ground, smoke, and things that move
class Builder {
  constructor(b, group) { this.b = b; this.g = group; this.moving = []; this.rnd = seeded(2024); }

  // a model: fn gets a Kit. layer: which of the mood's layers colours it (far, props, city, cloud)
  model(fn, { layer = 'props', ink = 0.07, at = [0, 0, 0], scale = 1, turn = 0, parent = this.g } = {}) {
    const k = new Kit(), [mat, line] = this.b.kitMaterials(layer);
    fn(k);
    const m = k.build(mat, line, ink);
    m.position.set(...at); m.scale.setScalar(scale); m.rotation.y = turn;
    parent.add(m);
    return m;
  }
  // what glows by itself: lava, or (night: true) windows and lamps, which light up as it gets dark
  glow(fn, { night = false, at = [0, 0, 0], parent = this.g } = {}) {
    const k = new Kit();
    fn(k);
    const m = k.build(night ? this.b.lampMat : this.b.brightMat);
    m.position.set(...at);
    parent.add(m);
    return m;
  }
  move(fn) { this.moving.push(fn); }
  hill(z, base, amp, seed, top, low, ink, line = 0.4) { return addHill(this.g, z, typeof base === 'function' ? base : hillCurve(base, amp, seed), top, low, ink, line, -330, 330, this.b.hillMat); }
  trees(z, f, x0, x1, n, h0, h1, kinds, opts = {}) { return addForest(this.g, this.rnd, z, f, x0, x1, n, h0, h1, opts.near ? this.b.bushMat : this.b.treeMat, { kinds, slope: 0.5, ...opts }); }
  // the ground behind the field, with patches of a second colour
  floor(color, spots, { z1 = -6, z0 = -56, n = 26 } = {}) {
    const fl = this.flats = new Flats();
    fl.strip(z0, z1, color, -0.05, 340);
    for (let i = 0; i < n; i++) { const z = z1 - 4 - this.rnd() * (z1 - z0 - 8), w = 2 + this.rnd() * 5; fl.blob((this.rnd() - 0.5) * 2.6 * (30 - z), z, w, w * 0.22, i, spots, -0.045); }
    return fl;
  }
  lay() { this.g.add(this.flats.kit.build(this.b.groundMat)); } // (once all the flat shapes are down)
  // puffs that rise, grow and fade away into nothing
  smoke(x, y, z, size, { color = '#ffffff', rise = 7, n = 5, layer = 'cloud', speed = 0.16, drift = 0.35 } = {}) {
    const puffs = Array.from({ length: n }, () => this.model((k) => k.ball(1, color, [0, 0, 0]).ball(0.7, color, [0.8, -0.2, 0.1]).ball(0.62, color, [-0.8, -0.25, 0]), { layer, ink: size > 2 ? 0.05 : 0.08 }));
    this.move((dt, t, blow) => puffs.forEach((p, i) => { const k = (t * speed + i / n) % 1; p.position.set(x + k * k * rise * drift * Math.min(blow, 3) + Math.sin(i * 2 + t * 0.6) * size * 0.2, y + k * rise, z); p.scale.setScalar(size * (0.25 + 0.75 * Math.sqrt(k)) * Math.min(1, (1 - k) * 4) + 0.001); }));
  }
  // things that go by on a line and come round again
  convoy(models, { y = 0, z, speed, from = -110, to = 110, bob = 0 }) {
    this.move((dt, t) => models.forEach((m, i) => { const L = to - from, x = (((m.userData.x0 ??= m.position.x) + t * speed - from) % L + L) % L + from; m.position.set(x, y + (bob ? Math.sin(t * 1.3 + i * 2) * bob : 0), z); if (bob) m.rotation.z = Math.sin(t * 1.1 + i) * 0.03; }));
  }
}

// ---------- parts that several places use ----------

function tent(k, x, y, z, r, h, colors, { n = 12, wall = 0.8 } = {}) { // striped, round
  for (let i = 0; i < n; i++) {
    k.add(wedge(0.02, r, h, n, i), colors[i % 2], [x, y + wall + h / 2, z], { ink: false });
    if (wall) k.add(wedge(r * 0.92, r * 0.92, wall, n, i), colors[i % 2], [x, y + wall / 2, z], { ink: false });
  }
  k.tube(r * 1.03, r * 1.03, 0.16, colors[2] || colors[0], [x, y + wall, z], { sides: 24 });
  k.ball(r * 0.09, colors[2] || colors[0], [x, y + wall + h, z]);
}
const flag = (p, x, y, z, s, color, layer = 'props') => { const f = p.model((k) => k.add(extrude([[0, 0.4], [1.5, 0.05], [0, -0.4]], 0.02, 0.06), color), { at: [x, y, z], scale: s, layer, ink: 0.04 }); p.move((dt, t, blow) => { f.rotation.y = Math.sin(t * (2 + blow * 0.6) + x) * 0.35; }); return f; };
function cactus(k, x, z, s, c = '#4fae6a') {
  k.tube(0.42 * s, 0.46 * s, 3.4 * s, c, [x, 1.7 * s, z]).ball(0.42 * s, c, [x, 3.4 * s, z]);
  for (const [q, h] of [[-1, 1.5], [1, 2.1]]) k.tube(0.24 * s, 0.24 * s, 0.9 * s, c, [x + q * 0.72 * s, h * s, z], { turn: [0, 0, PI / 2] }).ball(0.25 * s, c, [x + q * 1.12 * s, h * s, z]).tube(0.24 * s, 0.24 * s, 1.0 * s, c, [x + q * 1.12 * s, (h + 0.5) * s, z]).ball(0.24 * s, c, [x + q * 1.12 * s, (h + 1) * s, z]);
}
function palm(k, x, z, s, lean = 0.12) {
  let px = x, py = 0;
  for (let i = 0; i < 6; i++) { k.tube(0.2 * s, 0.26 * s, 0.95 * s, i % 2 ? '#b07b45' : '#c48d55', [px, py + 0.45 * s, z], { turn: [0, 0, -lean * (i + 1) * 0.5], sides: 9 }); py += 0.88 * s; px += lean * (i + 1) * 0.42 * s; }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; k.add(new THREE.SphereGeometry(1, 9, 6), i % 2 ? '#4fbf63' : '#3fa957', [px + Math.cos(a) * 1.15 * s, py - 0.12 * s, z + Math.sin(a) * 0.8 * s], { turn: [0, -a, -0.42], scale: [1.35 * s, 0.13 * s, 0.4 * s] }); }
  k.ball(0.22 * s, '#8a5a2e', [px - 0.2 * s, py - 0.25 * s, z + 0.3 * s]).ball(0.22 * s, '#8a5a2e', [px + 0.25 * s, py - 0.28 * s, z + 0.3 * s]);
}
function peak(k, x, z, r, h, rock, snow, { sides = 6, cap = 0.34, turn = 0 } = {}) { // a mountain with a snowy top
  k.tube(0, r, h, rock, [x, h / 2 - 1, z], { sides, turn: [0, turn, 0] });
  if (snow) k.tube(0, r * cap * 1.06, h * cap * 1.04, snow, [x, h - 1 - h * cap / 2 + 0.3, z + 0.02], { sides, turn: [0, turn, 0], ink: false });
}
function house(k, x, y, z, w, h, wall, roof, { d = w * 0.8, peakH = w * 0.42, door = '#8a5a2e' } = {}) {
  k.box(w, h, d, wall, [x, y + h / 2, z]);
  k.add(prism(w * 1.22, peakH, d * 1.14), roof, [x, y + h - 0.02, z]);
  k.box(w * 0.2, h * 0.6, 0.12, door, [x - w * 0.2, y + h * 0.3, z + d / 2], { ink: false });
  k.box(w * 0.22, h * 0.3, 0.12, '#cfeaff', [x + w * 0.2, y + h * 0.55, z + d / 2], { ink: false });
}
const houseLight = (k, x, y, z, w, h, d = w * 0.8) => k.box(w * 0.22, h * 0.3, 0.14, '#ffdf7a', [x + w * 0.2, y + h * 0.55, z + d / 2 + 0.03], { ink: false });
// a town house (or tower block): windows by the row, dark ones in the model and lit ones over them at night
function block(p, k, lit, x, z, w, h, color, { roof = 0, y = -0.5, glass = '#dff1ff', d = 8 } = {}) {
  const f = z + d / 2 + 0.03, dark = '#' + new THREE.Color(color).multiplyScalar(0.72).getHexString();
  k.box(w, h, d, color, [x, y + h / 2, z]);
  k.box(w * 1.06, h * 0.018 + 0.25, d * 1.04, dark, [x, y + h, z]);
  if (roof === 1) k.tube(0, w * 0.6, w * 0.62, dark, [x, y + h + w * 0.31, z], { sides: 4, turn: [0, PI / 4, 0] });
  else if (roof === 2) { for (const q of [-1, 1]) k.box(0.2, 1.6, 0.2, '#6a5470', [x + q * w * 0.16, y + h + 0.8, z], { ink: false }); k.tube(w * 0.26, w * 0.26, w * 0.42, '#c98a5a', [x, y + h + 1.6 + w * 0.2, z]).tube(0, w * 0.3, w * 0.2, '#8d5c3d', [x, y + h + 1.6 + w * 0.5, z]); }
  else if (roof === 3) k.tube(0.1, 0.16, h * 0.18, '#6a5470', [x, y + h + h * 0.09, z]).ball(0.35, '#ff5d6c', [x, y + h * 1.18, z]);
  const cols = Math.max(2, Math.round(w / 2.3)), rows = Math.max(2, Math.floor((h - 2.4) / 2.9)), sw = (w - 1) / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const at = [x - w / 2 + 0.5 + sw * (c + 0.5), y + h - 1.9 - r * 2.9, f];
    k.add(new THREE.PlaneGeometry(sw * 0.6, 1.5), glass, at, { ink: false });
    if (p.rnd() < 0.62) lit.add(new THREE.PlaneGeometry(sw * 0.6, 1.5), p.rnd() < 0.7 ? '#ffdf7a' : '#ffc06a', [at[0], at[1], f + 0.05], { ink: false });
  }
}
const spinner = (p, m, speed, wind = 0) => { let a = p.rnd() * 6; p.move((dt, t, blow) => { a += dt * (speed + wind * blow); m.rotation.z = -a; }); };

// ---------- the places ----------

// ground: the kind of slab the field stands on (see GROUNDS in backdrop.js); with: what it shares with the
// meadow (the painted mountains, the skyline, the fence); still: no clouds, birds or balloons there
export const PLACES = {
  meadow: { ground: 'grass', with: ['mountains'] }, // (built in backdrop.js)

  // a ridge with wind turbines, a dry stone wall and two kites
  windfarm: { ground: 'grass', with: ['mountains'], build(p) {
    const far = p.hill(-150, 9, 7, 1.1, '#c6e6bd', '#aad4a8', '#7dab86', 0.55), mid = p.hill(-95, 5.5, 6, 2.6, '#b2e18d', '#92cb78', '#639f5d', 0.45), near = p.hill(-55, 2.4, 3, 0.7, '#a5de76', '#86c860', '#58994b', 0.32);
    p.floor('#8fd366', '#a2e07b').ribbon([[-30, -7], [-20, -15], [-24, -26], [-12, -38], [-14, -52]], 1.2, '#e9d9a6', -0.03);
    p.lay();
    const turbine = (x, y, z, s) => {
      const layer = z < -52 ? 'far' : 'props', ink = z < -52 ? 0.1 : 0.06;
      p.model((k) => k.tube(0.26, 0.62, 15, '#ffffff', [0, 7.5, 0]).box(0.95, 0.95, 2.4, '#ffffff', [0, 15.2, 0.1]).tube(0.95, 1.1, 0.5, '#c9ced9', [0, 0.2, 0]), { at: [x, y, z], scale: s, layer, ink });
      const rotor = p.model((k) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.add(extrude([[0.3, -0.3], [2, -0.46], [6.6, -0.08], [6.6, 0.1], [0.3, 0.3]], 0.03, 0.16), '#ffffff', [0, 0, 0], { turn: [0, 0, a] }); k.add(extrude([[5.3, -0.17], [6.1, -0.11], [6.1, 0.13], [5.3, 0.16]], 0.02, 0.2), '#ff5d6c', [0, 0, 0], { turn: [0, 0, a], ink: false }); } k.ball(0.55, '#ffc928', [0, 0, 0.1]); }, { at: [x, y + 15.2 * s, z + 1.4 * s], scale: s, layer, ink });
      spinner(p, rotor, 0.5, 0.28);
    };
    turbine(-25, 0, -36, 1.0); turbine(24, 0, -40, 1.1); turbine(-47, near(-47) - 1, -56, 1.25); turbine(43, near(43) - 1, -56.5, 1.15);
    turbine(-30, mid(-30) - 1, -96, 1.5); turbine(9, mid(9) - 1, -96, 1.35); turbine(58, mid(58) - 1, -96, 1.5); turbine(-74, far(-74) - 1, -151, 2); turbine(-8, far(-8) - 1, -151, 1.7); turbine(84, far(84) - 1, -151, 1.9);
    p.trees(-53.5, near, -120, 120, 16, 3.4, 5, ['pine', 'poplar'], { floor: 0 }); p.trees(-93.5, mid, -160, 150, 22, 6, 8, ['pine', 'pine', 'oak']);
    p.model((k) => { for (let x = -44; x < 44; x += 0.95) { if (Math.abs(x + 22) < 2.4) continue; const h = 0.75 + 0.22 * Math.sin(x * 5.1); k.box(1.0, h, 0.8, ['#b9b3c4', '#a7a1b5', '#c9c3cf'][Math.abs(Math.round(x * 3)) % 3], [x, h / 2, -15.5 + Math.sin(x * 0.2) * 0.8], { turn: [0, 0.1 * Math.sin(x * 9), 0] }); } }, { ink: 0.05 });
    for (const [x, y, z, c, d] of [[-13, 15, -26, '#ff5d6c', '#ffc928'], [16.5, 18, -32, '#4a9dff', '#ffffff']]) {
      const kite = p.model((k) => { for (let i = 0; i < 4; i++) k.add(extrude([[0, 0], i % 2 ? [0.95, 0] : [0, i ? -1.9 : 1.2], [[0.95, 0], [0, -1.9], [-0.95, 0], [0, 1.2]][i]], 0.001, 0.05), i % 2 ? c : d); for (let i = 0; i < 5; i++) k.box(0.42, 0.2, 0.05, i % 2 ? c : d, [Math.sin(i * 1.3) * 0.3, -2.3 - i * 0.55, 0], { turn: [0, 0, i % 2 ? 0.5 : -0.4] }); }, { ink: 0.04 });
      p.move((dt, t) => { kite.position.set(x + Math.sin(t * 0.8 + z) * 1.6, y + Math.sin(t * 1.4 + x) * 1.1, z); kite.rotation.z = -0.3 + Math.sin(t * 1.9 + x) * 0.22; });
    }
  } },

  // soft ground: a wood of giant spotted mushrooms
  mushrooms: { ground: 'moss', with: ['mountains'], build(p) {
    const far = p.hill(-150, 9, 5, 0.4, '#b9cdee', '#a2b6e2', '#7d8cc4', 0.55), mid = p.hill(-95, 5, 4, 3.1, '#9fd6c9', '#83c0b4', '#5a978f', 0.45), near = p.hill(-55, 1.8, 2.2, 1.6, '#8fd6a4', '#72c08c', '#4a9169', 0.32);
    p.floor('#7ccf94', '#92dea4').blob(17, -21, 6.5, 2.6, 2, '#8a6bb8', -0.03); p.flats.blob(17, -21, 5.6, 2.1, 2, '#a98ad8', -0.02);
    p.lay();
    const shroom = (k, x, y, z, s, c, tilt = 0) => {
      k.add(new THREE.CylinderGeometry(0.42 * s, 0.66 * s, 2.5 * s, 14), '#fff3dc', [x, y + 1.2 * s, z], { turn: [0, 0, tilt] });
      const cx = x - Math.sin(tilt) * 2.4 * s, cy = y + 2.3 * s;
      k.tube(1.85 * s, 1.2 * s, 0.34 * s, '#f1d9b8', [cx, cy, z], { sides: 20, turn: [0, 0, tilt], ink: false });
      k.add(dome(1.95 * s, 20), c, [cx, cy + 0.1 * s, z], { turn: [0, 0, tilt], scale: [1, 0.86, 1] });
      for (const [a, e, r] of [[0.2, 0.5, 0.3], [-0.85, 0.72, 0.24], [1.15, 0.8, 0.22], [-0.2, 1.05, 0.2], [0.55, 1.12, 0.15]]) k.add(new THREE.SphereGeometry(r * s, 10, 7), '#fffaf0', [cx + Math.sin(a) * Math.cos(e) * 1.95 * s, cy + 0.1 * s + Math.sin(e) * 0.86 * 1.93 * s, z + Math.cos(a) * Math.cos(e) * 1.9 * s], { scale: [1, 1, 0.55], ink: false });
    };
    p.model((k) => { for (const a of [[-23, 0, -25, 2.3, '#ff5d6c', 0.07], [-31, 0, -33, 3.2, '#b98cff', -0.05], [-17.5, 0, -18, 1.1, '#ffb03a'], [23, 0, -27, 2.7, '#ff7fb0', -0.06], [32, 0, -36, 3.6, '#ff5d6c', 0.05], [18.5, 0, -15, 0.9, '#5aa9f6', 0.1], [-13, 0, -31, 1.3, '#5aa9f6', 0.1], [14, 0, -39, 1.8, '#ffb03a', -0.08]]) shroom(k, ...a); });
    p.model((k) => { for (const [x, s, c] of [[-60, 2.6, '#ffb03a'], [-46, 3.3, '#ff5d6c'], [-33, 2.3, '#ff7fb0'], [38, 2.6, '#b98cff'], [52, 3.3, '#ffb03a'], [68, 2.6, '#ff5d6c']]) shroom(k, x, near(x) - 0.6, -56, s, c, Math.sin(x) * 0.08); }, { layer: 'far', ink: 0.1 });
    p.model((k) => { for (let i = 0; i < 15; i++) { const x = -112 + i * 16 + Math.sin(i * 7) * 4; shroom(k, x, mid(x) - 0.8, -96, 3.2 + (i * 5 % 4) * 0.8, ['#ff9ec4', '#c9aaff', '#ffc98a', '#9ec6ff'][i % 4], Math.sin(i * 3) * 0.08); } }, { layer: 'city', ink: 0.14 });
    p.trees(-148.5, far, -200, 200, 26, 7, 10, ['pine', 'poplar']);
    // curly ferns, and a snail out for a very slow walk
    p.model((k) => { for (const [x, z] of [[-10, -12], [-26, -14], [11.5, -11.5], [27, -16], [-20, -11], [22, -11]]) for (const q of [-1, 0, 1]) { k.tube(0.05, 0.08, 1.5, '#3f9e62', [x + q * 0.3, 0.72, z], { turn: [0, 0, -q * 0.32], ink: false }); k.add(new THREE.TorusGeometry(0.26, 0.07, 6, 14, 5), '#4fb56f', [x + q * 0.62 + (q ? 0 : 0.24), 1.5, z], { turn: [0, 0, q] }); } }, { ink: 0.04 });
    const snail = p.model((k) => k.box(2, 0.3, 0.6, '#ffd9a8', [0.1, 0.18, 0]).ball(0.34, '#ffd9a8', [1.15, 0.55, 0]).tube(0.04, 0.04, 0.5, '#d9a066', [1.2, 1, 0.14]).tube(0.04, 0.04, 0.5, '#d9a066', [1.2, 1, -0.14]).add(new THREE.TorusGeometry(0.42, 0.3, 8, 18), '#ff8f6b', [-0.2, 0.85, 0]).ball(0.34, '#ffc06a', [-0.2, 0.85, 0.06]), { at: [-8, 0, -14] });
    p.convoy([snail], { z: -13.5, speed: 0.35, from: -42, to: 42 });
  } },

  // things that turn: a funfair with a big wheel, a carousel, striped tents and a roller coaster
  fair: { ground: 'grass', with: ['mountains', 'balloons'], build(p) {
    p.hill(-150, 9, 5, 2.2, '#bfe8d6', '#a3d6c2', '#7fb7a4', 0.55); const mid = p.hill(-110, 4, 4, 0.8, '#a6e2a2', '#86cf8d', '#5aa873', 0.45);
    p.trees(-108.5, mid, -190, 180, 46, 6, 9, ['oak', 'oak2', 'lolly', 'poplar']);
    const fl = p.floor('#8bd977', '#9fe68a', { z0: -110 }); fl.ribbon([[-60, -20], [-22, -19], [0, -21], [24, -19], [60, -21]], 1.7, '#f0dcae', -0.03); fl.ribbon([[2, -21], [6, -32], [20, -44]], 1.4, '#f0dcae', -0.031); fl.ribbon([[-3, -21], [-12, -30], [-24, -36]], 1.4, '#f0dcae', -0.031);
    p.lay();
    // the big wheel
    const R = 14, wx = 27, wy = 17, wz = -58;
    p.model((k) => { for (const z of [-1.6, 1.6]) for (const s of [-1, 1]) k.box(0.7, 18.5, 0.6, '#ffffff', [wx + s * 3.6, 8.3, wz + z], { turn: [0, 0, s * 0.4] }); k.box(12, 1, 5, '#ff8fc0', [wx, 0.4, wz]); }, { layer: 'far', ink: 0.1 });
    const wheel = p.model((k) => { for (const z of [-1, 1]) { k.add(new THREE.TorusGeometry(R, 0.28, 6, 40), '#ff5d6c', [0, 0, z]); k.add(new THREE.TorusGeometry(R * 0.55, 0.16, 5, 30), '#ffc928', [0, 0, z], { ink: false }); for (let i = 0; i < 6; i++) k.box(R * 2, 0.2, 0.2, '#ffffff', [0, 0, z], { turn: [0, 0, (i / 6) * PI], ink: false }); } k.tube(1.3, 1.3, 2.8, '#ffc928', [0, 0, 0], { turn: [PI / 2, 0, 0], sides: 18 }); }, { layer: 'far', ink: 0.1, at: [wx, wy, wz] });
    const cabins = Array.from({ length: 12 }, (_, i) => p.model((k) => k.box(2.1, 1.1, 1.7, FLAGS[i % 5], [0, -1.7, 0]).box(0.12, 1.4, 1.2, '#fff3e2', [-0.9, -0.6, 0], { ink: false }).box(0.12, 1.4, 1.2, '#fff3e2', [0.9, -0.6, 0], { ink: false }).add(prism(2.7, 0.8, 1.9), '#fffaf0', [0, 0, 0]), { layer: 'far', ink: 0.09 }));
    p.move((dt, t) => { const a = t * 0.13; wheel.rotation.z = a; cabins.forEach((c, i) => { const q = a + (i / 12) * TAU; c.position.set(wx + Math.cos(q) * R, wy + Math.sin(q) * R, wz); c.rotation.z = Math.sin(t * 1.1 + i) * 0.05; }); });
    p.glow((k) => { for (let i = 0; i < 24; i++) { const q = (i / 24) * TAU; k.ball(0.28, i % 2 ? '#ffe27a' : '#ff9fd0', [Math.cos(q) * R, Math.sin(q) * R, 1.4]); } }, { night: true, parent: wheel });
    // the roller coaster, and its train
    const track = new THREE.CatmullRomCurve3([[-104, 5], [-84, 19], [-70, 6], [-56, 23], [-42, 7], [-30, 13], [-16, 6], [0, 10], [12, 5]].map(([x, y]) => new THREE.Vector3(x, y, -84)));
    p.model((k) => { k.add(new THREE.TubeGeometry(track, 90, 0.34, 6), '#ff9d2e'); for (let i = 1; i < 26; i++) { const q = track.getPointAt(i / 26); k.box(0.34, q.y, 0.34, '#fff3e2', [q.x, q.y / 2, -84.2], { ink: false }); } }, { layer: 'far', ink: 0.1 });
    const cars = [0, 1, 2, 3].map((i) => p.model((k) => k.box(2.6, 1.4, 2, FLAGS[i], [0, 1, 0]).box(1.4, 0.6, 1.7, '#5a5470', [-0.1, 1.6, 0], { ink: false }), { layer: 'far', ink: 0.1 }));
    p.move((dt, t) => cars.forEach((c, i) => { const u = (t * 0.055 - i * 0.021 + 1) % 1, q = track.getPointAt(u), d = track.getTangentAt(u); c.position.set(q.x, q.y, -84); c.rotation.z = Math.atan2(d.y, d.x); c.visible = u > 0.01 && u < 0.99; }));
    // a carousel, tents, stalls, and bunting along the back of the field
    const cx = -23, cz = -32;
    p.model((k) => k.tube(6, 6.2, 0.7, '#ff8fc0', [cx, 0.35, cz], { sides: 26 }).tube(0.9, 0.9, 5, '#ffc928', [cx, 3, cz]));
    const turn = p.model((k) => { tent(k, 0, 5.2, 0, 6.3, 2.6, ['#ff5d6c', '#fffaf0', '#ffc928'], { n: 16, wall: 0 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a) * 4.7, z = Math.sin(a) * 4.7; k.tube(0.09, 0.09, 4.6, '#ffc928', [x, 3, z], { ink: false }); k.add(new THREE.SphereGeometry(0.6, 10, 8), ['#4a9dff', '#ffffff', '#3fd07f', '#b98cff'][i % 4], [x, 2 + 0.5 * Math.sin(i * 2), z], { turn: [0, -a - PI / 2, 0], scale: [1.5, 0.8, 0.7] }); k.ball(0.4, ['#4a9dff', '#ffffff', '#3fd07f', '#b98cff'][i % 4], [x + Math.sin(-a) * -0.95, 2.6 + 0.5 * Math.sin(i * 2), z + Math.cos(a) * 0.95]); } }, { at: [cx, 0, cz] });
    p.move((dt, t) => { turn.rotation.y = -t * 0.35; });
    p.model((k) => { tent(k, 21, 0, -29, 4.6, 3.6, ['#4a9dff', '#fffaf0', '#ffc928'], { wall: 2.6 }); tent(k, -40, 0, -46, 6.4, 5, ['#3fd07f', '#fffaf0', '#ff5d6c'], { wall: 3.4 }); tent(k, 12.5, 0, -40, 3.4, 2.8, ['#ffc928', '#fffaf0', '#ff5d6c'], { wall: 2 }); });
    flag(p, 21, 7.1, -29, 1, '#ff5d6c'); flag(p, -40, 9.3, -46, 1.4, '#ffc928');
    p.model((k) => { for (const [x, c] of [[-13.5, '#ff5d6c'], [14.5, '#4a9dff']]) { k.box(3.8, 1.3, 1.6, '#fff3e2', [x, 0.65, -13.5]); for (const s of [-1.8, 1.8]) k.box(0.16, 3, 0.16, '#fff3e2', [x + s, 1.5, -13], { ink: false }); for (let i = 0; i < 6; i++) k.box(0.72, 0.16, 2.2, i % 2 ? '#fffaf0' : c, [x - 1.8 + i * 0.72, 3, -13.2], { turn: [0.25, 0, 0], ink: false }); k.ball(0.42, '#ffc928', [x - 1, 1.7, -13.4]).ball(0.42, '#ff8fc0', [x, 1.7, -13.4]).ball(0.42, '#7bd88f', [x + 1, 1.7, -13.4]); } }, { ink: 0.05 });
    p.model((k) => { for (let i = -5; i <= 5; i++) { k.tube(0.09, 0.12, 4, '#ffffff', [i * 9, 2, -7.2]); k.ball(0.2, '#ffc928', [i * 9, 4.1, -7.2]); if (i < 5) for (let j = 1; j < 10; j++) { const u = j / 10; k.add(extrude([[-0.3, 0], [0.3, 0], [0, -0.62]], 0.01, 0.05), FLAGS[(j + i + 10) % 5], [(i + u) * 9, 3.95 - 1.5 * 4 * u * (1 - u) * 0.6, -7.2], { ink: false }); } } }, { ink: 0.04 });
  } },

  // a scrapyard full of magnets
  scrapyard: { ground: 'gravel', build(p) { yard(p, true); } },
  // everything moves: a factory with gears, chimneys and a line of crates
  factory: { ground: 'paving', build(p) { yard(p, false); } },

  volcano: { ground: 'ash', build(p) { fire(p, false); } },
  eruption: { ground: 'ash', build(p) { fire(p, true); } },

  // low gravity: the moon, with domes, a rocket and two planets in the sky
  moon: { ground: 'moon', still: true, build(p) {
    const far = p.hill(-150, 7, 6, 0.9, '#a9a2cf', '#938bbf', '#6d649c', 0.55); p.hill(-95, 3.5, 4.5, 2.3, '#beb8de', '#a8a1cd', '#7d75ab', 0.45); p.hill(-55, 1.2, 1.8, 1.2, '#d3cdea', '#bdb6da', '#8b83b6', 0.32);
    const fl = p.floor('#cdc8e6', '#d9d4ee', { n: 14 });
    for (const [x, z, r] of [[-20, -24, 4.4], [15, -18, 2.7], [-31, -40, 5], [12, -38, 4], [33, -28, 4], [-10, -14, 1.7], [-7, -44, 3]]) { fl.blob(x, z, r, r * 0.42, 0, '#eceaf8', -0.03, 0); fl.blob(x, z + 0.12, r * 0.86, r * 0.34, 0, '#9d95c4', -0.022, 0); fl.blob(x, z + 0.3, r * 0.74, r * 0.26, 0, '#b1a9d3', -0.015, 0); }
    p.lay();
    p.model((k) => { for (const [x, z, r] of [[-27, -31, 4.6], [-19, -36, 3.2], [36, -44, 4.6]]) { k.tube(r * 1.06, r * 1.12, 0.8, '#ff9d2e', [x, 0.4, z], { sides: 24 }); k.add(dome(r, 20), '#bfe9ff', [x, 0.75, z]); k.box(r * 0.55, r * 0.62, 0.4, '#8f88b8', [x, r * 0.34, z + r * 1.0]); } k.tube(0.7, 0.7, 5, '#fff3e2', [-23, 0.9, -33], { turn: [0, 0.5, PI / 2] }); });
    p.model((k) => { // the rocket
      k.tube(1.6, 1.9, 8, '#fffaf0', [0, 6.4, 0], { sides: 20 }).tube(0.02, 1.6, 3.4, '#ff5d6c', [0, 12.1, 0], { sides: 20 }).tube(1.3, 0.9, 1, '#5b5b6e', [0, 2, 0]);
      k.tube(1.96, 1.98, 0.8, '#ff5d6c', [0, 3.4, 0], { sides: 20, ink: false });
      k.add(new THREE.TorusGeometry(0.72, 0.16, 8, 20), '#ffc928', [0, 8.3, 1.62]).add(new THREE.CircleGeometry(0.68, 18), '#7cc6ee', [0, 8.3, 1.72], { ink: false });
      for (const a of [0, 1, 2]) k.add(extrude([[1.6, 4.6], [3.5, 1.2], [3.5, 0], [2.6, 0.2], [1.7, 2.4]], 0.06, 0.4), '#ff5d6c', [0, 0, 0], { turn: [0, [-0.35, PI + 0.35, PI / 2 * -1][a], 0] });
    }, { at: [24, 0, -33], ink: 0.08 });
    p.model((k) => k.box(5.4, 0.4, 4, '#8f88b8', [24, 0.2, -33]).box(0.4, 11, 0.4, '#ff9d2e', [28.4, 5.5, -34]).box(0.4, 11, 0.4, '#ff9d2e', [29.8, 5.5, -34]).box(3, 0.35, 0.5, '#ff9d2e', [27.4, 9.5, -34]), { ink: 0.06 });
    const dish = p.model((k) => k.add(new THREE.SphereGeometry(2.2, 18, 7, 0, TAU, 0, 1.1), '#fffaf0', [0, 0, 0], { turn: [-2.1, 0, 0] }).tube(0.06, 0.1, 2, '#ff5d6c', [0, 0.5, 0.75], { turn: [1, 0, 0] }), { at: [-12.5, 3.4, -30], ink: 0.06 });
    p.model((k) => k.tube(0.3, 0.8, 3, '#8f88b8', [-12.5, 1.5, -30]));
    p.move((dt, t) => { dish.rotation.y = Math.sin(t * 0.25) * 0.9; });
    const rover = p.model((k) => { k.box(2.6, 0.6, 1.5, '#fffaf0', [0, 0.95, 0]).box(1, 0.7, 1.2, '#7cc6ee', [0.5, 1.6, 0]).tube(0.05, 0.05, 1.5, '#5b5b6e', [-0.9, 2, 0], { ink: false }).ball(0.16, '#ff5d6c', [-0.9, 2.8, 0]); for (const x of [-1, 0, 1]) k.tube(0.42, 0.42, 1.9, '#5b5b6e', [x, 0.42, 0], { turn: [PI / 2, 0, 0] }); }, { at: [6, 0, -21] });
    p.convoy([rover], { z: -21.5, speed: 1.1, from: -46, to: 46 });
    p.model((k) => { for (let i = 0; i < 24; i++) { const x = (p.rnd() - 0.5) * 80, z = -11 - p.rnd() * 34, r = 0.3 + p.rnd() * 0.7; if (Math.abs(x) < 7) continue; k.add(new THREE.IcosahedronGeometry(r, 0), i % 2 ? '#b1a9d3' : '#9d95c4', [x, r * 0.5, z], { turn: [i, i * 2, 0] }); } }, { ink: 0.05 });
    p.model((k) => { for (const [x, r, h] of [[-90, 15, 20], [-58, 11, 13], [52, 13, 17], [86, 17, 22]]) k.tube(r * 0.42, r, h, '#9a92c4', [x, far(x) - 3 + h / 2 - 2, -152], { sides: 7 }); }, { layer: 'city', ink: 0.2 });
    // the sky: a ringed planet, and a green and blue one
    const sky = (g, x, y, z = -246) => { g.position.set(x, y, z); p.g.add(g); return g; }, ball = (r, stripes) => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const q = c.getContext('2d'); stripes(q); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: t, fog: false })); };
    const saturn = new THREE.Group(), body = ball(13, (q) => { ['#ffd08a', '#ffb86b', '#ffd9a0', '#ff9f5c', '#ffcf8f', '#f08d52', '#ffbf78'].forEach((c, i) => { q.fillStyle = c; q.fillRect(0, i * 37, 64, 40); }); });
    const rim = new THREE.Mesh(new THREE.CircleGeometry(13.7, 48), new THREE.MeshBasicMaterial({ color: '#5a3a6a', fog: false })); rim.position.z = -0.3;
    const band = (r0, r1, c, z) => { const back = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 60, 1, 0, PI), new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide })), front = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 60, 1, PI, PI), back.material); for (const [m, d] of [[back, -1 - z], [front, 1 + z]]) { m.scale.y = 0.24; m.position.z = d; saturn.add(m); } };
    band(16.4, 25.6, '#5a3a6a', 0); band(17, 25, '#f3dcff', 0.2); band(20, 21, '#c9a2e8', 0.4);
    saturn.add(rim, body); saturn.rotation.z = 0.28; sky(saturn, -62, 62);
    const earth = new THREE.Group(), sea = new THREE.Mesh(new THREE.CircleGeometry(8.6, 40), new THREE.MeshBasicMaterial({ color: '#4aa8f0', fog: false })), edge = new THREE.Mesh(new THREE.CircleGeometry(9.2, 40), new THREE.MeshBasicMaterial({ color: '#2b2466', fog: false }));
    edge.position.z = -0.3; earth.add(edge, sea);
    for (const [x, y, w, h, c] of [[-3.2, 2.6, 3.4, 2.4, '#5fd07a'], [2.6, -1.4, 3, 3.4, '#5fd07a'], [-3, -4, 2.4, 1.6, '#5fd07a'], [3, 5, 3.2, 0.8, '#ffffff'], [-1, 0.2, 4, 0.7, '#ffffff'], [0, -6.6, 3.4, 0.8, '#ffffff']]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.scale.set(w, h, 1); m.position.set(x, y, 0.3); earth.add(m); }
    sky(earth, 46, 80);
  } },

  // the tide: a beach and a harbour, with a lighthouse and sailing boats
  harbour: { ground: 'sand', with: ['balloons'], build(p) {
    const fl = p.flats = new Flats();
    fl.strip(-243, -15, '#4fb9e8', -0.06, 420); fl.strip(-60, -19, '#5cc6ee', -0.055, 420); fl.strip(-30, -15, '#7fd8f2', -0.05, 420);
    fl.strip(-15, -6, '#f6dd9f', -0.02, 340); fl.wavy(-15, 0.9, 0.09, '#ffffff', -0.015, 1.1); fl.wavy(-13.7, 0.7, 0.11, '#f6dd9f', -0.01, 1.6); fl.wavy(-12.6, 0.5, 0.13, '#ecca84', -0.008, 0.2);
    p.lay();
    const waves = [0, 1, 2].map((j) => p.model((k) => { for (let i = 0; i < 46; i++) { const z = -18 - Math.pow(p.rnd(), 1.4) * 150, w = 1.4 + p.rnd() * 3 - z * 0.02; k.add(new THREE.PlaneGeometry(w, 0.16 - z * 0.004), '#e4f8ff', [(p.rnd() - 0.5) * 2.6 * (30 - z), 0, z], { turn: [-PI / 2, 0, 0], ink: false }); } }, { layer: 'ground' }));
    p.move((dt, t) => waves.forEach((w, i) => { w.position.x = Math.sin(t * 0.5 + i * 2.1) * 1.6; w.position.y = -0.045 + 0.03 * Math.sin(t * 0.9 + i * 2.1); }));
    // islands
    p.model((k) => { for (const [x, z, r, h, c] of [[-86, -170, 42, 15, '#9fdcae'], [-50, -178, 26, 9, '#b0e3b4'], [78, -176, 46, 18, '#9fdcae'], [120, -168, 30, 11, '#b0e3b4']]) k.add(dome(1, 22), c, [x, -1, z], { scale: [r, h, 9] }); }, { layer: 'city', ink: 0.25 });
    // the lighthouse on its rock
    const lx = 26, lz = -46;
    p.model((k) => { for (const [x, z, r] of [[0, 0, 4], [-4, 1, 2.4], [4, 0.6, 2.8], [1.6, 3, 1.9], [-2, 3.2, 1.6]]) k.add(new THREE.IcosahedronGeometry(r, 1), '#a59cb5', [lx + x, -0.4, lz + z], { scale: [1, 0.62, 1] }); for (let i = 0; i < 5; i++) k.tube(1.75 - i * 0.17, 1.92 - i * 0.17, 2.5, i % 2 ? '#fffaf0' : '#ff5d6c', [lx, 3 + i * 2.5, lz], { sides: 20 }); k.tube(1.75, 1.75, 0.3, '#5a5470', [lx, 14.5, lz], { sides: 20 }).tube(0.85, 0.85, 1.7, '#ffe27a', [lx, 15.5, lz]).tube(0.02, 1.35, 1.2, '#ff5d6c', [lx, 17, lz]); k.box(1, 1.5, 0.3, '#8a5a2e', [lx, 2.6, lz + 1.85]); }, { ink: 0.08 });
    const beam = new THREE.Group(); beam.position.set(lx, 15.5, lz); p.g.add(beam);
    for (const s of [0, PI]) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 24, 16, 1, true).translate(0, -12, 0).rotateZ(PI / 2 + s), p.b.beamMat); beam.add(c); }
    p.move((dt, t) => { beam.rotation.y = t * 0.6; });
    // boats: sails up, bobbing along
    const boat = (s, hull, sail, x) => p.model((k) => { k.add(extrude([[-2.6, 1], [2.9, 1], [2, 0], [-2, 0]], 0.08, 1.7), hull).box(5.1, 0.24, 1.8, '#fffaf0', [0.1, 1.05, 0]).tube(0.09, 0.11, 6.4, '#a0612e', [0, 4, 0]); k.add(extrude([[0.2, 1.8], [2.7, 1.8], [0.2, 7]], 0.03, 0.12), sail[0]).add(extrude([[-0.2, 1.8], [-2.1, 1.8], [-0.2, 6.2]], 0.03, 0.12), sail[1]); }, { at: [x, 0, 0], scale: s, ink: 0.09 });
    p.convoy([boat(1, '#ff5d6c', ['#ffffff', '#ffc928'], -34)], { z: -34, y: -0.35, speed: 1.1, bob: 0.16, from: -60, to: 60 });
    p.convoy([boat(1.5, '#4a9dff', ['#ff8fc0', '#ffffff'], 20), boat(1.4, '#3fd07f', ['#ffffff', '#ff9d2e'], -58)], { z: -72, y: -0.5, speed: -0.9, bob: 0.2, from: -90, to: 90 });
    p.convoy([boat(2.2, '#ffc928', ['#ffffff', '#ffffff'], -10), boat(2, '#b98cff', ['#ffc928', '#ffffff'], 70)], { z: -122, y: -0.6, speed: 1.2, bob: 0.3, from: -120, to: 120 });
    // a jetty, palms, a parasol and a beach ball
    p.model((k) => { for (let i = 0; i < 9; i++) k.box(2.6, 0.2, 1.5, i % 2 ? '#c48d55' : '#b57d46', [-20, 0.9, -13 - i * 1.7]); for (let i = 0; i < 5; i++) for (const s of [-1.2, 1.2]) k.tube(0.16, 0.16, 1.9, '#8a5a2e', [-20 + s, 0.55, -13 - i * 3.4]); });
    p.model((k) => { palm(k, -28, -12, 1.5); palm(k, -31.5, -10.5, 1.15, -0.12); palm(k, 21, -11.5, 1.35, -0.14); palm(k, 30, -10, 1.6, 0.1); }, { ink: 0.05 });
    p.model((k) => { k.tube(0.06, 0.06, 2.8, '#fffaf0', [13.2, 1.4, -10.4], { ink: false }); for (let i = 0; i < 10; i++) k.add(wedge(0.02, 1.9, 0.9, 10, i), i % 2 ? '#fffaf0' : '#ff5d6c', [13.2, 2.75, -10.4], { ink: false }); k.box(2.6, 0.06, 1.2, '#4a9dff', [14.4, 0.05, -9]).box(0.4, 0.07, 1.2, '#ffffff', [13.8, 0.06, -9], { ink: false }); k.ball(0.55, '#ffffff', [-11.5, 0.5, -9.6]).add(new THREE.TorusGeometry(0.5, 0.12, 6, 18), '#ff5d6c', [-11.5, 0.5, -9.6], { turn: [0, 0.4, 0], ink: false }).add(new THREE.TorusGeometry(0.5, 0.12, 6, 18), '#4a9dff', [-11.5, 0.5, -9.6], { turn: [0, 1.7, 0], ink: false }); }, { ink: 0.04 });
  } },

  // an old castle on a hill, with banners, and a village at its foot
  castle: { ground: 'grass', with: ['mountains'], build(p) {
    p.hill(-150, 10, 6, 1.9, '#bfe3cf', '#a2d0bb', '#7bb09c', 0.55); const mid = p.hill(-104, (x) => 4 + 9 * Math.exp(-(((x - 10) / 38) ** 2)) + Math.sin(x / 13) * 0.8, 0, 0, '#a8dd97', '#88c97f', '#5a9e65', 0.45), near = p.hill(-55, 1.8, 2.6, 2.4, '#9bd981', '#7dc56a', '#519450', 0.32);
    p.floor('#89d06b', '#9cdd7e').ribbon([[-8, -7], [-14, -16], [-4, -28], [8, -40], [6, -56]], 1.3, '#e6d3a3', -0.03); p.lay();
    const S = '#d5cfe2', S2 = '#bcb4d0', y0 = 11.4, z = -104;
    p.model((k) => {
      const crown = (x, y, w, d, zz) => { for (let i = 0; i <= Math.round(w / 1.7); i++) if (i % 2 === 0) k.box(1.1, 1.2, d, S, [x - w / 2 + (i * w) / Math.round(w / 1.7), y + 0.6, zz]); };
      const tower = (x, h, r, roof, zz = z) => { k.tube(r, r * 1.08, h, S, [x, y0 + h / 2 - 2, zz], { sides: 16 }).tube(r * 1.22, r * 1.1, 1.3, S2, [x, y0 + h - 2, zz], { sides: 16 }).tube(0.02, r * 1.4, r * 2.3, roof, [x, y0 + h - 1.3 + r * 1.15, zz], { sides: 16 }); for (let i = 0; i < Math.floor(h / 7); i++) k.box(0.7, 1.7, 0.3, '#6a6090', [x + (i % 2 ? 0.5 : -0.5), y0 + h - 6 - i * 5.4, zz + r + 0.04], { ink: false }); };
      k.box(46, 9, 5, S, [10, y0 + 2.5, z]); crown(10, y0 + 7, 46, 5, z);
      k.box(20, 18, 8, S, [12, y0 + 8, z - 4]); crown(12, y0 + 17, 20, 8, z - 4);
      tower(-13, 18, 3.2, '#4a9dff'); tower(33, 18, 3.2, '#4a9dff'); tower(1.5, 27, 3, '#ff5d6c', z - 3); tower(22.5, 31, 3.4, '#ff5d6c', z - 3); tower(12, 37, 2.6, '#b98cff', z - 7);
      k.add(dome(3, 16), '#7a5a48', [10, y0 + 1.4, z + 2.4], { scale: [1, 1.1, 0.2] }).box(6, 3.6, 0.7, '#7a5a48', [10, y0 - 0.3, z + 2.5]);
      for (const [x, c] of [[4, '#ff5d6c'], [16, '#ff5d6c'], [-4, '#4a9dff'], [24, '#4a9dff']]) k.add(extrude([[-1, 0], [1, 0], [1, -4.6], [0, -3.7], [-1, -4.6]], 0.02, 0.1), c, [x, y0 + 5.6, z + 2.7]).add(new THREE.CircleGeometry(0.55, 16), '#ffe27a', [x, y0 + 4, z + 2.86], { ink: false });
    }, { layer: 'far', ink: 0.14 });
    p.glow((k) => { for (const [x, y, zz] of [[8, 12, 0.1], [12, 12, 0.1], [16, 12, 0.1], [8, 8, 2.6], [14, 8, 2.6]]) k.box(0.9, 1.8, 0.2, '#ffdf7a', [x, y0 + y - 4, z + zz + 0.1]); }, { night: true });
    for (const [x, h, zz, c] of [[-13, 25, 0, '#ffc928'], [33, 25, 0, '#ffc928'], [1.5, 33.5, -3, '#ffc928'], [22.5, 38, -3, '#ffc928'], [12, 42.5, -7, '#ff5d6c']]) flag(p, x, y0 + h - 0.6, z + zz, 2.4, c, 'far');
    p.trees(-102.5, mid, -170, -18, 30, 6, 9, ['oak', 'pine', 'oak2']); p.trees(-102.5, mid, 42, 170, 26, 6, 9, ['oak', 'pine', 'oak2']); p.trees(-53.5, near, -130, 120, 24, 3.8, 5.4, ['oak', 'birch', 'poplar'], { floor: 0 });
    const homes = [[-31, -42, 6, 3.4, '#ff8f6b'], [-22.5, -46, 5, 3, '#e0605a'], [-37, -32, 5.4, 3.2, '#d9833f'], [25, -43, 6, 3.4, '#e0605a'], [33, -36, 5.4, 3.2, '#ff8f6b'], [18.5, -48, 4.6, 2.8, '#d9833f']];
    p.model((k) => { for (const [x, zz, w, h, r] of homes) { house(k, x, 0, zz, w, h, '#fff3dc', r); for (const s of [-1, 1]) k.box(0.18, h, 0.1, '#a0612e', [x + s * w * 0.46, h / 2, zz + w * 0.4 + 0.02], { ink: false }); k.box(w, 0.18, 0.1, '#a0612e', [x, h * 0.98, zz + w * 0.4 + 0.02], { ink: false }).box(0.7, 1.8, 0.7, '#b9b3c4', [x + w * 0.3, h + w * 0.32, zz - 0.4]); } });
    p.glow((k) => { for (const [x, zz, w, h] of homes) houseLight(k, x, 0, zz, w, h); }, { night: true });
    p.smoke(-29.2, 6.4, -42.4, 0.8, { rise: 6 }); p.smoke(26.8, 6.4, -43.4, 0.8, { rise: 6 });
    // a well, and shields along the fence
    p.model((k) => { k.tube(1.2, 1.3, 1.2, '#b9b3c4', [-14, 0.6, -12.5]).tube(0.95, 0.95, 0.1, '#5a88b8', [-14, 1.18, -12.5], { ink: false }); for (const s of [-1, 1]) k.box(0.18, 2.6, 0.18, '#a0612e', [-14 + s * 1.05, 1.9, -12.5]); k.add(prism(3.2, 1.1, 2.2), '#ff8f6b', [-14, 3, -12.5]); for (const [x, c] of [[12, '#ff5d6c'], [15, '#4a9dff'], [18, '#ffc928']]) k.box(0.2, 1.8, 0.2, '#a0612e', [x, 0.9, -10.6]).add(extrude([[-0.7, 0.6], [0.7, 0.6], [0.7, -0.2], [0, -1], [-0.7, -0.2]], 0.05, 0.16), c, [x, 1.9, -10.4]).box(0.18, 1.3, 0.2, '#fffaf0', [x, 1.8, -10.34], { ink: false }); }, { ink: 0.05 });
  } },

  // a frozen lake between snowy peaks, with log cabins and an igloo
  snow: { ground: 'snow', build(p) {
    p.model((k) => { for (const [x, r, h, t] of [[-120, 40, 58, 0.2], [-78, 34, 46, 0.9], [-34, 40, 64, 0.5], [16, 32, 44, 0.1], [58, 42, 66, 0.7], [104, 36, 50, 0.3], [146, 40, 60, 1]]) peak(k, x, -205 + (x % 3) * 4, r, h, '#93aede', '#ffffff', { cap: 0.44, turn: t }); }, { layer: 'city', ink: 0.3 });
    const far = p.hill(-150, 9, 6, 1.2, '#e2effb', '#c9ddf2', '#94b0d6', 0.55), mid = p.hill(-95, 5, 4.5, 2.7, '#eff7ff', '#d6e7f7', '#9fbbdc', 0.45), near = p.hill(-55, 1.7, 2.4, 0.3, '#ffffff', '#e2effb', '#a9c4e2', 0.32);
    const fl = p.floor('#f2f9ff', '#ffffff'); fl.blob(3, -25, 24, 8, 1, '#c6def0', -0.03); fl.blob(3, -25, 23, 7.3, 1, '#a4d6f2', -0.02); fl.blob(2, -25.6, 20.5, 5.9, 1, '#b9e3f8', -0.015);
    for (const [x, z, w] of [[-10, -27, 4], [-5, -22, 3], [8, -28, 5], [14, -23, 3.4], [2, -25, 2.6], [-14, -24, 2]]) fl.blob(x, z, w, 0.12, 0, '#f0fbff', -0.008, 0); fl.patch([[-1, -23.6], [2.4, -24.1], [3.2, -25.6], [5.8, -26], [3, -25.9], [2, -24.5]], '#7fb9dc', -0.006);
    p.lay();
    p.trees(-148.5, far, -230, 200, 56, 7, 11, ['pine']); p.trees(-93.5, mid, -180, 160, 52, 6, 10, ['pine']); p.trees(-53.5, near, -130, -10, 15, 4, 6.4, ['pine'], { floor: 0 }); p.trees(-53.5, near, 14, 130, 14, 4, 6.4, ['pine'], { floor: 0 });
    p.trees(-37, () => 0, -60, -30, 5, 5, 7.4, ['pine'], { near: true }); p.trees(-36, () => 0, 31, 62, 5, 5, 7.4, ['pine'], { near: true });
    const cabins = [[-26, -34, 6.6, 3.2], [27, -38, 7, 3.4], [-37, -46, 6, 3]];
    p.model((k) => { for (const [x, z, w, h] of cabins) { for (let i = 0; i < 6; i++) k.tube(h / 12, h / 12, w, i % 2 ? '#b57d46' : '#a56d3a', [x, h * (i + 0.5) / 6, z + w * 0.38], { turn: [0, 0, PI / 2], sides: 8, ink: false }); k.box(w * 0.98, h, w * 0.72, '#9a6434', [x, h / 2, z]); k.add(prism(w * 1.26, w * 0.44, w * 0.95), '#ffffff', [x, h - 0.05, z]).add(prism(w * 0.98, w * 0.34, w * 0.97), '#b57d46', [x, h, z], { ink: false }).box(w * 0.19, h * 0.62, 0.3, '#ff5d6c', [x - w * 0.2, h * 0.31, z + w * 0.42]).box(w * 0.22, h * 0.34, 0.3, '#ffe9a8', [x + w * 0.2, h * 0.55, z + w * 0.42]).box(0.9, 2, 0.9, '#b9b3c4', [x + w * 0.3, h + w * 0.36, z - 0.6]).box(1.1, 0.3, 1.1, '#ffffff', [x + w * 0.3, h + w * 0.36 + 1.1, z - 0.6]); } });
    p.smoke(-24, 7.6, -34.6, 0.85, { rise: 7 }); p.smoke(29.1, 8, -38.6, 0.85, { rise: 7 });
    p.model((k) => { k.add(dome(2.6, 18), '#e8f5ff', [18.5, -0.1, -16]); for (let i = 1; i < 4; i++) k.add(new THREE.TorusGeometry(2.62 * Math.cos(i * 0.36), 0.05, 5, 30), '#a9cbe8', [18.5, 2.6 * Math.sin(i * 0.36) - 0.1, -16], { turn: [PI / 2, 0, 0], ink: false }); k.tube(1.05, 1.05, 1.6, '#e8f5ff', [18.5, 0.3, -13.4], { turn: [PI / 2, 0, 0] }).tube(0.75, 0.75, 1.66, '#5a78a8', [18.5, 0.3, -13.38], { turn: [PI / 2, 0, 0], ink: false }); });
    p.model((k) => { const x = -14, z = -12; for (const s of [-0.5, 0.5]) k.box(3, 0.12, 0.14, '#ff5d6c', [x, 0.12, z + s]).add(new THREE.TorusGeometry(0.4, 0.07, 6, 10, PI / 2), '#ff5d6c', [x + 1.5, 0.52, z + s], { turn: [0, 0, -PI / 2] }); for (let i = 0; i < 4; i++) k.box(2.8, 0.12, 0.26, '#d9a066', [x, 0.6, z - 0.48 + i * 0.32]); k.box(1, 0.8, 0.8, '#4a9dff', [x - 0.4, 1.05, z]).box(1.02, 0.82, 0.16, '#ffc928', [x - 0.4, 1.05, z], { ink: false }); for (let i = 0; i < 7; i++) k.ball(0.7 + p.rnd() * 0.7, '#ffffff', [(i % 2 ? 1 : -1) * (9 + i * 3.6), 0, -8.4 - p.rnd() * 2], { scale: [1.6, 0.6, 1] }); }, { ink: 0.05 });
  } },

  // a mountain side that climbs to the right, with chalets, and a cable car going up
  alps: { ground: 'grass', with: ['balloons'], build(p) {
    p.model((k) => { for (const [x, r, h, t] of [[-126, 38, 40, 0.3], [-82, 36, 46, 0.8], [-36, 38, 56, 0.2], [16, 42, 68, 0.6], [68, 46, 82, 0.1], [122, 48, 92, 0.9]]) peak(k, x, -205 + (x % 4) * 3, r, h, '#9fb0d8', '#ffffff', { cap: 0.36, turn: t }); }, { layer: 'city', ink: 0.3 });
    const slope = (b, k, a, s) => (x) => b + k * (x + 60) + a * Math.sin(x / 17 + s);
    const far = p.hill(-150, slope(4, 0.13, 2.4, 1), 0, 0, '#aee0a8', '#90cd92', '#62a673', 0.55), mid = p.hill(-95, slope(1.6, 0.115, 1.6, 2.4), 0, 0, '#a4e08e', '#83cb76', '#55995a', 0.45), near = p.hill(-55, slope(0.2, 0.062, 0.7, 0.2), 0, 0, '#9ade79', '#7bc863', '#4f974a', 0.32);
    p.floor('#88d568', '#9be27b').ribbon([[-24, -7], [-12, -14], [-22, -24], [-6, -34], [-16, -46], [-10, -56]], 1.1, '#ead9ab', -0.03); p.lay();
    p.trees(-148.5, far, -230, 200, 52, 6, 9, ['pine']); p.trees(-93.5, mid, -170, 150, 36, 5.4, 8.4, ['pine', 'pine', 'poplar']); p.trees(-53.5, near, -120, 120, 18, 3.6, 5.6, ['pine', 'birch'], { floor: 0 });
    const homes = [[-28, 0, -38, 7, 3.4], [25, 0, -36, 7.4, 3.6], [36, near(36) - 0.6, -56, 7, 3.4], [-46, near(-46) - 0.3, -56, 7, 3.4], [22, mid(22) - 1, -96, 9, 4.4], [62, mid(62) - 1, -96, 9, 4.4]];
    for (const [layer, list, ink] of [['props', homes.slice(0, 2), 0.07], ['far', homes.slice(2), 0.1]]) p.model((k) => { for (const [x, y, z, w, h] of list) { house(k, x, y, z, w, h, '#fff3dc', '#a0612e', { peakH: w * 0.34 }); k.box(w * 0.98, h * 0.42, w * 0.82, '#c48d55', [x, y + h * 0.8, z]).box(w * 1.08, 0.24, 1.5, '#8a5a2e', [x, y + h * 0.58, z + w * 0.44]); for (let i = 0; i < 5; i++) k.ball(0.3, ['#ff5d6c', '#ff8fc0'][i % 2], [x - w * 0.42 + i * w * 0.21, y + h * 0.7, z + w * 0.53], { ink: false }); } }, { layer, ink });
    p.glow((k) => { for (const [x, y, z, w, h] of homes) houseLight(k, x, y - h * 0.24, z, w, h); }, { night: true });
    p.smoke(-26, 6.6, -38, 0.8, { rise: 6 });
    // the cable car: a line up the mountain, on pylons
    const at = (x) => mid(x) + 13 + x * 0.05, Z = -92;
    p.model((k) => { for (const x of [-62, -22, 20, 62]) { const y = mid(x) - 1; k.box(0.9, at(x) - y, 0.9, '#8a93ad', [x, (at(x) + y) / 2, Z]).box(5, 0.6, 0.8, '#8a93ad', [x, at(x) + 0.2, Z]); } for (let x = -100; x < 100; x += 4) k.box(4.1, 0.14, 0.14, '#5a5480', [x + 2, (at(x) + at(x + 4)) / 2, Z + 0.2], { turn: [0, 0, Math.atan2(at(x + 4) - at(x), 4)], ink: false }); }, { layer: 'far', ink: 0.1 });
    const cars = ['#ff5d6c', '#ffc928', '#4a9dff'].map((c) => p.model((k) => k.box(0.24, 2.4, 0.24, '#5a5480', [0, -1.2, 0]).box(4.2, 3, 2.6, c, [0, -3.8, 0]).box(3.6, 1.2, 2.7, '#dff4ff', [0, -3.5, 0], { ink: false }).box(4.4, 0.3, 2.8, '#fffaf0', [0, -2.2, 0]), { layer: 'far', ink: 0.1 }));
    p.move((dt, t) => cars.forEach((c, i) => { const x = ((t * 2.4 + i * 66) % 198) - 99; c.position.set(x, at(x), Z + 0.4); c.rotation.z = Math.sin(t * 0.9 + i) * 0.04; }));
    p.model((k) => { for (let i = 0; i < 40; i++) k.box(0.2, 1.2, 0.2, '#c48d55', [-78 + i * 4, 0.6, -7]).box(4, 0.16, 0.14, '#d9a066', [-76 + i * 4, 0.9, -7]).box(4, 0.16, 0.14, '#d9a066', [-76 + i * 4, 0.45, -7]); for (const [x, z] of [[-13, -11], [14, -12], [17.5, -10.5], [-19, -13]]) k.add(new THREE.IcosahedronGeometry(1, 0), '#b9b3c4', [x, 0.35, z], { scale: [1.2, 0.8, 0.9] }); }, { ink: 0.04 });
  } },

  // where the earth shook before: the columns of an old temple, some of them down
  ruins: { ground: 'dry', with: ['balloons'], build(p) {
    p.hill(-150, 10, 6, 0.2, '#d9dcae', '#c4c99a', '#96a077', 0.55); const mid = p.hill(-95, 5, 5, 1.8, '#d3da94', '#bbc67d', '#8a975a', 0.45), near = p.hill(-55, 1.7, 2.2, 3, '#cdd985', '#b4c46d', '#83934d', 0.32);
    const fl = p.floor('#d3cf7f', '#e0dc93'); fl.ribbon([[0, -7], [-3, -16], [2, -30], [0, -44]], 1.8, '#efe0b4', -0.03);
    for (const pts of [[[-24, -9], [-20.5, -11.6], [-21.4, -13.4], [-16, -17.5], [-17.6, -19], [-13, -23]], [[12, -9], [15, -12.4], [13.6, -14], [19, -18], [18, -20.4], [23, -25]]]) fl.crack(pts, 0.42, '#6d5a3a', -0.02);
    p.lay();
    const W = '#fff6e2', D = '#e2d3b4';
    const column = (k, x, y, z, h, r = 0.75, whole = true) => { k.box(r * 2.9, 0.5, r * 2.9, D, [x, y + 0.25, z]).tube(r * 0.9, r, h, W, [x, y + 0.5 + h / 2, z], { sides: 12 }); for (const a of [-0.7, 0, 0.7]) k.box(0.1, h * 0.96, 0.08, D, [x + Math.sin(a) * r * 0.98, y + 0.5 + h / 2, z + Math.cos(a) * r * 0.96], { ink: false }); if (whole) k.tube(r * 1.3, r * 0.95, 0.4, D, [x, y + h + 0.7, z]).box(r * 2.8, 0.4, r * 2.8, W, [x, y + h + 1.1, z]); };
    p.model((k) => { // the temple, up on the near hill's shoulder
      const x0 = 24, z = -47, y = 1.5; for (let i = 0; i < 3; i++) k.box(23 - i * 1.6, 0.55, 12 - i * 1.4, i % 2 ? D : W, [x0, i * 0.55 + 0.2, z]);
      for (let i = 0; i < 6; i++) column(k, x0 - 8.6 + i * 3.44, y, z + 3.4, i === 5 ? 3.4 : 7.6, 0.72, i !== 5);
      for (let i = 0; i < 5; i++) column(k, x0 - 8.6 + i * 3.44, y, z - 3, 7.6, 0.72);
      k.box(15.4, 1.2, 9, W, [x0 - 1.8, y + 9.4, z]).add(prism(15.8, 3.4, 9, 0.5), D, [x0 - 1.8, y + 10, z]).add(prism(11, 2.1, 9.2, 0.5), '#ffcf8f', [x0 - 1.8, y + 10.4, z], { ink: false });
      k.box(5, 1.1, 1.6, W, [x0 + 9.8, 1.2, z + 6.8], { turn: [0, 0.4, 0.5] });
    });
    p.model((k) => { // near: broken columns, and one lying in pieces
      column(k, -27, 0, -30, 6.4, 0.95); column(k, -22, 0, -31, 3.2, 0.95, false); column(k, -32, 0, -31, 6.4, 0.95); k.box(8, 1, 2.8, W, [-29.5, 8.2, -30.6]);
      column(k, -17, 0, -27, 1.6, 0.95, false); for (let i = 0; i < 4; i++) k.tube(0.95, 0.95, 1.7, i % 2 ? '#f3e8cf' : W, [-15.5 + i * 2.3, 0.95 - i * 0.02, -13.6 + Math.sin(i * 2) * 0.5], { turn: [PI / 2, 0.2 * (i - 1), PI / 2], sides: 12 });
      column(k, 16.5, 0, -15.5, 2.6, 0.8, false); k.box(2, 0.7, 1.6, W, [19, 0.35, -13.5], { turn: [0, 0.5, 0.1] }).box(1.2, 0.6, 1.2, D, [13.4, 0.3, -12.6], { turn: [0, 0.2, 0] });
    });
    p.model((k) => { for (let i = 0; i < 9; i++) { const x = -110 + i * 13, y = mid(x) - 2; k.box(3, 17 - y, 3, '#efe3c4', [x, (17 + y) / 2, -100]); if (i < 7) k.box(13.6, 2.2, 3.4, '#f7edd4', [x + 6.5, 17.6, -100]).add(new THREE.TorusGeometry(5, 0.9, 6, 14, PI), '#efe3c4', [x + 6.5, 12.2, -100]); } }, { layer: 'far', ink: 0.13 });
    p.trees(-93.5, mid, -170, 160, 40, 6, 9.5, ['poplar', 'poplar', 'oak']); p.trees(-53.5, near, -120, 120, 20, 4.2, 6.2, ['poplar', 'birch'], { floor: 0 }); p.trees(-26, () => 0, -52, -36, 3, 5, 6.6, ['poplar', 'oak'], { near: true }); p.trees(-27, () => 0, 34, 54, 4, 5, 6.6, ['poplar', 'oak'], { near: true });
  } },

  // up on the roofs: tower blocks all round, water tanks, a street far below
  downtown: { ground: 'paving', with: ['city', 'balloons'], build(p) { town(p, false); } },
  // the last job: Claw Inc.'s own tower, with a claw on top and searchlights
  headquarters: { ground: 'paving', with: ['city'], build(p) { town(p, true); } },

  // where meteors come down: dunes, craters, pyramids and an observatory
  desert: { ground: 'sand', build(p) {
    const far = p.hill(-150, 9, 8, 1.7, '#f6d59a', '#e8bd7c', '#c08f5a', 0.55); p.hill(-95, 5, 6, 0.6, '#fadf9f', '#edc881', '#c4995c', 0.45); p.hill(-55, 1.6, 2.6, 2.2, '#fde8ad', '#f3d38d', '#cba564', 0.32);
    const fl = p.floor('#f7dc98', '#fde8b2');
    for (const [x, z, r] of [[-18, -22, 5.2], [19, -32, 5.6], [15, -14.5, 2.4], [-30, -38, 4.4], [4, -40, 4]]) { fl.blob(x, z, r, r * 0.42, 1, '#fdeec4', -0.03, 0.5); fl.blob(x, z + 0.1, r * 0.8, r * 0.31, 1, '#c99a5c', -0.022, 0.5); fl.blob(x, z + 0.3, r * 0.62, r * 0.21, 1, '#a97a48', -0.015, 0.5); }
    p.lay();
    p.model((k) => { for (const [x, r, h] of [[-62, 30, 34], [-22, 20, 22], [62, 34, 40]]) { k.tube(0, r, h, '#f0c983', [x, far(x) - 6 + h / 2, -170], { sides: 4, turn: [0, 0.5, 0] }); k.tube(0, r * 0.2, h * 0.2, '#ffe9b0', [x, far(x) - 6 + h * 0.905, -169.8], { sides: 4, turn: [0, 0.5, 0], ink: false }); } }, { layer: 'city', ink: 0.24 });
    p.model((k) => { cactus(k, -25, -27, 1.5); cactus(k, -12.5, -13, 0.8); cactus(k, 26, -22, 1.4); cactus(k, 32, -44, 1.9); cactus(k, -36, -44, 1.8); });
    // meteors that already landed, still smoking
    const rock = (k, x, y, z, r) => { k.add(new THREE.IcosahedronGeometry(r, 1), '#6b5560', [x, y, z], { scale: [1, 0.9, 1] }); for (const [a, b] of [[0.3, 0.4], [-0.7, 0.2], [0.1, -0.3]]) k.add(new THREE.SphereGeometry(r * 0.24, 8, 6), '#4a3a46', [x + Math.sin(a) * r * 0.85, y + Math.sin(b) * r * 0.75, z + r * 0.72], { scale: [1, 1, 0.4], ink: false }); };
    p.model((k) => { rock(k, -18, 0.8, -22, 1.8); rock(k, 19, 0.9, -32, 2); rock(k, 15, 0.4, -14.5, 0.8); rock(k, -30, 0.6, -38, 1.5); });
    p.glow((k) => { for (const [x, z, r] of [[-18, -21.4, 2.1], [19, -31.3, 2.3], [15, -14.2, 1], [-30, -37.6, 1.7]]) k.add(new THREE.CircleGeometry(r, 20), '#ff8a3c', [x, 0.005, z], { turn: [-PI / 2, 0, 0], scale: [1, 0.42, 1], ink: false }); });
    p.smoke(-18, 2.4, -22, 0.9, { color: '#8d7a8a', rise: 7, layer: 'props' }); p.smoke(19, 2.6, -32, 1, { color: '#8d7a8a', rise: 8, layer: 'props' });
    // the observatory: its dome turns to follow the sky
    p.model((k) => k.tube(4, 4.3, 5, '#fffaf0', [32, 2.5, -48], { sides: 24 }).box(1.4, 2.4, 0.4, '#8a5a2e', [32, 1.2, -43.8]).tube(4.2, 4.2, 0.5, '#4a9dff', [32, 5, -48], { sides: 24 }));
    const top = p.model((k) => k.add(dome(4, 22), '#cfd6e6', [0, 0, 0]).box(1.4, 3.6, 4.2, '#4a4660', [0, 1.7, 2.1], { turn: [-0.55, 0, 0], ink: false }).tube(0.75, 0.95, 6, '#ffc928', [0, 3.2, 2.6], { turn: [0.85, 0, 0] }), { at: [32, 5.2, -48] });
    p.move((dt, t) => { top.rotation.y = -0.5 + Math.sin(t * 0.18) * 0.6; });
  } },

  // red rock towers, an arch and a wooden railway bridge
  canyon: { ground: 'red', with: ['balloons'], build(p) {
    const L = ['#ea9358', '#d97b45', '#f0a468', '#cf6f3d', '#f4b37a'];
    const mesa = (k, x, y, z, r, h, n = 4, squash = 0.7) => { for (let i = 0; i < n; i++) { const q = r * (1.18 - 0.13 * i + (i % 2 ? 0.06 : 0)); k.tube(q * 0.95, q, h / n, L[(i + Math.abs(Math.round(x))) % 5], [x, y + (i + 0.5) * (h / n), z], { sides: 9, turn: [0, i * 0.35 + x, 0], scale: [1, 1, squash] }); } };
    p.model((k) => { for (const [x, r, h] of [[-118, 26, 34], [-76, 18, 44], [-40, 11, 28], [40, 13, 32], [78, 22, 46], [122, 24, 36]]) mesa(k, x, -2, -178, r, h, 5); }, { layer: 'city', ink: 0.26 });
    p.hill(-150, 6, 5, 1, '#f2b27c', '#e09a62', '#b06f42', 0.55); const mid = p.hill(-95, 3, 4, 2.2, '#f0a76c', '#db8c52', '#a96238', 0.45); p.hill(-52, 1, 1.4, 0.5, '#f4b27a', '#e4975e', '#b27044', 0.32);
    p.model((k) => { mesa(k, -52, mid(-52) - 3, -97, 11, 26, 5); mesa(k, -33, mid(-33) - 3, -99, 6, 15, 4); mesa(k, 50, mid(50) - 3, -97, 12, 24, 5); mesa(k, 71, mid(71) - 3, -98, 9, 32, 5); }, { layer: 'far', ink: 0.15 });
    const fl = p.floor('#eda066', '#f6b57e'); fl.ribbon([[-60, -34], [-30, -30], [-8, -34], [14, -29], [40, -33], [70, -30]], 2.4, '#5fc3dc', -0.03); fl.ribbon([[-60, -34], [-30, -30], [-8, -34], [14, -29], [40, -33], [70, -30]], 1.7, '#86daea', -0.02);
    p.lay();
    // the railway bridge across the valley, and the train on it
    const by = 11.5, bz = -66;
    p.model((k) => { k.box(280, 0.7, 2.6, '#a0612e', [0, by, bz]); for (const s of [-1.2, 1.2]) k.box(280, 0.16, 0.14, '#d9d3dc', [0, by + 0.45, bz + s], { ink: false }); for (let i = -17; i <= 17; i++) { const x = i * 7; k.box(0.5, by, 0.5, '#b57d46', [x, by / 2, bz + 1]); if (i < 17) for (const s of [-1, 1]) k.box(0.26, 8.6, 0.24, '#c48d55', [x + 3.5, by - 3.6, bz + 1], { turn: [0, 0, s * 0.8], ink: false }); if (i < 17) k.box(7, 0.34, 0.4, '#b57d46', [x + 3.5, by - 6.8, bz + 1]); } }, { layer: 'far', ink: 0.09 });
    const engine = p.model((k) => { k.tube(1, 1, 4, '#3f8f5f', [0.6, 1.9, 0], { turn: [0, 0, PI / 2] }).box(2, 2.8, 2.3, '#ff5d6c', [-2, 2.2, 0]).box(2.5, 0.3, 2.7, '#ffc928', [-2, 3.7, 0]).box(1.1, 0.9, 2.36, '#dff4ff', [-2, 2.8, 0], { ink: false }).tube(0.6, 0.3, 1.2, '#4a4660', [1.7, 3.2, 0]).ball(0.4, '#ffc928', [0.4, 2.9, 0]).box(5.4, 0.5, 2.2, '#4a4660', [0, 0.85, 0]); for (const x of [-1.9, -0.4, 1.1, 2]) k.tube(0.55, 0.55, 2.4, '#ffc928', [x, 0.55, 0], { turn: [PI / 2, 0, 0] }); }, { layer: 'far', ink: 0.09 });
    const wagons = ['#4a9dff', '#ffc928', '#3fd07f'].map((c, i) => p.model((k) => { k.box(4.6, 1.5, 2.2, c, [0, 1.6, 0]); for (const x of [-1.5, 1.5]) k.tube(0.45, 0.45, 2.3, '#4a4660', [x, 0.5, 0], { turn: [PI / 2, 0, 0] }); [() => k.box(1.6, 1.6, 1.6, '#d9a066', [-1, 3.1, 0]).box(1.4, 1.4, 1.4, '#b9b3c4', [1, 3, 0]), () => k.tube(0.6, 0.6, 4, '#c48d55', [0, 2.9, 0], { turn: [0, 0, PI / 2] }), () => k.ball(0.9, '#ff8fc0', [-0.9, 2.9, 0]).ball(0.9, '#b98cff', [1, 2.9, 0])][i](); }, { layer: 'far', ink: 0.09 }));
    const puffs = [0, 1, 2, 3].map(() => p.model((k) => k.ball(0.8, '#ffffff').ball(0.55, '#ffffff', [0.7, -0.1, 0]), { layer: 'cloud', ink: 0.08 }));
    p.move((dt, t) => { const x = ((t * 5) % 230) - 105; engine.position.set(x, by + 0.35, bz); wagons.forEach((w, i) => w.position.set(x - 6 - i * 5.2, by + 0.35, bz)); puffs.forEach((q, i) => { const u = (t * 0.7 + i / 4) % 1; q.position.set(x + 1.7 - u * 7, by + 4.6 + u * 3.2, bz); q.scale.setScalar(0.3 + u * 1.1 * Math.min(1, (1 - u) * 3)); }); });
    // near: an arch, stacked rocks, cacti
    p.model((k) => { mesa(k, 20, 0, -44, 2.6, 9, 4, 0.9); mesa(k, 31, 0, -44, 3, 9.6, 4, 0.9); k.add(extrude([[-9, 0], [-7, 2.6], [0, 3.8], [6, 2.8], [8.6, 0], [5, 0.5], [0, 1.2], [-5, 0.5]], 0.2, 4), L[2], [26, 8.6, -44]); mesa(k, -26, 0, -27, 2.4, 5.4, 4, 0.9); k.add(new THREE.IcosahedronGeometry(2, 1), L[1], [-26, 6.6, -27], { scale: [1.5, 0.75, 1] }); mesa(k, -37, 0, -40, 4, 10, 5, 0.9); });
    p.model((k) => { cactus(k, -14, -13, 1.05); cactus(k, 15.5, -16, 1.25); cactus(k, 21, -11.5, 0.75); cactus(k, -20, -20, 0.9); for (const [x, z, r] of [[-11, -10, 0.6], [12, -10.5, 0.8], [-18, -11, 0.9], [25, -14, 1]]) k.add(new THREE.IcosahedronGeometry(r, 0), L[1], [x, r * 0.4, z]); }, { ink: 0.05 });
  } },

  // lights out: a camp in the woods, with a fire, lanterns and fireflies
  camp: { ground: 'grass', with: ['mountains'], build(p) {
    const far = p.hill(-150, 10, 6, 2.8, '#a9d8c4', '#8fc4b0', '#64998c', 0.55), mid = p.hill(-95, 5.4, 4, 0.9, '#8fd094', '#73ba80', '#4a8a62', 0.45), near = p.hill(-55, 1.8, 2, 2, '#83c97e', '#69b36a', '#43834e', 0.32);
    const fl = p.floor('#74c266', '#86d077'); fl.blob(15, -19, 5.6, 2.1, 1, '#d8bd86', -0.03); fl.ribbon([[13, -8], [16, -14], [22, -26], [16, -40], [20, -56]], 1, '#d8bd86', -0.031); p.lay();
    p.trees(-148.5, far, -230, 220, 70, 8, 12, ['pine']); p.trees(-93.5, mid, -180, 170, 70, 8, 12, ['pine', 'pine', 'oak']); p.trees(-53.5, near, -130, 130, 44, 6, 10, ['pine', 'pine', 'birch'], { floor: 0 });
    p.trees(-42, () => 0, -64, -14, 10, 7.5, 11, ['pine', 'pine', 'birch'], { near: true }); p.trees(-41, () => 0, 26, 66, 8, 7.5, 11, ['pine', 'pine', 'birch'], { near: true }); p.trees(-24, () => 0, -46, -26, 4, 7, 9.4, ['pine'], { near: true });
    const tents = [[-19, -20, 5.6, '#ff8f6b'], [-29, -27, 6.4, '#4a9dff'], [23.5, -23, 6, '#ffc928'], [32, -31, 6.4, '#3fd07f']];
    p.model((k) => { for (const [x, z, w, c] of tents) { k.add(prism(w, w * 0.66, w * 1.1), c, [x, 0, z]).add(prism(w * 0.5, w * 0.5, 0.1), '#5a4a5a', [x, 0.02, z + w * 0.56], { ink: false }).box(0.16, w * 0.72, 0.16, '#a0612e', [x, w * 0.36, z + w * 0.6]); } });
    p.glow((k) => { for (const [x, z, w] of tents) k.add(prism(w * 0.46, w * 0.46, 0.1), '#ffcf6a', [x, 0.04, z + w * 0.6]); }, { night: true });
    // the fire, with logs to sit on
    p.model((k) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.ball(0.36, '#a59cb5', [15 + Math.cos(a) * 1.35, 0.16, -19 + Math.sin(a) * 0.9]); } for (const a of [0.5, -0.5, 2.2]) k.tube(0.16, 0.16, 1.9, '#8a5a2e', [15, 0.35, -19], { turn: [PI / 2, 0, a] }); k.tube(0.5, 0.5, 3.4, '#a56d3a', [10.8, 0.5, -20], { turn: [PI / 2, 0, 0.5] }).tube(0.5, 0.5, 3.4, '#a56d3a', [19.4, 0.5, -20.4], { turn: [PI / 2, 0, -0.5] }).tube(0.44, 0.44, 0.1, '#ffe0a8', [10, 0.5, -18.4], { turn: [PI / 2, 0, 0.5], ink: false }); }, { ink: 0.05 });
    const flames = ['#ff7a2a', '#ffb03a', '#ffe98a'].map((c, i) => p.glow((k) => k.add(new THREE.ConeGeometry(0.85 - i * 0.24, 2.3 - i * 0.6, 9), c, [0, (2.3 - i * 0.6) / 2, i * 0.35]).ball(0.85 - i * 0.24, c, [0, 0.1, i * 0.35], { scale: [1, 0.6, 0.8] }), { at: [15, 0.3, -19] }));
    p.move((dt, t) => flames.forEach((f, i) => { f.scale.set(1 + 0.12 * Math.sin(t * 9 + i * 2), 1 + 0.22 * Math.sin(t * 11 + i * 1.7), 1); f.rotation.z = 0.12 * Math.sin(t * 7 + i); }));
    p.smoke(15, 3, -19, 0.55, { rise: 8, color: '#d9d3dc', speed: 0.2 });
    // lanterns on a line between the trees
    p.model((k) => { for (const x of [-26, -13]) k.tube(0.12, 0.16, 5, '#8a5a2e', [x, 2.5, -14]); for (let i = 0; i < 12; i++) k.box(1.12, 0.06, 0.06, '#5a4a5a', [-25.5 + i * 1.09, 4.8 - Math.sin((i + 0.5) / 12 * PI) * 0.9, -14], { turn: [0, 0, -Math.cos((i + 0.5) / 12 * PI) * 0.22], ink: false }); for (let i = 1; i < 6; i++) k.ball(0.34, FLAGS[i - 1], [-26 + i * 2.17, 4.4 - Math.sin(i / 6 * PI) * 0.9, -14]); }, { ink: 0.05 });
    p.glow((k) => { for (let i = 1; i < 6; i++) k.ball(0.4, ['#ffb0a0', '#ffe9a0', '#b0dcff', '#b0ffcf', '#e4ccff'][i - 1], [-26 + i * 2.17, 4.4 - Math.sin(i / 6 * PI) * 0.9, -13.95]); }, { night: true });
    const flies = Array.from({ length: 16 }, (_, i) => p.glow((k) => k.ball(0.13, '#e8ff8a'), { night: true }));
    const home = flies.map(() => [(p.rnd() - 0.5) * 56, 1 + p.rnd() * 5, -10 - p.rnd() * 20]);
    p.move((dt, t) => flies.forEach((f, i) => { const [x, y, z] = home[i]; f.position.set(x + Math.sin(t * 0.5 + i * 3) * 2.2, y + Math.sin(t * 0.8 + i) * 0.8, z); f.scale.setScalar(0.5 + 0.7 * Math.max(0, Math.sin(t * 2 + i * 1.7))); }));
  } },

  // mixed up in the head from all the sugar: candy land
  candy: { ground: 'candy', build(p) {
    const far = p.hill(-150, 10, 7, 1.4, '#ffd3ee', '#fbb9e2', '#d088bb', 0.55), mid = p.hill(-95, 5.4, 5, 2.9, '#ffc0e4', '#fba6d6', '#cf76ab', 0.45), near = p.hill(-55, 2, 2.6, 0.9, '#fff3c4', '#ffe39c', '#d9a868', 0.32);
    const fl = p.floor('#ffcfe9', '#ffe2f3'); fl.ribbon([[-70, -28], [-34, -30], [-12, -26], [10, -31], [34, -27], [70, -30]], 2.6, '#8a5236', -0.03); fl.ribbon([[-70, -28], [-34, -30], [-12, -26], [10, -31], [34, -27], [70, -30]], 1.9, '#a5683f', -0.02);
    p.lay();
    const lolly = (k, x, y, z, s, c, c2) => { k.tube(0.2 * s, 0.2 * s, 5 * s, '#fffaf0', [x, y + 2.5 * s, z]).add(new THREE.CylinderGeometry(1.9 * s, 1.9 * s, 0.7 * s, 26), c, [x, y + 6 * s, z], { turn: [PI / 2, 0, 0] }); for (let i = 0; i < 26; i++) { const a = i * 0.52, r = 0.12 + i * 0.062; k.add(new THREE.CircleGeometry(0.24 * s, 8), c2, [x + Math.cos(a) * r * s, y + 6 * s + Math.sin(a) * r * s, z + 0.37 * s], { ink: false }); } };
    const cane = (k, x, y, z, s, dir = 1) => { for (let i = 0; i < 9; i++) k.tube(0.34 * s, 0.34 * s, 0.62 * s, i % 2 ? '#ff5d6c' : '#ffffff', [x, y + (0.31 + i * 0.62) * s, z]); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * PI; k.tube(0.34 * s, 0.34 * s, 0.68 * s, i % 2 ? '#ffffff' : '#ff5d6c', [x + dir * (1.1 - Math.cos(a) * 1.1) * s, y + (5.58 + Math.sin(a) * 1.1) * s, z], { turn: [0, 0, -dir * a] }); } };
    const gum = (k, x, y, z, s, c) => { k.add(dome(1.5 * s, 18), c, [x, y, z], { scale: [1, 1.35, 1] }); for (let i = 0; i < 9; i++) k.ball(0.07 * s, '#ffffff', [x + Math.sin(i * 2.4) * 1.1 * s, y + (0.4 + (i % 4) * 0.36) * s, z + Math.sqrt(Math.max(0, 1.9 - Math.sin(i * 2.4) ** 2 * 1.2 - ((0.4 + (i % 4) * 0.36) / 1.35) ** 2)) * s], { ink: false }); };
    const cake = (k, x, y, z, s, c) => { k.tube(1.9 * s, 1.4 * s, 1.9 * s, '#ffb35c', [x, y + 0.95 * s, z], { sides: 16 }); for (let i = 0; i < 9; i++) k.box(0.16 * s, 1.8 * s, 0.1 * s, '#e88f3a', [x + (i - 4) * 0.38 * s, y + 0.95 * s, z + Math.sqrt(Math.max(0, 1 - ((i - 4) / 4.9) ** 2)) * 1.68 * s], { ink: false }); for (const [r, h] of [[2.1, 2.2], [1.6, 3], [1, 3.7]]) k.add(new THREE.SphereGeometry(r * s, 16, 10), c, [x, y + h * s, z], { scale: [1, 0.46, 1] }); k.ball(0.42 * s, '#ff3b52', [x, y + 4.4 * s, z]); };
    p.model((k) => { lolly(k, -27, 0, -24, 1.35, '#ff7fc0', '#ffffff'); lolly(k, -34, 0, -38, 1.6, '#7ad0ff', '#ffffff'); lolly(k, 25, 0, -22, 1.2, '#b98cff', '#ffe27a'); lolly(k, 35, 0, -40, 1.7, '#ffc928', '#ff7a5c'); cane(k, -19.5, 0, -17, 0.95); cane(k, 17, 0, -16, 0.85, -1); cane(k, 29.5, 0, -33, 1.4); cane(k, -13, 0, -40, 1.3, -1); });
    p.model((k) => { gum(k, -13.5, 0, -12, 0.8, '#7be0a0'); gum(k, -11.2, 0, -10.8, 0.55, '#ffc928'); gum(k, 13, 0, -11.5, 0.75, '#ff7a8c'); gum(k, 21.5, 0, -13, 1, '#7ad0ff'); gum(k, -24, 0, -14.5, 1.1, '#b98cff'); cake(k, 14, 0, -42, 1.7, '#ff9fd0'); cake(k, -24, 0, -46, 1.9, '#fff3e2'); }, { ink: 0.05 });
    p.model((k) => { for (const [x, s, c] of [[-60, 2.6, '#7be0a0'], [-48, 1.9, '#ffc928'], [44, 2.2, '#7ad0ff'], [58, 2.9, '#ff7a8c'], [70, 2, '#b98cff']]) gum(k, x, near(x) - 0.6, -56, s, c); for (let i = 0; i < 9; i++) { const x = -100 + i * 25; if (i % 2) lolly(k, x, mid(x) - 1, -96, 2.2, FLAGS[i % 5], '#ffffff'); else cane(k, x, mid(x) - 1, -96, 2.2, i % 4 ? 1 : -1); } }, { layer: 'far', ink: 0.12 });
    p.model((k) => { for (const [x, s, c] of [[-92, 6.4, '#ffb0dd'], [-44, 5, '#c7b0ff'], [40, 5.6, '#ffe0a0'], [92, 6.6, '#a8e4ff']]) cake(k, x, far(x) - 3, -152, s, c); }, { layer: 'city', ink: 0.2 });
  } },

  // odd shapes: a giant's toys
  toys: { ground: 'mat', with: ['balloons'], build(p) {
    p.hill(-150, 10, 6, 0.6, '#d3e4ff', '#bdd2f7', '#8fa8d8', 0.55); p.hill(-95, 5, 5, 2.4, '#ffe3b0', '#fbd092', '#cfa264', 0.45); const near = p.hill(-55, 1.6, 2, 1.5, '#c8f0c0', '#aee0a8', '#79b37c', 0.32);
    const fl = p.floor('#ffe7a8', '#ffefc4', { n: 0 }); for (let i = -9; i <= 9; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 0) fl.patch([[i * 8 - 4, -8 - j * 8], [i * 8 + 4, -8 - j * 8], [i * 8 + 4, -16 - j * 8], [i * 8 - 4, -16 - j * 8]], ['#ffc9d6', '#c4e4ff', '#c9f2cf', '#e2d2ff'][(i + 9 + j * 2) % 4], -0.04); p.lay();
    const cube = (k, x, y, z, s, c, mark, a = 0) => { k.add(extrude([[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]], s * 0.06, s), c, [x, y + s / 2, z], { turn: [0, a, 0] }); const f = [x + Math.sin(a) * (s / 2 + 0.03), y + s / 2, z + Math.cos(a) * (s / 2 + 0.03)]; k.add(new THREE.PlaneGeometry(s * 0.74, s * 0.74), '#fffaf0', f, { turn: [0, a, 0], ink: false }); const g = [new THREE.CircleGeometry(s * 0.25, 24), new THREE.CircleGeometry(s * 0.3, 3, PI / 2), new THREE.CircleGeometry(s * 0.32, 4, PI / 4), new THREE.RingGeometry(s * 0.15, s * 0.28, 24)][mark]; k.add(g, c, [f[0] + Math.sin(a) * 0.03, f[1] - (mark === 1 ? s * 0.05 : 0), f[2] + Math.cos(a) * 0.03], { turn: [0, a, 0], ink: false }); };
    const rings = (k, x, y, z, s) => { k.tube(2.4 * s, 2.5 * s, 0.5 * s, '#d9a066', [x, y + 0.25 * s, z], { sides: 24 }).tube(0.3 * s, 0.36 * s, 6.2 * s, '#d9a066', [x, y + 3.2 * s, z]); FLAGS.concat('#ff9d2e').slice(0, 5).forEach((c, i) => k.add(new THREE.TorusGeometry((1.75 - i * 0.24) * s, 0.55 * s, 10, 24), c, [x, y + (1.05 + i * 1.02) * s, z], { turn: [PI / 2, 0, 0] })); k.ball(0.62 * s, '#ff9d2e', [x, y + 6.4 * s, z]); };
    p.model((k) => { rings(k, -26, 0, -26, 1.35); cube(k, 22, 0, -24, 4.4, '#ff5d6c', 0, -0.25); cube(k, 27.4, 0, -25.5, 4.4, '#4a9dff', 1, 0.2); cube(k, 24.6, 4.4, -25, 4.2, '#ffc928', 2, 0.05); cube(k, -36, 0, -36, 5, '#3fd07f', 3, 0.3); cube(k, -15, 0, -15, 2.4, '#b98cff', 2, 0.3);
      k.ball(3, '#ff5d6c', [14, 3, -40]).add(new THREE.TorusGeometry(2.92, 0.34, 8, 32), '#ffffff', [14, 3, -40], { turn: [0.5, 0.3, 0], ink: false }).add(new THREE.TorusGeometry(2.92, 0.34, 8, 32), '#4a9dff', [14, 3, -40], { turn: [1.6, 0.2, 0], ink: false });
      k.add(extrude([[-3.4, 0], [-1.9, 0], [-1.75, 1], [-1.3, 1.7], [-0.6, 2.1], [0.6, 2.1], [1.3, 1.7], [1.75, 1], [1.9, 0], [3.4, 0], [3.4, 4], [-3.4, 4]], 0.12, 2.6), '#ff9d2e', [-18, 0, -38]).add(prism(6.8, 3.2, 2.6), '#4a9dff', [-18, 4, -38]);
      k.tube(0.05, 2, 4.6, '#3fd07f', [35, 2.3, -33], { sides: 24 }).tube(1.9, 1.9, 3, '#b98cff', [35, 1.5, -44], { sides: 24 }).tube(0.05, 2.2, 3, '#ff5d6c', [35, 4.5, -44], { sides: 24 }); });
    p.model((k) => { for (const [x, i, s] of [[-64, 0, 8], [-54, 1, 6], [50, 2, 7], [62, 3, 9]]) cube(k, x, near(x) - 1, -60, s, FLAGS[i], i, Math.sin(x) * 0.3); rings(k, 76, near(76) - 1, -62, 2.2); rings(k, -80, near(-80) - 1, -62, 2.4); }, { layer: 'far', ink: 0.12 });
    p.model((k) => { for (let i = 0; i < 9; i++) { const x = -104 + i * 26, c = FLAGS[(i * 3) % 5]; if (i % 3 === 0) k.tube(0.05, 9, 26, c, [x, 14, -118], { sides: 20 }); else if (i % 3 === 1) k.box(14, 20, 10, c, [x, 10, -118]).add(prism(16, 9, 10), FLAGS[(i + 1) % 5], [x, 20, -118]); else k.tube(7, 7, 18, c, [x, 9, -118], { sides: 22 }).add(dome(7, 22), FLAGS[(i + 2) % 5], [x, 18, -118]); } }, { layer: 'city', ink: 0.18 });
    // a wooden train, going round and round
    p.model((k) => { for (const s of [-0.7, 0.7]) k.box(130, 0.14, 0.2, '#c48d55', [0, 0.08, -18.4 + s], { ink: false }); for (let i = -32; i < 32; i++) k.box(0.5, 0.1, 2.1, '#d9a066', [i * 2, 0.04, -18.4], { ink: false }); });
    const car = (c, load, x) => p.model((k) => { k.box(2.9, 0.7, 1.7, c, [0, 0.85, 0]); for (const w of [-0.9, 0.9]) k.tube(0.42, 0.42, 1.9, '#ffc928', [w, 0.42, 0], { turn: [PI / 2, 0, 0] }); load(k); }, { at: [x, 0, -18.4], ink: 0.06 });
    p.convoy([car('#ff5d6c', (k) => k.tube(0.6, 0.6, 1.7, '#4a9dff', [0.4, 1.7, 0], { turn: [0, 0, PI / 2] }).box(1, 1.7, 1.5, '#ffc928', [-0.9, 2, 0]).tube(0.32, 0.22, 0.9, '#ff5d6c', [0.8, 2.6, 0]), 0), car('#3fd07f', (k) => k.ball(0.7, '#ff8fc0', [0, 1.85, 0]), -3.6), car('#b98cff', (k) => k.add(prism(1.8, 1.4, 1.2), '#ff9d2e', [0, 1.2, 0]), -7.2), car('#4a9dff', (k) => k.box(1.2, 1.2, 1.2, '#ffc928', [0, 1.8, 0]), -10.8)], { z: -18.4, speed: 2.4, from: -58, to: 58 });
  } },
};

// ---------- places that come in two versions ----------

function yard(p, magnets) {
  p.hill(-150, 7, 4, 1.8, magnets ? '#e2cdb0' : '#c3d3dd', magnets ? '#d0b795' : '#aabfcc', magnets ? '#a18a6c' : '#7f98a8', 0.55);
  const stack = (k, x, y, z, w, h, c = '#e07a56') => { k.tube(w * 0.72, w, h, c, [x, y + h / 2, z], { sides: 16 }); for (const q of [0.9, 0.74]) k.tube(w * (0.75 + (1 - q) * 0.28), w * (0.75 + (1 - q) * 0.28 + 0.03), h * 0.07, '#fffaf0', [x, y + h * q, z], { sides: 16, ink: false }); };
  // on the horizon: works, tanks and chimneys
  p.model((k) => { for (const [x, w, h, c] of [[-112, 30, 16, '#a9b4cf'], [-72, 24, 22, '#bcc5da'], [-34, 26, 13, '#a9b4cf'], [8, 30, 18, '#bcc5da'], [46, 22, 24, '#a9b4cf'], [84, 32, 15, '#bcc5da'], [122, 24, 20, '#a9b4cf']]) { k.box(w, h + 6, 10, c, [x, h / 2 + 1, -130]); for (let i = 0; i < 4; i++) k.add(prism(w / 4, 4, 10, 0.05), '#d5dcec', [x - w / 2 + (i + 0.5) * w / 4, h + 4, -130]); } for (const [x, h] of [[-92, 44], [-52, 36], [-14, 40], [28, 34], [66, 46], [104, 38]]) stack(k, x, 0, -134, 2.6, h, '#d99a8a'); }, { layer: 'city', ink: 0.2 });
  for (const [x, h] of [[-52, 36], [28, 34], [66, 46]]) p.smoke(x, h, -134, 3.4, { rise: 20, n: 5, speed: 0.07 });
  const fl = p.floor(magnets ? '#d3bd98' : '#b9b8c9', magnets ? '#e0cdab' : '#c8c7d6', { z0: -126 });
  if (magnets) {
    fl.ribbon([[-60, -20], [-20, -18], [6, -22], [30, -18], [60, -21]], 1.9, '#bda37c', -0.03); p.lay();
    const magnet = (k, x, y, z, s, turn = 0) => { const T = new THREE.TorusGeometry(1.5 * s, 0.55 * s, 10, 20, PI); k.add(T, '#ff4d5e', [x, y, z], { turn: [0, 0, turn] }); for (const q of [-1, 1]) { const px = q * 1.5 * s, r = (dx, dy) => [x + dx * Math.cos(turn) - dy * Math.sin(turn), y + dx * Math.sin(turn) + dy * Math.cos(turn), z]; k.tube(0.55 * s, 0.55 * s, 1.1 * s, q < 0 ? '#ff4d5e' : '#4a7dff', r(px, -0.5 * s), { turn: [0, 0, turn] }).tube(0.57 * s, 0.57 * s, 0.7 * s, '#e8ebf3', r(px, -1.35 * s), { turn: [0, 0, turn] }); } };
    // cranes with magnets that swing, over heaps of scrap
    for (const [x, z, s, dir] of [[-34, -38, 1, 1], [35, -44, 1.15, -1]]) {
      p.model((k) => { k.box(6, 1.4, 4.4, '#4a4660', [x, 0.8, z]).box(5, 3.2, 3.8, '#ffc928', [x, 3, z]).box(2, 2, 3.9, '#cfeaff', [x + dir * 1.2, 3.8, z], { ink: false }).box(17, 0.8, 0.9, '#ff9d2e', [x + dir * 7, 10.2, z], { turn: [0, 0, dir * 0.68] }).box(17, 0.3, 0.5, '#fffaf0', [x + dir * 7, 10.6, z + 0.3], { turn: [0, 0, dir * 0.68], ink: false }); }, { ink: 0.08 });
      const arm = p.model((k) => { k.box(0.12, 6, 0.12, '#4a4660', [0, -3, 0], { ink: false }); magnet(k, 0, -7.6, 0, s); k.box(1, 0.8, 1, '#c9ced9', [-1.2 * s, -9.9 * 1, 0], { turn: [0, 0, 0.4] }).tube(0.4, 0.4, 1.4, '#c98a5a', [1.4 * s, -10, 0], { turn: [0, 0, 1.2] }); }, { at: [x + dir * 13.4, 15.6, z] });
      p.move((dt, t) => { arm.rotation.z = Math.sin(t * 0.7 + x) * 0.16; });
    }
    p.model((k) => { for (const [x, z, n, R] of [[-22, -30, 34, 5], [20, -34, 38, 5.6], [-42, -52, 40, 7], [44, -56, 40, 7]]) { k.add(dome(1, 14), '#8f8aa0', [x, -0.4, z], { scale: [R, R * 0.62, R * 0.7] }); for (let i = 0; i < n; i++) { const a = p.rnd() * PI, e = p.rnd() * 1.2, px = x + Math.cos(a) * Math.cos(e) * R, py = Math.sin(e) * R * 0.6, pz = z + Math.sin(a) * Math.cos(e) * R * 0.68, c = ['#c9ced9', '#ff8f6b', '#7fb2e8', '#ffc928', '#a59cb5', '#c98a5a'][i % 6], turn = [p.rnd() * 3, p.rnd() * 3, p.rnd() * 3]; if (i % 4 === 0) k.add(new THREE.TorusGeometry(0.6, 0.2, 6, 12), '#4a4660', [px, py, pz], { turn }); else if (i % 4 === 1) k.tube(0.28, 0.28, 2, c, [px, py, pz], { turn, sides: 8 }); else if (i % 4 === 2) k.box(1.2, 0.9, 0.8, c, [px, py, pz], { turn }); else k.box(2.2, 0.24, 0.5, c, [px, py, pz], { turn }); } } });
    p.model((k) => { magnet(k, -50, 12, -78, 4.6, 0.5); magnet(k, 52, 13, -80, 5, -0.45); magnet(k, 2, 8, -100, 4.4, PI + 0.1); }, { layer: 'far', ink: 0.14 });
    p.model((k) => { magnet(k, -13.5, 2.4, -13, 0.85, 0.35); k.add(gear(1.3, 9, 0.4), '#c9ced9', [13, 1.2, -12]).add(gear(0.8, 8, 0.4), '#ff9d2e', [15, 0.8, -11.4]).tube(0.75, 0.75, 1.9, '#4a9dff', [18.4, 0.95, -12]).tube(0.75, 0.75, 1.9, '#ff5d6c', [20.2, 0.95, -12.4]).tube(0.75, 0.75, 1.9, '#3fd07f', [-19, 0.75, -11.6], { turn: [0, 0, PI / 2] }); for (let i = 0; i < 70; i++) if (i % 2) k.box(0.3, 1.5, 0.3, '#8a6a4a', [-70 + i * 2, 0.75, -7.4]); for (let i = 0; i < 35; i++) k.box(3.9, 0.9, 0.12, ['#c98a5a', '#b9b3c4', '#d9a066'][i % 3], [-68 + i * 4, 0.8, -7.3], { turn: [0, 0, Math.sin(i * 5) * 0.03] }); }, { ink: 0.05 });
    return;
  }
  fl.strip(-24.2, -17.8, '#8d8aa2', -0.03, 340); for (let x = -60; x < 60; x += 4) fl.patch([[x, -17.6], [x + 1, -17.6], [x + 2.2, -16.8], [x + 1.2, -16.8]], '#ffc928', -0.02); p.lay();
  // the halls, with saw-tooth roofs, gears turning on their walls, chimneys and tanks
  const lit = new Kit();
  p.model((k) => { for (const [x, z, w, h, c] of [[-31, -46, 26, 10, '#ff9d7a'], [32, -48, 28, 11, '#7fb2e8']]) { k.box(w, h, 12, c, [x, h / 2, z]); for (let i = 0; i < 5; i++) { k.add(prism(w / 5, 3.4, 12, 0.04), '#fffaf0', [x - w / 2 + (i + 0.5) * w / 5, h, z]); k.box(w / 5 * 0.62, 2.4, 0.2, '#cfeaff', [x - w / 2 + (i + 0.5) * w / 5, h * 0.72, z + 6.05], { ink: false }); lit.box(w / 5 * 0.62, 2.4, 0.2, '#ffdf7a', [x - w / 2 + (i + 0.5) * w / 5, h * 0.72, z + 6.1], { ink: false }); } k.box(w * 0.24, h * 0.42, 0.4, '#5a5470', [x + w * 0.3, h * 0.21, z + 6]); }
    stack(k, -42, 0, -56, 1.9, 24); stack(k, -35, 0, -57, 1.6, 20, '#ffc06a'); stack(k, 42, 0, -58, 2, 26); for (const [x, c] of [[13, '#c9ced9'], [17.6, '#aeb5c8'], [-12, '#c9ced9']]) k.tube(2, 2, 8, c, [x, 4, -50], { sides: 20 }).add(dome(2, 20), '#e8ebf3', [x, 8, -50]).tube(2.06, 2.06, 0.5, '#ff5d6c', [x, 5.5, -50], { sides: 20, ink: false }); k.tube(0.4, 0.4, 12, '#ffc928', [-13, 9.2, -51], { turn: [0, 0, PI / 2] }).tube(0.4, 0.4, 9, '#ffc928', [20, 7.2, -51], { turn: [0, 0, PI / 2] }); }, { ink: 0.09 });
  p.g.add(lit.build(p.b.lampMat));
  p.smoke(-42, 24.5, -56, 2, { rise: 14 }); p.smoke(-35, 20.5, -57, 1.6, { rise: 12 }); p.smoke(42, 26.5, -58, 2, { rise: 14 });
  for (const [x, y, z, r, n, c, s] of [[-28, 4.2, -39.4, 3, 12, '#ffc928', 0.5], [-23.4, 6.2, -39.4, 1.9, 8, '#c9ced9', -0.76], [28, 4.6, -41.4, 3.2, 12, '#ff5d6c', -0.45], [33.2, 6.4, -41.4, 2.2, 9, '#ffc928', 0.62]]) { const m = p.model((k) => k.add(gear(r, n, 0.7), c).tube(r * 0.34, r * 0.34, 0.9, '#5a5470', [0, 0, 0], { turn: [PI / 2, 0, 0] }), { at: [x, y, z] }); p.move((dt, t) => { m.rotation.z = t * s; }); }
  // the line: crates on a belt, going under a press
  p.model((k) => { k.box(130, 0.6, 2.4, '#4a4660', [0, 1.5, -21]); k.box(130, 0.2, 2.6, '#ff9d2e', [0, 1.1, -21], { ink: false }); for (let x = -60; x <= 60; x += 6) k.box(0.4, 1.3, 1.8, '#8a93ad', [x, 0.6, -21]); for (let x = -60; x <= 60; x += 3) k.tube(0.34, 0.34, 2.5, '#c9ced9', [x, 1.45, -21], { turn: [PI / 2, 0, 0], sides: 10, ink: false }); for (const x of [-20, 20]) { for (const s of [-2.6, 2.6]) k.box(0.9, 8, 2.6, '#ff5d6c', [x + s, 4, -21.4]); k.box(7, 1.8, 3.2, '#ff5d6c', [x, 8.6, -21.4]).box(5, 0.5, 3.3, '#ffc928', [x, 8.6, -21.3], { ink: false }); } }, { ink: 0.07 });
  for (const x of [-20, 20]) { const press = p.model((k) => k.tube(0.4, 0.4, 3, '#e8ebf3', [0, 1.8, 0]).box(3.2, 0.8, 2.2, '#8a93ad', [0, 0, 0]), { at: [x, 5, -21.4] }); p.move((dt, t) => { press.position.y = 5.3 - 1.0 * Math.max(0, Math.sin(t * 1.68 + (x > 0 ? 2 : 0))) ** 2; }); }
  p.convoy(Array.from({ length: 14 }, (_, i) => p.model((k) => (i % 3 === 0 ? k.box(1.5, 1.5, 1.5, '#d9a066', [0, 0.75, 0]).box(1.54, 0.3, 1.54, '#b57d46', [0, 0.75, 0], { ink: false }) : i % 3 === 1 ? k.box(1.7, 1, 1.4, FLAGS[i % 5], [0, 0.5, 0]) : k.tube(0.7, 0.7, 1.4, FLAGS[(i + 2) % 5], [0, 0.7, 0])), { at: [-52 + i * 7.9, 0, 0], ink: 0.06 })), { z: -21, y: 1.8, speed: 1.6, from: -56, to: 55 });
  p.model((k) => { for (let i = 0; i < 40; i++) k.box(0.24, 1.1, 0.24, i % 2 ? '#ffc928' : '#4a4660', [-78 + i * 4, 0.55, -7]).box(4, 0.2, 0.14, '#ffc928', [-76 + i * 4, 0.95, -7]); for (const [x, c] of [[-13, '#4a9dff'], [-15, '#ff5d6c'], [13.5, '#3fd07f'], [15.6, '#ffc928']]) k.tube(0.8, 0.8, 2, c, [x, 1, -11]).tube(0.83, 0.83, 0.2, '#fffaf0', [x, 1.3, -11], { ink: false }); }, { ink: 0.05 });
}

function fire(p, wild) {
  const rock = wild ? '#574151' : '#75575f', rock2 = wild ? '#463342' : '#624852';
  const cone = (x, z, s) => {
    p.model((k) => { k.add(new THREE.LatheGeometry([[46, 0], [30, 12], [19, 26], [12, 40], [9.4, 47], [8, 45], [5, 41]].map(([r, y]) => new THREE.Vector2(r, y)), 15), rock, [0, -2, 0], { turn: [0, 0.1, 0] }); for (let i = 0; i < 7; i++) k.tube(0, 3.4 + (i % 3), 9 + (i % 3) * 3, rock2, [-36 + i * 12, 3 + 7 * Math.cos((i - 3) * 0.5), 26 - Math.abs(i - 3) * 2.6], { sides: 5, turn: [0, i, 0] }); }, { at: [x, 0, z], scale: s, layer: 'city', ink: 0.3 });
    p.glow((k) => { k.tube(8.6, 8.6, 0.4, '#ffb03a', [0, 43.4, 0], { sides: 18 }); const lie = (w, L, t, a) => new THREE.PlaneGeometry(w, L).rotateX(t).rotateY(a); const run = (a, pts, w) => pts.forEach(([r, y], i) => { if (!i) return; const [r0, y1] = pts[i - 1], L = Math.hypot(r - r0, y1 - y), t = -Math.atan2(r - r0, y1 - y); const wd = w * (0.7 + 0.5 * (i % 2)); k.add(lie(wd + 1.4, L + 0.5, t, a), '#ff6a2a', [Math.sin(a) * ((r + r0) / 2 + 0.7), (y + y1) / 2 - 2, Math.cos(a) * ((r + r0) / 2 + 0.7)], { ink: false }); k.add(lie(wd * 0.6, L + 0.5, t, a), '#ffd45a', [Math.sin(a) * ((r + r0) / 2 + 1.1), (y + y1) / 2 - 2, Math.cos(a) * ((r + r0) / 2 + 1.1)], { ink: false }); }); const S = [[9.4, 47], [12, 40], [19, 26], [30, 12], [44, 1]]; run(0.12, S, 3); run(-0.75, S.slice(0, 4), 2.2); run(0.95, S.slice(0, 3), 2); }, { at: [x, 0, z], parent: p.g }).scale.setScalar(s);
    p.smoke(x, 47 * s, z, 7 * s, { color: wild ? '#6a4a5e' : '#8d6a78', rise: 26, n: 6, speed: 0.07 });
  };
  if (wild) { cone(-46, -182, 1.05); cone(52, -170, 1.18); } else cone(26, -178, 1.2);
  const far = p.hill(-142, 5, 5, 1.1, wild ? '#6d4a58' : '#96707a', wild ? '#573a48' : '#7e5b66', '#3f2a38', 0.55), mid = p.hill(-95, 3, 4, 2.7, wild ? '#7a505a' : '#a57a7c', wild ? '#61404a' : '#8a6268', '#46303c', 0.45); p.hill(-55, 1.1, 1.8, 0.6, wild ? '#85575c' : '#b18380', wild ? '#6b4650' : '#966a6b', '#4e3440', 0.32);
  p.floor(wild ? '#7d5458' : '#a8797a', wild ? '#8d6062' : '#b88886'); p.lay();
  // pools and a river of lava, crusted at the edges
  const pools = [[-20, -24, 6, 2.2], [18, -30, 7, 2.6], [-33, -42, 6, 2], [30, -17, 3.4, 1.2], [-11, -12.4, 2, 0.7], [3, -45, 6, 1.7]];
  const crust = new Flats(), hot = new Flats();
  pools.forEach(([x, z, w, d], i) => { crust.blob(x, z, w + 0.8, d + 0.45, i, '#4a3340', -0.03); hot.blob(x, z, w, d, i, '#ff6a2a', -0.02); hot.blob(x, z - 0.1, w * 0.78, d * 0.7, i, '#ff9d2e', -0.012); hot.blob(x + 0.4, z - 0.1, w * 0.4, d * 0.32, i + 1, '#ffd45a', -0.006); });
  p.g.add(crust.kit.build(p.b.groundMat), hot.kit.build(p.b.brightMat));
  const bubbles = pools.map((q, i) => p.glow((k) => k.ball(0.5, '#ffb03a').ball(0.3, '#ffe08a', [0.1, 0.2, 0.25])));
  p.move((dt, t) => bubbles.forEach((b, i) => { const [x, z, w, d] = pools[i], n = Math.floor(t * 0.7 + i * 0.37), u = (t * 0.7 + i * 0.37) % 1; b.position.set(x + Math.sin(n * 7 + i) * w * 0.6, 0.05 + u * 0.2, z + Math.sin(n * 3 + i) * d * 0.5); b.scale.setScalar(u < 0.85 ? u * 1.3 : 0.001); }));
  const spire = (k, x, y, z, r, h, c) => { k.tube(0, r, h, c, [x, y + h / 2 - 0.3, z], { sides: 5, turn: [0, x, 0.06 * Math.sin(x)] }).tube(0, r * 0.6, h * 0.55, c, [x + r * 0.8, y + h * 0.27 - 0.3, z + 0.4], { sides: 5, turn: [0, x * 2, -0.1] }); };
  p.model((k) => { for (const [x, z, r, h] of [[-27, -30, 2.6, 9], [-37, -36, 3.2, 12], [27, -34, 2.8, 10.5], [37, -30, 3, 11.5], [-15, -17, 1.1, 3.4], [14.5, -13, 0.9, 2.8], [22, -12.5, 1.2, 3.6], [-24, -12.6, 1.4, 4.2], [12, -46, 2, 6]]) spire(k, x, 0, z, r, h, rock2); // spires, and burnt trees
    for (const [x, z, s] of [[-16.5, -28, 1.2], [20.5, -21, 1.1], [-29, -20, 1.3], [33, -42, 1.7]]) { k.tube(0.14 * s, 0.32 * s, 4 * s, '#3f2a38', [x, 2 * s, z]); for (const [a, h, l] of [[0.8, 2.6, 1.7], [-0.9, 3.1, 1.5], [0.6, 3.6, 1.1]]) k.tube(0.06 * s, 0.13 * s, l * s, '#3f2a38', [x - Math.sin(a) * l * 0.48 * s, (h + Math.cos(a) * l * 0.45) * s, z], { turn: [0, 0, a] }); } }, { ink: 0.06 });
  p.model((k) => { for (let i = 0; i < 11; i++) { const x = -104 + i * 21; spire(k, x, mid(x) - 1, -96, 3 + (i % 3), 9 + ((i * 5) % 7), rock2); } for (let i = 0; i < 9; i++) { const x = -130 + i * 32; spire(k, x, far(x) - 1, -143, 5, 13 + ((i * 7) % 8), rock2); } }, { layer: 'far', ink: 0.13 });
  if (wild) { // and it's going off: glowing rocks thrown out of the craters
    const bombs = Array.from({ length: 14 }, (_, i) => p.glow((k) => k.ball(1.2, i % 2 ? '#ff8a3c' : '#ffd45a')));
    p.move((dt, t) => bombs.forEach((b, i) => { const n = Math.floor(t * 0.34 + i / 14), u = (t * 0.34 + i / 14) % 1, [x, z, s] = i % 2 ? [52, -168, 1.18] : [-46, -180, 1.05], v = Math.sin(n * 13 + i * 5); b.position.set(x + v * 46 * u, 46 * s + 62 * u - 92 * u * u, z + 6); b.scale.setScalar(u > 0.93 ? 0.001 : 1.1); }));
  }
}

function town(p, hq) {
  const lit = new Kit(), far = new Kit(), C = ['#b9a8e8', '#9cc4f2', '#f3b3c6', '#a9d8cf', '#f6cfa4', '#c9d0ea'];
  p.model((k) => { for (const [x, w, h, c, r] of [[-104, 18, 34, 0, 1], [-82, 16, 46, 1, 3], [-62, 17, 30, 2, 0], [-43, 14, 40, 3, 2], [-26, 13, 26, 4, 1], [40, 14, 30, 5, 0], [57, 16, 44, 2, 3], [76, 17, 33, 1, 1], [97, 18, 48, 0, 2]]) block(p, k, far, x, -106, w, h, C[c], { roof: r, y: -1 }); if (!hq) { block(p, k, far, -7, -108, 13, 20, C[5], { roof: 0, y: -1 }); block(p, k, far, 10, -107, 14, 27, C[3], { roof: 2, y: -1 }); block(p, k, far, 25, -108, 12, 22, C[2], { roof: 1, y: -1 }); } }, { layer: 'far', ink: 0.14 });
  p.model((k) => { for (const [x, w, h, c, r] of [[-54, 13, 17, 4, 2], [-39.5, 12, 23, 0, 3], [-26.5, 11, 14, 3, 0], [29, 12, 15, 1, 2], [42.5, 12, 24, 2, 3], [56, 13, 16, 4, 1]]) block(p, k, lit, x, -57, w, h, C[c], { roof: r, y: 0 }); // shop fronts with awnings
    for (const [x, w, c] of [[-26.5, 11, '#ff5d6c'], [29, 12, '#3fd07f'], [-54, 13, '#4a9dff'], [56, 13, '#ff9d2e']]) for (let i = 0; i < 8; i++) k.box(w / 8, 0.2, 2, i % 2 ? '#fffaf0' : c, [x - w / 2 + (i + 0.5) * w / 8, 3, -52.2], { turn: [0.4, 0, 0], ink: false }); }, { ink: 0.09 });
  p.g.add(lit.build(p.b.lampMat), far.build(p.b.lampMat));
  const fl = p.floor('#b9b6c9', '#c3c0d2', { z0: -112, n: 0 });
  fl.strip(-46, -34, '#8d8aa2', -0.03, 340); for (let x = -120; x < 120; x += 6) fl.patch([[x, -40.2], [x + 3, -40.2], [x + 3, -39.8], [x, -39.8]], '#fff3c4', -0.02); for (let i = 0; i < 6; i++) fl.patch([[-3.4 + i * 1.3, -45], [-2.6 + i * 1.3, -45], [-2.6 + i * 1.3, -35], [-3.4 + i * 1.3, -35]], '#e8e6f0', -0.019);
  for (let i = -14; i <= 14; i++) fl.patch([[i * 6 - 0.06, -33.5], [i * 6 + 0.06, -33.5], [i * 5 + 0.05, -6], [i * 5 - 0.05, -6]], '#a5a2b8', -0.03); for (const z of [-14, -20, -27]) fl.strip(z - 0.06, z + 0.06, '#a5a2b8', -0.029, 340);
  p.lay();
  const car = (c, x, cab) => p.model((k) => { k.box(4, 1.1, 2, c, [0, 1, 0]).box(2.3, 1, 1.8, '#cfefff', [-0.2, 2, 0]).box(1.9, 0.16, 1.84, c, [-0.2, 2.5, 0], { ink: false }); if (cab) k.box(0.8, 0.36, 0.5, '#ffffff', [-0.2, 2.8, 0]); for (const w of [-1.2, 1.2]) k.tube(0.5, 0.5, 2.1, '#33304a', [w, 0.5, 0], { turn: [PI / 2, 0, 0] }); }, { at: [x, 0, 0] });
  p.convoy([car('#ffc928', -60, true), car('#ff6b6b', -15), car('#4aa3ff', 40)], { z: -37, speed: 6 });
  const back = [car('#7bd88f', 10), car('#b98cff', -44), car('#ffc928', 62, true)]; back.forEach((c) => { c.rotation.y = PI; }); p.convoy(back, { z: -43, speed: -5 });
  // street lamps, a railing, and roof bits along the back of the field: vents, tanks, a satellite dish
  p.model((k) => { for (const x of [-44, -22, 22, 44]) k.tube(0.14, 0.2, 6.4, '#5a5470', [x, 3.2, -32]).box(1.8, 0.2, 0.2, '#5a5470', [x + 0.7, 6.3, -32]).box(0.8, 0.3, 0.5, '#fff3c4', [x + 1.4, 6.1, -32]); for (let i = 0; i < 46; i++) k.box(0.14, 1.2, 0.14, '#6a6490', [-69 + i * 3, 0.6, -7]); for (const y of [0.65, 1.2]) k.box(138, 0.14, 0.14, '#6a6490', [0, y, -7], { ink: false }); }, { ink: 0.05 });
  p.glow((k) => { for (const x of [-44, -22, 22, 44]) k.ball(0.62, '#ffe9a0', [x + 1.4, 5.95, -31.8]); }, { night: true });
  p.model((k) => { for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(0.22, 3, 0.22, '#6a5470', [-22 + s * 1.5, 1.5, -13 + q * 1.1]); k.tube(2.2, 2.2, 3.4, '#c98a5a', [-22, 4.6, -13], { sides: 18 }).tube(0.05, 2.5, 1.6, '#8d5c3d', [-22, 7.1, -13], { sides: 18 }); for (const y of [3.6, 5.6]) k.tube(2.25, 2.25, 0.16, '#5a5470', [-22, y, -13], { sides: 18, ink: false }); k.box(2.8, 1.6, 2, '#c9ced9', [14.4, 0.8, -11.4]).tube(0.75, 0.75, 0.2, '#5a5470', [14.4, 1.7, -11.4], { ink: false }).box(1.6, 2.4, 1.6, '#f3b3c6', [18.4, 1.2, -12]).box(2, 0.3, 2, '#c77f98', [18.4, 2.5, -12]).tube(0.5, 0.5, 1.6, '#c9ced9', [-13.2, 0.8, -10.6]).add(dome(0.8, 14), '#aeb5c8', [-13.2, 1.6, -10.6]); }, { ink: 0.06 });
  if (!hq) return;
  // Claw Inc.'s tower: yellow and white, with the claw on top holding a crate, and searchlights
  const x = 9, z = -100, H = 46;
  p.model((k) => { const w = new Kit(); block(p, k, w, x, z, 17, H, '#ffd65c', { roof: 0, y: -1, glass: '#cfeaff', d: 12 }); block(p, k, w, x, z + 1, 23, 12, '#fff3dc', { roof: 0, y: -1, d: 14 }); p.g.add(w.build(p.b.lampMat)); k.box(18.4, 5, 13, '#ff5d6c', [x, H - 7, z]);
    k.box(2.2, 9, 2.2, '#5a5470', [x - 5, H + 3, z]).box(13, 1.6, 1.8, '#ff9d2e', [x, H + 7.6, z]).tube(0.16, 0.16, 5, '#5a5470', [x + 4, H + 5, z]).box(4.6, 1.7, 2.6, '#ffc928', [x + 4, H + 3.6, z]); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(2.2, 0.36, 8, 14, PI * 0.8), '#dfe5ef', [x + 4 + s * 0.4, H + 1.2, z], { turn: [0, 0, s > 0 ? -PI * 0.42 : PI * 0.62] }); }, { layer: 'far', ink: 0.13 });
  const sign = p.b.sign('CLAW INC.'); sign.position.set(x, H - 7, z + 6.7); sign.scale.setScalar(17); p.g.add(sign);
  for (const [sx, a, s] of [[-12, 0.35, 0.3], [30, -0.3, 0.24], [-46, 0.2, 0.2], [58, -0.25, 0.27]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(7, 74, 18, 1, true).rotateX(PI).translate(0, 37, 0), p.b.beamMat); c.position.set(sx, 0, -112); p.g.add(c); p.move((dt, t) => { c.rotation.z = a * -1 + Math.sin(t * s + sx) * 0.34; }); }
}

// a place, ready to be shown: its group, and what to call each frame
export function buildPlace(b, name) {
  const group = new THREE.Group(), p = new Builder(b, group);
  PLACES[name].build(p);
  return { group, update: (dt, t, blow) => { for (const f of p.moving) f(dt, t, blow); } };
}
