// Round and player rules, run in Node: `npm test`.
import { Game, finishHeightFor, kitShare } from '../src/sim/game.js';
import { STEP, LAYOUT } from '../src/sim/sim.js';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (g, s, each) => { for (let i = 0; i < Math.round(s / STEP); i++) { if (each) each(); g.step(); } };

console.log('Joining');
const g = new Game();
const a = g.addPlayer('aa', 'Ana'), b = g.addPlayer('bb', '  Bo<b>  ');
ok(a.slot === 0 && b.slot === 1, 'players get slots 0 and 1');
ok(b.name === 'Bob', `names are cleaned ("${b.name}")`);
ok(g.isLeader('aa') && !g.isLeader('bb'), 'the first player leads');
ok(g.sim.claws.size === 2 && g.sim.platforms.size === 2, 'each gets a claw and a platform');
ok(g.sim.finishHeight === finishHeightFor(2, 'normal'), `finish line at ${g.sim.finishHeight} m for two players`);
for (let i = 0; i < 6; i++) g.addPlayer('p' + i, 'P' + i);
ok(g.players.size === 8 && g.addPlayer('ninth', 'Nine') === null, 'eight players fit, a ninth is turned away');
for (let i = 0; i < 6; i++) g.removePlayer('p' + i);
ok(g.players.size === 2 && g.sim.claws.size === 2, 'players can leave');

console.log('Lobby free play');
run(g, 0.5);
const before = a.inv[0].n;
ok(g.spawn('aa', 0, 0), 'spawning works in the lobby');
ok(a.inv[0].n === before, 'and costs nothing');
ok(g.setSetting('roundTime', 180) && g.timeLeft === 180, 'the round time can be changed');
ok(!g.setSetting('roundTime', 7), 'but only to an offered value');

console.log('A round');
g.settings.roundTime = 20;
ok(g.startRound(), 'the round starts');
ok(g.phase === 'countdown' && g.sim.pieces.size === 0, 'with a countdown and an empty world');
ok(!g.spawn('aa', 0, 0), 'no spawning during the countdown');
run(g, 3.1);
const ev = g.drainEvents();
ok(ev.filter((e) => e.type === 'count').map((e) => e.n).join() === '2,1', 'counts down');
ok(ev.some((e) => e.type === 'go') && g.phase === 'play', 'GO!');
ok(g.spawn('aa', 0, 0) && a.inv[0].n === before - 1, 'spawning during the round uses up a piece');
const st = g.statusFor('aa');
ok(st.ph === 'play' && st.sb === true && st.ld === true, 'the cube waits on the shelf, and the phone knows');
ok(!g.spawn('aa', 0, 0) && a.inv[0].n === before - 1, 'no second piece while the first is still on the shelf');
run(g, 0.5);
// pick the cube up (as if the claw had come down for it)
const cube = [...g.sim.pieces].find((x) => x.owner === 0);
g.sim.claws.get(0).attach(cube, false);
ok(g.statusFor('aa').sb === false && g.statusFor('aa').g === 2, 'once it is picked up the shelf is free');
g.input('aa', 0, 1);
run(g, 1.5);
g.input('aa', 0, 0);
ok(g.spawn('aa', 0, 0) && a.inv[0].n === before - 2, 'and the next piece can come');
// build a tower over the line, straight onto the pad
const finish = g.sim.finishHeight;
const n = Math.ceil(finish + 1);
const tower = [];
for (let i = 0; i < n; i++) tower.push(g.sim.createPiece('stone-cube', 0, 0, LAYOUT.padTop + 0.5 + i, 0));
run(g, 2);
ok(g.drainEvents().some((e) => e.type === 'crossed'), 'crossing the line is announced');
run(g, 1.5);
ok(g.phase === 'hold', 'over the line for 3 s: the hold check starts');
ok([...g.sim.claws.values()].every((c) => !c.enabled && c.state === 'open'), 'the claws let go and stop');
// knock it down during the hold: back to building
tower[1].body.applyLinearImpulse({ x: 40, y: 0 }, tower[1].body.getWorldCenter(), true);
run(g, 3);
ok(g.drainEvents().some((e) => e.type === 'holdfail') && g.phase === 'play', 'it falls: everyone keeps building');
ok([...g.sim.claws.values()].every((c) => c.enabled), 'with their claws back');
for (const p of [...g.sim.pieces]) g.sim.removePiece(p, 'test');
for (let i = 0; i < n; i++) g.sim.createPiece('stone-cube', 0, 0, LAYOUT.padTop + 0.5 + i, 0);
run(g, 4);
ok(g.phase === 'hold', 'over the line again: another hold');
run(g, 5.2);
ok(g.phase === 'result' && g.result.success && g.result.early, `it stands for 5 s: an early win with ${Math.ceil(g.result.timeLeft)} s to spare, ${g.result.stars} star(s)`);

{
  const used = g.result.used / g.result.roundTime;
  ok(g.result.stars === (used <= 0.5 ? 3 : used <= 0.75 ? 2 : 1), `stars go by time: ${Math.round(used * 100)}% of the clock used, ${g.result.stars} star(s)`);
}

console.log('Time up');
g.startRound();
run(g, 3.1);
for (let i = 0; i < 3; i++) g.sim.createPiece('stone-cube', 0, 0, LAYOUT.padTop + 0.5 + i, 0);
g.timeLeft = 1;
run(g, 1.2);
ok(g.phase === 'judge', 'time up: judging');
run(g, 4.2);
ok(g.phase === 'result' && !g.result.success && !g.result.early, 'too short at the end: the round fails');

console.log('Again, and a failure');
ok(g.startRound(), 'play again');
ok(a.inv[0].n === a.inv[0].max && g.sim.pieces.size === 0, 'fresh kits, fresh world');
run(g, 3.1 + 20 + 4.2);
ok(g.phase === 'result' && !g.result.success, 'no tower: the round fails');

console.log('Pieces only turn on the shelf');
{
  const t = new Game(); t.addPlayer('x', 'X'); t.startRound();
  run(t, 3.2);
  t.spawn('x', 1, 0); // a long beam
  run(t, 1);
  const beam = [...t.sim.pieces][0];
  ok(t.rotate('x', 1) === 'platform', 'the turn button spins the piece on the shelf');
  run(t, 1);
  const a0 = beam.body.getAngle();
  t.sim.claws.get(0).attach(beam, false);
  ok(t.rotate('x', 1) === false, 'but not once it is in the claw');
  run(t, 1);
  ok(Math.abs(beam.body.getAngle() - a0) < 0.05, 'which keeps it at the angle it had');
}

console.log('Pieces put back down on the shelf turn too, glued ones together');
{
  const t = new Game(); t.addPlayer('x', 'X'); t.startRound();
  run(t, 3.2);
  const s = t.sim, L = s.layout.slot(0), mid = (L.x0 + L.x1) / 2;
  // a piece put down on the shelf (not a new one)
  const plank = s.createPiece('wood-beam', 3, mid, L.top + 0.4, 0);
  run(t, 1);
  ok(!plank.parked && t.rotate('x', 1) === 'platform', 'a piece put down on the shelf can be turned');
  ok(Math.abs(plank.body.getAngle() - Math.PI / 4) < 0.01 && plank.parked && s.shelfBusy(0), 'by a step, and it waits there, held still');
  run(t, 1);
  ok(Math.abs(plank.body.getAngle() - Math.PI / 4) < 0.01, 'without toppling');
  s.claws.get(0).attach(plank, false);
  ok(!plank.parked && plank.body.isDynamic() && !s.shelfBusy(0), 'grabbing it frees it');
  let refused = true;
  const ah = plank.body.getAngle();
  run(t, 0.5, () => { const r = s.turnPlatformPiece(0, 1); if (r === 'turned') refused = false; });
  ok(refused && Math.abs(plank.body.getAngle() - ah) < 0.2, 'and it no longer turns while a claw has it');
  s.claws.get(0).release();
  s.removePiece(plank);
  run(t, 0.5);
  // two cubes glued together turn as one
  const a = s.createPiece('wood-cube', 3, mid - 0.52, L.top + 0.55, 0), b = s.createPiece('wood-cube', 3, mid + 0.52, L.top + 0.55, 0);
  run(t, 1);
  s.weld(a, b.body);
  run(t, 0.5);
  const gap = () => Math.hypot(a.body.getPosition().x - b.body.getPosition().x, a.body.getPosition().y - b.body.getPosition().y);
  const g0 = gap();
  ok(t.rotate('x', -1) === 'platform', 'two glued pieces on the shelf can be turned');
  const da = a.body.getAngle(), db = b.body.getAngle();
  ok(Math.abs(da + Math.PI / 4) < 0.01 && Math.abs(db + Math.PI / 4) < 0.01 && Math.abs(gap() - g0) < 0.01, 'together, as one');
  const lowest = Math.min(...[a, b].map((p) => { let m = Infinity; for (let f = p.body.getFixtureList(); f; f = f.getNext()) { const sh = f.getShape(); for (const v of sh.m_vertices || []) m = Math.min(m, p.body.getWorldPoint(v).y); } return m; }));
  ok(Math.abs(lowest - L.top) < 0.06, `sitting on the shelf (bottom at ${lowest.toFixed(2)} m, shelf ${L.top.toFixed(2)} m)`);
  ok(a.parked && b.parked, 'and both wait there');
  run(t, 1);
  ok(Math.abs(a.body.getAngle() + Math.PI / 4) < 0.01, 'held still');
  s.claws.get(0).attach(a, false);
  ok(!a.parked && !b.parked && b.body.isDynamic(), 'grabbing one frees them both');
}

console.log('Fewer pieces each with more players');
{
  const total = (p) => p.inv.reduce((s, it) => s + it.n, 0);
  const g2 = new Game(); g2.addPlayer('x', 'X'); g2.addPlayer('y', 'Y'); g2.startRound();
  const g8 = new Game(); for (let i = 0; i < 8; i++) g8.addPlayer('p' + i, 'P' + i); g8.startRound();
  const t2 = total(g2.players.get('x')), t8 = total(g8.players.get('p0'));
  console.log(`   the Lumberyard kit: ${t2} pieces with 2 players, ${t8} with 8 (share ${kitShare(8).toFixed(2)})`);
  ok(t8 < t2 * 0.6 && t8 > 0, 'with 8 players each kit is about half');
  ok(g8.players.get('p7').inv.every((it) => it.n >= 1), 'but every kind of piece is still there');
}

console.log('Back to the lobby');
{
  const simBefore = g.sim;
  g.toLobby();
  ok(g.phase === 'lobby' && g.sim !== simBefore && g.sim.claws.size === 2, 'a fresh lobby world with every claw');
  ok(g.setSetting('difficulty', 'hard') && g.sim.finishHeight === finishHeightFor(2, 'hard'), 'settings can change there, and the finish line follows');
  g.setSetting('difficulty', 'normal');
}

console.log('Power-ups and refills');
g.settings.roundTime = 120;
g.startRound();
run(g, 3.1);
g.nextPower = 1;
run(g, 1.5);
const got = [...g.players.values()].find((p) => p.inv.some((it) => it.special));
ok(!!got, 'someone gets a power-up');
const evs = g.drainEvents();
ok(evs.some((e) => e.type === 'powerup') && evs.some((e) => e.type === 'toast' && e.big), 'announced on the TV and the phone');
const idx = got.inv.findIndex((it) => it.special);
const len = got.inv.length;
ok(g.spawn(got.id, idx, 0) && got.inv.length === len - 1, 'using it removes it from the kit');
for (const it of b.inv) if (!it.special) it.n = 0;
b.inv.find((it) => !it.special).n = 1;
b.lastRestock = -99;
run(g, 1.2);
ok(b.inv.reduce((s, it) => s + it.n, 0) === 2, 'a player who is nearly out gets a refill');

console.log('Dropping out');
g.setConnected('bb', false);
ok(!g.isLeader('bb'), 'a disconnected player cannot lead');
g.setConnected('aa', false);
ok(g.leader() === null, 'nobody connected, no leader');
g.setConnected('aa', true);
run(g, 46);
ok(!g.players.has('bb') && g.players.has('aa'), 'a player gone for 45 s loses their claw');
const back = g.addPlayer('aa', 'Ana');
ok(back === a && back.slot === 0, 'rejoining with the same id keeps the slot');

console.log(failures ? `\n${failures} check(s) failed` : '\nall game checks passed');
process.exit(failures ? 1 : 0);
