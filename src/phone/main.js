// The phone: a touch controller for one claw. It shows your pieces, sends your moves to the TV,
// and shows what your claw is doing. Nothing is simulated here.
import { joinRoom, cleanCode } from '../net/net.js';
import { PIECES } from '../shared/pieces.js';
import { pieceIcon } from '../shared/icon.js';
import { REMIX_AFTER } from '../shared/levels.js';
import { levelArt, heliArt, tripArt, lockIcon, logoArt, sceneArt, uiIcon, howArt } from '../shared/art.js';
import css from '../styles/phone.css';

const params = new URLSearchParams(location.search);
const local = params.has('local');
const store = {
  get(k) { try { return localStorage.getItem('claw-' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('claw-' + k, v); } catch { /* private mode */ } },
};
const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

// who this phone is, kept across reloads (so a reload gets the same claw back). In local mode several
// tabs on one computer are different players, so each tab keeps its own.
const idStore = local ? { get: (k) => { try { return sessionStorage.getItem('claw-' + k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('claw-' + k, v); } catch { /* private */ } } } : store;
let cid = idStore.get('cid');
if (!cid) { cid = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8); idStore.set('cid', cid); }
const FUN_NAMES = ['Hook', 'Grabby', 'Pinchy', 'Claws', 'Crane', 'Winch', 'Clamp', 'Stacker', 'Wobbles', 'Tilt'];

document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
document.body.className = 'phone';
document.body.innerHTML = `
<div id="join" class="screen">
  ${sceneArt()}
  <div class="wrap">
    <h1>${logoArt()}</h1>
    <div class="form">
      <p class="sub">Your phone is the controller. Look at the TV for the code!</p>
      <label>Room code<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD"></label>
      <label>Your name<input id="name" maxlength="12" autocomplete="nickname" spellcheck="false"></label>
      <button id="go" class="big">${uiIcon('play')}Join the game</button>
      <p class="err" id="join-err"></p>
      <a class="host-link" href="?tv">${uiIcon('tv')}Host the game on this screen instead</a>
      <p class="keys-hint">On a computer: arrow keys or WASD move the claw and rope, Space grabs, X drops, Q/E turn, 1–9 take a piece.</p>
    </div>
  </div>
</div>
<div id="pad" class="screen">
  <header>
    <div class="me"><span class="dot"></span><span class="nm"></span><span class="tm"></span></div>
    <div class="clock">0:00</div>
    <div class="hgt"></div>
    <button class="menu-btn" aria-label="Menu">⋯</button>
  </header>
  <div class="status">
    <div class="claw-state">OPEN</div>
    <div class="meter rope"><span>rope</span><i></i></div>
    <div class="meter grip"><span>grip</span><i></i></div>
  </div>
  <div class="leader-bar"></div>
  <div class="cannon-pad">
    <div class="turn-banner"><b></b><span></span></div>
    <div class="shots"></div>
    <div class="cp-row">
      <div class="lift">
        <button class="lift-up" aria-label="Move the cannon up">▲</button>
        <div class="track"><i></i></div>
        <button class="lift-dn" aria-label="Move the cannon down">▼</button>
      </div>
      <div class="aimstick">
        <svg viewBox="-1.05 -1.05 2.1 2.1"><path class="wedge"/><path class="rings" fill="none"/><line class="barrel" x1="0" y1="0"/><circle class="hub" r="0.13"/><circle class="knob" r="0.15"/></svg>
        <div class="readout"></div>
        <div class="hint">power &amp; direction</div>
      </div>
    </div>
  </div>
  <div class="inventory">
    <button class="angle" aria-label="Turn new pieces"><svg viewBox="-1 -1 2 2"><path d="M-0.6 0.1 A0.6 0.6 0 1 1 -0.1 0.6" fill="none" stroke="currentColor" stroke-width="0.18"/><path d="M-0.95 -0.15 L-0.6 0.35 L-0.25 -0.1 Z" fill="currentColor"/></svg><b>0°</b></button>
    <div class="cards"></div>
  </div>
  <div class="sticks">
    <div class="stick both"><div class="label"><span class="v">▲ rope up</span><span class="h">◀ MOVE ▶</span><span class="v">▼ rope down</span></div><div class="rail h"></div><div class="rail v"></div><div class="knob"></div></div>
  </div>
  <div class="buttons">
    <button class="turn ccw" data-d="1">⟲<small>turn</small></button>
    <button class="drop">⤓<small>drop</small></button>
    <button class="turn cw" data-d="-1">⟳<small>turn</small></button>
    <button class="grab">GRAB</button>
  </div>
</div>
<div id="overlay" class="sheet"></div>
<div id="toast"></div>
<div id="count"></div>`;

const codeIn = $('#code'), nameIn = $('#name');
codeIn.value = cleanCode(params.get('join') || store.get('code') || '');
nameIn.value = store.get('name') || FUN_NAMES[Math.floor(Math.random() * FUN_NAMES.length)];
codeIn.addEventListener('input', () => { codeIn.value = cleanCode(codeIn.value); });

let link = null;
let hello = null;       // who this phone says it is, each time it connects
let me = null;          // welcome info
let st = null;          // the latest status
let inv = { items: [] };
let cfg = null;
let result = null;
let spawnAngle = 0;     // in 45° steps
let waitTotal = 0;      // VS: how long the current wait for the next piece is (for its bar)
let connState = 'idle';

function show(screen) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === screen);
}

function join() {
  const code = cleanCode(codeIn.value);
  const name = nameIn.value.trim().slice(0, 12) || FUN_NAMES[0];
  if (code.length !== 4) { $('#join-err').textContent = 'The room code has 4 letters (it\'s on the TV).'; return; }
  store.set('code', code);
  store.set('name', name);
  $('#join-err').textContent = '';
  if (link) link.close();
  connState = 'connecting';
  renderOverlay();
  link = joinRoom({
    code, local, hello: (hello = { cid, name }), relays: params.get('relay') ? params.get('relay').split(',') : undefined,
    onMessage: onMessage,
    onStatus: (s, detail) => { connState = s; connDetail = detail || (s === 'open' ? 'hello' : connDetail); if (s === 'connecting' && !connSince) connSince = Date.now(); renderOverlay(); },
    onClose: () => { connState = 'reconnecting'; renderOverlay(); },
  });
  show('pad');
  keepAwake();
  history.replaceState(null, '', `?join=${code}${local ? '&local' : ''}`);
}
$('#go').onclick = join;
nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
codeIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') nameIn.focus(); });

function send(msg) { link?.send(msg); }

// ---------- what the TV says ----------

// What arrives is only ever words and numbers: nothing in it may turn into markup on this page (the backup
// route goes through public brokers, where others could post too).
const plain = (v) => (typeof v === 'string' ? v.replace(/[<>"`]/g, '')
  : Array.isArray(v) ? v.map(plain)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v);

function onMessage(raw) {
  const m = plain(raw);
  switch (m.t) {
    case 'welcome':
      me = m;
      connSince = 0;
      document.documentElement.style.setProperty('--me', m.color);
      $('#pad .nm').textContent = m.name;
      connState = 'open';
      renderOverlay();
      toast(m.vs ? `You're the ${m.colorName} claw! In VS every team gets its own pile of the same random pieces` : `You're the ${m.colorName} claw, with the ${m.kit} kit`);
      break;
    case 'full': connState = 'full'; renderOverlay(); break;
    case 'st': onStatus(m); break;
    case 'inv': inv = m; renderCards(); break;
    case 'cfg': cfg = m.settings; lvInfo = m.lv || null; renderLeaderBar(); renderOverlay(); break;
    case 'toast': toast(m.text, m.big); break;
    case 'buzz': if (Array.isArray(m.p)) buzz(m.p.slice(0, 10)); break;
    case 'res': result = m; resultAt = 0; renderOverlay(); break;
    default: break;
  }
}

function onStatus(s) {
  const prev = st;
  st = s;
  // (a sheet left open would cover the new round's controls, or its result)
  if (prev && prev.ph !== s.ph && s.ph !== 'lobby') { settingsOpen = false; menuOpen = false; }
  $('#pad .clock').textContent = s.ph === 'lobby' ? 'warm-up' : s.ph === 'judge' || s.ph === 'hold' ? 'hands off!' : s.ph === 'cannon' ? 'cannons!' : fmtTime(s.tl);
  $('#pad .clock').classList.toggle('hurry', s.ph === 'play' && s.tl <= 30);
  if (s.tms) {
    // VS: every team's height, your team's in bold
    $('#pad .hgt').innerHTML = s.hs.map((h, t) => `<span style="color:${s.tms[t].color}">${t === s.tm ? `<b>${h.toFixed(1)}</b>` : h.toFixed(1)}</span>`).join('·') + ' m';
    $('#pad .hgt').classList.remove('over');
    const tm = s.tms[s.tm];
    $('#pad .me .tm').textContent = tm ? `${tm.name} team` : '';
    $('#pad .me .tm').style.background = tm ? tm.color : '';
  } else {
    $('#pad .hgt').innerHTML = `<b>${s.h.toFixed(1)}</b>/${s.f} m`;
    $('#pad .hgt').classList.toggle('over', s.h >= s.f);
    $('#pad .me .tm').textContent = '';
  }
  const state = $('#pad .claw-state');
  state.className = 'claw-state ' + ['open', 'closed', 'holding'][s.g];
  state.innerHTML = (s.fx ? '🔀 ' : '') + (s.bo ? `⚡${s.bo} ` : '') + (s.g === 2 ? `✊ ${esc(s.hn)}` : s.g === 1 ? '✊ closed' : '✋ open');
  // VS's cannon round: the stick aims and GRAB (or DROP) fires, for whoever's turn it is
  const cn = s.ph === 'cannon' ? s.cn : null;
  document.body.classList.toggle('cannon', !!cn);
  // (the controls are live while it's your turn to aim; once you've fired they grey out again)
  document.body.classList.toggle('my-shot', !!cn && cn.me && (cn.st === 'aim' || cn.st === 'intro'));
  if (cn) renderCannon(s, cn);
  // Mixed-up claws: the pad shows when left and right (and maybe up and down) are swapped
  const stick = $('#pad .stick.both');
  stick.classList.toggle('flipped', !!s.fx);
  if (stick._fx !== (s.fx || 0)) {
    stick._fx = s.fx || 0;
    $('.label', stick).innerHTML = s.fx
      ? `<span class="v">${s.fx === 2 ? '▼ rope DOWN' : '▲ rope up'}</span><span class="h">🔀 ▶ FLIPPED ◀</span><span class="v">${s.fx === 2 ? '▲ rope UP' : '▼ rope down'}</span>`
      : '<span class="v">▲ rope up</span><span class="h">◀ MOVE ▶</span><span class="v">▼ rope down</span>';
  }
  const grab = $('#pad .grab');
  grab.textContent = cn ? (cn.me && cn.st === 'aim' ? 'FIRE' : cn.me && cn.st === 'intro' ? 'GET READY' : '…') : s.g === 2 ? 'LET GO' : s.g === 1 ? 'OPEN' : 'GRAB';
  grab.classList.toggle('holding', s.g === 2);
  $('#pad .drop').classList.toggle('busy', s.au);
  for (const t of document.querySelectorAll('#pad .turn')) t.classList.toggle('off', !s.sb); // only a new piece waiting on the shelf turns
  meter('.rope', s.tn);
  meter('.grip', s.g === 2 ? s.sn : 0);
  $('#pad .grip').classList.toggle('off', s.g !== 2);
  // big numbers for the countdown
  const count = $('#count');
  if (s.cs) { count.innerHTML = '<small>Look at the TV!</small>'; count.className = 'show tv'; }
  else if (s.ph === 'countdown') { count.textContent = s.cd; count.className = 'show'; }
  else if (s.ph === 'hold') { count.innerHTML = `${s.cd}<small>hands off!</small>`; count.className = 'show hold'; }
  else if (prev?.ph === 'countdown' && s.ph === 'play') { count.textContent = 'GO!'; count.className = 'show go'; setTimeout(() => { if (st?.ph === 'play') count.className = ''; }, 900); }
  else if (s.ph !== 'play' || !count.classList.contains('go')) count.className = '';
  // the pieces wait: for the last one to leave the shelf, or in VS for the few seconds between pieces
  const invBox = $('#pad .inventory');
  if (s.nx > (prev?.nx || 0)) waitTotal = s.nx;
  const waiting = !s.sb && s.nx > 0;
  invBox.classList.toggle('busy', !!s.sb);
  invBox.classList.toggle('wait', waiting);
  invBox.dataset.label = s.sb ? 'Pick up your piece first' : waiting ? `Next piece in ${Math.ceil(s.nx)} s` : '';
  invBox.style.setProperty('--k', waiting && waitTotal > 0 ? (1 - s.nx / waitTotal).toFixed(3) : 1);
  if (s.ph !== 'result') { result = null; resultHidden = false; }
  if (!prev || prev.ph !== s.ph || prev.ld !== s.ld || prev.free !== s.free || prev.lv !== s.lv || prev.md !== s.md || prev.tm !== s.tm || prev.ok !== s.ok || prev.pz !== s.pz) { renderLeaderBar(); renderCards(); renderOverlay(); }
  else if (prev.gl !== s.gl) renderLeaderBar();
}

function meter(sel, v) {
  const i = $(`#pad .meter${sel} i`);
  i.style.width = `${Math.round(Math.min(1, v) * 100)}%`;
  i.style.background = v > 0.75 ? '#ff4d5e' : v > 0.45 ? '#ffb21e' : '#2fd27a';
}

// ---------- pieces ----------

function renderCards() {
  const box = $('#pad .cards');
  const free = st?.free;
  box.innerHTML = '';
  inv.items.forEach((it, k) => {
    const def = PIECES[it.id];
    if (!def) return;
    const b = document.createElement('button');
    b.className = 'card' + (it.sp ? ' special' : '') + (def.special === 'boost' ? ' boost' : '') + (!free && it.n <= 0 ? ' empty' : '');
    // (VS: a power-up with a TEAM tag is your team's own; the other teams got the same one)
    const tc = it.tm && st?.tms ? st.tms[st.tm]?.color : '';
    b.innerHTML = `${pieceIcon(it.id, spawnAngle)}<span class="nm">${esc(def.name)}</span><span class="n">${free ? '∞' : '×' + it.n}</span>${it.tm ? `<span class="tg" style="--tc:${tc || '#1e1533'}">TEAM</span>` : ''}`;
    b.onclick = () => {
      if (!free && it.n <= 0) { toast(`No ${def.name} left`); return; }
      // (the Super Claw doesn't go on the shelf, so it never has to wait)
      if (def.special !== 'boost' && st?.sb) { toast(`Pick up the piece on your ${st.hb ? 'hover boat' : 'truck'} first`); buzz(40); return; }
      if (def.special !== 'boost' && st?.nx > 0) { toast(`Your next piece is ready in ${Math.ceil(st.nx)} s`); buzz(40); return; }
      send({ t: 'spawn', k, a: spawnAngle * Math.PI / 4 });
      buzz(12);
      b.classList.remove('tapped'); void b.offsetWidth; b.classList.add('tapped');
    };
    box.appendChild(b);
  });
  $('#pad .angle b').textContent = `${spawnAngle * 45}°`;
}

$('#pad .angle').onclick = () => { spawnAngle = (spawnAngle + 1) % 8; renderCards(); buzz(8); };

// ---------- VS: the cannon round ----------
// whose turn it is, big; in a one-on-one, a cannonball for each of your shots; ▲ ▼ move the cannon up and
// down its wall; the joystick sets the direction (which way you push it) and the power (how far)

const AIM = { amin: -0.6, amax: 1.4 }; // (the same limits as the cannon on the TV)
const aim = { a: 0.35, p: 0.5, fc: 1, dragging: false, sentAt: 0 };

function renderCannon(s, cn) {
  const tg = s.tms[cn.tg], tname = tg ? tg.name : '';
  const banner = $('#pad .turn-banner');
  banner.className = 'turn-banner ' + (cn.st === 'done' ? 'done' : cn.me && cn.st !== 'fly' && cn.st !== 'after' ? 'mine' : 'theirs');
  banner.style.setProperty('--tc', tg ? tg.color : '#fff');
  const fired = cn.st === 'fly' || cn.st === 'after';
  const big = cn.st === 'done' ? '💥 Last shot fired!' : cn.me ? (fired ? '💥 FIRED!' : '🎯 YOUR TURN!') : `⏳ ${esc(cn.sh)}'s turn`;
  const sub = cn.st === 'done' ? 'Let\'s see what\'s still standing…'
    : cn.me ? (fired ? 'Watch the TV…' : `Fire at the <b>${esc(tname)}</b> tower${cn.st === 'aim' ? ` · <em>${cn.tl} s</em>` : ' · get ready'}`)
    : `${fired ? 'fired' : 'firing'} at the <b>${esc(tname)}</b> tower${cn.tg === s.tm ? ' (yours!)' : ''}`;
  const html = `<b>${big}</b><span>${sub}</span>`;
  if (banner._html !== html) { banner.innerHTML = html; banner._html = html; }
  // the shot counter (a one-on-one: two shots each)
  const shots = $('#pad .cannon-pad .shots');
  const [used, total] = cn.ms || [0, 0];
  const sh = total > 1 ? `Your shots <span class="balls">${Array.from({ length: total }, (_, i) => `<i class="${i < used ? 'used' : ''}"></i>`).join('')}</span> <b>${total - used}</b> left` : '';
  if (shots._html !== sh) { shots.innerHTML = sh; shots._html = sh; }
  shots.style.display = sh ? '' : 'none';
  // the cannon's height on its wall
  $('#pad .lift .track i').style.bottom = `${Math.round(Math.max(0, Math.min(1, cn.gh || 0)) * 100)}%`;
  aim.fc = cn.fc || 1;
  if (!aim.dragging) { aim.a = cn.a; aim.p = cn.p; }
  drawAim();
}

function drawAim() {
  const svg = $('#pad .aimstick svg'), f = aim.fc;
  const pt = (a, r) => `${(f * Math.cos(a) * r).toFixed(3)} ${(-Math.sin(a) * r).toFixed(3)}`;
  const sweep = f > 0 ? 0 : 1; // (mirrored when the cannon faces left)
  if (svg._fc !== f) {
    svg._fc = f;
    $('.wedge', svg).setAttribute('d', `M0 0 L${pt(AIM.amin, 1)} A1 1 0 0 ${sweep} ${pt(AIM.amax, 1)} Z`);
    $('.rings', svg).setAttribute('d', [0.35, 0.68].map((r) => `M${pt(AIM.amin, r)} A${r} ${r} 0 0 ${sweep} ${pt(AIM.amax, r)}`).join(' '));
  }
  const r = 0.15 + 0.85 * aim.p;
  const [x, y] = pt(aim.a, r).split(' ');
  const knob = $('.knob', svg), barrel = $('.barrel', svg);
  knob.setAttribute('cx', x); knob.setAttribute('cy', y);
  barrel.setAttribute('x2', x); barrel.setAttribute('y2', y);
  const deg = Math.round(aim.a * 180 / Math.PI);
  $('#pad .aimstick .readout').innerHTML = `power <b>${Math.round(aim.p * 100)}%</b> · ${deg >= 0 ? `${deg}° up` : `${-deg}° down`}`;
}

function sendAim(force = false) {
  const now = performance.now();
  if (!force && now - aim.sentAt < 40) return;
  aim.sentAt = now;
  send({ t: 'aim', a: Math.round(aim.a * 1000) / 1000, p: Math.round(aim.p * 1000) / 1000 });
}

// the joystick: wherever the thumb is (in the circle) sets the aim, and it stays there when let go
(function aimStick() {
  const el = $('#pad .aimstick'), svg = $('svg', el);
  let id = null;
  const set = (e) => {
    const r = svg.getBoundingClientRect(), R = Math.min(r.width, r.height) / 2 / 1.05; // (the dial fits the shorter side)
    const dx = (e.clientX - (r.left + r.width / 2)) / R, dy = (e.clientY - (r.top + r.height / 2)) / R;
    const d = Math.hypot(dx, dy);
    if (d < 0.12) return; // (too close to the middle to tell which way)
    // pushed backwards (away from the tower) it keeps pointing forwards, as near as it can
    let a = Math.atan2(-dy, dx * aim.fc);
    a = Math.max(AIM.amin, Math.min(AIM.amax, a));
    aim.a = a;
    aim.p = Math.max(0, Math.min(1, (d - 0.15) / 0.85));
    drawAim();
    sendAim();
  };
  el.addEventListener('pointerdown', (e) => {
    if (id !== null || !document.body.classList.contains('my-shot')) return;
    id = e.pointerId;
    try { el.setPointerCapture(id); } catch { /* fine without */ }
    aim.dragging = true;
    el.classList.add('active');
    set(e);
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    el.classList.remove('active');
    sendAim(true);
    setTimeout(() => { aim.dragging = false; }, 250); // (until the TV has the last of it)
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, end);
})();

// ---------- the sticks ----------

const input = { mx: 0, ry: 0, sentMx: 0, sentRy: 0, sentAt: 0 };

// one big pad: drag left/right to move the claw, up/down to reel the rope, diagonally for both.
// It works from wherever the thumb lands, so there's no need to look at it.
function stick(el) {
  const knob = el.querySelector('.knob');
  let id = null, x0 = 0, y0 = 0;
  const range = () => Math.min(90, Math.min(el.clientWidth, el.clientHeight) * 0.3);
  // each direction has its own small dead zone, so moving sideways doesn't nudge the rope
  const shape = (v) => { const dead = 0.15; return Math.abs(v) < dead ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - dead) / (1 - dead)); };
  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId;
    try { el.setPointerCapture(id); } catch { /* some browsers refuse; the pad still works without it */ }
    const r = el.getBoundingClientRect();
    x0 = e.clientX; y0 = e.clientY;
    el.classList.add('active');
    knob.style.left = `${x0 - r.left}px`; knob.style.top = `${y0 - r.top}px`;
    el.style.setProperty('--ox', `${x0 - r.left}px`); el.style.setProperty('--oy', `${y0 - r.top}px`);
    e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const r = el.getBoundingClientRect();
    const R = range();
    let dx = e.clientX - x0, dy = e.clientY - y0;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.left = `${x0 - r.left + dx}px`; knob.style.top = `${y0 - r.top + dy}px`;
    input.mx = shape(dx / R);
    input.ry = shape(-dy / R);
    pushInput();
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    el.classList.remove('active');
    input.mx = 0; input.ry = 0;
    pushInput();
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, end); // (lost: another screen came up over it)
}
stick($('#pad .stick.both'));

function pushInput(force = false) {
  const now = performance.now();
  const changed = Math.abs(input.mx - input.sentMx) > 0.04 || Math.abs(input.ry - input.sentRy) > 0.04;
  const zeroed = (input.mx === 0 && input.sentMx !== 0) || (input.ry === 0 && input.sentRy !== 0);
  if (force || zeroed || (changed && now - input.sentAt > 33)) {
    send({ t: 'in', mx: Math.round(input.mx * 100) / 100, ry: Math.round(input.ry * 100) / 100 });
    input.sentMx = input.mx; input.sentRy = input.ry; input.sentAt = now;
  }
}
// keep the TV in step even if a message goes missing
setInterval(() => { if (input.mx || input.ry || input.sentMx || input.sentRy) pushInput(true); }, 200);

// ---------- buttons ----------

function press(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('down'); buzz(10); down(); });
  const release = () => { if (el.classList.contains('down')) { el.classList.remove('down'); up?.(); } };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}
press($('#pad .grab'), () => send({ t: 'grab' }));
// the cannon round: hold ▲ or ▼ to move the cannon up or down its wall
for (const [sel, d] of [['#pad .lift .lift-up', 1], ['#pad .lift .lift-dn', -1]]) press($(sel), () => { input.ry = d; pushInput(true); }, () => { input.ry = 0; pushInput(true); });
press($('#pad .drop'), () => send({ t: 'drop' }));
for (const b of document.querySelectorAll('#pad .turn')) press(b, () => send({ t: 'rot', d: Number(b.dataset.d) }), () => send({ t: 'rotEnd' }));
$('#pad .menu-btn').onclick = () => { menuOpen = !menuOpen; askRestart = false; renderOverlay(); };

// ---------- the leader's controls ----------

// (modes: which game modes have the setting)
const SETTINGS = {
  roundTime: { title: 'Round time', opts: [120, 180, 240, 300, 360], show: fmtTime, modes: ['free', 'vs'] },
  difficulty: { title: 'Finish line', opts: ['easy', 'normal', 'hard'], show: (v) => ({ easy: 'Low', normal: 'Medium', hard: 'High' }[v]), modes: ['free'] },
  powerups: { title: 'Power-ups', opts: [true, false], show: (v) => (v ? 'On' : 'Off'), modes: ['free', 'vs'] },
  cannons: { title: 'Cannons after building', opts: [true, false], show: (v) => (v ? 'On' : 'Off'), modes: ['vs'] },
};
let menuOpen = false;
let settingsOpen = false;
let askRestart = false; // the menu's Restart was tapped once: ask before ending everyone's round
let connDetail = '';   // how far the connection got: server, tv, hello
let connSince = 0;
let lvInfo = null;      // Levels mode: which levels there are, which are unlocked and done
let resultAt = 0;        // when this result was first shown (its helicopter isn't sent off again each time it's drawn)
let heliOn = null, heliTrip = null; // the level list's helicopter: the level it's at, and the flight it's on
let resultHidden = false; // the results were put away to smash the tower

function renderLeaderBar() {
  const bar = $('#pad .leader-bar');
  if (!st) { bar.innerHTML = ''; return; }
  if (st.ph === 'lobby' && st.gl && st.ld) {
    bar.innerHTML = `<div class="lvname">${uiIcon('trophy')} Record builds on the TV</div>` + '<button data-bar="gprev">◀</button><button data-bar="gnext">▶</button><button class="settings" data-bar="gclose">✕ Close</button>';
  } else if (st.ph === 'lobby') {
    const tm = st.tms && st.tms[st.tm];
    const what = st.md === 'levels' && st.lv ? `<div class="lvname">${esc(st.lv)}</div>`
      : st.md === 'vs' ? `<div class="lvname">${uiIcon('vs')} VS${tm ? ` · you're on the <b style="color:${tm.color}">${tm.name}</b> team` : ''}${st.ok ? '' : ' · needs 2, 3, 4 or 6 players'}</div>` : '';
    bar.innerHTML = what + (st.ld
      ? `<button class="start">▶ START</button><button class="settings">${uiIcon('gear')} ${st.md === 'levels' ? 'Levels' : 'Settings'}</button>`
      : `<div class="wait">Warm up! The leader starts the round.</div>`);
  } else if (st.ph === 'result' && resultHidden) {
    bar.innerHTML = `<button class="settings" data-bar="results">${uiIcon('flag')} Results</button>` + (st.ld ? `<button class="start" data-bar="again">▶ Again</button>` : '');
  } else bar.innerHTML = '';
  bar.querySelector('[data-bar=results]')?.addEventListener('click', () => { resultHidden = false; renderOverlay(); renderLeaderBar(); });
  bar.querySelector('[data-bar=again]')?.addEventListener('click', () => send({ t: 'start' }));
  bar.querySelector('[data-bar=gprev]')?.addEventListener('click', () => send({ t: 'gallery', step: -1 }));
  bar.querySelector('[data-bar=gnext]')?.addEventListener('click', () => send({ t: 'gallery', step: 1 }));
  bar.querySelector('[data-bar=gclose]')?.addEventListener('click', () => send({ t: 'gallery', on: false }));
  bar.querySelector('.start')?.addEventListener('click', () => send({ t: 'start' }));
  bar.querySelector('.settings')?.addEventListener('click', () => { settingsOpen = true; renderOverlay(); $('#overlay').scrollTop = 0; });
}

// how to play: the pictures, then the finer points
const HOW = [['Join', 'You\'re in! More players can scan the code on the TV.'], ['Pick a piece', 'Tap one: it lands on your truck. One at a time.'], ['Grab it', 'Drag the big pad to move the claw and the rope, then GRAB. DROP does it by itself.'], ['Build up', 'Everyone builds the same tower. Get it over the line, and it has to stand!']];
const helpHtml = () => `<div class="help"><h3>How to play</h3><div class="how">${HOW.map(([t, d], i) => `<div>${howArt(i)}<b>${t}</b><p>${d}</p></div>`).join('')}</div>` +
  '<p><b>⟲ ⟳</b> turn the new piece on your truck. Once it\'s been picked up, it can\'t be turned any more, not even back on the truck.</p>' +
  '<p><b>Columns</b> and long pieces go up fast when you stand them on end, but there are only a few for the whole crew: never enough to reach the line. Build with blocks!</p>' +
  '<p><b>VS</b>: your team builds its own tower from its own pile of random pieces, a new mix every round: 1 to 3 columns and a ton of others. The other team gets exactly the same ones. You get a piece every 5 seconds. Power-ups tagged TEAM are your team\'s alone (the other team gets the same ones). The taller tower wins.</p>' +
  '<p><b>Cannons</b> (VS): when the time is up, everyone gets a shot at the other towers. ▲ ▼ move your cannon up and down its wall, the joystick sets the direction and the power (push further for more), then press FIRE. Knock out the piece that\'s holding a tower up!</p>' +
  '<p class="keys-hint"><b>On a computer</b>: arrow keys or WASD move the claw and the rope, Space grabs, X drops, Q/E turn, 1–9 take a piece.</p></div>';

// the level list's helicopter flies from the level it was at to the one that's picked now. (The list is drawn again
// whenever something changes, such as the TV's answer to a tap: a flight that has begun just carries on)
function flyHeli(o) {
  const heli = o.querySelector('.levels .heli');
  if (!heli?.animate || !lvInfo) return;
  const now = performance.now(), tile = (id) => o.querySelector(`.levels [data-level="${id}"]`), at = tile(lvInfo.level);
  if (heliOn !== null && heliOn !== lvInfo.level && tile(heliOn)) {
    // (from where it is, even if that's in mid-air)
    let y = tile(heliOn).offsetTop;
    if (heliTrip && now < heliTrip.t0 + heliTrip.ms) { const u = (now - heliTrip.t0) / heliTrip.ms; y += (heliTrip.y - y) * (1 - u * u * (3 - 2 * u)); }
    heliTrip = { y, t0: now, ms: Math.min(1150, 420 + 105 * Math.abs(y - at.offsetTop) / 58) };
  }
  heliOn = lvInfo.level;
  if (!heliTrip || now >= heliTrip.t0 + heliTrip.ms) { heliTrip = null; return; }
  const dy = heliTrip.y - at.offsetTop, lean = 9 * Math.sign(dy) * -1;
  const fly = heli.animate([{ transform: `translateY(${dy}px) rotate(0deg)` }, { transform: `translateY(${dy * 0.7}px) rotate(${lean}deg)`, offset: 0.35 }, { transform: 'translateY(0px) rotate(0deg)' }], { duration: heliTrip.ms, easing: 'ease-in-out' });
  fly.currentTime = now - heliTrip.t0;
}

function renderOverlay() {
  const o = $('#overlay');
  let html = '';
  if (connState === 'full') html = `<h2>The game is full</h2><p>Eight claws are already taken. Try again when someone leaves.</p><button class="big" data-act="retry">Try again</button>`;
  else if (connState === 'noroom') html = `<h2>No game with code ${esc(cleanCode(codeIn.value))}</h2><p>Check the code on the TV. Still trying…</p><button data-act="code">Change the code</button>`;
  else if (connState === 'offline') html = `<h2>Can't reach the internet</h2><p>Phones need Wi-Fi or data to find the TV. Still trying…</p><button data-act="code">Change the code</button>`;
  else if (connState === 'connecting' || connState === 'reconnecting' || (connState === 'open' && !me)) {
    // say which step it's on, so a stuck connection can be told apart
    const steps = [['server', 'Reaching the game server'], ['tv', `Looking for the TV (room ${esc(cleanCode(codeIn.value))})`], ['hello', 'Connected: waiting for the TV to answer']];
    if (connDetail === 'relay') steps[1] = ['relay', `Trying the backup route to the TV (room ${esc(cleanCode(codeIn.value))})`];
    const link = connDetail.startsWith('link:') ? connDetail.slice(5) : '';
    const at = connState === 'open' ? 2 : link ? 1 : Math.max(0, steps.findIndex(([k]) => k === connDetail));
    const slow = connSince && Date.now() - connSince > 20000;
    html = `<div class="spinner"></div><h2>${connState === 'reconnecting' ? 'Reconnecting…' : 'Connecting to the TV…'}</h2>` +
      `<ol class="steps">${steps.map(([, t], i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${t}</li>`).join('')}</ol>` +
      (link ? `<p class="small">Line to the TV: <b>${esc({ new: 'starting', checking: 'trying the ways through', connected: 'connected', completed: 'connected', failed: 'no way through (the network blocks it)', disconnected: 'dropped', closed: 'closed' }[link] || link)}</b></p>` : '') +
      (slow ? `<p class="small">${link === 'failed' ? 'The TV and this device can\'t reach each other on this network: try both on the same Wi-Fi, or turn off a VPN, Private Relay or Lockdown Mode on this device.' : at === 0 ? 'The game server can\'t be reached: check this device\'s Wi-Fi, and try turning off a VPN, Private Relay or content blocker.' : at === 1 ? 'The TV isn\'t answering: check the room code on the TV, and that the TV page is still open.' : 'The TV saw you but hasn\'t answered: reload the TV page and try again.'}</p>` : '') +
      `<button data-act="retry">Try again</button><button data-act="code">Change the code</button>`;
  }
  else if (st?.pz) html = `<h2>Paused</h2><p>Someone opened the menu on the TV.</p>` + (st.ld ? '<button class="big" data-act="resume">Carry on</button>' : '<p class="small">Hang on…</p>');
  else if (settingsOpen && st?.ld && cfg) {
    const mode = lvInfo?.mode || 'free';
    html = `<h2>Game mode</h2><div class="setting"><div class="opts"><button class="${mode === 'free' ? 'sel' : ''}" data-mode="free">Free Play</button><button class="${mode === 'levels' ? 'sel' : ''}" data-mode="levels">Levels</button><button class="${mode === 'vs' ? 'sel' : ''}" data-mode="vs">VS</button></div></div>`;
    if (mode === 'vs') html += '<p class="small">Teams build side by side. Every team gets its own pile of the same random pieces (a new mix every round) and the same power-ups. One piece every 5 seconds each. The taller tower wins. 2, 3, 4 or 6 players.</p>';
    if (mode === 'levels' && lvInfo) {
      html += '<div class="levels">' + lvInfo.list.map((l) => {
        const locked = l.id > lvInfo.unlocked;
        return `<button class="lv ${lvInfo.level === l.id ? 'sel' : ''} ${l.done ? 'done' : ''}" ${locked ? 'disabled' : ''} data-level="${l.id}">${lvInfo.level === l.id ? `<span class="heli">${heliArt()}</span>` : ''}${levelArt(l.id)}<b>${l.id}</b> ${locked ? lockIcon() : ''}${esc(l.name)}${l.done ? ` <span class="best">✓ ${l.best !== null ? fmtTime(l.best) : ''}</span>` : ''}</button>`;
      }).join('') + `<button class="lv ${lvInfo.level === 'remix' ? 'sel' : ''}" ${lvInfo.remix ? '' : 'disabled'} data-level="remix">${lvInfo.level === 'remix' ? `<span class="heli">${heliArt()}</span>` : ''}${levelArt('remix')}${lvInfo.remix ? '' : lockIcon()}Endless Remix${lvInfo.remix ? ` <span class="best">${lvInfo.remixWins} won</span>` : ` <span class="best">beat Level ${REMIX_AFTER}</span>`}</button></div>`;
      html += `<button data-act="gallery">${uiIcon('trophy')} Show the record builds on the TV</button>` + '<button class="big" data-act="close">Done</button>';
    } else html += '<h2>Settings</h2>' + Object.entries(SETTINGS).filter(([, s]) => s.modes.includes(mode === 'vs' ? 'vs' : 'free')).map(([k, s]) => `<div class="setting"><div class="t">${s.title}</div><div class="opts">${s.opts.map((v) => `<button class="${cfg[k] === v ? 'sel' : ''}" data-set="${k}" data-val='${JSON.stringify(v)}'>${s.show(v)}</button>`).join('')}</div></div>`).join('') + '<button class="big" data-act="close">Done</button>';
  } else if (st?.ph === 'result' && result && result.lv && !resultHidden) {
    const L = result.lv;
    html = `<h2 class="${result.ok ? 'win' : 'lose'}">${result.ok ? 'LEVEL COMPLETE!' : 'LEVEL FAILED'}</h2>` +
      (result.ok && L.next && L.next !== L.id ? tripArt(L.id, L.next, resultAt ? (performance.now() - resultAt) / 1000 : 0) : `<div class="lvbig">${levelArt(L.id)}</div>`) + `<p>${L.id === 'remix' ? esc(L.name) : `Level ${L.id}: ${esc(L.name)}`}</p>` +
      (result.ok ? `<p>in <b>${fmtTime(L.time)}</b>${L.best ? ' · <b>new best!</b>' : ''}</p>` : `<p>${result.h.toFixed(1)} m of ${result.f.toFixed(1)} m</p>`) +
      (L.unlocked ? `<p class="awards">🔓 ${L.unlocked === 'remix' ? 'Endless Remix' : 'Level ' + L.unlocked}${L.remixOpen ? ' and the Endless Remix' : ''} unlocked!</p>` : '') +
      (L.allDone ? `<p class="awards">${uiIcon('trophy')} Every level beaten!</p>` : '') +
      (st.ld
        ? (result.ok && L.next ? `<button class="big" data-act="next">${L.next === 'remix' ? 'Endless Remix ▶' : 'Next level ▶'}</button><button data-act="again">Retry</button>` : `<button class="big" data-act="again">Retry</button>`) + `<button data-act="lobby">Level select</button>`
        : `<p class="small">Waiting for the leader…</p>`) +
      `<button data-act="hide">${uiIcon('smash')} Smash the tower</button>`;
  } else if (st?.ph === 'result' && result && result.vs && !resultHidden) {
    const V = result.vs, w = V.winner >= 0 ? V.teams[V.winner] : null;
    html = `<h2 class="${w && V.winner === V.mine ? 'win' : w ? 'lose' : ''}">${!w ? 'IT\'S A DRAW!' : V.winner === V.mine ? 'YOUR TEAM WINS!' : `${esc(w.name.toUpperCase())} TEAM WINS`}</h2>` +
      V.teams.map((t, i) => `<p class="team-line" style="--c:${t.color}">${i === V.winner ? '👑 ' : ''}<b>${esc(t.name)}</b>${i === V.mine ? ' (you)' : ''}: <b>${t.h.toFixed(1)} m</b>${V.cannons && t.before !== null && t.before - t.h > 0.05 ? ` <span class="small">(was ${t.before.toFixed(1)})</span>` : ''}</p>`).join('') +
      `<p>You placed ${result.placed} piece${result.placed === 1 ? '' : 's'}</p>` +
      (result.awards.length ? `<p class="awards">${result.awards.map((a) => `${uiIcon('medal')} ${esc(a)}`).join('<br>')}</p>` : '') +
      (st.ld ? `<button class="big" data-act="again">Rematch</button><button data-act="lobby">Change settings</button>` : `<p class="small">Waiting for the leader…</p>`) +
      `<button data-act="hide">${uiIcon('smash')} Smash the towers</button>`;
  } else if (st?.ph === 'result' && result && !resultHidden) {
    html = `<h2 class="${result.ok ? 'win' : 'lose'}">${result.ok ? 'THE TOWER STANDS!' : 'NOT TALL ENOUGH'}</h2>` +
      (result.ok ? `<div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= result.stars ? 'on' : ''}">★</span>`).join('')}</div>` : '') +
      (result.early ? `<p><b>Finished with ${fmtTime(result.left)} to spare!</b></p>` : '') + `<p>${result.h.toFixed(1)} m of ${result.f} m · you placed ${result.placed} piece${result.placed === 1 ? '' : 's'}</p>` +
      (result.awards.length ? `<p class="awards">${result.awards.map((a) => `${uiIcon('medal')} ${esc(a)}`).join('<br>')}</p>` : '') +
      (st.ld ? `<button class="big" data-act="again">Play again</button><button data-act="lobby">Change settings</button>` : `<p class="small">Waiting for the leader to play again…</p>`) +
      `<button data-act="hide">${uiIcon('smash')} Smash the tower</button>`;
  } else if (menuOpen) {
    html = `<h2>Menu</h2><p>You are <b class="mine">${esc(me?.name || '')}</b> (${esc(me?.colorName || '')} claw)</p>` +
      `<label class="rename">Name <input maxlength="12" value="${esc(me?.name || '')}"><button data-act="rename">Save</button></label>` +
      (st?.ld && (st.ph === 'play' || st.ph === 'countdown' || st.ph === 'hold') ? `<button data-act="restart">${askRestart ? 'Restart for everyone? Tap again' : 'Restart the round'}</button>` : '') +
      `<button data-act="fullscreen">Full screen</button><button data-act="code">Leave the game</button><button class="big" data-act="close">Back</button>` +
      helpHtml();
  }
  // (the same as before: leave it be, or a name being typed would be lost whenever the TV sends something)
  const key = html.replace(/--late:[^"]*/, '');
  if (key !== o._key) { o.innerHTML = html && `<div class="paper">${html}</div>`; o._key = key; }
  o.classList.toggle('show', !!html);
  if (!resultAt && o.querySelector('.trip')) resultAt = performance.now();
  flyHeli(o);
  o.classList.toggle('dismissable', !!html && !st?.pz && !['connecting', 'reconnecting', 'noroom', 'offline', 'full'].includes(connState));
}

$('#overlay').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.set) { send({ t: 'set', key: t.dataset.set, val: JSON.parse(t.dataset.val) }); cfg = { ...cfg, [t.dataset.set]: JSON.parse(t.dataset.val) }; renderOverlay(); return; }
  if (t.dataset.mode) { send({ t: 'mode', m: t.dataset.mode }); if (lvInfo) lvInfo = { ...lvInfo, mode: t.dataset.mode }; renderOverlay(); return; }
  if (t.dataset.level) { const id = t.dataset.level === 'remix' ? 'remix' : Number(t.dataset.level); send({ t: 'level', id }); if (lvInfo) lvInfo = { ...lvInfo, mode: 'levels', level: id }; renderOverlay(); return; }
  switch (t.dataset.act) {
    case 'retry': connSince = 0; join(); break;
    case 'next': send({ t: 'next' }); break;
    case 'code': link?.close(); link = null; me = null; st = null; result = null; lvInfo = null; cfg = null; inv = { items: [] }; heliOn = null; settingsOpen = false; resultHidden = false; connSince = 0; connState = 'idle'; menuOpen = false; renderOverlay(); show('join'); break;
    case 'close': settingsOpen = false; menuOpen = false; renderOverlay(); break;
    case 'gallery': send({ t: 'gallery', on: true }); settingsOpen = false; renderOverlay(); break;
    case 'again': send({ t: 'start' }); break;
    case 'resume': send({ t: 'resume' }); break;
    case 'lobby': send({ t: 'lobby' }); break;
    case 'hide': resultHidden = true; send({ t: 'smash', on: true }); renderOverlay(); renderLeaderBar(); break;
    case 'show-results': resultHidden = false; renderOverlay(); renderLeaderBar(); break;
    case 'restart': // (asked with a second tap: pages inside a platform's frame may not open a confirm box)
      if (!askRestart) askRestart = true;
      else { send({ t: 'restart' }); askRestart = false; menuOpen = false; }
      renderOverlay();
      break;
    case 'fullscreen': document.documentElement.requestFullscreen?.().catch(() => {}); menuOpen = false; renderOverlay(); break;
    case 'rename': {
      const v = t.parentElement.querySelector('input').value.trim().slice(0, 12);
      if (v) { send({ t: 'name', name: v }); store.set('name', v); nameIn.value = v; if (hello) hello.name = v; if (me) me.name = v; $('#pad .nm').textContent = v; }
      menuOpen = false; renderOverlay();
      break;
    }
    default: break;
  }
});

setInterval(() => { if (connSince && !me && link) renderOverlay(); }, 5000);

// ---------- little things ----------

let toastTimer = 0;
function toast(text, big = false) {
  const t = $('#toast');
  t.textContent = text;
  t.className = 'show' + (big ? ' big' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, big ? 4500 : 2600);
}

let wake = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch { /* not allowed */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && link) keepAwake(); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

// if anything goes wrong, say so on screen (an error on a phone is otherwise invisible)
function showError(msg) {
  let bar = document.getElementById('err-bar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'err-bar'; document.body.appendChild(bar); bar.onclick = () => bar.remove(); }
  bar.textContent = `Something went wrong: ${String(msg).slice(0, 160)} (tap to hide)`;
}
addEventListener('error', (e) => showError(e.message || e.error || 'unknown error'));
addEventListener('unhandledrejection', (e) => showError((e.reason && e.reason.message) || e.reason || 'unknown error'));

// ---------- on a computer: the keyboard works too ----------
// arrows or WASD move the claw and the rope, Space grabs, X drops, Q/E turn, 1–9 take a piece
const keysDown = new Set();
function keyInput() {
  const k = (a, b) => keysDown.has(a) || keysDown.has(b);
  input.mx = (k('arrowright', 'd') ? 1 : 0) - (k('arrowleft', 'a') ? 1 : 0);
  input.ry = (k('arrowup', 'w') ? 1 : 0) - (k('arrowdown', 's') ? 1 : 0);
  pushInput(true);
}
addEventListener('keydown', (e) => {
  if (!link || e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  // the cannon round: ◀ ▶ tilt the barrel, Q / E less or more power (▲ ▼ move the cannon)
  if (document.body.classList.contains('my-shot') && ['arrowleft', 'arrowright', 'a', 'd', 'q', 'e'].includes(key)) {
    e.preventDefault();
    if (key === 'q' || key === 'e') aim.p = Math.max(0, Math.min(1, aim.p + (key === 'e' ? 0.05 : -0.05)));
    else aim.a = Math.max(AIM.amin, Math.min(AIM.amax, aim.a + (key === 'arrowright' || key === 'd' ? -1 : 1) * aim.fc * 0.087));
    aim.dragging = true;
    clearTimeout(aim.keyT);
    aim.keyT = setTimeout(() => { aim.dragging = false; }, 400);
    drawAim();
    sendAim(true);
    return;
  }
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(key)) {
    e.preventDefault();
    if (!keysDown.has(key)) { keysDown.add(key); keyInput(); }
    return;
  }
  if (e.repeat) return;
  if (key === ' ') { e.preventDefault(); send({ t: 'grab' }); }
  else if (key === 'x') send({ t: 'drop' });
  else if (key === 'q') send({ t: 'rot', d: 1 });
  else if (key === 'e') send({ t: 'rot', d: -1 });
  else if (/^[1-9]$/.test(key)) document.querySelectorAll('#pad .cards .card')[Number(key) - 1]?.click();
});
addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (keysDown.delete(key)) keyInput();
  if (key === 'q' || key === 'e') send({ t: 'rotEnd' });
});
addEventListener('blur', () => { if (keysDown.size) { keysDown.clear(); keyInput(); } });
if (matchMedia('(pointer: fine)').matches) document.body.classList.add('has-keys');
// a touch-screen computer: a bigger controller, for fingers
if ((navigator.maxTouchPoints || 0) > 0 || matchMedia('(any-pointer: coarse)').matches) document.body.classList.add('touch-big');
document.addEventListener('dblclick', (e) => e.preventDefault());

show('join');
if (params.has('join') && codeIn.value.length === 4 && store.get('name')) join();
else if (codeIn.value.length === 4) nameIn.focus();

window.__pad = { send, get state() { return { st, inv, me, connState, cfg, result }; } };
