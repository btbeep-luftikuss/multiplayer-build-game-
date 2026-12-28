// What a level's dangers do to the country around the field: the lava floods it, an earthquake shakes its houses,
// gusts bend its trees, snow and meteors fall there too, and the tide comes in. The renderer says each frame what's
// going on in the game (`feel`, see feelOf), and everything behind the field goes by that.
import * as THREE from 'three';
import * as TX from './textures.js';
import { Kit } from './shapes.js';

// from the game to the scenery. lava: its height (null: none); gust: the wind, -1 (left) to 1 (null: only a
// breeze); belt: how fast the conveyor runs, -1 to 1 (null: no conveyor); tide: -1 (out) to 1 (in)
export const CALM = { lava: null, gust: null, belt: null, tide: 0, quake: false, meteors: false, snow: false, light: false };
export function feelOf(sim) {
  const m = sim.mods;
  return {
    lava: m.lava ? sim.lavaY : null, gust: m.wind ? sim.wind / m.wind.max : null, belt: m.conveyor ? sim.belt / m.conveyor.speed : null,
    tide: m.moveLine ? (sim.finishHeight - sim.finishBase) / m.moveLine.amp : 0,
    quake: sim.quaking, meteors: !!m.meteors && !!sim.hazards, snow: !!m.ice, light: !!m.gravity,
  };
}

// the pools the lava wells up from: [x, z, half width, half depth] (places.js draws them)
export const POOLS = [[-15, -21, 4.6, 1.7], [18, -30, 7, 2.6], [-33, -30, 6, 2], [33, -16.6, 3.6, 1.2], [2, -45, 6, 1.7], [-26, -12, 2, 0.6]];

const ease = (from, to, dt, k) => from + (to - from) * (1 - Math.exp(-dt * k));
const rnd = (a, b) => a + Math.random() * (b - a);

const HEAD = 'attribute float sway;\nuniform float uFxT, uQuake, uGust;\nvarying vec2 vFx;';
// tall things shake the most, and `sway` (how far up a tree this corner is, in metres) leans with the wind
const MOVE = `
  { vec4 w = modelMatrix * vec4(transformed, 1.0); vFx = vec2(w.y, -w.z);
    transformed.x += uQuake * clamp(w.y * 0.12, 0.0, 1.0) * (0.28 - w.z * 0.005) * sin(uFxT * 19.0 + modelMatrix[3].z * 1.7);
    transformed.x += sway * (uGust * 0.1 + abs(uGust) * 0.035 * sin(uFxT * 4.2 + w.x * 0.3 + w.z)); }`;

export class Weather {
  constructor(b) {
    this.b = b;
    this.feel = CALM;
    this.u = { uFxT: { value: 0 }, uQuake: { value: 0 }, uGust: { value: 0 }, uHot: { value: -99 } };
    this.gust = this.tide = this.lift = 0;
    this.group = new THREE.Group();
    b.scene.add(this.group);
    this.nextMeteor = 2; this.rocks = null; this.boltT = 0;
  }

  // materials that shake and lean along; `hot`: and glow orange close above the lava, with a bright line at its edge
  touch(s, hot) {
    Object.assign(s.uniforms, this.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>${MOVE}`);
    if (!hot) return;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHot;\nvarying vec2 vFx;')
      .replace('#include <opaque_fragment>', `if (uHot > 0.0) { float up = vFx.x - uHot; outgoingLight = mix(outgoingLight, vec3(1.0, 0.145, 0.01), 0.55 * min(1.0, uHot * 2.0) * exp(-max(up, 0.0) / (1.4 + vFx.y * 0.012))); if (up < 0.07 + vFx.y * 0.0025) outgoingLight = vec3(1.0, 0.66, 0.1); }\n#include <opaque_fragment>`);
  }

  get height() { return this.feel.lava ?? -9; }

  // ---------- each frame ----------

  update(dt, time) {
    const f = this.feel, u = this.u;
    this.gust = ease(this.gust, f.gust ?? 0, dt, 3);
    this.tide = ease(this.tide, f.tide, dt, 2);
    this.lift = ease(this.lift, f.light ? 1 : 0, dt, 0.8);
    u.uFxT.value = time % 3600;
    u.uQuake.value = ease(u.uQuake.value, f.quake ? 1 : 0, dt, 4);
    u.uGust.value = this.gust;
    u.uHot.value = f.lava ?? -99;
    this.updateLava(time);
    this.updateSnow(dt, time);
    this.updateMeteors(dt);
    this.updateBolt(dt);
  }

  // ---------- the lava ----------

  // a sheet of it behind the field, as wide as the country. It wells up out of the pools, which grow until they
  // meet; from then on it rises with the lava in front
  updateLava(time) {
    const y = this.feel.lava;
    if (this.lava) this.lava.visible = y !== null && y > -0.58;
    if (y === null || y <= -0.58) return;
    if (!this.lava) this.buildLava();
    const k = Math.min(1, (y + 0.6) / 0.7);
    this.lavaU.uSpread.value = k < 1 ? 60 * k * k : 1e4;
    this.lavaU.uFlow.value = time * 0.02;
    this.lava.position.y = Math.max(0.03, y) + (y > 0.1 ? 0.03 * Math.sin(time * 0.9) : 0);
    this.lava.visible = true;
  }
  buildLava() {
    const z0 = -204.5, z1 = -7.9, g = new THREE.PlaneGeometry(720, z1 - z0).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
    const m = new THREE.MeshBasicMaterial({ map: TX.lavaTexture(true) }), u = this.lavaU = { uSpread: { value: 0 }, uFlow: { value: 0 }, uPools: { value: POOLS.map((p) => new THREE.Vector4(...p)) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = transformed.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uSpread, uFlow;\nuniform vec4 uPools[${POOLS.length}];\nvarying vec2 vAt;`)
        .replace('#include <map_fragment>', `
  vec2 at = vAt / 9.0;
  vec3 near = texture2D(map, at - vec2(uFlow, 0.0)).rgb, wide = texture2D(map, at * 0.27 + vec2(0.3 + uFlow * 0.4, 0.1)).rgb;
  float d = 1e5;
  for (int i = 0; i < ${POOLS.length}; i++) d = min(d, (length((vAt - uPools[i].xy) / uPools[i].zw) - 1.0) * uPools[i].w * 1.6);
  float k = min(1.0, uSpread * 0.3);
  d += k * (0.7 * sin(vAt.x * 0.7 + vAt.y * 0.5) + 0.45 * sin(vAt.x * 1.7 - vAt.y * 1.1) + 0.5);
  float in_ = uSpread - d;
  if (in_ < 0.0) discard;
  diffuseColor.rgb = mix(near, wide, 0.2 + 0.6 * smoothstep(15.0, 80.0, -vAt.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.11, 0.03), 0.42 * smoothstep(6.0, 34.0, -vAt.y)); // (duller than the lava in front, so that the tower stands out)
  if (in_ < 0.75) diffuseColor.rgb = in_ < 0.3 ? vec3(0.09, 0.03, 0.05) : vec3(1.0, 0.66, 0.1);`);
    };
    this.lava = new THREE.Mesh(g, m);
    this.lava.frustumCulled = false;
    this.group.add(this.lava);
  }

  // ---------- snow ----------

  updateSnow(dt, time) {
    if (this.snow) this.snow.visible = this.feel.snow;
    if (!this.feel.snow) return;
    if (!this.snow) {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const q = c.getContext('2d'); for (const [r, col] of [[15, '#9fc0e4'], [11.5, '#ffffff']]) { q.fillStyle = col; q.beginPath(); q.arc(16, 16, r, 0, 7); q.fill(); }
      const n = this.b.low ? 160 : 380, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) pos.set([rnd(-70, 70), rnd(0, 42), -8 - Math.random() ** 1.5 * 66], i * 3);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.snow = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.85, transparent: true, opacity: 0.95, depthWrite: false }));
      this.snow.frustumCulled = false;
      this.group.add(this.snow);
    }
    const a = this.snow.geometry.attributes.position, p = a.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i] += dt * (0.5 * Math.sin(time * 0.7 + i) + this.gust * 6);
      p[i + 1] -= dt * (1.3 + (i % 5) * 0.22);
      if (p[i + 1] < 0) { p[i + 1] = 42; p[i] = rnd(-70, 70); }
    }
    a.needsUpdate = true;
  }

  // ---------- meteors ----------

  // they come down all over the country, behind the near hill, each with a burst where it lands
  updateMeteors(dt) {
    if (this.feel.meteors) {
      if (!this.rocks) this.buildMeteors();
      if ((this.nextMeteor -= dt) <= 0) {
        const r = this.rocks.find((q) => q.t < 0);
        this.nextMeteor = rnd(1.6, 4.2);
        if (r) { const z = rnd(-62, -100), side = Math.random() < 0.5 ? -1 : 1; Object.assign(r, { t: 0, x: side * rnd(9, 16 - z * 0.22), y: 3.5, z, dx: rnd(12, 26) * (Math.random() < 0.5 ? -1 : 1) }); }
      }
    }
    for (const r of this.rocks || []) {
      if (r.t < 0) continue;
      r.t += dt;
      const u = r.t / 1.7, v = (r.t - 1.7) / 1.1;
      r.rock.visible = u < 1; r.burst.visible = u >= 1 && v < 1;
      if (v >= 1) { r.t = -1; continue; }
      if (u < 1) { r.rock.position.set(r.x + r.dx * (1 - u), r.y + 75 * (1 - u), r.z); r.rock.rotation.z = Math.atan2(r.dx, 75); }
      else r.burst.children.forEach((c, i) => { const a = (i / 6) * Math.PI - 0.1, d = 5.5 * (1 - (1 - v) ** 3); c.position.set(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d * 0.75, r.z); c.scale.setScalar(Math.max(0.001, (i % 2 ? 1.7 : 2.3) * (1 - v * v))); });
    }
  }
  buildMeteors() {
    const fire = (k) => k.ball(1, '#e8481f', [0, 1.9, -0.3], { scale: [0.75, 2.6, 0.75] }).ball(1, '#ff8a2e', [0, 1, 0], { scale: [0.9, 1.9, 0.9] }).ball(0.8, '#ffd45a', [0, 0.4, 0.5], { scale: [0.9, 1.3, 0.8] }).ball(0.72, '#5c4658', [0, -0.15, 0.9]);
    const make = (fn) => { const k = new Kit(); fn(k); return k.build(this.b.brightMat); };
    this.rocks = [0, 1, 2].map(() => {
      const rock = make(fire), burst = new THREE.Group();
      for (let i = 0; i < 7; i++) burst.add(make((k) => k.ball(1, ['#ffd45a', '#ff8a2e', '#d9b9a4'][i % 3])));
      rock.scale.setScalar(1.25); rock.visible = burst.visible = false;
      this.group.add(rock, burst);
      return { rock, burst, t: -1 };
    });
  }

  // ---------- lightning ----------

  updateBolt(dt) {
    const lit = this.b.flash > 0;
    if (lit && this.boltT <= -0.8) { this.strike(); this.boltT = 0.42; }
    this.boltT -= dt;
    if (this.bolt) this.bolt.visible = this.boltT > 0 && (lit || this.boltT > 0.2);
  }
  // a new crooked bolt each time, with a side branch
  strike() {
    if (this.bolt) { this.group.remove(this.bolt); for (const m of this.bolt.children) m.geometry.dispose(); }
    this.boltMats ||= [new THREE.MeshBasicMaterial({ color: '#8f8cf0', transparent: true, opacity: 0.5, depthWrite: false, fog: false, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: '#fbfaff', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })];
    const path = (x, y, y1, lean) => { const p = [[x, y]]; while (y > y1) { y -= rnd(4, 8); x += rnd(-4.2, 4.2) + lean; p.push([x, y]); } return p; };
    const ribbon = (pts, w, z) => {
      const pos = [], idx = [];
      pts.forEach(([x, y], i) => { const h = w * (1 - 0.75 * i / (pts.length - 1)); pos.push(x - h, y, z, x + h, y, z); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
    };
    const main = path(Math.random() < 0.5 ? rnd(-36, -12) : rnd(10, 24), 82, 3, 0), at = main[4], side = path(at[0], at[1], at[1] - 20, rnd(2, 3.4) * (at[0] > 0 ? -1 : 1));
    this.bolt = new THREE.Group();
    for (const p of [main, side]) { const w = p === main ? 0.62 : 0.36; this.bolt.add(new THREE.Mesh(ribbon(p, w * 2.6, -0.2), this.boltMats[0]), new THREE.Mesh(ribbon(p, w, 0), this.boltMats[1])); }
    this.bolt.position.z = -114; // (in front of the skyline, behind the woods)
    this.group.add(this.bolt);
  }
}
