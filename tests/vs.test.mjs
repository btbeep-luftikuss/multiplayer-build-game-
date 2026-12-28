// VS mode, run in Node: `npm test`. Teams, the walls between them, each team's pile of pieces and
// tower, and the cannon round.
import { Game, vsPlayable, randomPile, pileKind, PILE_PIECES, PILE_EACH, SPAWN_WAIT } from '../src/sim/game.js';
import { isTall, onEnd } from '../src/sim/kits.js';
import { PIECES } from '../src/shared/pieces.js';
import { STEP, CANNON, GRAVITY } from '../src/sim/sim.js';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (g, s, each) => { for (let i = 0; i < Math.round(s / STEP); i++) { if (each) each(); g.step(); } };
const vsGame = (n, settings = {}) => {
  const g = new Game({ mode: 'vs', settings: { roundTime: 120, ...settings } });
  for (let i = 0; i < n; i++) g.addPlayer('p' + i, 'P' + i);
  return g;
};
// a column of wooden cubes standing on a team's pad
const column = (g, team, n, dx = 0) => {
  const sim = g.sim, x = sim.layout.vs.sections[team].padX + dx;
  for (let i = 0; i < n; i++) sim.createPiece('wood-cube', 0, x, sim.padTop + 0.5 + i);
};

console.log('Teams');
ok([2, 3, 4, 6].every(vsPlayable) && ![1, 5, 7, 8].some(vsPlayable), 'VS is for 2, 3, 4 or 6 players');
for (const [n, teams, size] of [[2, 2, 1], [3, 3, 1], [4, 2, 2], [6, 2, 3]]) {
  const g = vsGame(n);
  const V = g.sim.layout.vs;
  const counts = Array(V.teams).fill(0);
  for (const p of g.players.values()) counts[g.teamOf(p)]++;
  ok(V.teams === teams && counts.every((c) => c === size), `${n} players: ${teams} teams of ${size}`);
  ok(g.sim.walls.length === teams - 1 && g.sim.padBodies.length === teams, `  with a wall between each two teams, and a pad each`);
  ok(g.sim.walls.every((w) => w.h > g.sim.topY - 1), '  the walls reach up to just under the top bar');
  // every shelf in its own team's section; with two teams, all of them outside the pads
  const inSection = [...g.players.values()].every((p) => {
    const L = g.sim.layout.slot(p.slot), sec = V.sections[g.teamOf(p)];
    return Math.min(L.x0, L.x1) >= sec.lo && Math.max(L.x0, L.x1) <= sec.hi;
  });
  ok(inSection, '  every shelf is in its own team\'s section');
  if (teams === 2) {
    const half = g.sim.layout.padHalf;
    const outside = [...g.players.values()].every((p) => {
      const L = g.sim.layout.slot(p.slot), sec = V.sections[g.teamOf(p)];
      return Math.min(Math.abs(L.x0), Math.abs(L.x1)) > Math.abs(sec.padX) + half;
    });
    ok(outside, '  every shelf is on the outside, beyond its team\'s pad');
  }
}
const five = vsGame(5);
ok(!five.startRound() && five.phase === 'lobby', '5 players can\'t start a VS round');
ok(five.drainEvents().some((e) => e.type === 'toast' && /2, 3, 4 or 6/.test(e.text)), '  and the phones say why');

console.log('The walls');
{
  const g = vsGame(2);
  g.startRound();
  run(g, 3.2);
  const wall = g.sim.walls[0];
  const [c0, c1] = [g.claw(g.players.get('p0')), g.claw(g.players.get('p1'))];
  run(g, 6, () => { g.input('p0', 1, 0); g.input('p1', -1, 0); });
  ok(c0.x < wall.x - wall.hw && c1.x > wall.x + wall.hw, `each claw stays on its own side of the wall (${c0.x.toFixed(1)}, ${c1.x.toFixed(1)})`);
  const cube = g.sim.createPiece('wood-cube', 0, wall.x - 3, g.sim.padTop + 3);
  cube.body.setLinearVelocity({ x: 14, y: 2 });
  run(g, 2);
  ok(cube.body.getPosition().x < wall.x, 'a piece thrown at the wall bounces back: it can\'t get into the other team\'s section');
}

console.log('A pile of random pieces for each team, all the same');
const sum = (pile) => pile.reduce((t, it) => t + it.n, 0), same = (piles) => piles.every((q) => JSON.stringify(q) === JSON.stringify(piles[0]));
{
  for (const n of [2, 3, 4, 6]) {
    const g = vsGame(n), P = [...g.players.values()], teams = n === 3 ? 3 : 2;
    g.startRound();
    ok(g.piles.length === teams && same(g.piles) && new Set(g.piles).size === teams && P.every((p) => p.inv === g.piles[g.teamOf(p)]),
      `${n} players: ${teams} piles of the same ${sum(g.piles[0])} pieces, and every player takes from their own team's`);
  }
  // many piles, for teams of 1, 2 and 3
  let fine = true, mixes = new Set(), staples = 1, high = 0, longs = 0;
  const columns = {};
  for (let k = 0; k < 600; k++) {
    const size = 1 + (k % 3), pile = randomPile(size), of = (kind) => pile.filter((it) => pileKind(it.id) === kind), tall = pile.filter((it) => isTall(it.id));
    const c = sum(of('column'));
    columns[c] = (columns[c] || 0) + 1;
    if (!pile.every((it) => PILE_PIECES.includes(it.id) && !PIECES[it.id].special && !PIECES[it.id].pole && it.n === it.max)) fine = false;
    if (sum(pile) - sum(tall) !== PILE_EACH * size || pile.length - tall.length !== 10 || of('staple').length < 4 || of('awkward').length > 2) fine = false;
    high = Math.max(high, tall.reduce((t, it) => t + it.n * onEnd(it.id), 0));
    longs += of('long').length > 0;
    staples = Math.min(staples, sum(of('staple')) / sum(pile));
    mixes.add(JSON.stringify(pile));
  }
  ok(Object.keys(columns).join() === '1,2,3' && Object.values(columns).every((c) => c > 120), `every team gets 1, 2 or 3 columns (${columns[1]}, ${columns[2]} and ${columns[3]} of 600 piles)`);
  ok(fine, `and a ton of others: ${PILE_EACH} for each player on the team, of 10 ordinary kinds, at least 4 of them plain building pieces and at most 2 awkward ones`);
  ok(staples > 0.3, `  with plain building pieces always at least a third of it (${Math.round(staples * 100)}% at the least)`);
  ok(high <= 7 && longs > 200, `  and all the columns and long pieces, stood on end one on another, make ${high.toFixed(1)} m at most (${longs} of 600 piles have long ones)`);
  ok(mixes.size > 595, `piles come out different (${mixes.size} different mixes in 600)`);
}
{
  const g = vsGame(2), [a, b] = [g.players.get('p0'), g.players.get('p1')];
  const lobby = JSON.stringify(g.piles);
  ok(g.setSetting('difficulty', 'hard') && JSON.stringify(g.piles) === lobby, 'the lobby keeps its piles when a setting changes');
  g.startRound();
  ok(JSON.stringify(g.piles) === lobby, '  and the round uses the piles the lobby showed');
  run(g, 3.2);
  const i = 0, id = a.inv[i].id, n = a.inv[i].n, va = a.invVersion, vb = b.invVersion;
  ok(g.spawn('p0', i, 0) && a.inv[i].n === n - 1 && b.inv[i].n === n, 'a piece one team takes is gone from its own pile only');
  ok(a.invVersion > va && b.invVersion === vb, '  and only its own phones hear about it');
  a.inv[i].n = 0;
  run(g, SPAWN_WAIT + 0.2);
  for (const p of [...g.sim.pieces]) g.sim.removePiece(p, 'tidy');
  ok(!g.spawn('p0', i, 0) && g.spawn('p1', i, 0), 'when a team runs out of something, the other one still has it');
  const left = b.inv[i].n;
  g.drainEvents();
  g.sim.createPiece(id, 0, 0, -20);
  run(g, 0.2);
  ok(a.inv[i].n === 1 && b.inv[i].n === left, 'a piece that falls off the world goes back in the pile of the team it belonged to');
  // the next round: a new mix, the same for both again
  g.finishRound();
  const before = JSON.stringify(g.piles[0]);
  g.startRound();
  ok(JSON.stringify(g.piles[0]) !== before && same(g.piles) && a.inv === g.piles[0] && b.inv === g.piles[1], 'the next round has a new mix, the same for every team again');
}
{
  // four players: a team shares its pile; refills are the same for every team, whenever they come
  const g = vsGame(4), P = [...g.players.values()], team = (t) => P.filter((p) => g.teamOf(p) === t);
  g.startRound(); run(g, 3.2);
  const [x, y] = team(0), vy = y.invVersion, n = x.inv[0].n;
  ok(g.spawn(x.id, 0, 0) && y.inv[0].n === n - 1 && y.invVersion > vy, 'teammates share a pile: what one takes is gone for the other too');
  const got = [[], []], empty = (t) => { for (const it of g.piles[t]) it.n = 0; };
  const collect = (t) => { for (const it of g.piles[t]) while (it.n > 0) { it.n--; got[t].push(it.id); } };
  empty(0);
  for (let k = 0; k < 40; k++) { run(g, 1); collect(0); if (k === 20) empty(1); if (k > 20) collect(1); }
  ok(got[1].length >= 2 && got[0].length > got[1].length && got[1].every((q, k) => q === got[0][k]), `an empty pile gets a piece every few seconds, in the same order for every team (${got[0].length} and ${got[1].length})`);
  ok([...got[0], ...got[1]].every((q) => !isTall(q)), '  never a column or a long piece');
  const late = g.addPlayer('late', 'Late');
  ok(late.inv === g.piles[g.teamOf(late)], 'someone who joins late takes from their new team\'s pile');
}

console.log('A wait between pieces');
{
  const g = vsGame(2);
  const clear = () => { for (const p of [...g.sim.pieces]) g.sim.removePiece(p, 'tidy'); };
  const pile = g.piles[0], i = pile.reduce((most, it, k) => (it.n > pile[most].n ? k : most), 0); // (a kind that won't run out in the test)
  ok(g.spawn('p0', i, 0) && (clear(), g.spawn('p0', i, 0)), 'in the lobby pieces are free, with no wait');
  clear();
  g.startRound();
  run(g, 3.2);
  ok(g.spawn('p0', i, 0), 'the first piece comes at once');
  clear();
  g.drainEvents();
  ok(!g.spawn('p0', i, 0), 'the next one has to wait');
  ok(g.drainEvents().some((e) => e.type === 'toast' && /ready in 5 s/.test(e.text)), '  and the phone says how long');
  ok(Math.abs(g.statusFor('p0').nx - 5) < 0.11 && g.statusFor('p1').nx === 0, '  the wait is counted down on that player\'s phone only');
  ok(g.spawn('p1', i, 0), 'everyone has their own wait: the other player can still take a piece');
  clear();
  run(g, 4.5);
  ok(!g.spawn('p0', i, 0), 'still waiting after 4.5 s');
  run(g, 0.6);
  clear();
  ok(g.spawn('p0', i, 0) && g.statusFor('p0').nx > 4.8, 'after 5 s the next piece comes, and the wait starts again');
  g.teamPower[0].push({ id: 'sp-boost', n: 1, max: 1, special: true });
  const k = g.invList(g.players.get('p0')).findIndex((it) => it.id === 'sp-boost');
  ok(g.spawn('p0', k, 0), 'a Super Claw (it doesn\'t go on the shelf) works during the wait');
  const f = new Game({ settings: { roundTime: 120 } });
  f.addPlayer('a', 'A'); f.addPlayer('b', 'B');
  f.startRound();
  run(f, 3.2);
  const fa = f.players.get('a');
  ok(f.spawn('a', 0, 0) && (f.sim.removePiece([...f.sim.pieces][0], 'tidy'), f.spawn('a', 0, 0)) && f.statusFor('a').nx === 0, 'no wait outside VS');
  void fa;
}

console.log('Balloons in VS stay up until a cannonball pops them');
{
  const g = vsGame(2);
  g.startRound();
  run(g, 3.2);
  column(g, 0, 3);
  run(g, 1);
  const sim = g.sim, x = sim.layout.vs.sections[0].padX;
  const b = sim.createPiece('sp-balloon', 0, x, sim.padTop + 4.2, 0);
  sim.onReleased(b);
  run(g, 2);
  ok(!!b.tie && !b.dead, 'a team ties a balloon onto its tower');
  g.timeLeft = 0.01;
  run(g, 0.5);
  ok(g.phase !== 'play' && !b.dead, 'time runs out, and it stays up (in VS balloons only pop when a cannonball gets them)');
  const q = b.body.getPosition();
  sim.blast(sim.createPiece('cannonball', 1, q.x + 1, q.y, 0));
  ok(b.dead, 'a cannonball bursting next to it pops it');
}

console.log('Team power-ups');
{
  const g = vsGame(4);
  g.startRound();
  run(g, 3.2);
  const P = [...g.players.values()];
  const team = (t) => P.filter((p) => g.teamOf(p) === t);
  const piles0 = JSON.stringify(g.piles);
  g.giveTeamPowerup('sp-magnet');
  ok(g.teamPower.every((l) => l.length === 1 && l[0].id === 'sp-magnet'), 'every team gets the same power-up');
  ok(P.every((p) => g.invList(p)[0].id === 'sp-magnet') && JSON.stringify(g.piles) === piles0, '  in a list of its own, not in the pile');
  ok(g.inventoryFor(P[0].id).items[0].tm === 1 && !g.inventoryFor(P[0].id).items.slice(1).some((it) => it.tm), '  and the phones tag it as the team\'s');
  const [a, mate] = team(0), [b] = team(1);
  ok(g.spawn(a.id, 0, 0), 'a player takes their team\'s power-up');
  ok(g.teamPower[0].length === 0 && !g.invList(mate).some((it) => it.special), '  and it\'s gone for their teammate too');
  ok(g.teamPower[1].length === 1 && g.invList(b)[0].id === 'sp-magnet', '  but the other team still has theirs');
  g.nextPower = g.elapsed;
  g.drainEvents();
  run(g, 1);
  const ev = g.drainEvents();
  ok(ev.some((e) => e.type === 'teampowerup') && g.teamPower[0][0].id === g.teamPower[1][0].id && g.teamPower[0][0].id !== 'sp-magnet', 'they come along on their own, the same for every team');
  ok(ev.filter((e) => e.type === 'toast' && /Your team got a/.test(e.text)).length === 4, '  and every phone hears about it');
  const before = JSON.stringify(g.teamPower);
  g.onSimEvent({ type: 'collapse' });
  ok(JSON.stringify(g.teamPower) === before && !g.drainEvents().some((e) => e.type === 'powerup'), 'no rescue power-ups in VS (one team only would get it)');
  const off = vsGame(2, { powerups: false });
  off.startRound();
  run(off, 3.2);
  off.nextPower = off.elapsed;
  run(off, 1);
  ok(off.teamPower.every((l) => l.length === 0), 'with power-ups off, there are none');
  // a magnet next to the wall doesn't pull or clamp pieces on the other side of it
  const sim = g.sim, w = sim.walls[0];
  const mag = sim.createPiece('sp-magnet', 0, w.x - w.hw - 0.25, sim.padTop + 4);
  const theirs = sim.createPiece('wood-cube', 0, w.x + w.hw + 0.35, sim.padTop + 4);
  const mine = sim.createPiece('wood-cube', 0, w.x - w.hw - 1.0, sim.padTop + 4);
  const near = sim.near(mag, 0.6);
  ok(near.has(mine) && !near.has(theirs), 'a team\'s magnet never reaches over the wall');
}

console.log('Two towers');
{
  const g = vsGame(2);
  g.startRound();
  run(g, 3.2);
  column(g, 0, 4);
  column(g, 1, 2);
  run(g, 2);
  const [l, r] = g.sim.tower.teams;
  ok(Math.abs(l.h - 4) < 0.1 && Math.abs(r.h - 2) < 0.1, `each team's tower is measured on its own (${l.h.toFixed(1)} m and ${r.h.toFixed(1)} m)`);
  ok(g.statusFor('p0').h === Math.round(l.h * 10) / 10 && g.statusFor('p1').h === Math.round(r.h * 10) / 10, 'each phone shows its own team\'s height');
  g.settings.cannons = false;
  g.timeLeft = 0.01;
  run(g, 5);
  ok(g.phase === 'result' && g.result.vs && g.result.winner === 0, 'cannons off: when the time runs out, the taller tower wins');
  ok(g.result.teams[0].players.length === 1 && g.result.teams[0].players[0].name === 'P0', '  and the results say who was on which team');
}
{
  const g = vsGame(2, { cannons: false });
  g.startRound();
  run(g, 3.2);
  column(g, 0, 3);
  column(g, 1, 3);
  g.timeLeft = 0.01;
  run(g, 5);
  ok(g.result.winner === -1, 'two towers the same height: a draw');
}

console.log('Cannons');
// the power that sends a shot tilted `a` up, from height gy, through (tx, ty)
const powerFor = (g, team, gy, a, tx, ty) => {
  let best = 0, err = Infinity;
  for (let p = 0; p <= 1.0001; p += 0.005) {
    const s = g.sim.cannonShot(team, gy, a, p), t = (tx - s.fx) / s.vx;
    if (!(t > 0)) continue;
    const y = s.fy + s.vy * t - 0.5 * GRAVITY * t * t;
    if (Math.abs(y - ty) < err) { err = Math.abs(y - ty); best = p; }
  }
  return best;
};
const cannonRound = (n) => {
  const g = vsGame(n);
  g.startRound();
  run(g, 3.2);
  for (let t = 0; t < g.sim.layout.vs.teams; t++) column(g, t, 5);
  g.timeLeft = 0.01;
  run(g, 4.6);
  return g;
};
for (const [n, shots, each] of [[2, 4, 2], [3, 6, 1], [4, 4, 1], [6, 6, 1]]) {
  const g = cannonRound(n);
  const q = g.cannon && g.cannon.queue;
  const perPlayer = q ? new Map() : null;
  if (q) for (const s of q) perPlayer.set(s.id, (perPlayer.get(s.id) || 0) + 1);
  const fair = q && [...perPlayer.values()].every((k) => k === each * (g.sim.layout.vs.teams - 1)) && q.every((s) => g.teamOf(g.players.get(s.id)) !== s.target);
  ok(g.phase === 'cannon' && q.length === shots && fair, `${n} players: ${shots} shots, ${each === 2 ? 'two' : 'one'} per player at each other team's tower, never their own`);
}
{
  const g = cannonRound(2);
  const shooter = g.shooterId(), other = shooter === 'p0' ? 'p1' : 'p0';
  ok(g.claw(g.players.get('p0')).enabled === false, 'claws are hands off in the cannon round');
  run(g, 2.2); // (the camera moves over)
  ok(g.cannon.stage === 'aim', 'then it\'s time to aim');
  const c = g.cannon, range = g.sim.gunRange();
  const was = { gy: c.gy, a: c.a, p: c.p };
  ok(g.statusFor(shooter).cn.me && !g.statusFor(other).cn.me, 'the shooter\'s phone says it\'s their turn, the other one\'s whose it is');
  ok(String(g.statusFor(shooter).cn.ms) === '0,2' && String(g.statusFor(other).cn.ms) === '0,2', 'one-on-one: each phone counts its two shots');
  g.input(other, 0, 1);
  run(g, 0.5);
  ok(!g.aimCannon(other, 1, 1) && c.gy === was.gy && c.a === was.a && c.p === was.p, 'only the shooter moves and aims the cannon');
  g.grab(other);
  ok(c.stage === 'aim', '  and only the shooter can fire');
  g.input(shooter, 0, 1);
  run(g, 0.5);
  g.input(shooter, 0, 0);
  ok(c.gy > was.gy + 1, `▲ moves the cannon up its wall (${was.gy.toFixed(1)} → ${c.gy.toFixed(1)} m)`);
  g.input(shooter, 0, -1);
  run(g, 4);
  g.input(shooter, 0, 0);
  ok(Math.abs(c.gy - range.y0) < 1e-6, '▼ moves it down, as far as the bottom of its track');
  ok(g.aimCannon(shooter, 0.8, 0.9) && c.a === 0.8 && c.p === 0.9, 'the joystick sets the direction and the power');
  g.aimCannon(shooter, 3, 2);
  ok(c.a === CANNON.amax && c.p === 1, '  within the barrel\'s reach, and full power at most');
  const gun = g.sim.cannonFor(c.target);
  const soft = g.sim.cannonShot(c.target, c.gy, 0.3, 0.2), hard = g.sim.cannonShot(c.target, c.gy, 0.3, 1);
  ok(Math.sign(hard.vx) === gun.face && Math.hypot(hard.vx, hard.vy) > 2 * Math.hypot(soft.vx, soft.vy), '  it fires towards the tower, harder with more power');
  // aim at the middle of the tower, from the usual height
  const tw = g.sim.tower.teams[c.target];
  g.input(shooter, 0, 1);
  run(g, (gun.y - c.gy) / CANNON.lift);
  g.input(shooter, 0, 0);
  g.aimCannon(shooter, 0.2, powerFor(g, c.target, c.gy, 0.2, tw.x, g.sim.padTop + 2.5));
  const aimed = { gy: c.gy, a: c.a, p: c.p };
  g.grab(shooter);
  ok(g.cannon.stage === 'fly' && [...g.sim.pieces].some((p) => p.special === 'ball'), 'FIRE: a cannonball flies');
  let blast = null;
  run(g, 3, () => { for (const e of g.drainEvents()) if (e.type === 'blast') blast = e; });
  ok(!!blast, 'it bursts when it hits something');
  ok(![...g.sim.pieces].some((p) => p.special === 'ball'), '  and is gone');
  ok(String(g.statusFor(shooter).cn.ms) === '1,2', 'the counter: one shot fired, one left');
  while (g.cannon.stage !== 'aim') run(g, 0.1);
  ok(g.shooterId() === shooter && c.gy === aimed.gy && c.a === aimed.a && c.p === aimed.p, 'the same player\'s second shot starts where the first one was aimed');
  // the next turn fires on its own when the shooter doesn't
  while (g.cannon.stage !== 'aim') run(g, 0.1);
  const i = g.cannon.i;
  run(g, 12.2);
  ok(g.cannon.i > i || g.cannon.stage !== 'aim', 'out of time to aim: the cannon fires by itself');
  run(g, 40, () => { if (g.phase === 'cannon' && g.cannon.stage === 'aim') g.fire(g.shooterId()); });
  ok(g.phase === 'result' && g.result.vs && g.result.cannons, 'after the last shot: the results');
  ok(g.result.teams.every((t) => t.before !== null), '  with each tower\'s height before the cannons');
}

console.log('Weak spots');
// a plank on two stilts with a column on top: a shot at the top knocks a little off, a shot at the top of
// a stilt (just under the plank, where it's easiest to knock out) brings the lot down
const stilts = (target) => {
  const g = vsGame(2);
  g.startRound();
  run(g, 3.2);
  const sim = g.sim, x = sim.layout.vs.sections[0].padX, y0 = sim.padTop;
  for (let i = 0; i < 3; i++) { sim.createPiece('wood-cube', 0, x - 1.2, y0 + 0.5 + i); sim.createPiece('wood-cube', 0, x + 1.2, y0 + 0.5 + i); }
  sim.createPiece('wood-plank', 0, x, y0 + 3.15);
  for (let i = 0; i < 4; i++) sim.createPiece('wood-cube', 0, x, y0 + 3.8 + i);
  run(g, 3);
  const h0 = sim.tower.teams[0].h;
  const [tx, ty] = target(x, y0, h0);
  sim.fireCannon(0, tx, ty);
  run(g, 6);
  return [h0, sim.tower.teams[0].h];
};
const [topBefore, topAfter] = stilts((x, y0, h) => [x, y0 + h - 0.4]);
ok(topAfter > topBefore - 1.6 && topAfter < topBefore - 0.5, `a shot at the top knocks a piece or so off (${topBefore.toFixed(1)} → ${topAfter.toFixed(1)} m)`);
const [legBefore, legAfter] = stilts((x, y0) => [x + 1.2, y0 + 2.2]);
ok(legAfter < legBefore * 0.6, `a shot at a stilt brings the tower down (${legBefore.toFixed(1)} → ${legAfter.toFixed(1)} m)`);
ok(CANNON.speed > 0 && CANNON.push < 10, 'the blast itself is only a modest push');

console.log('Settings');
{
  const g = new Game();
  ok(g.setMode('vs') && g.mode === 'vs' && g.sim.vs, 'VS can be picked in the lobby');
  ok(g.setSetting('cannons', false) && g.settings.cannons === false, 'the cannons can be turned off');
  ok(g.setMode('free') && !g.sim.vs, 'and back to free play');
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall VS checks passed');
process.exit(failures ? 1 : 0);
