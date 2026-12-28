// The painted scenery behind the field: pictures made with AssetForge (toon-shaded 3D models with ink
// outlines, rendered to images; the scripts that make them are in tools/scenery/). They load in the
// background: until they arrive (or if they can't), the rest of the scenery still shows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './shapes.js';

export const ASSETS = {
  city: 'assets/city-day.webp',        // the skyline, with a transparent sky
  cityLights: 'assets/city-lights.webp', // the same skyline's lit windows on black (added on top at night)
  sprites: 'assets/scenery.webp',      // trees, a bush and clouds
};

// where the skyline picture sits in the world (1 m in the model = 1 unit here)
export const CITY = { x: -39.0, w: 496.4, h: 67.8, base: -0.74 };

// the sprite sheet: pixel boxes of each picture (1024 × 1024)
const SHEET = 1024;
export const SPRITES = {
  oak: { x: 19, y: 2, w: 217, h: 252 },
  oak2: { x: 279, y: 2, w: 209, h: 252 },
  birch: { x: 573, y: 2, w: 133, h: 252 },
  pine: { x: 812, y: 2, w: 167, h: 252 },
  lolly: { x: 19, y: 258, w: 217, h: 252 },
  lolly2: { x: 290, y: 258, w: 188, h: 252 },
  poplar: { x: 596, y: 258, w: 88, h: 252 },
  bush: { x: 770, y: 348, w: 252, h: 162 },
  cloud1: { x: 2, y: 551, w: 508, h: 215 },
  cloud2: { x: 514, y: 517, w: 508, h: 249 },
  cloud3: { x: 2, y: 807, w: 508, h: 215 },
  cloud4: { x: 542, y: 770, w: 452, h: 252 },
};
export const TREES = ['oak', 'oak2', 'birch', 'pine', 'lolly', 'lolly2', 'poplar'];
export const CLOUDS = ['cloud1', 'cloud2', 'cloud3', 'cloud4'];

const loader = new THREE.TextureLoader();

export function loadTexture(url, onLoad) {
  const t = loader.load(url, (tex) => { tex.needsUpdate = true; onLoad && onLoad(tex); }, undefined, () => console.warn(`scenery: could not load ${url}`));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// a flat card showing one sprite, `height` tall, standing on its bottom edge (or centred, for clouds)
export function spriteGeometry(name, height, centred = false) {
  const c = SPRITES[name];
  const w = height * c.w / c.h;
  const g = new THREE.PlaneGeometry(w, height);
  g.translate(0, centred ? 0 : height / 2, 0);
  const u0 = c.x / SHEET, u1 = (c.x + c.w) / SHEET;
  const v0 = 1 - (c.y + c.h) / SHEET, v1 = 1 - c.y / SHEET;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
  return g;
}

// ---------- the painted hills and the trees on them (the field's backdrop, and the record builds' street) ----------

// a repeatable random sequence, so the trees grow in the same places every time
export function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// the height of a hill's crest along x
export const hillCurve = (base, amp, seed) => (x) => base + amp * (Math.sin(x / 37 + seed) * 0.6 + Math.sin(x / 13 + seed * 2) * 0.25 + Math.sin(x / 71 + seed * 3) * 0.5);

// a ribbon along the crest, `rows` of [offset below the crest (null: far below), colour] shaded top to bottom
function hillStrip(f, rows, x0, x1) {
  const xs = [];
  for (let x = x0; x <= x1; x += 5) xs.push(x);
  const pos = [], col = [], idx = [], cc = new THREE.Color(), R = rows.length;
  for (const x of xs) for (const [dy, color] of rows) { pos.push(x, dy === null ? -30 : f(x) + dy, 0); cc.set(color); col.push(cc.r, cc.g, cc.b); }
  for (let i = 0; i < xs.length - 1; i++) for (let r = 0; r < R - 1; r++) { const a = i * R + r, c2 = a + R; idx.push(a, a + 1, c2, a + 1, c2 + 1, c2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return geo;
}

// a hill (lighter along the top, with an ink line on the crest) at depth z; returns its crest curve
export function addHill(parent, z, f, top, low, ink, line, x0 = -330, x1 = 330, mat = new THREE.MeshBasicMaterial({ vertexColors: true })) {
  const m = new THREE.Mesh(hillStrip(f, [[0, top], [-9, low], [null, low]], x0, x1), mat);
  const crest = new THREE.Mesh(hillStrip(f, [[line * 0.5, ink], [-line * 0.5, ink]], x0, x1), mat);
  m.position.z = z; crest.position.z = z + 0.05;
  parent.add(m, crest);
  return f;
}

// n trees (sprites, merged into one mesh) between x0 and x1 on the hill f at depth z. Each stands on its hill
// (a little down the slope, at most `slope` below the crest) and never lower than `floor` (the meadow, which
// would hide its trunk); hills lower than `minTop` get no trees, since the hill in front would hide their bottoms
export function addForest(parent, rnd, z, f, x0, x1, n, h0, h1, mat, { kinds = TREES, minTop = -Infinity, floor = -Infinity, slope = 0 } = {}) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + rnd()) / n;
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    const h = (h0 + (h1 - h0) * rnd()) * (kind === 'pine' || kind === 'poplar' ? 1.15 : 1);
    const down = slope * rnd();
    if (f(x) < minTop) continue;
    list.push({ x, y: Math.max(f(x) - down, floor) - h * 0.04, z: (rnd() - 0.5) * 0.8, kind, h });
  }
  if (!list.length) return null;
  list.sort((a, b) => a.z - b.z); // (their soft edges blend with what is already drawn: the far ones first)
  const geos = list.map((t) => spriteGeometry(t.kind, t.h).translate(t.x, t.y, t.z));
  const m = new THREE.Mesh(mergeGeometries(geos), mat);
  for (const gg of geos) gg.dispose();
  m.position.z = z;
  parent.add(m);
  return m;
}

// ---------- flat shapes lying on the ground (paths, ponds, stripes) ----------

// they are gathered in a kit, each a touch above the last (y): [x, z] points and a colour
export class Flats {
  constructor() { this.kit = new Kit(); }
  patch(pts, color, y) { this.kit.add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), 6), color, [0, y, 0], { turn: [-Math.PI / 2, 0, 0], ink: false }); return this; }
  strip(z0, z1, color, y, half = 190) { return this.patch([[-half, z0], [half, z0], [half, z1], [-half, z1]], color, y); }
  // a wobbly oval (wobble 0: a plain one)
  blob(cx, cz, rx, rz, k, color, y, wobble = 1) { return this.patch(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2, w = 1 + wobble * (0.09 * Math.sin(t * 3 + k) + 0.05 * Math.sin(t * 5 + k * 2)); return [cx + Math.cos(t) * rx * w, cz + Math.sin(t) * rz * w]; }), color, y); }
  // a path or a river through these points
  ribbon(points, half, color, y) {
    const pts = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(48), a = [], b = [];
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 1, w = half * (0.92 + 0.12 * Math.sin(i * 1.7));
      a.push([p.x - (dz / d) * w, p.z + (dx / d) * w]); b.unshift([p.x + (dz / d) * w, p.z - (dx / d) * w]);
    });
    return this.patch([...a, ...b], color, y);
  }
  // a wavy line from side to side (a shore)
  wavy(z, half, amp, color, y, phase) { const xs = Array.from({ length: 121 }, (_, i) => -120 + i * 2), f = (x) => z + Math.sin(x * 0.31 + phase) * half * 0.6 + Math.sin(x * 0.13 + phase * 2) * half * amp * 5; return this.patch([...xs.map((x) => [x, f(x) - half * 0.5]), ...xs.reverse().map((x) => [x, f(x + 1.5) + half * 0.5])], color, y); }
  // a crack: sharp corners, pointed at both ends
  crack(points, half, color, y) { const w = (i) => half * Math.sin((i / (points.length - 1)) * Math.PI) + 0.02; return this.patch([...points.map(([x, z], i) => [x - w(i), z]), ...points.map(([x, z], i) => [x + w(i), z + 0.12]).reverse()], color, y); }
}
