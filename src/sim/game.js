// The rules (runs on the TV): players and their kits, the lobby, the round clock, the final "hold it"
// check, power-ups, refills and the end-of-round results; and VS mode's teams, their piles of pieces and
// cannons. Everything physical lives in sim.js.
import { Sim, STEP, CANNON } from './sim.js';
import { dealKits, isTall, onEnd, SHORT_BY } from './kits.js';
import { KITS, PIECES, COLUMNS, SPECIAL_IDS, PLAYER_COLORS } from '../shared/pieces.js';
import { LEVELS, REMIX_AFTER, levelById, forCrew, remixLevel } from '../shared/levels.js';

export const MAX_PLAYERS = 8;
export const DEFAULT_SETTINGS = { roundTime: 240, difficulty: 'normal', powerups: true, cannons: true };
export const SETTING_CHOICES = {
  roundTime: [120, 180, 240, 300, 360],
  difficulty: ['easy', 'normal', 'hard'],
  powerups: [true, false],
  cannons: [true, false],    // VS mode: the cannon round after building
};
const COUNTDOWN = 3;
const JUDGE_TIME = 4;
const OVER_TIME = 3;          // the tower over the line this long starts the hold check…
const HOLD_TIME = 5;
export const STAR3 = 0.5, STAR2 = 0.75; // share of the round time used, for 3 and 2 stars          // …which it has to survive, hands off, to win early
const DROP_AFTER = 45;       // a player gone this long loses their claw
// VS mode's cannon round: the camera moving to the next tower, the time to aim (then it fires by itself),
// and the wait after each shot (and after the last one) for things to stop falling
const CANNON_INTRO = 2, AIM_TIME = 12, AFTER_SHOT = 2.5, AFTER_LAST = 2.5;
// each turn the cannon starts tilted up a little, at half power (a second shot in a row keeps the last one's aim)
const AIM_START = { a: 0.35, p: 0.5 };
// VS: each player waits this long between pieces (so towers go up a piece at a time)
export const SPAWN_WAIT = 5;

// VS mode: two teams for 2, 4 or 6 players, or three teams of one for 3 players, named by where they
// build on the TV
export const vsPlayable = (n) => n === 2 || n === 3 || n === 4 || n === 6;
export const vsTeamCount = (n) => (n === 3 ? 3 : 2);
export function teamInfo(teams, t) {
  const list = teams === 3
    ? [{ name: 'Left', color: '#ff8a3d' }, { name: 'Middle', color: '#2fd27a' }, { name: 'Right', color: '#4aa3ff' }]
    : [{ name: 'Left', color: '#ff8a3d' }, { name: 'Right', color: '#4aa3ff' }];
  return list[t] || { name: '?', color: '#888888' };
}

// how high the finish line is, above the build pad
export function finishHeightFor(players, difficulty) {
  const n = Math.max(2, Math.min(4, players)); // (a bigger crew isn't asked for more: more claws knock into more things)
  const [base, per] = { easy: [4.5, 0.5], normal: [6, 0.6], hard: [7.5, 0.8] }[difficulty] || [6, 0.6];
  return Math.round((base + per * n) * 2) / 2;
}

export function cleanName(name, fallback) {
  const s = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12);
  return s || fallback;
}

// VS: a team's pile of random pieces, a different mix every round (and the same one for every team: see refreshPiles).
// Out of every ordinary piece in the game (no magnets, meteors, cannonballs or power-ups):
// - one to three columns, however big the team, and now and then something long (a beam, a plank, a heavy base…): stood
//   on end, one on another, all of those together come to no more than PILE_TALL metres (see kits.js);
// - and a ton of others, PILE_EACH pieces for each player on the team: at least four kinds are plain building pieces
//   (blocks, bricks, crates…), with more of each of those, and at most two are awkward ones (balls, stars, spires).
export const PILE_EACH = 50, PILE_TALL = 7;
const PILE_KINDS = 10;       // kinds of piece, apart from columns and long ones
const PILE_STAPLE = new Set(['cube', 'brick', 'crate', 'hex']);
const PILE_AWKWARD = new Set(['ball', 'star', 'spire']);
const PILE_SKIP = new Set(['magN', 'magS', 'meteor', 'iron']);
export const PILE_PIECES = Object.keys(PIECES).filter((id) => !PIECES[id].special && !PILE_SKIP.has(PIECES[id].mat));
export const pileKind = (id) => (PILE_STAPLE.has(PIECES[id].shape) ? 'staple' : PILE_AWKWARD.has(PIECES[id].shape) ? 'awkward' : COLUMNS.has(PIECES[id].shape) ? 'column' : isTall(id) ? 'long' : 'other');
const PILE_PICK = { staple: 2, other: 2, awkward: 1 }, PILE_SHARE = { staple: 3, other: 2, awkward: 1 };
export function randomPile(size = 1, random = Math.random) {
  const count = new Map(), add = (id) => count.set(id, (count.get(id) || 0) + 1);
  const pick = (list) => list[Math.floor(random() * list.length)], of = (kind) => PILE_PIECES.filter((id) => pileKind(id) === kind);
  const draw = (bag, weight) => { let r = random() * bag.reduce((t, id) => t + weight[pileKind(id)], 0); for (const id of bag) { r -= weight[pileKind(id)]; if (r <= 0) return id; } return bag[bag.length - 1]; };
  // the columns (each leaving room for the ones still to come), then up to two long pieces in what's left
  let room = PILE_TALL;
  const short = Math.min(...of('column').map(onEnd));
  for (let left = 1 + Math.floor(random() * 3); left > 0; left--) { const id = pick(of('column').filter((q) => onEnd(q) <= room - short * (left - 1))); add(id); room -= onEnd(id); }
  for (let i = 0; i < 2; i++) { const fit = of('long').filter((q) => onEnd(q) <= room); if (fit.length) { const id = pick(fit); add(id); room -= onEnd(id); } }
  // the kinds of everything else: four plain ones, then any (awkward ones half as likely)
  const kinds = [];
  while (kinds.length < 4) kinds.push(pick(of('staple').filter((id) => !kinds.includes(id))));
  while (kinds.length < PILE_KINDS) {
    const awkward = kinds.filter((id) => pileKind(id) === 'awkward').length;
    kinds.push(draw([...of('staple'), ...of('other'), ...(awkward < 2 ? of('awkward') : [])].filter((id) => !kinds.includes(id)), PILE_PICK));
  }
  // one of each, then the rest handed out at random, plain ones three times as likely as awkward ones and others twice
  // (up to a cap for each kind)
  const cap = { staple: 15 * size, other: 7 * size, awkward: 3 * size };
  kinds.forEach(add);
  for (let left = PILE_EACH * size - kinds.length; left > 0; left--) add(draw(kinds.filter((id) => count.get(id) < cap[pileKind(id)]), PILE_SHARE));
  // listed in the game's own order of pieces (wood, then stone, metal…)
  return PILE_PIECES.filter((id) => count.has(id)).map((id) => ({ id, n: count.get(id), max: count.get(id) }));
}

// Levels mode progress (kept by the TV): which levels are unlocked, done, and the best team times
export function cleanProgress(p) {
  const out = { unlocked: 1, levels: {}, remix: { wins: 0, best: null } };
  if (!p || typeof p !== 'object') return out;
  out.unlocked = Math.max(1, Math.min(LEVELS.length, Number(p.unlocked) | 0 || 1));
  for (const l of LEVELS) {
    const r = p.levels?.[l.id];
    if (r && r.done) out.levels[l.id] = { done: true, best: Number.isFinite(r.best) ? r.best : null };
  }
  if (p.remix) out.remix = { wins: Math.max(0, Number(p.remix.wins) | 0), best: Number.isFinite(p.remix.best) ? p.remix.best : null };
  // every level after the last one beaten is open (progress saved when there were fewer levels)
  for (const l of LEVELS) if (out.levels[l.id] && l.id < LEVELS.length) out.unlocked = Math.max(out.unlocked, l.id + 1);
  return out;
}

export class Game {
  constructor({ settings, random = Math.random, progress = null, mode = 'free', level = 1 } = {}) {
    this.progress = cleanProgress(progress);
    this.mode = mode === 'levels' || mode === 'vs' ? mode : 'free';
    this.piles = null;        // VS: a pile of pieces for each team, all the same to begin with (its players' inv is that list)
    this.teamPower = null;    // VS: each team's own power-ups (every team gets the same ones), one list per team
    this.cannon = null;       // VS: the cannon round, while it's on
    this.levelId = 1;
    this.remixDef = null;
    if (this.levelAvailable(level)) this.levelId = level;
    this.settings = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(SETTING_CHOICES)) if (settings && SETTING_CHOICES[k].includes(settings[k])) this.settings[k] = settings[k];
    this.random = random;
    this.players = new Map(); // id -> player
    this.phase = 'lobby';     // lobby | countdown | play | judge | result
    this.phaseT = 0;
    this.timeLeft = this.roundTime();
    this.round = 0;
    this.events = [];
    this.best = 0;
    this.result = null;
    this.crossed = false;
    this.lastRescue = -99;
    this.t = 0;
    this.newSim();
  }

  // ---------- players ----------

  get activeCount() { let n = 0; for (const p of this.players.values()) if (p.present) n++; return n; }

  leader() {
    let best = null;
    for (const p of this.players.values()) if (p.connected && (!best || p.joinedAt < best.joinedAt)) best = p;
    return best;
  }

  isLeader(id) { const l = this.leader(); return !!l && l.id === id; }

  addPlayer(id, name) {
    const known = this.players.get(id);
    if (known) {
      known.connected = true;
      known.leftAt = -1;
      if (name) known.name = cleanName(name, known.name);
      if (!known.present) this.placePlayer(known);
      this.emit({ type: 'rejoin', slot: known.slot, name: known.name });
      return known;
    }
    const used = new Set([...this.players.values()].map((p) => p.slot));
    let slot = -1;
    for (let s = 0; s < MAX_PLAYERS; s++) if (!used.has(s)) { slot = s; break; }
    if (slot < 0) return null;
    const p = {
      id, slot, name: cleanName(name, `Player ${slot + 1}`), color: PLAYER_COLORS[slot].hex, colorName: PLAYER_COLORS[slot].name,
      kit: KITS[slot % KITS.length], inv: dealKits([slot], { players: this.activeCount + 1, pool: this.level?.pool })[0] /* (someone who comes in the middle of a round brings no tall pieces) */, connected: true, leftAt: -1, present: false,
      joinedAt: this.clock(), stats: this.freshStats(), specialsGot: 0, lastRestock: 0, invVersion: 1, nextSpawn: 0,
    };
    this.players.set(id, p);
    this.placePlayer(p);
    this.emit({ type: 'join', slot, name: p.name });
    return p;
  }

  placePlayer(p) {
    p.present = true;
    this.sim.addPlayer(p.slot);
    this.claw(p).enabled = this.canAct();
    if (this.phase === 'lobby') this.refreshLobbyLine();
    else if (this.mode === 'vs' && this.piles) { p.inv = this.pileOf(p); p.invVersion++; } // (in the middle of a round: their new team's)
  }

  setConnected(id, connected) {
    const p = this.players.get(id);
    if (!p) return;
    p.connected = connected;
    p.leftAt = connected ? -1 : this.clock();
    const claw = this.claw(p);
    if (claw && !connected) { claw.input = { mx: 0, ry: 0 }; claw.auto = null; }
  }

  removePlayer(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.sim.removePlayer(p.slot);
    this.players.delete(id);
    this.emit({ type: 'leave', slot: p.slot, name: p.name });
    if (this.phase === 'lobby') this.refreshLobbyLine();
  }

  rename(id, name) {
    const p = this.players.get(id);
    if (p) p.name = cleanName(name, p.name);
  }

  claw(p) { return p ? this.sim.claws.get(p.slot) : null; }

  // a player's pieces changed: their phone needs the new list (in VS, their whole team's: they share a pile)
  bumpInv(p) {
    if (this.mode === 'vs') this.bumpTeam(this.teamOf(p));
    else p.invVersion++;
  }
  // VS: a team's pile or power-ups changed: its players' phones need the new list
  bumpTeam(t) { for (const q of this.players.values()) if (this.teamOf(q) === t) q.invVersion++; }
  freshStats() { return { placed: 0, highest: 0, grabs: 0, lost: 0 }; }
  clock() { return this.t; }

  // ---------- controls (from phones) ----------

  input(id, mx, ry) {
    const p = this.players.get(id), claw = this.claw(p);
    const num = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
    // the cannon round: ▲ ▼ (up and down on the controls) move the cannon along its wall, for whoever's turn it is
    if (this.phase === 'cannon' && this.cannon && this.shooterId() === id) this.cannon.inp = { mx: num(mx), ry: num(ry) };
    if (!claw) return;
    claw.input = { mx: num(mx), ry: num(ry) };
  }

  grab(id) { if (this.phase === 'cannon') { this.fire(id); return; } const c = this.claw(this.players.get(id)); if (c && this.canAct()) c.toggleGrab(); }
  drop(id) { if (this.phase === 'cannon') { this.fire(id); return; } const c = this.claw(this.players.get(id)); if (c && this.canAct()) c.drop(); }

  // what brings the pieces here, for the messages
  get ride() { return this.sim.rafts ? 'hover boat' : 'truck'; }

  rotate(id, dir) {
    const p = this.players.get(id), c = this.claw(p);
    if (!c || !this.canAct()) return false;
    dir = dir > 0 ? 1 : -1;
    // only a new piece turns, on the spawn shelf (its turntable), before it's picked up: never in the claw,
    // and never once it's put back down on the shelf
    const r = this.sim.turnPlatformPiece(p.slot, dir);
    if (r === 'turned') return 'platform';
    this.toast(p, {
      blocked: 'No room to turn it there: move your claw away',
      held: `Let go of it first: pieces turn on your ${this.ride}, not in a claw`,
      glued: 'It\'s glued to something, so it can\'t turn',
      empty: `Only new pieces turn: on your ${this.ride}, before you pick them up`,
    }[r]);
    return false;
  }

  rotateEnd(id) { const c = this.claw(this.players.get(id)); if (c) c.rotateEnd(); }

  canAct() { return this.phase !== 'judge' && this.phase !== 'hold' && this.phase !== 'cannon'; }
  canSpawn() { return this.phase === 'lobby' || this.phase === 'play'; }

  spawn(id, index, angle = 0) {
    const p = this.players.get(id);
    if (!p || !p.present) return false;
    const list = this.invList(p), item = list[index];
    if (!item || !PIECES[item.id]) return false;
    // (in VS a power-up is the team's: when it's used up it goes from the team's list)
    const used = () => {
      const src = this.mode === 'vs' && item.special ? this.teamPower?.[this.teamOf(p)] : p.inv;
      const i = src ? src.indexOf(item) : -1;
      if (i >= 0) src.splice(i, 1);
    };
    const changed = () => this.bumpInv(p);
    if (!this.canSpawn()) { this.toast(p, this.phase === 'countdown' ? 'Wait for GO!' : this.phase === 'hold' ? 'Hands off: wait and see if it stands!' : 'Round over'); return false; }
    const free = this.phase === 'lobby';
    if (!free && item.n <= 0) { this.toast(p, `No ${PIECES[item.id].name} left`); return false; }
    angle = Number.isFinite(angle) ? Math.round(angle / (Math.PI / 4)) * (Math.PI / 4) : 0;
    if (PIECES[item.id].special === 'boost') {
      const claw = this.claw(p);
      if (!claw) return false;
      claw.boostUntil = this.sim.time + 20;
      claw.slipUntil = -1;
      if (!free) { item.n--; if (item.n <= 0) used(); changed(); }
      this.emit({ type: 'boost', slot: p.slot });
      this.toast(p, 'SUPER CLAW! Faster, quicker, stronger for 20 s', true);
      return true;
    }
    // one at a time: the last piece has to leave the shelf before the next one arrives
    if (this.sim.shelfBusy(p.slot)) { this.toast(p, `Take your last piece off your ${this.ride} first`); return false; }
    // VS: and a few seconds between pieces
    const wait = this.spawnWait(p);
    if (wait > 0) { this.toast(p, `Your next piece is ready in ${Math.ceil(wait)} s`); return false; }
    const piece = this.sim.spawnOnPlatform(p.slot, item.id, angle);
    if (!piece) { this.toast(p, `No room on your ${this.ride}: clear it first`); return false; }
    if (free) this.tidyLobby();
    else {
      item.n--;
      if (item.special && item.n <= 0) used();
      changed();
      if (this.mode === 'vs') p.nextSpawn = this.t + SPAWN_WAIT;
    }
    return true;
  }

  // VS: seconds until this player can take another piece (0: now)
  spawnWait(p) { return this.mode === 'vs' && this.phase === 'play' ? Math.max(0, (p.nextSpawn || 0) - this.t) : 0; }

  // what a player can take: their kit, or in VS their team's power-ups and then its pile
  invList(p) {
    if (this.mode !== 'vs') return p.inv;
    return [...(this.teamPower?.[this.teamOf(p)] || []), ...p.inv];
  }

  // free play in the lobby: don't let the floor fill up
  tidyLobby() {
    const loose = [...this.sim.pieces].filter((x) => !x.heldBy.size);
    while (loose.length > 50) this.sim.removePiece(loose.shift(), 'tidy');
  }

  // ---------- free play or levels ----------

  get remixUnlocked() { return !!this.progress.levels[REMIX_AFTER]?.done; }
  levelAvailable(id) { return id === 'remix' ? this.remixUnlocked : Number.isInteger(id) && id >= 1 && id <= this.progress.unlocked; }

  // the level being played (null in free play)
  get level() {
    if (this.mode !== 'levels') return null;
    const def = this.levelId === 'remix' ? this.remixDef || (this.remixDef = remixLevel(this.progress.remix.wins, this.random)) : levelById(this.levelId);
    // fitted to the crew
    if (this.fitted?.def !== def || this.fitted.players !== this.crew) this.fitted = { def, players: this.crew, level: forCrew(def, this.crew) };
    return this.fitted.level;
  }

  // how many the level is fitted to: whoever is there, but it doesn't change in the middle of a round
  get crew() { return this.roundCrew || Math.max(1, this.activeCount); }

  roundTime() { return this.level ? this.level.time : this.settings.roundTime; }
  // (in VS they don't go in the piles: every team gets the same ones, for that team only)
  powerupsOn() { return this.level ? this.level.powerups : this.settings.powerups; }
  targetHeight() { return this.level ? this.level.height : finishHeightFor(this.crew, this.settings.difficulty); }
  // everyone's pieces, dealt out anew (see kits.js; in VS each team has its pile)
  dealAll() {
    const list = this.presentPlayers(), mods = this.level?.mods || {};
    // (a line that drifts: from its lowest point)
    const limit = this.targetHeight() - (mods.moveLine?.amp || 0) - SHORT_BY;
    const kits = this.mode === 'vs' ? null : dealKits(list.map((p) => p.slot), { players: this.crew, pool: this.level?.pool, limit, bridge: !!mods.bridge });
    list.forEach((p, i) => { p.inv = kits ? kits[i] : this.pileOf(p); p.invVersion++; });
  }

  // ---------- VS: teams and their piles ----------

  presentPlayers() { return [...this.players.values()].filter((p) => p.present).sort((a, b) => a.slot - b.slot); }

  // who's on which team: in order of joining (by slot), taking turns, so with two teams it goes left,
  // right, left, right… (and the second player of a team gets the next step up its stairs)
  vsSetup() {
    const list = this.presentPlayers();
    const teams = vsTeamCount(list.length), size = Math.max(1, Math.ceil(list.length / teams));
    return { teams, size, seats: new Map(list.map((p, i) => [p.slot, { team: i % teams, idx: Math.floor(i / teams) }])) };
  }

  teamOf(p) { const seat = p && this.sim.vs?.seats.get(p.slot); return seat ? seat.team : -1; }

  pileOf(p) { return this.piles?.[Math.max(0, this.teamOf(p))] || []; }

  // a pile of random pieces for each team (see randomPile), the same for all of them: what one team takes doesn't
  // change what the others have. A new mix for every round; with `keep`, the same one (filled up again) as long as
  // the same players are playing, so the round uses the piles the lobby showed
  refreshPiles(keep = false) {
    const list = this.presentPlayers(), key = list.map((p) => p.slot).join(',');
    if (keep && this.piles && this.pilesKey === key) for (const pile of this.piles) for (const it of pile) it.n = it.max;
    else {
      const { teams, size } = this.sim.vs, pile = randomPile(size, this.random);
      this.piles = Array.from({ length: teams }, () => pile.map((it) => ({ ...it })));
      this.pilesKey = key;
    }
    for (const p of this.players.values()) { p.inv = this.pileOf(p); p.invVersion++; }
  }

  setMode(mode) {
    if ((mode !== 'free' && mode !== 'levels' && mode !== 'vs') || (this.phase !== 'lobby' && this.phase !== 'result')) return false;
    this.mode = mode;
    this.afterLevelChange();
    return true;
  }

  setLevel(id) {
    if (!this.levelAvailable(id) || (this.phase !== 'lobby' && this.phase !== 'result')) return false;
    this.mode = 'levels';
    this.levelId = id;
    if (id === 'remix') this.remixDef = null;
    this.afterLevelChange();
    return true;
  }

  // a different mode or level: in the lobby, show it (a fresh world with that level's ground and finish line)
  afterLevelChange() {
    // (after a round too: its results belong to the mode and level it was played in)
    this.result = null;
    this.toLobby();
    this.emit({ type: 'settings' });
  }

  // after a won level: on to the next one
  nextLevel() {
    if (this.phase !== 'result' || !this.result?.success || !this.result.next) return false;
    this.levelId = this.result.next;
    if (this.levelId === 'remix') this.remixDef = null;
    this.emit({ type: 'settings' });
    return this.startRound();
  }

  levelsInfo() {
    return {
      mode: this.mode, level: this.levelId, unlocked: this.progress.unlocked, remix: this.remixUnlocked, remixWins: this.progress.remix.wins,
      list: LEVELS.map((l) => ({ id: l.id, name: l.name, done: !!this.progress.levels[l.id]?.done, best: this.progress.levels[l.id]?.best ?? null })),
    };
  }

  setSetting(key, value) {
    if (!(key in SETTING_CHOICES) || !SETTING_CHOICES[key].includes(value)) return false;
    if (this.phase !== 'lobby' && this.phase !== 'result') return false;
    this.settings[key] = value;
    if (this.phase === 'lobby') {
      this.timeLeft = this.roundTime();
      this.refreshLobbyLine();
    }
    this.emit({ type: 'settings' });
    return true;
  }

  // ---------- rounds ----------

  // in the lobby the finish line follows the player count; the top bar only moves (with a fresh
  // lobby world) when the line would get too close to it or too far below it
  refreshLobbyLine() {
    const h = this.targetHeight();
    if (this.mode === 'vs') {
      // VS: a fresh world whenever the teams change (the walls and shelves move)
      const want = this.vsSetup(), have = this.sim.vs;
      const same = have && have.teams === want.teams && have.size === want.size && have.seats.size === want.seats.size
        && [...want.seats].every(([slot, st]) => { const o = have.seats.get(slot); return o && o.team === st.team && o.idx === st.idx; });
      if (!same || h !== this.sim.finishHeight) this.newSim();
      this.refreshPiles(true); // (a new one when someone comes or goes)
      return;
    }
    this.dealAll();
    const maxLevel = Math.max(0, ...[...this.players.values()].filter((p) => p.present).map((p) => Math.floor(p.slot / 2)));
    if (maxLevel >= this.sim.layout.levels) { this.newSim(); return; }
    // (the wind, the rocking base and so on are fitted to the crew too)
    if (this.level && JSON.stringify(this.level.mods) !== JSON.stringify(this.sim.mods)) { this.newSim(); return; }
    if (h === this.sim.finishHeight) return;
    const gap = this.sim.topY - (this.sim.finishY - this.sim.finishHeight + h);
    if (gap < 5.5 || gap > 8) this.newSim();
    else this.sim.setFinishHeight(h);
  }

  newSim() {
    const vs = this.mode === 'vs' ? this.vsSetup() : null;
    this.sim = new Sim({ finishHeight: this.targetHeight(), players: Math.max(2, this.activeCount), mods: this.level ? this.level.mods : {}, vs });
    for (const p of this.players.values()) if (p.present) this.sim.addPlayer(p.slot);
  }

  startRound() {
    if (this.phase === 'countdown' || this.activeCount === 0) return false;
    if (this.mode === 'vs' && !vsPlayable(this.activeCount)) {
      for (const p of this.players.values()) this.toast(p, `VS needs 2, 3, 4 or 6 players (there are ${this.activeCount})`, true);
      this.emit({ type: 'vsneed', n: this.activeCount });
      return false;
    }
    if (this.mode === 'levels' && !this.levelAvailable(this.levelId)) this.levelId = 1;
    if (this.levelId === 'remix' && this.phase !== 'lobby') this.remixDef = null; // a fresh mix each go
    this.round++;
    this.roundCrew = this.activeCount;
    this.newSim();
    this.cannon = null;
    if (this.mode === 'vs') this.refreshPiles(this.phase === 'lobby'); // (from the lobby: the piles it showed)
    this.teamPower = this.mode === 'vs' ? Array.from({ length: this.sim.vs.teams }, () => []) : null;
    this.dealAll();
    for (const p of this.players.values()) {
      p.stats = this.freshStats();
      p.specialsGot = 0;
      p.lastRestock = 0;
      p.nextSpawn = 0;
    }
    this.result = null;
    this.crossed = false;
    this.overT = 0;
    this.timeLeft = this.roundTime();
    this.nextPower = 25 + this.random() * 15;
    this.lastPowerType = null;
    this.lastRescue = -99;
    this.refills = [];         // VS: the kinds that come back to a nearly empty pile, in turn (the same for every team)
    this.refilled = this.piles?.map(() => ({ n: 0, t: 0 }));
    this.setPhase('countdown');
    return true;
  }

  // back to free play (to change settings, or wait for more players)
  toLobby() {
    // (after a won level, the level select has the next one picked: the helicopter flies on to it)
    const r = this.phase === 'result' && this.mode === 'levels' ? this.result : null, on = !!r?.success && !!r.next && r.level.id === this.levelId && r.next !== this.levelId;
    if (on) { this.levelId = r.next; if (r.next === 'remix') this.remixDef = null; }
    this.roundCrew = 0;
    this.newSim();
    this.cannon = null;
    this.teamPower = null;
    if (this.mode === 'vs') this.refreshPiles();
    this.dealAll();
    this.result = null;
    this.timeLeft = this.roundTime();
    this.setPhase('lobby');
    if (on) this.emit({ type: 'settings' });
  }

  // after a round: put the results away so everyone can see (and knock down) the tower
  smash(on = true) {
    if (this.phase !== 'result') return false;
    this.smashing = on;
    this.emit({ type: 'smash', on });
    return true;
  }

  setPhase(phase) {
    this.phase = phase;
    this.phaseT = 0;
    this.smashing = false;
    const handsOff = phase === 'judge' || phase === 'hold' || phase === 'cannon';
    for (const c of this.sim.claws.values()) c.enabled = !handsOff;
    this.emit({ type: 'phase', phase, boats: this.sim.rafts });
  }

  get elapsed() { return this.roundTime() - this.timeLeft; }

  step(dt = STEP) {
    this.t += dt;
    this.phaseT += dt;
    if (this.phase === 'countdown') {
      const before = Math.ceil(COUNTDOWN - (this.phaseT - dt));
      const now = Math.ceil(COUNTDOWN - this.phaseT);
      if (now !== before && now > 0) this.emit({ type: 'count', n: now });
      if (this.phaseT >= COUNTDOWN) { this.setPhase('play'); this.emit({ type: 'go' }); }
    } else if (this.phase === 'play' || this.phase === 'hold') {
      const before = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const now = Math.ceil(this.timeLeft);
      if (now !== before && now <= 10 && now > 0) this.emit({ type: 'tick', n: now });
      if (now !== before && (now === 60 || now === 30)) this.emit({ type: 'warn', n: now });
      if (this.phase === 'hold') this.stepHold(dt);
      else if (this.timeLeft <= 0) {
        this.sim.removeAids();
        this.setPhase('judge');
        this.emit({ type: 'timeup' });
        // VS: the claws go home to their shelves, out of the cannons' way
        if (this.mode === 'vs') for (const c of this.sim.claws.values()) c.parkX = this.sim.layout.slot(c.slot).x;
      } else if (this.mode !== 'vs') {
        // over the line for 3 s in a row: hands off, and see if it stands for 5 s
        // (not when the finish line moves: there only the end counts)
        this.overT = this.sim.tower.height >= this.earlyGoal() ? (this.overT || 0) + dt : 0;
        if (this.overT >= OVER_TIME) this.startHold();
      }
    } else if (this.phase === 'judge') {
      if (this.phaseT >= JUDGE_TIME) {
        if (this.mode === 'vs' && this.settings.cannons) this.startCannons();
        else this.finishRound();
      }
    } else if (this.phase === 'cannon') this.stepCannon(dt);

    // level mechanics the clock drives: the lava rises over the round; the moving line stops for judging
    const sim = this.sim;
    if (sim.mods.lava) {
      const going = this.phase !== 'lobby' && this.phase !== 'countdown';
      const k = going ? Math.min(1, this.elapsed / (this.roundTime() * sim.mods.lava.rise)) : 0;
      sim.lavaY = -0.6 + (sim.lavaTop + 0.6) * k;
    }
    sim.lineFrozen = this.phase === 'judge' || this.phase === 'result' || this.phase === 'cannon';
    sim.hazards = this.phase === 'play';

    this.sim.step(dt);
    for (const e of this.sim.drainEvents()) this.onSimEvent(e);

    if (this.sim.stepCount % 30 === 0) this.slowStep();
  }

  slowStep() {
    const now = this.clock();
    for (const p of [...this.players.values()]) {
      if (!p.connected && p.leftAt >= 0 && now - p.leftAt > DROP_AFTER) this.removePlayer(p.id);
    }
    if (this.phase !== 'play') return;
    if (this.mode === 'vs') {
      this.restockPiles();
      if (this.powerupsOn() && this.elapsed >= this.nextPower && this.timeLeft > 15) {
        this.giveTeamPowerup(null);
        this.nextPower = this.elapsed + 35 + this.random() * 20;
      }
      return;
    }
    const h = this.sim.tower.height;
    // (when the finish line drifts, the tower crossing it back and forth isn't news)
    if (!this.crossed && h >= this.earlyGoal()) { this.crossed = true; this.emit({ type: 'crossed', height: h }); }
    else if (this.crossed && h < this.earlyGoal() - 0.5) { this.crossed = false; this.emit({ type: 'uncrossed', height: h }); }
    // power-ups now and then
    if (this.powerupsOn() && this.elapsed >= this.nextPower && this.timeLeft > 15) {
      this.givePowerup(null, false);
      this.nextPower = this.elapsed + 35 + this.random() * 20;
    }
    // a trickle of refills for anyone nearly out (blocks, not columns or long pieces)
    for (const p of this.players.values()) {
      if (!p.present) continue;
      const left = p.inv.reduce((s, it) => s + (it.special ? 0 : it.n), 0);
      if (left <= 2 && this.elapsed - p.lastRestock >= 10) {
        const short = p.inv.filter((it) => !it.special && !isTall(it.id) && it.n < it.max);
        if (!short.length) continue;
        const it = short[Math.floor(this.random() * short.length)];
        it.n++;
        p.invVersion++;
        p.lastRestock = this.elapsed;
        this.toast(p, `Restock: +1 ${PIECES[it.id].name}`);
      }
    }
  }

  // VS: a trickle of refills for a team whose pile is nearly empty (blocks and such, in the same order for every team)
  restockPiles() {
    this.piles?.forEach((pile, t) => {
      const r = this.refilled[t];
      if (pile.reduce((s, it) => s + it.n, 0) > 2 || this.elapsed - r.t < 8) return;
      const kinds = pile.filter((it) => !isTall(it.id));
      if (this.refills.length <= r.n) this.refills.push(kinds[Math.floor(this.random() * kinds.length)].id);
      const next = this.refills[r.n++], it = pile.find((q) => q.id === next);
      it.n++;
      it.max = Math.max(it.max, it.n);
      r.t = this.elapsed;
      this.bumpTeam(t);
      for (const p of this.players.values()) if (this.teamOf(p) === t) this.toast(p, `Restock: +1 ${PIECES[it.id].name} in your team's pile`);
    });
  }

  // VS: the same power-up for every team, in that team's own list (the other teams can't take it)
  giveTeamPowerup(type) {
    if (!this.teamPower) return;
    if (!type) {
      const options = SPECIAL_IDS.filter((t) => t !== this.lastPowerType);
      type = options[Math.floor(this.random() * options.length)];
    }
    this.lastPowerType = type;
    this.teamPower.forEach((list, t) => {
      const have = list.find((it) => it.id === type);
      if (have) { have.n++; have.max++; } else list.unshift({ id: type, n: 1, max: 1, special: true });
      this.bumpTeam(t);
    });
    this.emit({ type: 'teampowerup', piece: type });
    for (const p of this.players.values()) if (p.present) this.toast(p, `🎁 Your team got a ${PIECES[type].name} (so did every team): ${PIECES[type].tip}`, true);
  }

  givePowerup(type, rescue) {
    const candidates = [...this.players.values()].filter((p) => p.present && p.connected);
    if (!candidates.length) return;
    const least = Math.min(...candidates.map((p) => p.specialsGot));
    const pool = candidates.filter((p) => p.specialsGot === least);
    const p = pool[Math.floor(this.random() * pool.length)];
    if (!type) {
      const options = SPECIAL_IDS.filter((t) => t !== this.lastPowerType);
      type = options[Math.floor(this.random() * options.length)];
    }
    this.lastPowerType = type;
    const have = p.inv.find((it) => it.id === type);
    if (have) { have.n++; have.max++; } else p.inv.unshift({ id: type, n: 1, max: 1, special: true });
    p.specialsGot++;
    p.invVersion++;
    this.emit({ type: 'powerup', slot: p.slot, name: p.name, piece: type, rescue });
    this.toast(p, `${rescue ? 'Rescue! ' : ''}You got a ${PIECES[type].name}: ${PIECES[type].tip}`, true);
  }

  onSimEvent(e) {
    const bySlot = (slot) => { for (const p of this.players.values()) if (p.slot === slot) return p; return null; };
    if (e.type === 'lock') {
      const p = bySlot(e.slot);
      if (p && this.phase === 'play') { p.stats.placed++; p.stats.highest = Math.max(p.stats.highest, e.top); }
    } else if (e.type === 'grab') {
      const p = bySlot(e.slot);
      if (p && this.phase === 'play') p.stats.grabs++;
    } else if (e.type === 'remove' && e.reason === 'lost') {
      const owner = bySlot(e.owner);
      if (owner && !e.special && this.phase !== 'lobby') {
        const it = owner.inv.find((x) => x.id === e.pieceType);
        if (it && it.n < it.max) { it.n++; this.bumpInv(owner); this.toast(owner, `Your ${PIECES[e.pieceType].name} fell off the world: it's back in ${this.mode === 'vs' ? 'your team\'s pile' : 'your kit'}`); }
      }
      const dropper = bySlot(e.releasedBy);
      if (dropper && this.phase === 'play') dropper.stats.lost++;
    } else if (e.type === 'ropeend') {
      const p = bySlot(e.slot);
      if (p) this.toast(p, '🪢 One end is tied on! Now pick the rope up again and put it on another block');
    } else if (e.type === 'rope') {
      const p = bySlot(e.slot);
      if (p) this.toast(p, '🪢 Tied! Those two blocks are roped together');
    } else if (e.type === 'flip') {
      const p = bySlot(e.slot);
      if (p) this.toast(p, `🔀 Your controls are flipped: left is right${e.both ? ' and up is down' : ''}!`, true);
    } else if (e.type === 'collapse') {
      if (this.phase === 'play' && this.mode !== 'vs' && this.powerupsOn() && this.elapsed - this.lastRescue > 25 && this.timeLeft > 20) {
        this.lastRescue = this.elapsed;
        this.givePowerup(this.random() < 0.5 ? 'sp-rope' : 'sp-balloon', true);
      }
    }
    this.emit(e);
  }

  // the height that wins early: the finish line, or when it drifts, the top of its swing
  earlyGoal() { return this.sim.lineAmp ? this.sim.finishBase + this.sim.lineAmp : this.sim.finishHeight; }

  startHold() {
    this.overT = 0;
    this.holdFallT = 0;
    this.sim.removeAids();
    this.setPhase('hold');
    this.emit({ type: 'hold', n: HOLD_TIME });
  }

  stepHold(dt) {
    const before = Math.ceil(HOLD_TIME - (this.phaseT - dt));
    const now = Math.ceil(HOLD_TIME - this.phaseT);
    if (now !== before && now > 0) this.emit({ type: 'holdcount', n: now });
    // fell below the line (for more than a moment): back to building, if there's time left
    this.holdFallT = this.sim.tower.height < this.earlyGoal() - 0.05 ? this.holdFallT + dt : 0;
    if (this.holdFallT > 0.3) {
      this.emit({ type: 'holdfail', height: this.sim.tower.height });
      if (this.timeLeft <= 0) { this.finishRound(); return; }
      this.crossed = false;
      this.setPhase('play');
      return;
    }
    if (this.phaseT >= HOLD_TIME) this.finishRound(true);
  }

  // ---------- VS: the cannon round ----------

  // after building, each tower in turn: every player on the other teams aims the cannon on the wall at it
  // and fires once (twice in a one-on-one)
  startCannons() {
    const sim = this.sim, T = sim.layout.vs.teams;
    const members = (t) => this.presentPlayers().filter((p) => this.teamOf(p) === t).sort((a, b) => sim.vs.seats.get(a.slot).idx - sim.vs.seats.get(b.slot).idx);
    const shots = this.activeCount === 2 ? 2 : 1;
    const queue = [];
    for (let t = 0; t < T; t++) {
      for (let o = 1; o < T; o++) {
        for (const p of members((t + o) % T)) for (let k = 1; k <= shots; k++) queue.push({ target: t, id: p.id, k, of: shots });
      }
    }
    this.cannon = { queue, i: -1, stage: 'intro', t: 0, target: -1, gy: 0, a: AIM_START.a, p: AIM_START.p, inp: { mx: 0, ry: 0 }, ball: null, before: sim.tower.teams.map((tw) => tw.h) };
    this.setPhase('cannon');
    this.emit({ type: 'cannons', shots: queue.length });
    this.nextShot();
  }

  shooterId() { const c = this.cannon; return c && c.i >= 0 && c.i < c.queue.length ? c.queue[c.i].id : null; }

  nextShot() {
    const c = this.cannon, sim = this.sim;
    c.i++;
    // (a tower with nothing standing on its pad isn't worth a shot; nor is a player who has left)
    while (c.i < c.queue.length && (!sim.tower.teams[c.queue[c.i].target].n || !this.players.get(c.queue[c.i].id)?.present)) c.i++;
    if (c.i >= c.queue.length) { c.stage = 'done'; c.t = 0; this.emit({ type: 'cannonsdone' }); return; }
    const turn = c.queue[c.i], p = this.players.get(turn.id);
    const fresh = turn.target !== c.target;
    const again = !fresh && c.shooter === turn.id; // (the same player's next shot keeps their aim)
    c.target = turn.target;
    c.shooter = turn.id;
    c.stage = fresh ? 'intro' : 'aim';
    c.t = 0;
    c.inp = { mx: 0, ry: 0 };
    c.ball = null;
    if (!again) { c.gy = sim.cannonFor(turn.target).y; c.a = AIM_START.a; c.p = AIM_START.p; }
    const T = sim.layout.vs.teams;
    this.emit({ type: 'cannonturn', target: turn.target, team: teamInfo(T, turn.target).name, slot: p.slot, name: p.name, k: turn.k, of: turn.of, fresh });
    this.toast(p, `💥 Your turn${turn.of > 1 ? ` (shot ${turn.k} of ${turn.of})` : ''}! Fire at the ${teamInfo(T, turn.target).name} tower: the joystick sets power and direction, ▲ ▼ move the cannon`, true);
  }

  stepCannon(dt) {
    const c = this.cannon;
    if (!c) return;
    c.t += dt;
    if (c.stage === 'intro' || c.stage === 'aim') {
      // ▲ ▼ move the cannon up and down its wall (already while the camera moves over)
      const range = this.sim.gunRange();
      c.gy = Math.max(range.y0, Math.min(range.y1, c.gy + c.inp.ry * CANNON.lift * dt));
      if (c.stage === 'intro' && c.t >= CANNON_INTRO) { c.stage = 'aim'; c.t = 0; }
      else if (c.stage === 'aim' && c.t >= AIM_TIME) this.fire(this.shooterId(), true);
    } else if (c.stage === 'fly') {
      if (!c.ball || c.ball.dead || c.t > 4) { c.stage = 'after'; c.t = 0; }
    } else if (c.stage === 'after') {
      if (c.t >= AFTER_SHOT) this.nextShot();
    } else if (c.stage === 'done') {
      if (c.t >= AFTER_LAST) this.finishRound();
    }
  }

  // the joystick: the direction to fire in (how far up from level, a) and the power (0..1)
  aimCannon(id, a, p) {
    const c = this.cannon;
    if (this.phase !== 'cannon' || !c || (c.stage !== 'aim' && c.stage !== 'intro') || this.shooterId() !== id) return false;
    if (Number.isFinite(a)) c.a = Math.max(CANNON.amin, Math.min(CANNON.amax, a));
    if (Number.isFinite(p)) c.p = Math.max(0, Math.min(1, p));
    return true;
  }

  // FIRE: only for whoever's turn it is, once it's time to aim (or when the time to aim runs out)
  fire(id, auto = false) {
    const c = this.cannon;
    if (this.phase !== 'cannon' || !c || c.stage !== 'aim' || this.shooterId() !== id) return false;
    const p = this.players.get(id);
    c.ball = this.sim.launchCannon(c.target, c.gy, c.a, c.p, p ? p.slot : -1);
    c.stage = 'fly';
    c.t = 0;
    if (auto && p) this.toast(p, 'Out of time: the cannon fired by itself');
    return true;
  }

  // what the TV draws for the cannon round
  cannonView() {
    const c = this.cannon;
    if (this.phase !== 'cannon' || !c) return null;
    const turn = c.queue[c.i], p = turn && this.players.get(turn.id);
    return {
      target: c.target, stage: c.stage, a: c.a, p: c.p, gun: c.target >= 0 ? { ...this.sim.cannonFor(c.target), y: c.gy } : null,
      shot: c.target >= 0 ? this.sim.cannonShot(c.target, c.gy, c.a, c.p) : null,
      name: p?.name || '', color: p?.color || '#ffffff', k: turn?.k || 0, of: turn?.of || 0,
      left: c.stage === 'aim' ? Math.max(0, AIM_TIME - c.t) : c.stage === 'intro' ? AIM_TIME : 0,
      team: c.target >= 0 ? teamInfo(this.sim.layout.vs.teams, c.target) : null,
    };
  }

  awardsFor(players) {
    const awards = [];
    if (players.length > 1) {
      const top = (key, title, min = 1) => {
        const best = players.reduce((a, b) => (b[key] > a[key] ? b : a), players[0]);
        if (best[key] >= min && players.filter((x) => x[key] === best[key]).length === 1) awards.push({ title, slot: best.slot, name: best.name, value: best[key] });
      };
      top('placed', 'Master Builder');
      top('highest', 'Sky Reacher', 0.5);
      top('grabs', 'Grabby Hands', 3);
      top('lost', 'Butterfingers');
    }
    return awards;
  }

  // VS: the tallest tower standing wins (a draw when the best are within 5 cm)
  finishVs() {
    const sim = this.sim, T = sim.layout.vs.teams, r1 = (v) => Math.round(v * 10) / 10;
    const before = this.cannon ? this.cannon.before : null;
    const players = [...this.players.values()].map((p) => ({ slot: p.slot, name: p.name, color: p.color, team: this.teamOf(p), ...p.stats }));
    const teams = sim.tower.teams.map((tw, t) => ({
      team: t, ...teamInfo(T, t), h: r1(tw.h), before: before ? r1(before[t]) : null, pieces: tw.n,
      players: players.filter((p) => p.team === t).map((p) => ({ name: p.name, color: p.color, slot: p.slot })),
    }));
    const best = Math.max(...teams.map((t) => t.h));
    const top = teams.filter((t) => t.h >= best - 0.05);
    const winner = best > 0 && top.length === 1 ? top[0].team : -1;
    this.best = Math.max(this.best, sim.tower.height);
    this.result = {
      vs: true, teams, winner, cannons: !!this.cannon, success: winner >= 0, height: best, finish: 0, stars: 0,
      roundTime: this.roundTime(), used: this.elapsed, best: this.best, pieces: sim.tower.count, players, awards: this.awardsFor(players), round: this.round, early: false, timeLeft: 0,
    };
    this.cannon = null;
    this.setPhase('result');
    this.emit({ type: 'result', result: this.result });
  }

  finishRound(early = false) {
    if (this.mode === 'vs') { this.finishVs(); return; }
    const height = this.sim.tower.height;
    const finish = this.sim.finishHeight;
    const success = height >= finish;
    // stars for speed: 3 for finishing in the first half of the time, 2 within three quarters, 1 otherwise
    const used = this.elapsed / this.roundTime();
    const stars = !success ? 0 : used <= STAR3 ? 3 : used <= STAR2 ? 2 : 1;
    this.best = Math.max(this.best, height);
    const players = [...this.players.values()].map((p) => ({ slot: p.slot, name: p.name, color: p.color, ...p.stats }));
    const awards = this.awardsFor(players);
    this.result = { success, height, finish, stars, roundTime: this.roundTime(), used: this.elapsed, best: this.best, pieces: this.sim.tower.count, players, awards, round: this.round, early: early && success, timeLeft: this.timeLeft };
    if (this.mode === 'levels') this.levelResult(success);
    this.setPhase('result');
    this.emit({ type: 'result', result: this.result });
  }

  // a level won or lost: record it, unlock the next
  levelResult(success) {
    const r = this.result, id = this.levelId, time = Math.round(this.elapsed);
    r.level = { id, name: this.level.name, time };
    if (!success) return;
    const pr = this.progress;
    // the tower that did it, for the gallery of record builds (the TV keeps the fastest one of each level)
    const builders = r.players.filter((p) => p.placed > 0);
    const build = {
      ...this.sim.snapshot(), time, name: this.level.name, date: Date.now(),
      players: (builders.length ? builders : r.players).map((p) => ({ name: p.name, color: p.color })),
    };
    if (id === 'remix') {
      pr.remix.wins++;
      r.newBest = pr.remix.best === null || time < pr.remix.best;
      if (r.newBest) pr.remix.best = time;
      r.next = 'remix';
    } else {
      const rec = pr.levels[id] || { done: false, best: null };
      const wasRemix = this.remixUnlocked;
      r.newBest = rec.best === null || time < rec.best;
      pr.levels[id] = { done: true, best: r.newBest ? time : rec.best };
      if (id < LEVELS.length) {
        r.unlocked = id + 1 > pr.unlocked ? id + 1 : null;
        pr.unlocked = Math.max(pr.unlocked, id + 1);
        r.next = id + 1;
        if (id === REMIX_AFTER && !wasRemix) r.remixOpen = true;
      } else {
        r.allDone = true;
        r.next = 'remix';
      }
    }
    this.emit({ type: 'progress', progress: pr });
    this.emit({ type: 'build', id, newBest: !!r.newBest, build });
  }

  // ---------- what the phones get ----------

  toast(p, text, big = false) {
    if (p) this.emit({ type: 'toast', id: p.id, text, big });
  }

  emit(e) { this.events.push(e); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  statusFor(id) {
    const p = this.players.get(id);
    if (!p) return null;
    const c = this.claw(p);
    const hold = c?.hold;
    return {
      t: 'st',
      ph: this.phase,
      tl: Math.ceil(this.timeLeft),
      cd: this.phase === 'countdown' ? Math.max(1, Math.ceil(COUNTDOWN - this.phaseT)) : this.phase === 'hold' ? Math.max(1, Math.ceil(HOLD_TIME - this.phaseT)) : 0,
      h: Math.round(this.sim.tower.height * 10) / 10,
      f: Math.round(this.sim.finishHeight * 10) / 10,
      g: !c ? 0 : c.state === 'holding' ? 2 : c.state === 'closed' ? 1 : 0,
      hn: hold ? PIECES[hold.piece.type].name : '',
      tn: c ? Math.round(c.tension() * 100) / 100 : 0,
      sn: hold ? Math.round(hold.strain * 100) / 100 : 0,
      au: !!c?.auto,
      sb: this.sim.shelfBusy(p.slot),
      hb: this.sim.rafts ? 1 : 0,
      ld: this.isLeader(id),
      free: this.phase === 'lobby',
      n: this.activeCount,
      md: this.mode,
      sm: !!this.smashing,
      lv: this.level ? `${this.levelId === 'remix' ? 'Remix' : 'Level ' + this.levelId}: ${this.level.name}` : '',
      bo: c ? Math.max(0, Math.ceil(c.boostUntil - this.sim.time)) : 0,
      fx: c && c.flipUntil > this.sim.time ? (c.flipBoth ? 2 : 1) : 0,
      nx: Math.ceil(this.spawnWait(p) * 10) / 10,
      ...(this.mode === 'vs' ? this.vsStatus(p) : {}),
    };
  }

  // VS, for one phone: its team, every team's height (its own as `h`), and in the cannon round whose turn it is
  vsStatus(p) {
    const sim = this.sim, T = sim.layout.vs.teams, tm = this.teamOf(p);
    const hs = (sim.tower.teams || []).map((t) => Math.round(t.h * 10) / 10);
    const out = { tm, tms: Array.from({ length: T }, (_, t) => teamInfo(T, t)), hs, ok: vsPlayable(this.activeCount), h: tm >= 0 ? hs[tm] || 0 : 0, f: 0 };
    const c = this.cannon;
    if (this.phase === 'cannon' && c) {
      const turn = c.queue[c.i], sh = turn && this.players.get(turn.id);
      const range = this.sim.gunRange(), gun = c.target >= 0 ? this.sim.cannonFor(c.target) : null;
      // this player's shots: how many, and how many fired (for the counter in a one-on-one)
      const mine = c.queue.map((q, i) => [q, i]).filter(([q]) => q.id === p.id);
      const fired = mine.filter(([, i]) => i < c.i || (i === c.i && c.stage !== 'intro' && c.stage !== 'aim')).length;
      out.cn = {
        me: !!turn && turn.id === p.id, st: c.stage, sh: sh?.name || '', tg: c.target, k: turn?.k || 0, of: turn?.of || 0,
        tl: c.stage === 'aim' ? Math.ceil(AIM_TIME - c.t) : 0,
        a: Math.round(c.a * 100) / 100, p: Math.round(c.p * 100) / 100, fc: gun ? gun.face : 1,
        gh: Math.round(((c.gy - range.y0) / (range.y1 - range.y0)) * 100) / 100,
        ms: [fired, mine.length],
      };
    }
    return out;
  }

  inventoryFor(id) {
    const p = this.players.get(id);
    if (!p) return null;
    const lv = this.level;
    const vs = this.mode === 'vs';
    return { t: 'inv', v: p.invVersion, kit: vs ? 'Team pile' : lv ? lv.name : p.kit.name, icon: vs || lv ? '' : p.kit.icon, items: this.invList(p).map((it) => ({ id: it.id, n: it.n, sp: !!it.special, ...(vs && it.special ? { tm: 1 } : {}) })) };
  }
}
