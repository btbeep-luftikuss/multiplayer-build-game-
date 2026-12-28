// A stand-in crew for the tests: it builds a solid tower (two stacks of blocks side by side, and what long pieces there are laid across them,
// evenly on the way up) out of the
// pieces the players were really given, at about the pace people manage with the claws, a few centimetres off each
// time, while the level's own mechanics run. Its claws knock into the tower too: the more players, the more often.
// So it tells whether every level can be won, with its own pieces and time, by a crew of any size.
import { Game } from '../src/sim/game.js';
import { STEP } from '../src/sim/sim.js';
import { LEVELS } from '../src/shared/levels.js';
import { PIECES, MATERIALS, LONG, extentsOf } from '../src/shared/pieces.js';

const LEGS = new Set(['cube', 'crate', 'post', 'tall', 'barrel', 'hex', 'brick', 'big']);
const PACE = 16;        // seconds one player needs for a piece
const CROWD = 5;        // and at least this long between two pieces, however many players: they wait for each other
const KNOCK = 50;       // each player bumps the tower about this often (s)

// a solid tower, all at once: storeys of two stone cubes with a slab across them, up to at least `height` m
const STOREY = 1.8;
export function solidTower(sim, x, height, y0 = 0) {
  const out = [];
  for (let y = y0; y < height; y += STOREY) {
    for (const [id, dx, dy] of [['stone-cube', -0.7, 0.5], ['stone-cube', 0.7, 0.5], ['stone-slab', 0, 1.4]]) out.push(sim.createPiece(id, 0, x + dx, sim.padTop + y + dy, 0));
  }
  return out;
}

const size = (id, a = 0) => { const e = extentsOf(PIECES[id].shape, a); return { w: e.x1 - e.x0, h: e.y1 - e.y0, y0: e.y0 }; };

const grip = (id) => MATERIALS[PIECES[id].mat].friction;

class Plan {
  // (share: how many towers there are to build; single: one stack of blocks on the widest piece there is, instead of two)
  constructor(g, x, rnd, share = 1, single = false) {
    Object.assign(this, { g, x, rnd, share, single, placed: [], falls: 0 });
    this.restart(); }

  restart() { this.steps = []; this.next = 0; }

  // the pieces the whole crew has left
  stock(ok) {
    const n = new Map();
    for (const p of this.g.players.values()) for (const it of p.inv) if (it.n > 0 && !it.special && ok(it.id)) n.set(it.id, (n.get(it.id) || 0) + it.n);
    return n;
  }

  take(id) {
    for (const p of this.g.players.values()) { const it = p.inv.find((q) => q.id === id && q.n > 0); if (it) { it.n--; return p.slot; } }
    return 0;
  }

  // would this piece last at this height? (lava burns wood)
  suits(id, y) {
    const s = this.g.sim;
    return !(s.mods.lava && MATERIALS[PIECES[id].mat].burns && y < s.lavaTop + 0.3);
  }

  // the highest thing under x (nothing: the pad)
  topAt(x, w) {
    const s = this.g.sim;
    let top = s.groundAt ? s.groundAt(x) : s.padTop;
    for (const p of s.pieces) {
      if (p.dead || p.parked || p.prop) continue;
      const b = p.body.getPosition(), e = extentsOf(p.shape, p.body.getAngle());
      if (b.x + e.x0 < x + w / 2 - 0.05 && b.x + e.x1 > x - w / 2 + 0.05) top = Math.max(top, b.y + e.y1);
    }
    return top;
  }

  put(id, x, a = 0) {
    const s = this.g.sim, { w, h, y0 } = size(id, a), off = (this.rnd() - 0.5) * 0.16, at = this.at();
    const y = this.topAt(x + off, w);
    const p = s.createPiece(id, this.take(id), x + off, y - y0 + 0.06, a);
    p.releasedAt = s.time;
    this.placed.push({ p, x: this.x + x + off - at, y: y + h });
    return p;
  }

  // lay the next piece: a pair of legs, or something long across the last pair
  step() {
    const s = this.g.sim;
    if (this.fallen()) { this.falls++; this.clear(); return 6; } // (picking up the bits takes a while)
    const y = this.top - s.padTop, x = this.at();
    if (this.half) { const h = this.half; this.half = null; if (this.stock(() => true).has(h.id)) this.put(h.id, x + h.dx); else this.fill(h.id, x + h.dx, h.y); return; }
    const kind = this.kind, pole = this.pole = this.placed.length && s.mods.magnets ? PIECES[this.placed.at(-1).p.type].pole || this.pole : 0;
    const fits = (id) => this.suits(id, y + s.padTop) && !(pole && PIECES[id].pole === pole); // (N on S, S on N)
    const longs = [...this.stock((id) => LONG.has(PIECES[id].shape) && size(id).w >= 2 && fits(id)).keys()].sort((a, b) => grip(b) - grip(a));
    if (s.mods.bridge && !this.placed.length) { this.put(this.stock((id) => PIECES[id].shape === 'longbeam').keys().next().value, x); this.kind = 'legs'; return; }
    if (s.mods.hill && !this.placed.length) { const id = this.stock((q) => PIECES[q].shape === 'shim').keys().next().value; if (id) { this.put(id, x); this.kind = 'legs'; return; } }
    // (a raft first on jelly)
    if (s.mods.soft && !this.placed.length && longs.length) { this.put(longs.sort((a, b) => size(b).w - size(a).w)[0], x); this.kind = 'legs'; return; }
    if (kind === 'long' && longs.length) { this.put(s.mods.ice ? longs[0] : longs.sort((a, b) => Math.abs(size(a).w - 2.6) - Math.abs(size(b).w - 2.6))[0], x); this.kind = 'legs'; return; }
    if (this.single) {
      if (!this.placed.length && longs.length) { this.put(longs.sort((a, b) => size(b).w - size(a).w)[0], x); return; }
      const all = [...this.stock((id) => LEGS.has(PIECES[id].shape) && size(id).h >= 0.8 && size(id).h <= 1.3 && fits(id)).keys()].sort((a, b) => (s.mods.ice ? grip(b) - grip(a) : 0) || size(b).w - size(a).w);
      if (all.length) this.put(all[0], x);
      return;
    }
    // legs: two of the same height
    const legs = this.stock((id) => LEGS.has(PIECES[id].shape) && size(id).w <= 1.3 && !(PIECES[id].pole && size(id).h > 1.1) && fits(id)); // (two magnet posts pull or push each other over)
    const pairs = [...legs].filter(([id, n]) => n >= 2).sort((a, b) => (s.mods.ice ? grip(b[0]) - grip(a[0]) : 0) || size(b[0]).h - size(a[0]).h);
    const id = pairs.find(([q]) => size(q).h <= 2.1)?.[0] ?? pairs[0]?.[0] ?? [...legs.keys()][0];
    if (!id) { if (longs.length) this.put(longs[0], x); return; }
    this.put(id, x - 0.7);
    this.half = { id, dx: 0.7, y };
    // the few long pieces, evenly on the way up
    this.high = (this.high || 0) + size(id).h;
    const left = [...this.stock((q) => longs.includes(q)).values()].reduce((a, b) => a + b, 0) / this.share;
    this.kind = left > 0 && this.high >= Math.max(1.7, (this.g.earlyGoal() - (y + size(id).h)) / (left + 1)) ? 'long' : 'legs';
    if (this.kind === 'long') this.high = 0;
  }

  // the other leg, from whatever there is of that height
  fill(id, x, y) {
    const h = size(id).h, s = this.g.sim;
    const like = [...this.stock((q) => LEGS.has(PIECES[q].shape) && Math.abs(size(q).h - h) < 0.12 && this.suits(q, y + s.padTop)).keys()][0];
    if (like) this.put(like, x);
  }

  get top() { return Math.max(this.g.sim.padTop, ...this.placed.filter((q) => !q.p.dead).map((q) => q.p.top)); }

  // where the top of the tower is now (a conveyor carries it along, a rocking base leans it)
  at() { const q = this.placed.filter((j) => !j.p.dead).slice(-3); return q.length ? this.x + q.reduce((n, j) => n + j.p.body.getPosition().x - j.x, 0) / q.length : this.x; }

  // has anything come off? (a tower may lean as a whole)
  fallen() {
    const off = (q) => q.p.body.getPosition().x - q.x;
    return this.placed.some((q, i) => q.p.dead || q.p.top < q.y - (this.g.sim.mods.soft ? 1.6 : 0.8) || (i && Math.abs(off(q) - off(this.placed[i - 1])) > 0.7));
  }

  // take the heap apart and start again
  clear() {
    for (const { p } of this.placed) {
      if (p.dead) continue;
      const it = this.g.players.get('p' + p.owner)?.inv.find((q) => q.id === p.type);
      if (it) it.n++;
      this.g.sim.removePiece(p, 'tidy');
    }
    this.placed = []; this.half = null; this.kind = 'legs'; this.high = 0;
  }
}

// one round of a level, by this many players: how it went
export function playLevel(id, players, seed = 1, { knocks = true } = {}) {
  let k = (seed * 7919 + (id === 'remix' ? 99 : id) * 104729 + players) >>> 0;
  const rnd = () => ((k = (Math.imul(k, 1664525) + 1013904223) >>> 0) / 4294967296);
  const real = Math.random;
  Math.random = rnd; // (the mechanics' own dice too, so a round can be played again)
  try {
    const g = new Game({ random: rnd, progress: { unlocked: LEVELS.length, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: true, best: 60 }])), remix: { wins: 0 } } });
    for (let i = 0; i < players; i++) g.addPlayer('p' + i, 'P' + i);
    g.setLevel(id);
    g.startRound();
    const s = g.sim, at = s.mods.twin ? [-1, 1].map((q) => q * (s.split / 2 + (s.layout.padHalf - s.split / 2) / 2)) : [s.mods.gravity ? -2.5 : 0];
    const plans = at.map((x) => new Plan(g, x, rnd, at.length, seed % 2 === 0));
    const pace = Math.max(CROWD, PACE / players);
    let next = 4 + pace, knock = KNOCK / players, collapses = 0, bumps = 0, most = 0;
    for (let n = 0; g.phase !== 'result' && n < 60 * 420; n++) {
      if (g.phase === 'play') {
        next -= STEP; knock -= STEP;
        if (next <= 0) { next = pace * (0.7 + rnd() * 0.6) + (plans.reduce((a, b) => (b.top < a.top ? b : a)).step() || 0); }
        if (knocks && knock <= 0) { // a claw (with or without a piece) swings into it
          knock = (KNOCK / players) * (0.5 + rnd());
          const all = plans.flatMap((p) => p.placed.filter((q) => !q.p.dead)), hit = all[Math.floor((0.4 + 0.6 * rnd()) * all.length)];
          if (hit) { bumps++; const m = hit.p.mass, push = ((m * 2.5) / (m + 2.5)) * (0.4 + 1.2 * rnd()); hit.p.body.applyLinearImpulse({ x: rnd() < 0.5 ? -push : push, y: 0 }, hit.p.body.getWorldCenter(), true); }
        }
      }
      g.step(STEP);
      most = Math.max(most, s.tower.height);
      for (const e of g.drainEvents()) if (e.type === 'collapse') collapses++;
    }
    const r = g.result;
    return { id, players, won: !!r?.success, used: r ? r.used / r.roundTime : 1, most, goal: g.earlyGoal(), collapses, bumps, falls: plans.reduce((q, p) => q + p.falls, 0) };
  } finally { Math.random = real; }
}
