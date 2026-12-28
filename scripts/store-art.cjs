// Takes the store page's pictures from the real game (docs/ must be built): npm run build && node scripts/store-art.cjs
// They land in store/. Needs Playwright (set NODE_PATH if it's installed globally).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const root = path.join(__dirname, '..'), docs = path.join(root, 'docs'), out = path.join(root, 'store');
const page0 = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).homepage;
const only = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// helpers inside the game's page: players that fly their claws about with the real controls and physics
const helpers = () => {
  const { game: g } = window.__claw;
  const S = window.S = {
    names: ['Ana', 'Bo', 'Cy', 'Di', 'Eli', 'Fay'],
    go(n, setup) {
      for (let i = 0; i < n; i++) g.addPlayer('p' + i, S.names[i]);
      g.progress.unlocked = 21;
      setup();
      g.startRound();
      S.run(60 * 6);
    },
    run(n) { for (let i = 0; i < n; i++) g.step(1 / 60); },
    claw: (i) => g.claw(g.players.get('p' + i)),
    // fly claws to [player, x, height above the pad], all together
    fly(list, steps = 420) {
      for (let k = 0; k < steps; k++) {
        for (const [i, x, y] of list) {
          const c = S.claw(i), p = c.body.getPosition(), v = c.body.getLinearVelocity(), t = c.trolley.getPosition().x;
          const cl = (a) => Math.max(-1, Math.min(1, a));
          g.input('p' + i, cl((x - t) * 0.6 - v.x * 0.05), cl((y + g.sim.padTop - p.y) * 0.8));
        }
        g.step(1 / 60);
      }
      for (const [i] of list) g.input('p' + i, 0, 0);
    },
    put(list) { for (const [t, x, y, a = 0] of list) g.sim.createPiece(t, 0, x, g.sim.padTop + y, a); },
    hold(i, type) { g.sim.spawnInClaw(g.players.get('p' + i).slot, type); },
    ready() { document.body.classList.add('staged'); },
  };
};
// (no more columns and long pieces in a tower than a crew gets: see src/sim/kits.js)
const TOWER = [['stone-slab', 0, 0.41], ['crate', -0.78, 1.53], ['crate', 0.78, 1.53], ['rubber-ball', 0, 2.62], ['clay-arch', 0, 2.9], ['candy-cube', -0.55, 4.06], ['glass-cube', 0.55, 4.06], ['wood-short', 0, 4.84], ['wood-cube', -0.52, 5.62], ['rubber-cube', 0.52, 5.62], ['foam-cube', 0, 6.64]];

const SHOTS = {
  // (while the founder says the motto)
  '1-title': { js: () => {}, ready: () => { const s = __claw.scenes.scene; return s?.kind === 'hello' && s.n === s.line.length; }, wait: 50 },
  '2-together': { js: () => { S.go(4, () => { __claw.game.setMode('free'); }); S.put(TOWER); S.run(60); S.fly([[0, -1.3, 9.4], [1, 3.4, 7.2], [2, -4.6, 6.2], [3, 5.6, 3.4]]); S.hold(0, 'stone-brick'); S.hold(1, 'metal-t'); S.hold(2, 'foam-star'); S.run(30); S.ready(); }, wait: 1600 },
  '4-lava': { js: () => { const g = __claw.game; S.go(3, () => { g.setMode('levels'); g.setLevel(6); }); S.put([['stone-slab', 0, 0.41], ['stone-cube', -0.8, 1.32], ['stone-cube', 0.8, 1.32], ['metal-girder', 0, 2.0], ['stone-cube', -0.55, 2.72], ['stone-cube', 0.55, 2.72], ['clay-brick', -0.55, 3.5], ['stone-cube', 0.55, 3.74], ['clay-brick', -0.55, 4.01], ['wood-short', 0, 4.55], ['wood-cube', 0, 5.32]]); S.run(60 * 70); S.fly([[0, -0.4, 7.6], [1, 3.6, 6.6], [2, -4.2, 5.6]]); S.hold(0, 'wood-cube'); S.hold(1, 'stone-cube'); S.run(30); S.ready(); }, wait: 1600 },
  '5-night': { js: () => { const g = __claw.game; S.go(4, () => { g.setMode('levels'); g.setLevel(18); }); S.put([['stone-slab', 0, 0.41], ['glow-cube', -0.55, 1.33], ['glow-cube', 0.55, 1.33], ['glow-bar', 0, 2.11], ['stone-cube', -0.53, 2.89], ['glow-cube', 0.53, 2.89], ['candy-beam', 0, 3.67], ['glow-cube', 0, 4.45]]); S.run(60); S.fly([[0, -0.7, 7.4], [1, 2.6, 5.6], [2, -3.4, 4.6], [3, 5.6, 6.6]]); S.hold(0, 'glow-cube'); S.hold(1, 'crate'); S.run(30); S.ready(); }, wait: 5000 },
  '6-vs': { js: () => { const g = __claw.game; S.go(4, () => { g.setMode('vs'); }); const sec = g.sim.layout.vs.sections; const T = [[['crate', -0.7, 0.7], ['crate', 0.7, 0.7], ['wood-short', 0, 1.68], ['stone-cube', -0.52, 2.46], ['candy-cube', 0.52, 2.46], ['candy-cube', -0.52, 3.48], ['wood-cube', 0.52, 3.48], ['wood-cube', 0, 4.5]], [['stone-cube', -0.8, 0.5], ['stone-cube', 0.8, 0.5], ['metal-girder', 0, 1.2], ['crate', 0, 2.13], ['wood-cube', 0, 3.36], ['rubber-cube', 0, 4.38]]]; sec.forEach((s, t) => S.put(T[t].map(([p, x, y]) => [p, s.padX + x, y]))); S.run(90); g.timeLeft = 0.2; for (let i = 0; i < 60 * 40 && !(g.cannon && g.cannon.stage === 'aim'); i++) g.step(1 / 60); const c = g.cannon; S.run(20); const f = g.cannonView().gun.face; c.gy = g.sim.padTop + 3.2; c.a = Math.atan2(0.42, f); c.p = 0.72; S.run(2); S.ready(); window.__fire = () => g.fire(g.shooterId()); }, wait: 1800, then: () => { window.__fire(); }, wait2: 330 },
  '7-levels': { js: () => { const g = __claw.game; g.addPlayer('p0', 'Ana'); g.addPlayer('p1', 'Bo'); g.addPlayer('p2', 'Cy'); g.progress.unlocked = 14; for (let i = 1; i < 14; i++) g.progress.levels[i] = { done: true, best: 60 + i * 7 }; g.setMode('levels'); g.setLevel(13); S.ready(); }, wait: 4500 },
  '8-scene': { js: () => { const g = __claw.game; for (let i = 0; i < 3; i++) g.addPlayer('p' + i, S.names[i]); g.progress.unlocked = 21; g.setMode('levels'); g.setLevel(6); __claw.scenes.told = true; g.startRound(); }, ready: () => __claw.scenes.holding && __claw.scenes.scene.n === __claw.scenes.scene.line.length, wait: 50 },
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(docs, u); if (!f.startsWith(docs) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise((r) => s.on('listening', r));
  const base = `http://localhost:${s.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const want = (n) => !only.length || only.includes(n);
  const open = async (w, h, scale = 1) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale })).newPage();
    p.on('pageerror', (e) => { console.log('ERROR', e.message); process.exitCode = 1; });
    await p.goto(`${base}?tv&local`);
    await p.waitForFunction(() => window.__claw && window.__claw.net.code);
    // the public address, and no real room, in the pictures
    await p.evaluate((u) => { __claw.hud.setJoin(u, 'ABCD'); __claw.screens.setJoin(u, 'ABCD'); }, page0);
    await p.evaluate(helpers);
    return p;
  };
  // the title's tower, all of it down (a machine without a graphics card is slow about it)
  const landed = (p) => p.waitForFunction(() => __claw.renderer.showpiece.t > 6.5, null, { timeout: 90000 });
  const shoot = async (name) => {
    const d = SHOTS[name], p = await open(1920, 1080);
    await p.addStyleTag({ content: '#sound-hint, .staged #banner, .staged #feed, .staged #level-card { display: none !important; }' });
    await p.evaluate(`(() => { const TOWER = ${JSON.stringify(TOWER)}; (${d.js})(); })()`);
    if (d.ready) await p.waitForFunction(d.ready, null, { timeout: 90000, polling: 50 });
    await sleep(d.wait);
    if (d.then) { await p.evaluate(`(${d.then})()`); await sleep(d.wait2); }
    await p.screenshot({ path: path.join(out, `screenshot-${name}.png`) });
    await p.close();
    console.log(`store/screenshot-${name}.png`);
  };
  for (const name of Object.keys(SHOTS)) if (want(name)) await shoot(name);

  // the TV and a phone, side by side (with the pictures just taken)
  if (want('3-phone')) {
    const tv = await open(1280, 720), ctx = tv.context();
    const code = await tv.evaluate(() => __claw.net.code);
    const ph = await ctx.newPage();
    await ph.setViewportSize({ width: 390, height: 780 });
    await ph.goto(`${base}?join=${code}&local`);
    await ph.fill('#name', 'Ana');
    await ph.click('#go');
    await tv.waitForFunction(() => __claw.game.players.size === 1);
    await tv.bringToFront();
    await tv.evaluate(() => { __claw.game.setMode('free'); __claw.game.startRound(); });
    await tv.waitForFunction(() => __claw.scenes.holding);
    await tv.evaluate(() => __claw.scenes.skip());
    await tv.waitForFunction(() => __claw.game.phase === 'play', null, { timeout: 20000 });
    await sleep(1500);
    await ph.bringToFront();
    await sleep(400);
    const phone = (await ph.screenshot()).toString('base64');
    const shot = fs.readFileSync(path.join(out, 'screenshot-2-together.png')).toString('base64');
    const c = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
    await c.goto(`${base}?phone`); // (the same address, so the font may load)
    await c.setContent(`<style>@font-face{font-family:'Baloo 2';font-weight:400 800;src:url(${base}assets/fonts/baloo2-latin.woff2)}
      body{margin:0;width:1920px;height:1080px;position:relative;overflow:hidden;font-family:'Baloo 2';background:radial-gradient(circle,rgba(255,255,255,.13) 5px,transparent 6px) 0 0/44px 44px,#3d8bff}
      .f{position:absolute;background:#1e1533;box-shadow:0 26px 0 rgba(30,21,51,.35)} img{display:block}
      h1{position:absolute;margin:0;color:#fff;font-size:62px;line-height:1.05;font-weight:800;text-shadow:0 6px 0 #1e1533}</style>
      <h1 style="left:90px;top:46px">The TV is the game.</h1><h1 style="right:112px;top:46px;text-align:right">Your phone is the claw.</h1>
      <div class="f" style="left:80px;top:152px;padding:22px;border-radius:34px"><img src="data:image/png;base64,${shot}" style="width:1216px;border-radius:14px"></div>
      <div class="f" style="left:548px;top:880px;width:324px;height:70px;border-radius:0 0 30px 30px"></div>
      <div class="f" style="left:1420px;top:140px;padding:20px 16px;border-radius:52px;transform:rotate(3deg)"><img src="data:image/png;base64,${phone}" style="width:400px;border-radius:34px"></div>`);
    await c.evaluate(() => document.fonts.ready);
    await sleep(400);
    await c.screenshot({ path: path.join(out, 'screenshot-3-phone.png') });
    console.log('store/screenshot-3-phone.png');
  }

  // the cover (630 × 500, and twice that), from the title's scene
  if (want('cover')) for (const scale of [1, 2]) {
    const p = await open(630, 500, scale);
    await p.addStyleTag({ content: '#title .side, #title .joincard, #sound-hint { display: none !important; } #cover { position: fixed; left: 14px; top: 8px; width: 372px; z-index: 9; } #cover svg { width: 100%; overflow: visible; filter: drop-shadow(0 5px 0 rgba(30,21,51,.25)); }' });
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'cover'; d.appendChild(document.querySelector('#title .logo-art').cloneNode(true)); document.body.appendChild(d);
      const R = __claw.renderer; Object.defineProperty(R, 'inset', { get: () => 0.4, set() {} }); R.insetNow = 0.4; R.showpiece.helisAt = [-4.6, 6.6]; });
    await landed(p);
    await p.evaluate(() => { __claw.scenes.end(); __claw.renderer.founder.corner(); }); // (waving)
    await p.waitForFunction(() => __claw.renderer.founder.u === 1);
    await sleep(300);
    await p.screenshot({ path: path.join(out, scale === 1 ? 'cover-630x500.png' : 'cover-1260x1000.png') });
    await p.context().close();
    console.log(`store/cover (×${scale})`);
  }
  // the icon: the logo's claw and block
  if (want('icon')) {
    const p = await open(512, 512);
    await p.evaluate(() => { const l = document.querySelector('#title .logo-art').cloneNode(true); [...l.children].forEach((c, i) => { if (i !== 3) c.remove(); }); l.setAttribute('viewBox', '384 -20 280 280'); l.setAttribute('style', 'position:absolute;inset:0;width:512px;height:512px;animation:none'); document.body.innerHTML = ''; document.body.style.background = 'radial-gradient(circle at 50% 40%, #a9dcff, #3d8bff)'; document.body.appendChild(l); });
    await sleep(300);
    await p.screenshot({ path: path.join(out, 'icon-512.png') });
    console.log('store/icon-512.png');
  }
  await b.close(); s.close();
})();
