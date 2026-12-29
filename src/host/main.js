// The TV: runs the game, draws it, plays the sound, and talks to the phones.
import { Game } from '../sim/game.js';
import { STEP } from '../sim/sim.js';
import { PIECES } from '../shared/pieces.js';
import { createHost, randomCode, cleanCode } from '../net/net.js';
import { Renderer } from './render.js';
import { Hud } from './hud.js';
import { Screens } from './screens.js';
import { Sound } from './audio.js';
import { Gallery } from './gallery.js';
import { Cutscenes } from './cutscene.js';
import { DevMenu } from './dev.js';
import css from '../styles/tv.css';

const KEYS = 'keyboard'; // the player on this computer's own keyboard

const params = new URLSearchParams(location.search);
const local = params.has('local');
const devMode = params.has('dev'); // (the developer's menu: see dev.js)
const KEPT = ['progress', 'records', 'mode', 'level', 'settings']; // what a dev session leaves as it was
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('claw-' + k)); } catch { return null; } },
  set(k, v) { if (devMode && KEPT.includes(k)) return; try { localStorage.setItem('claw-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const session = {
  get(k) { try { return sessionStorage.getItem('claw-' + k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem('claw-' + k, v); } catch { /* private mode */ } },
};

document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
document.body.className = 'tv';
document.body.innerHTML = '<canvas id="view"></canvas><div id="ui"></div>';
const canvas = document.getElementById('view');

let quality = params.get('quality') || store.get('quality') || 'high';
// Levels mode progress lives on the TV (which levels are unlocked and done, the best team times)
const game = new Game({ settings: store.get('settings') || undefined, progress: store.get('progress'), mode: store.get('mode') || 'free', level: store.get('level') ?? 1 });
let renderer;
try {
  renderer = new Renderer(canvas, { quality });
} catch (err) {
  document.body.innerHTML = `<div class="nogl"><h1>This screen can't show the game</h1><p>Its browser can't draw 3D graphics (WebGL). Try Chrome, Edge, Firefox or Safari on a computer or a streaming stick connected to the TV.</p><p class="small">${String(err && err.message || err).replace(/[<>&]/g, '')}</p></div>`;
  throw err;
}
const sound = new Sound();
// (older versions only kept "off" switches)
sound.volume = store.get('volume') ?? (store.get('muted') ? 0 : 1);
sound.musicVolume = store.get('music-volume') ?? (store.get('music') === false ? 0 : 0.7);

const ui = document.getElementById('ui');
const hud = new Hud(ui, {
  start: () => startOrRestart(),
  lobby: () => game.toLobby(),
  next: () => game.nextLevel(),
  smash: (on) => game.smash(on),
  mode: (m) => game.setMode(m),
  level: (id) => game.setLevel(id),
  gallery: () => gallery.toggle(),
  setting: (k, v) => { if (game.setSetting(k, v)) store.set('settings', game.settings); },
  menu,
  openMenu: () => screens.openMenu(),
  keyPiece: (k) => { if (!paused()) game.spawn(KEYS, k, 0); },
});
// the record builds of each level (kept on this screen, like the progress)
const gallery = new Gallery(ui, renderer, game, { records: store.get('records'), save: (r) => store.set('records', r) });
hud.gallery = gallery;

// the title, the pause menu, the settings and how to play
const screens = new Screens(ui, {
  go: (what) => { if (what === 'gallery') gallery.open(); else { game.setMode(what); showTitle(false); } },
  menu,
  volume: (v) => { sound.setVolume(v); store.set('volume', v); showOptions(); },
  music: (v) => { sound.setMusicVolume(v); store.set('music-volume', v); showOptions(); },
  quality: (q) => { if (q !== quality) { store.set('quality', q); location.reload(); } },
  changed: () => showOptions(),
  tick: () => sound.uiMove(),
});
const paused = () => screens.paused(game);

// the founder's cut scenes: a word before a round, and one after it
const scenes = new Cutscenes(ui, renderer, hud, sound);
addEventListener('pointerdown', (ev) => { if (!ev.target.closest?.('button')) scenes.skip(); });

function menu(act, btn) {
  if (act === 'restart') game.startRound();
  else if (act === 'lobby') game.toLobby();
  else if (act === 'title') { game.toLobby(); showTitle(true); }
  else if (act === 'fullscreen') toggleFullscreen();
  // a computer can be a controller too: in a new tab (this one stays the TV), or instead of the TV
  else if (act === 'controller') window.open(joinUrl(code), '_blank');
  else if (act === 'become') {
    // (asked with a second click: pages inside a platform's frame may not open a confirm box)
    const label = btn.querySelector('span');
    if (btn.dataset.sure) location.href = joinUrl(code, true);
    else {
      btn.dataset.sure = '1';
      label.textContent = 'The game here will end. Sure?';
      setTimeout(() => { delete btn.dataset.sure; label.textContent = 'Switch this screen to a controller'; }, 4000);
    }
  } else if (act === 'keys') setKeysPlayer(!game.players.has(KEYS));
  showOptions();
}

// the title screen: up when the game opens, until someone presses a button there or joins with a phone
function showTitle(on) {
  if (on === screens.titleOpen) return;
  screens.showTitle(on);
  hud.titled = on;
  renderer.setTitle(on);
}

function showOptions() {
  screens.setOptions({
    volume: sound.volume, music: sound.musicVolume, quality, keys: game.players.has(KEYS), inRound: game.phase !== 'lobby' && game.phase !== 'result',
    canFull: !!document.fullscreenEnabled, isFull: !!document.fullscreenElement, // (a frame can forbid it)
  });
}
document.addEventListener('fullscreenchange', showOptions);
showTitle(true);
scenes.hello();

function startOrRestart() {
  if (game.phase === 'lobby' || game.phase === 'result') game.startRound();
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
// every button on this screen answers with the same little sound
ui.addEventListener('click', (ev) => { if (ev.target.closest('button')) sound.uiPress(); });

// ---------- sound needs a click or key press first ----------
hud.setSoundHint(true);
const unlock = () => { sound.unlock(); if (sound.ready) hud.setSoundHint(false); };
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);

// nobody touches this screen during a game: keep it from going to sleep, where the browser allows that
let wake = null;
async function keepAwake() {
  try {
    if (wake || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
    wake = await navigator.wakeLock.request('screen');
    wake.addEventListener('release', () => { wake = null; });
  } catch { /* not allowed here */ }
}
keepAwake();
addEventListener('pointerdown', keepAwake);
document.addEventListener('visibilitychange', () => { sound.setHidden(document.hidden); keepAwake(); });

// ---------- the room ----------
const savedCode = cleanCode(session.get('room'));
let code = savedCode.length === 4 ? savedCode : randomCode();
const lastSent = new Map(); // player id -> what the phone last got

// where controllers go: the public page this build was made for, or this page's own address when there is none
// (on GitHub Pages or localhost, and for tabs on one computer). here: this very page, whatever the build.
const PHONE_PAGE = __PHONE_PAGE__;
function joinUrl(c, here = false) {
  const u = new URL(PHONE_PAGE && !local && !here ? PHONE_PAGE : location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('join', c);
  if (local) u.searchParams.set('local', '');
  if (params.get('relay')) u.searchParams.set('relay', params.get('relay'));
  return u.toString().replace(/=(&|$)/g, '$1');
}

// ?relay=wss://… (comma-separated) uses other MQTT brokers for the backup route (tests use a local one)
const relays = params.get('relay') ? params.get('relay').split(',') : undefined;
const net = createHost({
  code, local, relays, keep: savedCode.length === 4,
  onReady: (c) => { code = c; session.set('room', c); hud.setJoin(joinUrl(c), c); screens.setJoin(joinUrl(c), c); },
  onJoin: (cid, hello) => {
    const p = game.addPlayer(cid, hello.name);
    if (!p) { net.send(cid, { t: 'full' }); return; }
    lastSent.set(cid, { inv: -1, cfg: '' });
    net.send(cid, { t: 'welcome', slot: p.slot, name: p.name, color: p.color, colorName: p.colorName, kit: p.kit.name, icon: p.kit.icon, code, vs: game.mode === 'vs' });
    sendInventory(p);
    sendSettings(p);
    if (game.result && game.phase === 'result') net.send(cid, resultFor(p));
  },
  onMessage: (cid, m) => onPhone(cid, m),
  onLeave: (cid) => game.setConnected(cid, false),
  onStatus: (s) => { document.body.dataset.net = s; hud.setNet(s); },
});

function onPhone(cid, m) {
  const p = game.players.get(cid);
  if (!p || typeof m.t !== 'string') return;
  if (!p.connected) game.setConnected(cid, true);
  const leader = game.isLeader(cid);
  // paused: the claws' buttons do nothing (letting go of the stick still counts, or the claw would drift off after)
  if (paused() && ['grab', 'drop', 'aim', 'rot', 'spawn'].includes(m.t)) return;
  if (scenes.full && ['grab', 'drop', 'rot', 'spawn'].includes(m.t)) { scenes.skip(); return; }
  switch (m.t) {
    case 'resume': if (leader) screens.openMenu(false); break;
    case 'in': game.input(cid, Number(m.mx), Number(m.ry)); break;
    case 'grab': game.grab(cid); break;
    case 'drop': game.drop(cid); break;
    case 'aim': game.aimCannon(cid, Number(m.a), Number(m.p)); break;
    case 'rot': game.rotate(cid, Number(m.d)); break;
    case 'rotEnd': game.rotateEnd(cid); break;
    case 'spawn': game.spawn(cid, Number(m.k) | 0, Number(m.a) || 0); break;
    case 'name': game.rename(cid, m.name); break;
    case 'set': if (leader && game.setSetting(m.key, m.val)) store.set('settings', game.settings); break;
    case 'start': if (leader) startOrRestart(); break;
    case 'restart': if (leader && (game.phase === 'play' || game.phase === 'countdown' || game.phase === 'hold')) game.startRound(); break;
    case 'lobby': if (leader && game.phase === 'result') game.toLobby(); break;
    case 'next': if (leader) game.nextLevel(); break;
    case 'smash': game.smash(m.on !== false); break;
    case 'mode': if (leader) game.setMode(m.m); break;
    case 'level': if (leader) game.setLevel(m.id === 'remix' ? 'remix' : Number(m.id)); break;
    case 'gallery':
      if (!leader || game.phase !== 'lobby') break;
      if (m.step) { if (!gallery.isOpen) gallery.open(); gallery.step(m.step > 0 ? 1 : -1); } else gallery.toggle(m.on !== false);
      break;
    default: break;
  }
}

function sendInventory(p) {
  const inv = game.inventoryFor(p.id);
  if (!inv) return;
  net.send(p.id, inv);
  const s = lastSent.get(p.id);
  if (s) s.inv = p.invVersion;
}

const cfgKeyNow = () => JSON.stringify([game.settings, game.mode, game.levelId, game.progress]);
function sendSettings(p) {
  const key = cfgKeyNow();
  net.send(p.id, { t: 'cfg', settings: game.settings, lv: game.levelsInfo() });
  const s = lastSent.get(p.id);
  if (s) s.cfg = key;
}

function resultFor(p, r = game.result) {
  const me = r.players.find((x) => x.slot === p.slot);
  const lv = r.level ? { id: r.level.id, name: r.level.name, time: r.level.time, best: !!r.newBest, unlocked: r.unlocked || null, next: r.next || null, remixOpen: !!r.remixOpen, allDone: !!r.allDone } : null;
  // VS: every team's tower, who won, and which team this player was on
  const vs = r.vs ? { teams: r.teams.map((t) => ({ name: t.name, color: t.color, h: t.h, before: t.before })), winner: r.winner, mine: me ? me.team : -1, cannons: r.cannons } : null;
  return { t: 'res', lv, vs, ok: r.success, early: r.early, left: Math.ceil(r.timeLeft), h: r.height, f: Math.round(r.finish * 10) / 10, stars: r.stars, placed: me?.placed || 0, awards: r.awards.filter((a) => a.slot === p.slot).map((a) => a.title) };
}

const BUZZ = { grab: [25, 30, 25], miss: [70], release: [15], lock: [10, 25, 10] };

// something to say to one player: on their phone, or on this screen for the keyboard player
function tell(id, text, big) {
  if (id === KEYS) hud.keyToast(text); else net.send(id, { t: 'toast', text, big });
}

function relay(e) {
  const bySlot = (slot) => { for (const p of game.players.values()) if (p.slot === slot) return p; return null; };
  if (e.type === 'toast') { tell(e.id, e.text, e.big); return; }
  if (e.type === 'join' || (e.type === 'phase' && e.phase !== 'lobby')) showTitle(false); // someone's here to play
  if (e.type === 'phase' && e.phase === 'countdown') screens.openMenu(false); // (a menu left open would pause the new round)
  if (e.type === 'progress') { store.set('progress', e.progress); return; }
  if (e.type === 'settings') { store.set('mode', game.mode); store.set('level', game.levelId); }
  if (e.type === 'glitch') {
    const p = bySlot(e.slot);
    if (p) { net.send(p.id, { t: 'buzz', p: [120, 40, 60] }); tell(p.id, { slip: 'Your grip slipped!', stretch: 'Your rope stretched!', drop: 'Your claw let go!' }[e.kind]); }
  }
  if (e.type === 'boost') { const p = bySlot(e.slot); if (p) net.send(p.id, { t: 'buzz', p: [30, 30, 30, 30, 200] }); }
  if (e.type === 'flip') { const p = bySlot(e.slot); if (p) net.send(p.id, { t: 'buzz', p: [60, 40, 60, 40, 60] }); }
  if (BUZZ[e.type] && e.slot !== undefined) { const p = bySlot(e.slot); if (p) net.send(p.id, { t: 'buzz', p: BUZZ[e.type] }); }
  if (e.type === 'powerup') { const p = bySlot(e.slot); if (p) net.send(p.id, { t: 'buzz', p: [40, 60, 40, 60, 120] }); }
  if (e.type === 'teampowerup') for (const p of game.players.values()) if (p.present && p.connected) net.send(p.id, { t: 'buzz', p: [40, 60, 40, 60, 120] });
  const all = (msg) => { for (const p of game.players.values()) if (p.connected) net.send(p.id, msg); };
  if (e.type === 'go') all({ t: 'buzz', p: [200] });
  if (e.type === 'quakewarn') all({ t: 'buzz', p: [400, 100, 400] });
  if (e.type === 'timeup' || e.type === 'hold') all({ t: 'buzz', p: [300] });
  if (e.type === 'holdfail') all({ t: 'buzz', p: [150, 80, 150] });
  if (e.type === 'collapse') all({ t: 'buzz', p: [150, 80, 150] });
  if (e.type === 'cannons') all({ t: 'buzz', p: [200, 100, 200] });
  if (e.type === 'cannonturn' || e.type === 'fire') { const p = bySlot(e.slot); if (p) net.send(p.id, { t: 'buzz', p: e.type === 'fire' ? [180] : [60, 40, 60, 40, 60] }); }
  if (e.type === 'result') {
    for (const p of game.players.values()) {
      if (!p.connected) continue;
      const won = e.result.vs ? e.result.winner >= 0 && game.teamOf(p) === e.result.winner : e.result.success;
      net.send(p.id, resultFor(p, e.result)); // (the event's: someone may have started the next round already)
      net.send(p.id, { t: 'buzz', p: won ? [50, 50, 50, 50, 250] : [500] });
    }
  }
}

// status to every phone, ten times a second
setInterval(() => {
  const cfgKey = cfgKeyNow();
  for (const p of game.players.values()) {
    if (!p.connected) continue;
    const s = lastSent.get(p.id);
    if (s && s.inv !== p.invVersion) sendInventory(p);
    if (s && s.cfg !== cfgKey) sendSettings(p);
    net.send(p.id, { ...game.statusFor(p.id), gl: gallery.isOpen ? 1 : 0, pz: paused() ? 1 : 0, cs: scenes.holding ? 1 : 0 }, true);
  }
}, 100);

// ---------- a player on this computer's own keyboard (the lobby's button, the menu, or ?keys) ----------
const keys = new Set();
function setKeysPlayer(on) {
  if (on && !game.players.has(KEYS)) {
    if (!game.addPlayer(KEYS, 'Keys')) { hud.feed('The game is full'); return; }
    lastSent.set(KEYS, { inv: -1, cfg: '' });
  } else if (!on) { game.removePlayer(KEYS); keys.clear(); }
  session.set('keys', on ? '1' : '');
  showOptions();
}
if (params.has('keys') || session.get('keys')) setKeysPlayer(true); // (kept over a reload, like the room)
// a key held while the window loses the focus never comes back up
addEventListener('blur', () => { keys.clear(); if (game.players.has(KEYS)) game.rotateEnd(KEYS); });
// a clicked button keeps the focus, and the next Space or Enter would press it again
addEventListener('click', (ev) => { if (ev.detail > 0 && document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); });
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = ev.key.toLowerCase(), arrow = /^arrow(up|down|left|right)$/.test(k);
  // whatever is on top has the keys: the gallery, then the menus and the title, then the game
  if (gallery.isOpen && !screens.menuOpen && !screens.sheetOpen) {
    if (arrow) ev.preventDefault();
    if (ev.repeat) return;
    if (k === 'escape' || k === 'backspace') gallery.back();
    else if (k === 'arrowright' || k === 'arrowleft') gallery.step(k === 'arrowright' ? 1 : -1);
    return;
  }
  if (k === 'escape') { if (!ev.repeat && !screens.back() && !screens.titleOpen) screens.openMenu(true); return; }
  const mine = game.players.has(KEYS), focused = document.activeElement?.closest?.('#ui button, #ui a, #ui input');
  if (screens.active) {
    if (arrow) { if (!focused || document.activeElement.type !== 'range' || k === 'arrowup' || k === 'arrowdown') ev.preventDefault(); screens.nav(k); }
    else if (k === 'enter' && !focused && !ev.repeat) screens.nav('arrowdown');
    return;
  }
  if (scenes.full) { if (arrow || k === ' ') ev.preventDefault(); if (!ev.repeat) scenes.skip(); return; }
  // (without a keyboard player the arrows walk through the lobby's and the results' buttons too)
  if (!mine && arrow) {
    const top = game.phase === 'lobby' ? document.getElementById('lobby') : game.phase === 'result' ? document.getElementById(game.smashing ? 'smash-bar' : 'results') : null;
    if (top && screens.nav(k, top)) ev.preventDefault();
    return;
  }
  if (mine && (k === ' ' || arrow)) ev.preventDefault(); // (don't scroll the page)
  if (ev.repeat) return;
  if (k === 'enter' && (game.phase === 'lobby' || game.phase === 'result')) { if (!focused) startOrRestart(); return; }
  if (k === 'f' && !mine) { toggleFullscreen(); return; }
  if (!game.players.has(KEYS)) return;
  keys.add(k);
  if (k === ' ') game.grab(KEYS);
  if (k === 'x') game.drop(KEYS);
  if (k === 'q') game.rotate(KEYS, 1);
  if (k === 'e') game.rotate(KEYS, -1);
  if (/^[0-9]$/.test(k)) game.spawn(KEYS, (Number(k) + 9) % 10, 0); // (0 is the tenth)
  // the cannon round: ◀ ▶ tilt the barrel, Q / E less or more power (▲ ▼ move the cannon, like the rope)
  if (game.phase === 'cannon' && game.cannon) {
    const c = game.cannon, face = game.cannonView()?.gun?.face || 1;
    const tilt = k === 'arrowright' || k === 'd' ? -1 : k === 'arrowleft' || k === 'a' ? 1 : 0;
    if (tilt) game.aimCannon(KEYS, c.a + tilt * face * 0.087, c.p);
    if (k === 'q' || k === 'e') game.aimCannon(KEYS, c.a, c.p + (k === 'e' ? 0.05 : -0.05));
  }
});
addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  keys.delete(k);
  if ((k === 'q' || k === 'e') && game.players.has(KEYS)) game.rotateEnd(KEYS);
});
function keyboardInput() {
  if (!game.players.has(KEYS)) return;
  const mx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  const ry = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
  game.input(KEYS, mx, ry);
}

const dev = devMode ? new DevMenu(ui, { game, renderer, scenes, screens, keysPlayer: () => setKeysPlayer(true), version: __APP_VERSION__ }) : null;

// ---------- the loop ----------
addEventListener('resize', () => renderer.resize());
let last = performance.now(), acc = 0, creakT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  keyboardInput();
  const speed = dev ? dev.speed : 1, most = 5 * Math.max(1, speed);
  acc += dt * speed;
  let steps = 0;
  const still = paused() || scenes.holding; // (the opening scene comes before the 3-2-1)
  if (still) acc = 0;
  while (acc >= STEP && steps < most) { game.step(STEP); acc -= STEP; steps++; }
  if (steps >= most) acc = 0;
  sound.setDucked(paused());
  for (const e of game.drainEvents()) {
    renderer.onEvent(e, game);
    gallery.onEvent(e);
    if (!scenes.onEvent(e, game)) { hud.onEvent(e, game, renderer); sound.onEvent(e); }
    relay(e);
  }
  const late = scenes.update(paused() ? 0 : dt, game, screens.titleOpen);
  if (late) { hud.onEvent(late, game, renderer); sound.onEvent(late); }
  // rope sounds: a whirr while reeling, a creak under strain
  let reel = 0, strain = 0;
  for (const c of game.sim.claws.values()) { reel += Math.abs(c.reeling); strain = Math.max(strain, c.tension()); }
  sound.setReel(still ? 0 : reel);
  creakT -= dt;
  if (strain > 0.8 && creakT <= 0 && !still) { sound.creak(); creakT = 0.6 + Math.random(); }
  renderer.holdPlace = hud.flying(game);
  renderer.update(dt, game);
  hud.update(game, renderer, dt);
  scenes.place();
  screens.update(game, gallery.count);
  gallery.update(dt);
  dev?.update(dt);
  if (!gallery.isOpen) renderer.render(); // (the gallery covers the screen, and draws its own street)
}
requestAnimationFrame(frame);

// for automated tests and the curious
window.__claw = { game, renderer, hud, screens, sound, net, gallery, scenes, dev, PIECES };
