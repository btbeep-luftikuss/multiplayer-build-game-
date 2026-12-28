// The TV's screens around the game: the title, the pause menu, the settings and how to play. They work with the
// mouse, a finger, or the arrow keys and Enter (so a TV's remote control will do).
import { LEVELS } from '../shared/levels.js';
import { logoArt, uiIcon, howArt } from '../shared/art.js';
import { drawQR } from './qr.js';

const $ = (sel, root = document) => root.querySelector(sel);
const IN_ROUND = ['countdown', 'play', 'hold', 'judge', 'cannon'];

const STEPS = [
  ['Join', 'Scan the code with your phone. It becomes your claw\'s controller.'],
  ['Pick a piece', 'Tap one on your phone and it lands on your truck at the side.'],
  ['Grab it', 'Drag the pad to move and lower the claw, then GRAB. Or tap DROP: it lowers and grabs by itself.'],
  ['Tie it together', 'A column alone doesn\'t count: lay a long piece across two others to tie each floor. Then over the finish line, and hands off for 5 seconds!'],
];
const MODES = [
  ['play', 'Free Play', 'One tower, everyone together.'],
  ['levels', 'Levels', `${LEVELS.length} challenges: wind, lava, ice, magnets, night…`],
  ['vs', 'VS', 'Team against team, then the cannons.'],
];

export class Screens {
  // actions: go(mode | 'gallery') from the title, menu(act), sound settings (volume, music), quality(q)
  constructor(root, actions) {
    this.root = root;
    this.actions = actions;
    this.titleOpen = false;
    this.menuOpen = false;
    this.sheetOpen = '';
    const box = document.createElement('div');
    box.id = 'screens';
    box.innerHTML = `
      <div id="title">
        <div class="side">
          <div class="biglogo">${logoArt()}</div>
          <p class="strap"><b>You order it. We stack it.</b>Claw Inc. delivers towers anywhere, no matter what!</p>
          <nav>
            <button class="go main" data-go="free">${uiIcon('play')}<span>Play</span></button>
            <button class="go" data-go="levels">${uiIcon('levels')}<span>Levels</span><i class="done"></i></button>
            <button class="go" data-go="vs">${uiIcon('vs')}<span>VS</span><i>2–4 or 6 players</i></button>
            <button class="go" data-go="gallery">${uiIcon('trophy')}<span>Record builds</span><i class="kept"></i></button>
            <div class="pair"><button class="go" data-go="help">${uiIcon('help')}<span>How to play</span></button><button class="go" data-go="settings">${uiIcon('gear')}<span>Settings</span></button></div>
          </nav>
        </div>
        <div class="joincard"><canvas width="320" height="320"></canvas><div><b>Join with your phone</b><span class="how">Scan this, any time</span><span class="code"></span></div></div>
      </div>
      <div class="scrim"></div>
      <div id="menu" class="panel">
        <h2><span class="what">Paused</span></h2>
        <button data-act="close" class="big">${uiIcon('play')}<span>Carry on</span></button>
        <button data-act="restart">${uiIcon('restart')}<span>Restart the round</span></button>
        <button data-act="lobby">${uiIcon('back')}<span>Back to the lobby</span></button>
        <button data-act="settings">${uiIcon('gear')}<span>Settings</span></button>
        <button data-act="help">${uiIcon('help')}<span>How to play</span></button>
        <button data-act="title">${uiIcon('home')}<span>Main menu</span></button>
      </div>
      <div id="settings" class="panel sheet">
        <h2>Settings</h2><button class="x" data-act="shut" aria-label="Close">${uiIcon('close')}</button>
        <label class="row">${uiIcon('sound')}<span class="t">Sounds</span><input type="range" min="0" max="10" step="1" data-vol="sound"><b></b></label>
        <label class="row">${uiIcon('music')}<span class="t">Music</span><input type="range" min="0" max="10" step="1" data-vol="music"><b></b></label>
        <div class="row gfx">${uiIcon('gear')}<span class="t">Graphics</span><span class="seg"><button data-q="high">High</button><button data-q="low">Low</button></span></div>
        <div class="row full">${uiIcon('screen')}<span class="t">Full screen</span><span class="seg"><button data-act="fullscreen"></button></span></div>
        <h3>On this computer</h3>
        <button class="wide" data-act="keys">${uiIcon('keys')}<span></span></button>
        <button class="wide" data-act="controller">${uiIcon('phone')}<span>Open a controller in a new tab</span></button>
        <button class="wide" data-act="become">${uiIcon('phone')}<span>Switch this screen to a controller</span></button>
        <p class="about small">Claw Inc. ${__APP_VERSION__} · <a href="licenses.txt" target="_blank" rel="noopener">Credits and licences</a></p>
      </div>
      <div id="help" class="panel sheet">
        <h2>How to play</h2><button class="x" data-act="shut" aria-label="Close">${uiIcon('close')}</button>
        <div class="steps">${STEPS.map(([t, d], i) => `<div class="step">${howArt(i)}<b><i>${i + 1}</i>${t}</b><p>${d}</p></div>`).join('')}</div>
        <div class="modes">${MODES.map(([ic, t, d]) => `<div>${uiIcon(ic)}<span><b>${t}</b> ${d}</span></div>`).join('')}</div>
        <p class="kbd">${uiIcon('keys')}<span>Playing on the keyboard: <kbd>◀</kbd><kbd>▶</kbd> move · <kbd>▲</kbd><kbd>▼</kbd> rope · <kbd>Space</kbd> grab or let go · <kbd>X</kbd> drop · <kbd>Q</kbd><kbd>E</kbd> turn · <kbd>1</kbd>–<kbd>9</kbd> pieces</span></p>
      </div>`;
    root.appendChild(box);
    this.title = $('#title', box);
    this.menu = $('#menu', box);
    this.sheets = { settings: $('#settings', box), help: $('#help', box) };
    this.scrim = $('.scrim', box);

    this.title.addEventListener('click', (ev) => {
      const go = ev.target.closest('button')?.dataset.go;
      if (!go) return;
      if (go === 'help' || go === 'settings') this.openSheet(go); else actions.go(go);
    });
    this.menu.addEventListener('click', (ev) => {
      const act = ev.target.closest('button')?.dataset.act;
      if (!act) return;
      if (act === 'close') this.openMenu(false);
      else if (act === 'help' || act === 'settings') this.openSheet(act);
      else { this.openMenu(false); actions.menu(act); }
    });
    for (const s of Object.values(this.sheets)) {
      s.addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.act === 'shut') this.openSheet('');
        else if (b.dataset.q) actions.quality(b.dataset.q);
        else if (b.dataset.act) actions.menu(b.dataset.act, b);
      });
      s.addEventListener('input', (ev) => {
        const k = ev.target.dataset.vol;
        if (k) actions[k === 'music' ? 'music' : 'volume'](Number(ev.target.value) / 10);
      });
    }
    this.scrim.addEventListener('click', () => this.back());
  }

  // ---------- what's open ----------

  get active() { return this.titleOpen || this.menuOpen || !!this.sheetOpen; }

  showTitle(on) {
    this.titleOpen = on;
    this.title.classList.toggle('show', on);
    this.root.classList.toggle('titled', on);
    if (on) this.menuOpen = false;
    this.refresh();
  }

  openMenu(on = !this.menuOpen) {
    if (this.titleOpen) on = false;
    this.menuOpen = on;
    this.sheetOpen = '';
    this.refresh();
  }

  openSheet(name) {
    this.sheetOpen = name;
    this.refresh();
  }

  // Esc, or a click beside a window: whichever is on top closes. (false: nothing was open)
  back() {
    if (this.sheetOpen) this.openSheet('');
    else if (this.menuOpen) this.openMenu(false);
    else return false;
    return true;
  }

  refresh() {
    this.menu.classList.toggle('show', this.menuOpen && !this.sheetOpen);
    for (const [k, s] of Object.entries(this.sheets)) s.classList.toggle('show', this.sheetOpen === k);
    this.scrim.classList.toggle('show', this.menuOpen || !!this.sheetOpen);
    if (document.activeElement && document.activeElement !== document.body && !document.activeElement.checkVisibility?.()) document.activeElement.blur();
    this.actions.changed?.();
  }

  // ---------- what they say ----------

  setJoin(url, code) {
    drawQR($('canvas', this.title), url);
    $('.code', this.title).textContent = code;
  }

  // the sliders and switches, from the game's settings
  setOptions({ volume, music, quality, keys, canFull, isFull, inRound }) {
    const S = this.sheets.settings;
    for (const [k, v] of [['sound', volume], ['music', music]]) {
      const i = $(`[data-vol=${k}]`, S), n = Math.round(v * 10);
      if (Number(i.value) !== n) i.value = n;
      i.style.setProperty('--v', `${n * 10}%`);
      i.parentElement.querySelector('b').textContent = n || 'off';
    }
    for (const b of S.querySelectorAll('[data-q]')) { b.classList.toggle('sel', b.dataset.q === quality); b.disabled = inRound; b.title = inRound ? 'Changing this reloads the game: do it between rounds' : ''; }
    $('.full', S).hidden = !canFull;
    $('[data-act=fullscreen]', S).textContent = isFull ? 'Leave full screen' : 'Go full screen';
    $('[data-act=keys] span', S).textContent = keys ? 'Stop playing on this keyboard' : 'Play on this keyboard';
  }

  update(game, kept) {
    const round = IN_ROUND.includes(game.phase);
    const key = `${game.phase}|${game.mode}|${kept}|${LEVELS.filter((l) => game.progress.levels[l.id]?.done).length}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    $('.what', this.menu).textContent = round ? 'Paused' : 'Menu';
    $('[data-act=restart]', this.menu).hidden = !round;
    $('[data-act=lobby]', this.menu).hidden = game.phase === 'lobby';
    $('[data-act=lobby] span', this.menu).textContent = game.mode === 'levels' ? 'Level select' : 'Back to the lobby';
    const done = LEVELS.filter((l) => game.progress.levels[l.id]?.done).length;
    $('.done', this.title).textContent = `${done} of ${LEVELS.length} done`;
    $('.kept', this.title).textContent = kept ? `${kept} tower${kept === 1 ? '' : 's'}` : '';
  }

  // the game stands still while the menu is open during a round
  paused(game) { return this.menuOpen && IN_ROUND.includes(game.phase); }

  // ---------- arrow keys and Enter ----------

  // moves the highlight in the window on top (or in `also`, for the lobby and the results); true if it did
  nav(key, also = null) {
    const top = this.sheetOpen ? this.sheets[this.sheetOpen] : this.menuOpen ? this.menu : this.titleOpen ? this.title : also;
    if (!top) return false;
    const list = [...top.querySelectorAll('button, input[type=range], a[href]')].filter((b) => !b.disabled && b.offsetParent);
    if (!list.length) return false;
    const cur = document.activeElement, at = list.indexOf(cur);
    if (at >= 0 && cur.type === 'range' && (key === 'arrowleft' || key === 'arrowright')) return true; // (the slider moves itself)
    if (at < 0) { (top.querySelector('.main, .big:not(:disabled)') || list[0]).focus(); this.actions.tick?.(); return true; }
    // the nearest one that way
    const a = cur.getBoundingClientRect(), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    const [ux, uy] = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[key];
    let best = null, cost = Infinity;
    for (const b of list) {
      if (b === cur) continue;
      const r = b.getBoundingClientRect();
      // (from edge to edge, so a wide button is next to everything under it)
      const dx = ux ? (r.left + r.right) / 2 - cx : Math.max(r.left - a.right, a.left - r.right, 0), dy = uy ? (r.top + r.bottom) / 2 - cy : Math.max(r.top - a.bottom, a.top - r.bottom, 0);
      const ahead = ux ? dx * ux : dy * uy, aside = ux ? dy : dx;
      if (ahead < 4) continue;
      const c = ahead + aside * 3 + Math.abs(ux ? (r.top + r.bottom) / 2 - cy : (r.left + r.right) / 2 - cx) * 0.05;
      if (c < cost) { cost = c; best = b; }
    }
    if (best) { best.focus(); best.scrollIntoView?.({ block: 'nearest' }); this.actions.tick?.(); }
    return true;
  }
}
