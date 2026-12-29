// Levels mode: every mechanic does what it should, and progress through the levels works. `npm test`
import { Sim, STEP, LAYOUT } from '../src/sim/sim.js';
import { Game } from '../src/sim/game.js';
import { LEVELS, levelHeight, remixLevel } from '../src/shared/levels.js';
import { cleanRecords, keepBuild } from '../src/host/records.js';
import { solidTower } from './builder.mjs';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (s, seconds, each) => { for (let i = 0; i < Math.round(seconds / STEP); i++) { if (each && each() === false) return; s.step(STEP); } };
const piece = (sim, type, x, yAbovePad, a = 0) => sim.createPiece(type, 0, x, sim.padTop + yAbovePad, a);

console.log('Wind');
{
  const sim = new Sim({ finishHeight: 5, mods: { wind: { max: 2 } } });
  const ball = piece(sim, 'rubber-ball', 0, 0.4);
  let push = 0, peak = 0;
  const x0 = ball.body.getPosition().x;
  run(sim, 6, () => { push += sim.wind; peak = Math.max(peak, Math.abs(sim.wind)); });
  const moved = ball.body.getPosition().x - x0;
  console.log(`   strongest gust ${peak.toFixed(2)} m/s², the ball rolled ${moved.toFixed(2)} m`);
  ok(peak > 0.5 && Math.sign(moved) === Math.sign(push) && Math.abs(moved) > 0.3, 'gusts blow a ball along the pad the way the wind blows');
}

console.log('Soft ground');
{
  const sim = new Sim({ finishHeight: 5, mods: { soft: true } });
  const slab = piece(sim, 'stone-slab', -4, 0.45), foam = piece(sim, 'foam-cube', 4, 0.55);
  run(sim, 3);
  const sinkSlab = sim.padTop + 0.4 - slab.body.getPosition().y, sinkFoam = sim.padTop + 0.5 - foam.body.getPosition().y;
  console.log(`   a heavy base sinks ${sinkSlab.toFixed(2)} m, a foam block ${sinkFoam.toFixed(2)} m`);
  ok(sinkSlab > 0.12 && sinkFoam < sinkSlab / 3, 'heavy pieces sink into the jelly, light ones hardly');
  ok(sim.tower.set.has(slab) && sim.tower.set.has(foam), 'and still count as standing on the pad');
}

console.log('Rocking base');
{
  const sim = new Sim({ finishHeight: 5, mods: { tilt: { amp: 6, period: 18 } } });
  const cube = piece(sim, 'wood-cube', 3, 0.5);
  let maxTilt = 0;
  run(sim, 6, () => { maxTilt = Math.max(maxTilt, Math.abs(sim.tilt)); });
  console.log(`   tilted up to ${(maxTilt * 180 / Math.PI).toFixed(1)}°, the cube is at ${(cube.body.getAngle() * 180 / Math.PI).toFixed(1)}°`);
  ok(maxTilt > 0.08, 'the base rocks');
  ok(Math.abs(cube.body.getAngle() - sim.tilt) < 0.03 && sim.tower.set.has(cube), 'and a cube rides on it');
}

console.log('Rocking base: nothing caught under it gets launched');
{
  const sim = new Sim({ finishHeight: 9, players: 2, mods: { tilt: { amp: 6, period: 8 } } });
  const claw = sim.addPlayer(0);
  run(sim, 0.5);
  // steer the claw under the slab's left end, all the way down, and leave it there while it rocks
  claw.input.mx = 1;
  run(sim, 6, () => { if (claw.x > -sim.layout.padHalf + 1.5) claw.input.mx = 0; });
  claw.input.ry = -1;
  let top = -99, fast = 0;
  const cube = sim.createPiece('wood-cube', 0, sim.layout.padHalf - 1.5, 0.6, 0); // and a cube under the other end
  run(sim, 40, () => { const p = claw.body.getPosition(); top = Math.max(top, p.y, cube.body.getPosition().y); fast = Math.max(fast, claw.body.getLinearVelocity().length(), cube.body.getLinearVelocity().length()); });
  console.log(`   highest point ${top.toFixed(1)} m (bar at ${sim.topY.toFixed(1)}), fastest ${fast.toFixed(1)} m/s`);
  ok(top < sim.topY && fast < 15, 'a claw and a cube under the slab are pushed aside, not shot out');
}

console.log('Magnetic blocks');
{
  const sim = new Sim({ finishHeight: 5, mods: { magnets: true } });
  const n1 = piece(sim, 'magn-cube', -6, 0.5), s1 = piece(sim, 'mags-cube', -4.85, 0.5);
  const n2 = piece(sim, 'magn-cube', 4, 0.5), n3 = piece(sim, 'magn-cube', 5.05, 0.5);
  run(sim, 2);
  const dAttract = s1.body.getPosition().x - n1.body.getPosition().x, dRepel = n3.body.getPosition().x - n2.body.getPosition().x;
  console.log(`   N–S now ${dAttract.toFixed(2)} m apart (from 1.15), N–N ${dRepel.toFixed(2)} m (from 1.05)`);
  ok(dAttract < 1.03, 'opposite poles pull together');
  ok(dRepel > 1.15, 'the same poles push apart');
}

console.log('Low gravity on the right');
{
  const sim = new Sim({ finishHeight: 5, mods: { gravity: { right: 0.35 } } });
  const left = piece(sim, 'wood-cube', -5, 5), right = piece(sim, 'wood-cube', 5, 5);
  run(sim, 0.7);
  const fallL = sim.padTop + 5 - left.body.getPosition().y, fallR = sim.padTop + 5 - right.body.getPosition().y;
  console.log(`   in 0.7 s the left cube fell ${fallL.toFixed(2)} m, the right one ${fallR.toFixed(2)} m`);
  ok(Math.abs(fallR / fallL - 0.35) < 0.05, 'the right side falls at about a third of the speed');
}

console.log('Fragile glass');
{
  const sim = new Sim({ finishHeight: 5, mods: { fragile: true } });
  const high = piece(sim, 'glass-cube', -3, 4.5), low = piece(sim, 'glass-cube', 3, 0.6);
  run(sim, 2);
  ok(high.dead && sim.drainEvents().some((e) => e.type === 'shatter'), 'glass dropped from high up shatters');
  ok(!low.dead, 'set down gently it survives');
}

console.log('Moving finish line');
{
  const sim = new Sim({ finishHeight: 6, mods: { moveLine: { amp: 1.2, period: 22 } } });
  let lo = 99, hi = -99;
  run(sim, 22, () => { lo = Math.min(lo, sim.finishHeight); hi = Math.max(hi, sim.finishHeight); });
  console.log(`   the line ranged ${lo.toFixed(2)}–${hi.toFixed(2)} m`);
  ok(hi - lo > 2.2 && sim.topY >= sim.padTop + hi + 6, 'it drifts about ±1.2 m and the top bar stays clear of it');
  sim.lineFrozen = true;
  const h = sim.finishHeight;
  run(sim, 2);
  ok(sim.finishHeight === h, 'and stands still while frozen (for judging)');
}

console.log('Unstable claws');
{
  const sim = new Sim({ finishHeight: 6, mods: { unstable: { min: 2, max: 3, drop: 0.15 } } });
  sim.addPlayer(0); sim.addPlayer(1);
  sim.createPiece('wood-cube', 1, 0, 9, 0); // (something to hold isn't needed for rope stretches)
  const kinds = new Set();
  run(sim, 12, () => { for (const e of sim.drainEvents()) if (e.type === 'glitch') kinds.add(e.kind); });
  ok(kinds.has('stretch'), `ropes stretch now and then (${[...kinds].join(', ')})`);
}

console.log('Super Claw');
{
  const sim = new Sim({ finishHeight: 6 });
  const a = sim.addPlayer(0), b = sim.addPlayer(1);
  b.boostUntil = 99;
  a.input.mx = 1; b.input.mx = -1;
  const xa = a.x, xb = b.x;
  run(sim, 1.5);
  const da = a.x - xa, db = xb - b.x;
  console.log(`   in 1.5 s: normal claw ${da.toFixed(2)} m, Super Claw ${db.toFixed(2)} m`);
  ok(db > da * 1.3, 'a boosted claw is faster');
}

console.log('Raised pad above the lava');
{
  const sim = new Sim({ finishHeight: 6, mods: { lava: { rise: 0.8 } } });
  sim.addPlayer(0);
  ok(sim.padTop > 1.5 && sim.lavaTop < sim.padTop - 0.2, 'the pad sits above the highest the lava gets');
  const dropped = sim.createPiece('wood-cube', 0, 10, 0.5, 0), onPad = piece(sim, 'wood-cube', 0, 0.5);
  sim.lavaY = sim.lavaTop;
  run(sim, 1);
  ok(dropped.dead && !onPad.dead, 'the lava burns a piece on the ground, not one on the pad');
}

console.log('Level 6: lava halfway up, hover boats, wood burns');
{
  const sim = new Sim({ finishHeight: 10, players: 2, mods: { lava: { rise: 0.85, upTo: 0.5 } } });
  const claw = sim.addPlayer(0); sim.addPlayer(1);
  ok(sim.padTop < 0.5 && Math.abs(sim.lavaTop - (sim.padTop + 5)) < 0.01, `the pad is on the ground and the lava can reach halfway (${sim.lavaTop.toFixed(1)} m)`);
  run(sim, 0.5);
  const waiting = sim.spawnOnPlatform(0, 'wood-cube', 0);
  const wood = piece(sim, 'wood-cube', -2, 0.5), stone = piece(sim, 'stone-cube', 2, 0.5);
  run(sim, 1);
  sim.lavaY = 3;
  run(sim, 3);
  const raft = sim.platforms.get(0), raftTop = raft.getPosition().y + 0.25;
  ok(Math.abs(raftTop - sim.lavaY - 0.9) < 0.05, `the hover boats stay on the lava's surface (deck at ${raftTop.toFixed(2)} m)`);
  ok(!waiting.dead && waiting.parked && Math.abs(waiting.body.getPosition().y - (raftTop + 0.525)) < 0.06, 'and carry the waiting piece up with them');
  ok(wood.dead && !stone.dead, 'the lava burns the wooden cube, not the stone one');
  // over open lava (the pad is under it), all the way down
  const home = claw.x;
  claw.input.mx = 1;
  run(sim, 6, () => { if (claw.x > -3) claw.input.mx = 0; });
  claw.input.ry = -1;
  let lowest = 99;
  run(sim, 6, () => { lowest = Math.min(lowest, claw.body.getWorldPoint({ x: 0, y: -0.14 }).y); });
  ok(lowest >= sim.lavaY - 0.03 && claw.body.getPosition().y < sim.lavaY + 1, `a claw lowered onto open lava sits on its surface (lowest ${lowest.toFixed(2)} m, lava ${sim.lavaY} m)`);
  claw.input.ry = 1;
  run(sim, 2);
  claw.input.ry = 0;
  run(sim, 10, () => { // back over the raft, gently
    claw.input.mx = Math.max(-1, Math.min(1, (home - claw.x) * 0.9 - claw.vx * 0.25));
    const v = claw.body.getLinearVelocity();
    if (Math.abs(home - claw.x) < 0.05 && Math.abs(claw.body.getPosition().x - home) < 0.1 && Math.hypot(v.x, v.y) < 0.3) return false;
  });
  claw.input.mx = 0;
  claw.drop();
  run(sim, 6, () => (claw.state === 'holding' && !claw.auto ? false : undefined));
  ok(claw.hold?.piece === waiting, 'DROP still grabs the piece off the hover boat');
}

console.log('Hover boats: on the lava\'s surface in every level that has lava');
for (const l of LEVELS.filter((q) => q.mods.lava)) {
  const g = new Game();
  g.addPlayer('a', 'A'); g.addPlayer('b', 'B');
  g.levelAvailable = () => true;
  g.setMode('levels'); g.setLevel(l.id); g.startRound();
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  let off = 0, lo = 99, hi = -99, over = -99;
  for (let i = 0; i < 60 * 200 && g.phase === 'play'; i++) {
    g.step(1 / 60);
    const y = g.sim.lavaY, want = Math.max(1, y + 0.9);
    lo = Math.min(lo, y); hi = Math.max(hi, y);
    for (const b of g.sim.platforms.values()) { off = Math.max(off, Math.abs(b.getPosition().y + 0.25 - want)); over = Math.max(over, y - (b.getPosition().y - 0.55)); }
  }
  ok(g.sim.rafts && off < 0.08 && over < 0, `level ${l.id}: never more than ${off.toFixed(3)} m off, never under (lava from ${lo.toFixed(1)} to ${hi.toFixed(1)} m)`);
}

console.log('Levels: progress');
{
  const g = new Game();
  g.addPlayer('a', 'A'); g.addPlayer('b', 'B');
  ok(g.setMode('levels') && g.levelId === 1 && g.sim.finishHeight === levelHeight(LEVELS[0], 2), 'Levels mode starts at Level 1, with its own finish line');
  ok(!g.setLevel(2), 'Level 2 is locked at first');
  g.startRound();
  run(g, 3.1);
  ok(g.roundTime() === LEVELS[0].time && g.timeLeft > LEVELS[0].time - 1 && g.players.get('a').inv[0].id === LEVELS[0].pool[0][0], "the level's time limit and pieces");
  solidTower(g.sim, 0, 7.3);
  run(g, 10);
  const r = g.result;
  ok(g.phase === 'result' && r.success && r.level.id === 1 && r.unlocked === 2 && r.next === 2, `won: Level 2 unlocked (in ${r?.level?.time} s)`);
  ok(g.progress.levels[1].done && g.progress.levels[1].best === r.level.time, 'the best team time is kept');
  ok(r.stars === 3, `won in ${r.level.time} s of ${r.roundTime} s: 3 stars for speed`);
  ok(g.drainEvents().some((e) => e.type === 'progress'), 'and announced so the TV saves it');
  const back = new Game({ progress: g.progress });
  back.addPlayer('a', 'A'); back.setMode('levels'); back.startRound(); run(back, 3.1);
  back.finishRound(false); back.toLobby();
  ok(back.levelId === 1, 'back to the level select after a lost level: still that level');
  back.startRound(); run(back, 3.1); back.sim.tower.height = back.sim.finishHeight + 0.1; back.finishRound(true); back.toLobby();
  ok(back.phase === 'lobby' && back.levelId === 2 && back.sim.mods.wind, 'and after a won one: the next level is picked');
  ok(g.nextLevel() && g.levelId === 2 && g.sim.mods.wind, 'Next level: Level 2, with wind');
  const g2 = new Game({ progress: { unlocked: 10, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: l.id < 10, best: 60 }])) } });
  g2.addPlayer('a', 'A');
  ok(!g2.setLevel('remix'), 'the Remix stays locked until Level 10 is beaten');
  ok(g2.setLevel(10), 'Level 10 can be picked');
  g2.startRound(); run(g2, 3.1);
  ok(g2.sim.mods.wind && g2.sim.mods.tilt && g2.sim.mods.magnets && g2.sim.mods.lava, 'the final level combines wind, the rocking base, magnets and lava');
  ok(g2.sim.rafts && Math.abs(g2.sim.lavaTop - (g2.sim.padTop + g2.sim.finishHeight / 2)) < 0.01, `  its lava rises halfway up the tower (to ${(g2.sim.lavaTop - g2.sim.padTop).toFixed(1)} m of ${g2.sim.finishHeight.toFixed(1)} m), with the shelves on rafts`);
  solidTower(g2.sim, 0, g2.sim.finishHeight + 0.3);
  g2.timeLeft = 0.5;
  run(g2, 6);
  const g3 = new Game({ progress: { unlocked: 10, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: true, best: 60 }])) } });
  g3.addPlayer('a', 'A');
  ok(g3.setLevel('remix') && g3.level.name === 'Endless Remix' && Object.keys(g3.level.mods).length >= 2, 'with Level 10 beaten the Remix opens');
  g3.startRound(); run(g3, 3.1);
  solidTower(g3.sim, 0, g3.sim.finishHeight + 0.3);
  g3.timeLeft = 0.5; run(g3, 6);
  if (g3.result?.success) ok(g3.progress.remix.wins === 1 && g3.result.next === 'remix', 'a won remix counts, and the next one is ready');
  const mix = remixLevel(3, Math.random);
  ok(Object.keys(mix.mods).length >= 2 && mix.height > 10, `a remix mixes mechanics (${Object.keys(mix.mods).join(', ')}) and gets harder`);
}

console.log('Levels: record builds');
{
  const g = new Game();
  g.addPlayer('a', 'Ana'); g.addPlayer('b', 'Bo');
  g.setMode('levels');
  g.startRound();
  run(g, 3.1);
  g.drainEvents();
  solidTower(g.sim, 0, 7.3);
  run(g, 10);
  const ev = g.drainEvents().find((e) => e.type === 'build');
  const b = ev?.build;
  ok(g.result?.success && ev && ev.id === 1 && ev.newBest, 'a won level sends its tower to the TV');
  ok(b && b.pieces.length === 15 && b.pieces.every(([t, x, y, a]) => /^stone-/.test(t) && Math.abs(x) < 1.2 && y > g.sim.padTop && Number.isFinite(a)), `with every piece of the tower and where it stood (${b?.pieces.length})`);
  ok(b && b.time === g.result.level.time && b.name === LEVELS[0].name && Math.abs(b.height - g.result.height) < 0.01 && b.finish > b.padTop, 'its time, height and finish line');
  ok(b && b.pads.length >= 1 && b.pads.every((p) => p.pts.length >= 3), 'and the outline of what it stood on');
  ok(b && b.players.length === 2 && b.players[0].name === 'Ana' && /^#/.test(b.players[0].color), 'and who was playing');
  ok(JSON.stringify(b).length < 4000, `small enough to keep (${JSON.stringify(b).length} bytes)`);
  // the TV keeps the first one, then only faster ones
  const recs = {};
  ok(keepBuild(recs, ev) && recs['1'].pieces.length === 15, 'the first win of a level is kept');
  ok(!keepBuild(recs, { ...ev, newBest: false, build: { ...b, time: b.time + 5 } }) && recs['1'].time === b.time, 'a slower one is not');
  ok(keepBuild(recs, { ...ev, newBest: false, build: { ...b, time: b.time - 5 } }) && recs['1'].time === b.time - 5, 'a faster one replaces it');
  const back = cleanRecords(JSON.parse(JSON.stringify({ ...recs, 2: { pieces: [['nope', 0, 0, 0]], time: 3 }, 99: recs['1'], remix: 'x' })));
  ok(Object.keys(back).join() === '1' && back['1'].pieces.length === 15, 'what comes back from storage is checked');
  ok(Object.keys(cleanRecords('junk')).length === 0 && Object.keys(cleanRecords(null)).length === 0, 'and junk is ignored');
  // every level's ground can be pictured (pads in place, a base under a rocking or soft one)
  const shapes = [];
  for (const l of LEVELS) {
    const h = new Game({ progress: { unlocked: 20 } });
    h.addPlayer('a', 'A');
    h.setMode('levels'); h.setLevel(l.id); h.startRound(); run(h, 3.1);
    const x = h.sim.split ? -(h.sim.split / 2 + h.sim.layout.padHalf) / 2 : 0; // (on a rooftop or a cliff)
    for (let i = 0; i < 3; i++) h.sim.createPiece('stone-cube', 0, x, h.sim.padTop + 0.6 + i * 1.05, 0);
    run(h, 2);
    const s = h.sim.snapshot();
    const good = s.pads.length > 0 && s.pads.every((p) => p.pts.every(([px, py]) => Number.isFinite(px) && Number.isFinite(py))) && s.pieces.length >= 1;
    if (!good) shapes.push(l.id);
    if (l.mods.tilt || (l.mods.soft && h.sim.tub)) ok(s.pads.some((p) => p.k === 'base'), `Level ${l.id}: the base under its ${l.mods.tilt ? 'rocking' : 'soft'} pad is pictured too`);
    if (l.mods.bridge) ok(s.gap > 0 && s.pads.filter((p) => p.k === 'cliff').length === 2, 'Bridge the Gap: both cliffs and the gap');
  }
  ok(shapes.length === 0, `every level's tower and ground can be pictured${shapes.length ? ` (not: ${shapes})` : ''}`);
}

console.log('Soft and rocking bases: no false collapses');
for (const id of [3]) {
  const g = new Game({ progress: { unlocked: 4 } });
  g.addPlayer('a', 'A'); g.addPlayer('b', 'B');
  g.setLevel(id); g.startRound(); run(g, 3.1);
  const s = g.sim;
  s.createPiece('wood-raft', 0, 0, s.padTop + 0.2, 0);
  for (let y = 0.4; y < 9; y += 2.5) for (const [t, x, dy] of [['wood-cube', -0.7, 0.5], ['wood-cube', 0.7, 0.5], ['wood-cube', -0.7, 1.5], ['wood-cube', 0.7, 1.5], ['wood-short', 0, 2.25]]) s.createPiece(t, 0, x, s.padTop + y + dy, 0);
  let false0 = 0, collapses = 0, fails = 0, k = 0;
  run(g, 16, () => {
    // jolt the jelly: pieces dropped on it now and then, away from the tower
    if (++k % 90 === 0 && s.pieces.size < 30) s.createPiece('stone-cube', 0, (k % 180 ? -5 : 5), s.padTop + 2.5, 0);
    for (const e of g.drainEvents()) { if (e.type === 'collapse') collapses++; if (e.type === 'holdfail') fails++; if (e.type === 'uncrossed') false0++; }
    if (g.phase === 'result') return false;
  });
  ok(collapses === 0 && false0 === 0 && fails === 0, `Level ${id}: a standing tower never "collapses" or drops below the line (collapse ${collapses}, below ${false0}, hold fails ${fails})`);
  ok(g.phase === 'result' && g.result.success, `Level ${id}: the hold check passes and the level is won`);
}
{
  // the rocking base: a squat tower that really does stay up is never reported as fallen
  const g = new Game({ progress: { unlocked: 4 } });
  g.addPlayer('a', 'A');
  g.setLevel(4); g.startRound(); run(g, 3.1);
  const s = g.sim;
  s.createPiece('stone-slab', 0, 0, s.padTop + 0.4, 0);
  s.createPiece('stone-slab', 0, 0, s.padTop + 1.2, 0);
  s.createPiece('stone-cube', 0, 0, s.padTop + 2.1, 0);
  run(g, 2);
  const h0 = s.tower.height;
  let low = h0, collapses = 0;
  run(g, 25, () => { low = Math.min(low, s.tower.height); for (const e of g.drainEvents()) if (e.type === 'collapse') collapses++; });
  ok(collapses === 0 && low > h0 - 0.3, `Level 4: a squat tower on the rocking base is measured steadily (${h0.toFixed(2)} m, never below ${low.toFixed(2)} m)`);
}

console.log('Level 8: win early above the top of the swing, or at the end');
{
  const mk = () => { const g = new Game({ progress: { unlocked: 8 } }); g.addPlayer('a', 'A'); g.setLevel(8); g.startRound(); run(g, 3.1); return g; };
  const g = mk(), s = g.sim;
  solidTower(s, 0, s.finishBase - 1);
  run(g, 8);
  ok(g.phase === 'play', `a tower inside the swing (${s.tower.height.toFixed(1)} m) gets no early win`);
  const g2 = mk(), s2 = g2.sim;
  solidTower(s2, 0, s2.finishBase + s2.lineAmp + 0.3);
  run(g2, 10);
  ok(g2.phase === 'result' && g2.result.success && g2.result.early, `above the top of the swing (${s2.tower.height.toFixed(1)} m): the hold check runs and the level is won early`);
}

console.log('Smash the tower after a round');
{
  const g = new Game(); g.addPlayer('a', 'A'); g.settings.roundTime = 120; g.startRound(); run(g, 3.1);
  g.timeLeft = 0.5; run(g, 5.5);
  ok(g.phase === 'result' && g.smash() && g.smashing && g.statusFor('a').sm, 'the results can be put away to smash the tower (the phones know)');
  ok(g.sim.claws.get(0).enabled, 'and the claws work again');
  g.startRound();
  ok(!g.smashing, 'a new round brings everything back');
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall level checks passed');
process.exit(failures ? 1 : 0);
