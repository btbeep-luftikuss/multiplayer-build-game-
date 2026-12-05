// The gallery of record builds: for every level, the tower that beat it fastest. The TV keeps each one
// (in its browser storage) as a list of the pieces and where they stood, with the shape of the ground they
// stood on, and draws it again as a little 3D picture made of the game's own pieces.
import * as THREE from 'three';
import { LEVELS, REMIX, MOD_INFO } from '../shared/levels.js';
import * as TX from './textures.js';
import { extrude } from './render.js';
import { cleanRecords, keepBuild, RECORD_IDS as IDS } from './records.js';

const THUMB = { w: 300, h: 380 };  // the pictures on the cards (pixels)
const BIG = { w: 720, h: 912 };    // the close-up
const INK = '#1e1533';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const m1 = (v) => String(Math.round(v * 10) / 10);
const defOf = (id) => (id === 'remix' ? REMIX : LEVELS.find((l) => String(l.id) === String(id)));
const title = (id) => (id === 'remix' ? 'Endless Remix' : `Level ${id}`);

// what the ground under the tower looks like: [front and back, top and sides]
const PAD_COLORS = {
  solid: ['#ffc21a', '#d4cec3'], tilt: ['#ffc21a', '#d4cec3'], soft: ['#ff8fc8', '#ffb3d9'], hill: ['#a39486', '#79c25a'],
  belt: ['#5b5b6e', '#8a8a9c'], roof: ['#c6dcf7', '#d4cec3'], cliff: ['#a39486', '#79c25a'], base: ['#a39486', '#8c7d70'],
};

export class Gallery {
  constructor(root, renderer, game, { records, save }) {
    this.r = renderer;
    this.game = game;
    this.save = save;
    this.records = cleanRecords(records);
    this.pics = new Map();     // card pictures already drawn, by level and date
    this.queue = [];           // levels whose card picture is still to draw (one each frame)
    this.zoomId = null;        // the level shown close up
    this.lastSaved = null;     // the build saved by the last round, if it was a record
    this.gl = null;            // a small renderer of its own, made the first time a picture is needed
    const p = this.panel = el('div', 'panel');
    p.id = 'gallery';
    p.innerHTML = `
      <div class="head"><h1>🏆 Record builds</h1><span class="sub">The fastest tower that beat each level, as it stood at the end</span><button data-act="close" class="big">Back</button></div>
      <div class="cards"></div>
      <div class="zoom">
        <div class="pic"></div>
        <div class="info"></div>
      </div>`;
    root.appendChild(p);
    p.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.act === 'close') this.close();
      else if (b.dataset.act === 'all') this.zoom(null);
      else if (b.dataset.act === 'prev') this.step(-1);
      else if (b.dataset.act === 'next') this.step(1);
      else if (b.dataset.id && this.records[b.dataset.id]) this.zoom(b.dataset.id);
    });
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
    if (this.isOpen) this.renderCards();
    return true;
  }

  // the round just won made it into the gallery (for the results panel)
  saved(res) { return !!(res?.level && this.lastSaved && this.lastSaved.id === String(res.level.id) && this.lastSaved.time === res.level.time); }

  // ---------- the panel ----------

  open() {
    this.panel.classList.add('show');
    this.zoom(null);
    this.renderCards();
  }

  close() {
    if (!this.isOpen) return;
    this.panel.classList.remove('show');
    this.queue = [];
  }

  toggle(on = !this.isOpen) { if (on) this.open(); else this.close(); }

  // Escape: out of the close-up first, then out of the gallery
  back() { if (this.zoomId) this.zoom(null); else this.close(); }

  renderCards() {
    const g = this.game, pr = g.progress;
    const box = this.panel.querySelector('.cards');
    box.innerHTML = '';
    this.queue = [];
    for (const id of IDS) {
      const def = defOf(id), rec = this.records[id];
      const locked = id === 'remix' ? !g.remixUnlocked : Number(id) > pr.unlocked;
      const best = id === 'remix' ? (pr.remix.wins ? pr.remix.best : null) : pr.levels[id]?.done ? pr.levels[id].best : null;
      const card = el('button', 'gcard' + (rec ? ' has' : locked ? ' locked' : ' empty'));
      card.dataset.id = id;
      const pic = el('div', 'pic');
      if (rec) {
        const key = `${id}:${rec.date}`;
        if (this.pics.has(key)) pic.appendChild(this.pics.get(key));
        else { pic.innerHTML = `<span class="ph">${def.icon}</span>`; this.queue.push(id); }
      } else {
        pic.innerHTML = locked ? '<span class="ph">🔒</span>'
          : `<span class="ph">${def.icon}</span><span class="why">${best !== null ? `Beaten in ${fmtTime(best)}, before the gallery. Win it again to keep the tower here!` : 'Not beaten yet'}</span>`;
      }
      card.appendChild(pic);
      card.appendChild(el('div', 'nm', `<b>${id === 'remix' ? '🎲' : id}</b> ${esc(def.name)}`));
      if (rec) {
        card.appendChild(el('div', 'st', `⏱ ${fmtTime(rec.time)} · ${m1(rec.height)} m · ${rec.pieces.length} 🧱`));
        card.appendChild(el('div', 'who', rec.players.map((p) => `<i style="background:${p.color}" title="${esc(p.name)}"></i>`).join('')));
      }
      box.appendChild(card);
    }
  }

  // the close-up of one level's record build (null: back to all the cards)
  zoom(id) {
    this.zoomId = id && this.records[id] ? String(id) : null;
    this.panel.classList.toggle('zoomed', !!this.zoomId);
    if (!this.zoomId) return;
    id = this.zoomId;
    const rec = this.records[id], def = defOf(id);
    const pic = this.panel.querySelector('.zoom .pic');
    pic.innerHTML = '';
    const c = this.picture(rec, BIG);
    if (c) pic.appendChild(c);
    else pic.innerHTML = `<span class="ph">${def.icon}</span>`;
    const date = rec.date ? new Date(rec.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const mods = rec.mods.map((k) => `<span>${MOD_INFO[k].icon} ${MOD_INFO[k].label}</span>`).join('') || '<span>🧱 Just building</span>';
    const n = this.count;
    this.panel.querySelector('.zoom .info').innerHTML =
      `<div class="lvl">${def.icon} ${title(id)}</div><div class="name">${esc(def.name)}</div>` +
      `<div class="time">⏱ ${fmtTime(rec.time)}</div>` +
      `<div class="facts"><span>📏 ${m1(rec.height)} m tall</span><span>🧱 ${rec.pieces.length} piece${rec.pieces.length === 1 ? '' : 's'}</span></div>` +
      `<div class="mods">${mods}</div>` +
      (rec.players.length ? `<div class="by">Built by</div><ul class="who">${rec.players.map((p) => `<li style="--c:${p.color}"><span class="dot"></span>${esc(p.name)}</li>`).join('')}</ul>` : '') +
      (date ? `<div class="date">${esc(date)}</div>` : '') +
      `<div class="nav">${n > 1 ? '<button data-act="prev">◀</button><button data-act="next">▶</button>' : ''}<button data-act="all" class="big">All builds</button></div>`;
  }

  // flip through the records (from the close-up, or into it)
  step(d) {
    const have = IDS.filter((id) => this.records[id]);
    if (!have.length) return;
    const i = have.indexOf(this.zoomId);
    this.zoom(i < 0 ? have[d > 0 ? 0 : have.length - 1] : have[(i + d + have.length) % have.length]);
  }

  // each frame: draw one more card picture
  update() {
    if (!this.isOpen || !this.queue.length) return;
    const id = this.queue.shift(), rec = this.records[id];
    const card = this.panel.querySelector(`.gcard[data-id="${id}"] .pic`);
    if (!rec || !card) return;
    const c = this.picture(rec, THUMB);
    if (!c) { this.queue = []; return; }
    this.pics.set(`${id}:${rec.date}`, c);
    card.innerHTML = '';
    card.appendChild(c);
  }

  // ---------- the pictures ----------

  // a canvas showing the build (null if this screen can't draw them)
  picture(rec, size) {
    if (this.gl === null) {
      try {
        this.gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        this.gl.setPixelRatio(1);
        this.gl.outputColorSpace = THREE.SRGBColorSpace;
        this.gl.shadowMap.enabled = this.r.renderer.shadowMap.enabled;
        this.gl.shadowMap.type = THREE.PCFShadowMap;
      } catch (err) {
        console.warn('gallery: no pictures', err);
        this.gl = false;
      }
    }
    if (!this.gl) return null;
    const { scene, camera, dispose } = this.stage(rec, size.w / size.h);
    this.gl.setSize(size.w, size.h, false);
    this.gl.render(scene, camera);
    const c = document.createElement('canvas');
    c.width = size.w; c.height = size.h;
    c.getContext('2d').drawImage(this.gl.domElement, 0, 0);
    dispose();
    return c;
  }

  // the scene for one build: sky, ground, what it was built on, the finish line and the pieces
  stage(rec, aspect) {
    const R = this.r;
    const scene = new THREE.Scene();
    const own = { geos: [], texs: [] };
    const geo = (g) => { own.geos.push(g); return g; };
    const basic = (o) => new THREE.MeshBasicMaterial(o);
    const add = (mesh, shadow = true) => { mesh.castShadow = mesh.receiveShadow = shadow; scene.add(mesh); return mesh; };
    const mods = new Set(rec.mods);
    const dark = mods.has('dark');
    scene.background = dark ? TX.nightSkyTexture() : R.daySky;
    scene.add(new THREE.HemisphereLight(dark ? '#9fb4ff' : '#e4f4ff', dark ? '#3a2f5a' : '#ffe0b5', dark ? 0.75 : 1.25));
    const sun = new THREE.DirectionalLight(dark ? '#c4d0ff' : '#fff3df', dark ? 1.4 : 2.1);
    scene.add(sun, sun.target);

    // the ground: a grassy slab (snowy on the ice), in two halves either side of a chasm
    const gh = rec.ground, g2 = rec.gap / 2;
    const top = mods.has('ice') ? R.toon('#eef8ff') : R.toon('#ffffff', { map: TX.grassTexture() });
    const soil = R.toon('#9a6942');
    const groundMats = [soil, soil, top, soil, R.toon('#ffffff', { map: TX.dirtTexture() }), soil];
    for (const [x0, x1] of g2 ? [[-gh, -g2], [g2, gh]] : [[-gh, gh]]) {
      const m = add(new THREE.Mesh(geo(new THREE.BoxGeometry(x1 - x0, 3, 9)), groundMats));
      m.position.set((x0 + x1) / 2, -1.5, -1.5);
      m.castShadow = false;
    }
    if (g2) {
      const pit = add(new THREE.Mesh(geo(new THREE.BoxGeometry(g2 * 2, 30, 9)), basic({ color: '#120d18' })), false);
      pit.position.set(0, -15.02, -1.6);
    }

    // what it was built on, as the outlines of the pad's shapes
    const edgeMat = new THREE.LineBasicMaterial({ color: INK });
    const box = new THREE.Box3();
    for (const pad of rec.pads) {
      let [front, side] = PAD_COLORS[pad.k] || PAD_COLORS.solid;
      if (mods.has('ice') && (pad.k === 'solid' || pad.k === 'tilt')) [front, side] = ['#bfe9fa', '#eef8ff'];
      if (pad.k === 'roof' && pad.pts[0][0] < 0) front = '#f7c6c7';
      const g = geo(extrude(pad.pts, 0.05, 2.2));
      add(new THREE.Mesh(g, [R.toon(front), R.toon(side)]));
      scene.add(new THREE.LineSegments(geo(new THREE.EdgesGeometry(g, 40)), edgeMat));
    }

    // the pieces, just where they stood
    for (const [type, x, y, a] of rec.pieces) {
      const { group } = R.pieceGroup(type);
      group.position.set(x, y, 0);
      group.rotation.z = a;
      scene.add(group);
      group.updateMatrixWorld(true);
      box.expandByObject(group);
    }

    // the finish line it beat: a dotted band behind the tower and in front of it
    if (rec.finish !== null) {
      const dots = TX.dotsTexture().clone();
      dots.needsUpdate = true;
      dots.repeat.set(gh * 2 / 0.6, 1);
      own.texs.push(dots);
      for (const [z, op] of [[-1.05, 1], [1.05, 0.55]]) {
        const band = add(new THREE.Mesh(geo(new THREE.PlaneGeometry(gh * 2, 0.3)), basic({ map: dots, transparent: true, opacity: op, depthWrite: false })), false);
        band.position.set(0, rec.finish, z);
      }
      box.expandByPoint(new THREE.Vector3(box.min.x, rec.finish + 0.4, 0));
    }

    // the camera: from the front, a little from above and to the side, with the whole build (down to the
    // ground, and at least a little of what it stands on either side) in view
    box.expandByPoint(new THREE.Vector3(box.min.x, -0.6, 0));
    const mid = (box.min.x + box.max.x) / 2;
    box.expandByPoint(new THREE.Vector3(mid - 2.8, 0, 0)).expandByPoint(new THREE.Vector3(mid + 2.8, 0, 0));
    const c = box.getCenter(new THREE.Vector3());
    const w = box.max.x - box.min.x + 1.2, h = box.max.y - box.min.y + 2.2;
    const fov = 30, t = Math.tan((fov / 2) * Math.PI / 180);
    const dist = Math.max(h / 2 / t, w / 2 / (t * aspect), 6) + 1.2;
    const yaw = 0.26, pitch = 0.12;
    const camera = new THREE.PerspectiveCamera(fov, aspect, 0.5, dist * 4);
    camera.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(c.x, c.y, 0);

    // sunlight (with shadows) over just the build
    const r = Math.max(w, h) * 0.7 + 2;
    sun.position.set(c.x - 12, c.y + 30, 22);
    sun.target.position.set(c.x, c.y, 0);
    sun.castShadow = this.gl.shadowMap.enabled;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;

    const dispose = () => {
      // the pieces' own extras (a column's caps, a magnet's tips, ...): everything the main renderer doesn't keep
      const shared = new Set();
      for (const e of R.geos.values()) shared.add(e.geo).add(e.hull);
      const keep = new Set([...R.mats.values(), ...R.inks.values()]);
      scene.traverse((o) => {
        if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
        for (const m of [].concat(o.material || [])) if (!keep.has(m)) m.dispose();
      });
      for (const g of own.geos) g.dispose();
      for (const tx of own.texs) tx.dispose();
      sun.shadow.dispose();
    };
    return { scene, camera, dispose };
  }
}
