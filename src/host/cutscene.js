// The cut scenes: the company's founder pops up out of his round window in the corner and says what the job is, and
// after a round how it went. It's the only time he's there. Pictures, words and sounds: the round's clock waits for the
// opening one (3-2-1 comes after it), and any button skips it.

const LINES = {
  // the company's motto, on the title screen (or before the first round, if nobody waited for it there)
  story: [['You order it. We stack it. Claw\u00a0Inc. delivers towers anywhere, no matter what!', 'wave']],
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
    this.aside = kind === 'again';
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
    if (!this.holding) this.r.flight = null;
  }

  // the title screen, the first time it's up
  hello() {
    this.r.founder.come(0.6);
    this.start('hello', LINES.story, { lead: 1.6 });
  }

  // true: this event isn't for the screen and the speakers yet (it comes again after the scene)
  onEvent(e, game) {
    if (e.type !== 'phase') return false;
    const f = this.r.founder;
    if (e.phase === 'countdown' && game.phase === 'countdown') {
      const key = game.mode === 'levels' ? game.levelId : game.mode, first = !this.met.has(key);
      this.met.add(key);
      f.come();
      this.sound.ring();
      if (!first) { this.start('again', [this.pick(LINES.again)]); return false; }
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
      if (e.phase !== 'play') f.off();
    }
    return false;
  }

  // how it went
  verdict(game) {
    const res = game.result;
    let line, mood = 'happy';
    if (res.vs) {
      const win = res.teams[res.winner];
      if (win) line = `The ${win.name} crew wins the order!`; else [line, mood] = [LINES.draw, 'fret'];
    } else if (res.success) line = res.allDone && res.level?.id !== 'remix' ? LINES.allDone : this.pick(LINES.won);
    else [line, mood] = [game.best < 1.5 ? LINES.none : this.pick(res.height < game.best * 0.5 ? LINES.fell : res.height > res.finish * 0.8 ? LINES.close : LINES.short), 'sad'];
    this.r.founder.come(0.3);
    this.start('end', [[line, mood]], { lead: 1.1 });
  }

  // enough: on with the game
  skip() { if (this.full) this.end(); }

  end() {
    const s = this.scene, f = this.r.founder;
    if (!s) return;
    this.scene = null;
    this.show();
    f.talking = false;
    f.leave();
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
    f.mood = s.mood;
    f.talking = s.t - s.spoke < 0.2 && n < s.line.length;
    if (this.full) {
      if (s.kind === 'open') this.r.flight = s.lines.slice(s.i + 1).reduce((a, [l]) => a + NEXT + l.length / SPEED + TAIL, Math.max(0, s.len - s.t));
    }
    this.show();
    if (s.kind === 'hello' && s.i === s.lines.length - 1 && n === s.line.length) this.told = true;
    if (s.t > s.len) { if (s.i < s.lines.length - 1) this.say(s.i + 1, NEXT); else this.end(); }
    return null;
  }

  // (after the picture's been worked out) his window in the corner, and the bubble to the left of it, or above it where
  // there's no room (or it's the title screen's)
  place() {
    const bar = this.full ? 0.09 : 0;
    let { x: cx, y: cy, r } = this.r.placeWindow(bar, this.aside), card = null;
    if (this.aside && this.scene) { // (a squarer screen: the level's card is in the way, so he goes above it)
      const c = card = document.getElementById('level-intro').getBoundingClientRect();
      this.above = c.width && c.right > cx - r * 1.2 && c.top < cy + r && c.bottom > cy - r * 1.3 ? c.top - r * 1.3 : 0;
    }
    if (this.aside && this.above) cy = this.r.founder.spot.y = this.above;
    if (!this.scene) return;
    const b = this.bubble, W = innerWidth, H = innerHeight, w = b.offsetWidth, h = b.offsetHeight, edge = H * 0.02, side = cx - r * 1.25 - H * 0.03 - w; // (his hair, and a hand that's waving, stand out over the rim)
    const above = this.scene.kind !== 'open' && this.scene.kind !== 'end' || side < edge, x = above ? Math.max(edge, Math.min(W - w - edge, this.aside ? cx + r * 1.1 - w : W)) : side;
    let y = above ? cy - r * 1.31 - h - H * 0.035 : cy - r * 0.5 - h * 0.6;
    if (card?.width && x < card.right && y < card.bottom && y + h > card.top - H * 0.012) y = card.top - h - H * 0.012; // (nor does the bubble cover the card)
    b.classList.toggle('above', above);
    b.style.setProperty('--tail', `${Math.round(Math.min(w * 0.85, cx - x))}px`);
    b.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(edge, Math.min(H - h - edge, y)))}px)`;
  }
}
