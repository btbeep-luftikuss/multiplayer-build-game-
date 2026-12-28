// The cut scenes: the company's founder rides in with the bar and says what the job is, and after a round flies in
// to see how it went. It's the only time they're there. Pictures, words and sounds: the round's clock waits for the
// opening one (3-2-1 comes after it), and any button skips it.
import { BESIDE } from './founder.js';

const LINES = {
  // the company's motto, on the title screen (or before the first round, if nobody waited for it there)
  story: [['You order it. We stack it. Claw\u00a0Inc. delivers towers anywhere, no matter what!', 'ride']],
  // the first time a level is played: what's been ordered this time
  levels: {
    1: ['Our very first order! Nice and easy. Stack it up!', 'pitch'],
    2: ['A tower in a storm? No problem! Hold on to your hats!', 'pitch'],
    3: ['They want it on jelly. JELLY! I love this job.', 'scheme'],
    4: ['The ground rocks? Then we rock too!', 'pitch'],
    5: ['Magnetic blocks! My own invention. Mostly safe.', 'scheme'],
    6: ['On a volcano? Of course we deliver! Don\'t touch the floor.', 'pitch'],
    7: ['Gravity is broken on the right. That wasn\'t me!', 'fret'],
    8: ['They can\'t decide how tall it should be. Aim high!', 'pitch'],
    9: ['I improved your claws last night! Um… good luck.', 'scheme'],
    10: ['Wind, magnets AND lava? We said yes!', 'fret'],
    11: ['A tower on ice. Cool! Careful, it\'s slippery.', 'pitch'],
    12: ['It\'s a bit crooked here. Make it straight!', 'pitch'],
    13: ['The ground is running away! Catch that tower!', 'fret'],
    14: ['Is that my tummy, or an earthquake? Build it wide!', 'fret'],
    15: ['Two roofs, two towers! Split up, crew!', 'pitch'],
    16: ['Rocks from the sky! Block them with your claws!', 'fret'],
    17: ['A tower over a hole? We never say no!', 'scheme'],
    18: ['Who turned off the light? Never mind. Build!', 'pitch'],
    19: ['I mixed up some wires. Left may be right. Right?', 'scheme'],
    20: ['Dark, shaking, rocks falling: my favourite kind of day!', 'scheme'],
    21: ['The good blocks are sold out. Use the funny ones!', 'scheme'],
    remix: ['A surprise order! Even I don\'t know what\'s in it!', 'scheme'],
  },
  free: ['The phone rang! One tower, please. Make it tall!', 'pitch'],
  vs: ['One order, # crews! The tallest tower wins!', 'scheme'], // (#: how many)
  // and when they've been there before
  again: [['Once more, crew!', 'pitch'], ['This time it will stand!', 'pitch'], ['New trucks, new luck!', 'scheme'], ['Another order! Go, go, go!', 'pitch'], ['I believe in you! Mostly.', 'scheme']],
  won: ['It stands! IT STANDS! Ha ha haaa!', 'Another happy delivery! What a crew!', 'My genius! And your claws. Mostly your claws.', 'The company is growing, thanks to you!'],
  allDone: 'Every order delivered! Claw Inc. is famous, thanks to you!',
  short: ['Too short! But I\'ve had worse ideas.', 'Hmm. Towers should be taller than that.', 'A bit small. Like my office!'],
  close: ['So close! Don\'t tell anyone.', 'Argh! One more block!'],
  none: 'Um… where is the tower?',
  fell: ['My beautiful tower!', 'It was standing a minute ago!', 'Oh no. Quick, order more blocks!'],
  draw: 'A tie?! Fine. They get two towers!',
};

const SPEED = 20;         // letters a second
const LEAD = 0.7;         // before the first word
const NEXT = 0.35;        // between one bubble and the next
const TAIL = 1.25;        // after the last word

export class Cutscenes {
  constructor(ui, renderer, hud, sound) {
    Object.assign(this, { ui, r: renderer, hud, sound });
    // { kind: 'hello' | 'open' | 'again' | 'end', lines, i: which one now, line, mood, t: seconds into it, n: letters said, event }
    this.scene = null;
    this.told = false;    // the motto, to the end
    this.met = new Set(); // the levels and modes whose opening they've seen
    this.due = null;      // the event that waited for the scene that's just over
    this.turn = Math.floor(Math.random() * 60);
    const box = this.box = document.createElement('div');
    box.id = 'scene';
    box.innerHTML = '<i class="bar top"></i><i class="bar bottom"><span>Press any button to skip</span></i><div class="speech"><b></b><s></s></div>';
    ui.appendChild(box);
    this.bubble = box.querySelector('.speech');
    [this.said, this.rest] = [this.bubble.querySelector('b'), this.bubble.querySelector('s')];
  }

  // the round waits
  get holding() { return this.scene?.kind === 'open'; }
  // the picture belongs to the scene (a button skips it)
  get full() { return this.holding || this.scene?.kind === 'end'; }

  pick(list) { return list[this.turn++ % list.length]; }

  start(kind, lines, more) {
    this.scene = { kind, lines, ...more };
    this.say(0, more?.lead || LEAD);
  }

  say(i, lead) {
    const s = this.scene, [line, mood] = s.lines[i];
    Object.assign(s, { i, line, mood, lead, t: 0, n: 0, spoke: -9, len: lead + line.length / SPEED + TAIL });
    this.said.textContent = '';
    this.rest.textContent = line;
    this.show();
  }

  show() {
    const s = this.scene, full = this.full;
    this.ui.classList.toggle('scene', full);
    this.box.dataset.kind = s?.kind || '';
    this.hud.scene = full;
    this.bubble.classList.toggle('show', !!s && s.t > s.lead - 0.25);
    if (!s || !full) this.r.shot = null;
    if (!this.holding) this.r.flight = null;
  }

  // the title screen, the first time it's up
  hello() {
    this.r.founder.ride(0.45);
    this.start('hello', LINES.story, { lead: 1.6 });
  }

  // true: this event isn't for the screen and the speakers yet (it comes again after the scene)
  onEvent(e, game) {
    if (e.type !== 'phase') return false;
    const f = this.r.founder;
    if (e.phase === 'countdown' && game.phase === 'countdown') {
      const key = game.mode === 'levels' ? game.levelId : game.mode, first = !this.met.has(key);
      this.met.add(key);
      f.ride(Math.min(6.4, this.r.airlift.helis[1].x - BESIDE)); // (clear of the level's name and the big numbers, and of the helicopter)
      this.sound.ring();
      if (!first) { this.start('again', [this.pick(LINES.again)], { right: true }); return false; }
      const [line, mood] = game.mode === 'levels' ? LINES.levels[key] || LINES.free : LINES[key] || LINES.free;
      const job = [line.replace('#', game.sim.vs?.teams === 3 ? 'three' : 'two'), mood];
      this.start('open', this.told ? [job] : [...LINES.story, job], { event: e });
      this.told = true;
      return true;
    }
    if (e.phase === 'result' && game.phase === 'result') this.verdict(game);
    else {
      if (this.scene && this.scene.kind !== 'hello') this.end();
      this.due = null;
      if (f.act === 'ride' && e.phase === 'play') f.leave(); else if (e.phase !== 'play' && !this.scene) f.off();
    }
    return false;
  }

  // how it went: they fly in beside the tower (the winners', in VS)
  verdict(game) {
    const { sim, result: res } = game, L = sim.layout, tw = sim.tower;
    let x = tw.x || 0, y = tw.count ? tw.topY : sim.padTop, line, mood = 'happy';
    if (res.vs) {
      const win = tw.teams?.[res.winner];
      if (win) { x = win.x; y = sim.padTop + win.h; line = `The ${res.teams[res.winner].name} crew wins the order!`; } else [line, mood] = [LINES.draw, 'fret'];
    } else if (res.success) line = res.allDone && res.level?.id !== 'remix' ? LINES.allDone : this.pick(LINES.won);
    else [line, mood] = [game.best < 1.5 ? LINES.none : this.pick(res.height < game.best * 0.5 ? LINES.fell : res.height > res.finish * 0.8 ? LINES.close : LINES.short), 'sad'];
    // next to the top of a tower that stands; on the ground by one that doesn't
    let edge = x;
    for (const q of tw.set) { const p = q.body.getPosition(); if (Math.abs(p.x - x) < 5) edge = Math.max(edge, p.x); }
    const floor = sim.mods.lava ? Math.max(sim.padTop + 0.4, sim.lavaY + 0.6) : sim.mods.bridge || sim.padTop > 0.9 ? sim.padTop + 0.3 : 0;
    const high = mood === 'happy' ? Math.max(floor, y - 2.4) : floor;
    this.r.founder.visit({ x: Math.min(L.halfW - 2, edge + 2.7), y: high, z: 1.7 }, high > 0.05);
    this.start('end', [[line, mood]], { lead: 1.1, right: true });
  }

  // enough: on with the game
  skip() { if (this.full) this.end(); }

  end() {
    const s = this.scene, f = this.r.founder;
    if (!s) return;
    this.scene = null;
    this.show();
    f.talking = false;
    // (after the opening they stay on the bar until GO, waving)
    if (s.kind === 'open' || s.kind === 'again') f.mood = 'ride'; else f.leave();
    if (s.event) this.due = s.event;
  }

  update(dt, game, titled) {
    const s = this.scene, f = this.r.founder;
    if (!s) { const e = this.due; this.due = null; return e || null; }
    // whatever it was about is over
    const gone = s.kind === 'hello' ? !titled : s.kind === 'end' ? game.phase !== 'result' || game.smashing : game.phase !== 'countdown';
    if (gone) { this.end(); this.due = null; if (s.kind !== 'again') f.off(); return null; }
    s.t += dt;
    const n = Math.max(0, Math.min(s.line.length, Math.floor((s.t - s.lead) * SPEED)));
    if (n > s.n) {
      for (let i = s.n; i < n; i++) if (/[a-z]/i.test(s.line[i]) && i % 3 === 0) { this.sound.voice(s.line.charCodeAt(i), s.mood, s.line[i] === s.line[i].toUpperCase()); s.spoke = s.t; }
      s.n = n;
      this.said.textContent = s.line.slice(0, n);
      this.rest.textContent = s.line.slice(n);
    }
    f.mood = s.kind === 'end' && s.t < 0.5 ? 'ride' : s.mood;
    f.talking = s.t - s.spoke < 0.2 && n < s.line.length;
    if (this.full) {
      this.r.shot = s.kind === 'open' ? { dx: -1.9, dy: 1.55, h: 6.6, cut: true } : { dx: 0.3, dy: 1.6, h: 9 };
      if (s.kind === 'open') this.r.flight = s.lines.slice(s.i + 1).reduce((a, [l]) => a + NEXT + l.length / SPEED + TAIL, Math.max(0, s.len - s.t));
    }
    this.show();
    if (s.kind === 'hello' && s.i === s.lines.length - 1 && n === s.line.length) this.told = true;
    if (s.t > s.len) { if (s.i < s.lines.length - 1) this.say(s.i + 1, NEXT); else this.end(); }
    return null;
  }

  // (after the picture's been worked out) the bubble goes next to their head, on the side with room
  place() {
    if (!this.scene) return;
    const f = this.r.founder, b = this.bubble, W = innerWidth, H = innerHeight, edge = H * 0.02, reach = 1.42; // (reach: how far their hair, and a hand that's waving, stand out)
    const left = this.r.project(f.p.x - reach, f.p.y + 2.0, f.p.z), right = this.r.project(f.p.x + reach, f.p.y + 2.0, f.p.z), gap = H * 0.03;
    const room = this.r.sheet; // (on an upright phone's title: below the logo, above the buttons, and as wide as fits beside them)
    const fits = room ? Math.max(W - right.x, left.x) - gap - W * 0.02 : 0;
    b.style.maxWidth = room ? `${Math.round(Math.min(W * 0.56, Math.max(W * 0.3, fits)))}px` : '';
    const w = b.offsetWidth, h = b.offsetHeight;
    const flip = room ? W - right.x > left.x : this.scene.right ? right.x + w + H * 0.04 < W - edge : left.x - w - H * 0.04 < edge; // (right: the tower, or the timer, is on their other side)
    const x = flip ? right.x + gap : left.x - w - gap, side = room ? W * 0.015 : edge;
    b.classList.toggle('flip', flip);
    const y0 = room ? room.top * H + 4 : edge, y1 = room ? (1 - room.bottom) * H - 6 : H - edge;
    const y = Math.max(y0, Math.min(y1 - h, left.y - h * 0.6));
    b.style.setProperty('--tail', `${Math.round(100 * Math.min(0.66, Math.max(0.2, (left.y - y) / (h || 1))))}%`); // (it points at their head, even so)
    b.style.transform = `translate(${Math.round(Math.min(W - w - side, Math.max(side, x)))}px, ${Math.round(y)}px)`;
  }
}
