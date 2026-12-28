// Nobody can win with columns and long pieces alone, and every level fits the number of players. `npm test`
import { Sim, STEP } from '../src/sim/sim.js';
import { isTall, onEnd } from '../src/sim/kits.js';
import { Game } from '../src/sim/game.js';
import { LEVELS, forCrew, remixLevel } from '../src/shared/levels.js';
import { PIECES, COLUMNS, extentsOf } from '../src/shared/pieces.js';
import { playLevel } from './builder.mjs';

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };
const run = (s, seconds, each) => { for (let i = 0; i < Math.round(seconds / STEP); i++) { if (each && each() === false) return; s.step(STEP); } };
const done = { unlocked: LEVELS.length, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: true, best: 60 }])) };
const game = (n, level) => { const g = new Game({ progress: structuredClone(done) }); for (let i = 0; i < n; i++) g.addPlayer('p' + i, 'P' + i); if (level) { g.setMode('levels'); g.setLevel(level); } return g; };

console.log('Columns and long pieces alone never reach the line');
{
  // which pieces stand on end, one on another, put down as accurately as people manage with the claws?
  let k = 1;
  const rnd = () => ((k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296), missed = [], falls = [];
  const kinds = Object.keys(PIECES).filter((id) => !PIECES[id].special && !PIECES[id].pole && !['meteor', 'iron'].includes(PIECES[id].mat) && onEnd(id) >= 1.8);
  for (const id of kinds) {
    const flat = extentsOf(PIECES[id].shape), a = flat.x1 - flat.x0 > flat.y1 - flat.y0 ? Math.PI / 2 : 0, e = extentsOf(PIECES[id].shape, a);
    let stood = 0;
    for (let t = 0; t < 10; t++) {
      const sim = new Sim({ finishHeight: 8 });
      for (let y = 0; y < 8; y += e.y1 - e.y0) { sim.createPiece(id, 0, (rnd() - 0.5) * 0.16, sim.padTop + y - e.y0 + 0.05, a + (rnd() - 0.5) * 0.04); run(sim, 1.2); }
      run(sim, 4);
      if (sim.tower.height >= 8) stood++;
    }
    if (stood >= 5 && !isTall(id)) missed.push(id);
    if (stood < 5 && isTall(id)) falls.push(id);
  }
  ok(missed.length === 0 && falls.length === 0, `the ${kinds.filter(isTall).length} kinds that count as tall are the ones that stand on end up to 8 m, and no others${missed.length ? `; missed: ${missed}` : ''}${falls.length ? `; don't stand: ${falls}` : ''}`);
}
{
  const over = [], bare = [], few = [], most = {}, sum = (g, f) => [...g.players.values()].flatMap((p) => p.inv).filter((it) => !it.special).reduce((t, it) => t + f(it), 0);
  const check = (g, what, n) => {
    // on the level with the chasm the bridge beam has to lie across it
    const bridge = g.level?.mods.bridge ? 1 : 0, beams = sum(g, (it) => (PIECES[it.id].shape === 'longbeam' ? it.max : 0));
    if (bridge && beams !== 1) over.push(`${what} with ${n}: ${beams} bridge beams`);
    const line = g.targetHeight() - (g.level?.mods.moveLine?.amp || 0), up = sum(g, (it) => (isTall(it.id) ? it.max * onEnd(it.id) : 0)) - bridge * (5 - 0.4);
    if (up >= line) over.push(`${what} with ${n}: ${up.toFixed(1)} m of ${line}`);
    if (!g.level?.mods.odd && sum(g, (it) => (isTall(it.id) ? it.n : 0)) < (n > 1 ? 2 : 1)) bare.push(`${what} with ${n}`);
    // enough of everything else: two towers' worth of blocks side by side
    if (sum(g, (it) => (isTall(it.id) ? 0 : it.n)) < line * 2 * (g.level?.mods.twin ? 1.5 : 1)) few.push(`${what} with ${n}`);
    most[n] = Math.max(most[n] || 0, sum(g, (it) => (COLUMNS.has(PIECES[it.id].shape) ? it.n : 0)));
  };
  for (let n = 1; n <= 8; n++) {
    for (const difficulty of ['easy', 'normal', 'hard']) { const g = game(n); g.setSetting('difficulty', difficulty); g.startRound(); check(g, `Free Play, ${difficulty}`, n); }
    for (const l of LEVELS) { const g = game(n, l.id); g.startRound(); check(g, `Level ${l.id}`, n); }
    for (let i = 0; i < 40; i++) { const g = game(n, 'remix'); g.startRound(); check(g, 'a remix', n); } // (made up anew each time)
  }
  const list = (a) => (a.length ? `: ${a.slice(0, 8).join('; ')}` : '');
  ok(over.length === 0, `Free Play, all ${LEVELS.length} levels and 320 remixes, 1 to 8 players: all of the crew's, stood on end one on another, stay below the line${list(over)}`);
  ok(bare.length === 0, `but every crew has at least two (someone alone, one)${list(bare)}`);
  ok(few.length === 0, `and plenty of blocks to build with${list(few)}`);
  console.log(`   columns for the whole crew, at most: ${Object.entries(most).map(([n, c]) => `${c} with ${n}`).join(', ')}`);
}
{
  // no way to get more of them during a round: neither from the refills nor by joining late
  const g = game(2); g.startRound(); run(g, 3.1);
  const tall = () => [...g.players.values()].flatMap((p) => p.inv).reduce((t, it) => t + (!it.special && isTall(it.id) ? it.n : 0), 0);
  for (const p of g.players.values()) for (const it of p.inv) it.n = 0;
  run(g, 90);
  const refills = [...g.players.values()].flatMap((p) => p.inv).reduce((t, it) => t + (it.special ? 0 : it.n), 0);
  ok(refills > 3 && tall() === 0, `the refills are blocks (${refills} of them)`);
  g.addPlayer('late', 'Late');
  ok(tall() === 0 && g.players.get('late').inv.length > 3, 'and someone who joins late brings only blocks');
}

console.log('No floors to tie: what stands over the line counts');
for (const n of [1, 2, 5, 8]) {
  const g = game(n); g.startRound(); run(g, 3.1);
  for (let i = 0; i < Math.ceil(g.sim.finishHeight) + 1; i++) g.sim.createPiece('stone-big', 0, 0, g.sim.padTop + 0.5 + i, 0);
  run(g, 9);
  ok(g.result?.success, `Free Play, ${n} player${n > 1 ? 's' : ''}: a plain stack of blocks over the line wins`);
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
      if (i > 1 && force(b).some((v, k) => v > force(a)[k])) odd.push(`${def.id}: mechanics with ${i + 1}`);
    }
    if (fit[0].height >= fit[1].height || fit[0].time <= fit[1].time) odd.push(`${def.id}: on your own`);
  }
  ok(odd.length === 0, `more players: hardly more height, gentler mechanics; someone alone: a lower tower and more time${odd.length ? `: ${odd.join('; ')}` : ''}`);
  // someone joining or leaving doesn't change a round that's running
  const g = game(2, 2), fl = () => JSON.stringify([g.sim.finishHeight, g.sim.mods, g.roundTime()]);
  g.startRound(); run(g, 4);
  const before = fl();
  for (let i = 2; i < 8; i++) g.addPlayer('p' + i, 'P' + i);
  run(g, 2);
  ok(fl() === before, 'players who join during a round don\'t change it');
  g.toLobby(); run(g, 1);
  ok(fl() !== before && g.sim.mods.wind.max < JSON.parse(before)[1].wind.max, 'the next one is fitted to all of them');
  // (also when only the mechanics change: from 4 players on the height stays the same)
  for (let i = 7; i > 4; i--) g.removePlayer('p' + i);
  const five = g.sim.mods.wind.max; g.addPlayer('p5', 'P5'); run(g, 0.5);
  ok(five > 0 && g.sim.mods.wind.max === g.level.mods.wind.max, 'and one more joining calms the wind, though the line stays where it is');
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
