// A small picture of a piece, for the cards on the phone and the keyboard player's bar on the TV.
// (angle: which way up, in 45° steps)
import { PIECES, SHAPES, MATERIALS, outlineOf } from './pieces.js';

export function pieceIcon(id, angle = 0) {
  const def = PIECES[id];
  const m = MATERIALS[def.mat];
  const out = outlineOf(def.shape);
  const deg = -angle * 45;
  let body;
  if (out.r) body = `<circle r="${out.r}" />`;
  else body = `<polygon points="${out.pts.map(([x, y]) => `${x},${-y}`).join(' ')}" />`;
  const look = SHAPES[def.shape].look;
  const extra = look === 'balloon' ? `<path d="M0 ${out.r} q0.15 0.3 0 0.5" fill="none" stroke="#1e1533" stroke-width="0.06"/>`
    : look === 'rope' ? `<g fill="none" stroke="${m.dark}" stroke-width="0.1"><circle r="${out.r * 0.68}"/><circle r="${out.r * 0.36}"/><path d="M${out.r * 0.8} ${out.r * 0.5} l0.3 0.3"/></g>` : '';
  // small pieces drawn a bit bigger than life, so they're easy to see (but still smaller than beams)
  const size = out.r ? out.r * 2 : Math.max(...out.pts.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) * 2;
  const box = Math.max(1.9, size * 1.12);
  return `<svg viewBox="${-box / 2} ${-box / 2} ${box} ${box}"><g transform="rotate(${deg})" fill="${m.color}" stroke="#1e1533" stroke-width="0.09" stroke-linejoin="round">${body}</g>${extra}</svg>`;
}
