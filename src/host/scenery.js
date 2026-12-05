// The painted scenery behind the field: pictures made with AssetForge (toon-shaded 3D models with ink
// outlines, rendered to images; the scripts that make them are in tools/scenery/). They load in the
// background: until they arrive (or if they can't), the rest of the scenery still shows.
import * as THREE from 'three';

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
