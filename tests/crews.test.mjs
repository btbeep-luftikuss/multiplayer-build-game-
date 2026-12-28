// Towers have to be tied together, not just piled up, and every level fits the number of players. `npm test`
import { Sim, STEP } from '../src/sim/sim.js';
import { Game } from '../src/sim/game.js';
import { LEVELS, forCrew, floorLines, remixLevel } from '../src/shared/levels.js';
import { PIECES, LONG, extentsOf } from '../src/shared/pieces.js';
import { playLevel, tiedTower } from './builder.mjs';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (s, seconds, each) => { for (let i = 0; i < Math.round(seconds / STEP); i++) { if (each && each() === false) return; s.step(STEP); } };
const done = { unlocked: LEVELS.length, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: true, best: 60 }])) };
const game = (n, level) => { const g = new Game({ progress: structuredClone(done) }); for (let i = 0; i < n; i++) g.addPlayer('p' + i, 'P' + i); if (level) { g.setMode('levels'); g.setLevel(level); } return g; };

console.log('A column alone never counts');
{
  // every kind of piece, in a column and in two columns side by side, higher than the line
  const F = floorLines(8, 2), bad = [];
  let stood = 0;
  const kinds = Object.keys(PIECES).filter((id) => !PIECES[id].special && !['magN', 'magS', 'meteor', 'iron'].includes(PIECES[id].mat));
  for (const id of kinds) {
    for (const cols of [1, 2]) {
      const sim = new Sim({ finishHeight: 8, floors: F }), e = extentsOf(PIECES[id].shape, 0), h = e.y1 - e.y0, w = e.x1 - e.x0;
      for (let c = 0; c < cols; c++) for (let y = 0; y < 9; y += h) sim.createPiece(id, 0, cols === 1 ? 0 : (c ? 1 : -1) * (w / 2 + 0.15), sim.padTop + y - e.y0, 0);
      let most = 0;
      run(sim, 2.5, () => { most = Math.max(most, sim.tower.height); });
      // (sloping ones topple, and may well land across each other: that's a heap, not a column, and it's nowhere near the line)
      const stands = sim.tower.tall > 8;
      if (stands) stood++;
      if (most > (stands ? F[0] + 0.01 : 7)) bad.push(`${cols} × ${id} (${most.toFixed(1)} m)`);
    }
  }
  ok(bad.length === 0, `not of any of the ${kinds.length} pieces, nor two columns side by side: nothing counts past the first floor line${bad.length ? `: ${bad.join(', ')}` : ` (${stood} of them stood over 8 m)`}`);
}
{
  const won = [];
  for (const l of LEVELS) for (const n of [1, 2, 8]) {
    const g = game(n, l.id);
    g.startRound(); run(g, 3.1);
    const s = g.sim, xs = s.mods.twin ? [-5, 5] : [0];
    if (s.mods.bridge || s.mods.hill) { s.createPiece(s.mods.bridge ? 'metal-bridge' : 'stone-shim', 0, 0, s.padTop + 0.6, 0); run(g, 1.2); }
    const y0 = s.tower.tall;
    for (const x of xs) for (let i = 0; i < Math.ceil(s.finishHeight + (s.lineAmp || 0)) + 1; i++) s.createPiece('stone-big', 0, x, s.padTop + y0 + 0.5 + i, 0);
    run(g, 5);
    g.timeLeft = Math.min(g.timeLeft, 0.2);
    run(g, 6, () => g.phase !== 'result');
    if (g.phase !== 'result' || g.result.success) won.push(`${l.id} with ${n}`);
  }
  ok(won.length === 0, `no level can be won with one (${LEVELS.length} levels, 1, 2 and 8 players)${won.length ? `: ${won.join(', ')}` : ''}`);
  const g = game(2); g.startRound(); run(g, 3.1);
  for (let i = 0; i < g.sim.finishHeight + 1; i++) g.sim.createPiece('stone-big', 0, 0, g.sim.padTop + 0.5 + i, 0);
  g.sim.createPiece('stone-cube', 0, 4, g.sim.padTop + 0.5, 0); g.sim.createPiece('stone-cube', 0, 5.4, g.sim.padTop + 0.5, 0); g.sim.createPiece('stone-slab', 0, 4.7, g.sim.padTop + 1.4, 0);
  run(g, 4);
  ok(g.sim.tower.tall > g.sim.finishHeight && g.phase === 'play' && g.sim.tower.height <= g.sim.floors[0] + 0.01, 'nor in Free Build, not even with a tied stack standing next to it');
  ok(g.sim.tower.stuck, 'and the game says which floor isn\'t tied');
}

console.log('Tied towers count');
{
  for (const n of [1, 2, 5, 8]) {
    const g = game(n); g.startRound(); run(g, 3.1);
    const ev = [];
    tiedTower(g.sim, 0, g.sim.finishHeight + 0.3);
    run(g, 9, () => { ev.push(...g.drainEvents()); });
    ok(g.result?.success && ev.filter((e) => e.type === 'floortied').length === g.sim.floors.length, `Free Build, ${n} player${n > 1 ? 's' : ''}: ${g.sim.floors.length} floor${g.sim.floors.length > 1 ? 's' : ''} tied, the round won`);
  }
  // take the tie out and it stops counting
  const sim = new Sim({ finishHeight: 7, floors: floorLines(7, 2) });
  sim.createPiece('stone-tall', 0, -0.8, sim.padTop + 1.5, 0); sim.createPiece('stone-tall', 0, 0.8, sim.padTop + 1.5, 0);
  sim.createPiece('wood-short', 0, 0, sim.padTop + 3.25, 0);
  const up = [0, 1].map((i) => sim.createPiece('wood-cube', 0, 0, sim.padTop + 4 + i, 0));
  run(sim, 2);
  const h = sim.tower.height;
  for (const p of up) sim.removePiece(p, 'test');
  sim.removePiece([...sim.pieces].find((p) => p.type === 'wood-short'), 'test');
  for (let i = 0; i < 3; i++) sim.createPiece('stone-cube', 0, -0.8, sim.padTop + 3.5 + i, 0);
  run(sim, 2);
  ok(h > 5.4 && sim.tower.tall > 5.5 && sim.tower.height <= sim.floors[0] + 0.01, `without its cross-piece the same tower counts no more (${h.toFixed(1)} m, then ${sim.tower.height.toFixed(1)} m)`);
}

console.log('Levels fit the crew');
{
  const odd = [];
  const force = (l) => [l.mods.wind?.max, l.mods.tilt?.amp, l.mods.quake?.amp, l.mods.conveyor?.speed].map((v) => v || 0);
  for (const def of [...LEVELS, remixLevel(4)]) {
    const fit = Array.from({ length: 8 }, (_, i) => forCrew(def, i + 1));
    for (let i = 1; i < 8; i++) {
      const a = fit[i - 1], b = fit[i];
      if (b.height < a.height || b.height > def.height + 0.5) odd.push(`${def.id}: height with ${i + 1}`);
      if (b.floors.length < a.floors.length) odd.push(`${def.id}: floors with ${i + 1}`);
      if (i > 1 && force(b).some((v, k) => v > force(a)[k])) odd.push(`${def.id}: mechanics with ${i + 1}`);
    }
    if (fit.some((l) => l.floors.length < (def.mods.bridge ? 2 : 1) || l.floors.some((f) => f < 2 || f > l.height - 2))) odd.push(`${def.id}: floor lines`);
    if (fit[0].height >= fit[1].height || fit[0].time <= fit[1].time) odd.push(`${def.id}: on your own`);
    if (def.id !== 'remix' && fit[7].floors.length <= fit[1].floors.length && def.height >= 8) odd.push(`${def.id}: 8 players tie no more than 2`);
  }
  ok(odd.length === 0, `more players: more floors to tie, hardly more height, gentler mechanics; someone alone: a lower tower and more time${odd.length ? `: ${odd.join('; ')}` : ''}`);
  const short = [];
  for (const l of LEVELS) for (let n = 1; n <= 8; n++) {
    const g = game(n, l.id); g.startRound();
    // (in Odd Shapes cups, ramps and roofs do the tying)
    const ties = [...g.players.values()].flatMap((p) => p.inv).filter((it) => !it.special && (LONG.has(PIECES[it.id].shape) || (l.mods.odd && /^(cup|ramp|roof)$/.test(PIECES[it.id].shape)))).reduce((s, it) => s + it.n, 0);
    if (ties < g.sim.floors.length * (l.mods.twin ? 4 : 2)) short.push(`${l.id} with ${n}: ${ties}`);
  }
  ok(short.length === 0, `every crew gets plenty of long pieces to tie with${short.length ? `: ${short.join('; ')}` : ''}`);
  // someone joining or leaving doesn't change a round that's running
  const g = game(2, 2), fl = () => JSON.stringify([g.sim.finishHeight, g.sim.floors, g.roundTime()]);
  g.startRound(); run(g, 4);
  const before = fl();
  for (let i = 2; i < 8; i++) g.addPlayer('p' + i, 'P' + i);
  run(g, 2);
  ok(fl() === before, 'players who join during a round don\'t change it');
  g.toLobby(); run(g, 1);
  ok(fl() !== before && g.sim.floors.length > JSON.parse(before)[1].length, 'the next one is fitted to all of them');
}

console.log('Every level can be won, with its own pieces and time, by crews of every size');
{
  const sizes = [1, 2, 4, 8], sum = Object.fromEntries(sizes.map((n) => [n, { won: 0, rounds: 0, falls: 0 }]));
  for (const l of LEVELS) {
    if (l.mods.odd) continue; // (see levels-2)
    const out = sizes.map((n) => {
      for (let seed = 1; seed <= 4; seed++) {
        const r = playLevel(l.id, n, seed), q = sum[n];
        q.rounds++; q.falls += r.falls;
        if (r.won) { q.won++; return seed; }
      }
      return 0;
    });
    ok(out.every(Boolean), `Level ${l.id}, ${l.name}: ${sizes.map((n, i) => `${n} ${out[i] ? (out[i] === 1 ? 'won' : `won at try ${out[i]}`) : 'NEVER WON'}`).join(', ')}`);
  }
  for (const n of sizes) { const q = sum[n]; console.log(`   ${n} player${n > 1 ? 's' : ''}: ${q.won} of ${q.rounds} rounds won, ${(q.falls / q.rounds).toFixed(2)} falls a round`); }
  ok(sum[8].won / sum[8].rounds >= sum[2].won / sum[2].rounds - 0.1, 'and a crew of 8 does about as well as one of 2');
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall crew checks passed');
process.exit(failures ? 1 : 0);
