// The record builds the TV keeps (see gallery.js): which tower to keep for each level, and checking what
// comes back from storage (anything could have changed it) so that only what can be drawn is used.
import { PIECES } from '../shared/pieces.js';
import { LEVELS, MOD_INFO } from '../shared/levels.js';

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const RECORD_IDS = [...LEVELS.map((l) => String(l.id)), 'remix'];

export function cleanRecords(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const id of RECORD_IDS) {
    const b = raw[id];
    if (!b || typeof b !== 'object' || !Array.isArray(b.pieces) || !num(b.time)) continue;
    const pieces = b.pieces.filter((q) => Array.isArray(q) && has(PIECES, q[0]) && num(q[1]) && num(q[2]) && num(q[3]));
    if (!pieces.length) continue;
    const pads = Array.isArray(b.pads) ? b.pads.filter((p) => p && typeof p.k === 'string' && Array.isArray(p.pts) && p.pts.length >= 3 && p.pts.every((v) => Array.isArray(v) && num(v[0]) && num(v[1]))) : [];
    out[id] = {
      pieces, pads, time: b.time,
      height: num(b.height) ? b.height : 0, padTop: num(b.padTop) ? b.padTop : 0, finish: num(b.finish) ? b.finish : null,
      ground: num(b.ground) ? Math.min(60, Math.max(4, b.ground)) : 14, gap: num(b.gap) ? b.gap : 0,
      mods: Array.isArray(b.mods) ? b.mods.filter((m) => has(MOD_INFO, m)) : [],
      date: num(b.date) ? b.date : 0,
      players: Array.isArray(b.players) ? b.players.filter((p) => p && typeof p.name === 'string').slice(0, 8)
        .map((p) => ({ name: p.name.slice(0, 16), color: /^#[0-9a-f]{3,8}$/i.test(p.color) ? p.color : '#999999' })) : [],
    };
  }
  return out;
}

// a level won (a 'build' event from the game): keep its tower if it's the first one, or faster than the one
// kept (or the team's new best time). Returns the build kept, or null.
export function keepBuild(records, e) {
  const id = String(e.id);
  const b = cleanRecords({ [id]: e.build })[id];
  if (!b) return null;
  const old = records[id];
  if (old && !e.newBest && b.time >= old.time) return null;
  records[id] = b;
  return b;
}
