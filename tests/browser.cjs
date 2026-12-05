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
  await tv.waitForFunction(() => window.__claw.game.phase === 'play', null, { timeout: 20000 });
  ok(true, 'the leader starts the round from their phone');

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
  ok(true, 'the round ends with results');
  await sleep(2500);
  await tv.screenshot({ path: path.join(out, 'tv-result.png') });
  await ana.screenshot({ path: path.join(out, 'phone-result.png') });
  ok(await ana.isVisible('#overlay [data-act=again]'), 'the leader can play again from their phone');

  // every level (and the remix) on the real TV, with its hazards made to happen straight away:
  // the TV and the phones must cope with all of them
  const ids = await tv.evaluate(() => {
    const g = window.__claw.game;
    const levels = {}; for (let i = 1; i <= 20; i++) levels[i] = { done: true, best: 99 };
    Object.assign(g.progress, { unlocked: 20, levels });
    return [...Array(20).keys()].map((i) => i + 1).concat(['remix']);
  });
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
  }
  await tv.screenshot({ path: path.join(out, 'tv-levels.png') });
  ok(await tv.evaluate(() => window.__claw.game.level.name === 'Endless Remix'), 'every level loads and plays on the TV, hazards and all');

  // the gallery of record builds: a won level keeps its tower; the leader shows it on the TV from their phone
  const won = await tv.evaluate(() => {
    const g = window.__claw.game;
    g.toLobby(); g.setLevel(1); g.startRound();
    for (let i = 0; i < 200; i++) g.step();
    for (let i = 0; i < 9; i++) g.sim.createPiece('stone-cube', 0, 0, g.sim.padTop + 0.5 + i, 0);
    for (let i = 0; i < 60 * 30 && g.phase !== 'result'; i++) g.step();
    return !!g.result?.success;
  });
  await sleep(2400);
  const saved = await tv.evaluate(() => (JSON.parse(localStorage.getItem('claw-records') || '{}')['1'] || {}).pieces?.length || 0);
  ok(won && saved === 9, `a won level's tower is kept on the TV (${saved} pieces)`);
  ok(await tv.isVisible('#results .saved'), 'and the results say so');
  await tv.evaluate(() => window.__claw.game.toLobby());
  await ana.waitForSelector('.leader-bar .settings');
  await ana.click('.leader-bar .settings');
  await ana.click('#overlay [data-act=gallery]');
  await tv.waitForFunction(() => window.__claw.gallery.isOpen && !window.__claw.gallery.queue.length && document.querySelector('#gallery .gcard[data-id="1"] canvas'), null, { timeout: 15000 });
  const pic = await tv.evaluate(() => {
    const c = document.querySelector('#gallery .gcard[data-id="1"] canvas');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 37) seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3);
    return { colours: seen.size, cards: document.querySelectorAll('#gallery .gcard').length };
  });
  ok(pic.cards === 21 && pic.colours > 40, `the gallery shows a card for every level, with a picture of the tower (${pic.colours} colours)`);
  await ana.waitForSelector('.leader-bar [data-bar=gnext]');
  await ana.click('.leader-bar [data-bar=gnext]');
  await tv.waitForFunction(() => window.__claw.gallery.zoomId === '1' && document.querySelector('#gallery .zoom canvas'), null, { timeout: 5000 });
  await tv.screenshot({ path: path.join(out, 'tv-gallery.png') });
  ok(true, 'the leader flips through the records from their phone');
  await ana.click('.leader-bar [data-bar=gclose]');
  await tv.waitForFunction(() => !window.__claw.gallery.isOpen, null, { timeout: 5000 });
  ok(true, 'and closes the gallery');

  ok(errors.length === 0, `no errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nbrowser test passed');
  process.exit(failures ? 1 : 0);
})();
