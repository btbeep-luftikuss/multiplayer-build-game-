// Where each level is built. Claw Inc. delivers anywhere: a windy ridge, a mushroom wood, the moon… Each place has
// its own pictures (drawn by tools/scenery/places.py), which stand behind the field at different depths, and is
// made when it's first needed (see Backdrop.setPlace in backdrop.js, which swaps them). It also has the kind of
// ground the field has there. No people anywhere, and the middle stays calm, so the
// tower is easy to see. Places are at the field's scale: the fence is at z -6, the camera sees about 30 m to
// either side at z -30, 60 at -95 and 95 at -150.
import * as THREE from 'three';
import { Kit } from './shapes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { POOLS } from './weather.js';
import { Flats, PlaceSheet, addForest, addHill, hillCurve, seeded } from './scenery.js';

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

// what a place is built with: models, hills, flat shapes on the ground, smoke, and things that move
class Builder {
  constructor(b, group, name) { this.b = b; this.g = group; this.kind = PLACES[name].ground; this.sheet = new PlaceSheet(name, b); this.moving = []; this.rnd = seeded(2024); }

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
  hill(z, base, amp, seed, top, low, ink, line = 0.4) { return addHill(this.g, z, typeof base === 'function' ? base : hillCurve(base, amp, seed), top, low, ink, line, -330, 330, this.b.marked('far', this.kind)); }
  trees(z, f, x0, x1, n, h0, h1, kinds, opts = {}) { return addForest(this.g, this.rnd, z, f, x0, x1, n, h0, h1, opts.near ? this.b.bushMat : this.b.treeMat, { kinds, slope: 0.5, ...opts }); }
  // the ground behind the field, with patches of a second colour
  floor(color, spots, { z1 = -6, z0 = -56, n = 26 } = {}) {
    const fl = this.flats = new Flats(), g = new THREE.PlaneGeometry(680, z1 - z0).rotateX(-PI / 2), uv = g.attributes.uv, c = new THREE.Color(color).multiplyScalar(1.06), col = [];
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * (z1 - z0) / 17); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, this.b.marked('ground', this.kind)); m.position.set(0, -0.05, (z0 + z1) / 2); this.g.add(m);
    for (let i = 0; i < n; i++) { const z = z1 - 4 - this.rnd() * (z1 - z0 - 8), w = 2 + this.rnd() * 5; fl.blob((this.rnd() - 0.5) * 2.6 * (30 - z), z, w, w * 0.22, i, spots, -0.045); }
    return fl;
  }
  lay() { this.g.add(this.flats.kit.build(this.b.groundMat)); } // (once all the flat shapes are down)

  // the place's own pictures (tools/scenery/places.py): a list of [name, x, z, { y, s: size, flip, shade: 0 for no
  // shadow, layer }]. They're joined by layer and depth, and lie on soft shadows
  put(list, layer = 'props') {
    const sets = new Map();
    for (const [name, x, z, { y = 0, s = 1, flip = false, shade = y ? 0 : 1, layer: l = layer } = {}] of list) {
      const deep = Math.round(z / 8) * 8, key = l + deep;
      if (!sets.has(key)) sets.set(key, { l, deep, cards: [] });
      sets.get(key).cards.push([z, this.sheet.card(name, x, y, z - deep, s, flip)]);
      if (shade) { const q = this.sheet.size(name), k = Array.isArray(s) ? s[0] : s; this.shadow(x + (flip ? -q.mid : q.mid) * k, z, q.w * k * 0.56 * shade); }
    }
    for (const { l, deep, cards } of sets.values()) { const m = this.sheet.mesh(cards.sort((a, b) => a[0] - b[0]).map((c) => c[1]), l); m.position.z = deep; this.g.add(m); }
  }
  // the same picture again and again, side by side: walls, fences, railings along the back of the field
  row(name, z = -7.4, gap = 12, opts = {}) { const w = this.sheet.size(name).w - 0.12, list = []; for (let x = gap + w / 2; x < 66; x += w) list.push([name, x, z, { shade: 0, ...opts }], [name, -x, z, { shade: 0, ...opts }]); this.put(list); }
  shadow(x, z, w, d = 0.5 + w * 0.2) { (this.shadows ||= []).push(new THREE.PlaneGeometry(w * 2.2, d * 2.2).rotateX(-PI / 2).translate(x, 0.004, z + d * 0.1)); }
  // one picture of its own, for something that moves
  card(name, { x = 0, y = 0, z = 0, s = 1, flip = false, layer = 'props', parent = this.g } = {}) { const m = this.sheet.mesh([this.sheet.card(name, 0, 0, 0, s, flip)], layer); m.position.set(x, y, z); parent.add(m); return m; }
  // the skyline, as wide as the horizon: the picture, and its mirror image on either side
  far({ y = 0, z = -205, s = 1, name = 'far', layer = 'city', ground = true } = {}) {
    const { w, foot } = this.sheet.size(name);
    this.put([[name, 0, z, { y, s, shade: 0 }], [name, -w * s, z, { y, s, flip: true, shade: 0 }], [name, w * s, z, { y, s, flip: true, shade: 0 }]], layer);
    if (!ground) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 110).rotateX(-PI / 2), this.b.basic(layer, { color: this.sheet.info.base })); // (the ground goes on from there)
    m.position.set(0, y + foot * s + 0.06, z + 55); this.g.add(m);
  }
  // puffs that rise, grow and fade away into nothing
  smoke(x, y, z, size, { color = '#ffffff', rise = 7, n = 5, layer = 'cloud', speed = 0.16, drift = 0.35 } = {}) {
    const puffs = Array.from({ length: n }, () => this.model((k) => k.ball(1, color, [0, 0, 0]).ball(0.7, color, [0.8, -0.2, 0.1]).ball(0.62, color, [-0.8, -0.25, 0]), { layer, ink: size > 2 ? 0.05 : 0.08 }));
    this.move((dt, t, blow) => puffs.forEach((p, i) => { const k = (t * speed + i / n) % 1; p.position.set(x + k * k * rise * drift * Math.max(-3, Math.min(this.b.drift, 3)) + Math.sin(i * 2 + t * 0.6) * size * 0.2, y + k * rise, z); p.scale.setScalar(size * (0.25 + 0.75 * Math.sqrt(k)) * Math.min(1, (1 - k) * 4) + 0.001); }));
  }
  // things that go by on a line and come round again (pace: how fast now, 1 for as usual; afloat: up and down with the tide)
  convoy(models, { y = 0, z, speed, from = -110, to = 110, bob = 0, pace = () => 1, afloat = false }) {
    this.move((dt, t) => models.forEach((m, i) => { const L = to - from, x = ((m.position.x + dt * speed * pace() - from) % L + L) % L + from; m.position.set(x, y + (afloat ? seaAt(this) : 0) + (bob ? Math.sin(t * 1.3 + i * 2) * bob : 0), z); if (bob) m.rotation.z = Math.sin(t * 1.1 + i) * 0.03; }));
  }
}

// something that turns, faster in the wind
const spinner = (p, m, speed, wind = 0) => { let a = p.rnd() * 6; p.move((dt, t, blow) => { a += dt * (speed + wind * blow); m.rotation.z = -a; }); };
const sway = (p, m, speed, by, at = 0) => p.move((dt, t) => { m.rotation.z = at + Math.sin(t * speed + m.position.x) * by; });
const seaAt = (p) => -0.62 + 0.42 * p.b.weather.tide; // (how high the sea is, at the harbour)
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ---------- the places ----------

// ground: the kind of slab the field stands on (see GROUNDS in backdrop.js); with: what it shares with the
// meadow (the painted mountains, the skyline, the fence); still: no clouds, birds or balloons there
export const PLACES = {
  meadow: { ground: 'grass', with: ['mountains'] }, // (built in backdrop.js)

  // a ridge with wind turbines, a farm with its washing out, and two kites
  windfarm: { ground: 'grass', build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 6, 5, 2.6, '#b2e18d', '#92cb78', '#639f5d', 0.45), near = p.hill(-55, 2.2, 3, 0.7, '#a5de76', '#86c860', '#58994b', 0.32);
    p.floor('#8fd366', '#a2e07b').ribbon([[-30, -7], [-20, -15], [-24, -26], [-12, -38], [-14, -52]], 1.2, '#e9d9a6', -0.03);
    p.lay();
    const turbine = (x, y, z, s) => { const layer = z < -52 ? 'far' : 'props'; p.put([['mast', x, z, { y, s, shade: y ? 0 : 1 }]], layer); spinner(p, p.card('rotor', { x, y: y + 15.6 * s, z: z + 0.5, s, layer }), 0.5, 0.2); };
    turbine(-13, 0, -47, 1.05); turbine(25, 0, -43, 1.15); turbine(-44, near(-44) - 1, -56, 1.4); turbine(47, near(47) - 1, -56.5, 1.3);
    turbine(-62, mid(-62) - 1, -109, 1.7); turbine(-22, mid(-22) - 1, -109, 1.4); turbine(12, mid(12) - 1, -109, 1.3); turbine(66, mid(66) - 1, -109, 1.7);
    p.trees(-53.5, near, -120, 120, 26, 3.4, 5.4, ['pine', 'poplar', 'oak'], { floor: 0 }); p.trees(-106.5, mid, -170, 170, 44, 6, 9, ['pine', 'oak', 'oak2']);
    p.put([['farm', -29, -42], ['bent', -39.5, -36], ['bent', 34, -31, { s: 1.15 }], ['washing', -21, -20.5], ['hay', -32, -25], ['hay', -28.8, -26.5], ['hay', 17, -34], ['hay', 38, -24, { flip: true }],
      ['sheep', 16, -17], ['sheep', 19.4, -20, { flip: true, s: 0.9 }], ['sheep', 23.5, -17.5], ['sheep', 14.6, -26, { s: 0.85 }], ['sheep', 28, -25, { flip: true }], ['sheep', -14.5, -29, { s: 0.85 }],
      ['flowers', -13.5, -12.5], ['flowers', 25, -12], ['flowers', -30, -13.5, { flip: true }], ['flowers', 33, -16], ['flowers', 7, -40]]);
    const sock = p.card('sock', { x: 13.8, z: -11 }); p.shadow(13.8, -11, 1); // (it points where the wind blows)
    p.move((dt, t) => { const g = p.b.weather.feel.gust === null ? 1 : p.b.weather.gust * 5; sock.scale.x = Math.abs(g) < 0.15 ? (g < 0 ? -0.15 : 0.15) : Math.max(-1, Math.min(1, g)); sock.rotation.z = 0.02 * Math.sin(t * 5); });
    p.row('wall', -7.6, 13.5); p.put([['gate', -11.2, -7.5, { shade: 0 }]]);
    for (const [name, x, y, z] of [['kite1', -13, 16, -28], ['kite2', 16.5, 19, -34]]) {
      const kite = p.card(name, { z });
      p.move((dt, t) => { const g = p.b.weather.gust; kite.position.set(x + g * 5 + Math.sin(t * 0.8 + z) * 1.6, y - Math.abs(g) * 1.5 + Math.sin(t * 1.4 + x) * 1.1, z); kite.rotation.z = -0.3 - g * 0.5 + Math.sin(t * 1.9 + x) * 0.22; });
    }
  } },

  // soft ground: a wood of giant spotted mushrooms
  mushrooms: { ground: 'moss', build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 4.5, 4, 3.1, '#9fd6c9', '#83c0b4', '#5a978f', 0.45), near = p.hill(-55, 1.8, 2.2, 1.6, '#8fd6a4', '#72c08c', '#4a9169', 0.32);
    p.floor('#7ccf94', '#92dea4').ribbon([[-10, -7], [-14, -17], [-20, -25], [-18, -36], [-4, -48], [2, -56]], 1.1, '#d9cba8', -0.03);
    p.lay();
    p.put([-66, -40, -20, 6, 30, 58, 84].map((x, i) => [['big1', 'cluster', 'big2'][i % 3], x, -106, { y: mid(x) - 1, s: 1.7 + (i % 2) * 0.4, flip: i % 2 > 0 }]), 'far');
    p.put([['cluster', -52, -53.5, { y: near(-52) - 0.8, s: 1.2, shade: 0 }], ['big2', 47, -53.5, { y: near(47) - 0.8, s: 1.1, shade: 0 }], ['glow', 62, -53.5, { y: near(62) - 0.6, s: 1.3, shade: 0 }], ['big1', -70, -53.5, { y: near(-70) - 0.8, s: 1.1, shade: 0 }]]);
    p.trees(-106.5, mid, -170, 170, 30, 6, 9, ['pine', 'oak2']); p.trees(-53.6, near, -120, 120, 16, 3.6, 5.2, ['pine', 'birch'], { floor: 0 });
    p.put([['house', -22.5, -32, { s: 1.1 }], ['big1', 26, -37, { s: 1.15 }], ['big2', -36, -43, { s: 1.25 }], ['cluster', 17.5, -24], ['tree1', -30, -27], ['tree2', 36, -31, { s: 1.15 }], ['pine1', -44, -40], ['pine1', 43, -44], ['tree1', 16, -46, { s: 0.9 }], ['tree2', -14, -47],
      ['pond', -25, -19], ['glow', -14.5, -14.5], ['glow', 32.5, -20, { flip: true }], ['log', 24, -14], ['fern', -19.5, -13], ['fern', 30.5, -13.4], ['fern', 13.8, -17], ['fern', -34, -16, { s: 1.2 }], ['ring', 14.4, -12.6], ['ring', -31, -12.4, { flip: true }], ['cluster', -40, -24, { s: 0.8 }], ['fern', 39, -17, { s: 1.2 }]]);
    p.convoy([p.card('snail', { x: 20 })], { z: -10.4, speed: 0.3, from: -42, to: 42 });
    p.smoke(-19.3, 9.9, -32.4, 0.6, { rise: 5 });
    const spores = range(14, (i) => p.glow((k) => k.ball(0.1 + (i % 3) * 0.04, i % 2 ? '#fff6c8' : '#e6dcff'))), home = spores.map(() => [(p.rnd() - 0.5) * 60, 1 + p.rnd() * 9, -10 - p.rnd() * 24]);
    p.move((dt, t) => spores.forEach((f, i) => { const [x, y, z] = home[i]; f.position.set(x + Math.sin(t * 0.3 + i * 2) * 2.4, y + Math.sin(t * 0.5 + i) * 1.2, z); }));
  } },

  // things that turn: a funfair with a big wheel, a carousel, striped tents and a roller coaster
  fair: { ground: 'grass', with: ['balloons'], build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-112, 4, 4, 0.8, '#a6e2a2', '#86cf8d', '#5aa873', 0.45);
    p.trees(-110.5, mid, -170, 170, 44, 6, 9, ['oak', 'pine', 'oak2']);
    const fl = p.floor('#8bd977', '#9fe68a', { z0: -112 });
    fl.ribbon([[-60, -20], [-22, -19], [0, -21], [24, -19], [60, -21]], 2, '#f0dcae', -0.03); fl.ribbon([[2, -21], [6, -32], [20, -44], [30, -70]], 1.6, '#f0dcae', -0.031); fl.ribbon([[-3, -21], [-12, -30], [-24, -40], [-40, -66]], 1.6, '#f0dcae', -0.031);
    p.lay();
    // the big wheel; its cabins hang level
    const wx = 30, wy = 16, wz = -62, R = 13, S = 1.12;
    p.put([['legs', wx, wz - 0.6, { s: S }]], 'props');
    const wheel = p.card('wheel', { x: wx, y: wy * S, z: wz, s: S }), cabins = range(12, (i) => p.card(`cabin${(i % 5) + 1}`, { z: wz + 0.5, s: S }));
    p.move((dt, t) => { const a = t * 0.13; wheel.rotation.z = a; cabins.forEach((c, i) => { const q = a + (i / 12) * TAU; c.position.set(wx + Math.cos(q) * R * S, wy * S + Math.sin(q) * R * S, wz + 0.5); c.rotation.z = Math.sin(t * 1.1 + i) * 0.05; }); });
    // the roller coaster
    const track = new THREE.CatmullRomCurve3([[-86, 1.6], [-76, 1.6], [-62, 22], [-51, 3], [-40, 15], [-30, 3], [-21, 9], [-11, 1.6], [-2, 1.6]].map(([x, y]) => new THREE.Vector3(x, y, -86)));
    p.model((k) => { for (const o of [0, 0.7]) k.add(new THREE.TubeGeometry(track, 90, 0.2, 5), '#ff7a4a', [0, o * -0.6, -o]); for (let i = 1; i < 44; i++) { const q = track.getPointAt(i / 44); k.box(0.24, q.y + 0.6, 0.24, '#fff6e6', [q.x, q.y / 2 - 0.3, -86.4], { ink: false }); if (i < 43 && q.y > 4) { const r = track.getPointAt((i + 1) / 44), h = Math.min(q.y, r.y), L = Math.hypot(r.x - q.x, h); k.box(0.12, L, 0.12, '#f0dfc4', [(q.x + r.x) / 2, h / 2, -86.5], { turn: [0, 0, -Math.atan2(r.x - q.x, h)], ink: false }); } } }, { layer: 'far', ink: 0.08 });
    const cars = range(4, (i) => p.card(`car${(i % 3) + 1}`, { s: 1.25, layer: 'far' }));
    p.move((dt, t) => cars.forEach((c, i) => { const u = (t * 0.055 - i * 0.034 + 1) % 1, q = track.getPointAt(u), d = track.getTangentAt(u); c.position.set(q.x, q.y, -85.6); c.rotation.z = Math.atan2(d.y, d.x); c.visible = u > 0.01 && u < 0.99; }));
    // the carousel: its horses go round between the floor and the roof
    const cx = -24, cz = -33;
    p.put([['carousel', cx, cz]]);
    const horses = range(8, (i) => p.card(`horse${(i % 4) + 1}`, { s: 0.92 })), roof = p.card('roof', { x: cx, y: 6.2, z: cz + 4.6 });
    p.move((dt, t) => { horses.forEach((h, i) => { const a = t * 0.35 + (i / 8) * TAU; h.position.set(cx + Math.sin(a) * 4.9, 0.75 + Math.sin(t * 1.8 + i * 1.6) * 0.3, cz + Math.cos(a) * 3.2); h.scale.x = Math.cos(a) >= 0 ? 1 : -1; }); roof.rotation.z = Math.sin(t * 0.5) * 0.004; });
    p.put([['top1', -44, -48, { s: 1.15 }], ['top2', 48, -44, { s: 1.1 }], ['slide', -11, -52, { s: 1.05 }], ['swings', 14.5, -50], ['stall1', 18, -25], ['stall2', 24.5, -26], ['stall3', 31, -25], ['stall2', -37, -27], ['stall1', -43.5, -28, { flip: true }], ['stall3', 39, -28],
      ['booth', -14.2, -26], ['strong', 15.5, -15], ['balloons', -15, -13], ['balloons', 27, -13.5]]);
    p.trees(-60, () => 0, -90, -50, 8, 5, 7, ['oak', 'oak2'], { near: true }); p.trees(-58, () => 0, 56, 96, 8, 5, 7, ['oak', 'birch'], { near: true });
    p.row('bunting', -7.4, 12);
  } },

  // what's left of everything: a scrapyard, with cranes that pick things up by magnet
  scrapyard: { ground: 'gravel', build(p) {
    p.far({ y: -1 });
    p.hill(-108, 4, 3, 1.8, '#e2cdb0', '#d0b795', '#a18a6c', 0.5); p.hill(-62, 1.6, 1.8, 0.6, '#dcc6a4', '#cbb28c', '#9a8260', 0.34);
    p.floor('#d3bd98', '#e0cdab', { z0: -64 }).ribbon([[-60, -20], [-20, -18], [6, -22], [30, -18], [60, -21]], 1.9, '#bda37c', -0.03);
    p.lay();
    for (const [x, z, s, d] of [[-41, -44, 1.12, 1], [43, -48, 1.2, -1]]) {
      p.put([['crane', x, z, { s, flip: d < 0 }]]);
      sway(p, p.card('magnet', { x: x + d * 12.6 * s, y: 15.3 * s, z: z + 0.4, s: 1.05 }), 0.7, 0.13);
    }
    p.put([['heap1', -27, -36, { s: 1.15 }], ['heap2', 26, -39, { s: 1.15 }], ['heap3', -46, -30], ['heap3', 45, -32, { flip: true }], ['heap2', -58, -58, { s: 1.4, flip: true }], ['heap1', 8, -59, { s: 1.2 }], ['heap1', 64, -58, { s: 1.4, flip: true }], ['heap3', -10, -56, { s: 1.2 }],
      ['shack', -34, -23], ['bus', 33, -24], ['stack', -18.5, -20], ['stack', 40, -22], ['horseshoe', 18.5, -20, { s: 0.95 }], ['bales', -44, -19], ['robot', 14.2, -13], ['tyres', -26, -14], ['drums', 24, -13.4], ['bales', 33, -15.5, { s: 0.85 }], ['tyres', 42, -13, { flip: true }], ['drums', -36, -13.4, { flip: true }]]);
    p.row('fence', -7.5, 12);
    p.smoke(-31, 4.6, -23.6, 0.4, { rise: 4, color: '#e6dfe8' });
  } },

  // a factory: halls with gears turning on their walls, and a line of crates going under the presses
  factory: { ground: 'paving', build(p) {
    p.far({ y: -1 });
    p.hill(-112, 3, 2.4, 1.8, '#c3d3dd', '#aabfcc', '#7f98a8', 0.5);
    const fl = p.floor('#b9b8c9', '#c8c7d6', { z0: -114, n: 14 });
    fl.strip(-24.6, -17.4, '#8d8aa2', -0.03, 340); for (let x = -60; x < 60; x += 4) fl.patch([[x, -17.4], [x + 1, -17.4], [x + 2.2, -16.6], [x + 1.2, -16.6]], '#ffc928', -0.02);
    p.lay();
    p.put([['hall1', -44, -78, { s: 1.35, flip: true }], ['hall2', 0, -84, { s: 1.3 }], ['hall1', 46, -80, { s: 1.35 }], ['silos', 24, -76, { s: 1.3 }], ['silos', -20, -78, { s: 1.2 }]], 'far');
    p.put([['hall1', -31, -46, { s: 1.12 }], ['hall2', 33, -48, { s: 1.15 }], ['silos', 13, -52, { s: 0.95 }], ['silos', -11.5, -54, { s: 0.85, flip: true }], ['hall2', -60, -52, { s: 1.05, flip: true }], ['silos', -45.5, -48, { s: 0.9 }], ['hall1', 62, -52, { s: 1.05, flip: true }], ['pipes', -48, -34], ['lift', -43, -30, { flip: true }]]);
    p.smoke(-22.6, 13.4, -46.4, 1.2, { rise: 11 }); p.smoke(42, 14, -48.4, 1.2, { rise: 11 }); p.smoke(-55, 30, -205, 3.4, { rise: 20, n: 5, speed: 0.07 }); p.smoke(60, 34, -205, 3.4, { rise: 20, n: 5, speed: 0.07 });
    for (const [name, x, y, z, speed, s] of [['gear2', -30.6, 7.4, -45.2, 0.76, 0.8], ['gear3', 26, 5.8, -47.2, -0.45, 0.62], ['gear2', 28.4, 7.4, -47.1, 0.6, 0.6]]) spinner(p, p.card(name, { x, y, z, s }), speed);
    // the line: crates on a belt, going under two presses
    const w = p.sheet.size('belt').w - 0.3;
    p.put(range(11, (i) => ['belt', (i - 5) * w, -21.6, { shade: 0.6 }]).concat([['press', -20, -22], ['press', 20, -22, { flip: true }]]));
    p.convoy(range(14, (i) => p.card(`crate${(i % 4) + 1}`, { x: -52 + i * 7.9 })), { z: -21, y: 1.78, speed: 1.6, from: -56, to: 55, pace: () => (p.b.weather.feel.belt ?? 1) * 1.4 });
    for (const x of [-20, 20]) { const head = p.card('head', { x, y: 5, z: -20.7 }); p.move((dt, t) => { head.position.y = 5.1 - 1.2 * Math.max(0, Math.sin(t * 1.68 + (x > 0 ? 2 : 0))) ** 2; }); }
    p.put([['arm', -31, -25], ['arm', 31.5, -25.6, { flip: true }], ['arm', -9.5, -27, { s: 0.85 }], ['pipes', -38, -31], ['pipes', 20, -33, { s: 0.9 }], ['gear1', -14.4, -11.4, { y: 2.6, s: 0.8 }], ['panel', 18.6, -12.4], ['lift', 28.5, -13.6], ['lift', -27, -13.8, { flip: true }], ['panel', -36, -12.6, { flip: true }], ['gear3', 36, -11.6, { y: 2, s: 0.8 }]]);
    p.row('rail', -7.4, 12);
  } },

  volcano: { ground: 'ash', build(p) { fire(p, false); } },
  eruption: { ground: 'ash', build(p) { fire(p, true); } },

  // nothing holds you down: the moon, with a base, a rocket and a ringed planet in the sky
  moon: { ground: 'moon', still: true, build(p) {
    p.far({ y: -1 });
    p.hill(-108, 3.5, 4, 2.3, '#beb8de', '#a8a1cd', '#7d75ab', 0.45); const near = p.hill(-58, 1.2, 1.8, 1.2, '#d3cdea', '#bdb6da', '#8b83b6', 0.32);
    p.floor('#cdc8e6', '#d9d4ee', { n: 14, z0: -60 });
    p.lay();
    p.put([['base', -27, -40, { s: 1.15 }], ['rocket', 27, -42, { s: 1.12 }], ['green', 39, -34], ['solar', -44, -29], ['solar', 14, -33, { s: 0.9 }], ['lander', -14.5, -24], ['tanks', 41, -46], ['tanks', -45, -46], ['dish', 33.5, -24], ['crates', -30, -26.5], ['crates', 21, -28],
      ['crater', 17.5, -17, { shade: 0 }], ['crater', -24, -16.4, { s: 1.2, shade: 0 }], ['crater', -6, -36, { s: 0.9, shade: 0 }], ['crater', 38, -15, { s: 1.1, shade: 0 }], ['crater', -46, -20, { shade: 0 }], ['digger', 25, -14], ['flag', -13.6, -11.6], ['rocks1', -33, -12.6], ['rocks2', 14, -11.6], ['rocks1', 33.6, -10.8, { flip: true }], ['rocks2', -19.6, -11], ['rocks1', 3, -47, { s: 0.8 }],
      ['rocks1', -58, -56, { y: near(-58) - 0.8, s: 1.6, shade: 0 }], ['rocks2', 12, -56, { y: near(12) - 0.8, s: 1.6, shade: 0 }], ['rocks1', 60, -56, { y: near(60) - 0.8, s: 1.5, shade: 0 }]]);
    p.put([-60, -52, -43, -31, -22, -15.5, 16.5, 24, 30.5, 44, 52, 61].map((x, i) => [i % 2 ? 'rocks1' : 'rocks2', x, -7.4, { s: 0.55 + (i % 3) * 0.12, shade: 0.7, flip: i % 3 > 0 }]));
    // where things weigh less (the right, in Level 7), stones float up off the ground
    for (const [n, x, z, h, s] of [['rocks1', 13, -13, 5.6, 0.7], ['rocks2', 21.5, -18, 9.4, 0.8], ['rocks2', 8.5, -27, 13, 0.9], ['crates', 17, -30, 10.4, 0.75], ['rocks1', 35, -34, 17, 1.1], ['rocks1', 21, -40, 19.5, 1.1]]) {
      const c = p.card(n, { x, z, s });
      p.move((dt, t) => { const k = p.b.weather.lift; c.position.y = k * (h + Math.sin(t * 0.5 + x) * 0.9); c.rotation.z = k * 0.35 * Math.sin(t * 0.33 + z); });
    }
    p.convoy([p.card('rover', { x: 6 })], { z: -21.5, speed: 1.1, from: -46, to: 46 });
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
    fl.strip(-12, -6, '#f6dd9f', -0.02, 340); p.lay();
    // the beach slopes down into the sea, which comes in and goes out with the tide (and its foam with it)
    const SLOPE = 0.11, lie = (fn) => { const f = new Flats(), g = new THREE.Group(); fn(f); g.add(f.kit.build(p.b.groundMat)); p.g.add(g); return g; };
    const beach = lie((f) => f.strip(-22, 0, '#f6dd9f', 0, 340)); beach.position.set(0, -0.02, -12); beach.rotation.x = -SLOPE;
    const sea = lie((f) => { f.strip(-243, -11, '#4fb9e8', 0, 420); f.strip(-60, -11, '#5cc6ee', 0.01, 420); f.strip(-31, -11, '#7fd8f2', 0.02, 420); });
    const foam = lie((f) => { f.wavy(2.1, 0.5, 0.13, '#e6c27c', 0.012, 0.2); f.wavy(0.1, 0.75, 0.09, '#ffffff', 0.03, 1.1); }); foam.rotation.x = -SLOPE;
    p.move((dt, t) => { const y = seaAt(p) + 0.03 * Math.sin(t * 0.8); sea.position.y = y; foam.position.set(0, y + 0.03, -12 + (y + 0.02) / Math.tan(SLOPE)); });
    const waves = [0, 1, 2].map(() => p.model((k) => { for (let i = 0; i < 60; i++) { const z = -18 - Math.pow(p.rnd(), 1.4) * 165, w = 1.4 + p.rnd() * 3 - z * 0.02; k.add(new THREE.PlaneGeometry(w, 0.16 - z * 0.004), '#e4f8ff', [(p.rnd() - 0.5) * 2.6 * (30 - z), 0, z], { turn: [-PI / 2, 0, 0], ink: false }); } }, { layer: 'ground' }));
    p.move((dt, t) => waves.forEach((w, i) => { w.position.x = Math.sin(t * 0.5 + i * 2.1) * 1.6; w.position.y = seaAt(p) + 0.06 + 0.03 * Math.sin(t * 0.9 + i * 2.1); }));
    p.far({ y: 2.6, ground: false });
    // the lighthouse on its rock, its beam going round
    const lx = 27, lz = -50, S = 1.12;
    p.put([['lighthouse', lx, lz, { s: S, y: -0.4, shade: 0 }], ['stilts', -29, -36, { s: 1.12, y: 0.6, shade: 0 }], ['stilts', 56, -70, { s: 1.3, y: 1, shade: 0, flip: true }]]);
    const beam = new THREE.Group(); beam.position.set(lx, 17.3 * S, lz); p.g.add(beam);
    for (const s of [0, PI]) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 24, 16, 1, true).translate(0, -12, 0).rotateZ(PI / 2 + s), p.b.beamMat); beam.add(c); }
    p.move((dt, t) => { beam.rotation.y = t * 0.6; });
    // boats: sails up, bobbing along
    p.convoy([p.card('yacht1', { x: 4 })], { z: -34, y: -0.3, speed: 1.1, bob: 0.16, from: -60, to: 60, afloat: true });
    p.convoy([p.card('yacht2', { x: 20, s: 1.5, flip: true }), p.card('trawler', { x: -58, s: 1.3, flip: true })], { z: -72, y: -0.45, speed: -0.9, bob: 0.2, from: -90, to: 90, afloat: true });
    p.convoy([p.card('yacht3', { x: -10, s: 2.2, layer: 'far' }), p.card('yacht1', { x: 70, s: 2, layer: 'far' }), p.card('trawler', { x: -76, s: 2, layer: 'far' })], { z: -122, y: -0.55, speed: 1.2, bob: 0.3, from: -120, to: 120, afloat: true });
    p.convoy([p.card('trawler', { x: 33.5, s: 0.95 })], { z: -22, y: -0.25, speed: 0, bob: 0.07, afloat: true });
    p.put([['jetty', 19, -15.6, { y: 0.2, shade: 0 }], ['jetty', -44, -18, { y: 0.2, shade: 0, flip: true }], ['palm1', -14.6, -10.6], ['palm2', -17.4, -11.4], ['palm1', 37, -11, { flip: true }], ['palm2', 34.8, -10.2, { flip: true, s: 0.85 }], ['palm1', -40, -11, { s: 1.1 }],
      ['hut1', -23, -11], ['hut2', -27, -11], ['hut3', -31, -11], ['beach', 15.2, -9.6], ['gear', 26, -10], ['beach', -36, -8.8, { flip: true }], ['gear', -13.4, -8.4, { s: 0.8 }]]);
  } },

  // an old castle on its rock, a village at its foot with a church and a water mill, and a market by the field
  castle: { ground: 'grass', with: ['mountains'], build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, (x) => 5 + 5 * Math.exp(-(((x - 24) / 40) ** 2)) + Math.sin(x / 13) * 0.9, 0, 0, '#b4e6a0', '#90cf86', '#5a9e65', 0.45), near = p.hill(-55, 1.8, 2.6, 2.4, '#a8e58c', '#84cb70', '#519450', 0.32);
    p.floor('#93da74', '#a5e585').ribbon([[-8, -7], [-14, -16], [-4, -28], [8, -40], [14, -56]], 1.5, '#d8c08c', -0.032).ribbon([[-8, -7], [-14, -16], [-4, -28], [8, -40], [14, -56]], 1.2, '#efdcae', -0.03);
    p.flats.blob(37, -44, 9, 2.4, 1, '#c9b98a', -0.031).blob(37, -44, 8.4, 2, 1, '#6cc6ee', -0.025); p.lay();
    p.put([['keep', 21, -103, { y: 8.4 }]], 'far');
    p.trees(-106.5, mid, -170, -8, 32, 6, 9, ['oak', 'pine', 'oak2']); p.trees(-106.5, mid, 62, 170, 24, 6, 9, ['oak', 'pine', 'oak2']); p.trees(-53.5, near, -130, 120, 26, 3.8, 5.4, ['oak', 'birch', 'poplar'], { floor: 0 });
    p.put([['house2', -47, -52, { s: 0.95 }], ['church', -38, -49], ['house1', -27.5, -47], ['house3', -20.5, -50], ['house1', -34, -38, { flip: true }], ['house2', -26, -35], ['oak1', -42, -36], ['oak2', -20, -39, { s: 0.8 }],
      ['house3', 20, -50, { flip: true }], ['house2', 27, -47], ['mill', 33, -42], ['house1', 48, -48], ['oak2', 43, -40], ['oak1', 24, -38, { s: 0.75 }], ['oak1', 56, -36],
      ['well', -15.5, -14.5], ['stall1', -25, -17], ['stall2', -32.5, -20], ['cart', -20.5, -22.5], ['stall2', 17, -15, { flip: true }], ['targets', 25, -17], ['cart', 32, -22, { flip: true }], ['oak2', -40, -21], ['oak1', 40, -20]]);
    p.put([-61, -51.5, -42, -32.5, -23, 14, 23.5, 33, 42.5, 52, 61.5].map((x) => ['wall', x, -7.4, { shade: 0 }]));
    p.smoke(-25.4, 9.6, -47.4, 0.7, { rise: 6 }); p.smoke(29, 8.6, -47.4, 0.7, { rise: 6 }); p.smoke(-32, 9.6, -38.4, 0.6, { rise: 5 });
  } },

  // a frozen lake between snowy peaks, with log cabins and an igloo
  snow: { ground: 'snow', build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 5, 4, 2.7, '#eff7ff', '#d6e7f7', '#9fbbdc', 0.45), near = p.hill(-55, 1.7, 2.4, 0.3, '#ffffff', '#e2effb', '#a9c4e2', 0.32);
    const fl = p.floor('#f2f9ff', '#ffffff'); fl.blob(3, -25, 24, 8, 1, '#c6def0', -0.03); fl.blob(3, -25, 23, 7.3, 1, '#a4d6f2', -0.02); fl.blob(2, -25.6, 20.5, 5.9, 1, '#b9e3f8', -0.015);
    for (const [x, z, w] of [[-6, -24, 5], [8, -27, 6], [2, -21, 3], [-10, -28, 4]]) fl.patch([[x, z], [x + w, z - 0.5], [x + w - 0.4, z - 0.7], [x - 0.3, z - 0.2]], '#e6f7ff', -0.01);
    p.lay();
    const pines = (list, layer) => p.put(list.map(([x, z, s, y = 0], i) => [i % 2 ? 'pine1' : 'pine2', x, z, { s, y, flip: i % 3 > 0, shade: y ? 0 : 1 }]), layer);
    pines(range(34, (i) => { const x = -112 + i * 6.8 + Math.sin(i * 7) * 2; return [x, -106.6, 0.9 + ((i * 5) % 4) * 0.16, mid(x) - 1]; }), 'far');
    pines(range(26, (i) => { const x = -84 + i * 6.8 + Math.sin(i * 5) * 2.4; return [x, -53.6, 0.55 + ((i * 3) % 4) * 0.1, near(x) - 0.6]; }));
    pines([[-40, -46, 1.1], [-35, -48, 0.9], [-16, -46, 0.85], [15, -47, 0.8], [21, -49, 1], [41, -44, 1.2], [46, -40, 1], [-46, -36, 1.2], [-41, -30, 0.95], [40, -29, 1.05], [36, -20, 0.8], [-37, -19, 0.85], [-44, -22, 1.1]]);
    p.put([['lodge', -27, -40, { s: 1.05 }], ['cabin', 31, -39, { s: 1.1 }], ['igloo', 27, -19], ['tree', -17.5, -17.6, { s: 0.95 }], ['snowman', 15.4, -12.4], ['sled', -27, -13.6], ['ice', 33.6, -14], ['ice', -13.4, -36, { s: 0.8 }], ['drift', -34, -12.6], ['drift', 21, -11], ['drift', 13, -36], ['drift', -14.5, -10.6, { s: 0.7 }], ['sled', 43, -20, { flip: true }]]);
    p.put([-60, -51.5, -43, -34.5, -26, -17.5, 18, 26.5, 35, 43.5, 52, 60.5].map((x, i) => ['drift', x, -7.2, { s: [1.1, 0.75], shade: 0, flip: i % 2 > 0 }]));
    p.smoke(-24.2, 13.2, -40.4, 0.85, { rise: 7 }); p.smoke(33.2, 7.8, -39.4, 0.85, { rise: 7 });
  } },

  // a slope to build on: the Alps, with chalets, cows and a cable car
  alps: { ground: 'grass', with: ['balloons'], build(p) {
    p.far({ y: -1 });
    const slope = (a, b, c, d) => (x) => a + Math.max(0, x + 30) * b + Math.sin(x / 9 + d) * c;
    const mid = p.hill(-108, slope(2.6, 0.13, 1.8, 2.4), 0, 0, '#a4e08e', '#83cb76', '#55995a', 0.45), near = p.hill(-55, slope(0.2, 0.062, 0.7, 0.2), 0, 0, '#9ade79', '#7bc863', '#4f974a', 0.32);
    p.floor('#88d568', '#9be27b').ribbon([[-24, -7], [-12, -14], [-22, -24], [-6, -34], [-16, -46], [-10, -56]], 1.1, '#ead9ab', -0.03); p.lay();
    p.put(range(30, (i) => { const x = -106 + i * 7.4 + Math.sin(i * 7) * 2.4; return [i % 2 ? 'pine1' : 'pine2', x, -106.6, { y: mid(x) - 1, s: 0.85 + ((i * 5) % 4) * 0.14 }]; }).concat([['chalet1', -40, -107, { y: mid(-40) - 1.4, s: 1.5 }], ['chalet2', 34, -107, { y: mid(34) - 1.4, s: 1.4 }], ['barn', 2, -107, { y: mid(2) - 1.4, s: 1.4 }]]), 'far');
    p.put(range(22, (i) => { const x = -80 + i * 7.6 + Math.sin(i * 5) * 2.4; return [i % 2 ? 'pine2' : 'pine1', x, -53.6, { y: near(x) - 0.6, s: 0.5 + ((i * 3) % 4) * 0.09, shade: 0 }]; }));
    // the cable car: pylons up the hill, and cabins that go round
    const Z = -72, at = (x) => 15 + Math.max(0, x + 30) * 0.09 + 0.9 * Math.cos((x + 44) / 44 * TAU) - 0.9;
    p.put([-44, 0, 44, 88].map((x) => ['pylon', x, Z, { y: at(x) - 14.3 * 1.1, s: 1.1, shade: 0 }]), 'far');
    p.model((k) => { for (let i = -11; i < 11; i++) { const a = i * 9, b = a + 9; k.box(Math.hypot(9, at(b) - at(a)), 0.09, 0.09, '#5a5470', [a + 4.5, (at(a) + at(b)) / 2, Z + 0.2], { turn: [0, 0, Math.atan2(at(b) - at(a), 9)], ink: false }); } }, { layer: 'far', ink: 0.04 });
    const cars = range(3, (i) => p.card(`cabin${i + 1}`, { s: 1.05, layer: 'far' }));
    p.move((dt, t) => cars.forEach((c, i) => { const x = ((t * 2.4 + i * 66) % 198) - 99; c.position.set(x, at(x), Z + 0.4); c.rotation.z = Math.sin(t * 0.9 + i) * 0.04; }));
    p.put([['chalet1', -27, -38, { s: 1.15 }], ['chalet2', 29, -42, { s: 1.12 }], ['church', -42, -45], ['barn', 43, -36], ['barn', -13, -48, { s: 0.85, flip: true }], ['pine1', -36, -34], ['pine2', -18.5, -44, { s: 0.9 }], ['pine1', 19, -40], ['pine2', 38, -45, { s: 1.2 }], ['pine2', 36, -26], ['pine1', -44, -28, { s: 0.9 }],
      ['cow1', -19, -22], ['cow2', 18, -21], ['cow1', 24.5, -24, { flip: true }], ['cow2', -31, -20, { flip: true }], ['woodpile', -26.5, -26.5], ['woodpile', 38.5, -20, { flip: true }], ['sign', -14, -12], ['rocks', 15, -12], ['rocks', -34, -13], ['rocks', 31, -13.5, { flip: true }], ['cow2', 28, -15.5, { s: 0.95 }]]);
    p.row('fence', -7.4, 12.5);
    p.smoke(-24.8, 8.4, -38.4, 0.8, { rise: 6 }); p.smoke(31.6, 11.4, -42.4, 0.8, { rise: 6 });
  } },

  // old stones: a temple, an arch and an aqueduct, and somebody's dig
  ruins: { ground: 'dry', with: ['balloons'], build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 4.6, 4, 1.8, '#d3da94', '#bbc67d', '#8a975a', 0.45), near = p.hill(-55, 1.7, 2.2, 3, '#cdd985', '#b4c46d', '#83934d', 0.32);
    p.floor('#d3cf7f', '#e0dc93').ribbon([[0, -7], [-3, -16], [2, -30], [0, -44], [-4, -56]], 1.8, '#efe0b4', -0.03);
    p.lay();
    p.put([['columns', -52, -107, { y: mid(-52) - 1, s: 1.7 }], ['arch', 12, -107, { y: mid(12) - 1, s: 1.5 }], ['temple', 62, -107, { y: mid(62) - 1.4, s: 1.4, flip: true }]].concat(range(24, (i) => { const x = -108 + i * 9.4 + Math.sin(i * 7) * 2.6; return [i % 3 ? 'cypress1' : 'olive', x, -106.4, { y: mid(x) - 1, s: 0.9 + ((i * 5) % 4) * 0.13 }]; })), 'far');
    p.trees(-53.5, near, -120, 120, 26, 4.2, 6.2, ['poplar', 'birch', 'oak'], { floor: 0 });
    p.put([['temple', -29, -44, { s: 1.12 }], ['arch', 28, -43, { s: 1.12 }], ['columns', 42, -36], ['cypress1', -43, -38], ['cypress1', -46, -40, { s: 1.15 }], ['cypress1', 18.6, -45], ['cypress1', 36, -47, { s: 1.1 }], ['olive', -38, -26], ['olive', 31, -28], ['olive', 14.4, -49, { s: 0.9 }], ['cypress1', -13, -50, { s: 0.9 }],
      ['drums', 21, -22], ['lion', -14.6, -19.4], ['lion', 14.2, -17, { flip: true }], ['dig', -28, -21], ['jars', 27, -14.4], ['jars', -21, -12, { flip: true }], ['drums', -36, -14, { flip: true }], ['columns', 38, -19, { s: 0.6, flip: true }]]);
    p.row('wall', -7.5, 12.4);
  } },

  // in the middle of town: shops, traffic, a clock tower, and skyscrapers behind them
  downtown: { ground: 'paving', with: ['balloons'], build(p) {
    town(p);
    p.put(range(24, (i) => { const x = -115 + i * 10; return [i % 4 === 1 ? 'kiosk' : 'tree', x + Math.sin(i * 7) * 2, -112, { s: 1.7 + (i % 3) * 0.2 }]; }), 'far');
    p.put([['shop1', -52, -56, { s: 1.2 }], ['shop4', -39.6, -56, { s: 1.2 }], ['shop5', -26.6, -56, { s: 1.2 }], ['clock', -15.4, -58], ['shop6', 14.6, -56, { s: 1.15 }], ['shop3', 25.6, -56, { s: 1.2 }], ['shop2', 36.6, -56, { s: 1.2 }], ['shop1', 47.4, -56, { s: 1.2, flip: true }], ['shop4', 60, -56, { s: 1.2, flip: true }], ['shop3', -64, -56, { s: 1.2, flip: true }],
      ['tree', 5, -52.6], ['tree', -7.6, -52.6], ['fountain', -1.4, -52.8]]);
    p.put([['fountain', -24.6, -20, { s: 0.95 }], ['kiosk', 18, -22], ['cart', 26, -19.4], ['tree', -33, -25], ['tree', -15.6, -26], ['tree', 33, -25], ['bench', -31.6, -15.6], ['bench', 32.4, -15], ['hydrant', 14.2, -13.6], ['lamp', -19, -13.4], ['lamp', 22.6, -13.4], ['lamp', -39, -14], ['lamp', 40, -14], ['tree', 42, -22], ['tree', -43, -21], ['kiosk', -47, -24, { flip: true }]]);
    p.row('rail', -7.4, 12);
  } },

  // where it all comes from: Claw Inc.'s own tower at dusk, with its trucks, its store and searchlights
  headquarters: { ground: 'paving', build(p) {
    town(p);
    const x = 13, z = -98, S = 1.06, H = 49 * S;
    p.put([['hq', x, z, { s: S }]].concat(range(24, (i) => [['tree', 'boxes', 'tree', 'tree', 'pieces'][i % 5], -115 + i * 10 + Math.sin(i * 7) * 2, -112, { s: 1.7 + (i % 3) * 0.2 }])), 'far');
    const sign = p.b.sign('CLAW INC.'); sign.position.set(x + 0.2, H - 9.6 * S, z + 1); sign.scale.setScalar(16.4); p.g.add(sign);
    p.put([['hangar', -31, -58, { s: 1.1 }], ['hangar', 40, -60, { s: 1.05, flip: true }], ['boxes', -52, -54], ['boxes', 58, -56, { flip: true }], ['tree', -14, -54], ['tree', 27, -56], ['tree', -4, -55, { s: 0.9 }]]);
    p.put([['pad', -26, -22], ['boxes', 32, -27, { s: 0.95 }], ['pieces', 20, -19.4], ['truck', -39, -27], ['banner', -14.6, -14.6], ['banner', 14, -14.6], ['topiary', -19.4, -13.4], ['topiary', 25.4, -13.4], ['topiary', 8.4, -30, { s: 0.9 }], ['topiary', -8.4, -30, { s: 0.9 }], ['pieces', -35, -13.6, { flip: true }], ['lamp', -31, -31], ['lamp', 17, -31], ['fountain', 0, -29, { s: 0.8 }], ['cart', 33, -14], ['truck', 44, -19, { flip: true }], ['banner', 40, -13.4], ['banner', -44, -13.4]]);
    p.row('rail', -7.4, 12);
    p.convoy([p.card('truck', { x: 30, s: 1.05 })], { z: -40.4, speed: 5, from: -64, to: 64 });
    for (const [sx, a, s] of [[-12, 0.35, 0.3], [34, -0.3, 0.24], [-46, 0.2, 0.2], [58, -0.25, 0.27]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(7, 74, 18, 1, true).rotateX(PI).translate(0, 37, 0), p.b.beamMat); c.position.set(sx, 0, -112); p.g.add(c); p.move((dt, t) => { c.rotation.z = a * -1 + Math.sin(t * s + sx) * 0.34; }); }
  } },

  // things falling from the sky: a desert with pyramids, meteors that already landed, and an observatory
  desert: { ground: 'sand', build(p) {
    p.far({ y: -1 });
    p.hill(-108, 4.4, 5, 0.6, '#fadf9f', '#edc881', '#c4995c', 0.45); const near = p.hill(-55, 1.6, 2.6, 2.2, '#fde8ad', '#f3d38d', '#cba564', 0.32);
    p.floor('#f7dc98', '#fde8b2');
    p.lay();
    p.put([['oasis', -42, -106, { y: 4.4, s: 1.7 }], ['ruin', 44, -106, { y: 4, s: 1.8 }]], 'far');
    // the observatory: its dome looks from side to side
    p.put([['observatory', 31, -46, { s: 1.12 }]]);
    const top = p.card('scope', { x: 31, y: 5.4 * 1.12, z: -45.8, s: 1.12 });
    p.move((dt, t) => { top.scale.x = 0.93 + 0.07 * Math.sin(t * 0.3); });
    p.put([['oasis', -27, -40, { s: 1.15 }], ['tent', -38, -29], ['tent', -14.5, -46, { s: 0.85, flip: true }], ['camel', -30.6, -25], ['camel', -26, -27, { flip: true, s: 0.95 }], ['camel', 43, -30, { flip: true }], ['ruin', 17, -34], ['jeep', 33, -22], ['meteor1', -18.6, -19], ['meteor1', 22.6, -25.6, { flip: true }], ['meteor2', 15, -13.4], ['meteor2', -33, -14.4, { flip: true }], ['cactus1', -13.2, -13.6], ['cactus1', 27, -15], ['cactus2', 39, -17], ['cactus2', -24.4, -12.6], ['cactus1', -44, -18, { flip: true }], ['rocks', 34, -13], ['rocks', -38.4, -20, { flip: true }], ['skull', 21, -11], ['rocks', 42, -40, { s: 1.4 }],
      ['cactus1', -56, -53.6, { y: near(-56) - 0.6, shade: 0, s: 1.1 }], ['cactus2', 10, -53.6, { y: near(10) - 0.6, shade: 0 }], ['cactus1', 52, -53.6, { y: near(52) - 0.6, shade: 0, s: 1.2 }], ['rocks', -72, -53.6, { y: near(-72) - 0.8, shade: 0, s: 1.6 }]]);
    p.put([-58, -48, -38.5, -28.5, -19, 17, 26.5, 37, 47, 57].map((x, i) => ['rocks', x, -7.4, { s: 0.42 + (i % 3) * 0.1, shade: 0.7, flip: i % 2 > 0 }]));
    p.smoke(-18.6, 2.7, -19.4, 0.55, { color: '#cdb3b0', rise: 4.5, n: 4 }); p.smoke(22.6, 2.7, -26, 0.6, { color: '#cdb3b0', rise: 5, n: 4 });
  } },

  // red rock towers, an arch, an old mine, and a wooden railway bridge with a train on it
  canyon: { ground: 'red', with: ['balloons'], build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 3, 3.4, 2.2, '#f0a76c', '#db8c52', '#a96238', 0.45); const near = p.hill(-50, 1, 1.4, 0.5, '#f4b27a', '#e4975e', '#b27044', 0.32);
    p.put([['butte', -50, -109, { y: mid(-50) - 2, s: 1.7 }], ['butte', 46, -109, { y: mid(46) - 2, s: 1.6, flip: true }], ['butte', 82, -109, { y: mid(82) - 2, s: 2 }], ['butte', -92, -109, { y: mid(-92) - 2, s: 2, flip: true }]], 'far');
    const fl = p.floor('#eda066', '#f6b57e', { z0: -76 }), river = [[-60, -32], [-30, -29], [-8, -33], [14, -28.6], [40, -32], [70, -29]]; fl.ribbon(river, 2.9, '#c98a5a', -0.032); fl.ribbon(river, 2.3, '#5fc3dc', -0.03); fl.ribbon(river, 1.6, '#86daea', -0.02);
    p.lay();
    // the railway bridge across the valley, and the train on it
    const top = 11.6, z = -66;
    p.put(range(39, (i) => ['span', (i - 19) * 7, z, { shade: 0 }]), 'far');
    const train = ['engine', 'wagon4', 'wagon1', 'wagon2', 'wagon3'].map((n) => p.card(n, { layer: 'far' }));
    const puffs = range(4, () => p.model((k) => k.ball(0.8, '#ffffff').ball(0.55, '#ffffff', [0.7, -0.1, 0]), { layer: 'cloud', ink: 0.08 }));
    p.move((dt, t) => { const x = ((t * 5) % 240) - 105; train.forEach((w, i) => w.position.set(x - (i ? 1 + i * 5.7 : 0), top, z + 0.5)); puffs.forEach((q, i) => { const u = (t * 0.7 + i / 4) % 1; q.position.set(x + 2.2 - u * 7, top + 5 + u * 3.2, z + 0.4); q.scale.setScalar(0.3 + u * 1.1 * Math.min(1, (1 - u) * 3)); }); });
    p.put([['arch', 29, -43, { s: 1.1 }], ['hoodoo', -40, -42, { s: 1.25 }], ['mine', -25, -39, { s: 1.1 }], ['station', 40, -23], ['tank', 16.4, -22], ['pump', -34.6, -22], ['cart', -20.6, -17.6], ['hoodoo', 47, -40, { flip: true }], ['cactus1', -13.8, -13], ['cactus1', 22.4, -17], ['cactus2', 15, -11.8], ['cactus2', -28.6, -13.6], ['cactus1', 33, -12.6, { flip: true }], ['cactus1', -44, -16], ['cactus2', 13.8, -40, { s: 1.2 }],
      ['cactus1', -58, -48.6, { y: near(-58) - 0.6, shade: 0 }], ['cactus1', 10, -48.6, { y: near(10) - 0.6, shade: 0, s: 0.9 }], ['cactus2', 58, -48.6, { y: near(58) - 0.6, shade: 0, s: 1.2 }]]);
    spinner(p, p.card('vanes', { x: -34.6, y: 8.35, z: -21.7 }), 0.7, 0.4);
    p.row('rail', -7.5, 12.6);
  } },

  // lights out: a camp in the woods, with a fire, lanterns and fireflies
  camp: { ground: 'grass', build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 5.4, 4, 0.9, '#8fd094', '#73ba80', '#4a8a62', 0.45), near = p.hill(-55, 1.8, 2, 2, '#83c97e', '#69b36a', '#43834e', 0.32);
    const fl = p.floor('#74c266', '#86d077'); fl.blob(15, -19, 5.6, 2.1, 1, '#d8bd86', -0.03); fl.ribbon([[13, -8], [16, -14], [22, -26], [16, -40], [20, -56]], 1, '#d8bd86', -0.031); p.lay();
    const wood = (n, x0, dx, z, f, s) => range(n, (i) => { const x = x0 + i * dx + Math.sin(i * 7) * dx * 0.36; return [i % 5 === 4 ? 'birch' : i % 2 ? 'pine1' : 'pine2', x, z + (i % 2) * 0.7, { y: f(x) - 1, s: s * (0.8 + ((i * 5) % 4) * 0.12), flip: i % 3 > 0, shade: 0 }]; });
    p.put(wood(52, -112, 4.4, -107, mid, 1), 'far'); p.put(wood(36, -84, 4.8, -54, near, 0.72));
    p.put([['pine1', -44, -45], ['pine2', -38, -46], ['pine1', -20, -46], ['pine2', -14, -47], ['birch', -48, -38], ['pine1', 40, -45, { s: 1.1 }], ['pine2', 46, -40, { s: 1.1 }], ['birch', 14, -48], ['pine2', 34, -47], ['pine1', -46, -26], ['pine2', 45, -25],
      ['cabin', -29, -42, { s: 1.12 }], ['van', 33, -36, { s: 1.15 }], ['dome', 23.5, -30], ['tent1', -31, -26], ['tent2', -20, -28, { flip: true }], ['tent3', 38, -23], ['hammock', -41, -19], ['pond', 17, -38, { s: 0.9 }], ['table', -28.6, -16.4], ['canoe', 28.4, -14.6], ['log', 10.4, -18.6], ['log', 20, -19, { flip: true }], ['sign', -11.8, -11.6], ['owl', 13.4, -12.2], ['rocks', 24, -12.6], ['rocks', -34, -12.6, { flip: true }]]);
    // the fire
    p.model((k) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; k.ball(0.36, i % 2 ? '#a59cb5' : '#b9b3c4', [15 + Math.cos(a) * 1.35, 0.16, -19 + Math.sin(a) * 0.9]); } for (const a of [0.5, -0.5, 2.2, 1.4]) k.tube(0.16, 0.16, 1.9, '#8a5a2e', [15, 0.35, -19], { turn: [PI / 2, 0, a] }); }, { ink: 0.05 });
    const flames = ['#ff7a2a', '#ffb03a', '#ffe98a'].map((c, i) => p.glow((k) => k.add(new THREE.ConeGeometry(0.85 - i * 0.24, 2.3 - i * 0.6, 9), c, [0, (2.3 - i * 0.6) / 2, i * 0.35]).ball(0.85 - i * 0.24, c, [0, 0.1, i * 0.35], { scale: [1, 0.6, 0.8] }), { at: [15, 0.3, -19] }));
    p.move((dt, t) => flames.forEach((f, i) => { f.scale.set(1 + 0.12 * Math.sin(t * 9 + i * 2), 1 + 0.22 * Math.sin(t * 11 + i * 1.7), 1); f.rotation.z = 0.12 * Math.sin(t * 7 + i); }));
    p.smoke(15, 3, -19, 0.4, { rise: 5, n: 3, color: '#d9d3dc', speed: 0.2 }); p.smoke(-26.4, 9.4, -42.4, 0.7, { rise: 7, color: '#d9d3dc' });
    // lanterns on a line between two posts
    const F = ['#ff5d6c', '#ffc928', '#4a9dff', '#3fd07f', '#b98cff'];
    p.model((k) => { for (const x of [-26, -13]) k.tube(0.12, 0.16, 5, '#8a5a2e', [x, 2.5, -14]); for (let i = 0; i < 12; i++) k.box(1.12, 0.06, 0.06, '#5a4a5a', [-25.5 + i * 1.09, 4.8 - Math.sin((i + 0.5) / 12 * PI) * 0.9, -14], { turn: [0, 0, -Math.cos((i + 0.5) / 12 * PI) * 0.22], ink: false }); for (let i = 1; i < 6; i++) k.ball(0.34, F[i - 1], [-26 + i * 2.17, 4.4 - Math.sin(i / 6 * PI) * 0.9, -14]); }, { ink: 0.05 });
    p.glow((k) => { for (let i = 1; i < 6; i++) k.ball(0.4, ['#ffb0a0', '#ffe9a0', '#b0dcff', '#b0ffcf', '#e4ccff'][i - 1], [-26 + i * 2.17, 4.4 - Math.sin(i / 6 * PI) * 0.9, -13.95]); }, { night: true });
    const flies = range(16, () => p.glow((k) => k.ball(0.13, '#e8ff8a'), { night: true })), home = flies.map(() => [(p.rnd() - 0.5) * 56, 1 + p.rnd() * 5, -10 - p.rnd() * 20]);
    p.move((dt, t) => flies.forEach((f, i) => { const [x, y, z] = home[i]; f.position.set(x + Math.sin(t * 0.5 + i * 3) * 2.2, y + Math.sin(t * 0.8 + i) * 0.8, z); f.scale.setScalar(0.5 + 0.7 * Math.max(0, Math.sin(t * 2 + i * 1.7))); }));
    p.row('fence', -7.5, 12.4);
  } },

  // mixed up in the head from all the sugar: candy land
  candy: { ground: 'candy', build(p) {
    p.far({ y: -1 });
    const mid = p.hill(-108, 5, 4.4, 2.9, '#ffc0e4', '#fba6d6', '#cf76ab', 0.45), near = p.hill(-55, 2, 2.6, 0.9, '#fff3c4', '#ffe39c', '#d9a868', 0.32);
    const fl = p.floor('#ffcfe9', '#ffe2f3'), river = [[-70, -28], [-34, -30], [-12, -26], [10, -31], [34, -27], [70, -30]]; fl.ribbon(river, 2.6, '#8a5236', -0.03); fl.ribbon(river, 1.9, '#a5683f', -0.02); for (const [x, z] of [[-24, -28.8], [-4, -27.4], [16, -29.8], [36, -27.6]]) fl.blob(x, z, 2.4, 0.3, 1, '#c98a5c', -0.012);
    p.lay();
    const N = ['lolly1', 'floss1', 'cane1', 'cake1', 'lolly2', 'floss2', 'cone1', 'gums'];
    p.put(range(24, (i) => { const x = -108 + i * 9.4 + Math.sin(i * 7) * 2; return [N[(i * 3) % 8], x, -106.6, { y: mid(x) - 1, s: 1.3 + ((i * 5) % 3) * 0.2, flip: i % 2 > 0 }]; }), 'far');
    p.put(range(20, (i) => { const x = -80 + i * 8.4 + Math.sin(i * 5) * 2; return [N[(i * 5 + 2) % 8], x, -53.6, { y: near(x) - 0.6, s: 0.72 + (i % 3) * 0.12, shade: 0, flip: i % 2 > 0 }]; }));
    p.put([['house', -28, -42, { s: 1.15 }], ['big', 28, -44, { s: 1.08 }], ['lolly1', -38, -38, { s: 1.15 }], ['lolly2', 39, -39, { s: 1.15 }], ['floss1', -16.6, -44], ['floss2', 16.4, -46], ['cone1', -43, -44, { s: 1.2 }], ['floss2', 45, -44, { s: 1.2 }],
      ['donut', -34, -19], ['fountain', 24.6, -21], ['cake1', 33.6, -20, { s: 0.95 }], ['cake2', -40.5, -22], ['cake2', -15.4, -18.6, { s: 0.8 }], ['lolly3', 16.6, -17], ['macaron', -22, -12.8], ['cane1', -29, -13.4], ['cane2', 29, -13.4], ['gums', 21, -11.8], ['gums', -28.6, -12, { flip: true }], ['choc', 36.6, -12.8], ['cane2', -45, -18], ['lolly1', 43, -22]]);
    p.row('fence', -7.4, 12.4);
  } },

  // odd shapes: a giant's toys
  toys: { ground: 'mat', with: ['balloons'], build(p) {
    p.far({ y: -1 });
    p.hill(-108, 4.4, 4, 2.4, '#ffe3b0', '#fbd092', '#cfa264', 0.45); const near = p.hill(-55, 1.6, 2, 1.5, '#c8f0c0', '#aee0a8', '#79b37c', 0.32);
    const fl = p.floor('#ffe7a8', '#ffefc4', { n: 0 }); for (let i = -9; i <= 9; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 0) fl.patch([[i * 8 - 4, -8 - j * 8], [i * 8 + 4, -8 - j * 8], [i * 8 + 4, -16 - j * 8], [i * 8 - 4, -16 - j * 8]], ['#ffc9d6', '#c4e4ff', '#c9f2cf', '#e2d2ff'][(i + 9 + j * 2) % 4], -0.04); p.lay();
    p.put([['castle', -46, -106, { y: 3.4, s: 1.7 }], ['rainbow', 6, -107, { y: 2.4, s: 2.1 }], ['blocks', 50, -106, { y: 3, s: 1.6 }], ['rings', -80, -106, { y: 3, s: 1.8 }], ['bear', 82, -106, { y: 3, s: 2 }]], 'far');
    p.put(range(16, (i) => { const x = -78 + i * 10.4; return [['tree', 'cube', 'tree', 'ball'][i % 4], x, -53.6, { y: near(x) - 0.7, s: 0.8 + (i % 3) * 0.12, shade: 0 }]; }));
    p.put([['bear', -28, -41, { s: 1.6 }], ['castle', 30, -42, { s: 1.15 }], ['blocks', -43, -36, { s: 1.05 }], ['rainbow', 12, -49, { s: 0.95 }], ['crayons', -13, -46], ['horse', 42, -29, { flip: true }], ['tree', -36, -46, { s: 1.2 }], ['tree', 44, -46, { s: 1.2 }], ['tree', 20, -50],
      ['rings', -17.6, -24, { s: 0.9 }], ['robot', 26, -24.4], ['jack', -34, -23.6], ['duck', 17.6, -23.4], ['ball', 34.6, -23], ['cube', -13.8, -13.2, { s: 0.8 }], ['drum', 15.4, -13.2], ['top', -22, -13], ['xylo', 25, -12.8], ['crayons', -31.6, -13, { s: 0.85 }], ['duck', 36, -12.8, { s: 0.7, flip: true }]]);
    // a wooden train, going round and round, and a plane
    const w = p.sheet.size('track').w - 0.05; p.put(range(16, (i) => ['track', (i - 7.5) * w, -18.6, { shade: 0 }]));
    p.convoy([p.card('loco', { x: 0 }), p.card('wagon1', { x: -4.6 }), p.card('wagon2', { x: -8.6 }), p.card('wagon3', { x: -12.6 })], { z: -18.2, y: 0.16, speed: 2.4, from: -62, to: 62 });
    const plane = p.card('plane', { s: 0.95 });
    p.move((dt, t) => { const x = ((t * 4.6 + 40) % 150) - 75; plane.position.set(x, 17 + Math.sin(t * 0.7) * 1.8, -36); plane.rotation.z = Math.cos(t * 0.7) * 0.12; });
    p.row('rail', -7.4, 12.2);
  } },
};

// ---------- what two places share ----------

// lava country: basalt, spatter cones, lava falls, pools that bubble; `wild`: with two volcanoes going off
function fire(p, wild) {
  p.far({ y: -1 });
  const craters = wild ? [[-50, 34, 7], [58, 38, 7.4]] : [[34, 34, 7.4], [-82, 21, 4.4]];
  for (const [x, y, s] of craters) { p.smoke(x, y + 3, -208, s, { color: wild ? '#5b4560' : '#7d6478', rise: 34, n: 6, speed: 0.06, drift: 0.5 }); p.smoke(x + 1, y + 1, -207, s * 0.6, { color: wild ? '#b8564a' : '#d98a6c', rise: 12, n: 3, speed: 0.09 }); }
  const mid = p.hill(-108, 3, 3.4, 2.7, wild ? '#62506a' : '#83708a', wild ? '#4e3f58' : '#6d5b76', '#3a2f46', 0.45), near = p.hill(-55, 1.1, 1.8, 0.6, wild ? '#6c5870' : '#8f7a90', wild ? '#57465f' : '#78647e', '#40334a', 0.32);
  p.floor(wild ? '#66546a' : '#89748a', wild ? '#725e74' : '#958096'); p.lay();
  // pools of lava, crusted at the edges, with bubbles (they grow, meet and rise with the game's: see weather.js)
  const pools = POOLS, crust = new Flats(), hot = new Flats();
  pools.forEach(([x, z, w, d], i) => { crust.blob(x, z, w + 0.8, d + 0.45, i, '#3d3048', -0.03); hot.blob(x, z, w, d, i, '#ff6a2a', -0.02); hot.blob(x, z - 0.1, w * 0.78, d * 0.7, i, '#ff9d2e', -0.012); hot.blob(x + 0.4, z - 0.1, w * 0.4, d * 0.32, i + 1, '#ffd45a', -0.006); });
  // and a river of it, from the foot of the falls to the first pool
  const m = wild ? -1 : 1, river = [[-28, -44], [-24, -39], [-29, -34], [-33, -30], [-26, -25], [-19, -23], [-15, -21]].map(([x, z]) => [x * m, z]);
  if (wild) river.splice(3, 4, [30, -32], [24, -30.5], [18, -30]);
  crust.ribbon(river, 2.1, '#3d3048', -0.029); hot.ribbon(river, 1.5, '#ff6a2a', -0.019); hot.ribbon(river, 0.95, '#ff9d2e', -0.011); hot.ribbon(river, 0.4, '#ffd45a', -0.005);
  p.g.add(crust.kit.build(p.b.groundMat), hot.kit.build(p.b.brightMat));
  const bubbles = pools.map(() => p.glow((k) => k.ball(0.5, '#ffb03a').ball(0.3, '#ffe08a', [0.1, 0.2, 0.25])));
  p.move((dt, t) => bubbles.forEach((b, i) => { const [x, z, w, d] = pools[i], n = Math.floor(t * 0.7 + i * 0.37), u = (t * 0.7 + i * 0.37) % 1; b.position.set(x + Math.sin(n * 7 + i) * w * 0.6, Math.max(0, p.b.weather.height) + 0.05 + u * 0.2, z + Math.sin(n * 3 + i) * d * 0.5); b.scale.setScalar(u < 0.85 ? u * (p.b.weather.height > 0 ? 1.9 : 1.3) : 0.001); }));
  // slabs of crust: they lie about until the lava lifts them, then drift on it
  const slabs = [[15, -11.4, 0.8], [-33, -12, 1], [-9, -17, 0.8], [25, -21, 1], [-22, -25, 0.9], [38, -31, 1.2], [-44, -34, 1.2], [6, -36, 1]].map(([x, z, s], i) => [p.card('crust', { x, z, s, flip: i % 2 > 0 }), x]);
  p.move((dt, t) => slabs.forEach(([m, x], i) => { const y = Math.max(0, p.b.weather.height), k = Math.min(1, y * 2); m.position.set(x + k * 2.2 * Math.sin(t * 0.11 + i * 2), y - k * 0.12 + k * 0.06 * Math.sin(t * 1.1 + i), m.position.z); m.rotation.z = k * 0.05 * Math.sin(t * 0.8 + i * 1.7); }));
  const N = ['spire1', 'basalt1', 'spire2', 'basalt2', 'spire1'];
  p.put(range(17, (i) => { const x = -106 + i * 13 + Math.sin(i * 7) * 3; return [N[(i * 3) % 5], x, -106.6, { y: mid(x) - 1.2, s: 1.3 + ((i * 5) % 3) * 0.25, flip: i % 2 > 0 }]; }), 'far');
  p.put(range(15, (i) => { const x = -78 + i * 11 + Math.sin(i * 5) * 2.6; return [N[(i * 3 + 1) % 4], x, -53.6, { y: near(x) - 0.7, s: 0.62 + (i % 3) * 0.12, shade: 0, flip: i % 2 > 0 }]; }));
  p.put([['falls', wild ? 28 : -28, -45, { s: 1.2, flip: wild }], ['arch', wild ? -28 : 28, -43, { s: 1.15 }], ['hornito', 26, -24, { s: 1.15 }], ['hornito', -40, -40, { s: 1.4 }], ['spire1', 42, -39], ['spire1', -42, -25, { flip: true }], ['spire2', 14.4, -40], ['basalt1', -16, -48, { s: 0.85 }], ['basalt1', 42, -26, { flip: true, s: 0.9 }], ['hut', wild ? 35 : -24, wild ? -22 : -24, { flip: wild }], ['hornito', -20, -29, { s: 0.7 }],
    ['spire2', -31, -19], ['basalt2', 26.4, -18.4], ['dead', -21.4, -14], ['dead', 21.4, -13.6, { flip: true }], ['dead', -38, -17, { s: 1.2 }], ['bombs', -14.2, -11.8], ['vent', 39, -13.4], ['bombs', 28.4, -11.4, { flip: true }], ['vent', -13, -32]]);
  p.row('ridge', -7.4, 12);
  for (const [x, y, z] of [[39, 0.8, -13.6], [-13, 0.8, -32.2]]) p.smoke(x, y, z, 0.55, { color: '#efe2e6', rise: 6, n: 4, speed: 0.16, layer: 'far' });
  if (!wild) return;
  // and it's going off: burning rocks thrown out of the craters, each with a tail of fire
  const bombs = range(9, () => { const g = new THREE.Group(); g.add(p.glow((k) => k.ball(0.95, '#e8481f', [0, -1.5, -0.3], { scale: [0.8, 1.5, 0.8] }).ball(0.95, '#ff8a2e', [0, -0.75, 0], { scale: [0.95, 1.4, 0.9] }).ball(0.72, '#ffd45a', [0, -0.35, 0.5], { scale: [0.9, 1.2, 0.8] })), p.model((k) => k.ball(0.85, '#5c4658', [0, 0.25, 0.7]), { layer: 'far', ink: 0.12 })); p.g.add(g); return g; });
  p.move((dt, t) => bombs.forEach((b, i) => {
    const n = Math.floor(t * 0.3 + i / 9), u = (t * 0.3 + i / 9) % 1, [x, y] = craters[i % 2], v = Math.sin(n * 13 + i * 5) * 44, up = 62 - 184 * u;
    b.position.set(x + v * u, y - 2 + 62 * u - 92 * u * u, -205 - (i % 3)); b.rotation.z = Math.atan2(up, v) - PI / 2; b.scale.setScalar(u > 0.93 ? 0.001 : 1.1 + (i % 3) * 0.3);
  }));
}

// a street with traffic, under a skyline
function town(p) {
  p.far({ y: -1 });
  const fl = p.floor('#b9b6c9', '#c3c0d2', { z0: -204, n: 0 });
  fl.strip(-46, -34, '#8d8aa2', -0.03, 340); fl.strip(-46.5, -46, '#e8e6f0', -0.028, 340); fl.strip(-34, -33.5, '#e8e6f0', -0.028, 340);
  for (let x = -120; x < 120; x += 6) fl.patch([[x, -40.2], [x + 3, -40.2], [x + 3, -39.8], [x, -39.8]], '#fff3c4', -0.02);
  for (let i = 0; i < 6; i++) fl.patch([[-3.4 + i * 1.3, -45], [-2.6 + i * 1.3, -45], [-2.6 + i * 1.3, -35], [-3.4 + i * 1.3, -35]], '#e8e6f0', -0.019);
  for (let i = -14; i <= 14; i++) fl.patch([[i * 6 - 0.06, -33.5], [i * 6 + 0.06, -33.5], [i * 5 + 0.05, -6], [i * 5 - 0.05, -6]], '#a5a2b8', -0.03); for (const z of [-14, -20, -27]) fl.strip(z - 0.06, z + 0.06, '#a5a2b8', -0.029, 340);
  p.lay();
  const bus = !!p.sheet.info.pics.bus;
  p.convoy([p.card('taxi', { x: -60 }), p.card('car1', { x: -15 }), p.card('car2', { x: 40 })], { z: -37, speed: 6 });
  p.convoy([p.card('car2', { x: 10, flip: true }), p.card(bus ? 'bus' : 'car1', { x: -44, flip: true }), p.card(bus ? 'car3' : 'taxi', { x: 62, flip: true })], { z: -43, speed: -5 });
  p.put([['signal', -8.4, -33], ['signal', 8.4, -33, { flip: true }], ['lamp', -26, -32.6], ['lamp', 26, -32.6], ['lamp', -50, -32.6], ['lamp', 50, -32.6], ['hydrant', 20, -32.4], ['bench', -20, -32]].concat(range(9, (i) => ['tree', -88 + i * 22, -48.4, { s: 1.1 }]).filter(([, x]) => Math.abs(x) > 14)));
}

// a place, ready to be shown: its group, and what to call each frame
export function buildPlace(b, name) {
  const group = new THREE.Group(), p = new Builder(b, group, name);
  PLACES[name].build(p);
  if (p.shadows) { const m = new THREE.Mesh(mergeGeometries(p.shadows), b.shadowMat); m.renderOrder = -2; group.add(m); }
  return { group, sheet: p.sheet, update: (dt, t, blow) => { for (const f of p.moving) f(dt, t, blow); } };
}
