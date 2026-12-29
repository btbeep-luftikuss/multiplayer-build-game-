// Vector art for the levels: a little picture of each one (a rounded tile, 64 × 64), and an icon for each
// of their mechanics (24 × 24), drawn in the game's cartoon style (flat colours and dark outlines). They're
// SVG strings: the TV and the phones put them straight into the page (and the gallery draws them on its
// signs). No ids, gradients or clip paths, so any number of them can share a page.
import { MATERIALS } from './pieces.js';

const INK = '#1e1533';
const M = (k) => MATERIALS[k].color, MD = (k) => MATERIALS[k].dark;
const GRASS = '#8fd86b', PAD = '#5b5470', NIGHT = '#28234f';

// ---------- drawing helpers (all in the tile's units) ----------

const ink = (w = 2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const rect = (x, y, w, h, fill, rx = 1.5, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${ink()}${t ? ` transform="${t}"` : ''}/>`;
const shape = (d, fill = 'none', w = 2, t = '') => `<path d="${d}" fill="${fill}" ${ink(w)}${t ? ` transform="${t}"` : ''}/>`;
const circle = (cx, cy, r, fill, w = 2) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${ink(w)}/>`;
const stroke = (d, color, w = 2, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const fill = (d, color, extra = '') => `<path d="${d}" fill="${color}"${extra}/>`;
const dot = (cx, cy, r, color) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
const text = (x, y, s, size, color = '#fff') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" font-family="'Baloo 2', 'Arial Rounded MT Bold', Arial, sans-serif" fill="${color}" ${ink(1.2)} paint-order="stroke">${s}</text>`;
// the bottom of the tile from height y down, following its rounded corners, with an outline along the top
const bottom = (y, color, top = `M0 ${y} H64`) => fill(`${top} V52 A12 12 0 0 1 52 64 H12 A12 12 0 0 1 0 52 Z`, color) + stroke(top, INK, 2);
// a building block, with a little shine along its top
const block = (x, y, w, h, mat, t = '') => rect(x, y, w, h, M(mat), 1.6, t) + (t ? '' : stroke(`M${x + 2.5} ${y + 2.5} h${Math.max(1, w - 6)}`, 'rgba(255,255,255,0.55)', 1.6));
// the build pad: a dark slab with a yellow edge
const pad = (x, y, w) => rect(x, y, w, 4, PAD, 1.2) + stroke(`M${x + 2} ${y + 1.2} h${w - 4}`, '#ffc21a', 1.2);
const sparkle = (x, y, r, color = '#fff') => fill(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`, color);
const star5 = (cx, cy, R, r) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${(cx + k * Math.cos(a)).toFixed(2)} ${(cy + k * Math.sin(a)).toFixed(2)} `;
  }
  return d + 'Z';
};
const arrowHead = (x, y, ang, s = 4, color = INK) => {
  const a = (ang * Math.PI) / 180, p = (da) => `${(x - s * Math.cos(a + da)).toFixed(2)} ${(y - s * Math.sin(a + da)).toFixed(2)}`;
  return stroke(`M${p(0.6)} L${x} ${y} L${p(-0.6)}`, color, 2.2);
};
// a claw hanging from the top bar: trolley, rope (wavy if `stretch`), head and prongs
const claw = (x, headY, color = '#ff5d5d', stretch = false) =>
  rect(x - 7, 8, 14, 5, '#ffcf2e', 1.5) +
  (stretch ? stroke(`M${x} 13 q3 2 0 4 t0 4 t0 4 t0 ${headY - 25}`, INK, 1.6) : stroke(`M${x} 13 V${headY}`, INK, 1.6)) +
  rect(x - 7, headY, 14, 6, color, 3) +
  stroke(`M${x - 5} ${headY + 6} q-4 5 -1 10`, INK, 2.6) + stroke(`M${x + 5} ${headY + 6} q4 5 1 10`, INK, 2.6);
const topBar = (y = 6) => rect(2.5, y, 59, 4, '#ff9d2e', 1);

const tile = (bg, inner) => `<svg class="lvart" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="12" fill="${bg}"/>${inner}<rect x="1.25" y="1.25" width="61.5" height="61.5" rx="10.75" fill="none" ${ink(2.5)}/></svg>`;

// ---------- the levels ----------

const LEVEL_ART = {
  // Training Grounds: three wooden blocks and a flag on top
  1: () => tile('#bfe8ff',
    dot(52, 12, 5, '#ffe066') + bottom(48, GRASS) + pad(12, 44, 40) +
    block(19, 32, 12, 12, 'wood') + block(32, 32, 12, 12, 'wood') + block(25.5, 20, 12, 12, 'wood') +
    stroke('M31.5 20 V7', INK, 2) + shape('M31.5 7 h11 l-3 3.5 l3 3.5 h-11 Z', '#ff5d5d')),
  // Windy Heights: gusts blowing past a leaning stone tower
  2: () => tile('#93cdfa',
    bottom(50, GRASS) + pad(16, 46, 32) +
    block(22, 35, 20, 11, 'stone') + block(25, 24, 14, 11, 'stone', 'rotate(4 32 30)') + block(27, 13, 11, 11, 'stone', 'rotate(9 32 19)') +
    stroke('M4 15 H18 a4 4 0 1 0 -4 -4', '#fff', 2.6) + stroke('M3 25 H14', '#fff', 2.6) + stroke('M44 30 H58 a4 4 0 1 1 -4 4', '#fff', 2.6) + stroke('M48 20 H60', '#fff', 2.6)),
  // Soft Ground: a block sinking into wobbly pink jelly
  3: () => tile('#ffe3f1',
    bottom(52, GRASS) + block(25, 30, 14, 14, 'foam', 'rotate(-6 32 37)') +
    shape('M6 52 C6 40 14 43 22 41 C30 39 34 43 42 41 C50 39 58 41 58 52 Z', '#ff8fc0') +
    fill('M14 46 q6 -3 12 -1', 'none') + stroke('M13 46.5 q5 -3 10 -1.5', 'rgba(255,255,255,0.75)', 2) +
    stroke('M20 22 q2 -2 4 0 t4 0', MD('candy'), 1.6) + stroke('M36 20 q2 -2 4 0 t4 0', MD('candy'), 1.6)),
  // Rotating Platform: a tower on a base rocking on its pivot
  4: () => tile('#ffeccc',
    bottom(52, GRASS) + shape('M26 52 L32 41 L38 52 Z', '#7c808c') +
    `<g transform="rotate(-11 32 40)">${pad(10, 38, 44)}${block(22, 26, 10, 12, 'rubber')}${block(33, 26, 10, 12, 'rubber')}${block(26, 14, 12, 12, 'metal')}</g>` +
    stroke('M7 30 q-2 -9 6 -13', INK, 2.2) + arrowHead(13, 17, -40) + stroke('M57 30 q2 -9 -6 -13', INK, 2.2) + arrowHead(51, 17, 220)),
  // Magnetic Blocks: red N and blue S pulling together
  5: () => tile('#eceeff',
    bottom(50, GRASS) + pad(8, 46, 48) +
    rect(10, 30, 16, 16, M('magN'), 1.8) + text(18, 42.5, 'N', 13) + rect(38, 30, 16, 16, M('magS'), 1.8) + text(46, 42.5, 'S', 13) +
    stroke('M18 26 C18 12 46 12 46 26', '#7c6bd9', 2, ' stroke-dasharray="3 3"') + stroke('M24 24 C26 17 38 17 40 24', '#7c6bd9', 2, ' stroke-dasharray="3 3"') +
    stroke('M28 38 h3', INK, 2.2) + arrowHead(31.5, 38, 0, 3) + stroke('M36 38 h-3', INK, 2.2) + arrowHead(32.5, 38, 180, 3)),
  // Lava Rising: a stone tower standing in rising lava, a hover boat beside it
  6: () => tile('#ffd8ad',
    block(24, 8, 16, 11, 'stone') + block(22, 19, 20, 12, 'stone') + block(24, 31, 16, 12, 'stone') +
    bottom(40, M('meteor'), 'M0 40 Q8 36 16 40 T32 40 T48 40 T64 40') +
    dot(12, 50, 2.5, '#ffc93c') + dot(48, 54, 2, '#ffc93c') + dot(36, 48, 1.6, '#ffc93c') +
    block(8, 27, 7, 7, 'stone') + `<path d="M19 34 H4 L1.5 31.5 L4.5 39 H17 Z" fill="#4a9dff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>` + dot(7, 41, 1.7, '#8ff4ff') + dot(14, 41, 1.7, '#8ff4ff')),
  // Dual Gravity Zones: normal on the left, floaty space on the right
  7: () => tile('#bfe6ff',
    fill('M32 0 H52 A12 12 0 0 1 64 12 V52 A12 12 0 0 1 52 64 H32 Z', '#3b2f73') +
    dot(40, 10, 1, '#fff') + dot(58, 30, 1, '#fff') + dot(44, 24, 0.8, '#fff') + dot(56, 8, 0.8, '#fff') +
    circle(52, 17, 6, '#ffb36b') + `<ellipse cx="52" cy="17" rx="10" ry="3" fill="none" ${ink(1.8)} transform="rotate(-18 52 17)"/>` +
    bottom(50, GRASS) + stroke('M32 4 V60', INK, 1.6, ' stroke-dasharray="3 3"') +
    block(10, 36, 14, 14, 'wood') + block(39, 30, 13, 13, 'wood', 'rotate(14 45 36)') +
    stroke('M45 46 v3', '#fff', 1.8) + stroke('M41 47 v2', '#fff', 1.8) + stroke('M49 47 v2', '#fff', 1.8)),
  // Moving Target Line: the finish line drifting up and down a shaded band
  8: () => tile('#d6f1ff',
    fill('M3 14 H61 V30 H3 Z', 'rgba(30,21,51,0.13)') + bottom(52, GRASS) + pad(14, 48, 36) +
    block(20, 36, 12, 12, 'clay') + block(32, 36, 12, 12, 'clay') + block(26, 24, 12, 12, 'clay') +
    stroke('M4 22 H60', INK, 2.2, ' stroke-dasharray="4 3"') + rect(6, 15, 6, 5, '#fff', 0.5) + rect(6, 15, 3, 2.5, INK, 0) +
    stroke('M54 9 V35', INK, 2.2) + arrowHead(54, 8.5, -90) + arrowHead(54, 35.5, 90)),
  // Unstable Claws: a claw on a stretchy rope dropping its block
  9: () => tile('#fff0c7',
    topBar() + claw(30, 26, '#ff5d5d', true) +
    block(23, 45, 13, 13, 'wood', 'rotate(22 29 51)') + stroke('M18 40 v4', INK, 1.6) + stroke('M42 41 v4', INK, 1.6) +
    shape('M46 18 l4 3 l-3 2 l5 4', 'none', 2.2) + shape('M12 20 l-4 3 l3 2 l-5 4', 'none', 2.2) +
    shape('M50 40 L58 54 H42 Z', '#ffc93c', 1.8) + stroke('M50 45 v4', INK, 2) + dot(50, 51.5, 1.1, INK)),
  // Final Challenge: a trophy on a stone tower rising out of the lava
  10: () => tile('#ffe9a8',
    sparkle(12, 12, 4) + sparkle(52, 10, 3) + sparkle(54, 26, 2.5) +
    block(24, 34, 16, 12, 'stone') +
    shape('M20 10 h24 v6 a12 12 0 0 1 -24 0 Z', M('gold')) + shape('M20 12 h-4 a5 5 0 0 0 5 8', 'none', 2.2) + shape('M44 12 h4 a5 5 0 0 1 -5 8', 'none', 2.2) +
    rect(29.5, 27, 5, 4, M('gold'), 0.8) + rect(25, 30.5, 14, 3.5, MD('gold'), 1) + fill(star5(32, 15.5, 3.6, 1.6), '#fff8d6') +
    bottom(46, M('meteor'), 'M0 46 Q8 43 16 46 T32 46 T48 46 T64 46') + dot(14, 54, 2, '#ffc93c') + dot(46, 56, 1.6, '#ffc93c')),
  // Frozen Lake: an ice cube sliding on shiny ice, snow falling
  11: () => tile('#dff4ff',
    bottom(44, M('ice')) + stroke('M8 52 l10 -4', '#fff', 2) + stroke('M40 56 l12 -5', '#fff', 2) + stroke('M28 50 l6 -2', '#fff', 1.6) +
    rect(26, 26, 18, 18, 'rgba(191,239,255,0.9)', 2) + stroke('M29.5 29.5 h8', '#fff', 2) + stroke('M29.5 29.5 v5', '#fff', 2) +
    stroke('M8 30 h10', INK, 1.8) + stroke('M12 36 h10', INK, 1.8) +
    `<g ${ink(1.6)} fill="none"><path d="M12 8 v8 M8 12 h8 M9.2 9.2 l5.6 5.6 M14.8 9.2 l-5.6 5.6"/><path d="M50 14 v6 M47 17 h6"/><path d="M38 6 v4 M36 8 h4"/></g>`),
  // Hillside: a tower on a leveller on the slope, a ball rolling away
  12: () => tile('#cdeeff',
    fill('M0 54 L64 30 V52 A12 12 0 0 1 52 64 H12 A12 12 0 0 1 0 52 Z', GRASS) + stroke('M0 54 L64 30', INK, 2) +
    shape('M26 44.25 L42 38.25 V44 H26 Z', M('stone'), 2) +
    block(28, 32, 12, 12, 'wood', 'translate(0 -0.2)') + block(29, 20, 10, 12, 'wood') +
    circle(12, 46, 4.5, M('rubber')) + stroke('M19 41 h5', INK, 1.6) + stroke('M20 46 h4', INK, 1.6) + dot(54, 12, 5, '#ffe066')),
  // Conveyor Belt: a crate riding the belt
  13: () => tile('#e6e1f5',
    bottom(54, '#b8b2cc') +
    rect(5, 38, 54, 10, '#4a4660', 5) + circle(10, 43, 3, M('stone'), 1.6) + circle(32, 43, 3, M('stone'), 1.6) + circle(54, 43, 3, M('stone'), 1.6) +
    stroke('M16 41 l3 2 l-3 2', '#ffc21a', 1.8) + stroke('M39 41 l3 2 l-3 2', '#ffc21a', 1.8) +
    rect(21, 21, 17, 17, M('wood'), 1.5) + rect(23.5, 23.5, 12, 12, 'none', 0.5) + stroke('M24 24 L35 35', MD('wood'), 2) +
    stroke('M8 28 h8', INK, 1.8) + stroke('M10 33 h7', INK, 1.8) + stroke('M44 18 H58', INK, 2.2) + arrowHead(58.5, 18, 0)),
  // Earthquake: the ground cracking, the tower shaking
  14: () => tile('#f6e6c9',
    bottom(46, '#c99a62') + stroke('M0 46 H64', INK, 2) + fill('M28 46 l4 6 l-3 4 l5 8 h-2 l-6 -8 l3 -4 l-3 -6 Z', INK) +
    stroke('M6 52 l6 2', MD('wood'), 1.8) + stroke('M46 54 l8 -2', MD('wood'), 1.8) +
    block(20, 34, 11, 12, 'stone', 'rotate(-4 25 40)') + block(33, 34, 11, 12, 'stone', 'rotate(3 38 40)') + block(25, 21, 13, 13, 'stone', 'rotate(-6 31 27)') +
    stroke('M14 22 q-3 4 0 8', INK, 2) + stroke('M9 20 q-4 6 0 12', INK, 2) + stroke('M50 22 q3 4 0 8', INK, 2) + stroke('M55 20 q4 6 0 12', INK, 2)),
  // Double Trouble: two rooftops, a tower on each, one finish line over both
  15: () => tile('#cde7ff',
    rect(4, 38, 22, 30, '#b9a6e8', 2) + rect(38, 38, 22, 30, '#ffb3c7', 2) +
    rect(8, 44, 5, 5, '#fff7c8', 0.8) + rect(17, 44, 5, 5, '#fff7c8', 0.8) + rect(42, 44, 5, 5, '#fff7c8', 0.8) + rect(51, 44, 5, 5, '#fff7c8', 0.8) +
    block(9, 27, 12, 11, 'wood') + block(10, 17, 10, 10, 'wood') + block(43, 27, 12, 11, 'clay') + block(44, 17, 10, 10, 'clay') +
    stroke('M3 12 H61', INK, 2.2, ' stroke-dasharray="4 3"')),
  // Meteor Shower: a fireball heading for its target
  16: () => tile('#ffd9b8',
    bottom(50, GRASS) + `<ellipse cx="40" cy="50" rx="10" ry="3" fill="none" stroke="#e03a3a" stroke-width="2.2" stroke-dasharray="3 2"/>` +
    block(8, 34, 12, 12, 'stone') + block(9, 24, 10, 10, 'stone') + pad(5, 46, 18) +
    fill('M58 4 L46 20 L38 14 Z', '#ffc93c') + fill('M56 6 L45 18 L41 15 Z', '#fff1a8') + circle(41, 21, 6, M('meteor')) + dot(39, 19, 1.6, '#ffc93c')),
  // Bridge the Gap: a bridge over the chasm, a tower in the middle
  17: () => tile('#cfe9ff',
    fill('M18 40 H46 V64 H18 Z', '#2a2440') +
    fill('M0 40 H18 V64 H12 A12 12 0 0 1 0 52 Z', '#c99a62') + fill('M0 40 H18 V44 H0 Z', GRASS) + stroke('M0 40 H18 V64', INK, 2) +
    fill('M46 40 H64 V52 A12 12 0 0 1 52 64 H46 Z', '#c99a62') + fill('M46 40 H64 V44 H46 Z', GRASS) + stroke('M64 40 H46 V64', INK, 2) +
    rect(10, 36, 44, 4, M('metal'), 1.2) + block(26, 24, 12, 12, 'wood') + block(27.5, 13, 9, 11, 'wood')),
  // Lights Out: night, the moon, a claw's lamp and glowing blocks
  18: () => tile(NIGHT,
    shape('M52 6 a8 8 0 1 0 6 13 a6.5 6.5 0 1 1 -6 -13 Z', '#ffe066', 1.6) +
    dot(10, 10, 1, '#fff') + dot(24, 6, 0.8, '#fff') + dot(40, 12, 1, '#fff') + dot(16, 22, 0.8, '#fff') +
    fill('M24 18 L40 18 L48 46 L16 46 Z', 'rgba(255,230,120,0.22)') + rect(25, 11, 14, 7, '#ff5d5d', 3) + dot(32, 18, 2, '#fff6b0') +
    bottom(50, '#2f5d3a') + dot(32, 40, 13, 'rgba(166,255,92,0.18)') +
    rect(22, 38, 10, 10, M('glow'), 1.5) + rect(33, 38, 10, 10, M('glow'), 1.5) + rect(27.5, 28, 10, 10, M('glow'), 1.5)),
  // Mixed-Up Claws: left is right, up is down
  19: () => tile('#f1e4ff',
    topBar() + claw(32, 22, '#a46bff') +
    stroke('M10 46 C14 54 26 56 30 50', '#ff5d8f', 2.6) + arrowHead(30, 50, -40, 4, '#ff5d8f') +
    stroke('M54 46 C50 54 38 56 34 50', '#3d8bff', 2.6) + arrowHead(34, 50, 220, 4, '#3d8bff') +
    stroke('M10 30 v-6', INK, 2.2) + arrowHead(10, 23.5, -90, 3) + stroke('M10 34 v6', INK, 2.2) + arrowHead(10, 40.5, 90, 3) +
    stroke('M54 24 v6', INK, 2.2) + arrowHead(54, 30.5, 90, 3) + stroke('M54 40 v-6', INK, 2.2) + arrowHead(54, 33.5, -90, 3)),
  // Grand Finale: a crown, under the night sky, a meteor going by
  20: () => tile(NIGHT,
    dot(8, 14, 1, '#fff') + dot(20, 8, 0.8, '#fff') + dot(56, 34, 1, '#fff') + fill('M60 4 L50 14 L46 11 Z', '#ffc93c') + circle(47, 14, 3, M('meteor'), 1.6) +
    bottom(52, '#2f5d3a') + block(20, 42, 24, 10, 'stone') +
    shape('M14 40 L11 20 L22 29 L32 16 L42 29 L53 20 L50 40 Z', M('gold')) + rect(14, 36, 36, 6, MD('gold'), 1.5) +
    circle(32, 30, 3, '#ff5a5a', 1.6) + circle(22, 33, 2.2, '#4f8dff', 1.4) + circle(42, 33, 2.2, '#2fd27a', 1.4) +
    sparkle(9, 28, 3, '#ffe066') + sparkle(56, 22, 3, '#ffe066')),
  // Odd Shapes: a cup with a ball in it, an upside-down roof holding a log, a star on top
  21: () => tile('#e7ddff',
    bottom(54, GRASS) + pad(14, 50, 36) +
    shape('M18 36 h6 v8 h16 v-8 h6 v14 h-28 Z', M('wood')) + circle(32, 40, 4, M('rubber')) +
    shape('M14 24 h36 l-18 12 Z', M('clay')) + circle(32, 22, 5, M('wood')) + `<circle cx="32" cy="22" r="2.4" fill="none" stroke="${MD('wood')}" stroke-width="1.4"/>` +
    shape(star5(32, 9.5, 8, 3.6), M('foam'), 2, 'rotate(8 32 10)') +
    shape('M52 36 L60 50 H44 Z', M('stone'), 2) + shape('M6 50 L6 40 L14 50 Z', M('wood'), 2)),
  // Endless Remix: two dice in the air
  remix: () => tile('#ffdff1',
    sparkle(10, 12, 4, '#ffffff') + sparkle(54, 50, 4, '#ffffff') + sparkle(54, 12, 2.5, '#ffffff') +
    `<g transform="rotate(-14 22 36)">${rect(10, 24, 24, 24, '#fff', 5)}${dot(16.5, 30.5, 2.4, INK)}${dot(22, 36, 2.4, INK)}${dot(27.5, 41.5, 2.4, INK)}</g>` +
    `<g transform="rotate(16 44 26)">${rect(33, 15, 22, 22, '#a46bff', 5)}${dot(39, 21, 2.2, '#fff')}${dot(49, 21, 2.2, '#fff')}${dot(39, 31, 2.2, '#fff')}${dot(49, 31, 2.2, '#fff')}${dot(44, 26, 2.2, '#fff')}</g>`),
};

// a level's picture ('remix' for the Endless Remix)
export function levelArt(id) {
  const f = LEVEL_ART[id];
  return f ? f() : LEVEL_ART.remix();
}

// ---------- the mechanics, and a few more small icons ----------

const icon = (inner, cls = 'modic') => `<svg class="${cls}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
const MOD_ART = {
  wind: () => stroke('M3 9 H14 a3 3 0 1 0 -3 -3', '#3d7be0', 2.4) + stroke('M3 14 H17 a3 3 0 1 1 -3 3', '#3d7be0', 2.4) + stroke('M3 19 H9', '#3d7be0', 2.4),
  soft: () => shape('M3 20 C3 10 21 10 21 20 Z', '#ff8fc0') + stroke('M7 16 q3 -2 6 -1', '#fff', 1.6) + stroke('M8 6 q2 -2 4 0 t4 0', MD('candy'), 1.6),
  tilt: () => shape('M9 21 L12 15 L15 21 Z', '#7c808c', 1.6) + rect(3, 10, 18, 3.5, PAD, 1, 'rotate(-14 12 12)') + rect(8, 4, 6, 6, M('rubber'), 1, 'rotate(-14 12 12)'),
  magnets: () => shape('M5 4 V12 a7 7 0 0 0 14 0 V4 H15 V12 a3 3 0 0 1 -6 0 V4 Z', M('magnet'), 1.8) + rect(5, 4, 4, 3, '#e8eef5', 0.5) + rect(15, 4, 4, 3, '#e8eef5', 0.5),
  lava: () => shape('M12 3 C16 9 19 12 19 15 a7 7 0 0 1 -14 0 C5 12 8 9 12 3 Z', M('meteor'), 1.8) + fill('M12 11 C14 14 15.5 15 15.5 16.5 a3.5 3.5 0 0 1 -7 0 C8.5 15 10 14 12 11 Z', '#ffc93c'),
  gravity: () => circle(12, 12, 6, '#ffb36b', 1.8) + `<ellipse cx="12" cy="12" rx="10.5" ry="3.2" fill="none" ${ink(1.6)} transform="rotate(-20 12 12)"/>`,
  moveLine: () => stroke('M2 12 H22', INK, 1.8, ' stroke-dasharray="3 2"') + shape('M12 2 L16.5 7 H13.5 V17 H16.5 L12 22 L7.5 17 H10.5 V7 H7.5 Z', '#7dff9e', 1.6),
  unstable: () => shape('M12 3 L22 20 H2 Z', '#ffc93c', 1.8) + stroke('M12 9 V14', INK, 2.2) + dot(12, 17, 1.2, INK),
  fragile: () => shape('M7 4 H17 L21 9 L12 21 L3 9 Z', M('glass'), 1.8) + stroke('M3 9 H21 M9.5 4 L8 9 L12 21 M14.5 4 L16 9 L12 21', INK, 1.1),
  ice: () => `<g ${ink(1.8)} fill="none"><path d="M12 2 V22 M3.3 7 L20.7 17 M3.3 17 L20.7 7"/></g>` + `<g stroke="#5fb8e0" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M9.5 4 L12 6.5 L14.5 4 M9.5 20 L12 17.5 L14.5 20"/></g>`,
  hill: () => shape('M2 20 L22 8 V20 Z', GRASS, 1.8) + rect(10, 7, 6, 6, M('wood'), 1, 'rotate(-31 13 13)'),
  conveyor: () => rect(2, 12, 20, 8, '#4a4660', 4) + circle(6, 16, 1.8, M('stone'), 1.2) + circle(18, 16, 1.8, M('stone'), 1.2) + rect(8, 4, 8, 8, M('wood'), 1) + stroke('M10.5 16 l2 0', '#ffc21a', 1.6),
  quake: () => stroke('M2 13 L5 13 L7 7 L10 19 L13 5 L16 17 L18 11 L22 11', '#e0674b', 2.2),
  twin: () => rect(3, 9, 7, 13, '#b9a6e8', 1) + rect(14, 5, 7, 17, '#ffb3c7', 1) + stroke('M1 4 H23', INK, 1.4, ' stroke-dasharray="2 1.5"'),
  meteors: () => fill('M22 2 L12 13 L9 9 Z', '#ffc93c') + circle(9, 14, 5, M('meteor'), 1.8),
  bridge: () => shape('M2 12 H22 V16 H19 a7 7 0 0 0 -14 0 H2 Z', M('metal'), 1.8),
  dark: () => shape('M15 3 a9 9 0 1 0 6 15 a7 7 0 1 1 -6 -15 Z', '#ffe066', 1.8),
  mixup: () => stroke('M3 7 H8 L16 17 H20', INK, 2.2) + stroke('M3 17 H8 L16 7 H20', INK, 2.2) + stroke('M18 4 L21 7 L18 10', INK, 2) + stroke('M18 14 L21 17 L18 20', INK, 2),
  odd: () => shape(star5(12, 12.5, 10, 4.4), M('foam'), 1.8),
  // (no mechanics: just building)
  build: () => rect(3, 12, 9, 9, M('wood'), 1) + rect(12, 12, 9, 9, M('wood'), 1) + rect(7.5, 3, 9, 9, M('wood'), 1),
  // a quake on its way
  warn: () => MOD_ART.unstable(),
};
export function modIcon(key) {
  const f = MOD_ART[key];
  return f ? icon(f()) : '';
}

// a padlock, for levels not open yet
export const lockIcon = () => icon(shape('M8 11 V8 a4 4 0 0 1 8 0 V11', 'none', 2.2) + rect(5, 11, 14, 10, '#ffc93c', 2) + dot(12, 15.5, 1.6, INK) + stroke('M12 16 V18.5', INK, 1.6), 'lockic');

// ---------- the logo: four toy blocks (one still in the claw) and a name plate ----------

const logoBlock = (ch, x, y, face, side, turn, i) => `<g class="lt" style="--i:${i}"><g transform="translate(${x} ${y}) rotate(${turn})">` +
  `<rect x="-66" y="-50" width="132" height="132" rx="20" fill="${side}" ${ink(10)}/><rect x="-66" y="-66" width="132" height="132" rx="20" fill="${face}" ${ink(10)}/>` +
  `<path d="M-46 -50 H20" stroke="rgba(255,255,255,0.65)" stroke-width="9" stroke-linecap="round"/>` +
  `<text y="43" font-size="124" font-weight="800" text-anchor="middle" font-family="'Baloo 2', 'Arial Rounded MT Bold', Arial, sans-serif" fill="#fff" ${ink(15)} paint-order="stroke">${ch}</text></g></g>`;
export const logoArt = () => `<svg class="logo-art" viewBox="0 0 640 326" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Claw Inc.">` +
  logoBlock('C', 84, 176, '#ff5d6c', '#c93549', -5, 0) + logoBlock('L', 226, 182, '#ffc928', '#d99400', 3, 1) + logoBlock('A', 368, 176, '#4a9dff', '#2468c4', -2, 2) +
  `<g class="lt" style="--i:3"><g class="swing"><path d="M524 0 V52" stroke="${INK}" stroke-width="9"/>` +
  logoBlock('W', 524, 154, '#3fd07f', '#1f9155', 5, 0).replace('class="lt" ', '') +
  `<path d="M482 62 C446 70 440 112 446 158 l17 9 M566 62 C602 70 608 112 602 158 l-17 9" fill="none" ${ink(24)}/><path d="M482 62 C446 70 440 112 446 158 l17 9 M566 62 C602 70 608 112 602 158 l-17 9" fill="none" stroke="#dfe5ef" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<rect x="474" y="38" width="100" height="36" rx="15" fill="#ff9d2e" ${ink(9)}/></g></g>` +
  `<g class="lt" style="--i:5"><g transform="translate(318 285) rotate(-2)"><rect x="-112" y="-34" width="224" height="70" rx="18" fill="${INK}"/><rect x="-104" y="-34" width="208" height="58" rx="14" fill="#fffaf0" ${ink(8)}/>` +
  `${dot(-86, -5, 6, INK)}${dot(86, -5, 6, INK)}<text y="14" font-size="54" font-weight="800" letter-spacing="10" text-anchor="middle" font-family="'Baloo 2', 'Arial Rounded MT Bold', Arial, sans-serif" fill="${INK}">INC.</text></g></g></svg>`;

// ---------- a small daylight scene, standing on the bottom of its box: behind the phone's join screen and while loading ----------

export const sceneArt = () => {
  // the skyline, pale with distance: [x, width, height, colour, roof (1 pointed, 2 round, 0 flat)]
  const city = [[-10, 62, 190, '#b9a8e8', 0], [58, 50, 238, '#9cc4f2', 1], [114, 66, 170, '#f3b3c6', 2], [186, 54, 262, '#a9d8cf', 0], [246, 72, 204, '#b9a8e8', 1], [324, 52, 300, '#9cc4f2', 2], [382, 64, 184, '#f6cfa4', 0], [452, 56, 252, '#a9d8cf', 1], [514, 70, 214, '#f3b3c6', 0], [590, 52, 282, '#b9a8e8', 1], [648, 66, 178, '#9cc4f2', 2], [720, 90, 230, '#f6cfa4', 0]];
  const L = 2.5, base = 470;
  const towers = city.map(([x, w, h, c, roof]) => {
    let lights = '';
    for (let y = base - h + 16; y < base - 60; y += 24) for (let k = 0; k < Math.floor((w - 12) / 16); k++) lights += `M${x + 10 + k * 16} ${y}h7v10h-7z`;
    const top = roof === 1 ? shape(`M${x + 6} ${base - h} L${x + w / 2} ${base - h - 40} L${x + w - 6} ${base - h} Z`, c, L) : roof === 2 ? shape(`M${x + 10} ${base - h} a${w / 2 - 10} ${w / 2 - 10} 0 0 1 ${w - 20} 0 Z`, c, L) : '';
    return top + rect(x, base - h, w, h, c, 3).replace(/stroke-width="[^"]*"/, `stroke-width="${L}"`) + fill(lights, 'rgba(255,255,255,0.7)');
  }).join('');
  const tree = (x, y, k, c = '#4fb562') => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-5, -30, 10, 32, '#a0612e', 2)}${shape('M-34 -44 a24 24 0 0 1 14 -40 a26 26 0 0 1 44 4 a22 22 0 0 1 10 38 a20 20 0 0 1 -22 14 h-26 a18 18 0 0 1 -20 -16 Z', c, 3)}</g>`;
  const pine = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-4, -16, 8, 18, '#a0612e', 1)}${shape('M-30 -14 L-14 -44 H-22 L-8 -72 H-14 L0 -102 L14 -72 H8 L22 -44 H14 L30 -14 Z', '#37a06b', 3)}</g>`;
  let fence = stroke('M0 566 H800 M0 582 H800', '#fff3dc', 7);
  for (let x = 14; x < 800; x += 46) fence += rect(x, 552, 11, 44, '#fff3dc', 3);
  return `<svg class="scene" viewBox="0 0 800 660" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    fill('M-40 330 a70 70 0 0 1 120 -50 a90 90 0 0 1 160 -20 a80 80 0 0 1 140 10 a96 96 0 0 1 170 -10 a80 80 0 0 1 140 20 a74 74 0 0 1 150 60 V480 H-40 Z', '#e6f5ff') +
    `<g opacity="0.62">${towers}</g>` +
    fill('M0 446 Q200 392 420 440 T800 418 V660 H0 Z', '#b5e59b') + [[60, 452, 0.8], [250, 436, 0.7], [560, 448, 0.75], [742, 440, 0.85]].map((t) => tree(...t, '#6fcb7c')).join('') + pine(160, 446, 0.8) + pine(470, 456, 0.75) + pine(650, 444, 0.85) +
    fill('M0 520 Q240 476 480 512 T800 496 V660 H0 Z', '#97d97c') + tree(110, 536, 1.05) + pine(30, 540, 1.05) + tree(700, 528, 1.1) + pine(776, 536, 1.1) + pine(610, 530, 0.95) + fence +
    fill('M0 596 H800 V660 H0 Z', '#7fce5f') + stroke('M0 597 H800', INK, 4) + '</svg>';
};

// ---------- a Claw Inc. helicopter, its nose to the right: it marks the current level in the level select ----------

// (ropes: with two of them hanging down, to hold on to the level's picture)
export const heliArt = (ropes = false) => `<svg class="heli-art" viewBox="0 0 100 ${ropes ? 66 : 54}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
  (ropes ? `<path d="M42 46 L30 64 M66 46 L78 64" fill="none" ${ink(3)}/>${dot(30, 63, 2.6, '#ff9d2e')}${dot(78, 63, 2.6, '#ff9d2e')}` : '') +
  `<path d="M40 48 H72 M46 40 V48 M64 40 V48" fill="none" ${ink(3)}/>` +
  shape('M42 22 L10 20 L9 25 L42 35 Z', '#ffc928', 2.6) + shape('M5 9 L12 9 L16 24 L8 25 Z', '#ff9d2e', 2.6) + rect(43, 10, 22, 9, '#5a5470', 2) + rect(52, 5, 4, 7, '#5a5470', 0.5) +
  `<ellipse cx="55" cy="28" rx="24" ry="14.5" fill="#ffc928" ${ink(3)}/>` + shape('M61 15.4 C72 17 78.6 23 78.4 29.4 C73 33.6 65 34 60 32.4 Z', '#bfe8ff', 2.4) + stroke('M65 19 q6 2 8 6', 'rgba(255,255,255,0.9)', 2.4) +
  `<rect x="35" y="24.5" width="22" height="10" rx="2" fill="${INK}"/><text x="46" y="32.2" font-size="8" font-weight="800" text-anchor="middle" font-family="'Baloo 2', 'Arial Rounded MT Bold', Arial, sans-serif" fill="#fff">CLAW</text>` +
  `<g class="tail-rotor"><circle cx="9" cy="17" r="7" fill="rgba(255,255,255,0.45)"/><path d="M9 10.5 V23.5" fill="none" ${ink(2.4)}/></g>` +
  `<g class="rotor"><ellipse cx="54" cy="5" rx="38" ry="3.4" fill="rgba(255,255,255,0.5)"/><path d="M17 5 H91" fill="none" ${ink(3.4)}/></g>${dot(54, 4.6, 3, '#ff9d2e')}</svg>`;

// ---------- the menus' icons ----------

const UI_ART = {
  play: () => shape('M7 4 L20 12 L7 20 Z', '#fff', 2.2),
  pause: () => rect(5, 4, 5, 16, '#fff', 1.5) + rect(14, 4, 5, 16, '#fff', 1.5),
  levels: () => rect(2.5, 15, 6.5, 6.5, '#ff8f6b', 1.2) + rect(8.8, 10, 6.5, 11.5, '#ffd34d', 1.2) + rect(15.2, 5, 6.5, 16.5, '#6fd58f', 1.2),
  vs: () => rect(2.5, 6, 7, 15.5, '#ff5d6c', 1.2) + rect(14.5, 10, 7, 11.5, '#4a9dff', 1.2) + stroke('M12 3 V21.5', INK, 2.2),
  trophy: () => stroke('M6 5 H3 a4 4 0 0 0 4 6 M18 5 H21 a4 4 0 0 1 -4 6', INK, 2) + shape('M6 3 H18 V9 a6 6 0 0 1 -12 0 Z', '#ffc928', 2) + rect(10.5, 14.5, 3, 3.5, '#ffc928', 0.5) + rect(7, 18, 10, 3.5, '#d99400', 1),
  help: () => circle(12, 12, 9.5, '#8fd0ff', 2) + stroke('M9 9.5 a3 3 0 1 1 4.6 2.6 q-1.6 1 -1.6 2.4', INK, 2.4) + dot(12, 17.6, 1.5, INK),
  gear: () => `<g ${ink(2)} fill="#c9ced9"><path d="${Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2 - Math.PI / 32, R = Math.floor(i / 2) % 2 ? 7.6 : 10.4; return `${i ? 'L' : 'M'}${(12 + R * Math.cos(a)).toFixed(1)} ${(12 + R * Math.sin(a)).toFixed(1)}`; }).join(' ')} Z"/></g>` + circle(12, 12, 3.2, '#fff', 2),
  keys: () => rect(1.8, 6, 20.4, 13, '#fff', 2.5) + stroke('M5.5 10 h1.5 M10 10 h1.5 M14.5 10 h1.5 M18.4 10 h0.4 M5.5 13 h1 M10 13 h1.5 M14.5 13 h1.5 M18.4 13 h0.4 M7.5 16 H16.5', INK, 1.8),
  tv: () => rect(2, 4, 20, 13, '#5b5470', 2.4) + rect(4.4, 6.2, 15.2, 8.6, '#8fd0ff', 0.8) + rect(8, 19, 8, 2.4, '#5b5470', 1) + stroke('M12 17 V19', INK, 2.4),
  flag: () => stroke('M5 3 V21.5', INK, 2.6) + shape('M5 4 H19.5 L16 8.5 L19.5 13 H5 Z', '#2fd27a', 2),
  smash: () => shape('M12 1.5 L14.5 7 L20.5 4.5 L18.5 10.5 L23 13.5 L17.5 15.5 L18.5 21.5 L12.8 18 L8 22.5 L7.5 16.5 L1.5 15 L6 11 L3.5 5 L9.5 7 Z', '#ff9d2e', 2),
  medal: () => shape('M7 2 H17 L14.5 10 H9.5 Z', '#4a9dff', 1.8) + circle(12, 15, 6.3, '#ffc928', 2) + shape(star5(12, 15.2, 3.4, 1.5), '#fff', 1),
  phone: () => rect(6.5, 2, 11, 20, '#5b5470', 2.6) + rect(8.6, 5, 6.8, 12, '#8fd0ff', 0.6) + dot(12, 19.5, 1, '#fff'),
  restart: () => stroke('M19.5 12 a7.5 7.5 0 1 1 -2.6 -5.7', INK, 2.8) + shape('M13.5 6.8 L20.6 8 L20 1.6 Z', INK, 1),
  home: () => shape('M3 11.5 L12 3.5 L21 11.5 H18.5 V20.5 H5.5 V11.5 Z', '#ffd34d', 2) + rect(10, 14, 4, 6.5, '#a0612e', 0.6),
  screen: () => stroke('M3 9 V4 H8 M16 4 H21 V9 M21 15 V20 H16 M8 20 H3 V15', INK, 2.8),
  sound: () => shape('M3 9 H7 L12.5 4.5 V19.5 L7 15 H3 Z', '#fff', 2) + stroke('M15.5 9 q2 3 0 6 M18.5 6.5 q4 5.5 0 11', INK, 2),
  music: () => stroke('M9 17.5 V5 L19.5 3 V15.5', INK, 2.4) + `<ellipse cx="6.5" cy="17.7" rx="3.4" ry="2.7" fill="#ff8fc0" ${ink(2)}/><ellipse cx="17" cy="15.7" rx="3.4" ry="2.7" fill="#ff8fc0" ${ink(2)}/>`,
  back: () => stroke('M14.5 4.5 L7 12 L14.5 19.5', INK, 3.2),
  close: () => stroke('M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5', INK, 3.2),
};
export const uiIcon = (name) => icon(UI_ART[name](), 'uic');

// ---------- how to play, in four pictures (160 × 104) ----------

const G = '#8fd86b';
const picture = (inner, sky = '#bfe6ff') => `<svg class="howart" viewBox="0 0 160 104" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="104" rx="12" fill="${sky}"/>${inner}<rect x="1.5" y="1.5" width="157" height="101" rx="11" fill="none" ${ink(3)}/></svg>`;
const ground = fill('M0 84 H160 V92 A12 12 0 0 1 148 104 H12 A12 12 0 0 1 0 92 Z', G) + stroke('M0 84 H160', INK, 2.5);
const handset = (x, y, inner, t = '') => `<g transform="translate(${x} ${y}) ${t}">${rect(0, 0, 40, 70, '#4a4660', 7)}${rect(4, 7, 32, 52, '#fffaf0', 2)}${dot(20, 64.5, 2.2, '#fff')}${inner}</g>`;
const qr = (x, y, s) => { let d = ''; const bits = ['1110101', '1010011', '1110110', '0001010', '1101101', '0110010', '1011101']; bits.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') d += `M${x + i * s} ${y + j * s}h${s}v${s}h${-s}z`; })); return fill(d, INK); };
// a delivery truck: its back at x, its wheels on y
const truck = (x, y, c = '#ff5d6c') => rect(x + 40, y - 34, 18, 28, c, 3) + rect(x + 46, y - 30, 12, 11, '#bfe8ff', 1.5) + rect(x, y - 18, 42, 12, c, 2) + rect(x - 2, y - 24, 45, 7, '#fffaf0', 2) + [x + 9, x + 30, x + 49].map((q) => circle(q, y - 4, 5.5, '#4a4660', 2.5)).join('');
const bigClaw = (x, y, open = 0, color = '#ff5d6c') => stroke(`M${x} 0 V${y}`, INK, 3) + stroke(`M${x - 9} ${y + 10} q${-9 - open} 8 ${-4 - open} 19 l5 3 M${x + 9} ${y + 10} q${9 + open} 8 ${4 + open} 19 l-5 3`, INK, 4) + rect(x - 13, y, 26, 12, color, 5);
const HOW_ART = [
  () => picture(rect(12, 18, 74, 52, '#4a4660', 6) + rect(17, 23, 64, 42, '#fffaf0', 2) + qr(28, 26, 5.1) + rect(40, 70, 18, 6, '#4a4660', 1) + rect(30, 76, 38, 5, '#4a4660', 2) + handset(104, 20, qr(8, 16, 3.4), 'rotate(8)') + stroke('M99 46 h-8 M99 38 l-7 -3 M99 54 l-7 3', '#ff9d2e', 3), '#ffe3a8'),
  () => picture(ground + handset(14, 12, rect(8, 12, 24, 18, '#fff3c4', 3) + rect(13, 17, 14, 8, M('wood'), 1.5) + rect(8, 34, 24, 18, '#fff', 3) + rect(16, 37, 8, 12, M('stone'), 1.5)) + stroke('M64 40 H92', '#ff9d2e', 4) + arrowHead(93, 40, 0, 9, '#ff9d2e') + truck(96, 84) + rect(100, 40, 28, 20, M('wood'), 2.5) + stroke('M104 45 h16', 'rgba(255,255,255,0.6)', 2.5)),
  () => picture(ground + stroke('M22 50 h-10 M46 50 h10', '#ff9d2e', 4) + arrowHead(11, 50, 180, 8, '#ff9d2e') + arrowHead(57, 50, 0, 8, '#ff9d2e') + stroke('M34 38 v-10 M34 62 v10', '#ff9d2e', 4) + arrowHead(34, 27, -90, 8, '#ff9d2e') + arrowHead(34, 73, 90, 8, '#ff9d2e') + circle(34, 50, 9, '#fffaf0', 3) + truck(84, 88) + rect(90, 42, 28, 22, M('wood'), 2.5) + bigClaw(104, 24, 2)),
  () => picture(ground + rect(40, 78, 80, 7, PAD, 2) + stroke('M44 80 h72', '#ffc21a', 2) + rect(52, 62, 24, 16, M('stone'), 2) + rect(84, 62, 24, 16, M('stone'), 2) + rect(46, 52, 68, 10, M('metal'), 2) + rect(66, 32, 28, 20, M('wood'), 2) + rect(70, 14, 20, 18, M('rubber'), 2) + stroke('M8 24 H152', '#fff', 5) + stroke('M8 24 H152', INK, 2.5, ' stroke-dasharray="1 7"') + shape(star5(134, 46, 12, 5.2), '#ffc928', 2.2) + shape(star5(24, 48, 9, 4), '#ffc928', 2)),
];
export const howArt = (i) => HOW_ART[i]();

// an SVG as an image address (to draw it on a canvas)
export const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

// a won level: the helicopter flies from it to the next one (late: how long ago that began, in seconds)
export const tripArt = (from, to, late = 0) => `<div class="trip" style="--late:${-late.toFixed(2)}s"><span class="stop">${levelArt(from)}<i>✓</i></span><span class="way"></span><span class="stop next">${levelArt(to)}</span><span class="heli">${heliArt(true)}</span></div>`;
