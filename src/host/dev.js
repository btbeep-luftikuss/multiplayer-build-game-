// The developer's menu: only there when the page is opened with ?dev (F2, or the DEV button, opens and closes it).
// It jumps to any level, mixes dangers, moves the clock, builds and knocks down towers, and so on. Nothing done in a
// dev session is saved: not the progress, not the record builds (see `store` in main.js).
import { PIECES, SPECIAL_IDS, extentsOf } from '../shared/pieces.js';
import { LEVELS, MOD_INFO, remixLevel } from '../shared/levels.js';
import { vsPlayable } from '../sim/game.js';
import { modIcon } from '../shared/art.js';

const SPEEDS = [[0, 'Stop'], [0.25, '¼×'], [0.5, '½×'], [1, '1×'], [2, '2×'], [4, '4×']];
// each danger as in the first level that has it
const DANGERS = new Map(Object.keys(MOD_INFO).filter((k) => k !== 'odd' && k !== 'fragile').map((k) => [k, LEVELS.find((l) => l.mods[k])?.mods[k]]).filter(([, v]) => v));
const GROUNDS = ['soft', 'tilt', 'hill', 'conveyor', 'twin', 'bridge'], STILL = ['soft', 'tilt', 'hill']; // (one kind of ground at a time, and these can't quake)
const clash = (a, b) => (GROUNDS.includes(a) && GROUNDS.includes(b)) || (a === 'quake' && STILL.includes(b)) || (b === 'quake' && STILL.includes(a));

export class DevMenu {
  constructor(ui, { game, renderer, scenes, screens, keysPlayer, version }) {
    Object.assign(this, { ui, game, renderer, scenes, screens, keysPlayer });
    this.speed = 1; this.frozen = false; this.endless = false; this.bossScenes = false;
    this.mix = new Set(); this.bots = 0; this.frames = 0; this.since = 0;
    this.saved = structuredClone(game.progress);
    game.levelAvailable = (id) => id === 'remix' || LEVELS.some((l) => l.id === id); // (locked levels too)
    // the clock can stand still while everything else goes on
    const step = game.step.bind(game);
    game.step = (dt) => { const t = game.timeLeft, p = game.phase; step(dt); if (this.frozen && p === 'play' && game.phase === 'play') game.timeLeft = t; };

    const btn = (act, text, more = '') => `<button data-do="${act}" ${more}>${text}</button>`, check = (key, text) => `<label><input type="checkbox" data-on="${key}">${text}</label>`;
    const part = (title, html) => `<section><h3>${title}</h3><div class="row">${html}</div></section>`;
    const pieces = Object.entries(PIECES).filter(([, p]) => !p.special).map(([id, p]) => `<option value="${id}">${p.name}</option>`).join('');
    this.box = document.createElement('div');
    this.box.id = 'dev';
    this.box.innerHTML = `<button class="tab" data-do="toggle">DEV</button><div class="body">
      <header><b>Dev menu</b><small>${version} · nothing here is saved</small></header><pre class="info"></pre>
      ${part('Go to', `${LEVELS.map((l) => btn('go', l.id, `data-v="${l.id}" title="${l.name}"`)).join('')}${btn('go', 'Remix', 'data-v="remix"')}${btn('go', 'Free Play', 'data-v="free"')}${btn('go', 'VS', 'data-v="vs"')}${check('bossScenes', 'With the boss\'s scenes')}`)}
      ${part('Mix dangers', `${[...DANGERS.keys()].map((k) => btn('mix', `${modIcon(k)}<span>${MOD_INFO[k].label}</span>`, `data-v="${k}"`)).join('')}${btn('mixgo', 'Play this mix', 'class="main"')}`)}
      ${part('Round', `${btn('start', 'Start again')}${btn('lobby', 'Lobby')}${btn('win', 'Win now')}${btn('lose', 'Lose now')}${btn('ten', '10 s left')}${btn('end', 'Time\'s up')}`)}
      ${part('Time', `${SPEEDS.map(([v, t]) => btn('speed', t, `data-v="${v}"`)).join('')}${check('frozen', 'Stop the clock')}<label class="wide">Round<input type="range" class="clock" min="0" max="100" step="1"></label>`)}
      ${part('Set off now', `${btn('quake', 'Earthquake')}${btn('meteor', 'Meteor')}${btn('bolt', 'Lightning')}${btn('flip', 'Mixed-up claw')}${btn('glitch', 'Claw glitch')}${btn('push', 'Knock tower over')}`)}
      ${part('Tower', `${btn('half', 'Build half way')}${btn('full', 'Build over the line')}${btn('clear', 'Clear all pieces')}`)}
      ${part('Pieces', `<select class="piece">${pieces}</select>${btn('drop', 'Drop it in')}${btn('give', 'Give to everyone')}${SPECIAL_IDS.map((id) => btn('power', PIECES[id].name, `data-v="${id}"`)).join('')}${check('endless', 'Pieces never run out')}`)}
      ${part('Players', `${btn('bot', 'Add a test player')}${btn('unbot', 'Remove one')}`)}
      ${part('Progress', `${btn('unlock', 'Unlock everything')}${btn('forget', 'Like a new player')}${btn('restore', 'Back to mine')}`)}
      ${part('Pictures', btn('clean', 'Hide everything (click or press a key to end)'))}
    </div>`;
    ui.appendChild(this.box);
    this.info = this.box.querySelector('.info'); this.clock = this.box.querySelector('.clock');
    this.box.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && !b.disabled) { this.act(b.dataset.do, b.dataset.v); this.refresh(); } });
    this.box.addEventListener('change', (ev) => { const k = ev.target.dataset.on; if (k) this[k] = ev.target.checked; ev.target.blur(); });
    this.clock.addEventListener('input', () => { if (game.phase === 'play') game.timeLeft = Math.max(0.05, game.roundTime() * (1 - this.clock.value / 100)); });
    // (its own keys aren't the game's)
    this.box.addEventListener('keydown', (ev) => { if (ev.key !== 'F2' && ev.key !== 'Escape') ev.stopPropagation(); });
    addEventListener('keydown', (ev) => { if (this.clean) { this.setClean(false); return; } if (ev.key === 'F2') { ev.preventDefault(); this.act('toggle'); } });
    addEventListener('pointerdown', () => { if (this.clean) this.setClean(false); });
    this.refresh();
  }

  get playing() { return this.game.phase === 'play' || this.game.phase === 'hold'; }
  get open() { return this.box.classList.contains('open'); }
  setClean(on) { this.clean = on; this.ui.classList.toggle('clean', on); }

  // ---------- what the buttons do ----------

  act(what, v) {
    const g = this.game, sim = g.sim, now = sim.time;
    switch (what) {
      case 'toggle': this.box.classList.toggle('open'); break;
      case 'go': this.go(v === 'free' || v === 'vs' || v === 'remix' ? v : Number(v)); break;
      case 'mix': if (this.mix.has(v)) this.mix.delete(v); else { for (const k of this.mix) if (clash(k, v)) this.mix.delete(k); this.mix.add(v); } break;
      case 'mixgo': this.playMix(); break;
      case 'start': if (g.mode === 'levels' && g.levelId === 'remix' && g.remixDef?.dev) this.playMix(); else this.go(g.mode === 'levels' ? g.levelId : g.mode); break;
      case 'lobby': this.screens.openMenu(false); g.toLobby(); break;
      case 'win': case 'lose': if (this.canEnd) { sim.tower.height = what === 'win' ? Math.max(sim.tower.height, sim.finishHeight + 0.1) : 0; g.finishRound(what === 'win'); } break;
      case 'ten': if (this.playing) g.timeLeft = Math.min(g.timeLeft, 10); break;
      case 'end': if (this.playing) g.timeLeft = 0.01; this.uncheck('frozen'); break;
      case 'speed': this.speed = Number(v); break;
      case 'quake': if (sim.quake && !sim.quaking) { sim.quake.next = now + 2.5; sim.quake.warned = false; } break;
      case 'meteor': if (sim.meteor && !sim.meteor.warn) sim.meteor.next = now + 2.2; break;
      case 'bolt': sim.boltNext = now; break;
      case 'flip': for (const c of sim.claws.values()) c.flipUntil = Math.min(c.flipUntil, now - 9); sim.mixNext = now; break;
      case 'glitch': for (const c of sim.claws.values()) c.nextGlitch = now; break;
      case 'push': for (const p of this.loose()) if (p.body.isDynamic()) { const y = p.body.getPosition().y - sim.padTop; p.body.setAwake(true); p.body.setLinearVelocity({ x: 2 + y * 0.9, y: 1 }); } break;
      case 'half': this.build(0.5); break;
      case 'full': this.build(1); break;
      case 'clear': for (const p of this.loose()) sim.removePiece(p, 'tidy'); break;
      case 'drop': sim.createPiece(this.box.querySelector('.piece').value, -1, sim.tower.count ? sim.tower.x : 0, Math.min(sim.topY - 1.5, sim.padTop + sim.tower.height + 2.5), 0); break;
      case 'give': this.give(this.box.querySelector('.piece').value); break;
      case 'power': if (g.mode === 'vs' && g.teamPower) g.giveTeamPowerup(v); else this.give(v); break;
      case 'bot': this.addBot(); break;
      case 'unbot': if (this.bots) g.removePlayer('dev-' + this.bots--); break;
      case 'unlock': g.progress = { unlocked: LEVELS.length, levels: Object.fromEntries(LEVELS.map((l) => [l.id, { done: true, best: g.progress.levels[l.id]?.best ?? null }])), remix: g.progress.remix }; break;
      case 'forget': g.progress = { unlocked: 1, levels: {}, remix: { wins: 0, best: null } }; break;
      case 'restore': g.progress = structuredClone(this.saved); break;
      case 'clean': this.setClean(true); break;
      default: break;
    }
  }
  uncheck(k) { this[k] = false; this.box.querySelector(`[data-on=${k}]`).checked = false; }
  get canEnd() { return this.game.mode !== 'vs' && (this.playing || this.game.phase === 'countdown'); }

  // straight into a round
  go(where, before) {
    const g = this.game, s = this.scenes;
    this.screens.openMenu(false);
    s.skip();
    g.toLobby();
    if (where === 'free' || where === 'vs') g.setMode(where); else g.setLevel(where);
    before?.();
    if (!g.activeCount) this.keysPlayer();
    if (where === 'vs') while (!vsPlayable(g.activeCount) && this.addBot());
    if (this.bossScenes) s.met.delete(where); else { s.told = true; s.met.add(where); }
    g.startRound();
  }
  playMix() {
    const mods = {};
    for (const k of this.mix) mods[k] = structuredClone(DANGERS.get(k));
    const base = remixLevel(0), pool = base.pool.concat([['magn-cube', 3], ['mags-cube', 3]].filter(([id]) => mods.magnets && !base.pool.some(([q]) => q === id)));
    this.go('remix', () => { this.game.remixDef = { ...base, dev: true, name: 'Dev mix', mods, pool }; });
  }

  // a player nobody steers (they never lead the room, so a real phone keeps the buttons)
  addBot() {
    const p = this.game.addPlayer('dev-' + (this.bots + 1), 'Test ' + (this.bots + 1));
    if (!p) return false;
    p.joinedAt = Infinity;
    this.bots++;
    return true;
  }
  give(id) {
    for (const inv of new Set(this.game.presentPlayers().map((p) => p.inv))) {
      const have = inv.find((it) => it.id === id);
      if (have) { have.n++; have.max = Math.max(have.max, have.n); } else inv.unshift({ id, n: 1, max: 1, ...(PIECES[id].special ? { special: true } : {}) });
    }
    for (const p of this.game.players.values()) p.invVersion++;
  }

  loose() { return [...this.game.sim.pieces].filter((p) => !p.dead && !p.parked && !p.heldBy.size); }
  // a plain, steady, fireproof tower on every pad: pairs of stone blocks with a girder across each
  build(share) {
    const g = this.game, sim = g.sim;
    this.act('clear');
    const size = (id) => { const e = extentsOf(PIECES[id].shape); return { w: e.x1 - e.x0, h: e.y1 - e.y0 }; }, block = size('stone-cube'), beam = size('metal-girder');
    const goal = g.mode === 'vs' ? 9 * share : g.earlyGoal() * share + (share === 1 ? 0.15 : 0), gap = beam.w / 2 - block.w / 2 - 0.1;
    // (on a hill the whole tower leans with the slope; over a chasm it starts with a long piece across)
    const lean = Math.atan(sim.mods.hill?.slope || 0), c = Math.cos(lean), s = Math.sin(lean), bridge = !!sim.mods.bridge;
    const long = bridge && Object.keys(PIECES).filter((id) => !PIECES[id].special && id.startsWith('metal')).sort((a, b) => size(b).w - size(a).w)[0];
    for (const x of !bridge && (sim.vs || sim.split) ? sim.padBodies.map((b) => b.x0) : [0]) {
      let y = 0.01;
      const put = (id, dx, h) => sim.createPiece(id, -1, x + dx * c - (y + h / 2) * s, sim.padTop + dx * s + (y + h / 2) * c, lean);
      if (long) { put(long, 0, size(long).h); y += size(long).h + 0.005; }
      while (y < goal) {
        for (const d of [-1, 1]) put('stone-cube', d * gap, block.h);
        y += block.h + 0.005;
        put('metal-girder', 0, beam.h);
        y += beam.h + 0.005;
      }
    }
  }

  // ---------- each frame ----------

  update(dt) {
    const g = this.game;
    if (!this.bossScenes && this.scenes.scene?.kind === 'end') this.scenes.skip();
    this.frames++; this.since += dt;
    if (this.since < 0.4) return;
    this.fps = Math.round(this.frames / this.since); this.frames = this.since = 0;
    if (this.endless) for (const p of g.players.values()) { let more = false; for (const it of p.inv) if (!it.special && it.n < it.max) { it.n = it.max; more = true; } if (more) p.invVersion++; }
    if (this.open) this.refresh();
  }
  refresh() {
    const g = this.game, sim = g.sim, r = this.renderer.renderer.info.render, play = g.phase === 'play';
    this.info.textContent = `${this.fps ?? '–'} fps · ${r.calls} draws · ${Math.round(r.triangles / 1000)}k triangles\n${g.phase} · ${Math.ceil(g.timeLeft)} s left · ${sim.pieces.size} pieces · ${g.activeCount} players\ntower ${sim.tower.height.toFixed(2)} of ${sim.finishHeight.toFixed(2)} m · ${this.renderer.backdrop.place}, ${this.renderer.backdrop.name}`;
    if (document.activeElement !== this.clock || !play) this.clock.value = Math.round(100 * g.elapsed / g.roundTime());
    const here = g.mode === 'levels' ? String(g.levelId) : g.mode;
    const off = { quake: !play || !sim.quake || sim.quaking, meteor: !play || !sim.meteor, bolt: !play || !sim.mods.dark, flip: !play || !sim.mods.mixup, glitch: !sim.mods.unstable, win: !this.canEnd, lose: !this.canEnd, ten: !this.playing, end: !this.playing, unbot: !this.bots, bot: g.players.size >= 8, mixgo: !this.mix.size };
    for (const b of this.box.querySelectorAll('.body button')) {
      const { do: d, v } = b.dataset;
      b.disabled = !!off[d];
      b.classList.toggle('on', (d === 'go' && v === here) || (d === 'mix' && this.mix.has(v)) || (d === 'speed' && Number(v) === this.speed));
    }
    this.clock.disabled = !play;
  }
}
