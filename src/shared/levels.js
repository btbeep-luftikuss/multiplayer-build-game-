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
    blurb: 'Flat ground, plenty of time, simple blocks. Learn the claw and stack them up!',
    mods: {},
    pool: [['wood-cube', 12], ['crate', 4], ['wood-short', 2], ['wood-plank', 2], ['wood-beam', 1], ['wood-post', 1]],
  },
  {
    id: 2, name: 'Windy Heights', time: 270, height: 8, powerups: true,
    blurb: 'Gusts push the tower, harder the higher it gets. Build wide and keep it balanced.',
    mods: { wind: { max: 2.0 } },
    pool: [['stone-cube', 10], ['stone-brick', 4], ['stone-slab', 1], ['metal-girder', 1], ['metal-beam', 1], ['stone-pyramid', 2], ['metal-l', 3], ['stone-tall', 1]],
  },
  {
    id: 3, name: 'Soft Ground', time: 270, height: 8, powerups: true,
    blurb: 'The base is springy jelly. Heavy pieces sink where you drop them, so spread the weight.',
    mods: { soft: true },
    pool: [['foam-raft', 1], ['wood-raft', 1], ['foam-cube', 7], ['crate', 6], ['wood-hex', 4], ['foam-roof', 2], ['wood-stairs', 2]],
  },
  {
    id: 4, name: 'Rotating Platform', time: 240, height: 9, powerups: true,
    blurb: 'The base slowly rocks from side to side. Keep the tower\'s weight over the middle.',
    mods: { tilt: { amp: 6, period: 18 } },
    pool: [['rubber-cube', 7], ['clay-brick', 5], ['stone-arch', 1], ['clay-beam', 1], ['metal-t', 3], ['wood-cup', 3], ['metal-cup', 2], ['clay-stairs', 2], ['rubber-ball', 1]],
  },
  {
    id: 5, name: 'Magnetic Blocks', time: 240, height: 9.5, powerups: true,
    blurb: 'Red (N) and blue (S) blocks pull together; two of the same colour push apart.',
    mods: { magnets: true },
    pool: [['magn-cube', 8], ['mags-cube', 8], ['magn-bar', 1], ['mags-bar', 1], ['magn-post', 1], ['magn-plate', 1], ['mags-plate', 1]],
  },
  {
    id: 6, name: 'Lava Rising', time: 270, height: 10, powerups: true,
    blurb: 'Lava rises halfway up the tower and burns wood (stone and metal don\'t burn): build the bottom half fireproof. Hover boats bring your pieces, and always stay on its surface.',
    mods: { lava: { rise: 0.85, upTo: 0.5 } },
    pool: [['stone-cube', 10], ['clay-brick', 5], ['stone-slab', 1], ['metal-girder', 1], ['stone-post', 1], ['metal-plus', 1], ['metal-l', 2], ['wood-cube', 7], ['wood-short', 1], ['crate', 3]],
  },
  {
    id: 7, name: 'Dual Gravity Zones', time: 210, height: 10.5, powerups: true,
    blurb: 'Normal gravity on the left, floaty low gravity on the right. Pieces behave differently on each side.',
    mods: { gravity: { right: 0.35 } },
    pool: [['metal-girder', 1], ['foam-plank', 1], ['metal-plus', 2], ['stone-hex', 3], ['stone-cube', 7], ['foam-cube', 7], ['foam-star', 2], ['wood-tall', 1], ['gold-spire', 1]],
  },
  {
    id: 8, name: 'Moving Target Line', time: 210, height: 10, powerups: true,
    blurb: 'The finish line drifts up and down. Build above the top of its swing (the shaded band) to win early, or just be over the line when the time runs out.',
    mods: { moveLine: { amp: 1.2, period: 22 } },
    pool: [['wood-tall', 1], ['stone-big', 1], ['stone-cube', 8], ['wood-cube', 8], ['crate', 6], ['wood-plank', 1], ['stone-slab', 1], ['gold-spire', 2]],
  },
  {
    id: 9, name: 'Unstable Claws', time: 240, height: 10.5, powerups: true,
    blurb: 'Claws slip and ropes stretch at random, and glass shatters if it hits too hard. Call out your moves!',
    mods: { unstable: { min: 6, max: 13, drop: 0.15 }, fragile: true },
    pool: [['glass-cube', 7], ['rubber-cube', 7], ['glass-hex', 2], ['glass-plank', 1], ['rubber-mat', 1], ['stone-slab', 1], ['wood-stairs', 2], ['metal-t', 2]],
  },
  {
    id: 10, name: 'Final Challenge', time: 190, height: 9.5, powerups: true,
    blurb: 'Wind, a rocking base, magnets and lava rising halfway up the tower (it burns wood: build the bottom half fireproof), all at once, with the least time of all. Good luck!',
    mods: { wind: { max: 1.4 }, tilt: { amp: 4, period: 22 }, magnets: true, lava: { rise: 0.85, upTo: 0.5 } },
    pool: [['magn-cube', 4], ['mags-cube', 4], ['stone-cube', 6], ['stone-slab', 1], ['metal-girder', 1], ['stone-pyramid', 1], ['metal-plus', 1], ['metal-cup', 1], ['stone-tall', 1], ['wood-cube', 6]],
  },
  {
    id: 11, name: 'Frozen Lake', time: 240, height: 9.5, powerups: true,
    blurb: 'Everything is slippery on the ice! Pink rubber stays grippy, and cups and stairs hold what sits in them.',
    mods: { ice: { grip: 0.3 } },
    pool: [['ice-cube', 7], ['ice-post', 1], ['rubber-cube', 8], ['rubber-mat', 1], ['wood-pallet', 1], ['wood-cup', 3], ['metal-cup', 2], ['clay-stairs', 2], ['crate', 3]],
  },
  {
    id: 12, name: 'Hillside', time: 240, height: 10, powerups: true,
    blurb: 'The ground slopes uphill to the right. Levellers (their bottoms are sloped to match) give the tower a flat start.',
    mods: { hill: { slope: 0.18 } },
    pool: [['wood-shim', 3], ['stone-shim', 2], ['stone-big', 1], ['stone-cube', 7], ['wood-cube', 4], ['clay-brick', 7], ['clay-beam', 1], ['metal-l', 2], ['wood-stairs', 1]],
  },
  {
    id: 13, name: 'Conveyor Belt', time: 240, height: 10, powerups: true,
    blurb: 'The build pad is a conveyor belt that runs one way, slows, and runs back. Chase the tower, and keep it off the ends!',
    mods: { conveyor: { speed: 0.8, period: 18 } },
    pool: [['crate', 5], ['metal-crate', 4], ['wood-barrel', 4], ['wood-pallet', 1], ['metal-girder', 1], ['metal-l', 1], ['wood-cube', 7]],
  },
  {
    id: 14, name: 'Earthquake', time: 240, height: 10.5, powerups: true,
    blurb: 'Every so often the ground shakes (you\'ll get a warning). Lay blocks like a bricklayer, each one over the joint below: that rides it out.',
    mods: { quake: { every: 22, len: 4, amp: 0.12, hz: 1.6, ay: 0.02 } },
    pool: [['stone-big', 1], ['clay-big', 1], ['stone-pyramid', 1], ['clay-brick', 10], ['clay-arch', 1], ['wood-raft', 1], ['stone-cube', 8]],
  },
  {
    id: 15, name: 'Double Trouble', time: 300, height: 7, powerups: true,
    blurb: 'Two rooftops, two towers: BOTH have to reach the line. Split the team, and don\'t let one side fall behind.',
    mods: { twin: { gap: 3 } },
    pool: [['stone-tall', 1], ['metal-beam', 1], ['clay-beam', 1], ['glass-cube', 6], ['clay-brick', 8], ['crate', 5], ['metal-t', 1], ['wood-cube', 9]],
  },
  {
    id: 16, name: 'Meteor Shower', time: 210, height: 10.5, powerups: true,
    blurb: 'Fireballs fall where the red target shows: they burn wood and knock things. Hold your claw over the target to block one!',
    mods: { meteors: { min: 8, max: 12 } },
    pool: [['metal-roof', 2], ['stone-cube', 8], ['stone-slab', 1], ['metal-girder', 1], ['stone-hex', 4], ['metal-cup', 2], ['wood-cube', 7], ['wood-short', 1], ['crate', 4]],
  },
  {
    id: 17, name: 'Bridge the Gap', time: 240, height: 8.5, powerups: true,
    blurb: 'Two cliffs and a bottomless chasm. Only what\'s built OVER the gap counts: bridge it, then build up from the middle.',
    mods: { bridge: { gap: 3 } },
    pool: [['metal-bridge', 1], ['metal-girder', 1], ['stone-arch', 1], ['wood-cube', 9], ['stone-cube', 8], ['crate', 3], ['wood-post', 1], ['wood-plank', 1]],
  },
  {
    id: 18, name: 'Lights Out', time: 210, height: 11, powerups: true,
    blurb: 'Night falls: your claw carries a lamp, glow blocks light up the tower, and lightning flashes now and then. Shout what you can see!',
    mods: { dark: true },
    pool: [['glow-cube', 6], ['glow-bar', 1], ['glow-hex', 3], ['wood-cube', 8], ['stone-cube', 7], ['stone-slab', 1], ['candy-post', 1], ['candy-beam', 1], ['crate', 4]],
  },
  {
    id: 19, name: 'Mixed-Up Claws', time: 200, height: 11, powerups: true,
    blurb: 'Every few seconds someone\'s controls flip (left is right, and sometimes up is down) for a while. Your phone tells you when!',
    mods: { mixup: { min: 9, max: 15, len: 9 } },
    pool: [['candy-cube', 11], ['candy-beam', 1], ['candy-post', 1], ['candy-roof', 2], ['rubber-cube', 5], ['rubber-mat', 1], ['wood-hex', 3], ['wood-cup', 2], ['foam-star', 1]],
  },
  {
    id: 20, name: 'Grand Finale', time: 210, height: 12, powerups: true,
    blurb: 'Night, earthquakes, a meteor shower and mixed-up controls, all at once. The ultimate test of teamwork!',
    mods: { dark: true, quake: { every: 26, len: 3.5, amp: 0.1, hz: 1.6, ay: 0.02 }, meteors: { min: 10, max: 15 }, mixup: { min: 14, max: 22, len: 8 } },
    pool: [['stone-big', 1], ['metal-roof', 1], ['glow-cube', 5], ['glow-bar', 1], ['stone-slab', 1], ['stone-cube', 9], ['clay-brick', 6], ['metal-crate', 3], ['stone-tall', 1]],
  },
  {
    // no mechanics: the pieces are the challenge. (Four cups, two upside-down roofs with a log in each and
    // a cone on top just make it.)
    id: 21, name: 'Odd Shapes', time: 300, height: 6, powerups: true,
    blurb: 'No cubes, no bricks, no planks: only awkward pieces. Stack the cups, turn roofs upside down into trays, pair up wedges, and fill the gaps with logs and balls.',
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

// ---------- fitting a level to the crew ----------

// the height to reach, for this many players
export function levelHeight(def, players) {
  return Math.round((players < 2 ? def.height * 0.75 : def.height + 0.25 * (Math.min(4, players) - 2)) * 2) / 2;
}

// More players bring more hands, but also more claws swinging into the tower. So a bigger crew gets a tower that's only
// a little higher, and gentler shoves from the level itself. Someone on their own gets a lower tower and more time.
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
  return { ...def, players: n, height, mods, time: n < 2 ? Math.round((def.time * 1.5) / 10) * 10 : def.time };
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
      const all = ['wood-cube', 'stone-cube', 'crate', 'metal-l', 'stone-pyramid', 'wood-cup', 'metal-cup', 'wood-stairs', 'stone-plus', 'metal-plus',
        'wood-hex', 'stone-hex', 'metal-t', 'clay-brick', 'rubber-cube', 'clay-stairs'];
      const pick = [['wood-cube', 'stone-cube', 'crate'][Math.floor(random() * 3)]]; // (at least one kind of plain block, and most of those)
      while (pick.length < 7) { const id = all[Math.floor(random() * all.length)]; if (!pick.includes(id)) pick.push(id); }
      const pool = pick.map((id, i) => [id, i < 1 ? 8 : i < 3 ? 5 : 3]);
      // (and always something long, and a column)
      const long = ['wood-short', 'stone-slab', 'metal-girder', 'wood-raft', 'clay-beam', 'metal-beam', 'wood-plank', 'stone-arch'];
      for (let i = 0; i < 2; i++) pool.push([long.splice(Math.floor(random() * long.length), 1)[0], 1]);
      pool.push([['wood-post', 'wood-tall', 'stone-tall', 'stone-post'][mods.lava ? 3 : Math.floor(random() * 4)], 1]);
      if (mods.magnets) pool.push(['magn-cube', 3], ['mags-cube', 3]);
      if (mods.lava) pool.unshift(['stone-cube', 8], ['clay-brick', 3]);
      if (mods.ice) pool.push(['rubber-cube', 3], ['wood-cup', 2]);
      if (mods.meteors) pool.push(['metal-roof', 2]);
      if (mods.dark) pool.push(['glow-cube', 3]);
      const merged = new Map();
      for (const [id, n] of pool) merged.set(id, (merged.get(id) || 0) + n);
      return [...merged];
    })(),
  };
}
