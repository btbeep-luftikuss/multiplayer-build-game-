// Everything on the TV that isn't 3D: the timer, the height meter, name tags over the claws, banners,
// the lobby (how to join, players, settings) and the results.
import { PIECES } from '../shared/pieces.js';
import { SETTING_CHOICES, vsPlayable, teamInfo } from '../sim/game.js';
import { LEVELS, REMIX, MOD_INFO } from '../shared/levels.js';
import { levelArt, modIcon, lockIcon, logoArt, uiIcon, heliArt, tripArt } from '../shared/art.js';
import { drawQR } from './qr.js';
import { pieceIcon } from '../shared/icon.js';
import { LAYOUT } from '../sim/sim.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const m1 = (v) => String(Math.round(v * 10) / 10); // metres to one decimal place
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// (modes: which game modes have the setting)
const SETTING_LABELS = {
  roundTime: { title: 'Round time', show: (v) => fmtTime(v), modes: ['free', 'vs'] },
  difficulty: { title: 'Finish line', show: (v) => ({ easy: 'Low', normal: 'Medium', hard: 'High' }[v]), modes: ['free'] },
  powerups: { title: 'Power-ups', show: (v) => (v ? 'On' : 'Off'), modes: ['free', 'vs'] },
  cannons: { title: 'Cannons', show: (v) => (v ? 'On' : 'Off'), modes: ['vs'] },
};

export class Hud {
  constructor(root, actions) {
    this.root = root;
    this.actions = actions;
    this.tags = new Map();
    this.bannerTimer = 0;
    this.lastPlayersKey = null;
    this.lastSettingsKey = '';
    this.lastResult = null;
    root.innerHTML = `
      <div id="hud">
        <div id="join-chip"><canvas width="160" height="160"></canvas><div><div class="small">Join on your phone</div><div class="code"></div><div class="url"></div></div></div>
        <div id="timer"><span class="t">4:00</span><span class="sub"></span></div>
        <div id="meter"><div class="track"><div class="fill"></div><div class="goal"><span>FINISH</span></div><div class="best"></div></div><div class="label"></div></div>
        <div id="finish-label">FINISH <b></b></div>
        <div id="height-label"></div>
        <div id="team-labels"></div>
        <div id="cannon-bar"></div>
        <div id="level-chip"><b class="name"></b><span class="mods"></span></div>
        <div id="level-intro"></div>
        <div id="zone-label">${modIcon('gravity')} LOW GRAVITY</div>
        <div id="gap-label">${modIcon('bridge')} ONLY WHAT'S OVER THE GAP COUNTS</div>
        <div id="smash-bar"></div>
        <div id="tags"></div>
        <div id="pops"></div>
        <div id="banner"></div>
        <div id="feed"></div>
        <div id="key-bar"><div class="msg"></div><div class="cards"></div><div class="keys"></div></div>
        <div id="seats"><ul class="players"></ul><p class="tip"></p></div>
        <button id="menu-btn" title="Menu (Esc)" aria-label="Menu"><i></i><i></i><i></i></button>
      </div>
      <div id="lobby" class="panel">
        <header><button class="home" title="Main menu" aria-label="Main menu">${uiIcon('back')}</button>${logoArt()}</header>
        <div class="join">
          <canvas class="qr" width="400" height="400"></canvas>
          <div class="how">
            <div class="step">Scan with your phone</div>
            <div class="step small">or open <b class="url"></b></div>
            <div class="step small">and type the code</div>
            <div class="bigcode"></div>
            <div class="net">Connecting to the internet…</div>
          </div>
        </div>
        <div class="tabs"><button data-mode="free">Free Play</button><button data-mode="levels">Levels</button><button data-mode="vs">VS</button></div>
        <div class="body">
          <p class="tagline">Build one tower together and get it over the finish line before the clock runs out.</p>
          <div class="vs-box">
            <p class="small">Teams build side by side. Every team gets <b>its own pile of the same random pieces</b>: 1 to 3 columns and a ton of others, a new mix every round. A piece every 5 seconds each. The taller tower wins. With cannons on, everyone then gets a shot at the other teams' towers.</p>
            <div class="teams"></div>
          </div>
          <div class="levels-box">
            <div class="level-map"><div class="level-grid"></div><div class="heli">${heliArt(true)}</div></div>
            <div class="level-info"></div>
            <button class="gallery-btn"></button>
          </div>
          <div class="settings-box"><div class="settings"></div></div>
        </div>
        <button class="start big">Start the round</button>
        <div class="own"><button class="with-keys"></button><button class="as-controller"></button></div>
      </div>
      <div id="results" class="panel">
        <div class="verdict"></div>
        <div class="level-line"></div>
        <div class="stars"></div>
        <div class="numbers"></div>
        <div class="awards"></div>
        <table class="table"></table>
        <div class="buttons"></div>
        <p class="hint small">Or the first player uses the buttons on their phone.</p>
      </div>
      <div id="sound-hint">${uiIcon('sound')} <span class="click">Click</span><span class="tap">Tap</span> anywhere to turn on the sound</div>`;
    this.hud = $('#hud', root);
    this.lobby = $('#lobby', root);
    this.results = $('#results', root);
    this.seats = $('#seats', root);
    $('.start', this.lobby).onclick = () => actions.start();
    $('.as-controller', this.lobby).onclick = () => actions.menu('controller');
    $('.with-keys', this.lobby).onclick = () => actions.menu('keys');
    // (a TV or a tablet has no keyboard to play on)
    root.classList.toggle('no-keys', !matchMedia('(any-pointer: fine)').matches);
    $('#key-bar .cards', root).addEventListener('click', (ev) => { const c = ev.target.closest('button'); if (c) actions.keyPiece(Number(c.dataset.k)); });
    for (const b of this.lobby.querySelectorAll('.tabs button')) b.onclick = () => actions.mode(b.dataset.mode);
    $('.gallery-btn', this.lobby).onclick = () => actions.gallery();
    $('#menu-btn', root).onclick = () => actions.openMenu();
    $('.home', this.lobby).onclick = () => actions.menu('title');
  }

  setJoin(url, code) {
    this.url = url; this.code = code;
    const pretty = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    drawQR($('#lobby .qr', this.root), url);
    drawQR($('#join-chip canvas', this.root), url);
    $('#lobby .url', this.root).textContent = pretty;
    $('#lobby .bigcode', this.root).textContent = code;
    $('#join-chip .code', this.root).textContent = code;
    $('#join-chip .url', this.root).textContent = pretty;
  }

  // is the room reachable? (phones need the TV registered with the matchmaking server)
  setNet(state) {
    const n = $('#lobby .net', this.root);
    n.className = 'net ' + state;
    n.textContent = state === 'ready' ? '' : state === 'offline' ? 'No internet: phones can\'t join yet. Retrying…' : 'Connecting to the internet…';
  }

  // upright: the shares of the screen that the title's logo and its sheet of buttons take
  titleRoom() {
    const logo = $('#title .biglogo', this.root), nav = $('#title nav', this.root);
    return { top: (logo.offsetTop + logo.offsetHeight) / innerHeight, bottom: nav.offsetHeight / innerHeight };
  }

  setSoundHint(show) { $('#sound-hint', this.root).classList.toggle('show', show); }

  // ---------- each frame ----------

  update(game, r, dt = 1 / 60) {
    const sim = game.sim;
    const phase = game.phase;
    this.root.dataset.phase = phase;
    const inLobby = phase === 'lobby';
    if (inLobby && !this.titled && !this.lobby.classList.contains('show')) this.lobbyAt = performance.now();
    this.lobby.classList.toggle('show', inLobby && !this.titled);
    this.seats.classList.toggle('show', inLobby);
    // (the level select's helicopter comes along with every round, so afterwards it sets off from the level just played)
    if (!inLobby && game.mode === 'levels' && this.heliAt !== undefined) this.flyTo(this.spotOf(game.levelId), LEVELS.length + 1);
    const resultsUp = phase === 'result' && game.phaseT > 1.2 && !this.scene; // (scene: a cut scene has the screen)
    this.results.classList.toggle('show', resultsUp && !game.smashing);
    if (resultsUp && !game.smashing) this.fitResults(game.result);
    // smash time: the results shrink to a bar so the whole tower is in view
    const bar = $('#smash-bar', this.root);
    bar.classList.toggle('show', resultsUp && !!game.smashing);
    if (resultsUp && game.smashing && game.result && bar._res !== game.result) {
      bar._res = game.result;
      const r = game.result, lvl = r.level;
      bar.innerHTML = r.vs
        ? `<span class="msg">😈 Smash time! ${r.winner >= 0 ? `👑 ${esc(r.teams[r.winner].name)} team won` : 'A draw'}</span>`
        : `<span class="msg">😈 Smash time! ${r.success ? '★'.repeat(r.stars) : '✗'} ${lvl ? (r.success ? 'Level complete' : 'Level failed') : r.success ? 'The tower stood' : 'Not tall enough'}</span>`;
      const add = (text, fn, cls = '') => { const b = el('button', cls, text); b.onclick = fn; bar.appendChild(b); };
      if (lvl && r.success && r.next) add('Next ▶', () => this.actions.next(), 'go');
      add(lvl ? 'Retry' : r.vs ? 'Rematch' : 'Play again', () => this.actions.start(), lvl && r.success && r.next ? '' : 'go');
      add('Results', () => this.actions.smash(false));
    }
    // (on a phone held upright, the title's buttons and the lobby are along the bottom, not at the side)
    const upright = innerHeight > innerWidth, small = !upright && innerHeight <= 500;
    r.inset = upright ? 0 : this.titled ? (small ? 0.47 : 0.4) : inLobby ? (small ? 0.5 : 0.36) : 0;
    r.sheet = this.titled && upright ? this.titleRoom() : null;

    // timer
    const timer = $('#timer', this.root);
    const t = phase === 'lobby' || phase === 'countdown' ? game.roundTime() : game.timeLeft;
    $('.t', timer).textContent = fmtTime(Math.ceil(t));
    $('.sub', timer).textContent = phase === 'lobby' ? 'warm-up' : phase === 'judge' || phase === 'hold' ? 'hold it…' : phase === 'cannon' ? 'cannons!' : phase === 'result' ? 'round over' : '';
    timer.classList.toggle('hurry', phase === 'play' && game.timeLeft <= 30);
    timer.classList.toggle('panic', phase === 'play' && game.timeLeft <= 10);

    // VS: a height on each team's tower instead of the meter and the finish line
    const vs = !!sim.vs;
    this.root.classList.toggle('vs', vs);
    this.updateTeams(game, r, vs);

    // height meter
    const top = sim.finishHeight * 1.3;
    const h = sim.tower.height;
    const meter = $('#meter', this.root);
    $('.fill', meter).style.height = `${Math.min(100, (h / top) * 100)}%`;
    $('.goal', meter).style.bottom = `${(sim.finishHeight / top) * 100}%`;
    $('.best', meter).style.bottom = `${Math.min(100, (Math.max(game.best, h) / top) * 100)}%`;
    $('.best', meter).style.display = game.best > 0 ? '' : 'none';
    $('.label', meter).innerHTML = `<b>${h.toFixed(1)}</b> / ${m1(sim.finishHeight)} m`;
    meter.classList.toggle('over', h >= sim.finishHeight);

    // labels on the finish line and the tower top
    const fl = $('#finish-label', this.root);
    const fp = r.project(-sim.layout.padHalf - 1.2, sim.finishY, -1.1);
    fl.style.transform = `translate(${Math.max(fp.x, fl.offsetWidth + 12)}px, ${fp.y}px) translate(-100%, -50%)`; // (stays on screen when zoomed in)
    $('b', fl).textContent = `${m1(sim.finishHeight)} m`;
    fl.classList.toggle('over', h >= sim.finishHeight);
    const hl = $('#height-label', this.root);
    if (h > 0.2 && !vs) {
      // (two towers: next to the lower one; over a chasm: next to the top piece)
      const lowSide = sim.tower.sides ? (sim.tower.sides[0].h <= sim.tower.sides[1].h ? sim.tower.sides[0] : sim.tower.sides[1]) : null;
      const hp = r.project((lowSide ? lowSide.x : sim.mods.bridge ? sim.tower.topX : sim.tower.x) + 3.6, sim.padTop + h, -1);
      hl.style.display = '';
      hl.style.transform = `translate(${hp.x}px, ${hp.y}px) translate(0, -50%)`;
      hl.textContent = `${h.toFixed(1)} m`;
    } else hl.style.display = 'none';

    // name tags over each trolley
    const bySlot = new Map([...game.players.values()].map((p) => [p.slot, p]));
    const tagsEl = $('#tags', this.root);
    for (const [slot, tag] of this.tags) if (!sim.claws.has(slot)) { tag.remove(); this.tags.delete(slot); }
    for (const [slot, claw] of sim.claws) {
      const p = bySlot.get(slot);
      if (!p) continue;
      let tag = this.tags.get(slot);
      if (!tag) { tag = el('div', 'tag'); tagsEl.appendChild(tag); this.tags.set(slot, tag); }
      // just above the claw head, so it moves with the claw
      const hp = claw.body.getPosition();
      const pos = r.project(hp.x + r.airlift.x, hp.y + r.airlift.y + 0.62, 0.6);
      tag.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -100%)`;
      tag.style.background = p.color;
      const icon = claw.state === 'holding' ? ' ✊' : '';
      const text = esc(p.name) + icon + (p.connected ? '' : ' 💤');
      if (tag._text !== text) { tag.innerHTML = text; tag._text = text; }
      tag.classList.toggle('away', !p.connected);
    }

    // the level being played, and its mechanics (the wind's direction and strength live)
    const lv = game.level;
    const chip = $('#level-chip', this.root);
    chip.classList.toggle('show', !!lv && !inLobby && phase !== 'result');
    if (lv && !inLobby) {
      const title = game.levelId === 'remix' ? lv.name : `Level ${game.levelId}: ${lv.name}`;
      if (chip._title !== title) { $('.name', chip).innerHTML = levelArt(game.levelId) + esc(title); chip._title = title; }
      const bits = [];
      for (const k of Object.keys(lv.mods)) {
        if (k === 'wind') {
          const w = sim.wind, n = Math.min(3, Math.round(Math.abs(w) / sim.mods.wind.max * 3));
          bits.push(`${modIcon('wind')} ${w < -0.05 ? '◀'.repeat(Math.max(1, n)) : w > 0.05 ? '▶'.repeat(Math.max(1, n)) : '·'}`);
        } else if (k === 'conveyor') {
          const b = sim.belt, n = Math.min(3, Math.round(Math.abs(b) / sim.mods.conveyor.speed * 3));
          bits.push(`${modIcon('conveyor')} Belt ${b < -0.05 ? '◀'.repeat(Math.max(1, n)) : b > 0.05 ? '▶'.repeat(Math.max(1, n)) : '·'}`);
        } else if (k === 'quake') {
          bits.push(sim.quaking ? `${modIcon('quake')} QUAKE!` : sim.quake.warned ? `${modIcon('warn')} Quake coming!` : `${modIcon('quake')} Earthquakes`);
        } else if (k === 'twin' && sim.tower.sides) {
          bits.push(`${modIcon('twin')} Left ${sim.tower.sides[0].h.toFixed(1)} m · Right ${sim.tower.sides[1].h.toFixed(1)} m`);
        } else if (k === 'fragile' && lv.mods.unstable) {
          continue;
        } else bits.push(`${modIcon(k)} ${esc(MOD_INFO[k].label)}`);
      }
      const modsHtml = bits.map((b) => `<span>${b}</span>`).join('');
      if (chip._mods !== modsHtml) { $('.mods', chip).innerHTML = modsHtml; chip._mods = modsHtml; }
    }
    const intro = $('#level-intro', this.root);
    const showIntro = !!lv && !this.scene && (phase === 'countdown' || (phase === 'play' && game.elapsed < 2.5));
    intro.classList.toggle('show', showIntro);
    if (showIntro && intro._lv !== lv) {
      intro._lv = lv;
      intro.innerHTML = `<div class="t">${levelArt(game.levelId)}<span>${game.levelId === 'remix' ? esc(lv.name) : `Level ${game.levelId}: ${esc(lv.name)}`}</span></div><div>${esc(lv.blurb)}</div><div class="goal">Reach <b>${sim.finishHeight.toFixed(1)} m</b> in <b>${fmtTime(lv.time)}</b>${Object.keys(lv.mods).length ? ' · ' + Object.keys(lv.mods).map((k) => `${modIcon(k)} ${esc(MOD_INFO[k].label)}`).join(' · ') : ''}</div>`;
    }
    const gl = $('#gap-label', this.root);
    gl.classList.toggle('show', !!sim.mods.bridge && phase !== 'result' && !showIntro); // (the card would be under it)
    if (sim.mods.bridge) {
      const gp = r.project(0, sim.padTop + 0.35, -1.3);
      gl.style.transform = `translate(${gp.x}px, ${gp.y}px) translate(-50%, 0)`;
    }
    const zl = $('#zone-label', this.root);
    zl.classList.toggle('show', !!sim.mods.gravity && !showIntro);
    if (sim.mods.gravity) {
      const zp = r.project(sim.layout.padHalf * 0.5, sim.padTop + 0.5, -1.3);
      zl.style.transform = `translate(${zp.x}px, ${zp.y}px) translate(-50%, 0)`;
    }

    // join chip stays up during a round, for late arrivals
    $('#join-chip', this.root).classList.toggle('show', !inLobby && !!this.url);

    if (inLobby) this.updateLobby(game);
    this.updateKeys(game, r, dt);
    if (phase === 'result' && game.result !== this.lastResult) { this.lastResult = game.result; this.showResult(game.result); }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) $('#banner', this.root).classList.remove('show');
    }
  }

  // ---------- the player on this computer's own keyboard ----------
  // Everyone else has their pieces on their phone; this player has them along the bottom of this screen
  // (the camera moves up to make room, so nothing of the field is hidden).

  updateKeys(game, r, dt) {
    const bar = $('#key-bar', this.root);
    const on = game.players.has('keyboard');
    if (on !== this.keysOn) {
      this.keysOn = on;
      this.root.classList.toggle('keys', on);
      $('.with-keys', this.lobby).innerHTML = `${uiIcon('keys')}<span>${on ? 'Leave the keyboard' : 'Play on this keyboard'}</span>`;
      $('.as-controller', this.lobby).innerHTML = `${uiIcon('phone')}<span>Controller in a new tab</span>`;
      this.keyMsgT = 0;
    }
    const show = on && game.phase !== 'result' && !this.scene;
    bar.classList.toggle('show', show);
    r.insetB = r.sheet ? r.sheet.bottom : show && !this.titled ? 0.15 : 0;
    if (this.keyMsgT > 0) { this.keyMsgT -= dt; if (this.keyMsgT <= 0) $('.msg', bar).classList.remove('show'); }
    if (!show) return;
    const s = game.statusFor('keyboard');
    const cannon = game.phase === 'cannon';
    const mine = cannon && game.shooterId() === 'keyboard';
    // the pieces wait for the last one to leave the shelf, and in VS for the few seconds between pieces
    const wait = s.sb ? 'Pick up your piece first' : s.nx > 0 ? `Next piece in ${Math.ceil(s.nx)} s` : '';
    const live = game.canSpawn();
    const items = game.inventoryFor('keyboard').items;
    const key = JSON.stringify([items, s.free, !!wait, live, cannon]);
    if (key !== this.lastKeysKey) {
      this.lastKeysKey = key;
      $('.cards', bar).innerHTML = cannon ? '' : items.map((it, i) => {
        const def = PIECES[it.id];
        const off = !live || (wait && def.special !== 'boost') || (!s.free && it.n <= 0);
        return `<button data-k="${i}" class="${it.sp ? 'special' : ''} ${off ? 'off' : ''}" title="${esc(def.name)}">${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${pieceIcon(it.id)}<span class="n">${s.free ? '∞' : `×${it.n}`}</span><span class="nm">${esc(def.name)}</span></button>`;
      }).join('');
    }
    const help = cannon
      ? (mine ? '<b>Your shot!</b> <kbd>▲</kbd><kbd>▼</kbd> move the cannon <kbd>◀</kbd><kbd>▶</kbd> aim <kbd>Q</kbd><kbd>E</kbd> less or more power <kbd>Space</kbd> fire' : 'Cannons! Wait for your shot')
      : `${wait ? `<b>${wait}</b> ` : ''}<kbd>◀</kbd><kbd>▶</kbd> move <kbd>▲</kbd><kbd>▼</kbd> rope <kbd>Space</kbd> grab or let go <kbd>X</kbd> drop down <kbd>Q</kbd><kbd>E</kbd> turn a new piece`;
    if (help !== this.lastKeysHelp) { this.lastKeysHelp = help; $('.keys', bar).innerHTML = help; }
  }

  // what a phone would show its player as a message
  keyToast(text) {
    const m = $('#key-bar .msg', this.root);
    if (this.root.dataset.phase === 'cannon') return; // (those explain the phone's joystick; the bar shows the keys)
    m.textContent = text;
    m.classList.add('show');
    this.keyMsgT = Math.min(7, 2.4 + text.length * 0.035);
  }

  // VS: each team's height over its tower (a crown on the tallest), and in the cannon round whose shot it is
  updateTeams(game, r, vs) {
    const box = $('#team-labels', this.root);
    const bar = $('#cannon-bar', this.root);
    const sim = game.sim, teams = vs ? sim.tower.teams || [] : [];
    while (box.children.length > teams.length) box.lastChild.remove();
    while (box.children.length < teams.length) box.appendChild(el('div', 'tl'));
    const T = vs ? sim.layout.vs.teams : 0;
    const best = Math.max(0, ...teams.map((t) => t.h));
    teams.forEach((tw, t) => {
      const d = box.children[t], info = teamInfo(T, t);
      const x = tw.h > 0.2 ? tw.x : sim.layout.vs.sections[t].padX;
      const p = r.project(x, sim.padTop + Math.max(tw.h, 0) + 1.1, -1);
      d.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
      d.style.setProperty('--c', info.color);
      const lead = tw.h > 0.2 && tw.h >= best - 0.05 && teams.filter((o) => o.h >= best - 0.05).length === 1;
      const html = `${lead ? '👑 ' : ''}${info.name.toUpperCase()} <b>${tw.h.toFixed(1)} m</b>`;
      if (d._html !== html) { d.innerHTML = html; d._html = html; }
      d.style.display = game.phase === 'lobby' && tw.h < 0.2 ? 'none' : '';
    });
    const cv = vs && game.phase === 'cannon' ? game.cannonView() : null;
    bar.classList.toggle('show', !!cv && cv.stage !== 'done' && !!cv.team);
    if (cv && cv.team) {
      // (in a one-on-one, a cannonball for each shot: the ones already fired are greyed out)
      const balls = cv.of > 1 ? ` <span class="balls">${Array.from({ length: cv.of }, (_, i) => `<i class="${i < cv.k - 1 || (i === cv.k - 1 && cv.stage !== 'aim' && cv.stage !== 'intro') ? 'used' : ''}"></i>`).join('')}</span>` : '';
      const aiming = cv.stage === 'aim' || cv.stage === 'intro';
      const html = `💥 <b style="color:${cv.color}">${esc(cv.name)}</b> fires at the <b style="color:${cv.team.color}">${cv.team.name.toUpperCase()}</b> tower` + balls +
        (aiming ? ` <span class="pow" title="power"><i style="width:${Math.round(cv.p * 100)}%"></i></span>` : '') +
        (cv.stage === 'aim' ? ` <span class="secs">${Math.ceil(cv.left)}</span>` : cv.stage === 'intro' ? ' <span class="small">get ready…</span>' : '');
      if (bar._html !== html) { bar.innerHTML = html; bar._html = html; }
    }
  }

  updateLobby(game) {
    const players = [...game.players.values()].sort((a, b) => a.slot - b.slot);
    const leader = game.leader();
    const key = players.map((p) => `${p.slot}${p.name}${p.connected}${leader === p}`).join('|');
    if (key !== this.lastPlayersKey) {
      this.lastPlayersKey = key;
      const ul = $('.players', this.seats);
      ul.innerHTML = '';
      for (let s = 0; s < 8; s++) {
        const p = players.find((x) => x.slot === s);
        const li = el('li', p ? (p.connected ? 'on' : 'on away') : 'empty');
        if (p) {
          li.style.setProperty('--c', p.color);
          li.title = p.kit.name;
          li.innerHTML = `<span class="kit">${pieceIcon(p.kit.items[0][0])}</span><span class="name">${esc(p.name)}</span>${leader === p ? '<span class="lead" title="Leader: starts the round from their phone">★</span>' : ''}`;
        } else li.innerHTML = '<span class="kit">+</span><span class="name">&nbsp;</span>';
        ul.appendChild(li);
      }
      $('.tip', this.seats).textContent = !players.length ? 'Scan the code to join: up to 8 players' : players.some((p) => p.id === 'keyboard') && players.length === 1 ? 'Press Enter to start, or wait for more players' : `Warm up while everyone joins! ${leader ? `${leader.name} (★) starts the round` : ''}`;
      $('.start', this.lobby).disabled = players.length === 0;
    }
    const lvKey = JSON.stringify([game.mode, game.levelId, game.progress, game.activeCount, game.level && game.level.mods, this.gallery?.count]);
    if (lvKey !== this.lastLevelsKey) {
      this.lastLevelsKey = lvKey;
      this.renderLevels(game);
    }
    if (game.mode === 'vs') {
      const setup = game.vsSetup();
      const tkey = JSON.stringify([...setup.seats]) + key;
      if (tkey !== this.lastTeamsKey) {
        this.lastTeamsKey = tkey;
        const n = game.activeCount, ok = vsPlayable(n);
        const rows = Array.from({ length: setup.teams }, (_, t) => {
          const info = teamInfo(setup.teams, t);
          const names = players.filter((p) => setup.seats.get(p.slot)?.team === t).map((p) => `<span style="color:${p.color}">${esc(p.name)}</span>`);
          return `<div class="team" style="--c:${info.color}"><b>${info.name} team</b> ${names.join(' + ') || '<span class="small">nobody yet</span>'}</div>`;
        }).join('');
        $('.vs-box .teams', this.lobby).innerHTML = rows + (ok ? '' : `<div class="vs-note">VS needs 2, 3, 4 or 6 players: ${n === 0 ? 'join on your phones!' : `there ${n === 1 ? 'is 1' : `are ${n}`} now`}</div>`);
        $('.start', this.lobby).disabled = !ok;
      }
    } else this.lastTeamsKey = '';
    const skey = JSON.stringify([game.settings, game.mode]);
    if (skey !== this.lastSettingsKey) {
      this.lastSettingsKey = skey;
      const box = $('.settings', this.lobby);
      box.innerHTML = '';
      for (const [k, meta] of Object.entries(SETTING_LABELS)) {
        if (!meta.modes.includes(game.mode === 'vs' ? 'vs' : 'free')) continue;
        const row = el('div', 'setting');
        row.appendChild(el('span', 'title', meta.title));
        const opts = el('span', 'opts');
        for (const v of SETTING_CHOICES[k]) {
          const b = el('button', game.settings[k] === v ? 'sel' : '', meta.show(v));
          b.onclick = () => this.actions.setting(k, v);
          opts.appendChild(b);
        }
        row.appendChild(opts);
        box.appendChild(row);
      }
    }
  }

  // the lobby in Levels mode: every level (locked or not, done, best time), and the chosen one's details
  renderLevels(game) {
    const levels = game.mode === 'levels';
    this.lobby.classList.toggle('mode-levels', levels);
    this.lobby.classList.toggle('mode-vs', game.mode === 'vs');
    for (const b of this.lobby.querySelectorAll('.tabs button')) b.classList.toggle('sel', b.dataset.mode === game.mode);
    $('.start', this.lobby).textContent = levels ? `Start ${game.levelId === 'remix' ? 'the Remix' : 'Level ' + game.levelId}` : game.mode === 'vs' ? 'Start the VS round' : 'Start the round';
    if (game.mode !== 'vs') $('.start', this.lobby).disabled = game.activeCount === 0;
        if (!levels) return;
    const grid = $('.level-grid', this.lobby);
    grid.innerHTML = '';
    const card = (id, def, locked, done, best) => {
      const b = el('button', 'lv' + (locked ? ' locked' : '') + (done ? ' done' : '') + (game.levelId === id ? ' sel' : ''));
      b.innerHTML = `${levelArt(id)}<span class="num">${id === 'remix' ? 'R' : id}</span>${locked ? lockIcon() : ''}${done ? `<span class="tick">✓ ${best !== null ? fmtTime(best) : ''}</span>` : ''}`;
      b.title = def.name;
      if (!locked) b.onclick = () => this.actions.level(id);
      grid.appendChild(b);
    };
    for (const l of LEVELS) {
      const pr = game.progress.levels[l.id];
      card(l.id, l, l.id > game.progress.unlocked, !!pr?.done, pr?.best ?? null);
    }
    card('remix', REMIX, !game.remixUnlocked, game.progress.remix.wins > 0, game.progress.remix.best);
    this.flyTo(this.spotOf(game.levelId), LEVELS.length + 1);
    const kept = this.gallery ? this.gallery.count : 0;
    $('.gallery-btn', this.lobby).innerHTML = `${uiIcon('trophy')}<span>Record builds${kept ? ` (${kept})` : ''}</span>`;
    const lv = game.level;
    const pr = game.levelId === 'remix' ? null : game.progress.levels[game.levelId];
    $('.level-info', this.lobby).innerHTML = `<div class="t">${levelArt(game.levelId)}<span>${game.levelId === 'remix' ? `Endless Remix <span class="small">(${game.progress.remix.wins} won)</span>` : `Level ${game.levelId}: ${esc(lv.name)}`}</span></div>` +
      `<div class="small">${esc(lv.blurb)}</div>` +
      `<div class="goal">Reach <b>${lv.height.toFixed(1)} m</b> in <b>${fmtTime(lv.time)}</b>${pr?.best != null ? ` · best ${fmtTime(pr.best)}` : ''}</div>` +
      `<div class="mods">${Object.keys(lv.mods).map((k) => `<span>${modIcon(k)} ${esc(MOD_INFO[k].label)}</span>`).join('') || `<span>${modIcon('build')} Just building</span>`}</div>`;
  }

  // the helicopter hovers over the current level, and flies across to another when that's picked, leaning into it. The
  // browser moves it by itself (a transform), so that it stays smooth whatever else is going on; the longer the way, the
  // longer it takes. (The level's scenery, which is work to build, waits until it's there: see `flying` below.)
  flyTo(i, count) {
    if (i < 0 || this.heliAt === i) return;
    const heli = $('.level-map .heli', this.lobby), COLS = 9, c = i % COLS, r = Math.floor(i / COLS), was = this.heliAt;
    const from = heli.getBoundingClientRect(); // (in mid-air, if it was still on its way)
    this.flight?.cancel();
    this.flight = null;
    this.heliAt = i;
    heli.style.setProperty('--c', c); heli.style.setProperty('--r', r); heli.style.setProperty('--rows', Math.ceil(count / COLS));
    const to = heli.getBoundingClientRect();
    if (was === undefined || !from.width || !to.width || !heli.animate) return;
    const k = (parseFloat(getComputedStyle(heli).width) || to.width) / to.width, dx = (to.left - from.left) * k, dy = (to.top - from.top) * k; // (k: the lobby's zoom)
    const way = Math.hypot(dx, dy) / (to.width * k), duration = Math.round(Math.min(1150, 420 + 105 * way)), side = Math.abs(dx) > 2 ? Math.sign(dx) : 0;
    const delay = Math.max(0, 600 - (performance.now() - (this.lobbyAt || 0))); // (the level select has just opened: let it settle first)
    this.flight = heli.animate([{ transform: `translate(${-dx}px, ${-dy}px)` }, { transform: 'translate(0px, 0px)' }], { duration, delay, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
    if (side && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('svg', heli).animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${side * Math.min(20, 9 + way * 2)}deg)`, offset: 0.3 }, { transform: `rotate(${-side * 5}deg)`, offset: 0.8 }, { transform: 'rotate(0deg)' }], { duration, delay, easing: 'ease-in-out' });
  }

  // on its way to the chosen level (or about to be: the lobby shows a new choice a moment after the game has it)
  flying(game) {
    if (game.phase !== 'lobby' || game.mode !== 'levels' || this.titled || this.heliAt === undefined) return false;
    return this.heliAt !== this.spotOf(game.levelId) || this.flight?.playState === 'running'; // (its own clock: on a busy screen it takes off late)
  }

  spotOf(id) { return id === 'remix' ? LEVELS.length : LEVELS.findIndex((l) => l.id === id); }

  // the results always fit on the screen, whoever played and whatever they won
  fitResults(res) {
    const R = this.results, key = `${innerWidth} ${innerHeight}`;
    if (this.fitted?.res === res && this.fitted.key === key) return;
    this.fitted = { res, key };
    R.style.zoom = '';
    const u = Math.min(1, innerHeight * (innerHeight > innerWidth ? 0.86 : 0.95) / R.offsetHeight);
    if (u < 1) R.style.zoom = u.toFixed(3);
  }

  showResult(res) {
    if (res.vs) { this.showVsResult(res); return; }
    const R = this.results;
    R.classList.remove('vs');
    R.classList.toggle('win', res.success);
    const lvl = res.level;
    $('.verdict', R).innerHTML = lvl ? (res.success ? 'LEVEL COMPLETE!' : 'LEVEL FAILED') : res.success ? 'THE TOWER STANDS!' : res.height < 0.5 ? 'NO TOWER…' : 'NOT TALL ENOUGH';
    $('.level-line', R).innerHTML = !lvl ? '' : `${levelArt(lvl.id)} ${lvl.id === 'remix' ? esc(lvl.name) : `Level ${lvl.id}: ${esc(lvl.name)}`}` +
      (res.success ? ` · in <b>${fmtTime(lvl.time)}</b>${res.newBest ? ' <span class="best">New best!</span>' : ''}` : '') +
      (res.success && this.gallery?.saved(res) ? '<div class="saved">📸 This tower is now in the record builds gallery</div>' : '') +
      (res.unlocked ? `<div class="unlock">🔓 ${res.unlocked === 'remix' ? 'Endless Remix' : 'Level ' + res.unlocked}${res.remixOpen ? ' and the Endless Remix' : ''} unlocked!</div>` : '') +
      (res.success && res.next && res.next !== lvl.id ? tripArt(lvl.id, res.next) : '') +
      (res.allDone ? '<div class="unlock">🏆 Every level beaten! Try the Endless Remix next</div>' : '');
    const btns = $('.buttons', R);
    btns.innerHTML = '';
    const button = (text, cls, fn) => { const b = el('button', cls, text); b.onclick = fn; btns.appendChild(b); };
    if (lvl) {
      if (res.success && res.next) button(res.next === 'remix' ? (lvl.id === 'remix' ? 'Next remix ▶' : 'Endless Remix ▶') : 'Next level ▶', 'big', () => this.actions.next());
      button('Retry', res.success && res.next ? '' : 'big', () => this.actions.start());
      button('Level select', '', () => this.actions.lobby());
    } else {
      button('Play again', 'big', () => this.actions.start());
      button('Change settings', '', () => this.actions.lobby());
    }
    button('Smash the tower 😈', '', () => this.actions.smash(true));
    $('.stars', R).innerHTML = res.success ? [1, 2, 3].map((i) => `<span class="${i <= res.stars ? 'on' : ''}">★</span>`).join('') : '';
    $('.numbers', R).innerHTML = (res.early ? `<div class="early">Finished with ${fmtTime(Math.ceil(res.timeLeft))} to spare!</div>` : '') + `Height <b>${res.height.toFixed(1)} m</b> · finish line ${m1(res.finish)} m · ${res.pieces} piece${res.pieces === 1 ? '' : 's'} in the tower` +
      (res.success ? (res.stars < 3 ? `<div class="small">Finish within ${fmtTime(Math.floor(res.roundTime * (res.stars === 1 ? 0.75 : 0.5)))} for ${res.stars + 1} stars</div>` : '<div class="small">Top speed!</div>') : `<div class="small">${Math.max(0, res.finish - res.height).toFixed(1)} m short. So close… try again!</div>`);
    $('.awards', R).innerHTML = res.awards.map((a) => `<div class="award"><span class="title">${esc(a.title)}</span> ${esc(a.name)}</div>`).join('');
    const rows = res.players.sort((a, b) => b.placed - a.placed).map((p) => `<tr><td><span class="dot" style="background:${p.color}"></span>${esc(p.name)}</td><td>${p.placed}</td><td>${p.highest.toFixed(1)} m</td><td>${p.lost}</td></tr>`).join('');
    $('.table', R).innerHTML = `<tr><th></th><th>placed</th><th>highest</th><th>dropped</th></tr>${rows}`;
  }

  // VS: who won (or a draw), each team's tower (and how tall it was before the cannons), and everyone's numbers
  showVsResult(res) {
    const R = this.results;
    R.classList.add('vs');
    R.classList.toggle('win', res.winner >= 0);
    const w = res.winner >= 0 ? res.teams[res.winner] : null;
    $('.verdict', R).innerHTML = w ? `<span style="color:${w.color}">${esc(w.name.toUpperCase())}</span> TEAM WINS!` : res.height < 0.2 ? 'NO TOWERS…' : "IT'S A DRAW!";
    $('.level-line', R).innerHTML = '';
    $('.stars', R).innerHTML = '';
    $('.numbers', R).innerHTML = res.teams.slice().sort((a, b) => b.h - a.h).map((t) => `<div class="team-row" style="--c:${t.color}">` +
      `<span class="tname">${t.team === res.winner ? '👑 ' : ''}${esc(t.name)}</span><span class="who">${t.players.map((p) => esc(p.name)).join(' + ') || '—'}</span>` +
      `<b>${t.h.toFixed(1)} m</b>${res.cannons && t.before !== null && t.before - t.h > 0.05 ? `<span class="small">was ${t.before.toFixed(1)} m before the cannons</span>` : res.cannons ? '<span class="small">survived the cannons!</span>' : ''}</div>`).join('');
    $('.awards', R).innerHTML = res.awards.map((a) => `<div class="award"><span class="title">${esc(a.title)}</span> ${esc(a.name)}</div>`).join('');
    const tcolor = (t) => (t >= 0 && res.teams[t] ? res.teams[t].color : '#cccccc');
    const rows = res.players.sort((a, b) => a.team - b.team || b.placed - a.placed).map((p) => `<tr><td><span class="dot" style="background:${p.color};box-shadow:0 0 0 0.35vh ${tcolor(p.team)}"></span>${esc(p.name)}</td><td>${p.placed}</td><td>${p.highest.toFixed(1)} m</td><td>${p.lost}</td></tr>`).join('');
    $('.table', R).innerHTML = `<tr><th></th><th>placed</th><th>highest</th><th>dropped</th></tr>${rows}`;
    const btns = $('.buttons', R);
    btns.innerHTML = '';
    const button = (text, cls, fn) => { const b = el('button', cls, text); b.onclick = fn; btns.appendChild(b); };
    button('Rematch', 'big', () => this.actions.start());
    button('Change settings', '', () => this.actions.lobby());
    button('Smash the towers 😈', '', () => this.actions.smash(true));
  }

  banner(text, kind = '', seconds = 2.2) {
    const b = $('#banner', this.root);
    b.className = 'show ' + kind;
    b.innerHTML = text;
    // restart the pop-in animation
    void b.offsetWidth;
    b.classList.add('anim');
    this.bannerTimer = seconds;
  }

  pop(r, x, y, text, color = '#ffffff') {
    const p = r.project(x, y, 0.5);
    const d = el('div', 'pop', esc(text));
    d.style.left = `${p.x}px`; d.style.top = `${p.y}px`; d.style.color = color;
    $('#pops', this.root).appendChild(d);
    setTimeout(() => d.remove(), 1300);
  }

  feed(html) {
    const f = $('#feed', this.root);
    const d = el('div', 'item', html);
    f.appendChild(d);
    while (f.children.length > 4) f.firstChild.remove();
    setTimeout(() => d.classList.add('fade'), 5000);
    setTimeout(() => d.remove(), 6000);
  }

  onEvent(e, game, r) {
    const bySlot = (slot) => { for (const p of game.players.values()) if (p.slot === slot) return p; return null; };
    const who = (slot) => { const p = bySlot(slot); return p ? `<b style="color:${p.color}">${esc(p.name)}</b>` : 'Someone'; };
    switch (e.type) {
      case 'phase':
        if (e.phase === 'countdown') { this.banner('3', 'count', 1); this.lockedTop = 0; }
        if (e.phase === 'lobby') this.lastResult = null;
        break;
      case 'count': this.banner(String(e.n), 'count', 1); break;
      case 'go': this.banner('BUILD!', 'go', 1.3); break;
      case 'warn': this.banner(e.n === 60 ? '1 minute left' : '30 seconds!', 'warn', 1.6); break;
      case 'timeup': this.banner(game.mode === 'vs' ? `TIME'S UP!<div class='small'>${game.settings.cannons ? 'Hands off… and get ready for the cannons!' : 'Hands off… which tower stands tallest?'}</div>` : "TIME'S UP!<div class='small'>Hands off… will it stand?</div>", 'timeup', 3.6); break;
      case 'cannons': this.banner('💥 CANNONS!<div class="small">Aim with your stick, then FIRE</div>', 'bad', 2.2); break;
      case 'cannonturn':
        if (e.fresh && e.k === 1) this.feed(`💥 The <b>${esc(e.team)}</b> tower is under fire`);
        break;
      case 'blast': {
        const what = e.popped ? 'POP!' : e.cut ? 'SNAP!' : e.hit ? 'BOOM!' : 'missed!';
        if (game.phase === 'cannon') this.pop(r, e.x, e.y + 0.9, what, e.hit || e.popped || e.cut ? '#ffb020' : '#ffffff');
        if (e.popped) this.feed(`💥 A cannonball popped ${e.popped > 1 ? `${e.popped} balloons` : 'a balloon'}!`);
        if (e.cut) this.feed(`💥 A cannonball snapped ${e.cut > 1 ? `${e.cut} ropes` : 'a rope'}!`);
        break;
      }
      case 'vsneed': this.banner(`VS needs 2, 3, 4 or 6 players<div class="small">There ${e.n === 1 ? 'is 1' : `are ${e.n}`} now</div>`, 'warn', 2.6); break;
      case 'crossed': this.banner('OVER THE LINE!<div class="small">Keep it there…</div>', 'good', 2.4); break;
      case 'hold': this.banner(`${e.n}<div class="small">Hands off! Will it stand?</div>`, 'count', 1); break;
      case 'holdcount': this.banner(`${e.n}<div class="small">Hands off! Will it stand?</div>`, 'count', 1); break;
      case 'holdfail': this.banner(game.phase === 'play' ? 'IT FELL!<div class="small">Keep building!</div>' : 'IT FELL!', 'bad', 2.2); break;
      case 'uncrossed': this.feed('⚠️ The tower dropped below the line!'); break;
      case 'collapse': this.banner('COLLAPSE!', 'bad', 1.8); break;
      case 'teampowerup': this.feed(`🎁 Every team got a <b>${esc(PIECES[e.piece].name)}</b>`); break;
      case 'powerup':
        this.feed(`${e.rescue ? '🚑 Rescue! ' : '🎁 '}${who(e.slot)} got a <b>${esc(PIECES[e.piece].name)}</b>`);
        break;
      case 'lock':
        // a piece that raised the tower gets a "+0.8 m"
        if (game.phase === 'play' && e.top > (this.lockedTop || 0) + 0.05) {
          this.pop(r, e.x, e.y + 0.7, `+${(e.top - (this.lockedTop || 0)).toFixed(1)} m`, '#7dff9e');
          this.lockedTop = e.top;
        } else this.pop(r, e.x, e.y + 0.6, 'clunk!', '#fff6a8');
        break;
      case 'join': this.feed(`👋 ${who(e.slot)} joined`); break;
      case 'leave': this.feed(`${esc(e.name)} left`); break;
      case 'ropeend': this.pop(r, e.x, e.y + 0.6, 'one end tied', '#ffd9a0'); break;
      case 'rope': this.pop(r, e.x, e.y + 0.6, 'tied!', '#ffd9a0'); this.feed(`🪢 ${who(e.slot)} tied two blocks together`); break;
      case 'tie': this.feed('🎈 A balloon is holding something up'); break;
      case 'glitch': { const c = game.sim.claws.get(e.slot); if (c) { const p = c.body.getPosition(); this.pop(r, p.x, p.y + 1, { slip: 'slip!', stretch: 'stretch!', drop: 'oops, dropped!' }[e.kind], '#ffb0b0'); } break; }
      case 'boost': this.feed(`⚡ ${who(e.slot)} has a <b>Super Claw</b>!`); break;
      case 'shatter': this.pop(r, e.x, e.y + 0.5, 'smash!', '#bff6ff'); break;
      case 'quakewarn': this.banner('⚠️ EARTHQUAKE!<div class="small">Hold on to something…</div>', 'bad', 2); break;
      case 'meteor':
        if (e.hit === 'claw') { this.pop(r, e.x, e.y + 0.8, 'blocked!', '#9effc0'); this.feed(`🛡️ ${who(e.slot)} blocked a meteor!`); }
        else if (e.hit === 'burn') this.pop(r, e.x, e.y + 0.6, 'burnt!', '#ffb36b');
        break;
      case 'flip': {
        const c = game.sim.claws.get(e.slot);
        if (c) { const p = c.body.getPosition(); this.pop(r, p.x, p.y + 1, e.both ? '🔀 all mixed up!' : '🔀 flipped!', '#e2b6ff'); }
        this.feed(`🔀 ${who(e.slot)}'s controls are flipped${e.both ? ' (both ways)' : ''}!`);
        break;
      }
      default: break;
    }
  }
}
