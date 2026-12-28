// Who gets which pieces. Columns, and the long pieces that stand on end just as well (beams, planks, girders, heavy
// bases, wide boards, big blocks…), are the quickest way up. So they're dealt out to the crew as a whole: all of them
// together, each stood on end on top of the last, stay below the finish line. Nobody can win with those alone, however
// many are playing: most of a tower has to be blocks.
import { KITS, PIECES, COLUMNS, LONG, extentsOf } from '../shared/pieces.js';

export const isTall = (id) => COLUMNS.has(PIECES[id].shape) || LONG.has(PIECES[id].shape);

const box = (id) => { const e = extentsOf(PIECES[id].shape); return [e.x1 - e.x0, e.y1 - e.y0]; };
// how high it is, stood on end (m)
export const onEnd = (id) => Math.max(...box(id));

// below the finish line by at least this much (m)
export const SHORT_BY = 0.5;

// what there is instead of a tall piece: about as much of the same material, in blocks
const BLOCK = {
  wood: 'wood-cube', stone: 'stone-cube', metal: 'metal-crate', foam: 'foam-cube', rubber: 'rubber-cube', ice: 'ice-cube', glass: 'glass-cube',
  clay: 'clay-brick', candy: 'candy-cube', glow: 'glow-cube', magN: 'magn-cube', magS: 'mags-cube',
};
const blocksFor = (id) => { const area = (q) => box(q)[0] * box(q)[1], b = BLOCK[PIECES[id].mat]; return [b, Math.max(1, Math.round(area(id) / area(b)))]; };

// the more players, the fewer pieces each (2 players get the full kit, 8 about half, someone on their own extra)
export const kitShare = (players) => (players < 2 ? 1.5 : Math.max(0.45, 1 - (players - 2) * 0.09));

// Everyone's kit for a round: a list for each slot. `pool`: a level's pieces (without it, everyone has their own kit),
// `limit`: how high all the tall pieces together may reach, `bridge`: the level with the chasm, where the crew's one
// bridge beam comes on top of that (it has to lie across, or there's nothing to build on).
export function dealKits(slots, { players = slots.length, pool = null, limit = 0, bridge = false } = {}) {
  const share = kitShare(players);
  const kits = slots.map((slot) => (pool || KITS[slot % KITS.length].items).map(([id, n]) => ({ id, want: Math.max(1, Math.round(n * share)), n: 0 })));
  const dealt = new Map();
  let room = limit;
  const give = (it, cost) => { it.n++; room -= cost; dealt.set(it.id, (dealt.get(it.id) || 0) + 1); };
  for (const kit of kits) for (const it of kit) if (!isTall(it.id)) it.n = it.want;
  if (bridge) { const it = kits[0]?.find((q) => PIECES[q.id].shape === 'longbeam'); if (it) give(it, box(it.id)[1]); }
  // in turns, one at a time: a kind that few have yet, the shorter the better (there's more to go round), no second column
  for (let more = true; more;) {
    more = false;
    for (const kit of kits) {
      const column = kit.some((q) => q.n > 0 && COLUMNS.has(PIECES[q.id].shape));
      const rank = (it) => (dealt.get(it.id) || 0) * 10 + onEnd(it.id) + (COLUMNS.has(PIECES[it.id].shape) ? 1.5 : 0);
      const it = kit.filter((q) => isTall(q.id) && q.n < q.want && onEnd(q.id) <= room + 1e-9 && !(column && COLUMNS.has(PIECES[q.id].shape))).sort((a, b) => rank(a) - rank(b))[0];
      if (it) { give(it, onEnd(it.id)); more = true; }
    }
  }
  return kits.map((kit) => {
    for (const it of [...kit]) {
      if (it.n >= it.want) continue;
      const [b, n] = blocksFor(it.id), have = kit.find((q) => q.id === b) || (kit.push({ id: b, want: 0, n: 0 }), kit.at(-1));
      have.n += n * (it.want - it.n);
    }
    return kit.filter((it) => it.n > 0).map(({ id, n }) => ({ id, n, max: n }));
  });
}
