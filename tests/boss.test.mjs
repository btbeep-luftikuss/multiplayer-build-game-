// The boss of Claw Inc. is built of separate blocks: none of them may run into another, in any mood. `npm test`
import * as THREE from 'three';
import { Kit } from '../src/host/shapes.js';

// (no browser here: painted parts are left blank)
const blank = new Proxy(() => {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : blank), apply: () => blank, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => blank }), createElementNS: () => ({ getContext: () => blank }) };
globalThis.Path2D = class {};

// remember each part a Kit is given, and which group it ends up in
const { add, build } = Kit.prototype, madeOf = new Map();
// (what isn't convex, a tuft of hair, is tested in pieces that are: between one ring of its corners and the next)
const slices = ({ parameters: { rings, sides } = {}, attributes: { position: p } }) => rings && Array.from({ length: rings - 1 }, (_, i) => Array.from({ length: sides * 2 }, (_, k) => new THREE.Vector3().fromBufferAttribute(p, i * sides + k)));
Kit.prototype.add = function (geo, color, at = [0, 0, 0], opts = {}) {
  add.call(this, geo.clone(), color, at, opts);
  const cut = slices(geo), M = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(opts.turn || [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
  if (cut) { const list = cut.map((t) => t.map((v) => v.applyMatrix4(M))); list.slices = true; (this.named ||= []).push(list); return this; }
  const p = this.parts.at(-1).attributes.position, seen = new Set(), pts = [];
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); if (!seen.has(k)) { seen.add(k); pts.push(new THREE.Vector3().fromBufferAttribute(p, i)); } }
  (this.named ||= []).push(pts);
  return this;
};
Kit.prototype.build = function (...a) { const g = build.apply(this, a); madeOf.set(g, this.named); return g; };
const { FounderFigure } = await import('../src/host/founder.js');

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };

// do two convex sets of points overlap? (GJK)
const far = (P, d) => { let b = P[0], m = -Infinity; for (const p of P) { const v = p.dot(d); if (v > m) { m = v; b = p; } } return b; };
function overlap(A, B) {
  const V = (d) => far(A, d).clone().sub(far(B, d.clone().negate()));
  let d = new THREE.Vector3(1, 0.1, 0.05), S = [V(d)];
  d = S[0].clone().negate();
  for (let i = 0; i < 40; i++) {
    const p = V(d);
    if (p.dot(d) <= 1e-9) return false;
    S.unshift(p);
    const [a, b, c, e] = S, ao = a.clone().negate(), tri = (u, v, w) => u.clone().cross(v).cross(w);
    if (S.length === 2) { const ab = b.clone().sub(a); if (ab.dot(ao) > 0) { d = tri(ab, ao, ab); if (d.lengthSq() < 1e-12) return true; } else { S = [a]; d = ao; } } else {
      const face = (q, r) => { // the triangle a, q, r: the part of it nearest the origin
        const aq = q.clone().sub(a), ar = r.clone().sub(a), n = aq.clone().cross(ar);
        if (n.clone().cross(ar).dot(ao) > 0) { if (ar.dot(ao) > 0) { S = [a, r]; d = tri(ar, ao, ar); } else if (aq.dot(ao) > 0) { S = [a, q]; d = tri(aq, ao, aq); } else { S = [a]; d = ao; } } else if (aq.clone().cross(n).dot(ao) > 0) { if (aq.dot(ao) > 0) { S = [a, q]; d = tri(aq, ao, aq); } else { S = [a]; d = ao; } } else if (n.dot(ao) > 0) { S = [a, q, r]; d = n; } else { S = [a, r, q]; d = n.negate(); }
      };
      if (S.length === 3) face(b, c); else {
        const ab = b.clone().sub(a), ac = c.clone().sub(a), ae = e.clone().sub(a), out = (n, o) => (n.dot(o) > 0 ? n.negate() : n);
        if (out(ab.clone().cross(ac), ae).dot(ao) > 0) face(b, c); else if (out(ac.clone().cross(ae), ab).dot(ao) > 0) face(c, e); else if (out(ae.clone().cross(ab), ac).dot(ao) > 0) face(e, b); else return true;
      }
    }
  }
  return false;
}

console.log('The boss: no part runs into another');
const f = new FounderFigure({ ramp: null, toon: () => null, matToon: null, outline: null, inkMat: null });
// every part, by name: [the group it moves with, its points there, what it may touch: the parts it's joined to]
const parts = [];
const take = (name, group, list) => { group.traverse((o) => { madeOf.get(o)?.forEach((pts, i) => { for (const q of pts.slices ? pts : [pts]) parts.push({ name: list ? list[i] ?? name : name, o, pts: q }); }); }); };
const own = (g) => g.children.find((c) => madeOf.has(c));
f.legs.forEach((l, i) => take('leg' + i, l));
take('coat', own(f.torso));
f.arms.forEach((a, i) => { take('sleeve' + i, own(a)); take('fore' + i, own(a.userData.fore)); take('hand' + i, a.userData.open); take('fist' + i, a.userData.shut); });
take('spanner', f.wrench);
take('head', own(f.head), ['neck', 'face', ...Array(8).fill('hair behind'), ...Array(8).fill('hair left'), ...Array(8).fill('hair right'), 'strap', 'goggles', 'goggles', 'goggles', 'goggles']);
f.brows.forEach((b, i) => take('eyebrow ' + (i ? 'right' : 'left'), b));
take('hat', own(f.hat));
take('propeller', f.propeller);
const names = new Set(parts.map((p) => p.name));
ok(['face', 'goggles', 'hat', 'propeller', 'hair behind', 'hair left', 'hair right', 'eyebrow left', 'eyebrow right', 'hand0', 'hand1', 'fist1', 'spanner', 'coat', 'leg0'].every((n) => names.has(n)), `${parts.length} parts found: ${[...names].join(', ')}`);
// joints: what's meant to be fastened together
const joined = new Set(['sleeve0 fore0', 'sleeve1 fore1', 'fore0 hand0', 'fore1 hand1', 'fore1 fist1', 'fist1 spanner', 'hair left face', 'hair right face', 'hair behind face', 'hair left hair behind', 'hair right hair behind', 'hair left strap', 'hair right strap', 'hair behind strap', 'sleeve0 coat', 'sleeve1 coat', 'leg0 coat', 'leg1 coat', 'neck coat', 'neck face', 'face strap', 'face goggles', 'goggles strap', 'hat propeller']);
const ok2 = (a, b) => a === b || joined.has(`${a} ${b}`) || joined.has(`${b} ${a}`);
for (const mood of ['ride', 'scheme', 'pitch', 'fret', 'happy', 'sad']) {
  const hits = new Map();
  for (const flying of mood === 'ride' || mood === 'pitch' ? [false, true] : [false]) {
    for (let t = 0; t < 1.5; t += 1 / 60) f.pose(mood, 1 / 60, t, { flying, look: -0.15 }); // (settle into it)
    for (let k = 0; k < 40; k++) {
      const t = 3 + k * 0.137;
      for (let i = 0; i < 6; i++) f.pose(mood, 1 / 60, t, { flying, look: mood === 'fret' ? 0.6 * Math.sin(t * 3) : -0.15 });
      f.root.updateMatrixWorld(true);
      const now = parts.filter((p) => p.name !== 'fist0' && p.name !== (f.wrench.visible ? 'hand1' : 'fist1') && (f.wrench.visible || p.name !== 'spanner')).map((p) => { const w = p.pts.map((v) => v.clone().applyMatrix4(p.o.matrixWorld)), box = new THREE.Box3().setFromPoints(w); const c = box.getCenter(new THREE.Vector3()); return { name: p.name, w: w.map((v) => v.sub(c).multiplyScalar(0.985).add(c)), box }; });
      for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
        const a = now[i], b = now[j];
        if (ok2(a.name, b.name) || !a.box.intersectsBox(b.box)) continue;
        if (overlap(a.w, b.w)) { const key = `${a.name} × ${b.name}${flying ? ' (flying)' : ''}`; hits.set(key, (hits.get(key) || 0) + 1); }
      }
    }
  }
  ok(hits.size === 0, `${mood}${hits.size ? `: ${[...hits].map(([k, n]) => `${k} ${n}×`).join(', ')}` : ''}`);
}
{ // the eyebrows keep clear of the goggles and the hat with their outlines too (as seen from the front)
  let gap = 9;
  for (const mood of ['ride', 'scheme', 'pitch', 'fret', 'happy', 'sad']) for (let k = 0; k < 60; k++) {
    for (let i = 0; i < 8; i++) f.pose(mood, 1 / 60, 3 + k * 0.1, {});
    f.head.rotation.set(0, 0, 0); f.root.updateMatrixWorld(true);
    const span = (re) => parts.filter((p) => re.test(p.name)).flatMap((p) => p.pts.map((v) => v.clone().applyMatrix4(p.o.matrixWorld).y));
    const brow = span(/^eyebrow/);
    gap = Math.min(gap, Math.min(...brow) - Math.max(...span(/^goggles/)), Math.min(...span(/^hat/)) - Math.max(...brow));
  }
  ok(gap > 0.05, `the eyebrows never reach the goggles or the hat (at least ${gap.toFixed(3)} m between them)`);
}
{ // riding in on the bar, and leaving it: clear of both helicopters, whatever the bar's length
  const { Airlift } = await import('../src/host/delivery.js'), { Founder, BESIDE } = await import('../src/host/founder.js');
  const r = { ramp: null, outlines: false, time: 0, toon: () => new THREE.MeshBasicMaterial(), placeSegment() {} };
  const boxes = (g) => { const list = []; g.traverse((o) => madeOf.get(o)?.forEach((pts) => list.push(new THREE.Box3().setFromPoints((pts.slices ? pts.flat() : pts).map((v) => v.clone().applyMatrix4(o.matrixWorld)))))); return list; };
  for (const [name, half, at, x] of [['title', 11.5, [-4.6, 6.6], 0.45], ...[11, 12, 13, 14, 15, 17, 20, 23].map((h) => [`a bar of ${h * 2} m`, h, [-0.84 * h, 0.84 * h], Math.min(6.4, 0.84 * h - BESIDE)])]) {
    const air = new Airlift(r, { half, top: 14, at }), boss = new Founder(r); let hits = 0, near = 99;
    air.place(1); boss.ride(x);
    for (let i = 0; i < 260; i++) {
      r.time += 1 / 60;
      if (i === 140) boss.leave();
      air.update(1 / 60, r.time); boss.update(1 / 60, air);
      if (!boss.act) break;
      if (i % 4) continue;
      boss.root.updateMatrixWorld(true); air.group.updateMatrixWorld(true);
      for (const h of air.helis) for (const a of boxes(h.group)) for (const b of boxes(boss.root)) { if (a.intersectsBox(b)) hits++; if (i < 140) near = Math.min(near, Math.max(a.min.x - b.max.x, b.min.x - a.max.x, a.min.y - b.max.y, b.min.y - a.max.y, a.min.z - b.max.z, b.min.z - a.max.z)); }
    }
    ok(!hits, `${name}: the helicopters and the boss keep apart (${near.toFixed(2)} m at the closest)`);
  }
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall boss checks passed');
process.exit(failures ? 1 : 0);
