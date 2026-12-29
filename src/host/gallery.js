// The gallery of record builds: one long street where every level has its own plot, and the tower that beat
// the level fastest stands on it, just as it stood at the end (the TV keeps each one in its browser storage as
// a list of the pieces and where they stood, with the shape of the ground they stood on: see records.js). It
// is drawn with the game's own 3D pieces in front of the same painted hills, trees and skyline as the field,
// by a renderer of its own, only when the view moves. Scroll, drag, click a plot, or step with ◀ ▶.
import * as THREE from 'three';
import { LEVELS, REMIX, MOD_INFO } from '../shared/levels.js';
import { levelArt, modIcon, lockIcon, svgUrl, uiIcon } from '../shared/art.js';
import * as TX from './textures.js';
import { extrude } from './shapes.js';
import { groundSlab } from './backdrop.js';
import { ASSETS, CITY, CLOUDS, loadTexture, spriteGeometry, hillCurve, addHill, addForest, seeded } from './scenery.js';
import { cleanRecords, keepBuild, RECORD_IDS as IDS } from './records.js';

const INK = '#1e1533';
const FOV = 30;
const YAW = 0.1, PITCH = 0.12;  // the camera looks along the street from a little to the right and above
const MARGIN = 2.2;             // grass either side of a tower, on its plot
const EMPTY_W = 7.5;            // the width of a plot with no tower yet
const MIN_W = 10;               // and the narrowest plot with one

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const m1 = (v) => String(Math.round(v * 10) / 10);
const defOf = (id) => (id === 'remix' ? REMIX : LEVELS.find((l) => String(l.id) === String(id)));
const title = (id) => (id === 'remix' ? 'Endless Remix' : `Level ${id}`);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// what the ground under the tower looks like: [front and back, top and sides]
const PAD_COLORS = {
  solid: ['#ffc21a', '#d4cec3'], tilt: ['#ffc21a', '#d4cec3'], soft: ['#ff8fc8', '#ffb3d9'], hill: ['#a39486', '#79c25a'],
  belt: ['#5b5b6e', '#8a8a9c'], roof: ['#c6dcf7', '#d4cec3'], cliff: ['#a39486', '#79c25a'], base: ['#a39486', '#8c7d70'],
};

// the part of a (convex) outline between x = a and x = b
function clipX(pts, a, b) {
  const cut = (poly, inside, edge) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], pin = inside(p), qin = inside(q);
      if (pin) out.push(p);
      if (pin !== qin) { const t = (edge - p[0]) / (q[0] - p[0]); out.push([edge, p[1] + t * (q[1] - p[1])]); }
    }
    return out;
  };
  const poly = cut(cut(pts, (p) => p[0] >= a, a), (p) => p[0] <= b, b);
  if (poly.length < 3) return null;
  const xs = poly.map((p) => p[0]);
  return Math.max(...xs) - Math.min(...xs) > 0.05 ? poly : null;
}

// a little board on an empty plot: the level's number and icon
// (the level's picture is drawn on once it has loaded: `drawn` is told then, to show it)
function plotSign(id, line, bg, drawn) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 246, 150);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = '"Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif';
  if (id !== 'remix') { g.font = `800 64px ${font}`; g.fillText(String(id), 82, 68); }
  g.font = `800 26px ${font}`;
  g.fillText(line, 128, 126, 230);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => { g.drawImage(img, id === 'remix' ? 98 : 124, 18, 84, 84); t.needsUpdate = true; drawn(); };
  img.src = svgUrl(levelArt(id));
  return t;
}

export class Gallery {
  constructor(root, renderer, game, { records, save }) {
    this.r = renderer;
    this.game = game;
    this.save = save;
    this.records = cleanRecords(records);
    this.lastSaved = null;     // the build saved by the last round, if it was a record
    this.gl = null;            // a renderer of its own, made when the street is first shown
    this.city = null;          // the street: { scene, camera, sun, lots, ... }
    this.cityKey = '';         // what it was built from (rebuilt when that changes)
    this.focus = 0;            // the plot in the middle of the view
    this.camX = 0;             // where the camera is along the street, and where it's heading
    this.target = 0;
    this.dirty = true;         // the view needs drawing again
    this.size = [0, 0];
    this.tex = null;           // the painted skyline and the tree sprites (loaded once)
    const p = this.panel = el('div', 'panel');
    p.id = 'gallery';
    p.innerHTML = `
      <div class="view"></div>
      <div class="tags"></div>
      <div class="head"><h1>${uiIcon('trophy')} Record builds</h1><span class="sub">Every level's fastest tower, all in one street. Scroll, drag or use ◀ ▶</span><button data-act="close" class="big">Back</button></div>
      <div class="foot"><div class="info"></div><div class="map"></div></div>`;
    root.appendChild(p);
    this.view = p.querySelector('.view');
    this.tagBox = p.querySelector('.tags');
    p.querySelector('.head').addEventListener('click', (ev) => { if (ev.target.closest('[data-act=close]')) this.close(); });
    p.querySelector('.foot').addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.lot) this.focusLot(Number(b.dataset.lot));
      else if (b.dataset.act === 'prev') this.step(-1);
      else if (b.dataset.act === 'next') this.step(1);
    });
    this.bindScroll();
  }

  get isOpen() { return this.panel.classList.contains('show'); }
  get count() { return Object.keys(this.records).length; }

  // ---------- keeping records ----------

  onEvent(e) {
    if (e.type === 'build') this.keep(e);
    if (e.type === 'phase' && e.phase !== 'lobby') this.close();
  }

  // a level won: keep its tower if it's the first, or faster than the one kept
  keep(e) {
    this.lastSaved = null;
    const b = keepBuild(this.records, e);
    if (!b) return false;
    this.lastSaved = { id: String(e.id), time: b.time };
    this.save(this.records);
    if (this.isOpen) this.refresh();
    return true;
  }

  // the round just won made it into the gallery (for the results panel)
  saved(res) { return !!(res?.level && this.lastSaved && this.lastSaved.id === String(res.level.id) && this.lastSaved.time === res.level.time); }

  // ---------- the panel ----------

  open() {
    if (this.isOpen) return;
    this.panel.classList.add('show');
    this.refresh();
    // start at the level picked in the lobby
    let i = this.city ? this.city.lots.findIndex((l) => l.id === String(this.game.levelId)) : 0;
    if (i > 0 && !this.city.lots[i].rec && this.city.lots[i - 1].rec) i--; // (just won: the next level is picked, but the new tower is what they've come to see)
    this.focusLot(Math.max(0, i), true);
  }

  close() {
    if (!this.isOpen) return;
    this.panel.classList.remove('show');
  }

  toggle(on = !this.isOpen) { if (on) this.open(); else this.close(); }
  back() { this.close(); }

  // the next or previous plot
  step(d) {
    if (!this.city) return;
    this.focusLot(clamp(this.focus + (d > 0 ? 1 : -1), 0, this.city.lots.length - 1));
  }

  // fly to a plot (or jump there)
  focusLot(i, jump = false) {
    if (!this.city) return;
    this.focus = i;
    this.target = this.city.lots[i].cx;
    if (jump) this.camX = this.target;
    this.dirty = true;
    this.showInfo();
  }

  // the plot nearest to the middle of the view
  nearest(x) {
    const lots = this.city.lots;
    let best = 0;
    for (let i = 0; i < lots.length; i++) if (Math.abs(lots[i].cx - x) < Math.abs(lots[best].cx - x)) best = i;
    return best;
  }

  // ---------- scrolling: the wheel, dragging (mouse or touch) and clicking a plot ----------

  bindScroll() {
    const v = this.view;
    let drag = null, snapT = 0;
    const perPixel = () => (this.city ? this.city.halfW * 2 / Math.max(1, v.clientWidth) : 0.05);
    const snapSoon = () => { clearTimeout(snapT); snapT = setTimeout(() => { if (this.city && !drag) this.focusLot(this.nearest(this.target)); }, 450); };
    const follow = () => { if (!this.city) return; const n = this.nearest(this.target); if (n !== this.focus) { this.focus = n; this.showInfo(); } };
    v.addEventListener('wheel', (ev) => {
      if (!this.city) return;
      ev.preventDefault();
      const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      const px = ev.deltaMode === 1 ? d * 30 : ev.deltaMode === 2 ? d * v.clientWidth : d;
      this.target = clamp(this.target + px * perPixel(), this.city.x0, this.city.x1);
      this.dirty = true;
      follow();
      snapSoon();
    }, { passive: false });
    v.addEventListener('pointerdown', (ev) => {
      if (!this.city) return;
      drag = { x: ev.clientX, y: ev.clientY, t0: this.target, moved: false, vx: 0, lx: ev.clientX, lt: performance.now() };
      v.setPointerCapture(ev.pointerId);
    });
    v.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x;
      if (Math.abs(dx) > 8 || Math.abs(ev.clientY - drag.y) > 8) drag.moved = true;
      if (!drag.moved) return;
      const now = performance.now();
      drag.vx = (ev.clientX - drag.lx) / Math.max(1, now - drag.lt);
      drag.lx = ev.clientX; drag.lt = now;
      this.target = clamp(drag.t0 - dx * perPixel(), this.city.x0, this.city.x1);
      this.camX = this.target;
      this.dirty = true;
      follow();
    });
    const up = (ev) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.moved) { const i = this.pick(ev.clientX, ev.clientY); if (i >= 0) this.focusLot(i); return; }
      // a flick carries on a little, then settles on the nearest plot
      this.target = clamp(this.target - d.vx * 260 * perPixel(), this.city.x0, this.city.x1);
      this.focusLot(this.nearest(this.target));
    };
    v.addEventListener('pointerup', up);
    v.addEventListener('pointercancel', up);
  }

  // which plot is under a point on the screen
  pick(cx, cy) {
    const c = this.city;
    if (!c) return -1;
    const r = this.view.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), c.camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
    if (!hit) return -1;
    return c.lots.findIndex((l) => hit.x >= l.x0 && hit.x < l.x1);
  }

  // ---------- each frame ----------

  update(dt = 1 / 60) {
    if (!this.isOpen || !this.city) return;
    const w = this.view.clientWidth, h = this.view.clientHeight;
    if (!w || !h) return;
    if (w !== this.size[0] || h !== this.size[1]) { this.size = [w, h]; this.resize(); }
    const d = this.target - this.camX;
    if (Math.abs(d) > 0.002) { this.camX += d * (1 - Math.exp(-dt * 6)); this.dirty = true; } else if (d) { this.camX = this.target; this.dirty = true; }
    if (!this.dirty) return;
    this.dirty = false;
    this.placeCamera();
    if (this.gl) this.gl.render(this.city.scene, this.city.camera);
    this.placeTags();
  }

  resize() {
    const c = this.city, [w, h] = this.size;
    if (this.gl) this.gl.setSize(w, h, false);
    c.camera.aspect = w / h;
    // from the road in front up to above the tallest tower, whatever the screen's shape
    const top = c.maxTop + 4.5, bottom = -9.5, t = Math.tan((FOV / 2) * Math.PI / 180);
    c.cy = (top + bottom) / 2;
    c.dist = (top - bottom) / 2 / t;
    c.halfW = c.dist * t * c.camera.aspect;
    c.camera.far = c.dist + 600;
    c.camera.updateProjectionMatrix();
    c.scene.fog.near = c.dist + 12;
    c.scene.fog.far = c.dist + 420;   // (a little hazier than behind the field, so the towers stand out)
    // sunlight (and its shadows) over what's in view
    const s = c.sun.shadow.camera, r = c.halfW + 10;
    Object.assign(s, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 140 });
    s.updateProjectionMatrix();
    this.dirty = true;
  }

  placeCamera() {
    const c = this.city, x = this.camX;
    c.camera.position.set(x + Math.sin(YAW) * c.dist, c.cy + Math.sin(PITCH) * c.dist, Math.cos(YAW) * Math.cos(PITCH) * c.dist);
    c.camera.lookAt(x, c.cy, 0);
    c.camera.updateMatrixWorld();
    c.sun.position.set(x - 18, 40, 30);
    c.sun.target.position.set(x, 0, 0);
    c.sun.target.updateMatrixWorld();
  }

  // the name tags over the towers follow them across the screen
  placeTags() {
    const c = this.city, [w, h] = this.size, v = new THREE.Vector3();
    for (const lot of c.lots) {
      v.copy(lot.anchor).project(c.camera);
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      const show = v.z < 1 && x > -200 && x < w + 200;
      lot.tag.style.display = show ? '' : 'none';
      if (show) lot.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // ---------- what's shown over the street ----------

  showInfo() {
    const c = this.city;
    if (!c) return;
    const lot = c.lots[this.focus], { id, def, rec } = lot;
    for (const l of c.lots) {
      l.tag.classList.toggle('sel', l === lot);
      l.chip.classList.toggle('sel', l === lot);
    }
    const info = this.panel.querySelector('.foot .info');
    const head = `<span class="ic">${levelArt(id)}</span><span class="t"><span class="lvl">${title(id)}</span> ${esc(def.name)}</span>`;
    if (rec) {
      const date = rec.date ? new Date(rec.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      const mods = rec.mods.map((k) => `<span class="mod">${modIcon(k)} ${MOD_INFO[k].label}</span>`).join('');
      info.innerHTML = `<div class="row">${head}<span class="time">⏱ ${fmtTime(rec.time)}</span></div>` +
        `<div class="row small"><span>📏 ${m1(rec.height)} m tall</span><span>🧱 ${rec.pieces.length} piece${rec.pieces.length === 1 ? '' : 's'}</span>` +
        (rec.players.length ? `<span class="who">${rec.players.map((p) => `<span style="--c:${p.color}"><i></i>${esc(p.name)}</span>`).join('')}</span>` : '') +
        (date ? `<span class="date">${esc(date)}</span>` : '') + '</div>' +
        (id === 'remix' && mods ? `<div class="row small mods">${mods}</div>` : '');
    } else {
      const why = lot.state === 'locked' ? `${lockIcon()} Locked: ${id === 'remix' ? 'beat Level 10' : `beat Level ${Number(id) - 1}`} first`
        : lot.best !== null ? `Beaten in ${fmtTime(lot.best)} before the gallery: win it again and its tower will stand here`
          : 'Not beaten yet: win it and its tower will stand here';
      info.innerHTML = `<div class="row">${head}</div><div class="row small"><span>${why}</span></div>`;
    }
    info.className = 'info ' + lot.state;
  }

  // ---------- building the street ----------

  // (re)build the street if the records or the progress changed since it was built
  refresh() {
    const g = this.game;
    const key = JSON.stringify([Object.entries(this.records).map(([id, r]) => [id, r.date]), g.progress, g.remixUnlocked]);
    if (this.city && key === this.cityKey) return;
    this.cityKey = key;
    const focusId = this.city ? this.city.lots[this.focus]?.id : null;
    this.build();
    const i = focusId ? this.city.lots.findIndex((l) => l.id === focusId) : -1;
    this.focusLot(Math.max(0, i), true);
  }

  makeRenderer() {
    if (this.gl !== null) return;
    try {
      const gl = this.gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.r.quality === 'low' ? 1 : 1.5));
      gl.outputColorSpace = THREE.SRGBColorSpace;
      gl.shadowMap.enabled = this.r.renderer.shadowMap.enabled;
      gl.shadowMap.type = THREE.PCFShadowMap;
      this.view.appendChild(gl.domElement);
    } catch (err) {
      console.warn('gallery: the street cannot be drawn', err);
      this.gl = false;
      this.view.innerHTML = '<p class="nogl">This screen can\'t draw the street of record builds, but here they all are below.</p>';
    }
  }

  build() {
    const R = this.r, g = this.game, pr = g.progress;
    this.makeRenderer();
    this.dispose();
    if (!this.tex) {
      // the painted skyline and the sprites (the same pictures as behind the field), loaded once
      const ready = () => { this.dirty = true; if (this.city) for (const m of this.city.texMats) m.visible = !!m.map?.image; };
      this.tex = { city: loadTexture(ASSETS.city, ready), sprites: loadTexture(ASSETS.sprites, ready) };
    }
    const scene = new THREE.Scene();
    scene.background = TX.skyTexture();
    scene.fog = new THREE.Fog('#d3ecfb', 50, 600);
    scene.add(new THREE.HemisphereLight('#e4f4ff', '#ffe0b5', 1.25));
    const sun = new THREE.DirectionalLight('#fff3df', 2.1);
    sun.castShadow = !!this.gl && this.gl.shadowMap.enabled;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 1, 700);
    const city = this.city = { scene, camera, sun, lots: [], texMats: [], ownTex: [], maxTop: 8, x0: 0, x1: 0, cy: 5, dist: 40, halfW: 30 };

    // the plots, side by side along the street
    this.tagBox.innerHTML = '';
    const map = this.panel.querySelector('.foot .map');
    map.innerHTML = '<button data-act="prev">◀</button>';
    let x = 0;
    for (const id of IDS) {
      const def = defOf(id), rec = this.records[id];
      const locked = id === 'remix' ? !g.remixUnlocked : Number(id) > pr.unlocked;
      const best = id === 'remix' ? (pr.remix.wins ? pr.remix.best : null) : pr.levels[id]?.done ? pr.levels[id].best : null;
      const lot = { id, def, rec, best, state: rec ? 'has' : locked ? 'locked' : 'empty' };
      const group = new THREE.Group();   // the plot, in the level's own coordinates (0: the middle of its pad)
      const built = rec ? this.towerPlot(group, rec) : this.emptyPlot(group, lot);
      const off = x - built.a;
      group.position.x = off;
      scene.add(group);
      lot.x0 = x; lot.x1 = x + built.b - built.a; lot.cx = (lot.x0 + lot.x1) / 2;
      lot.anchor = new THREE.Vector3(off + built.tagX, built.tagY, 0);
      if (rec) city.maxTop = Math.max(city.maxTop, built.tagY);
      // its name tag, and its button in the map along the bottom
      lot.tag = el('div', 'gtag ' + lot.state, `${id === 'remix' ? levelArt(id) : `<b>${id}</b>`} ${esc(def.name)}${rec ? `<span class="t">⏱ ${fmtTime(rec.time)}</span>` : lot.state === 'locked' ? ` ${lockIcon()}` : ''}`);
      this.tagBox.appendChild(lot.tag);
      lot.chip = el('button', 'chip ' + lot.state, id === 'remix' ? levelArt(id) : id);
      lot.chip.dataset.lot = String(city.lots.length);
      lot.chip.title = def.name;
      map.appendChild(lot.chip);
      city.lots.push(lot);
      x = lot.x1;
    }
    map.insertAdjacentHTML('beforeend', '<button data-act="next">▶</button>');
    city.x0 = city.lots[0].cx;
    city.x1 = city.lots[city.lots.length - 1].cx;
    this.street(scene, 0, x);
    this.backdrop(scene, 0, x);
    this.size = [0, 0];   // (sizes the view on the next frame)
    this.dirty = true;
  }

  // a plot with a record tower: what it stood on (cut to the plot), the finish line it beat, and the tower
  towerPlot(group, rec) {
    const R = this.r;
    const mods = new Set(rec.mods);
    const pieces = new THREE.Group();
    let top = null;
    for (const [type, x, y, a] of rec.pieces) {
      const { group: pg } = R.pieceGroup(type);
      pg.position.set(x, y, 0);
      pg.rotation.z = a;
      pieces.add(pg);
      if (!top || y > top.y) top = { x, y };
    }
    group.add(pieces);
    pieces.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(pieces);
    let a = box.min.x - MARGIN, b = box.max.x + MARGIN;
    if (rec.gap) { a = Math.min(a, -rec.gap / 2 - 3); b = Math.max(b, rec.gap / 2 + 3); }
    if (b - a < MIN_W) { const m = (a + b) / 2; a = m - MIN_W / 2; b = m + MIN_W / 2; }
    this.ground(group, a, b, mods.has('ice'), rec.gap / 2);
    // the pad, cut to the plot (with a strip of grass between it and the next plot)
    const edgeMat = new THREE.LineBasicMaterial({ color: INK });
    for (const pad of rec.pads) {
      const pts = clipX(pad.pts, a + 0.6, b - 0.6);
      if (!pts) continue;
      let [front, side] = PAD_COLORS[pad.k] || PAD_COLORS.solid;
      if (mods.has('ice') && (pad.k === 'solid' || pad.k === 'tilt')) [front, side] = ['#bfe9fa', '#eef8ff'];
      if (pad.k === 'roof' && pad.pts[0][0] < 0) front = '#f7c6c7';
      const geo = extrude(pts, 0.05, 2.2);
      const m = new THREE.Mesh(geo, [R.toon(front), R.toon(side)]);
      m.castShadow = m.receiveShadow = true;
      group.add(m, new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), edgeMat));
    }
    // the finish line it beat: a dotted band across the plot, behind the tower and in front of it
    if (rec.finish !== null) {
      const dots = TX.dotsTexture().clone();
      dots.needsUpdate = true;
      dots.repeat.set((b - a) / 0.6, 1);
      this.city.ownTex.push(dots);
      for (const [z, op] of [[-1.05, 1], [1.05, 0.55]]) {
        const band = new THREE.Mesh(new THREE.PlaneGeometry(b - a, 0.3), new THREE.MeshBasicMaterial({ map: dots, transparent: true, opacity: op, depthWrite: false }));
        band.position.set((a + b) / 2, rec.finish, z);
        group.add(band);
      }
    }
    return { a, b, tagX: mods.has('twin') ? (box.min.x + box.max.x) / 2 : top.x, tagY: Math.max(box.max.y, rec.finish ?? 0) + 0.5 };
  }

  // a plot still waiting for its tower: a board with the level's number, and barriers (grey when locked)
  emptyPlot(group, lot) {
    const R = this.r, a = -EMPTY_W / 2, b = EMPTY_W / 2, locked = lot.state === 'locked';
    this.ground(group, a, b, false, 0);
    const tex = plotSign(lot.id, locked ? 'locked' : 'not built yet', locked ? '#d9d6e3' : '#fff4d6', () => { this.dirty = true; });
    this.city.ownTex.push(tex);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.62, 0.12), [R.toon('#a0612e'), R.toon('#a0612e'), R.toon('#a0612e'), R.toon('#a0612e'), new THREE.MeshBasicMaterial({ map: tex }), R.toon('#a0612e')]);
    board.position.set(0, 2.1, -0.6);
    board.castShadow = true;
    group.add(board);
    for (const sx of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.16), R.toon('#7a4a24'));
      post.position.set(sx, 0.7, -0.6);
      post.castShadow = true;
      group.add(post);
    }
    const stripes = locked ? R.toon('#9a9aa8') : R.toon('#ffffff', { map: TX.stripesTexture('#ff7a1a', '#ffffff', 6) });
    for (const sx of [-1, 1]) {
      const bar = new THREE.Group();
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.1), stripes);
      plank.position.y = 0.75;
      bar.add(plank);
      for (const lx of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), R.toon('#5b5b6e'));
        leg.position.set(lx, 0.45, 0);
        bar.add(leg);
      }
      bar.position.set(sx * 2.15, 0, 1.4);
      bar.rotation.y = sx * 0.12;
      bar.traverse((o) => { o.castShadow = true; });
      group.add(bar);
    }
    if (!locked) {
      for (const sx of [-3.05, 3.15]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 14), R.toon('#ff7a1a'));
        cone.position.set(sx, 0.375, 2.2);
        cone.castShadow = true;
        group.add(cone);
      }
    }
    return { a, b, tagX: 0, tagY: 3.2 };
  }

  // a plot's ground: grass (snow on the ice), in two halves either side of a chasm
  ground(group, a, b, snowy, g2) {
    for (const [x0, x1] of g2 ? [[a, -g2], [g2, b]] : [[a, b]]) group.add(groundSlab((c, o) => this.r.toon(c, o), x0, x1, { kind: snowy ? 'snow' : 'grass', z0: -6.2, z1: 3.2, deep: 3 }));
    if (g2) {
      const pit = new THREE.Mesh(new THREE.BoxGeometry(g2 * 2, 30, 9.4), new THREE.MeshBasicMaterial({ color: '#120d18' }));
      pit.position.set(0, -15.02, -1.6);
      group.add(pit);
    }
  }

  // the pavement and the road in front of the plots, with a street lamp between each two
  street(scene, x0, x1) {
    const R = this.r, a = x0 - 80, b = x1 + 80, L = b - a;
    const slab = (z0, z1, y, color) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, 3 + y, z1 - z0), R.toon(color));
      m.position.set((a + b) / 2, (y - 3) / 2, (z0 + z1) / 2);
      m.receiveShadow = true;
      scene.add(m);
    };
    slab(3.2, 4.8, 0.14, '#ddd6ca');     // pavement
    slab(4.8, 4.95, 0.2, '#b9b1a4');     // kerb
    slab(4.95, 13, 0.02, '#55556a');     // road
    slab(13, 14.6, 0.14, '#ddd6ca');     // the far pavement
    slab(14.6, 60, 0, '#7fcf6c');        // and grass beyond
    // the dashes down the middle of the road
    const n = Math.ceil(L / 3.4);
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.03, 0.2), R.toon('#ffe066'), n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) dash.setMatrixAt(i, m4.makeTranslation(a + i * 3.4, 0.03, 9));
    scene.add(dash);
    // street lamps where two plots meet
    const xs = this.city.lots.map((l) => l.x0).concat([x1]);
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 4.2, 10), R.toon('#3a3a48'), xs.length);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), R.toon('#3a3a48'), xs.length);
    const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff3b0' }), xs.length);
    xs.forEach((x, i) => {
      pole.setMatrixAt(i, m4.makeTranslation(x, 2.24, 4));
      arm.setMatrixAt(i, m4.makeTranslation(x + 0.4, 4.25, 4));
      lamp.setMatrixAt(i, m4.makeTranslation(x + 0.8, 4.1, 4));
    });
    pole.castShadow = true;
    scene.add(pole, arm, lamp);
  }

  // behind the plots: the same painted world as behind the field (meadow, fence, bushes, hills with trees,
  // the skyline, mountains, sun and clouds), stretched to the length of the street
  backdrop(scene, x0, x1) {
    const c = this.city, mid = (x0 + x1) / 2, L = x1 - x0;
    const flat = (color, opts = {}) => new THREE.MeshBasicMaterial({ color, ...opts });
    const mountains = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(900, L + 720), 120), new THREE.MeshBasicMaterial({ map: TX.backdropTexture(), transparent: true, depthWrite: false }));
    mountains.position.set(mid, 35, -240);
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(900, L + 720), 118), new THREE.MeshBasicMaterial({ map: TX.cloudBankTexture(), transparent: true, depthWrite: false }));
    bank.position.set(mid, 34, -244);
    scene.add(bank, mountains);
    const sx = mid + L * 0.18;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), new THREE.MeshBasicMaterial({ map: TX.glowTexture(), transparent: true, depthWrite: false, fog: false }));
    glow.position.set(sx, 62, -235.5);
    const rays = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshBasicMaterial({ map: TX.sunRaysTexture(), transparent: true, depthWrite: false, fog: false }));
    rays.position.set(sx, 62, -236);
    const rim = new THREE.Mesh(new THREE.CircleGeometry(8.8, 48), flat('#ffb53b', { fog: false }));
    rim.position.set(sx, 62, -234.6);
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(8, 48), flat('#ffe766', { fog: false }));
    sunDisc.position.set(sx, 62, -234.5);
    scene.add(rays, glow, rim, sunDisc);
    // the skyline, big enough to fill the view from either end of the street
    const CS = clamp((L + 300) / CITY.w, 0.72, 0.85);
    const cityMat = new THREE.MeshBasicMaterial({ map: this.tex.city, transparent: true, depthWrite: false, visible: !!this.tex.city.image });
    const skyline = new THREE.Mesh(new THREE.PlaneGeometry(CITY.w * CS, CITY.h * CS), cityMat);
    skyline.position.set(mid, CITY.base * CS - 11 + CITY.h * CS / 2, -205);
    scene.add(skyline);
    // hills, trees on them, the meadow, a fence and bushes along the back of the plots
    const h0 = x0 - 280, h1 = x1 + 280;
    const farY = addHill(scene, -150, hillCurve(3, 5, 1.3), '#bfe8d6', '#a3d6c2', '#7fb7a4', 0.55, h0, h1);
    const midY = addHill(scene, -95, hillCurve(0, 4, 2.1), '#a6e2a2', '#86cf8d', '#5aa873', 0.45, h0, h1);
    const nearY = addHill(scene, -55, hillCurve(1.2, 2.2, 0.4), '#98de8e', '#7acb78', '#4f9c5e', 0.32, h0, h1);
    const spriteMat = new THREE.MeshBasicMaterial({ map: this.tex.sprites, transparent: true, alphaTest: 0.3, visible: !!this.tex.sprites.image });
    c.texMats.push(cityMat, spriteMat);
    const rnd = seeded(777);
    const len = (a, b) => b - a;
    const forest = (z, f, a, b, per, ...rest) => addForest(scene, rnd, z, f, a, b, Math.round(len(a, b) / per), ...rest);
    forest(-148.5, farY, h0 + 60, h1 - 60, 7.3, 7, 10, spriteMat, { kinds: ['pine', 'pine', 'oak', 'poplar'], minTop: 2.5, slope: 0.6 });
    forest(-93.5, midY, h0 + 80, h1 - 80, 4.6, 6, 9, spriteMat, { minTop: 0, slope: 0.6 });
    forest(-53.5, nearY, h0 + 120, h1 - 120, 4.2, 3.6, 5.6, spriteMat, { floor: 0, slope: 1.4 });
    forest(-7.6, () => 0, x0 - 70, x1 + 70, 2.8, 1.3, 2.1, spriteMat, { kinds: ['bush'] });
    const mt = TX.meadowTexture().clone();
    mt.needsUpdate = true;
    mt.repeat.set((L + 700) / 17, 49 / 17);
    c.ownTex.push(mt);
    const meadow = new THREE.Mesh(new THREE.PlaneGeometry(L + 700, 49), new THREE.MeshBasicMaterial({ map: mt }));
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.set(mid, -0.05, -30.5);
    scene.add(meadow);
    const fx0 = x0 - 70, n = Math.ceil((L + 140) / 2);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 1.4, 0.25), this.r.toon('#fff4e0'), n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) posts.setMatrixAt(i, m4.makeTranslation(fx0 + i * 2, 0.7, -6.4));
    scene.add(posts);
    for (const y of [0.55, 1.1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(L + 140, 0.14, 0.1), this.r.toon('#fff4e0'));
      rail.position.set(mid, y, -6.3);
      scene.add(rail);
    }
    // clouds
    const cloudGeos = CLOUDS.map((k) => spriteGeometry(k, 1, true));
    const clouds = Math.round((L + 300) / 24);
    for (let i = 0; i < clouds; i++) {
      const cloud = new THREE.Mesh(cloudGeos[i % cloudGeos.length], spriteMat);
      const s = 7 + ((i * 7) % 5);
      cloud.scale.set(s, s, 1);
      cloud.position.set(x0 - 150 + i * 24 + rnd() * 8, 27 + (i * 17) % 22, -70 - (i % 3) * 18);
      scene.add(cloud);
    }
  }

  // everything the street made for itself (not the pieces' shapes and colours, which the game keeps)
  dispose() {
    const c = this.city;
    if (!c) return;
    const R = this.r, shared = new Set();
    for (const e of R.geos.values()) shared.add(e.geo).add(e.hull);
    const keep = new Set([...R.mats.values(), ...R.inks.values()]);
    c.scene.traverse((o) => {
      if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
      for (const m of [].concat(o.material || [])) if (!keep.has(m)) m.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const t of c.ownTex) t.dispose();
    c.sun.shadow.dispose();
    this.city = null;
  }
}
