// Levels mode: twenty-one handcrafted challenges, and an endless remix (open once Level 10 is beaten). Each level sets its time limit, how
// high the tower must reach, the pieces everyone gets, whether power-ups appear, and the mechanics ("mods") that make
// it hard. The numbers are for two players: forCrew() below fits a level to the players there are. Data only: the TV's
// physics and the phones both read it.

// what each mechanic is called on screen
export const MOD_INFO = {
  wind: { label: 'Wind' },
  soft: { label: 'Soft ground' },
  tilt: { label: 'Rocking base' },
  magnets: { label: 'Magnetic blocks' },
  lava: { label: 'Rising lava (burns wood)' },
  gravity: { label: 'Low gravity on the right' },
  moveLine: { label: 'Moving finish line' },
  unstable: { label: 'Unstable claws' },
  fragile: { label: 'Fragile glass' },
  ice: { label: 'Slippery ice' },
  hill: { label: 'Sloping ground' },
  conveyor: { label: 'Conveyor belt' },
  quake: { label: 'Earthquakes' },
  twin: { label: 'Two towers' },
  meteors: { label: 'Meteor shower' },
  bridge: { label: 'Build over the chasm' },
  dark: { label: 'Lights out' },
  mixup: { label: 'Mixed-up controls' },
  odd: { label: 'Only awkward pieces' },
};

// the Endless Remix opens once this level is beaten
export const REMIX_AFTER = 10;

export const LEVELS = [
  {
    id: 1, name: 'Training Grounds', time: 300, height: 7, powerups: false,
    blurb: 'Flat ground, plenty of time, simple blocks. Put two stacks side by side and lay a plank across them: that ties a floor.',
    mods: {},
    pool: [['wood-cube', 9], ['wood-short', 5], ['wood-plank', 4], ['wood-beam', 3], ['wood-post', 2], ['crate', 2]],
  },
  {
    id: 2, name: 'Windy Heights', time: 270, height: 8, powerups: true,
    blurb: 'Gusts push the tower, harder the higher it gets. Two legs tied together stand where a single one blows over.',
    mods: { wind: { max: 2.0 } },
    pool: [['stone-slab', 4], ['stone-cube', 7], ['metal-girder', 3], ['stone-pyramid', 2], ['metal-l', 3], ['stone-tall', 2]],
  },
  {
    id: 3, name: 'Soft Ground', time: 270, height: 8, powerups: true,
    blurb: 'The base is springy jelly. Heavy pieces sink where you drop them: spread the weight on wide boards.',
    mods: { soft: true },
    pool: [['foam-raft', 3], ['wood-raft', 4], ['foam-cube', 6], ['wood-hex', 3], ['foam-roof', 2], ['crate', 4], ['wood-stairs', 2]],
  },
  {
    id: 4, name: 'Rotating Platform', time: 240, height: 9, powerups: true,
    blurb: 'The base slowly rocks from side to side. Keep the weight over the middle, and tie the legs so they lean on each other.',
    mods: { tilt: { amp: 6, period: 18 } },
    pool: [['rubber-cube', 6], ['stone-arch', 3], ['clay-beam', 4], ['metal-t', 3], ['wood-cup', 2], ['metal-cup', 2], ['clay-stairs', 2], ['rubber-ball', 1]],
  },
  {
    id: 5, name: 'Magnetic Blocks', time: 240, height: 9.5, powerups: true,
    blurb: 'Red (N) and blue (S) blocks pull together; two of the same colour push apart. Stand two legs of one colour side by side and lay the other colour across them.',
    mods: { magnets: true },
    pool: [['magn-cube', 4], ['mags-cube', 4], ['magn-bar', 3], ['mags-bar', 3], ['magn-post', 2], ['mags-post', 2], ['magn-plate', 2], ['mags-plate', 2]],
  },
  {
    id: 6, name: 'Lava Rising', time: 270, height: 10, powerups: true,
    blurb: 'Lava rises halfway up the tower and burns wood (stone and metal don\'t burn): build and tie the bottom half fireproof. Your trucks float on the lava.',
    mods: { lava: { rise: 0.85, upTo: 0.5 } },
    pool: [['stone-slab', 4], ['stone-cube', 7], ['stone-post', 4], ['metal-girder', 3], ['metal-plus', 1], ['metal-l', 2], ['wood-cube', 6], ['wood-short', 4], ['crate', 2]],
  },
  {
    id: 7, name: 'Dual Gravity Zones', time: 210, height: 10.5, powerups: true,
    blurb: 'Normal gravity on the left, floaty low gravity on the right. A tower that straddles both has to be tied well!',
    mods: { gravity: { right: 0.35 } },
    pool: [['metal-girder', 4], ['foam-plank', 3], ['metal-plus', 2], ['stone-hex', 3], ['stone-cube', 4], ['foam-cube', 4], ['foam-star', 2], ['wood-tall', 2], ['gold-spire', 1]],
  },
  {
    id: 8, name: 'Moving Target Line', time: 210, height: 10, powerups: true,
    blurb: 'The finish line drifts up and down. Build above the top of its swing (the shaded band) to win early, or just be over the line when the time runs out.',
    mods: { moveLine: { amp: 1.2, period: 22 } },
    pool: [['wood-tall', 3], ['stone-tall', 2], ['wood-post', 4], ['stone-post', 3], ['wood-plank', 4], ['stone-slab', 3], ['wood-cube', 6], ['gold-spire', 2]],
  },
  {
    id: 9, name: 'Unstable Claws', time: 240, height: 10.5, powerups: true,
    blurb: 'Claws slip and ropes stretch at random, and glass shatters if it hits too hard. Call out your moves!',
    mods: { unstable: { min: 6, max: 13, drop: 0.15 }, fragile: true },
    pool: [['glass-plank', 4], ['glass-cube', 4], ['glass-hex', 2], ['rubber-cube', 5], ['rubber-mat', 2], ['wood-stairs', 2], ['metal-t', 2], ['stone-slab', 2]],
  },
  {
    id: 10, name: 'Final Challenge', time: 190, height: 9.5, powerups: true,
    blurb: 'Wind, a rocking base, magnets and lava rising halfway up the tower (it burns wood: build the bottom half fireproof), all at once, with the least time of all. Good luck!',
    mods: { wind: { max: 1.4 }, tilt: { amp: 4, period: 22 }, magnets: true, lava: { rise: 0.85, upTo: 0.5 } },
    pool: [['magn-cube', 3], ['mags-cube', 3], ['stone-cube', 3], ['stone-slab', 3], ['metal-girder', 3], ['stone-pyramid', 1], ['metal-plus', 1], ['metal-cup', 1], ['stone-tall', 2], ['wood-cube', 5]],
  },
  {
    id: 11, name: 'Frozen Lake', time: 240, height: 9.5, powerups: true,
    blurb: 'Everything is slippery on the ice! Pink rubber stays grippy, and cups and stairs hold what sits in them.',
    mods: { ice: { grip: 0.3 } },
    pool: [['ice-cube', 5], ['ice-post', 2], ['rubber-mat', 4], ['rubber-cube', 5], ['wood-pallet', 2], ['wood-cup', 2], ['metal-cup', 2], ['clay-stairs', 2], ['crate', 2]],
  },
  {
    id: 12, name: 'Hillside', time: 240, height: 10, powerups: true,
    blurb: 'The ground slopes uphill to the right. Levellers (their bottoms are sloped to match) give the tower a flat start.',
    mods: { hill: { slope: 0.18 } },
    pool: [['wood-shim', 3], ['stone-shim', 2], ['stone-big', 3], ['stone-cube', 5], ['wood-short', 4], ['clay-brick', 5], ['clay-beam', 2], ['metal-l', 2], ['wood-stairs', 1]],
  },
  {
    id: 13, name: 'Conveyor Belt', time: 240, height: 10, powerups: true,
    blurb: 'The build pad is a conveyor belt that runs one way, slows, and runs back. Chase the tower, and keep it off the ends!',
    mods: { conveyor: { speed: 0.8, period: 18 } },
    pool: [['crate', 3], ['metal-crate', 2], ['wood-barrel', 4], ['wood-pallet', 5], ['metal-girder', 3], ['metal-l', 1], ['wood-cube', 5]],
  },
  {
    id: 14, name: 'Earthquake', time: 240, height: 10.5, powerups: true,
    blurb: 'Every so often the ground shakes (you\'ll get a warning). Lay blocks like a bricklayer, each one over the joint below: that rides it out.',
    mods: { quake: { every: 22, len: 4, amp: 0.12, hz: 1.6, ay: 0.02 } },
    pool: [['stone-big', 4], ['clay-big', 4], ['stone-pyramid', 1], ['clay-brick', 6], ['clay-arch', 2], ['wood-raft', 3], ['stone-cube', 4]],
  },
  {
    id: 15, name: 'Double Trouble', time: 300, height: 7, gap: 3.6, powerups: true,
    blurb: 'Two rooftops, two towers: BOTH have to be tied and reach the line. Split the team, and don\'t let one side fall behind.',
    mods: { twin: { gap: 3 } },
    pool: [['wood-tall', 2], ['stone-tall', 2], ['glass-cube', 4], ['metal-beam', 4], ['clay-beam', 3], ['clay-brick', 5], ['crate', 2], ['metal-t', 1], ['wood-cube', 5]],
  },
  {
    id: 16, name: 'Meteor Shower', time: 210, height: 10.5, powerups: true,
    blurb: 'Fireballs fall where the red target shows: they burn wood and knock things. Hold your claw over the target to block one!',
    mods: { meteors: { min: 8, max: 12 } },
    pool: [['metal-roof', 2], ['stone-cube', 6], ['stone-slab', 3], ['metal-girder', 3], ['stone-hex', 3], ['metal-cup', 2], ['wood-cube', 5], ['wood-short', 4], ['crate', 2]],
  },
  {
    id: 17, name: 'Bridge the Gap', time: 240, height: 8.5, powerups: true,
    blurb: 'Two cliffs and a bottomless chasm. Only what\'s built OVER the gap counts: bridge it (that ties the first floor), then build up from the middle.',
    mods: { bridge: { gap: 3 } },
    pool: [['metal-bridge', 2], ['wood-bridge', 2], ['metal-girder', 3], ['stone-arch', 2], ['wood-cube', 6], ['stone-cube', 4], ['wood-post', 3], ['wood-plank', 3]],
  },
  {
    id: 18, name: 'Lights Out', time: 210, height: 11, powerups: true,
    blurb: 'Night falls: your claw carries a lamp, glow blocks light up the tower, and lightning flashes now and then. Shout what you can see!',
    mods: { dark: true },
    pool: [['glow-cube', 4], ['glow-bar', 4], ['glow-hex', 2], ['wood-cube', 5], ['stone-cube', 4], ['stone-slab', 3], ['candy-post', 3], ['candy-beam', 2], ['crate', 2]],
  },
  {
    id: 19, name: 'Mixed-Up Claws', time: 200, height: 11, powerups: true,
    blurb: 'Every few seconds someone\'s controls flip (left is right, and sometimes up is down) for a while. Your phone tells you when!',
    mods: { mixup: { min: 9, max: 15, len: 9 } },
    pool: [['candy-cube', 6], ['candy-beam', 5], ['candy-post', 3], ['candy-roof', 2], ['rubber-cube', 3], ['rubber-mat', 2], ['wood-hex', 2], ['wood-cup', 2], ['foam-star', 1]],
  },
  {
    id: 20, name: 'Grand Finale', time: 210, height: 12, powerups: true,
    blurb: 'Night, earthquakes, a meteor shower and mixed-up controls, all at once. The ultimate test of teamwork!',
    mods: { dark: true, quake: { every: 26, len: 3.5, amp: 0.1, hz: 1.6, ay: 0.02 }, meteors: { min: 10, max: 15 }, mixup: { min: 14, max: 22, len: 8 } },
    pool: [['stone-big', 4], ['metal-roof', 1], ['glow-cube', 3], ['glow-bar', 3], ['stone-slab', 3], ['stone-cube', 5], ['clay-brick', 4], ['metal-crate', 2], ['stone-tall', 2]],
  },
  {
    // no mechanics: the pieces are the challenge. (Two cups with a third across them, two more cups, the top one upside
    // down, and a cone on that make it.)
    id: 21, name: 'Odd Shapes', time: 300, height: 6, powerups: true,
    blurb: 'No cubes, no bricks, no planks: only awkward pieces. Stand two cups a little apart and lay a third across them: that ties the floor. Turn roofs upside down into trays, and fill the gaps with logs and balls.',
    mods: { odd: true },
    pool: [['wood-cup', 5], ['clay-roof', 3], ['wood-log', 3], ['wood-wedge', 4], ['stone-pyramid', 2], ['rubber-ball', 2], ['foam-star', 3], ['candy-spire', 2], ['metal-ramp', 2]],
  },
];

export const REMIX = {
  id: 'remix', name: 'Endless Remix', time: 180, height: 10, powerups: true,
  blurb: 'A random mix of mechanics from the levels, a little harder every time you win.',
};

export function levelById(id) {
  if (id === 'remix') return REMIX;
  return LEVELS.find((l) => l.id === id) || null;
}

// ---------- floors: a tower has to be tied together, not just piled up ----------

// Every finish line has floor lines below it. A floor is tied by a long piece lying across two others, somewhere below
// its line (with a block's height or so to spare). Until it is, nothing above the line counts: a column alone never wins.
export const TIE = {
  span: 1.2,    // at least this far (m) between where the piece rests on one and on the other
  slack: 1.5,   // how far above its floor line a tie may still lie
};

// how far apart the floors are: the more players, the closer, as more claws knock into more things
const floorGap = (players) => 3.3 - 0.1 * (Math.max(2, Math.min(8, players)) - 2);

// the floor lines (m above the pad) for a finish line this high
export function floorLines(height, players, gap = floorGap(players), least = 1) {
  const n = Math.max(least, Math.round(height / gap) - 1);
  return Array.from({ length: n }, (_, i) => Math.round((height * (i + 1) / (n + 1)) * 10) / 10);
}

// ---------- fitting a level to the crew ----------

// the height to reach, for this many players
export function levelHeight(def, players) {
  return Math.round((players < 2 ? def.height * 0.75 : def.height + 0.25 * (Math.min(4, players) - 2)) * 2) / 2;
}

// More players bring more hands, but also more claws swinging into the tower. So a bigger crew gets a tower that's only
// a little higher, with more floors to tie (more pieces to lay, and a steadier tower), and gentler shoves from the
// level itself. Someone on their own gets a lower tower and more time.
export const calm = (players) => (players < 2 ? 0.85 : 1 - 0.06 * (Math.min(8, players) - 2));
export function forCrew(def, players) {
  const n = Math.max(1, Math.min(8, players)), c = calm(n), more = Math.max(0, n - 2);
  const height = levelHeight(def, n), mods = { ...def.mods };
  const soften = (k, ...keys) => { if (mods[k]) { mods[k] = { ...mods[k] }; for (const q of keys) if (mods[k][q]) mods[k][q] = Math.round(mods[k][q] * c * 1000) / 1000; } };
  soften('wind', 'max');
  soften('tilt', 'amp');
  soften('quake', 'amp', 'ay');
  soften('conveyor', 'speed');
  if (mods.ice) mods.ice = { grip: Math.round((mods.ice.grip / c) * 100) / 100 };
  // (every claw slips on its own clock, so a bigger crew's clocks run slower)
  if (mods.unstable) mods.unstable = { ...mods.unstable, min: mods.unstable.min * (1 + 0.15 * more), max: mods.unstable.max * (1 + 0.15 * more) };
  return { ...def, players: n, height, mods, floors: floorLines(height, n, def.gap || undefined, mods.bridge ? (n > 4 ? 3 : 2) : 1), // (the bridge itself ties the first)
    time: n < 2 ? Math.round((def.time * 1.5) / 10) * 10 : def.time };
}

// one remix round: two or three mechanics from the levels, a pool of everything. Some mechanics change
// the build pad itself (`pad`), so a mix has at most one of those.
const REMIX_MODS = [
  { make: () => ({ wind: { max: 1.6 } }) },
  { pad: true, make: () => ({ soft: true }) },
  { pad: true, make: () => ({ tilt: { amp: 5, period: 20 } }) },
  { make: () => ({ magnets: true }) },
  { make: () => ({ lava: { rise: 0.85 } }) },
  { make: () => ({ gravity: { right: 0.35 } }) },
  { make: () => ({ moveLine: { amp: 1, period: 22 } }) },
  { make: () => ({ unstable: { min: 7, max: 14, drop: 0.1 }, fragile: true }) },
  { make: () => ({ ice: { grip: 0.4 } }) },
  { make: () => ({ conveyor: { speed: 0.6, period: 18 } }) },
  { pad: true, make: () => ({ quake: { every: 24, len: 3.5, amp: 0.1, hz: 1.6, ay: 0.02 } }) },
  { make: () => ({ meteors: { min: 10, max: 15 } }) },
  { make: () => ({ dark: true }) },
  { make: () => ({ mixup: { min: 12, max: 20, len: 8 } }) },
];
export function remixLevel(wins, random = Math.random) {
  const picks = new Set();
  const n = 2 + (random() < 0.4 ? 1 : 0);
  let guard = 0;
  while (picks.size < n && guard++ < 200) {
    const i = Math.floor(random() * REMIX_MODS.length);
    if (REMIX_MODS[i].pad && [...picks].some((j) => REMIX_MODS[j].pad)) continue;
    picks.add(i);
  }
  const mods = {};
  for (const i of picks) Object.assign(mods, REMIX_MODS[i].make());
  return {
    ...REMIX, mods,
    height: Math.min(14, REMIX.height + wins * 0.5),
    time: Math.max(140, REMIX.time - wins * 5),
    // a random handful of every kind of piece the levels use
    pool: (() => {
      const all = ['wood-cube', 'stone-cube', 'stone-slab', 'wood-short', 'wood-plank', 'metal-l', 'wood-post', 'stone-pyramid', 'wood-cup', 'metal-cup',
        'wood-stairs', 'stone-plus', 'metal-plus', 'wood-tall', 'stone-tall', 'wood-raft', 'wood-hex', 'stone-hex', 'crate', 'metal-girder', 'stone-arch', 'metal-t'];
      const pick = [];
      while (pick.length < 7) { const id = all[Math.floor(random() * all.length)]; if (!pick.includes(id)) pick.push(id); }
      const pool = pick.map((id, i) => [id, i < 2 ? 6 : 3]);
      // (and always something long, to tie the floors with)
      const long = ['wood-short', 'stone-slab', 'metal-girder', 'wood-raft', 'clay-beam', 'metal-beam'];
      for (let i = 0; i < 2; i++) pool.push([long.splice(Math.floor(random() * long.length), 1)[0], 3]);
      if (mods.magnets) pool.push(['magn-cube', 3], ['mags-cube', 3]);
      if (mods.lava) pool.unshift(['stone-cube', 6], ['stone-post', 3]);
      if (mods.ice) pool.push(['rubber-cube', 3], ['wood-cup', 2]);
      if (mods.meteors) pool.push(['metal-roof', 2]);
      if (mods.dark) pool.push(['glow-cube', 3]);
      const merged = new Map();
      for (const [id, n] of pool) merged.set(id, (merged.get(id) || 0) + n);
      return [...merged];
    })(),
  };
}
