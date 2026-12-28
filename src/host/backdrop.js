// Everything behind (and under) the field: the sky, the skyline, the hills and their trees, the meadow with
// its pond, windmill and sheep, the building site by the fence, clouds, birds and balloons. Its colours and
// light follow a mood: a sunny day, a golden evening, snow, lava glow, night… Each level has one, and the
// scene fades from one to the next. A level also has a place of its own (places.js), which pops up instead of
// the meadow. Nothing here takes part in the game.
import * as THREE from 'three';
import * as TX from './textures.js';
import { ASSETS, CITY, CLOUDS, Flats, loadTexture, spriteGeometry, hillCurve, addHill, addForest, seeded } from './scenery.js';
import { Kit } from './shapes.js';
import { PLACES, buildPlace, placeFor } from './places.js';
import { Weather } from './weather.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- moods ----------

// tint: what a layer's colours are multiplied by; wash: [colour, how much of it is mixed in] (haze, snow, dark).
// far: hills and trees; ground: the meadow; props: what stands on it (as the meadow, if not given); city: the skyline; clouds. sun: [x, y, disc, rim, glow].
const DAY = {
  sky: ['#2787ee', '#62b6fa', '#b4e1ff', '#fff1d8'], stars: 0, fog: '#d3ecfb',
  far: ['#ffffff', '#e2f3f2', 0.1], ground: ['#ffffff', '#e6f6e2', 0.17], city: ['#ffffff', '#cde8fb', 0.26], cloud: ['#ffffff', '#ffffff', 0],
  sun: [66, 57, '#ffe766', '#ffb53b', 1], moon: 0, windows: 0, wind: 1,
  hemi: ['#e4f4ff', '#ffe0b5', 1.25], light: ['#fff3df', 2.1], soil: '#ffffff',
};
export const MOODS = {
  day: DAY,
  morning: { ...DAY,
    sky: ['#58a6f0', '#a4d2fb', '#ffd8cc', '#ffeac6'], fog: '#ffe6da',
    far: ['#fff3ea', '#ffd9cc', 0.1], ground: ['#fff6ea', '#fbe9d2', 0.2], city: ['#fff2ee', '#ffd9d2', 0.32], cloud: ['#fff0ec', '#ffd9d4', 0.12],
    sun: [58, 46, '#fff2ae', '#ffc27a', 0.9], hemi: ['#fff0ee', '#ffdcb6', 1.25], light: ['#ffecd2', 2.05],
  },
  golden: { ...DAY,
    sky: ['#4a86dc', '#a9b7dd', '#ffcf94', '#ffe7ae'], fog: '#ffdfb4',
    far: ['#ffe9c6', '#ffb870', 0.12], ground: ['#fff0c6', '#ffdf9c', 0.2], city: ['#ffeed6', '#ffcb98', 0.3], cloud: ['#ffe9d0', '#ffc596', 0.2],
    sun: [54, 47, '#fff3bd', '#ffb056', 1], hemi: ['#ffeeda', '#ffd09c', 1.2], light: ['#ffe0aa', 2.2], soil: '#fff0d8',
  },
  dusk: { ...DAY,
    sky: ['#2c2b72', '#6d54b6', '#dc7dab', '#ffbc92'], stars: 0.45, fog: '#c99fd0',
    far: ['#b9a8de', '#7a4fb0', 0.16], ground: ['#c6bee6', '#a884cc', 0.2], city: ['#c3ade2', '#a67eca', 0.24], cloud: ['#efb9dc', '#b487d6', 0.25],
    sun: [54, 43, '#ffdca8', '#ff9370', 0.8], windows: 0.8, hemi: ['#dfd2ff', '#ffcab6', 1.15], light: ['#ffd9cb', 1.95], soil: '#e0d0e8',
  },
  breezy: { ...DAY,
    sky: ['#3f8fd8', '#7dbdec', '#c2e4f6', '#f2f6ea'], fog: '#d6eaf2',
    far: ['#fbfff6', '#d3e8ee', 0.12], ground: ['#fbfff2', '#dcefdf', 0.16], city: ['#f9fcff', '#c8e0ee', 0.28], cloud: ['#f4f8fc', '#c8d8e6', 0.14],
    sun: [70, 62, '#fff2b8', '#ffd98a', 0.6], wind: 6, hemi: ['#e8f2fa', '#fbe8cc', 1.3], light: ['#fdf6ea', 1.95],
  },
  winter: { ...DAY,
    sky: ['#5ea4e2', '#a3d2f4', '#dcf0fb', '#ffffff'], fog: '#e8f4fc',
    far: ['#eef6ff', '#ffffff', 0.2], ground: ['#f4faff', '#f4faff', 0.12], props: ['#f6faff', '#ffffff', 0.1], city: ['#f0f7ff', '#e6f2fb', 0.4], cloud: ['#ffffff', '#ffffff', 0.2],
    sun: [66, 56, '#fffbe0', '#ffe9b0', 0.8], hemi: ['#eef8ff', '#e2ecff', 1.35], light: ['#fffaf0', 1.95],
  },
  volcano: { ...DAY,
    sky: ['#3a2350', '#93395a', '#ee7048', '#ffc46a'], stars: 0.15, fog: '#d99a86',
    far: ['#efdcdc', '#a8505a', 0.12], ground: ['#f0dede', '#a8586a', 0.1], city: ['#fff0ec', '#c8505a', 0.1], cloud: ['#d98a80', '#a04a5c', 0.4],
    sun: [54, 43, '#ffd890', '#ff7c44', 0.9], windows: 0.8, wind: 2, hemi: ['#ffdccb', '#ffa56c', 1.2], light: ['#ffd6b4', 1.95], soil: '#eccbb4',
  },
  // Level 10: darker still, with two volcanoes going off
  eruption: { ...DAY,
    sky: ['#1d1236', '#5c1f44', '#c83c3a', '#ff9048'], stars: 0.3, fog: '#a4625e',
    far: ['#e0c6cc', '#7a2c40', 0.14], ground: ['#e4ccd0', '#8a3c50', 0.1], props: ['#ecd8d8', '#a04a3a', 0.08], city: ['#f4dcdc', '#a03444', 0.1], cloud: ['#8c4c62', '#4a1f38', 0.45],
    sun: [54, 43, '#ffd890', '#ff6a3c', 0.6], windows: 0.8, wind: 3, hemi: ['#ffd0c0', '#ff9460', 1.1], light: ['#ffc8a4', 1.85], soil: '#d8b0a0',
  },
  // Level 16: the desert as the sun goes down and the first stars (and meteors) show
  ember: { ...DAY,
    sky: ['#2b2a74', '#7d4ba8', '#f0845f', '#ffd592'], stars: 0.6, fog: '#f0b48c',
    far: ['#ffe2c4', '#e08c66', 0.14], ground: ['#ffe9cc', '#f0a878', 0.1], props: ['#ffeed8', '#e08c66', 0.06], city: ['#ffd8b8', '#d98a78', 0.24], cloud: ['#f6b8b4', '#a86aa8', 0.3],
    sun: [52, 38, '#fff0b0', '#ff9a58', 0.95], windows: 0.8, hemi: ['#ffe4d6', '#ffc490', 1.2], light: ['#ffdcb4', 2.05],
  },
  // Level 7: the moon
  space: { ...DAY,
    sky: ['#0d0a2c', '#241a5c', '#4a358c', '#8a6cc4'], stars: 1, fog: '#7d6cba',
    far: ['#d8d0f6', '#5a4a9c', 0.2], ground: ['#e6e0fb', '#8f80cc', 0.1], props: ['#f2edff', '#8f80cc', 0.08], city: ['#c9bff0', '#5a4a9c', 0.3], cloud: ['#d8d0f6', '#5a4a9c', 0.2],
    sun: [4, 92, '#fff6d0', '#ffe27a', 0.5], windows: 0.8, hemi: ['#ddd4ff', '#b8a8f0', 1.15], light: ['#fff6ea', 1.95], soil: '#ffffff',
  },
  candy: { ...DAY,
    sky: ['#7a72f2', '#bb8ff6', '#ffb9e0', '#ffe6c0'], fog: '#f3cdf0',
    far: ['#f2dcff', '#e59ae6', 0.16], ground: ['#f8ecff', '#f5cdee', 0.2], city: ['#f6e6ff', '#eab8ee', 0.26], cloud: ['#ffe6f8', '#ffc0ea', 0.25],
    sun: [58, 50, '#fff0a8', '#ff9fd0', 1], hemi: ['#f6e8ff', '#ffd9cc', 1.25], light: ['#fff0ea', 2.0],
  },
  night: { ...DAY,
    sky: ['#060818', '#101738', '#1f2758', '#39366a'], stars: 1, fog: '#121733',
    far: ['#ffffff', '#0b0f26', 0.8], ground: ['#5a86a0', '#0b1230', 0.45], city: ['#ffffff', '#0b0f26', 0.8], cloud: ['#8890c8', '#10142e', 0.72],
    sun: [54, 20, '#ffe766', '#ffb53b', 0], moon: 1, windows: 1, hemi: ['#e4f4ff', '#ffe0b5', 0.16], light: ['#9fb4ff', 0.35], soil: '#2b3654',
  },
};
const LEVEL_MOODS = {
  1: 'day', 2: 'breezy', 3: 'morning', 4: 'day', 5: 'golden', 6: 'volcano', 7: 'space', 8: 'day', 9: 'breezy', 10: 'eruption', 11: 'winter',
  12: 'day', 13: 'morning', 14: 'golden', 15: 'dusk', 16: 'ember', 17: 'day', 18: 'dusk', 19: 'candy', 20: 'dusk', 21: 'morning',
};
const ROUNDS = ['day', 'golden', 'morning', 'breezy', 'candy']; // Free Play and VS: another one each round

// the mood for what's being played (in the dark levels, night only falls once the round starts)
export function moodFor(sim, game) {
  if (sim.mods.dark) return 'night';
  const level = game?.mode === 'levels' && LEVEL_MOODS[game.levelId];
  if (level) return level;
  if (sim.mods.lava) return 'volcano';
  if (sim.mods.ice) return 'winter';
  if (game?.mode === 'levels') { const place = placeFor(sim, game); return place === 'moon' ? 'space' : place === 'candy' ? 'candy' : ROUNDS[(game.round || 0) % ROUNDS.length]; }
  return ROUNDS[Math.max(0, (game?.round || 0) - (game?.phase === 'lobby' ? 0 : 1)) % ROUNDS.length];
}

// a mood as a flat list of numbers and colours, so that one can fade into the next
function flat(m) {
  const o = { stars: m.stars, sunX: m.sun[0], sunY: m.sun[1], glow: m.sun[4], moon: m.moon, windows: m.windows, wind: m.wind, hemi: m.hemi[2], light: m.light[1] };
  const col = { fog: m.fog, disc: m.sun[2], rim: m.sun[3], hemiSky: m.hemi[0], hemiGround: m.hemi[1], lightC: m.light[0], soil: m.soil };
  m.sky.forEach((c, i) => { col['sky' + i] = c; });
  for (const k of ['far', 'ground', 'props', 'city', 'cloud']) { if (!m[k]) m[k] = m.ground; col[k + 'Tint'] = m[k][0]; col[k + 'Wash'] = m[k][1]; o[k + 'Amt'] = m[k][2]; }
  for (const [k, v] of Object.entries(col)) o[k] = new THREE.Color(v);
  return o;
}

// ---------- the ground under the field ----------

// what the field can stand on: the colour on top, its shade where it hangs over the edge, and what the earth
// below is tinted with (grass has a texture of its own)
export const GROUNDS = {
  grass: { top: '#74d45e', edge: '#4fae48' }, snow: { top: '#ffffff', edge: '#cfe3f3', flat: '#f2f9ff', earth: '#dfeaff' }, moss: { top: '#7ccf94', edge: '#4f9e72', earth: '#e4d4ff' },
  sand: { top: '#f9e0a0', edge: '#dcb468', earth: '#ffe6b8' }, dry: { top: '#d9d484', edge: '#a8a355', earth: '#ffeccb' }, red: { top: '#f2a86e', edge: '#c8713f', earth: '#ffb48c' }, gravel: { top: '#dcc7a2', edge: '#a88f6a', earth: '#eedcc4' },
  ash: { top: '#8d778c', edge: '#594a62', earth: '#a08aa0' }, moon: { top: '#d6d1ec', edge: '#9d95c4', earth: '#c4bdec' }, paving: { top: '#c6c3d4', edge: '#8d8aa2', earth: '#c8c6da' }, candy: { top: '#ffd0ea', edge: '#f48cc4', earth: '#ffc8b0' }, mat: { top: '#ffe7a8', edge: '#ffb45c', earth: '#ffdfc0' },
};

// a slab from x0 to x1: grass (or another kind of ground) on top, and the cut through the earth in front. (mat:
// makes the shaded materials; the textures are laid out in metres, so they look the same on a slab of any size.)
const soil = new Map();
const soilMat = (kind) => { if (!soil.has(kind)) { const g = GROUNDS[kind], m = new THREE.MeshBasicMaterial({ map: TX.soilTexture(kind, g.top, g.edge) }); m.userData.earth = new THREE.Color(g.earth || '#ffffff'); m.color.copy(m.userData.earth); soil.set(kind, m); } return soil.get(kind); };
export function groundSlab(mat, x0, x1, { kind = 'grass', z0 = -6, z1 = 3, deep = 14 } = {}) {
  const g = new THREE.Group(), w = x1 - x0, mid = (x0 + x1) / 2, tile = kind === 'grass' ? 6 : 11;
  const metres = (geo, u0, v0, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * su, v0 + uv.getY(i) * sv); return geo; };
  const top = new THREE.Mesh(metres(new THREE.PlaneGeometry(w, z1 - z0), x0 / tile, -z1 / tile, w / tile, (z1 - z0) / tile), kind === 'grass' ? mat('#ffffff', { map: TX.grassTexture() }) : mat(GROUNDS[kind].flat || GROUNDS[kind].top, { map: TX.groundMarks(kind) }));
  top.rotation.x = -Math.PI / 2;
  top.position.set(mid, 0, (z0 + z1) / 2);
  top.receiveShadow = true;
  const front = new THREE.Mesh(metres(new THREE.PlaneGeometry(w, deep), x0 / TX.SOIL.w, 1 - deep / TX.SOIL.h, w / TX.SOIL.w, deep / TX.SOIL.h), soilMat(kind));
  front.position.set(mid, -deep / 2, z1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, deep, z1 - z0 - 0.02), mat('#8d5c3d'));
  body.position.set(mid, -deep / 2 - 0.01, (z0 + z1) / 2 - 0.02);
  g.add(top, front, body);
  return g;
}

// tufts of grass and a few flowers along the front and back edges of the field, clear of where things are built
export function tufts(ramp, x0, x1, gap = 0) {
  const k = new Kit(), rnd = seeded(4711);
  for (let x = x0; x < x1; x += 0.7 + rnd() * 1.5) {
    if (Math.abs(x) < gap + 0.4) continue;
    const front = rnd() < 0.55, z = front ? 2.45 + rnd() * 0.4 : -4.2 - rnd() * 1.4, h = 0.22 + rnd() * 0.2;
    for (const [dx, a] of [[-0.09, 0.45], [0, 0], [0.1, -0.4]]) k.add(new THREE.ConeGeometry(0.055, h * (a ? 0.85 : 1.15), 4), a ? '#57b948' : '#83e068', [x + dx, h * 0.42, z], { turn: [0, 0, a], ink: false });
    if (rnd() < 0.3) {
      const fx = x + 0.32, c = ['#ffffff', '#ffd93b', '#ff8fc0', '#b79bff'][Math.floor(rnd() * 4)];
      k.tube(0.02, 0.02, 0.34, '#4fae48', [fx, 0.17, z], { sides: 4, ink: false });
      for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; k.add(new THREE.SphereGeometry(0.055, 6, 5), c, [fx + Math.cos(a) * 0.075, 0.36 + Math.sin(a) * 0.075, z], { ink: false }); }
      k.add(new THREE.SphereGeometry(0.05, 6, 5), c === '#ffd93b' ? '#ff9f1c' : '#ffc928', [fx, 0.36, z + 0.04], { ink: false });
    }
  }
  return k.build(tuftMat || (tuftMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp })));
}
let tuftMat = null;

// ---------- the backdrop ----------

const SKY_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const SKY_FRAG = `
  varying vec2 vUv; uniform vec3 c0, c1, c2, c3; uniform float stars, time, aspect;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float y = 1.0 - vUv.y;
    vec3 c = mix(c0, c1, smoothstep(0.0, 0.32, y)); c = mix(c, c2, smoothstep(0.22, 0.6, y)); c = mix(c, c3, smoothstep(0.55, 0.92, y));
    if (stars > 0.01) {
      vec2 p = vec2(vUv.x * aspect, vUv.y) * 34.0, cell = floor(p), f = fract(p) - 0.5;
      float h = hash(cell);
      vec2 o = vec2(hash(cell + 7.3), hash(cell + 3.1)) * 0.7 - 0.35;
      float s = smoothstep(0.02 + 0.07 * fract(h * 57.0), 0.0, length(f - o)) * step(0.62, h);
      c += s * stars * (0.65 + 0.35 * sin(time * (1.0 + h * 2.0) + h * 40.0)) * (1.0 - smoothstep(0.45, 0.8, y));
    }
    c += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // (no visible steps in the gradient)
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

export class Backdrop {
  // lights: { hemi, sun }: the field's own, which the mood colours too
  constructor(scene, { ramp, lights, low = false }) {
    this.scene = scene;
    this.ramp = ramp;
    this.lights = lights;
    this.low = low;
    this.flash = 0;            // lightning: 1 lights up the night
    const shared = () => ({ uTint: { value: new THREE.Color('#ffffff') }, uWash: { value: new THREE.Color('#ffffff') }, uAmt: { value: 0 } });
    this.layers = { far: shared(), ground: shared(), props: shared(), city: shared(), cloud: shared() };
    this.wind = { value: 0 };
    this.weather = new Weather(this); // (what the level's dangers do out here)
    this.group = new THREE.Group();
    // haze: far-off things fade a little towards the horizon colour (it follows the camera: see updateCamera
    // in render.js, and starts behind the field, so the play area is never hazy)
    scene.fog = new THREE.Fog('#d3ecfb', 80, 700);
    // what places are made of besides the kits: hills, the ground, what glows (always, or after dark), light beams
    const plain = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
    this.hillMat = this.basic('far', { vertexColors: true });
    this.groundMat = this.basic('ground', { vertexColors: true });
    this.brightMat = plain({ fog: false });
    this.lampMat = plain({ fog: false, transparent: true, depthWrite: false });
    this.beamMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.16, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    this.kits = new Map();
    this.nightMats = new Set(); // (the places' lit windows)
    this.shadowMat = this.basic('ground', { map: TX.blobShadow(), color: '#3a2c5a', transparent: true, opacity: 0.34, depthWrite: false });
    // the meadow is the place the game opens with; the others are built when they're first needed. What several
    // places share: { mountains, city, balloons } (see `with` in places.js); clouds and birds are in most of them
    this.meadow = new THREE.Group();
    this.shared = { mountains: new THREE.Group(), city: new THREE.Group(), balloons: new THREE.Group() };
    this.air = new THREE.Group();
    this.buildSky();
    this.buildFar();
    this.buildMeadow();
    this.buildSite();
    this.buildLife();
    this.group.add(this.meadow, this.air, ...Object.values(this.shared));
    this.places = new Map([['meadow', { group: this.meadow, update: (dt, t, blow) => this.updateMeadow(dt, t, blow) }]]);
    this.place = 'meadow';
    this.showPlace();
    scene.add(this.group);
    this.now = flat(DAY);
    this.goal = this.now;
    this.name = 'day';
    this.apply();
  }

  // a material whose colours follow the mood of its layer
  mood(mat, layer) {
    const u = this.layers[layer];
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      this.weather.touch(s, true);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uTint; uniform vec3 uWash; uniform float uAmt;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight * uTint, uWash, uAmt);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'mood';
    return mat;
  }

  // the ground, or a hill, with the marks of its kind on it (tufts, ripples, cracks…)
  marked(layer, kind) {
    const key = layer + kind;
    if (!this.kits.has(key)) this.kits.set(key, this.basic(layer, { vertexColors: true, map: TX.groundMarks(kind) }));
    return this.kits.get(key);
  }

  basic(layer, opts) { return this.mood(new THREE.MeshBasicMaterial(opts), layer); }

  // models made with a Kit: cartoon shading, colours from the corners, and an outline softer than the game's own
  // pieces have (so those stand out)
  kitMaterials(layer) {
    if (!this.kits.has(layer)) this.kits.set(layer, [this.mood(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.ramp }), layer), this.low ? null : this.basic(layer, { color: '#5a5480', side: THREE.BackSide })]);
    return this.kits.get(layer);
  }

  // a sign with this on it, 1 m wide
  sign(text) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), this.basic('props', { map: TX.signTexture(text, '#ff5d6c') }));
    return m;
  }

  buildSky() {
    const sky = this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 }, aspect: { value: 16 / 9 } },
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false,
    }));
    sky.renderOrder = -1000;
    sky.frustumCulled = false;
    this.group.add(sky);

    // the sun: a cartoon disc with a rim, a soft glow and slowly turning rays; and the moon, for the night
    const glowMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false });
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), glowMat(TX.sunRaysTexture()));
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), glowMat(TX.glowTexture()));
    this.rim = new THREE.Mesh(new THREE.CircleGeometry(8.8, 48), new THREE.MeshBasicMaterial({ fog: false }));
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshBasicMaterial({ fog: false }));
    this.sun = new THREE.Group();
    [this.rays, this.glow, this.rim, this.disc].forEach((m, i) => { m.position.z = -248 + i * 0.6; this.sun.add(m); });
    this.moon = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ color: '#f6f2d4', fog: false }));
    this.moon.add(face);
    for (const [x, y, r] of [[-2.4, 1.6, 1.5], [2.1, -1.4, 1.9], [1.2, 3.2, 0.9], [-1.8, -3, 1]]) {
      const crater = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#dcd6b0', fog: false }));
      crater.position.set(x, y, 0.2);
      this.moon.add(crater);
    }
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), glowMat(TX.glowTexture()));
    halo.position.z = -0.5;
    halo.material.opacity = 0.35;
    this.moon.add(halo);
    this.moon.position.set(-82, 64, -247);
    this.group.add(this.sun, this.moon);
  }

  buildFar() {
    const back = this.meadow;
    // cloud banks along the horizon, and the painted mountains
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(760, 118), this.basic('cloud', { map: TX.cloudBankTexture(), transparent: true, depthWrite: false }));
    bank.position.set(-20, 20, -244);
    const mountains = new THREE.Mesh(new THREE.PlaneGeometry(900, 120), this.basic('city', { map: TX.backdropTexture(), transparent: true, depthWrite: false }));
    mountains.position.set(0, 35, -240);
    this.air.add(bank);
    this.shared.mountains.add(mountains);
    this.bank = bank;

    // the city: a picture (see scenery.js), and its lit windows, added on top after dark
    const CS = 0.66;   // the picture is in metres; drawn a little smaller, so it reads as far away
    const cityGeo = new THREE.PlaneGeometry(CITY.w * CS, CITY.h * CS);
    const cityMat = this.basic('city', { transparent: true, depthWrite: false, visible: false });
    cityMat.map = loadTexture(ASSETS.city, () => { cityMat.visible = true; });
    const city = new THREE.Mesh(cityGeo, cityMat);
    city.position.set(-44, CITY.base * CS - 1 + CITY.h * CS / 2, -205);
    const lightsMat = this.windowsMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, visible: false });
    lightsMat.map = loadTexture(ASSETS.cityLights, () => { this.windowsReady = true; this.apply(); });
    const windows = new THREE.Mesh(cityGeo, lightsMat);
    windows.position.copy(city.position).add(new THREE.Vector3(0, 0, 0.3));
    this.shared.city.add(city, windows);

    // rolling hills in three layers (paler far away), lighter along the top, with an ink line on the crest
    const hillMat = this.hillMat;
    const farY = addHill(back, -150, hillCurve(3, 5, 1.3), '#bfe8d6', '#a3d6c2', '#7fb7a4', 0.55, -330, 330, hillMat);
    const midY = addHill(back, -95, hillCurve(0, 4, 2.1), '#a6e2a2', '#86cf8d', '#5aa873', 0.45, -330, 330, hillMat);
    const nearY = addHill(back, -55, hillCurve(1.2, 2.2, 0.4), '#98de8e', '#7acb78', '#4f9c5e', 0.32, -330, 330, hillMat);

    // trees on the hills and bushes along the fence: cartoon sprites (see scenery.js), one draw per layer. They
    // are cut out just inside their soft edges, and write depth, so they hide the lit windows behind them
    const sprites = loadTexture(ASSETS.sprites, () => { for (const m of mats) m.visible = true; });
    const cut = { map: sprites, transparent: true, alphaTest: 0.3, visible: false };
    const treeMat = this.treeMat = this.basic('far', cut), bushMat = this.bushMat = this.basic('props', cut), cloudMat = this.cloudMat = this.basic('cloud', { ...cut, depthWrite: false, alphaTest: 0.02 });
    const mats = [treeMat, bushMat, cloudMat];
    const rnd = seeded(12345);
    const forest = (...a) => addForest(back, rnd, ...a);
    forest(-148.5, farY, -280, 160, 60, 7, 10, treeMat, { kinds: ['pine', 'pine', 'oak', 'poplar'], minTop: 2.5, slope: 0.6 });
    forest(-93.5, midY, -240, 150, 84, 6, 9, treeMat, { minTop: 0, slope: 0.6 });
    forest(-53.5, nearY, -190, 120, 74, 3.6, 5.6, treeMat, { floor: 0, slope: 1.4 });
    forest(-7.4, () => 0, -74, 78, 54, 1.2, 2.0, bushMat, { kinds: ['bush'] });
    // and a few on the meadow, out to the sides (the middle stays open behind the tower)
    forest(-38, () => 0, -78, -34, 9, 4.6, 6.4, bushMat);
    forest(-34, () => 0, 30, 70, 8, 4.4, 6.0, bushMat);
    forest(-20, () => 0, -52, -27, 5, 4.2, 5.4, bushMat, { kinds: ['lolly', 'birch', 'oak2'] });
    forest(-17, () => 0, 27, 50, 4, 4.0, 5.2, bushMat, { kinds: ['lolly2', 'oak', 'birch'] });
  }

  // the meadow from the field back to the first hill: a path, a road with traffic, a pond, a farm, sheep
  buildMeadow() {
    const mt = TX.meadowTexture();
    const W = 700, D = 49, TILE = 17;
    mt.repeat.set(W / TILE, D / TILE);
    const meadow = new THREE.Mesh(new THREE.PlaneGeometry(W, D), this.basic('ground', { map: mt }));
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(0, -0.05, -30.5);
    this.meadow.add(meadow);

    // flat shapes on the grass: a path, the pond, and the road along the foot of the hill
    const f = new Flats(), path = [[9, -6], [10.5, -10], [5, -16], [-6, -22], [-9, -29], [2, -36], [9, -42], [7, -47]];
    f.ribbon(path, 1.55, '#c9b077', -0.03).ribbon(path, 1.25, '#eedcae', -0.02);
    f.blob(-19, -24, 9.4, 4.8, 1, '#cdb87c', -0.028).blob(-19, -24, 8.7, 4.2, 1, '#4fb2e2', -0.018).blob(-19, -24.2, 7.9, 3.6, 1, '#74ccf2', -0.012);
    for (const [x, z, w] of [[-23, -25, 1.6], [-17, -23, 2.1], [-14.5, -25.2, 1.2], [-20.5, -22.2, 1.1]]) f.blob(x, z, w, 0.14, 0, '#d6f3ff', -0.006);
    f.strip(-51.6, -47.0, '#d8cfc0', -0.03).strip(-51.2, -47.4, '#8d8aa2', -0.02);
    for (let x = -188; x < 188; x += 5) f.patch([[x, -49.45], [x + 2.4, -49.45], [x + 2.4, -49.15], [x, -49.15]], '#fff3c4', -0.01);
    this.meadow.add(f.kit.build(this.groundMat));

    const [mat, ink] = this.kitMaterials('props');
    this.farmMats = [mat, ink];
    // the windmill (its sails turn), a red barn, hay bales, reeds round the pond
    const farm = new Kit();
    farm.tube(1.55, 2.3, 6.4, '#fff3e2', [-33, 3.2, -42]);
    farm.tube(1.72, 1.72, 0.4, '#d9a066', [-33, 6.4, -42]);
    farm.tube(0.15, 1.75, 1.7, '#e4574f', [-33, 7.4, -42]);
    farm.box(1.1, 1.9, 0.3, '#a0612e', [-33, 0.95, -39.75]);
    for (const y of [3.3, 5]) farm.box(0.7, 0.8, 0.3, '#7cc6ee', [-33, y, -40.2 - y * 0.03]);
    const roof = new THREE.Shape([[-3.5, 0], [-2.7, 1.7], [0, 2.8], [2.7, 1.7], [3.5, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    farm.box(6.4, 3.2, 5, '#d9524a', [25, 1.6, -42]);
    farm.add(new THREE.ExtrudeGeometry(roof, { depth: 5.6, bevelEnabled: false }), '#6a5470', [25, 3.2, -44.8]);
    farm.box(2.2, 2.3, 0.2, '#fff3e2', [25, 1.15, -39.45]);
    farm.box(1.8, 2.0, 0.2, '#a83a36', [25, 1.0, -39.36], { ink: false });
    farm.box(1.1, 1.0, 0.2, '#fff3e2', [25, 4.3, -39.15]);
    farm.tube(1.15, 1.15, 6, '#c9ced9', [30.6, 3, -43]);
    farm.ball(1.15, '#aeb5c4', [30.6, 6, -43]);
    for (const [x, z, a] of [[14.6, -33, 0.3], [17.4, -34.4, 0.1], [20, -31.4, -0.4], [-19, -36, 0.5], [-16, -37.5, -0.2]]) {
      farm.tube(0.8, 0.8, 1.3, '#efc75e', [x, 0.8, z], { turn: [Math.PI / 2, 0, a], sides: 16 });
      farm.tube(0.45, 0.45, 1.34, '#d9a63e', [x, 0.8, z], { turn: [Math.PI / 2, 0, a], sides: 16, ink: false });
    }
    for (const [x, z] of [[-27.4, -23.4], [-26.8, -22.5], [-11, -22.6], [-10.6, -23.8], [-11.6, -21.9]]) for (let k = 0; k < 3; k++) {
      farm.tube(0.05, 0.07, 1.5 + k * 0.3, '#5aa04e', [x + k * 0.3, 0.75 + k * 0.15, z], { ink: false });
      farm.tube(0.13, 0.13, 0.5, '#9a5a32', [x + k * 0.3, 1.5 + k * 0.3, z], { sides: 8 });
    }
    this.meadow.add(farm.build(mat, ink, 0.07));
    const sails = new Kit();
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, dir = (r, off) => [Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off, 0];
      sails.box(4.4, 0.16, 0.12, '#a0612e', dir(2.2, 0), { turn: [0, 0, a] });
      sails.box(3.2, 0.95, 0.06, '#fffaf0', dir(2.7, 0.52), { turn: [0, 0, a] });
    }
    sails.ball(0.38, '#a0612e', [0, 0, 0.1]);
    this.sails = sails.build(mat, ink, 0.07);
    this.sails.position.set(-33, 6.9, -39.8);
    this.meadow.add(this.sails);
  }

  // a building site just behind the fence, at both ends: where all those pieces come from
  buildSite() {
    const [mat, ink] = this.kitMaterials('props');
    const k = new Kit();
    // the site office
    k.box(5, 2.5, 2.4, '#5aa9e6', [-17.5, 1.35, -11]);
    k.box(5.3, 0.25, 2.7, '#fff3e2', [-17.5, 2.7, -11]);
    k.box(1.0, 1.9, 0.1, '#fff3e2', [-19, 1.05, -9.76]);
    k.box(1.7, 0.95, 0.1, '#bfe9ff', [-16.6, 1.6, -9.76]);
    k.box(0.09, 0.95, 0.12, '#fff3e2', [-16.6, 1.6, -9.74], { ink: false });
    // pipes, stacked; planks
    for (const [x, y] of [[-12.6, 0.42], [-11.7, 0.42], [-10.8, 0.42], [-12.15, 1.18], [-11.25, 1.18]]) {
      k.tube(0.42, 0.42, 2.6, '#c7ccd8', [x, y, -10.4], { turn: [Math.PI / 2, 0, 0], sides: 16 });
      k.tube(0.26, 0.26, 2.64, '#5b5b6e', [x, y, -10.4], { turn: [Math.PI / 2, 0, 0], sides: 14, ink: false });
    }
    // a cement mixer
    k.box(1.5, 0.18, 1.0, '#5b5b6e', [11.4, 0.5, -10]);
    for (const x of [10.9, 11.9]) k.tube(0.3, 0.3, 0.2, '#3a3a48', [x, 0.3, -9.4], { turn: [Math.PI / 2, 0, 0] });
    k.tube(0.42, 0.85, 1.0, '#ff9f1c', [11.4, 1.7, -10], { turn: [0, 0, -0.5] });
    k.tube(0.85, 0.5, 0.7, '#ffb84d', [11.05, 1.05, -10], { turn: [0, 0, -0.5] });
    // a pallet of bricks
    k.box(2.4, 0.2, 1.4, '#b98048', [14.8, 0.12, -10.2]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) k.box(0.7, 0.4, 1.2, (r + c) % 2 ? '#e07a56' : '#cf6a4a', [14.05 + c * 0.75, 0.42 + r * 0.42, -10.2]);
    // a little digger
    const dx = 19.6, dz = -11.2;
    k.box(3.0, 0.7, 2.0, '#3a3a48', [dx, 0.42, dz]);
    k.box(2.5, 1.0, 1.8, '#ffc928', [dx + 0.1, 1.3, dz]);
    k.box(1.2, 1.3, 1.5, '#ffd95c', [dx + 0.5, 2.35, dz]);
    k.box(0.8, 0.8, 1.54, '#bfe9ff', [dx + 0.42, 2.45, dz], { ink: false });
    k.box(2.6, 0.36, 0.4, '#ffb21e', [dx - 1.9, 2.5, dz + 0.3], { turn: [0, 0, -0.65] });
    k.box(1.9, 0.3, 0.36, '#ffb21e', [dx - 3.3, 2.5, dz + 0.3], { turn: [0, 0, 1.15] });
    k.box(0.8, 0.7, 0.9, '#5b5b6e', [dx - 3.75, 1.5, dz + 0.3], { turn: [0, 0, 0.3] });
    // cones
    for (const [x, z] of [[-8.6, -9.4], [-7.6, -9.9], [8.2, -9.6], [16.8, -9.2]]) {
      k.box(0.55, 0.08, 0.55, '#ff7a1a', [x, 0.06, z]);
      k.tube(0.05, 0.22, 0.8, '#ff7a1a', [x, 0.48, z]);
      k.tube(0.125, 0.165, 0.2, '#ffffff', [x, 0.5, z], { ink: false });
    }
    this.meadow.add(k.build(mat, ink, 0.04));

    // the fence along the back of the field (the bushes behind it are sprites: above)
    const fence = new Kit();
    for (let i = 0; i < 76; i++) fence.box(0.25, 1.4, 0.25, '#fff4e0', [-75 + i * 2, 0.7, -6.2], { ink: false });
    for (const y of [0.55, 1.1]) fence.box(152, 0.14, 0.1, '#fff4e0', [0, y, -6.1], { ink: false });
    this.meadow.add(fence.build(mat));

    // distant cranes, for the building-site feel, with blinking tip lights
    this.blinkers = [];
    const [farMat] = this.kitMaterials('far');
    for (const [x, s] of [[-92, 1], [66, 0.8]]) {
      const c = new Kit();
      c.box(1.4, 46, 1.4, '#f2c14e', [0, 23, 0]).box(40, 1.2, 1.2, '#f2c14e', [10, 45, 0]).box(3, 3, 3, '#e98b3a', [0, 42, 0]).box(0.2, 14, 0.2, '#6a6478', [24, 38, 0]).box(3, 1.6, 2, '#b9654a', [24, 30.4, 0]);
      const crane = c.build(farMat);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b3b' }));
      lamp.position.set(30, 46.5, 0);
      crane.add(lamp);
      this.blinkers.push(lamp);
      crane.position.set(x, -2, -130);
      crane.scale.setScalar(s);
      this.meadow.add(crane);
    }
  }

  // what moves: clouds, balloons, birds, cars and a bus, sheep and ducks
  buildLife() {
    const back = this.meadow;
    const geos = CLOUDS.map((k) => spriteGeometry(k, 1, true));
    this.clouds = [];
    const cloud = (x, y, z, s, speed) => {
      const c = new THREE.Mesh(geos[this.clouds.length % geos.length], this.cloudMat);
      c.scale.set(s, s, 1);
      c.position.set(x, y, z);
      c.userData.speed = speed;
      this.clouds.push(c);
      this.air.add(c);
    };
    for (let i = 0; i < 8; i++) cloud(-150 + i * 41, 66 + (i * 13) % 26, -200, 13 + (i * 5) % 8, 0.35);      // high and far
    for (let i = 0; i < 9; i++) cloud(-125 + i * 29, 31 + (i * 17) % 22, -72 - (i % 3) * 14, 6.5 + ((i * 7) % 5), 0.6 + (i % 3) * 0.12);

    // hot-air balloons
    this.balloons = [];
    for (const [x, y, z, s, speed] of [[-58, 33, -80, 1, 0.8], [46, 44, -135, 0.95, 0.5]]) {
      const hab = new THREE.Group();
      const env = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), this.mood(new THREE.MeshToonMaterial({ map: TX.balloonStripes(), gradientMap: this.ramp }), 'cloud'));
      env.scale.y = 1.15;
      const k = new Kit().box(1.4, 1.1, 1.4, '#a0612e', [0, -4.6, 0], { ink: false });
      for (const sx of [-0.6, 0.6]) k.box(0.06, 1.6, 0.06, '#5a3a20', [sx, -3.6, 0], { ink: false });
      hab.add(env, k.build(this.kitMaterials('cloud')[0]));
      hab.position.set(x, y, z);
      hab.scale.setScalar(s);
      hab.userData = { y, speed };
      this.balloons.push(hab);
      this.shared.balloons.add(hab);
    }

    this.birds = [];
    const birdMat = this.basic('cloud', { color: '#2a2140' });
    const wing = [-1, 1].map((sx) => new THREE.BoxGeometry(0.9, 0.08, 0.1).translate(sx * 0.45, 0, 0));
    for (let i = 0; i < 8; i++) {
      const bird = new THREE.Group(), flock = i < 5 ? 0 : 1, n = flock ? i - 5 : i;
      for (const g of wing) bird.add(new THREE.Mesh(g, birdMat));
      bird.position.set((flock ? 22 : -40) + n * 3.2, (flock ? 38 : 29) + (n % 2) * 1.6 - n * 0.4, flock ? -75 : -45);
      bird.userData.phase = i * 1.3;
      this.birds.push(bird);
      this.air.add(bird);
    }

    const [mat, ink] = this.farmMats;
    // the traffic on the road
    this.cars = [];
    const car = (color, bus, x, speed) => {
      const k = new Kit();
      if (bus) {
        k.box(5.6, 2.1, 1.7, color, [0, 1.5, 0]).box(4.9, 0.75, 1.76, '#cfefff', [0, 1.95, 0], { ink: false });
      } else k.box(3.2, 0.9, 1.6, color, [0, 0.85, 0]).box(1.8, 0.8, 1.4, '#cfefff', [-0.15, 1.6, 0]).box(1.5, 0.14, 1.45, color, [-0.15, 2.02, 0], { ink: false });
      for (const wx of bus ? [-1.7, 1.7] : [-0.95, 0.95]) k.tube(0.42, 0.42, 1.75, '#33304a', [wx, 0.42, 0], { turn: [Math.PI / 2, 0, 0] });
      const c = k.build(mat, ink, 0.07);
      c.position.set(x, 0, speed > 0 ? -48.4 : -50.3);
      c.scale.setScalar(1.15);
      c.userData.speed = speed;
      this.cars.push(c);
      back.add(c);
    };
    car('#ff6b6b', false, -60, 6.5); car('#ffc928', true, 12, 5); car('#4aa3ff', false, 40, -6); car('#7bd88f', false, -25, -7.5);

    // sheep: they graze, and wander a few steps now and then
    this.sheep = [];
    const wool = (k) => { for (const [x, y, z, r] of [[0, 0.72, 0, 0.5], [-0.42, 0.74, 0, 0.42], [0.36, 0.76, 0, 0.4], [-0.1, 0.95, 0.12, 0.38]]) k.ball(r, '#fffdf6', [x, y, z]); return k; };
    for (const [x, z] of [[13.8, -21.5], [17, -19.4], [20.4, -23.5], [-26, -33], [-22.6, -31.5], [15, -27.5]]) {
      const k = wool(new Kit()).ball(0.26, '#4a4158', [0.86, 0.86, 0], { scale: [1.15, 1, 0.9] });
      for (const [lx, lz] of [[-0.35, 0.2], [0.3, 0.2], [-0.35, -0.2], [0.3, -0.2]]) k.tube(0.07, 0.07, 0.4, '#4a4158', [lx, 0.2, lz], { ink: false, sides: 6 });
      const s = k.build(mat, ink);
      s.position.set(x, 0, z);
      s.userData = { x0: x, dir: x % 2 > 0 ? 1 : -1, phase: Math.abs(x * 3.7 + z), face: 1 };
      this.sheep.push(s);
      back.add(s);
    }
    this.ducks = [];
    for (let i = 0; i < 3; i++) {
      const k = new Kit().ball(0.42, i ? '#fff2b0' : '#ffffff', [0, 0.2, 0], { scale: [1.35, 0.75, 0.9] }).ball(0.26, i ? '#fff2b0' : '#ffffff', [0.42, 0.62, 0]).box(0.26, 0.09, 0.18, '#ff9f1c', [0.72, 0.58, 0], { ink: false });
      const d = k.build(mat, ink);
      d.scale.setScalar(i ? 0.72 : 1.1);
      this.ducks.push(d);
      back.add(d);
    }
  }

  // ---------- mood ----------

  setMood(name, jump = false) {
    if (name === this.name && !jump) return;
    this.name = name;
    this.goal = flat(MOODS[name] || DAY);
    if (jump) { this.now = flat(MOODS[name] || DAY); this.apply(); }
    this.fading = !jump;
  }

  // ---------- place ----------

  // the scenery of another place: this one folds flat into the ground, and the new one pops up out of it
  setPlace(name, jump = false) {
    if (!PLACES[name]) name = 'meadow';
    if (name === (this.next || this.place)) return;
    if (jump) { this.next = null; this.place = name; this.rise = 1; this.showPlace(); return; }
    if (name === this.place) { this.next = null; return; } // (changed its mind before it had folded)
    this.next = name;
  }

  // show only the place we're at (and what it shares with others), at its full height or partly folded
  showPlace() {
    if (!this.places.has(this.place)) this.places.set(this.place, buildPlace(this, this.place));
    const here = this.places.get(this.place), def = PLACES[this.place];
    if (!here.group.parent) this.group.add(here.group);
    for (const p of this.places.values()) { p.group.visible = p === here; if (p !== here) p.sheet?.sleep(); }
    this.sharing = [here.group];
    for (const [k, g] of Object.entries(this.shared)) { g.visible = this.place === 'meadow' || !!def.with?.includes(k); if (g.visible && k !== 'balloons') this.sharing.push(g); }
    this.air.visible = !def.still;
    this.fold();
  }

  fold() {
    const u = this.rise ?? 1, up = u >= 1 ? 1 : Math.max(0.001, 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2); // (it overshoots a little)
    for (const g of this.sharing) g.scale.y = up;
  }

  get isNight() { return this.name === 'night'; }

  apply() {
    const n = this.now, f = this.flash;
    const su = this.sky.material.uniforms;
    for (let i = 0; i < 4; i++) su['c' + i].value.copy(n['sky' + i]);
    if (f) for (let i = 0; i < 4; i++) su['c' + i].value.lerp(new THREE.Color('#8f9ae0'), f * 0.6);
    su.stars.value = n.stars;
    this.scene.fog.color.copy(n.fog);
    for (const [k, u] of Object.entries(this.layers)) { u.uTint.value.copy(n[k + 'Tint']); u.uWash.value.copy(n[k + 'Wash']); u.uAmt.value = n[k + 'Amt'] * (1 - f * 0.6); }
    this.sun.position.set(n.sunX, n.sunY, 0);
    this.disc.material.color.copy(n.disc); this.rim.material.color.copy(n.rim);
    this.rays.material.opacity = n.glow * 0.9; this.glow.material.opacity = n.glow;
    this.sun.visible = n.moon < 0.5;
    this.moon.visible = n.moon > 0.5;
    this.windowsMat.visible = !!this.windowsReady && n.windows > 0.02;
    this.windowsMat.opacity = n.windows;
    for (const m of this.nightMats) { m.visible = n.windows > 0.02; m.opacity = n.windows * (m.userData.strength ?? 1); }
    this.lampMat.opacity = n.windows; this.lampMat.visible = n.windows > 0.02;
    this.beamMat.opacity = 0.015 + 0.095 * Math.max(n.windows, n.moon);
    const { hemi, sun } = this.lights;
    hemi.color.copy(n.hemiSky); hemi.groundColor.copy(n.hemiGround); hemi.intensity = n.hemi + f * 1.6;
    sun.color.copy(n.lightC); sun.intensity = n.light;
    for (const m of soil.values()) { m.color.copy(n.soil).multiply(m.userData.earth); if (f) m.color.lerp(new THREE.Color('#ffffff'), f * 0.5); }
  }

  // ---------- each frame ----------

  update(dt, time, aspect) {
    if (this.fading || this.flash !== this.lastFlash) {
      if (this.fading) {
        const k = 1 - Math.exp(-dt * 3.2);
        let left = 0;
        for (const [key, v] of Object.entries(this.goal)) {
          if (v.isColor) { const c = this.now[key]; left = Math.max(left, Math.abs(c.r - v.r) + Math.abs(c.g - v.g) + Math.abs(c.b - v.b)); c.lerp(v, k); }
          else { left = Math.max(left, Math.abs(v - this.now[key]) * 0.02); this.now[key] += (v - this.now[key]) * k; }
        }
        if (left < 0.002) this.fading = false;
      }
      this.lastFlash = this.flash;
      this.apply();
    }
    const su = this.sky.material.uniforms;
    su.time.value = time; su.aspect.value = aspect;
    // the wind: a breeze to the right, or the level's gusts, whichever way they blow
    const W = this.weather, gusty = W.feel.gust !== null, drift = this.drift = gusty ? W.gust * Math.max(3, this.now.wind) : this.now.wind, blow = gusty ? 0.4 + Math.abs(drift) : drift;
    W.update(dt, time);
    if (this.next) { // folding away, then up with the new one
      this.rise = (this.rise ?? 1) - dt * 4.5;
      if (this.rise <= 0) { this.wait = 0; this.place = this.next; this.next = null; this.rise = 0; this.showPlace(); } else this.fold();
    } else if (this.rise < 1) { // (it waits a moment for its pictures)
      const here = this.places.get(this.place);
      this.wait = here.sheet?.ready === false ? (this.wait || 0) + dt : 9;
      if (this.wait > 2.5) this.rise = Math.min(1, this.rise + dt * 1.9);
      this.fold();
    }
    this.places.get(this.place).update(dt, time, blow);
    for (const c of this.clouds) { c.position.x += dt * c.userData.speed * drift; if (Math.abs(c.position.x) > 165) c.position.x -= Math.sign(c.position.x) * 330; }
    this.bank.position.x = -20 + 14 * Math.sin(time * 0.012);
    this.balloons.forEach((b, i) => {
      b.position.x += dt * b.userData.speed * clamp(drift, -2, 2);
      b.position.y = b.userData.y + Math.sin(time * 0.3 + i * 2) * 2;
      if (Math.abs(b.position.x) > 125) b.position.x *= -0.999;
    });
    for (const b of this.birds) {
      b.position.x += dt * 2.2;
      if (b.position.x > 78) b.position.x = -78;
      const f = Math.sin(time * 7 + b.userData.phase) * 0.5;
      b.children[0].rotation.z = -f; b.children[1].rotation.z = f;
    }
    this.rays.rotation.z = time * 0.05;
  }

  updateMeadow(dt, time, blow) {
    for (const l of this.blinkers) l.visible = Math.sin(time * 3) > 0;
    this.sails.rotation.z = -(this.sailAngle = (this.sailAngle || 0) + dt * (0.35 + 0.25 * blow));
    for (const c of this.cars) {
      c.position.x += dt * c.userData.speed;
      if (Math.abs(c.position.x) > 105) c.position.x = -Math.sign(c.userData.speed) * 105;
      c.position.y = Math.abs(Math.sin(time * 9 + c.position.z)) * 0.05;
      c.rotation.y = c.userData.speed > 0 ? 0 : Math.PI;
    }
    for (const s of this.sheep) {
      const u = s.userData, t = time * 0.11 + u.phase, walking = Math.sin(t * 2.4) > 0.55;
      if (walking) {
        s.position.x += dt * 0.55 * u.dir;
        if (Math.abs(s.position.x - u.x0) > 2.4) u.dir = -Math.sign(s.position.x - u.x0);
      }
      s.position.y = walking ? Math.abs(Math.sin(time * 6 + u.phase)) * 0.12 : 0;
      u.face += ((u.dir > 0 ? 0 : Math.PI) - u.face) * (1 - Math.exp(-dt * 4));
      s.rotation.y = u.face;
      s.rotation.z = walking ? 0 : -0.1 * clamp(Math.sin(t * 5), 0, 1); // (a nibble of grass)
    }
    this.ducks.forEach((d, i) => {
      const a = time * 0.12 - i * 0.24;
      d.position.set(-19 + Math.cos(a) * 5.4, 0.02 + Math.sin(time * 2 + i) * 0.03, -24 + Math.sin(a) * 2.1);
      d.rotation.y = Math.atan2(-Math.cos(a) * 2.1, -Math.sin(a) * 5.4);
    });
  }
}
