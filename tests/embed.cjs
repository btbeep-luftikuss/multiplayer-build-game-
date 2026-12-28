// The upload for a game platform (npm run package), tried the way a platform shows it: in a frame on another
// site, with pop-up boxes like confirm() forbidden and nothing from the internet but the game's own files.
//   npm run build && npm run package && node tests/embed.cjs      (needs Playwright)
// A phone joins from the public copy (docs/), over a local stand-in for the backup route.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'screenshots');
fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ok ' : 'FAIL '} ${msg}`); if (!cond) failures++; };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const serve = (dir, port, extra) => new Promise((done) => {
  const s = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (extra && u === '/') { res.setHeader('content-type', 'text/html'); res.end(extra); return; }
    const f = path.join(dir, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { res.statusCode = 404; res.end(); return; }
    res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  }).listen(port, () => done(s));
});

(async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const RELAY = 'ws://localhost:1885';
  const broker = spawn('node', [path.join(__dirname, 'relay-server.mjs'), '1885'], { stdio: 'ignore' });
  const game = `http://127.0.0.1:8092/?relay=${encodeURIComponent(RELAY)}`;
  const servers = [
    await serve(path.join(root, 'dist/web'), 8092),
    await serve(path.join(root, 'docs'), 8093),
    // the platform's page: 960 × 540 to start with
    await serve(root, 8091, `<!doctype html><title>A game platform</title><body style="margin:0;background:#222"><iframe id="game" src="${game}" style="width:960px;height:540px;border:0" allow="autoplay; fullscreen" sandbox="allow-scripts allow-same-origin allow-popups allow-pointer-lock allow-forms"></iframe>`),
  ];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const ctx = await browser.newContext();
    const errors = [], outside = new Set();
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { const h = new URL(r.url()); if (h.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(h.hostname)) outside.add(h.hostname); });
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.goto('http://localhost:8091/');
    const frame = await (await page.waitForSelector('#game')).contentFrame();
    await frame.waitForFunction(() => window.__claw && document.querySelector('#lobby .bigcode').textContent, null, { timeout: 30000 });
    ok(true, 'the game starts inside another site\'s frame');
    ok(await frame.evaluate(() => document.fonts.check('800 20px "Baloo 2"') && [...document.fonts].some((f) => f.family.includes('Baloo') && f.status === 'loaded')), 'with its own font');
    const join = await frame.evaluate(() => ({ url: window.__claw.hud.url, code: window.__claw.hud.code, shown: document.querySelector('#lobby .url').textContent }));
    ok(join.url.startsWith(`${pkg.homepage}?join=${join.code}`), `the QR code sends phones to the public page (${join.shown})`);
    ok([...outside].every((h) => h === '0.peerjs.com'), `nothing is loaded from other sites (${[...outside].join(', ') || 'none'}: only the phone introductions)`);

    // the title screen: the buttons, the arrow keys, and the windows on top of it
    ok(await frame.isVisible('#title [data-go=free]') && !(await frame.isVisible('#lobby')), 'it opens on the title screen');
    await sleep(3000);
    await page.screenshot({ path: path.join(out, 'embed-title.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
    const inside = () => frame.evaluate(() => [...document.querySelectorAll('#title button, #title .joincard, #title .logo-art, .panel.show')].filter((b) => b.offsetParent || b.tagName === 'svg').every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.top >= -30 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    ok(await inside() && !/stack it|no matter what/.test(await frame.textContent('#title')), 'just the logo and the buttons on it, and all of it fits');
    await frame.click('#title [data-go=help]');
    await sleep(500);
    ok(await frame.isVisible('#help .steps') && await inside(), 'how to play opens over it');
    await page.keyboard.press('Escape');
    await frame.click('#title [data-go=settings]');
    await frame.fill('#settings [data-vol=music]', '3');
    await sleep(500);
    ok(await inside() && await frame.evaluate(() => window.__claw.sound.musicVolume === 0.3 && JSON.stringify(localStorage).includes('music-volume')), 'the settings set the music\'s volume, and it\'s remembered');
    await page.keyboard.press('Escape');
    ok(!(await frame.isVisible('#settings')) && await frame.isVisible('#title'), 'Esc goes back to the title');
    await frame.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    ok(await frame.evaluate(() => document.activeElement.dataset.go) === 'levels', 'the arrow keys walk through the buttons');
    await page.keyboard.press('Enter');
    ok(await frame.waitForSelector('#lobby .level-grid', { state: 'visible', timeout: 5000 }).then(() => true, () => false) && await frame.evaluate(() => window.__claw.game.mode) === 'levels', 'Enter picks one: the level select');
    await frame.click('#lobby .home');
    ok(await frame.waitForSelector('#lobby', { state: 'hidden', timeout: 5000 }).then(() => true, () => false) && await frame.isVisible('#title'), 'and the arrow beside the logo leads back');

    // a phone, from the public copy
    const phone = await ctx.newPage();
    phone.on('pageerror', (e) => errors.push('phone: ' + e.message));
    await phone.setViewportSize({ width: 390, height: 780 });
    await phone.goto(`http://localhost:8093/${new URL(join.url).search}`);
    await phone.fill('#name', 'Ana');
    await phone.click('#go');
    const joined = await frame.waitForFunction(() => window.__claw.game.players.size === 1, null, { timeout: 40000 }).then(() => true, () => false);
    ok(joined, 'a phone on the public page joins the game in the frame');
    ok(await frame.waitForSelector('#lobby', { state: 'visible', timeout: 5000 }).then(() => true, () => false), 'and the title makes way for the lobby');
    await frame.evaluate(() => window.__claw.game.setMode('free'));
    await page.bringToFront();

    // the keyboard player
    await frame.click('#lobby .with-keys');
    ok(await frame.evaluate(() => window.__claw.game.players.has('keyboard')), 'a second player joins on this computer\'s keyboard');
    await sleep(1500);
    await page.screenshot({ path: path.join(out, 'embed-lobby.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
    ok(await frame.isVisible('#key-bar .cards button'), 'their pieces show along the bottom');
    const fits = await frame.evaluate(() => ['#lobby', '#lobby .body'].every((q) => { const l = document.querySelector(q); return l.scrollHeight <= l.clientHeight + 1; }) && document.querySelector('#lobby .own').getBoundingClientRect().bottom < innerHeight);
    ok(fits, 'the lobby fits a small frame');
    await page.keyboard.press('Space');
    ok(await frame.evaluate(() => window.__claw.game.players.has('keyboard')), 'Space grabs (it doesn\'t press the button clicked last)');
    await page.keyboard.press('Space');
    // the menu's "switch to a controller" asks first, without a pop-up box
    await page.keyboard.press('Escape');
    await frame.click('#menu [data-act=settings]');
    await frame.click('#settings [data-act=become]');
    ok(/Sure\?/.test(await frame.textContent('#settings [data-act=become]')) && await frame.evaluate(() => !!window.__claw), 'leaving the game asks first, with no pop-up box');
    ok(await frame.isVisible('#settings .about a'), 'the settings link to the credits and licences');
    await page.screenshot({ path: path.join(out, 'embed-menu.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    ok(!(await frame.isVisible('#menu')) && !(await frame.isVisible('#settings')), 'Esc closes the windows one by one');

    // a menu left open in the lobby doesn't hold up a round started from a phone
    await page.keyboard.press('Escape');
    ok(await frame.isVisible('#menu'), 'Esc opens the menu');
    await phone.click('.leader-bar .start');
    ok(await frame.waitForFunction(() => window.__claw.game.phase === 'countdown' && !window.__claw.screens.menuOpen, null, { timeout: 8000 }).then(() => true, () => false), 'and a round started from a phone closes it');
    // the first round of a mode opens with the founder's briefing; its clock waits, and a key skips it
    await frame.waitForFunction(() => window.__claw.scenes.holding && window.__claw.scenes.scene.n > 8, null, { timeout: 15000 });
    ok(await frame.evaluate(() => window.__claw.renderer.founder.root.visible && window.__claw.game.phaseT < 0.2), 'the founder has a word first, and the clock waits');
    ok(await frame.evaluate(() => window.__claw.scenes.told && /\w/.test(document.querySelector('#scene .speech b').textContent)), 'in a speech bubble');
    await page.screenshot({ path: path.join(out, 'embed-scene.png'), clip: { x: 0, y: 0, width: 960, height: 540 } });
    await page.keyboard.press('Space');
    ok(await frame.waitForFunction(() => !window.__claw.scenes.scene && window.__claw.game.phase === 'countdown' && window.__claw.game.phaseT > 0.1 && document.querySelector('#banner.count').textContent > 0, null, { timeout: 2500 }).then(() => true, () => false), 'Space skips it, and the 3-2-1 starts');
    await frame.evaluate(() => window.__claw.game.toLobby());
    await sleep(400);
    ok(await frame.evaluate(() => !window.__claw.renderer.founder.root.visible), 'nobody\'s left on the bar in the lobby');

    // the leader's phone: its settings, in the way when a round starts on the TV, close by themselves
    await phone.click('.leader-bar .settings');
    ok(await phone.isVisible('#overlay .paper [data-mode=vs]'), 'the leader opens the settings on their phone');
    await phone.screenshot({ path: path.join(out, 'phone-settings.png') });
    // (and watch the delivery: how far off the bar and the trucks are drawn in the countdown, and once it's over)
    await frame.evaluate(() => {
      const { game: g, renderer: r } = window.__claw, seen = window.__seen = { bar: 0, truck: 0 };
      const watch = () => {
        if (g.phase === 'countdown') { seen.bar = Math.max(seen.bar, r.airlift.y); for (const v of r.platformViews.values()) seen.truck = Math.max(seen.truck, Math.abs(v.dx)); }
        if (g.phase === 'play' && g.elapsed > 0.2) { seen.after = [r.airlift.y, ...[...r.platformViews.values()].map((v) => v.dx)].map(Math.abs); return; }
        requestAnimationFrame(watch);
      };
      watch();
    });
    await page.keyboard.press('Enter');
    ok(await frame.waitForFunction(() => window.__claw.scenes.scene?.kind === 'again' && window.__claw.renderer.founder.root.visible, null, { timeout: 5000 }).then(() => true, () => false), 'the next round of it gets only a short word, during the 3-2-1');
    await frame.waitForFunction(() => window.__claw.game.phase === 'play', null, { timeout: 20000 });
    ok(true, 'Enter starts the round');
    const seen = await frame.waitForFunction(() => window.__seen.after && window.__seen, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => ({}));
    ok(seen.bar > 3 && seen.truck > 3 && seen.after?.length === 3 && seen.after.every((d) => d < 1e-6), `the helicopters bring the bar and the trucks drive in, and all are in place at GO (${JSON.stringify(seen)})`);
    ok(await frame.waitForFunction(() => !window.__claw.renderer.founder.root.visible, null, { timeout: 15000 }).then(() => true, () => false), 'the founder flies off when the building starts');
    ok(await phone.waitForFunction(() => !document.querySelector('#overlay').classList.contains('show'), null, { timeout: 5000 }).then(() => true, () => false), 'and they\'re out of the way when the round starts');
    const before = await frame.evaluate(() => window.__claw.game.sim.pieces.size ?? window.__claw.game.sim.pieces.length);
    await page.keyboard.press('1');
    await sleep(700);
    const after = await frame.evaluate(() => ({ n: window.__claw.game.sim.pieces.size ?? window.__claw.game.sim.pieces.length, help: document.querySelector('#key-bar .keys').textContent, off: document.querySelectorAll('#key-bar .cards .off').length }));
    ok(after.n === before + 1 && /Pick up your piece first/.test(after.help) && after.off > 0, '1 takes the first piece, and the rest wait until it\'s picked up');
    await page.keyboard.press('2');
    await sleep(300);
    ok(/truck first/.test(await frame.textContent('#key-bar .msg.show')), 'a second piece too soon: says why not');
    const x0 = await frame.evaluate(() => [...window.__claw.game.sim.claws.values()][window.__claw.game.players.get('keyboard').slot].x);
    const dir = x0 < 0 ? 'ArrowRight' : 'ArrowLeft';
    await page.keyboard.down(dir); await sleep(900); await page.keyboard.up(dir);
    const x1 = await frame.evaluate(() => [...window.__claw.game.sim.claws.values()][window.__claw.game.players.get('keyboard').slot].x);
    ok(Math.abs(x1 - x0) > 0.8, `the arrow keys move their claw (${(x1 - x0).toFixed(1)} m)`);
    await sleep(1500);
    // the shelf isn't under the bar
    const clear = await frame.evaluate(() => {
      const { game, renderer } = window.__claw;
      const bar = document.querySelector('#key-bar').getBoundingClientRect().top;
      return { ground: renderer.project(0, 0).y, bar };
    });
    ok(clear.ground <= clear.bar + 2, `the bar hides nothing of the field (ground at ${Math.round(clear.ground)} px, bar from ${Math.round(clear.bar)} px)`);

    // paused: nothing moves on until the menu is closed, here or from the leader's phone
    await page.keyboard.press('Escape');
    await sleep(500);
    const t0 = await frame.evaluate(() => ({ left: window.__claw.game.timeLeft, n: window.__claw.game.sim.pieces.size ?? window.__claw.game.sim.pieces.length }));
    await phone.evaluate(() => document.querySelector('#pad .card')?.click());
    await sleep(1200);
    const t1 = await frame.evaluate(() => ({ left: window.__claw.game.timeLeft, n: window.__claw.game.sim.pieces.size ?? window.__claw.game.sim.pieces.length }));
    ok(t0.left > 0 && t0.left === t1.left && t0.n === t1.n, `the menu pauses the round (${t0.left.toFixed(1)} s left, and still ${t1.left.toFixed(1)} s)`);
    ok(/Paused/.test(await phone.textContent('#overlay')), 'the phone says so');
    await phone.screenshot({ path: path.join(out, 'phone-paused.png') });
    await phone.click('#overlay [data-act=resume]');
    await sleep(900);
    ok(await frame.evaluate((l) => window.__claw.game.timeLeft < l && !window.__claw.screens.menuOpen, t1.left) && !/Paused/.test(await phone.textContent('#overlay')), 'the leader\'s phone carries on with it');

    // other frame sizes: nothing overlaps the bar or falls off
    for (const [w, h] of [[960, 540], [800, 450], [1280, 720], [1024, 768], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(([W, H]) => { const f = document.getElementById('game'); f.style.width = W + 'px'; f.style.height = H + 'px'; }, [w, h]);
      await sleep(1200);
      const o = await frame.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const cards = [...document.querySelectorAll('#key-bar .cards button')].map((b) => b.getBoundingClientRect());
        const keys = box('#key-bar .keys'), chip = box('#join-chip'), label = box('#meter .label');
        const left = Math.min(keys.left, ...cards.map((c) => c.left)), right = Math.max(keys.right, ...cards.map((c) => c.right));
        return { left: Math.round(left), right: Math.round(right), chip: Math.round(chip.right), label: Math.round(label.left), narrow: Math.round(Math.min(...cards.map((c) => c.width))) };
      });
      ok(o.left >= o.chip - 1 && o.right <= o.label + 1, `${w} × ${h}: the bar fits between the room code and the height meter (${JSON.stringify(o)})`);
      await page.screenshot({ path: path.join(out, `embed-${w}x${h}.png`) });
    }

    // another tab in front: the sound stops
    const states = await frame.evaluate(async () => {
      const s = window.__claw.sound, wait = () => new Promise((r) => setTimeout(r, 300));
      const a = s.ctx?.state; s.setHidden(true); await wait(); const b = s.ctx?.state; s.setHidden(false); await wait();
      return [a, b, s.ctx?.state];
    });
    ok(states.join() === 'running,suspended,running', `the sound stops while the page is hidden (${states.join(' → ')})`);
    // markup in a message stays words
    const safe = await phone.evaluate(() => !document.querySelector('#pad img'));
    ok(safe, 'the phone shows no markup from messages');
    await frame.evaluate(() => { const g = window.__claw; g.net.send([...g.game.players.keys()].find((k) => k !== 'keyboard'), { t: 'toast', text: '<img src=x onerror=window.__bad=1>' }); g.net.send([...g.game.players.keys()].find((k) => k !== 'keyboard'), { ...g.game.statusFor([...g.game.players.keys()][0]), tms: [{ name: 'x', color: 'red"><img src=x onerror=window.__bad=1>' }], tm: 0, hs: [1], md: 'vs', ph: 'lobby', ld: 1, ok: 1 }); });
    await sleep(600);
    ok(await phone.evaluate(() => !window.__bad), 'and a forged message can\'t run anything on it');
    ok(errors.length === 0, `no errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  } catch (err) { ok(false, `stopped: ${err.message}`); }
  await browser.close();
  broker.kill();
  for (const s of servers) s.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nembed test passed');
  process.exit(failures ? 1 : 0);
})();
