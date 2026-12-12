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
  scaffold(g, S) {
    g.fillStyle = '#ffcf2e'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#2b2b2b';
    for (let i = -4; i < 8; i++) {
      g.beginPath(); g.moveTo(i * S / 3, 0); g.lineTo(i * S / 3 + S / 6, 0); g.lineTo(i * S / 3 + S / 6 + S, S); g.lineTo(i * S / 3 + S, S); g.fill();
    }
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

// the meadow between the field and the hills: mown stripes, a few flowers
export function meadowTexture() {
  if (cache.has('meadow')) return cache.get('meadow');
  const [c, g] = canvas(256);
  const r = rng(31);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7fd06b' : '#8bd875'; g.fillRect(0, i * 32, 256, 32); }
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? '#72c35e' : '#97df80'; g.fillRect(r() * 256, r() * 256, 2, 5); }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = ['#ffffff', '#ffe066', '#ff9ec7', '#c8a8ff'][i % 4];
    g.beginPath(); g.arc(r() * 256, r() * 256, 2.2, 0, Math.PI * 2); g.fill();
  }
  const t = finish(c);
  t.anisotropy = 8;
  cache.set('meadow', t);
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

export function grassTexture() {
  if (cache.has('grass')) return cache.get('grass');
  const [c, g] = canvas(256);
  const r = rng(7);
  g.fillStyle = '#6fd25a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? '#63c450' : '#7fde68'; g.fillRect(r() * 256, r() * 256, 3, 8); }
  const t = finish(c);
  cache.set('grass', t);
  return t;
}

export function dirtTexture() {
  if (cache.has('dirt')) return cache.get('dirt');
  const [c, g] = canvas(256);
  const r = rng(11);
  g.fillStyle = '#b07a4f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) { g.fillStyle = r() < 0.5 ? '#9a6942' : '#c18a5c'; g.beginPath(); g.arc(r() * 256, r() * 256, 3 + r() * 7, 0, Math.PI * 2); g.fill(); }
  const t = finish(c);
  cache.set('dirt', t);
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

// the night sky (Lights Out): deep blue with stars
export function nightSkyTexture() {
  if (cache.has('night')) return cache.get('night');
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#060818'); grad.addColorStop(0.6, '#141a3c'); grad.addColorStop(1, '#2a2350');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  const r = rng(77);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; const s = r() < 0.1 ? 2 : 1; g.fillRect(r() * 512, r() * 400, s, s); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set('night', t);
  return t;
}
