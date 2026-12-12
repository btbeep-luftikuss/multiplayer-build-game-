// Physics checks, run in Node: `npm test`. A little bot drives the claws the way a player would.
import { Sim, STEP, LAYOUT } from '../src/sim/sim.js';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (sim, seconds, each) => { const n = Math.round(seconds / STEP); for (let i = 0; i < n; i++) { if (each && each(i * STEP) === false) return false; sim.step(); } return true; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// steer a claw's trolley to x and its rope to a length; true once it's there and calm
function steer(claw, x, len) {
  const dx = x - claw.x;
  claw.input.mx = clamp(dx * 0.9 - claw.vx * 0.25, -1, 1);
  claw.input.ry = clamp((claw.ropeLen - len) * 1.2, -1, 1);
  const v = claw.body.getLinearVelocity();
  return Math.abs(dx) < 0.06 && Math.abs(claw.body.getPosition().x - x) < 0.08 && Math.abs(claw.ropeLen - len) < 0.08 && Math.hypot(v.x, v.y) < 0.25;
}
function steerUntil(sim, claw, x, len, maxSeconds = 12) {
  let done = false;
  run(sim, maxSeconds, () => { if (steer(claw, x, len)) { done = true; return false; } });
  claw.input.mx = 0; claw.input.ry = 0;
  return done;
}
// rope length that puts the claw's palm at height y
const lenFor = (sim, y) => sim.topY - 0.28 - 0.22 - (y + 0.14 + 0.22 - 0.22);

function placeHeld(sim, claw, x, ropeUp = 2.5) {
  steerUntil(sim, claw, claw.x, ropeUp, 6);
  steerUntil(sim, claw, x, ropeUp, 14);
  claw.drop();
  let released = false;
  run(sim, 9, () => { if (!claw.hold) { released = true; return false; } });
  run(sim, 0.4);
  steerUntil(sim, claw, claw.x, ropeUp, 6);
  return released;
}

console.log('The field fits a 16:9 screen, bar to grass');
{
  for (const n of [2, 4, 8]) {
    const sim = new Sim({ finishHeight: 6 + 0.6 * n, players: n });
    const L = sim.layout;
    const outer = Math.abs(L.slot(n - 1).x1);
    console.log(`   ${n} players: field ±${L.halfW.toFixed(1)} m, pad ±${L.padHalf.toFixed(1)} m, outermost shelf edge ${outer.toFixed(1)} m`);
    ok(outer <= L.halfW && L.padHalf >= 5, `${n} players: every shelf on screen and a wide pad`);
  }
}

console.log('Claw swing');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(0);
  run(sim, 2);
  claw.input.mx = 1;
  run(sim, 1.6);
  claw.input.mx = 0;
  let maxOff = 0;
  run(sim, 1.5, () => { maxOff = Math.max(maxOff, Math.abs(claw.body.getPosition().x - claw.x)); });
  let late = 0;
  run(sim, 3, (t) => { if (t > 2) late = Math.max(late, Math.abs(claw.body.getPosition().x - claw.x)); });
  console.log(`   swing after stopping: ${maxOff.toFixed(2)} m, 3.5-4.5 s later: ${late.toFixed(2)} m`);
  ok(maxOff > 0.3, 'the claw swings when the trolley stops');
  ok(late < 0.35, 'the swing settles within about 4 s');
  ok(Math.abs(claw.body.getAngle()) < 0.2, 'the claw stays upright');
}

console.log('Spawn, grab, carry, place');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(0);
  run(sim, 1);
  const p = sim.spawnOnPlatform(0, 'wood-cube', 0);
  ok(!!p, 'a cube spawns on the platform');
  run(sim, 1.5);
  ok(Math.abs(p.body.getPosition().y - (sim.layout.slot(0).top + 0.5)) < 0.05, `it rests on the platform (y=${p.body.getPosition().y.toFixed(2)})`);
  steerUntil(sim, claw, p.body.getPosition().x, 3, 10);
  claw.drop();
  run(sim, 8, () => claw.state === 'holding' && claw.auto === null ? false : undefined);
  ok(claw.state === 'holding' && claw.hold.piece === p, 'DROP lowers the claw and grabs the cube');
  const placed = placeHeld(sim, claw, 0);
  ok(placed, 'DROP over the pad lowers and lets go');
  run(sim, 1.5);
  ok(Math.abs(p.body.getPosition().y - (LAYOUT.padTop + 0.5)) < 0.06, `the cube sits on the pad (y=${p.body.getPosition().y.toFixed(2)})`);
  ok(Math.abs(sim.tower.height - 1) < 0.05, `tower height 1 m (${sim.tower.height.toFixed(2)})`);
  const lock = sim.events.find((e) => e.type === 'lock');
  ok(!!lock, 'placing it raises a lock event');
}

console.log('Stack ten cubes, spawned straight into the claw');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(1);
  run(sim, 1);
  let placedAll = true;
  for (let i = 0; i < 10; i++) {
    steerUntil(sim, claw, claw.x, 2, 6);
    const p = sim.spawnInClaw(1, 'wood-cube', 0);
    if (!p) { placedAll = false; console.log('   could not spawn into the claw at', i); break; }
    if (!placeHeld(sim, claw, 0.0, 2)) { placedAll = false; console.log('   failed to place', i); break; }
  }
  ok(placedAll, 'ten cubes placed');
  run(sim, 4);
  console.log(`   tower: ${sim.tower.height.toFixed(2)} m, ${sim.tower.count} pieces`);
  ok(sim.tower.height > 9.5, 'the ten-cube tower stands (over 9.5 m)');
  const h0 = sim.tower.height;
  run(sim, 10);
  ok(Math.abs(sim.tower.height - h0) < 0.05, 'and is still standing 10 s later');
}

console.log('A claw reaches a lower shelf under a higher one');
{
  const sim = new Sim({ finishHeight: 8, players: 6 });
  const claw = sim.addPlayer(0);
  sim.addPlayer(2); sim.addPlayer(4); // the shelves above it, further out
  run(sim, 0.5);
  const p = sim.spawnOnPlatform(0, 'wood-short', 0);
  run(sim, 1.5);
  ok(Math.abs(p.body.getPosition().y - (sim.layout.slot(0).top + 0.25)) < 0.05, 'a beam spawns on the bottom shelf');
  claw.drop();
  run(sim, 8, () => (claw.state === 'holding' && !claw.auto ? false : undefined));
  ok(claw.hold?.piece === p, 'DROP reaches down past the upper shelves and grabs it');
  steerUntil(sim, claw, claw.x, 3, 8);
  ok(placeHeld(sim, claw, -4, 3), 'and it can be carried out and placed on the pad');
  run(sim, 1);
  ok(sim.tower.set.has(p), 'where it counts as tower');
}

console.log('Big pieces fit on small shelves');
{
  const sim = new Sim({ finishHeight: 8, players: 8 });
  for (let s = 0; s < 8; s++) sim.addPlayer(s);
  run(sim, 0.5);
  let all = true;
  for (const slot of [0, 1, 2, 3, 4, 5]) {
    for (const [type, turns] of [['wood-beam', 0], ['stone-slab', 0], ['metal-girder', 2], ['wood-beam', 2], ['stone-arch', 1]]) {
      const p = sim.spawnOnPlatform(slot, type, 0);
      if (!p) { all = false; console.log(`   no room for a ${type} on shelf ${slot}`); continue; }
      for (let i = 0; i < turns; i++) if (sim.turnPlatformPiece(slot, 1) !== 'turned') { all = false; console.log(`   could not turn a ${type} on shelf ${slot}`); }
      sim.removePiece(p, 'test');
    }
  }
  ok(all, 'long beams, heavy bases and girders arrive (and turn upright) on every shelf, even the lower, narrower ones');
}

console.log('Heavy pieces reel in slower');
{
  const sim = new Sim({ finishHeight: 8 });
  const a = sim.addPlayer(0), b = sim.addPlayer(1);
  run(sim, 1);
  sim.spawnInClaw(0, 'foam-cube', 0);
  sim.spawnInClaw(1, 'stone-slab', 0);
  run(sim, 1);
  const la = a.ropeLen, lb = b.ropeLen;
  a.input.ry = 1; b.input.ry = 1;
  run(sim, 0.5);
  const da = la - a.ropeLen, db = lb - b.ropeLen;
  console.log(`   reeled in 0.5 s: foam ${da.toFixed(2)} m, slab ${db.toFixed(2)} m`);
  ok(db < da * 0.6, 'the heavy base reels in noticeably slower');
  ok(b.hold && b.hold.piece.type === 'stone-slab', 'and the claw keeps hold of it');
}

console.log('Rotate a held piece');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(0);
  run(sim, 1);
  const p = sim.spawnInClaw(0, 'wood-short', 0);
  run(sim, 0.5);
  claw.rotateStart(1); claw.rotateEnd();
  run(sim, 1.5);
  const a1 = p.body.getAngle() - claw.body.getAngle();
  claw.rotateStart(1); claw.rotateEnd();
  run(sim, 1.5);
  const a2 = p.body.getAngle() - claw.body.getAngle();
  console.log(`   after one turn ${(a1 * 180 / Math.PI).toFixed(1)}°, two turns ${(a2 * 180 / Math.PI).toFixed(1)}°`);
  ok(Math.abs(a1 - Math.PI / 4) < 0.06, 'one tap turns it 45°');
  ok(Math.abs(a2 - Math.PI / 2) < 0.06, 'two taps turn it 90°');
  claw.rotateStart(-1); claw.rotateEnd();
  run(sim, 1.5);
  ok(Math.abs(p.body.getAngle() - claw.body.getAngle() - Math.PI / 4) < 0.06, 'the other button turns it back');
}

console.log('An off-centre grab on a heavy girder slips; a centred one holds');
{
  for (const [offset, expectSlip] of [[1.4, true], [0, false]]) {
    const sim = new Sim({ finishHeight: 8 });
    const claw = sim.addPlayer(1);
    run(sim, 0.5);
    const g = sim.createPiece('metal-girder', 1, claw.x + offset, sim.layout.slot(0).top + 0.25, 0);
    run(sim, 1);
    claw.drop();
    run(sim, 8, () => (claw.state === 'holding' && !claw.auto ? false : undefined));
    claw.input.ry = 1;
    run(sim, 1.2);
    claw.input.ry = 0;
    run(sim, 1.5);
    const tilt = Math.abs(g.body.getAngle());
    console.log(`   offset ${offset} m: holding ${claw.hold?.piece === g}, tilt ${(tilt * 180 / Math.PI).toFixed(0)}°`);
    ok(claw.hold?.piece === g && (expectSlip ? tilt > 0.35 : tilt < 0.1), expectSlip ? 'held by the end, it swings down in the grip' : 'held in the middle, it stays level');
  }
}

console.log('Turntable: pieces turn on the shelf without falling over');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(0);
  run(sim, 0.5);
  const top = sim.layout.slot(0).top;
  for (const [type, turns] of [['wood-cube', 1], ['wood-short', 1], ['wood-post', 1], ['wood-wedge', 3], ['wood-short', 2]]) {
    const p = sim.spawnOnPlatform(0, type, 0);
    run(sim, 0.5);
    for (let i = 0; i < turns; i++) sim.turnPlatformPiece(0, 1);
    run(sim, 3);
    const want = turns * Math.PI / 4;
    console.log(`   ${type} turned ${turns * 45}°: now at ${(p.body.getAngle() * 180 / Math.PI).toFixed(0)}°, bottom ${(p.body.getPosition().y + 0).toFixed(2)}`);
    ok(Math.abs(p.body.getAngle() - want) < 0.02, `a ${type} stays at ${turns * 45}° on the turntable`);
    ok(sim.shelfBusy(0), 'and keeps the shelf busy');
    sim.removePiece(p, 'test');
  }
  ok(!sim.shelfBusy(0) && sim.turnPlatformPiece(0, 1) === 'empty', 'an empty shelf has nothing to turn');
  const p = sim.spawnOnPlatform(0, 'wood-cube', 0);
  sim.turnPlatformPiece(0, 1);
  run(sim, 0.5);
  claw.drop();
  run(sim, 8, () => (claw.state === 'holding' && !claw.auto ? false : undefined));
  ok(claw.hold?.piece === p && !p.parked && p.body.isDynamic(), 'DROP grabs the turned cube off the turntable');
  ok(!sim.shelfBusy(0), 'which frees the shelf');
  ok(Math.abs(p.body.getAngle() - Math.PI / 4) < 0.1, 'and the claw keeps it at 45°');
  void top;
}

console.log('Sticky goo glues');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(1);
  run(sim, 0.5);
  const base = sim.createPiece('wood-cube', 1, 0, LAYOUT.padTop + 0.5, 0);
  run(sim, 1);
  steerUntil(sim, claw, claw.x, 2, 6);
  sim.spawnInClaw(1, 'sp-goo', 0);
  placeHeld(sim, claw, 0, 2);
  run(sim, 1);
  const weld = sim.events.find((e) => e.type === 'weld');
  ok(!!weld, 'the goo welds to the cube it lands on');
  ok(base.welds.length === 1, 'the cube knows it is glued');
}

console.log('Balloon ties on and lifts');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(1);
  run(sim, 0.5);
  const base = sim.createPiece('stone-cube', 1, 0, LAYOUT.padTop + 0.5, 0);
  run(sim, 1);
  steerUntil(sim, claw, claw.x, 2, 6);
  const b = sim.spawnInClaw(1, 'sp-balloon', 0);
  steerUntil(sim, claw, 0, lenFor(sim, base.top + 1.3), 14);
  claw.toggleGrab();
  run(sim, 2);
  ok(!!b.tie && b.tie.piece === base, 'the balloon ties onto the stone block');
  ok(b.body.getPosition().y > base.body.getPosition().y + 0.6, 'and floats above it');
  ok(Math.abs(base.body.getPosition().y - (LAYOUT.padTop + 0.5)) < 0.05, 'without carrying the block away');
  const loose = sim.createPiece('sp-balloon', 1, 10, 8, 0);
  sim.onReleased(loose);
  run(sim, 6);
  ok(loose.dead, 'a balloon tied to nothing floats away and pops');
}

console.log('Balloons stay up (in a co-op game, until time runs out)');
{
  const sim = new Sim({ finishHeight: 8 });
  sim.addPlayer(0);
  run(sim, 0.5);
  const base = sim.createPiece('stone-cube', 0, 0, LAYOUT.padTop + 0.5, 0);
  run(sim, 1);
  const b = sim.createPiece('sp-balloon', 0, 0, base.top + 1.2, 0);
  sim.onReleased(b);
  run(sim, 60);
  ok(!b.dead && b.tie?.piece === base, 'a balloon tied on is still there a minute later (it doesn\'t pop by itself)');
  sim.removeAids();
  ok(b.dead, 'when time runs out it goes: the tower has to stand on its own');
}

console.log('A cannonball pops a balloon');
{
  const sim = new Sim({ finishHeight: 8 });
  sim.addPlayer(0);
  run(sim, 0.5);
  const base = sim.createPiece('stone-cube', 0, 0, LAYOUT.padTop + 0.5, 0);
  run(sim, 1);
  const b = sim.createPiece('sp-balloon', 0, 0, base.top + 1.2, 0);
  sim.onReleased(b);
  run(sim, 2);
  sim.drainEvents();
  const q = b.body.getPosition();
  const ball = sim.createPiece('cannonball', 0, q.x - 1, q.y, 0);
  sim.blast(ball);
  const ev = sim.drainEvents();
  ok(b.dead && ev.some((e) => e.type === 'remove' && e.reason === 'pop' && e.piece === b.id), 'a blast next to it pops it');
  ok(ev.some((e) => e.type === 'blast' && e.popped === 1), '  (and the blast says so)');
  ok(!base.dead, '  the block it held stays');
}

console.log('A rope ties two blocks together');
{
  const sim = new Sim({ finishHeight: 8 });
  const claw = sim.addPlayer(0);
  run(sim, 0.5);
  const top = LAYOUT.padTop;
  const a = sim.createPiece('stone-cube', 0, -1.5, top + 0.5, 0), b = sim.createPiece('stone-cube', 0, 1.5, top + 0.5, 0);
  run(sim, 1);
  const r = sim.spawnInClaw(0, 'sp-rope', 0);
  ok(!!r && r.special === 'rope', 'the rope comes as a coil, in the claw');
  placeHeld(sim, claw, -1.5);
  ok(r.end?.piece === a && !r.dead && !sim.ropes.length, 'let go on a block: its first end ties on there');
  // pick the coil up again (DROP lowers the claw onto it and grabs it)
  steerUntil(sim, claw, r.body.getPosition().x, 2.5, 8);
  claw.drop();
  run(sim, 9, () => (claw.hold?.piece === r && !claw.auto ? false : undefined));
  ok(claw.hold?.piece === r, 'the claw picks the coil up again');
  run(sim, 1);
  ok(r.end?.piece === a, '  still tied to the first block by its rope');
  const a0 = a.body.getPosition().clone();
  steerUntil(sim, claw, claw.x, 2, 6);
  steerUntil(sim, claw, 1.5, 2, 14);
  ok(Math.hypot(a.body.getPosition().x - a0.x, a.body.getPosition().y - a0.y) < 0.05, '  carried high and far, it pays out rope: the first block stays where it is');
  placeHeld(sim, claw, 1.5);
  ok(sim.ropes.length === 1 && r.dead, 'let go on another block: the rope ties the two together (the coil is used up)');
  const t = sim.ropes[0];
  ok(t && ((t.a === a && t.b === b) || (t.a === b && t.b === a)) && a.ropes.length === 1 && b.ropes.length === 1, '  the first block and the second');
  const gap = () => { const [p, q] = sim.ropeEnds(t); return Math.hypot(p.x - q.x, p.y - q.y); };
  ok(Math.abs(gap() - t.len) < 0.1, `  just about taut (${gap().toFixed(2)} m between its ends, ${t.len.toFixed(2)} m of rope)`);
  // pull the second block away: the rope drags the first one along
  const ax = a.body.getPosition().x;
  run(sim, 1.5, () => { b.body.applyForceToCenter({ x: 60, y: 0 }, true); });
  ok(gap() < t.len + 0.2 && a.body.getPosition().x > ax + 0.5, `pulled away, the other block comes too (it moved ${(a.body.getPosition().x - ax).toFixed(1)} m)`);
  // a cannonball right by the rope snaps it
  run(sim, 2);
  const [p, q] = sim.ropeEnds(t);
  sim.drainEvents();
  sim.blast(sim.createPiece('cannonball', 0, (p.x + q.x) / 2, (p.y + q.y) / 2 + 0.3, 0));
  ok(!sim.ropes.length && !a.ropes.length && !b.ropes.length && sim.drainEvents().some((e) => e.type === 'blast' && e.cut === 1), 'a cannonball right next to it snaps the rope');
}

console.log('What a rope ties onto');
{
  const sim = new Sim({ finishHeight: 8 });
  sim.addPlayer(0);
  run(sim, 0.5);
  const top = LAYOUT.padTop;
  const goo = sim.createPiece('sp-goo', 0, -2, top + 0.5, 0);
  const block = sim.createPiece('wood-cube', 0, 2, top + 0.5, 0);
  run(sim, 1);
  const r = sim.createPiece('sp-rope', 0, -2, top + 1.6, 0);
  sim.onReleased(r);
  run(sim, 1);
  ok(!r.end, 'not onto a power-up');
  r.body.setTransform({ x: 2, y: top + 1.5 }, 0);
  r.body.setLinearVelocity({ x: 0, y: 0 });
  run(sim, 1);
  ok(r.end?.piece === block, 'but onto a block it falls on (once let go)');
  // its first block taken away: it comes loose
  sim.removePiece(block, 'test');
  ok(!r.end && !r.dead, 'if that block goes, the rope comes loose');
  // two blocks tied, then one goes: the rope goes too
  const c = sim.createPiece('wood-cube', 0, 0, top + 0.5, 0), d = sim.createPiece('wood-cube', 0, 0, top + 1.5, 0);
  run(sim, 1);
  r.body.setTransform({ x: 0, y: top + 2.45 }, 0); r.body.setLinearVelocity({ x: 0, y: 0 });
  sim.onReleased(r); run(sim, 0.5);
  r.body.setTransform({ x: 0.9, y: top + 0.5 }, 0); r.body.setLinearVelocity({ x: 0, y: 0 });
  sim.onReleased(r); run(sim, 0.5);
  ok(sim.ropes.length === 1, 'a rope from one block to the one under it');
  sim.measureTower();
  ok(sim.tower.set.has(c) && sim.tower.set.has(d) && !sim.tower.set.has(r), '  (both in the tower)');
  sim.removePiece(d, 'test');
  ok(!sim.ropes.length && !c.ropes.length, 'one of them gone: so is the rope');
  // a rope still waiting for its second end goes when time runs out; finished ones stay
  const e = sim.createPiece('wood-cube', 0, 2, top + 0.5, 0);
  run(sim, 1);
  const r2 = sim.createPiece('sp-rope', 0, 2, top + 1.6, 0);
  sim.onReleased(r2); run(sim, 1);
  ok(!!r2.end, 'a second rope, tied on by one end');
  sim.removeAids();
  ok(r2.dead && !e.dead, 'is gone when time runs out');
}

console.log('Magnet pulls and holds');
{
  const sim = new Sim({ finishHeight: 8 });
  sim.addPlayer(0);
  run(sim, 0.5);
  const m = sim.createPiece('sp-magnet', 0, 0, LAYOUT.padTop + 0.35, 0);
  const c = sim.createPiece('metal-beam', 0, 1.9, LAYOUT.padTop + 0.25, 0);
  run(sim, 0.5);
  sim.onReleased(m);
  run(sim, 4);
  ok(c.welds.some((w) => w.other === m), 'a nearby bar gets pulled in and stuck to the magnet');
}

console.log('Collapse and lost pieces');
{
  const sim = new Sim({ finishHeight: 8 });
  sim.addPlayer(0);
  run(sim, 0.5);
  const tall = [];
  for (let i = 0; i < 8; i++) tall.push(sim.createPiece('wood-cube', 0, 0.04 * i, LAYOUT.padTop + 0.5 + i * 1.0, 0));
  run(sim, 2);
  console.log(`   leaning stack before the shove: ${sim.tower.height.toFixed(2)} m`);
  sim.drainEvents();
  tall[1].body.applyLinearImpulse({ x: 14, y: 0 }, tall[1].body.getWorldCenter(), true);
  run(sim, 4);
  const ev = sim.drainEvents();
  ok(ev.some((e) => e.type === 'collapse'), 'knocking the stack over is spotted as a collapse');
  ok(ev.some((e) => e.type === 'impact'), 'and makes impact events');
  const p = sim.createPiece('rubber-ball', 0, sim.layout.groundHalf + 1, 3, 0);
  run(sim, 3);
  ok(p.dead && sim.drainEvents().some((e) => e.type === 'remove' && e.reason === 'lost'), 'a piece off the edge is removed as lost');
}

console.log('Two claws share a heavy load');
{
  const sim = new Sim({ finishHeight: 8, players: 4 });
  const a = sim.addPlayer(0), b = sim.addPlayer(2);
  run(sim, 0.5);
  const slab = sim.createPiece('stone-slab', 0, -3, LAYOUT.padTop + 0.4, 0);
  run(sim, 1);
  const L = lenFor(sim, slab.top + 0.02);
  steerUntil(sim, a, -1.9, 3, 14); steerUntil(sim, b, -4.1, 3, 14);
  a.drop(); b.drop();
  run(sim, 8, () => (a.state === 'holding' && b.state === 'holding' && !a.auto && !b.auto ? false : undefined));
  ok(a.hold?.piece === slab && b.hold?.piece === slab, 'both claws hold the heavy base');
  ok(a.loadMass() < slab.mass * 0.6, 'each carries half of it');
  void L;
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall physics checks passed');
process.exit(failures ? 1 : 0);
