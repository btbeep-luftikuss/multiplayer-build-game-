// Cartoon textures drawn on canvases (no image files). Each covers a 1 m × 1 m tile, since the
// piece geometry's texture coordinates are in metres.
import * as THREE from 'three';

const cache = new Map();

function canvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

// a small, repeatable random (so textures look the same every time)
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const shade = (hex, f) => {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l * f)));
  return '#' + c.getHexString();
};

function finish(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

const painters = {
  wood(g, S, color, r) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) {
      const y = (i + 0.5) * S / 9 + (r() - 0.5) * 8;
      g.strokeStyle = shade(color, 0.82 + r() * 0.08); g.lineWidth = 3 + r() * 4;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= S; x += 32) g.lineTo(x, y + Math.sin(x / 40 + i) * 4);
      g.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const x = r() * S, y = r() * S;
      g.strokeStyle = shade(color, 0.7); g.lineWidth = 3;
      g.beginPath(); g.ellipse(x, y, 14, 6, 0, 0, Math.PI * 2); g.stroke();
    }
  },
  stone(g, S, color, r) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = shade(color, 0.75 + r() * 0.5);
      g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 6, 0, Math.PI * 2); g.fill();
    }
  },
  metal(g, S, color, r) {
    const grad = g.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0, shade(color, 1.15)); grad.addColorStop(0.5, color); grad.addColorStop(1, shade(color, 0.85));
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
    g.globalAlpha = 0.25;
    for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? '#fff' : '#000'; g.fillRect(0, r() * S, S, 1); }
    g.globalAlpha = 1;
    g.fillStyle = shade(color, 0.6);
    for (const [x, y] of [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]]) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
  },
  girder(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.fillStyle = shade(color, 0.7);
    g.fillRect(0, 0, S, S * 0.12); g.fillRect(0, S * 0.88, S, S * 0.12);
    g.fillStyle = shade(color, 0.55);
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.17, 0, Math.PI * 2); g.fill();
  },
  rubber(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.ellipse(S * 0.3, S * 0.3, S * 0.18, S * 0.1, -0.5, 0, Math.PI * 2); g.fill();
  },
  foam(g, S, color, r) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = shade(color, 0.88 + r() * 0.05);
      g.beginPath(); g.arc(r() * S, r() * S, 3 + r() * 5, 0, Math.PI * 2); g.fill();
    }
  },
  ice(g, S, color, r) {
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, color); grad.addColorStop(1, shade(color, 0.85));
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 30, y - 20 - r() * 30); g.stroke(); }
  },
  glass(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(S * 0.15, S * 0.6); g.lineTo(S * 0.45, S * 0.2); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(S * 0.3, S * 0.75); g.lineTo(S * 0.55, S * 0.4); g.stroke();
  },
  clay(g, S, color, r) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.fillStyle = shade(color, 1.25);
    for (let i = 0; i < 4; i++) g.fillRect(0, i * S / 2 + S / 2 - 6, S, 6);
    for (let i = 0; i < 40; i++) { g.fillStyle = shade(color, 0.85 + r() * 0.3); g.fillRect(r() * S, r() * S, 4, 4); }
  },
  candy(g, S, color) {
    g.fillStyle = '#fff7fb'; g.fillRect(0, 0, S, S);
    g.fillStyle = color;
    for (let i = -4; i < 8; i++) {
      g.beginPath(); g.moveTo(i * S / 4, 0); g.lineTo(i * S / 4 + S / 8, 0); g.lineTo(i * S / 4 + S / 8 + S, S); g.lineTo(i * S / 4 + S, S); g.fill();
    }
  },
  gold(g, S, color) {
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#fff2b0'); grad.addColorStop(0.5, color); grad.addColorStop(1, shade(color, 0.8));
    g.fillStyle = grad; g.fillRect(0, 0, S, S);
  },
  goo(g, S, color, r) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 16, 0, Math.PI * 2); g.fill();
    }
  },
  magnet(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, S * 0.15, S, S * 0.12);
  },
  balloon(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
  },
  // twisted strands
  rope(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.strokeStyle = shade(color, 0.7); g.lineWidth = 7;
    for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * S / 8, 0); g.lineTo(i * S / 8 + S / 2, S); g.stroke(); }
  },
  crate(g, S, color) {
    g.fillStyle = color; g.fillRect(0, 0, S, S);
    g.strokeStyle = shade(color, 0.6); g.lineWidth = 10;
    g.strokeRect(10, 10, S - 20, S - 20);
    g.beginPath(); g.moveTo(14, 14); g.lineTo(S - 14, S - 14); g.stroke();
    g.lineWidth = 3;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(10, i * S / 4); g.lineTo(S - 10, i * S / 4); g.stroke(); }
  },
};

// a texture for a material (or a look such as 'crate')
export function materialTexture(kind, color) {
  const key = kind + color;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(256);
  (painters[kind] || (kind === 'magN' || kind === 'magS' || kind === 'iron' ? painters.metal : painters.rubber))(g, 256, color, rng(kind.length * 97 + 13));
  const t = finish(c, kind === 'crate' ? 1 / 1.4 : 1);
  cache.set(key, t);
  return t;
}

// hazard stripes (pad edges, the top bar)
export function stripesTexture(a = '#ffc21a', b = '#2a2a2a', n = 4) {
  const key = 'stripes' + a + b + n;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(128);
  g.fillStyle = a; g.fillRect(0, 0, 128, 128);
  g.fillStyle = b;
  for (let i = -n; i < n * 2; i++) {
    const w = 128 / n;
    g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w + w / 2, 0); g.lineTo(i * w + w / 2 + 128, 128); g.lineTo(i * w + 128, 128); g.fill();
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

export function checkerTexture() {
  if (cache.has('checker')) return cache.get('checker');
  const [c, g] = canvas(64);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#1d1d2b'; g.fillRect(i * 32, j * 32, 32, 32); }
  const t = finish(c);
  t.magFilter = THREE.NearestFilter;
  cache.set('checker', t);
  return t;
}

// the finish line: a row of round dots (one per 0.6 m tile)
// a dash, to repeat along a line
export function dashTexture() {
  if (cache.has('dash')) return cache.get('dash');
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1d1d2b'; g.lineWidth = 6;
  g.beginPath(); g.roundRect(14, 7, 88, 18, 9); g.stroke(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  cache.set('dash', t);
  return t;
}

export function dotsTexture() {
  if (cache.has('dots')) return cache.get('dots');
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#1d1d2b'; g.lineWidth = 7;
  g.beginPath(); g.arc(64, 32, 22, 0, Math.PI * 2); g.fill(); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  cache.set('dots', t);
  return t;
}

// the far backdrop: snowy mountains and a pastel city skyline, on a transparent sky
export function backdropTexture() {
  if (cache.has('backdrop')) return cache.get('backdrop');
  const W = 2048, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(21);
  // cartoon mountains: two ranges, each peak lit on the left and in shade on the right, with snow caps and
  // a soft ink outline (the city in front of them is a picture of its own: see scenery.js)
  g.lineJoin = 'round';
  const range = (base, hmin, hmax, step, lit, dark, ink, snow) => {
    const peaks = [];
    for (let x = -120; x < W + 240; x += step * (0.75 + r() * 0.6)) peaks.push([x, base - hmin - r() * (hmax - hmin), step * (0.55 + r() * 0.3)]);
    for (const [x, y, hw] of peaks) {
      const lx = x - hw, rx = x + hw * (0.9 + r() * 0.3);
      g.beginPath(); g.moveTo(lx, H); g.lineTo(lx + hw * 0.15, base); g.lineTo(x, y); g.lineTo(rx - hw * 0.1, base); g.lineTo(rx, H); g.closePath();
      g.fillStyle = lit; g.fill();
      g.save(); g.clip();
      g.fillStyle = dark;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + hw * 0.08, H); g.lineTo(rx + 20, H); g.lineTo(rx + 20, y); g.closePath(); g.fill();
      if (snow && base - y > 90) {
        const sy = y + (base - y) * 0.32;
        g.fillStyle = '#ffffff';
        g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x - hw * 0.4, sy);
        for (let k = 1; k <= 4; k++) g.lineTo(x - hw * 0.4 + (hw * 0.8 * k) / 4, sy + (k % 2 ? 10 : -4));
        g.closePath(); g.fill();
        g.fillStyle = '#dfe6ff';
        g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + hw * 0.08, sy + 6); g.lineTo(x + hw * 0.4, sy + 6); g.closePath(); g.fill();
      }
      g.restore();
      g.strokeStyle = ink; g.lineWidth = 4;
      g.beginPath(); g.moveTo(lx + hw * 0.15, base); g.lineTo(x, y); g.lineTo(rx - hw * 0.1, base); g.stroke();
    }
  };
  range(420, 110, 200, 240, '#b9c3f0', '#9ea8e0', '#8089c9', true);
  range(478, 60, 120, 170, '#a9cfe6', '#8fbad8', '#6f9cc0', false);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set('backdrop', t);
  return t;
}

// the meadow between the field and the hills: soft mown bands, darker and lighter patches, tufts and a few flowers
export function meadowTexture() {
  if (cache.has('meadow')) return cache.get('meadow');
  const S = 512;
  const [c, g] = canvas(S);
  const r = rng(31);
  g.fillStyle = '#8ad676'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(112,196,96,0.35)'; g.fillRect(0, i * 128, S, 64); }
  // (everything is drawn again one tile over where it crosses an edge, so the pattern has no seams)
  const wrap = (x, y, R, draw) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -R && x + dx < S + R && y + dy > -R && y + dy < S + R) draw(x + dx, y + dy); };
  for (let i = 0; i < 16; i++) {
    const x = r() * S, y = r() * S, R = 40 + r() * 70, light = i % 2;
    wrap(x, y, R, (px, py) => {
      const grad = g.createRadialGradient(px, py, 0, px, py, R);
      grad.addColorStop(0, light ? 'rgba(168,232,134,0.5)' : 'rgba(98,184,92,0.38)'); grad.addColorStop(1, light ? 'rgba(168,232,134,0)' : 'rgba(98,184,92,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(px, py, R, 0, Math.PI * 2); g.fill();
    });
  }
  g.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = r() * S, y = r() * S, h = 5 + r() * 7;
    g.strokeStyle = r() < 0.6 ? '#62b257' : '#b4ec95'; g.lineWidth = 2;
    wrap(x, y, 14, (px, py) => { g.beginPath(); g.moveTo(px - 4, py - h * 0.8); g.lineTo(px, py); g.lineTo(px + 1, py - h); g.moveTo(px, py); g.lineTo(px + 5, py - h * 0.7); g.stroke(); });
  }
  for (let i = 0; i < 34; i++) {
    const x = r() * S, y = r() * S, col = ['#ffffff', '#ffe066', '#ff9ec7', '#c8a8ff'][i % 4];
    wrap(x, y, 8, (px, py) => { g.fillStyle = col; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.arc(px + Math.cos(a) * 2.4, py + Math.sin(a) * 2.4, 2, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#ffb020'; g.beginPath(); g.arc(px, py, 1.5, 0, Math.PI * 2); g.fill(); });
  }
  const t = finish(c);
  t.anisotropy = 8;
  cache.set('meadow', t);
  return t;
}

// what lies on each kind of ground, painted nearly white, to be multiplied by its colour: tufts, ripples, cracks,
// sprinkles… (one tile is 12 m or so)
const MARKS = {
  grass: { blots: 14, draw: 'tuft', n: 120, flowers: 26 }, moss: { blots: 16, draw: 'tuft', n: 90, dots: 60, dot: ['#ffffff', '#d9c4f4', '#b7dcc4'], R: 5 },
  snow: { blots: 12, draw: 'drift', n: 26, dots: 60, dot: ['#ffffff'], R: 2.2 }, sand: { blots: 10, draw: 'ripple', n: 40, dots: 70, dot: ['#d9b27a', '#fff6de', '#c79f68'], R: 2.4 },
  dry: { blots: 14, draw: 'tuft', n: 80, dots: 40, dot: ['#b9aa7a', '#fff6de'], R: 3.4, cracks: 5 }, red: { blots: 12, draw: 'ripple', n: 14, dots: 60, dot: ['#c98a66', '#ffe2c8', '#b87858'], R: 4, cracks: 9 },
  gravel: { blots: 14, dots: 230, dot: ['#c4b49a', '#fff8ea', '#ab9a80', '#e6d8c0'], R: 5 }, ash: { blots: 16, dots: 90, dot: ['#a98a8c', '#f4e2e0', '#8c6a70'], R: 4.5, cracks: 14 },
  moon: { blots: 12, craters: 15, dots: 60, dot: ['#bdb4dc', '#ffffff'], R: 3 }, paving: { blots: 8, dots: 40, dot: ['#cfccda', '#ffffff'], R: 2, cracks: 4 },
  candy: { blots: 12, draw: 'sprinkle', n: 120, dots: 40, dot: ['#ffffff'], R: 3 }, mat: { blots: 6, draw: 'stitch', n: 0 },
};
export function groundMarks(kind) {
  const key = 'marks-' + kind, m = MARKS[kind] || MARKS.grass;
  if (cache.has(key)) return cache.get(key);
  const S = 512, [c, g] = canvas(S), r = rng(77);
  g.fillStyle = '#eeeeee'; g.fillRect(0, 0, S, S);
  const wrap = (x, y, R, draw) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -R && x + dx < S + R && y + dy > -R && y + dy < S + R) draw(x + dx, y + dy); };
  for (let i = 0; i < m.blots; i++) {
    const x = r() * S, y = r() * S, R = 50 + r() * 80, col = i % 2 ? '255,255,255' : '196,190,206';
    wrap(x, y, R, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, `rgba(${col},0.55)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill(); });
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < (m.n || 0); i++) {
    const x = r() * S, y = r() * S, h = 5 + r() * 7, w = 18 + r() * 44, light = r() < 0.42, k = r();
    wrap(x, y, 70, (px, py) => {
      g.strokeStyle = light ? '#ffffff' : 'rgba(150,146,160,0.6)'; g.lineWidth = 2.2; g.beginPath();
      if (m.draw === 'tuft') { g.moveTo(px - 4, py - h * 0.8); g.lineTo(px, py); g.lineTo(px + 1, py - h); g.moveTo(px, py); g.lineTo(px + 5, py - h * 0.7); }
      else if (m.draw === 'drift') { g.strokeStyle = light ? '#ffffff' : 'rgba(176,200,232,0.8)'; g.lineWidth = 3; g.moveTo(px - w, py); g.quadraticCurveTo(px, py - 9, px + w, py + 2); }
      else if (m.draw === 'ripple') { g.lineWidth = 2.4; g.moveTo(px - w, py); g.quadraticCurveTo(px - w / 2, py - 5, px, py); g.quadraticCurveTo(px + w / 2, py + 5, px + w, py); }
      else if (m.draw === 'sprinkle') { const a = k * 6.3; g.strokeStyle = ['#ff9fbf', '#9fd8ff', '#ffe08a', '#c2f0b0', '#d9b8ff', '#ffffff'][i % 6]; g.lineWidth = 4.4; g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); }
      g.stroke();
    });
  }
  for (let i = 0; i < (m.cracks || 0); i++) {
    let x = r() * S, y = r() * S, a = r() * 6.3; const pts = [[x, y]];
    for (let j = 0; j < 6; j++) { a += (r() - 0.5) * 1.7; x += Math.cos(a) * (10 + r() * 14); y += Math.sin(a) * (7 + r() * 9); pts.push([x, y]); }
    wrap(pts[0][0], pts[0][1], 150, (px, py) => { g.strokeStyle = 'rgba(120,100,116,0.55)'; g.lineWidth = 2.2; g.beginPath(); pts.forEach(([u, v], j) => g[j ? 'lineTo' : 'moveTo'](px + u - pts[0][0], py + v - pts[0][1])); g.stroke(); });
  }
  for (let i = 0; i < (m.craters || 0); i++) {
    const x = r() * S, y = r() * S, R = 7 + r() * r() * 34;
    wrap(x, y, R * 1.4, (px, py) => { const e = (q, col, dy) => { g.fillStyle = col; g.beginPath(); g.ellipse(px, py + dy, R * q, R * q * 0.7, 0, 0, 7); g.fill(); }; e(1.2, '#ffffff', 0); e(1, '#b9b1d6', 0); e(0.84, '#d8d2ec', R * 0.12); });
  }
  for (let i = 0; i < (m.dots || 0); i++) {
    const x = r() * S, y = r() * S, R = m.R * (0.45 + r() * 0.75), col = m.dot[i % m.dot.length];
    wrap(x, y, 12, (px, py) => { if (R > 2.6) { g.fillStyle = 'rgba(110,96,120,0.5)'; g.beginPath(); g.ellipse(px, py + 1.4, R * 1.12, R * 0.8, 0, 0, 7); g.fill(); } g.fillStyle = col; g.beginPath(); g.ellipse(px, py, R, R * 0.72, 0, 0, 7); g.fill(); });
  }
  for (let i = 0; i < (m.flowers || 0); i++) {
    const x = r() * S, y = r() * S, col = ['#ffffff', '#fff2a0', '#ffd0e4'][i % 3];
    wrap(x, y, 8, (px, py) => { g.fillStyle = col; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.arc(px + Math.cos(a) * 2.4, py + Math.sin(a) * 2.4, 2, 0, 7); g.fill(); } });
  }
  const t = finish(c);
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

// a soft round shadow, to lie under things
export function blobShadow() {
  if (cache.has('blob')) return cache.get('blob');
  const [c, g] = canvas(64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,0.75)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  const t = finish(c); cache.set('blob', t); return t;
}

// the cut through the ground in front of the field, 12 m wide and 6 m deep: a fringe of grass (or snow)
// hanging over the edge, then earth in layers with stones, roots and lost property in it
export const SOIL = { w: 12, h: 6 };
export function soilTexture(kind = 'grass', top = '#74d45e', shade2 = '#4fae48') {
  const key = 'soil-' + kind;
  if (cache.has(key)) return cache.get(key);
  const W = 1536, H = 768, M = W / SOIL.w; // (M: pixels per metre)
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(97);
  const ink = '#1e1533';
  const wave = (y, a, k, ph) => (x) => y + a * Math.sin((x / W) * Math.PI * 2 * k + ph) + a * 0.45 * Math.sin((x / W) * Math.PI * 2 * (k * 2 + 1) + ph * 2);
  const under = (f, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, f(x)); g.lineTo(W, H); g.closePath(); g.fill(); };
  const line = (f, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= W; x += 8) (x ? g.lineTo(x, f(x)) : g.moveTo(x, f(x))); g.stroke(); };
  g.fillStyle = '#b8845a'; g.fillRect(0, 0, W, H);
  const layers = [[wave(0.95 * M, 11, 3, 0.4), '#a5714a'], [wave(1.75 * M, 14, 2, 2.1), '#8d5c3d'], [wave(2.8 * M, 16, 3, 4.0), '#744a35'], [wave(4.1 * M, 14, 2, 1.0), '#5d3a2e']];
  for (const [f, color] of layers) { under(f, color); line(f, 'rgba(60,32,24,0.28)', 5); line((x) => f(x) + 7, 'rgba(255,220,180,0.10)', 5); }
  const wrapX = (x, R, draw) => { for (const dx of [-W, 0, W]) if (x + dx > -R && x + dx < W + R) draw(x + dx); };
  // crumbs
  for (let i = 0; i < 170; i++) { const x = r() * W, y = 0.5 * M + r() * (H - 0.5 * M), R = 2 + r() * 5; g.fillStyle = r() < 0.5 ? 'rgba(255,214,170,0.20)' : 'rgba(58,30,24,0.22)'; g.beginPath(); g.ellipse(x, y, R * 1.5, R, 0, 0, Math.PI * 2); g.fill(); }
  // stones, with a light top
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = 0.75 * M + r() * (H - 1.3 * M), R = 11 + r() * 24, a = r() * 0.8 - 0.4, tone = ['#b9b0bd', '#a59cae', '#c9b9a8'][i % 3];
    wrapX(x, R * 2, (px) => {
      g.save(); g.translate(px, y); g.rotate(a);
      g.beginPath(); g.moveTo(-R, R * 0.35); g.quadraticCurveTo(-R * 1.05, -R * 0.45, -R * 0.3, -R * 0.62); g.quadraticCurveTo(R * 0.5, -R * 0.85, R * 0.95, -R * 0.1); g.quadraticCurveTo(R * 1.15, R * 0.55, R * 0.3, R * 0.62); g.quadraticCurveTo(-R * 0.5, R * 0.75, -R, R * 0.35); g.closePath();
      g.fillStyle = tone; g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-R * 0.45, -R * 0.32); g.quadraticCurveTo(0, -R * 0.55, R * 0.4, -R * 0.36); g.stroke();
      g.restore();
    });
  }
  // lost property: a bone, a hex nut and a spanner
  const at = (x, y, a, draw) => { g.save(); g.translate(x * M, y * M); g.rotate(a); g.lineWidth = 4; g.strokeStyle = ink; g.lineJoin = 'round'; draw(); g.restore(); };
  at(3.1, 1.35, -0.35, () => {
    g.fillStyle = '#fff4dc'; g.beginPath();
    for (const [x, y] of [[-34, -8], [-34, 8], [34, -8], [34, 8]]) { g.moveTo(x + 11, y); g.arc(x, y, 11, 0, Math.PI * 2); }
    g.stroke(); g.fill(); g.beginPath(); g.rect(-34, -7, 68, 14); g.fill(); g.beginPath(); g.moveTo(-26, -8); g.lineTo(26, -8); g.moveTo(-26, 8); g.lineTo(26, 8); g.stroke();
  });
  at(7.4, 1.25, 0.3, () => {
    g.fillStyle = '#c4c9d6'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * 24, Math.sin(a) * 24); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#8d5c3d'; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill(); g.stroke();
  });
  at(10.4, 2.2, 0.5, () => {
    g.fillStyle = '#ff9f1c'; g.beginPath(); g.rect(-46, -7, 78, 14); g.fill(); g.stroke();
    g.fillStyle = '#c4c9d6'; g.beginPath(); g.arc(44, 0, 19, 0.5, Math.PI * 2 - 0.5); g.lineTo(42, 0); g.closePath(); g.fill(); g.stroke();
  });
  // the fringe: soft, uneven tongues hanging over the edge
  const tongues = [];
  for (let x = 0; x < W;) { const w = Math.min(W - x, 34 + r() * 46); tongues.push([x, w < 24 ? 24 : w, (0.20 + r() * 0.24) * M]); x += w; }
  const fringe = (dy) => { g.beginPath(); g.moveTo(0, -10); for (const [x, w, h] of tongues) { g.lineTo(x, 0.13 * M + dy); g.quadraticCurveTo(x + w * 0.08, h + dy, x + w * 0.5, h + dy); g.quadraticCurveTo(x + w * 0.92, h + dy, x + w, 0.13 * M + dy); } g.lineTo(W, -10); g.closePath(); };
  fringe(12); g.fillStyle = 'rgba(50,24,20,0.30)'; g.fill();
  fringe(0); g.fillStyle = shade2; g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
  fringe(-10); g.fillStyle = top; g.fill();
  g.fillStyle = top; g.fillRect(0, 0, W, 0.08 * M);
  // the lowest rows are one plain colour, which carries on below the picture
  const deep = g.createLinearGradient(0, H - 1.1 * M, 0, H - 6); deep.addColorStop(0, 'rgba(70,42,36,0)'); deep.addColorStop(1, '#462a24');
  g.fillStyle = deep; g.fillRect(0, H - 1.1 * M, W, 1.1 * M);
  const t = finish(c);
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

// a bank of cumulus along the horizon, in three rows (paler at the back), on a transparent sky
export function cloudBankTexture() {
  if (cache.has('bank')) return cache.get('bank');
  const W = 2048, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rng(5150);
  const row = (base, rise, size, light, dark, alpha) => {
    const puffs = [];
    for (let x = -40; x < W + 40; x += size * 0.55) {
      // towers of cloud here and there, low between them
      const k = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * 3 + base), 2);
      puffs.push([x + (r() - 0.5) * size * 0.4, base - rise * k * (0.55 + r() * 0.45), size * (0.55 + r() * 0.5)]);
    }
    g.globalAlpha = alpha;
    g.fillStyle = dark; for (const [x, y, R] of puffs) { g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill(); g.fillRect(x - R, y, R * 2, H); }
    g.fillStyle = light; for (const [x, y, R] of puffs) { g.beginPath(); g.arc(x - R * 0.12, y - R * 0.1, R * 0.86, 0, Math.PI * 2); g.fill(); }
    // (faded out towards the bottom, where the hills are)
  };
  row(300, 190, 70, '#e9f4ff', '#d5e8fb', 0.75);
  row(380, 150, 62, '#f6fbff', '#dcecfb', 0.9);
  row(470, 120, 52, '#ffffff', '#e4effa', 1);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set('bank', t);
  return t;
}

// cartoon sun rays (they turn slowly behind the sun)
export function sunRaysTexture() {
  if (cache.has('rays')) return cache.get('rays');
  const [c, g] = canvas(256);
  g.translate(128, 128);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const grad = g.createRadialGradient(0, 0, 20, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,236,140,0.55)'); grad.addColorStop(1, 'rgba(255,236,140,0)');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 128, a - 0.09, a + 0.09); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('rays', t);
  return t;
}

// a soft round glow (for the sun)
export function glowTexture() {
  if (cache.has('glow')) return cache.get('glow');
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,248,200,0.9)'); grad.addColorStop(0.4, 'rgba(255,240,180,0.35)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('glow', t);
  return t;
}

// rainbow stripes for the hot-air balloon
export function balloonStripes() {
  if (cache.has('hab')) return cache.get('hab');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 16;
  const g = c.getContext('2d');
  const cols = ['#ff4d5e', '#ffc928', '#3d8bff', '#2fd27a', '#ff8a2b', '#a46bff', '#ff6bcb', '#1fd6d0'];
  cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 32, 0, 32, 16); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('hab', t);
  return t;
}

// a white letter on a coloured disc (magnetic blocks: N and S)
export function letterTexture(letter) {
  const key = 'letter' + letter;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = letter === 'N' ? '#c03030' : '#2a5cc0';
  g.font = '900 96px "Baloo 2", system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(letter, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

// (6 m × 6 m)
export function grassTexture() {
  if (cache.has('grass')) return cache.get('grass');
  const S = 512;
  const [c, g] = canvas(S);
  const r = rng(7);
  g.fillStyle = '#74d45e'; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, 0, S, S / 4); g.fillRect(0, S / 2, S, S / 4);
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x = 12 + r() * (S - 24), y = 14 + r() * (S - 20), h = 6 + r() * 9;
    g.strokeStyle = r() < 0.6 ? '#5dbd4b' : '#97e97d'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - 5, y - h * 0.75); g.lineTo(x, y); g.lineTo(x + 1, y - h); g.moveTo(x, y); g.lineTo(x + 6, y - h * 0.65); g.stroke();
  }
  const t = finish(c);
  t.anisotropy = 8;
  cache.set('grass', t);
  return t;
}

// lava, from the side (its bright skin at the top, darker and lumpier further down) and from above.
// The side covers LAVA.w × LAVA.h metres, and stays its darkest below that
export const LAVA = { w: 16, h: 8 };
const lavaBlobs = (g, r, S, n, colors, y0, y1, size) => {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = y0 + r() * (y1 - y0), w = size * (0.6 + r()), h = w * (0.22 + r() * 0.16);
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    for (const dx of [-S, 0, S]) { g.beginPath(); g.ellipse(x + dx, y, w, h, 0, 0, Math.PI * 2); g.fill(); }
  }
};
export function lavaTexture(top = false) {
  const key = top ? 'lava-top' : 'lava';
  if (cache.has(key)) return cache.get(key);
  const S = 512, [c, g] = canvas(S);
  const r = rng(top ? 21 : 8);
  if (top) {
    g.fillStyle = '#ff8a1f'; g.fillRect(0, 0, S, S);
    lavaBlobs(g, r, S, 26, ['#ff7414', '#ffa02e'], 20, S - 20, 46);
    lavaBlobs(g, r, S, 12, ['#ffc23d'], 20, S - 20, 26);
    lavaBlobs(g, r, S, 9, ['#8f2a12', '#a5331a'], 20, S - 20, 20);
  } else {
    const deep = g.createLinearGradient(0, 0, 0, S);
    deep.addColorStop(0, '#ff7a18'); deep.addColorStop(0.35, '#f4520f'); deep.addColorStop(1, '#c62f0c');
    g.fillStyle = deep; g.fillRect(0, 0, S, S);
    lavaBlobs(g, r, S, 9, ['#ff8f26'], 60, 190, 34);
    lavaBlobs(g, r, S, 10, ['#dd3f0c', '#e8490d'], 150, 440, 44);
    lavaBlobs(g, r, S, 8, ['#ff6a14'], 230, 440, 26);
    // the skin: a wavy yellow band with drips, and a pale line along its top
    const wave = (x, k) => 30 * k + 9 * Math.sin((x / S) * Math.PI * 6) + 7 * Math.sin((x / S) * Math.PI * 14 + 1);
    for (const [k, col] of [[1.45, '#ff9d2a'], [0.85, '#ffc93d']]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
      for (let x = 0; x <= S; x += 4) g.lineTo(x, wave(x, k));
      g.lineTo(S, 0); g.fill();
    }
    g.fillStyle = '#fff1a8'; g.fillRect(0, 0, S, 8);
  }
  const t = finish(c);
  if (!top) t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

export function concreteTexture() {
  if (cache.has('concrete')) return cache.get('concrete');
  const [c, g] = canvas(256);
  const r = rng(5);
  g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 200; i++) { g.fillStyle = r() < 0.5 ? '#cfc9c0' : '#e3dfd8'; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, Math.PI * 2); g.fill(); }
  const t = finish(c);
  cache.set('concrete', t);
  return t;
}

// a painted sign: text on a coloured board
export function signTexture(text, bg, fg = '#ffffff', w = 512, h = 128) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `900 ${Math.round(h * 0.55)}px "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + h * 0.04, w * 0.92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// the toon shading ramp: three flat bands of light
export function toonRamp() {
  if (cache.has('ramp')) return cache.get('ramp');
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  cache.set('ramp', t);
  return t;
}

// a conveyor belt's top: dark rubber with yellow chevrons (one per metre; it scrolls)
export function beltTexture() {
  if (cache.has('belt')) return cache.get('belt');
  const [c, g] = canvas(128);
  g.fillStyle = '#34343f'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2a2a33'; for (let i = 0; i < 128; i += 16) g.fillRect(i, 0, 3, 128);
  g.fillStyle = '#ffc21a';
  g.beginPath(); g.moveTo(30, 18); g.lineTo(70, 64); g.lineTo(30, 110); g.lineTo(52, 110); g.lineTo(92, 64); g.lineTo(52, 18); g.closePath(); g.fill();
  const t = finish(c);
  cache.set('belt', t);
  return t;
}

// the front of a building (Double Trouble): rows of lit windows
export function windowsTexture(color = '#c6dcf7') {
  const key = 'windows' + color;
  if (cache.has(key)) return cache.get(key);
  const [c, g] = canvas(128);
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, 128, 6);
  for (let y = 22; y < 128; y += 44) for (let x = 14; x < 128; x += 38) {
    g.fillStyle = '#3a4a6a'; g.fillRect(x - 2, y - 2, 26, 30);
    g.fillStyle = (x + y) % 3 ? '#fff6c8' : '#9fd0ff'; g.fillRect(x, y, 22, 26);
  }
  const t = finish(c);
  cache.set(key, t);
  return t;
}

// a plain sunny sky (behind the street of record builds; the field's own sky changes: see backdrop.js)
export function skyTexture() {
  if (cache.has('sky')) return cache.get('sky');
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2787ee'); grad.addColorStop(0.3, '#62b6fa'); grad.addColorStop(0.58, '#b4e1ff'); grad.addColorStop(0.9, '#fff1d8');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('sky', t);
  return t;
}
