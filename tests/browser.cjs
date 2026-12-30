// Browser smoke test (optional; needs Playwright with Chromium): `npm run build`, serve docs/ on
// port 8080 (for example `cd docs && python3 -m http.server 8080`), then `node tests/browser.cjs`.
// It opens the TV and two phones in "local" mode, plays a little through the phone controls,
// runs a round to the end, and saves screenshots in tests/screenshots/.
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Playwright is not installed: skipping the browser test'); process.exit(0); }
const fs = require('fs');
const path = require('path');

const base = process.env.URL || 'http://localhost:8080/';
const out = path.join(__dirname, 'screenshots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext();
  const errors = [];
  const watch = (page, who) => {
    page.on('pageerror', (e) => errors.push(`${who}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${who}: ${m.text()}`); });
  };
  const tv = await ctx.newPage();
  await tv.setViewportSize({ width: 1280, height: 720 });
  watch(tv, 'TV');
  await tv.goto(base + '?local&tv');
  await tv.waitForFunction(() => window.__claw && window.__claw.net.code);
  const code = await tv.evaluate(() => window.__claw.net.code);
  ok(/^[A-Z]{4}$/.test(code), `the TV opens a room (${code})`);

  const phones = [];
  for (const name of ['Ana', 'Bo']) {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 390, height: 780 });
    await p.addInitScript(() => localStorage.removeItem('claw-name'));
    watch(p, name);
    await p.goto(`${base}?join=${code}&local`);
    await p.fill('#name', name);
    await p.click('#go');
    phones.push(p);
  }
  const [ana, bo] = phones;
  await tv.waitForFunction(() => window.__claw.game.players.size === 2, null, { timeout: 10000 });
  ok(true, 'two phones join');
  await ana.waitForSelector('.leader-bar .start');
  await tv.screenshot({ path: path.join(out, 'tv-lobby.png') });
  await ana.screenshot({ path: path.join(out, 'phone-lobby.png') });

  await ana.click('.leader-bar .start');
  // the opening scene: the founder says what the job is, the round waits, and a phone can skip it
  await tv.waitForFunction(() => window.__claw.scenes.holding && window.__claw.scenes.scene.n > 5, null, { timeout: 15000 });
  ok(await tv.evaluate(() => { const { game: g, renderer: r } = window.__claw; return g.phase === 'countdown' && g.phaseT < 0.2 && r.founder.root.visible && document.querySelector('#scene .speech').classList.contains('show'); }), 'a round opens with the founder\'s briefing, and its clock waits');
  ok(await ana.waitForFunction(() => /Look at the TV/.test(document.querySelector('#count').textContent), null, { timeout: 4000 }).then(() => true, () => false), 'the phones say to look at the TV');
  await tv.screenshot({ path: path.join(out, 'tv-scene.png') });
  await ana.screenshot({ path: path.join(out, 'phone-scene.png') });
  { const b = await ana.locator('.buttons .grab').boundingBox(); await ana.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await ana.mouse.down(); await sleep(60); await ana.mouse.up(); }
  ok(await tv.waitForFunction(() => !window.__claw.scenes.holding && window.__claw.game.phaseT > 0.1, null, { timeout: 2500 }).then(() => true, () => false), 'a button on a phone skips it, and the countdown starts');
  await tv.waitForFunction(() => window.__claw.game.phase === 'play', null, { timeout: 20000 });
  ok(true, 'the leader starts the round from their phone');
  ok(await tv.waitForFunction(() => !window.__claw.renderer.founder.root.visible, null, { timeout: 15000 }).then(() => true, () => false), 'and the founder is off when the building starts');

  const drag = async (p, sel, dx, dy, ms) => {
    const b = await p.locator(sel).boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await p.mouse.move(x, y); await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 4 });
    await sleep(ms);
    await p.mouse.up();
  };
  const tap = async (p, sel) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await sleep(60); await p.mouse.up(); };
  const claw = (slot) => tv.evaluate((s) => { const c = window.__claw.game.sim.claws.get(s); return { x: c.x, state: c.state }; }, slot);

  await ana.locator('.cards .card').nth(0).click();
  await tv.waitForFunction(() => window.__claw.game.sim.pieces.size === 1, null, { timeout: 5000 });
  ok(true, 'tapping a piece puts it on the shelf');
  await ana.waitForSelector('.inventory.busy');
  ok(true, 'and the phone says to pick it up before the next one');
  await tap(ana, '.buttons .drop');
  await tv.waitForFunction(() => { const c = window.__claw.game.sim.claws.get(0); return c.state === 'holding' && !c.auto; }, null, { timeout: 20000 });
  ok(true, 'DROP lowers the claw onto the shelf and grabs the piece');
  await drag(ana, '.stick.both', 0, -80, 900);
  const x0 = (await claw(0)).x;
  await drag(ana, '.stick.both', 80, 0, 1600);
  ok((await claw(0)).x > x0 + 1, 'the MOVE pad moves the claw');
  await sleep(1500);
  await tap(ana, '.buttons .drop');
  await tv.waitForFunction(() => window.__claw.game.sim.claws.get(0).state === 'open', null, { timeout: 15000 });
  ok(true, 'DROP lowers the claw and lets go');
  await sleep(1000);
  await tv.screenshot({ path: path.join(out, 'tv-play.png') });
  await bo.screenshot({ path: path.join(out, 'phone-play.png') });

  await tv.evaluate(() => { window.__claw.game.timeLeft = 1; });
  await tv.waitForFunction(() => window.__claw.game.phase === 'result', null, { timeout: 20000 });
  ok(await tv.waitForFunction(() => window.__claw.scenes.scene?.kind === 'end' && window.__claw.renderer.founder.root.visible, null, { timeout: 5000 }).then(() => true, () => false) && !(await tv.isVisible('#results')), 'the founder flies in to see how it went');
  await tv.waitForSelector('#results', { state: 'visible', timeout: 30000 });
  ok(true, 'the round ends with results');
  await sleep(2500);
  await tv.screenshot({ path: path.join(out, 'tv-result.png') });
  await ana.screenshot({ path: path.join(out, 'phone-result.png') });
  ok(await ana.isVisible('#overlay [data-act=again]'), 'the leader can play again from their phone');

  // every level (and the remix) on the real TV, with its hazards made to happen straight away:
  // the TV and the phones must cope with all of them
  const ids = await tv.evaluate(() => {
    const g = window.__claw.game;
    const levels = {}; for (let i = 1; i <= 21; i++) levels[i] = { done: true, best: 99 };
    Object.assign(g.progress, { unlocked: 21, levels });
    return [...Array(21).keys()].map((i) => i + 1).concat(['remix']);
  });
  const places = {};
  for (const id of ids) {
    await tv.evaluate((id) => {
      const g = window.__claw.game;
      g.toLobby(); g.setLevel(id); g.startRound();
      g.setPhase('play'); // (straight in, no countdown)
      const s = g.sim;
      for (let i = 0; i < 4; i++) s.createPiece(g.level.pool[i % g.level.pool.length][0], 0, (i % 2) * 0.4, s.padTop + 0.8 + i * 1.5, 0);
      if (s.quake) s.quake.next = s.time + 2.6;
      if (s.meteor) s.meteor.next = s.time + 2.3;
      if (s.mods.mixup) s.mixNext = s.time + 0.2;
      if (s.mods.dark) s.boltNext = s.time + 0.5;
    }, id);
    await sleep(id === 'remix' ? 3000 : 2200);
    places[id] = await tv.waitForFunction(() => { const b = window.__claw.renderer.backdrop; return !b.next && (b.rise ?? 1) >= 1 && b.place; }, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => 'none');
  }
  await tv.screenshot({ path: path.join(out, 'tv-levels.png') });
  ok(await tv.evaluate(() => window.__claw.game.level.name === 'Endless Remix'), 'every level loads and plays on the TV, hazards and all');
  ok(new Set(ids.slice(0, 21).map((id) => places[id])).size === 21 && !Object.values(places).includes('none'), `every level is somewhere else (${Object.values(places).join(', ')})`);
  // the country behind the field goes along with what the level does: the lava floods it, the wind and the tide reach it
  const felt = {};
  for (const [id, key] of [[6, 'lava'], [2, 'wind'], [8, 'tide']]) {
    felt[key] = await tv.evaluate(async (id) => {
      const { game: g, renderer: r } = window.__claw, w = r.backdrop.weather;
      g.toLobby(); g.setLevel(id); g.startRound();
      const dry = !w.lava?.visible;
      g.phase = 'play'; g.timeLeft = g.roundTime() * 0.4; g.sim.time = 5.5; // (well into the round; a gust is blowing, and the line is on its way up)
      const end = Date.now() + 9000; let seen = {};
      while (Date.now() < end) {
        await new Promise((d) => setTimeout(d, 200));
        const s = g.sim;
        seen = { front: s.lavaY, behind: w.lava?.visible ? w.lava.position.y : null, wind: s.wind, gust: w.gust, line: s.finishHeight - s.finishBase, tide: w.tide, dry };
        if (id === 6 ? seen.behind > 1 : id === 2 ? w.gust * s.wind > 0.05 : w.tide * seen.line > 0.1) break;
      }
      return seen;
    }, id);
  }
  ok(felt.lava.dry && felt.lava.front > 1 && Math.abs(felt.lava.front - felt.lava.behind) < 0.1, `the lava behind the field stands as high as the lava in front (${felt.lava.behind?.toFixed(2)} m, ${felt.lava.front?.toFixed(2)} m)`);
  ok(felt.wind.gust * felt.wind.wind > 0 && felt.tide.tide * felt.tide.line > 0 && felt.wind.behind === null, `the trees lean with the gusts, and the tide goes with the finish line (${felt.wind.gust.toFixed(2)}, ${felt.tide.tide.toFixed(2)})`);
  // the level select: a helicopter hovers over the current level, flies to the next one picked, and the scenery follows
  const marked = [];
  for (const id of [14, 3, 21]) {
    await tv.evaluate((id) => { const g = window.__claw.game; g.toLobby(); g.setLevel(id); }, id);
    await sleep(2500);
    marked.push(await tv.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), h = r('#lobby .heli svg'), t = r('#lobby .lv.sel'); return Math.abs(h.left + h.width / 2 - t.left - t.width / 2) < t.width * 0.3 && h.top < t.top && h.bottom > t.top - 4 && h.bottom < t.bottom && window.__claw.renderer.backdrop.place; }));
  }
  ok(marked.join() === [14, 3, 21].map((id) => places[id]).join(), `a helicopter marks the current level, with its place behind (${marked.join(', ')})`);

  // the gallery of record builds: a won level keeps its tower; the leader shows it on the TV from their phone
  const won = await tv.evaluate(() => {
    const g = window.__claw.game;
    g.toLobby(); g.setLevel(1); g.startRound();
    for (let i = 0; i < 200; i++) g.step();
    for (let y = 0; y < 7.2; y += 1.8) for (const [t, x, dy] of [['stone-cube', -0.7, 0.5], ['stone-cube', 0.7, 0.5], ['stone-slab', 0, 1.4]]) g.sim.createPiece(t, 0, x, g.sim.padTop + y + dy, 0);
    for (let i = 0; i < 60 * 30 && g.phase !== 'result'; i++) g.step();
    return !!g.result?.success;
  });
  await sleep(2400);
  const saved = await tv.evaluate(() => (JSON.parse(localStorage.getItem('claw-records') || '{}')['1'] || {}).pieces?.length || 0);
  ok(won && saved === 12, `a won level's tower is kept on the TV (${saved} pieces)`);
  ok(await tv.waitForSelector('#results .saved', { state: 'visible', timeout: 30000 }).then(() => true, () => false), 'and the results say so (after the founder\'s visit)');
  // the helicopter flies from one level to the next: on the results (TV and phone), then on the level select, where the
  // next level is picked, and on the leader's phone when they tap another one
  const trip = (p, q) => p.waitForFunction((q) => { const h = document.querySelector(q + ' .trip .heli'), n = document.querySelector(q + ' .trip .next'); if (!h || !h.getClientRects().length) return false; const a = h.getBoundingClientRect(), b = n.getBoundingClientRect(); return Math.abs(a.left + a.right - b.left - b.right) < b.width * 0.4; }, q, { timeout: 15000 }).then(() => true, () => false);
  ok(await trip(tv, '#results') && await trip(ana, '#overlay'), 'after a won level the helicopter flies to the next one, on the TV and on the phone');
  const watchHeli = (box, sel) => new Promise((done) => { // (where it's been, until it hovers over the picked level)
    const t0 = performance.now(), seen = new Set();
    const tick = () => {
      const h = document.querySelector(box + ' .heli')?.getBoundingClientRect(), l = document.querySelector(box + ' ' + sel)?.getBoundingClientRect();
      if (h?.width) seen.add(Math.round(h.left / 4) + ' ' + Math.round(h.top / 4));
      const there = h && l && h.top < l.top && h.bottom > l.top && h.left < l.right && h.right > l.left;
      if (performance.now() - t0 > 6000 || (there && performance.now() - t0 > 2500)) done({ there: !!there, spots: seen.size }); else requestAnimationFrame(tick);
    };
    tick();
  });
  const onTv = tv.evaluate(`(() => { window.__claw.game.toLobby(); return (${watchHeli})('#lobby .level-map', '.lv.sel'); })()`);
  const nextUp = await onTv, flown = await tv.evaluate(() => { const f = window.__claw.hud.flight, e = f?.effect; return e ? { ms: e.getTiming().duration, from: e.getKeyframes()[0].transform } : null; }); // (a test computer may draw too few frames to count on seeing it on its way)
  ok(nextUp.there && flown?.ms > 400 && !/^translate\(-?0px/.test(flown.from) && await tv.evaluate(() => window.__claw.game.levelId) === 2, `the level select has the next level picked, and it flies there (${JSON.stringify(flown)})`);
  await ana.waitForSelector('.leader-bar .settings');
  await ana.click('.leader-bar .settings');
  await ana.waitForSelector('#overlay .levels [data-level="2"].sel');
  await sleep(1300);
  // a name being typed isn't lost when the TV sends something, and a new name survives a lost connection
  await bo.click('#pad .menu-btn');
  await bo.fill('#overlay .rename input', 'Bobby');
  await tv.evaluate(() => { const g = window.__claw.game; g.setSetting('powerups', !g.settings.powerups); g.setSetting('powerups', !g.settings.powerups); g.setSetting('difficulty', 'easy'); });
  await sleep(600);
  ok(await bo.inputValue('#overlay .rename input') === 'Bobby', 'typing a new name goes on while the leader changes the settings');
  await bo.click('#overlay [data-act=rename]');
  await tv.waitForFunction(() => [...window.__claw.game.players.values()].some((p) => p.name === 'Bobby'), null, { timeout: 5000 });
  await tv.evaluate(() => { const c = window.__claw, send = c.net.send, bo = [...c.game.players.values()].find((p) => p.name === 'Bobby').id; c.game.setSetting('difficulty', 'normal'); c.net.send = (id, ...a) => { if (id !== bo) send(id, ...a); }; setTimeout(() => { c.net.send = send; }, 5500); });
  await bo.waitForFunction(() => window.__pad.state.connState !== 'open', null, { timeout: 9000 });
  await bo.waitForFunction(() => window.__pad.state.connState === 'open', null, { timeout: 9000 });
  await sleep(300);
  ok(await tv.evaluate(() => [...window.__claw.game.players.values()].map((p) => p.name).join()) === 'Ana,Bobby', 'and the new name is still there after a lost connection');
  const onPhone = await ana.evaluate(`(() => { document.querySelector('#overlay .levels [data-level="1"]').click(); return (${watchHeli})('#overlay .levels', '.lv.sel'); })()`);
  ok(onPhone.there && onPhone.spots > 3 && await tv.evaluate(() => window.__claw.game.levelId) === 1, `on the leader's phone it flies to the level they tap (${onPhone.spots} spots on the way)`);
  // someone presses a button at the very moment a round ends: nothing breaks
  const errorsBefore = errors.length;
  await tv.evaluate(() => { const g = window.__claw.game; g.startRound(); for (let i = 0; i < 200; i++) g.step(); g.finishRound(false); g.toLobby(); });
  await sleep(800);
  ok(errors.length === errorsBefore && await tv.evaluate(() => window.__claw.game.phase) === 'lobby', 'leaving at the very moment a round ends breaks nothing');
  await ana.click('#overlay [data-act=gallery]');
  await tv.waitForFunction(() => window.__claw.gallery.isOpen && window.__claw.gallery.city && document.querySelector('#gallery .view canvas'), null, { timeout: 15000 });
  await sleep(1500);
  const street = await tv.evaluate(async () => {
    const G = window.__claw.gallery;
    const img = new Image();
    img.src = document.querySelector('#gallery .view canvas').toDataURL();
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 320; c.height = 180;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 320, 180);
    const d = g.getImageData(0, 0, 320, 180).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 7) seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3);
    const lots = G.city.lots;
    const ordered = lots.every((l, i) => i === 0 || l.x0 >= lots[i - 1].x1 - 1e-6);
    return { colours: seen.size, lots: lots.length, tags: document.querySelectorAll('#gallery .gtag').length, chips: document.querySelectorAll('#gallery .map .chip').length, built: lots.filter((l) => l.rec).map((l) => l.id), ordered, focus: lots[G.focus].id };
  });
  ok(street.lots === 22 && street.tags === 22 && street.chips === 22 && street.ordered, 'the gallery is one street with a plot (and a name tag) for every level');
  ok(street.built.join() === '1' && street.colours > 60, `the won level's tower stands on its plot (${street.colours} colours in view)`);
  ok(street.focus === '1', 'it opens at the level picked in the lobby');
  await ana.waitForSelector('.leader-bar [data-bar=gnext]');
  await ana.click('.leader-bar [data-bar=gnext]');
  await tv.waitForFunction(() => { const G = window.__claw.gallery; return G.city.lots[G.focus].id === '2' && Math.abs(G.camX - G.target) < 0.05; }, null, { timeout: 8000 });
  await tv.screenshot({ path: path.join(out, 'tv-gallery.png') });
  // dragging the street along, and clicking a plot
  const before = await tv.evaluate(() => window.__claw.gallery.target);
  await tv.mouse.move(800, 300); await tv.mouse.down(); await tv.mouse.move(400, 310, { steps: 6 }); await tv.mouse.up();
  await sleep(600);
  ok(await tv.evaluate((b) => window.__claw.gallery.target > b + 5, before), 'dragging scrolls along the street');
  await tv.click('#gallery .map .chip[data-lot="0"]');
  await tv.waitForFunction(() => window.__claw.gallery.focus === 0, null, { timeout: 5000 });
  ok(true, 'the leader flips through the records from their phone');
  await ana.click('.leader-bar [data-bar=gclose]');
  await tv.waitForFunction(() => !window.__claw.gallery.isOpen, null, { timeout: 5000 });
  ok(true, 'and closes the gallery');

  // VS: the leader picks it on their phone; two teams with a wall between them; then the cannon round,
  // where the shooter's phone aims and fires
  // (closing the gallery from the phone goes back to the settings sheet)
  if (!(await ana.isVisible('#overlay [data-mode=vs]'))) { await ana.waitForSelector('.leader-bar .start'); await ana.click('.leader-bar .settings'); }
  await ana.evaluate(() => { document.querySelector('#overlay').scrollTop = 0; });
  await ana.click('#overlay [data-mode=vs]');
  await tv.waitForFunction(() => window.__claw.game.mode === 'vs' && window.__claw.game.sim.walls.length === 1, null, { timeout: 5000 });
  // (the list is drawn with the next frame)
  ok(await tv.waitForFunction(() => document.querySelectorAll('#lobby .vs-box .team').length === 2, null, { timeout: 5000 }).then(() => true, () => false), 'VS from the phone: the TV shows two teams, a wall between them');
  await ana.click('#overlay [data-act=close]');
  await ana.click('.leader-bar .start');
  await tv.waitForFunction(() => window.__claw.game.phase === 'play', null, { timeout: 20000 });
  await bo.waitForSelector('#pad .me .tm:not(:empty)');
  ok(true, 'each phone shows its team');
  // one piece every 5 seconds: the phone counts down to the next one
  await bo.click('#pad .cards .card:not(.special)');
  await tv.waitForFunction(() => window.__claw.game.sim.pieces.size > 0, null, { timeout: 5000 });
  await tv.evaluate(() => { const sim = window.__claw.game.sim; for (const p of [...sim.pieces]) sim.removePiece(p, 'tidy'); });
  await bo.waitForSelector('#pad .inventory.wait');
  ok(/Next piece in [1-5] s/.test(await bo.getAttribute('#pad .inventory', 'data-label')), 'VS: the phone counts down to the next piece');
  // the same power-up for every team, tagged as the team's own
  await tv.evaluate(() => window.__claw.game.giveTeamPowerup('sp-goo'));
  await bo.waitForSelector('#pad .card.special .tg');
  await ana.waitForSelector('#pad .card.special .tg');
  await bo.screenshot({ path: path.join(out, 'phone-vs-wait.png') });
  ok(true, 'every team gets the power-up, tagged TEAM on their phones');
  await tv.evaluate(() => {
    const g = window.__claw.game, sim = g.sim;
    for (const sec of sim.layout.vs.sections) for (let i = 0; i < 4; i++) sim.createPiece('wood-cube', 0, sec.padX, sim.padTop + 0.5 + i);
    g.timeLeft = 0.5;
  });
  await tv.waitForFunction(() => window.__claw.game.phase === 'cannon' && window.__claw.game.cannon.stage === 'aim', null, { timeout: 20000 });
  const shooterIdx = await tv.evaluate(() => [...window.__claw.game.players.keys()].indexOf(window.__claw.game.shooterId()));
  const sp = phones[shooterIdx];
  await sp.waitForSelector('body.my-shot');
  const op = phones[1 - shooterIdx];
  ok(/YOUR TURN/.test(await sp.textContent('#pad .turn-banner')) && /'s turn/.test(await op.textContent('#pad .turn-banner')), 'the cannon round: the shooter\'s phone says it\'s their turn, the other says whose');
  ok(await sp.waitForFunction(() => document.querySelector('#pad .grab')?.textContent.trim() === 'FIRE', null, { timeout: 4000 }).then(() => true, () => false), '  and the shooter\'s big button says FIRE');
  ok(await sp.isVisible('#pad .cannon-pad .shots .balls') && (await sp.locator('#pad .cannon-pad .shots .balls i').count()) === 2, '  one-on-one: a counter for the two shots');
  const gy0 = await tv.evaluate(() => window.__claw.game.cannon.gy);
  await drag(sp, '#pad .lift .lift-up', 0, 0, 1200);
  ok(await tv.evaluate((y) => window.__claw.game.cannon.gy > y + 0.8, gy0), 'holding ▲ moves the cannon up its wall');
  const face = await tv.evaluate(() => window.__claw.game.cannonView().gun.face);
  await drag(sp, '#pad .aimstick svg', face * 50, -50, 300);
  const aimNow = await tv.evaluate(() => ({ a: window.__claw.game.cannon.a, p: window.__claw.game.cannon.p }));
  ok(Math.abs(aimNow.a - Math.PI / 4) < 0.15 && aimNow.p > 0.2 && aimNow.p < 0.9, `the joystick sets the direction and power (${Math.round(aimNow.a * 180 / Math.PI)}°, ${Math.round(aimNow.p * 100)}%)`);
  await sp.screenshot({ path: path.join(out, 'phone-vs-cannon.png') });
  await op.screenshot({ path: path.join(out, 'phone-vs-cannon-wait.png') });
  await sp.click('#pad .grab', { force: true });
  await tv.waitForFunction(() => window.__claw.game.cannon && window.__claw.game.cannon.stage !== 'aim', null, { timeout: 5000 });
  await sleep(700);
  await tv.screenshot({ path: path.join(out, 'tv-vs-cannon.png') });
  ok(true, 'FIRE fires');
  await tv.evaluate(() => { const g = window.__claw.game; for (let i = 0; i < 60 * 80 && g.phase !== 'result'; i++) { if (g.cannon && g.cannon.stage === 'aim') g.fire(g.shooterId()); g.step(); } });
  // (after the boss's line, about 4 seconds of the game's own time: a frame counts for 0.1 s at most, so a test computer
  // that draws only a few frames a second takes longer. So what's measured is the game's time)
  const shown = await tv.evaluate(() => new Promise((done) => {
    const t0 = performance.now(), R = document.getElementById('results');
    let last = t0, frames = 0, own = 0;
    const tick = (now) => {
      own += Math.min(0.1, Math.max(0, now - last) / 1000); last = now; frames++;
      const up = R.matches('.vs') && R.getClientRects().length > 0 && getComputedStyle(R).visibility !== 'hidden';
      if (up || own > 8 || now - t0 > 60000) done({ up, own: +own.toFixed(1), real: +((now - t0) / 1000).toFixed(1), frames }); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }));
  ok(shown.up, `the VS results on the TV (${shown.own} s of the game's time, ${shown.real} s on the clock, ${shown.frames} frames)`);
  ok(await ana.waitForSelector('#overlay .team-line', { state: 'visible', timeout: 5000 }).then(() => true, () => false), 'and on the phones');
  await sleep(1000);
  await tv.screenshot({ path: path.join(out, 'tv-vs-result.png') });

  // the home screen, on a TV and on a phone that shows the game itself, both ways up: every button is on the screen, big
  // enough for a thumb, and nothing lies over it; the boss stands in the bottom right corner
  for (const [w, h] of [[1280, 720], [390, 760], [360, 560], [760, 360]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage();
    watch(p, `${w}x${h}`);
    await p.goto(base + '?local&tv');
    await p.waitForFunction(() => window.__claw && document.querySelector('#scene .speech.show s'), null, { timeout: 25000 });
    await p.waitForFunction(() => window.__claw.renderer.founder.u === 1, null, { timeout: 15000 });
    const bad = await p.evaluate(() => {
      const bad = [], out = (r) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
      for (const b of document.querySelectorAll('#title .go')) {
        const r = b.getBoundingClientRect(), name = b.innerText.trim().split('\n')[0];
        if (out(r) || r.height < 34) bad.push(`${name}: ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
        for (const s of ['#scene .speech', '#sound-hint.show', '#title .joincard']) {
          const q = document.querySelector(s)?.getBoundingClientRect();
          if (q && q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) bad.push(`${s} over ${name}`);
        }
      }
      if (out(document.querySelector('#title .joincard').getBoundingClientRect())) bad.push('the join card is cut off');
      // (his round window in the bottom right corner, with his hat and hair standing out over its rim)
      const r = window.__claw.renderer, { x, y, r: R } = r.founder.spot, floor = r.sheet ? innerHeight * (1 - r.sheet.bottom) : innerHeight, hat = y - R * 1.25;
      if (r.founder.act !== 'in' || x - R < innerWidth * 0.5 || x + R * 1.1 > innerWidth || y + R * 1.1 > floor || y < floor * 0.6) bad.push(`the boss is at ${Math.round(x)}, ${Math.round(y)}, ${Math.round(R)}`);
      for (const b of document.querySelectorAll('#title .go')) { const q = b.getBoundingClientRect(); if (q.right > x - R * 1.2 && q.bottom > hat && q.top < y + R * 1.1) bad.push('the boss covers a button'); }
      const say = document.querySelector('#scene .speech').getBoundingClientRect(), card = document.querySelector('#title .joincard').getBoundingClientRect();
      if (say.bottom > hat || (say.top < card.bottom && say.bottom > card.top)) bad.push('the bubble covers the boss or the join card');
      document.querySelector('#title [data-go=settings]').click();
      return bad;
    });
    await sleep(500);
    if (await p.evaluate(() => { const r = document.querySelector('#settings').getBoundingClientRect(); return !r.width || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight; })) bad.push('the settings are cut off');
    await p.keyboard.press('Escape');
    await p.screenshot({ path: path.join(out, `phone-home-${w}x${h}.png`) });
    // the level select: the whole helicopter shows over the first level, below the buttons
    await p.evaluate(() => document.querySelector('#title [data-go=levels]').click());
    await sleep(900);
    // …which flies to another level smoothly: the scenery only changes once it has landed, over the right level
    const trip = await p.evaluate(async () => {
      const { game: g, renderer: r, hud } = window.__claw, heli = document.querySelector('.level-map .heli'), nap = (ms) => new Promise((q) => setTimeout(q, ms));
      g.progress.unlocked = 21;
      g.setLevel(18);
      let early = !hud.flying(g);
      for (let i = 0; i < 400 && hud.flying(g); i++) { if (r.backdrop.next || r.backdrop.place !== 'meadow') early = true; await nap(15); }
      for (let i = 0; i < 400 && r.backdrop.place === 'meadow'; i++) await nap(15);
      const h = heli.getBoundingClientRect(), b = document.querySelectorAll('.level-grid .lv')[17].getBoundingClientRect(), off = Math.abs((h.left + h.right - b.left - b.right) / 2);
      const res = { early, place: r.backdrop.place, off: Math.round(off), above: h.top < b.top };
      g.setLevel(1);
      while (hud.flying(g)) await nap(15);
      return res;
    });
    if (trip.early || trip.place !== 'camp' || trip.off > 4 || !trip.above) bad.push(`the helicopter's flight: ${JSON.stringify(trip)}`);
    if (h === 720 && await p.evaluate(() => { const b = document.querySelector('#lobby .body'); return b.scrollHeight > b.clientHeight + 2; })) bad.push('the level select needs scrolling on a TV');
    if (await p.evaluate(() => {
      const heli = document.querySelector('.level-map .heli').getBoundingClientRect(), tabs = document.querySelector('#lobby .tabs').getBoundingClientRect(), box = document.querySelector('#lobby .body').getBoundingClientRect(), panel = document.querySelector('#lobby').getBoundingClientRect();
      return !heli.width || heli.top < tabs.bottom || heli.top < box.top || heli.left < Math.min(box.left, panel.left + 2);
    })) bad.push('the helicopter over the level is cut off');
    ok(!bad.length, `the home screen fits a ${w}x${h} screen, the boss in its corner${bad.length ? ': ' + bad.join(' | ') : ''}`);
    await c.close();
  }

  // rounds don't pile up in the graphics card's memory (left over pieces, trucks, claws and signs)
  const memory = await tv.evaluate(async () => {
    const { game: g, renderer: r } = window.__claw, nap = (ms) => new Promise((q) => setTimeout(q, ms)), mem = [];
    for (let k = 0; k < 4; k++) {
      g.toLobby(); g.setLevel(1); await nap(250); g.startRound(); for (let i = 0; i < 200; i++) g.step();
      for (let j = 0; j < 6; j++) g.sim.createPiece(['wood-post', 'stone-cube', 'sp-balloon'][j % 3], 0, j * 1.5 - 4, g.sim.padTop + 2, 0);
      await nap(450); g.finishRound(false); await nap(250);
      mem.push([r.renderer.info.memory.geometries, r.renderer.info.memory.textures]);
    }
    return mem;
  });
  ok(memory[3][0] - memory[1][0] < 20 && memory[3][1] - memory[1][1] < 4, `round after round, the graphics memory stays the same (${memory.map((m) => m.join('/')).join(', ')})`);
  // the leader's controls all fit on a short phone
  await tv.evaluate(() => window.__claw.game.toLobby());
  await ana.setViewportSize({ width: 320, height: 568 });
  await ana.waitForSelector('.leader-bar .start');
  await sleep(400);
  const low = await ana.evaluate(() => Math.round(document.querySelector('#pad .grab').getBoundingClientRect().bottom - innerHeight));
  ok(low <= 0, `the leader's controls fit on a short phone (${-low} px to spare)`);
  await ana.setViewportSize({ width: 390, height: 780 });

  // the developer's menu: only with ?dev, and nothing done there is kept
  ok(await tv.evaluate(() => !document.querySelector('#dev') && !window.__claw.dev), 'no dev menu for players');
  for (const p of phones) await p.close();
  await tv.evaluate(() => localStorage.setItem('claw-progress', JSON.stringify({ unlocked: 3, levels: {} })));
  const kept = () => tv.evaluate(() => JSON.stringify(['progress', 'records', 'mode', 'level', 'settings'].map((k) => localStorage.getItem('claw-' + k))));
  await tv.goto(base + '?local&dev');
  await tv.waitForFunction(() => window.__claw && window.__claw.dev);
  const was = await kept();
  await tv.keyboard.press('F2');
  await tv.click('#dev [data-do=go][data-v="14"]');
  await tv.click('#dev [data-do=speed][data-v="4"]');
  ok(await tv.waitForFunction(() => { const g = window.__claw.game; return g.phase === 'play' && g.levelId === 14; }, null, { timeout: 15000 }).then(() => true, () => false), '?dev: jumps straight into a locked level');
  await tv.click('#dev [data-do=go][data-v="6"]');
  await tv.waitForFunction(() => window.__claw.game.phase === 'play', null, { timeout: 15000 });
  await tv.screenshot({ path: path.join(out, 'tv-dev.png') });
  await tv.click('#dev [data-do=win]');
  ok(await tv.evaluate(() => { const g = window.__claw.game; return g.phase === 'result' && !!g.progress.levels[6]?.done; }) && was === await kept(), 'and wins it, but saves nothing');

  ok(errors.length === 0, `no errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nbrowser test passed');
  process.exit(failures ? 1 : 0);
})();
