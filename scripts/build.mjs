// Bundles the TV and phone code into docs/ (what GitHub Pages serves). scripts/package.mjs uses the same
// steps to make the upload for a game platform.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { licenses } from './licenses.mjs';
import { logoArt, sceneArt, uiIcon } from '../src/shared/art.js';

const dev = process.argv.includes('--dev');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

// phonePage: where the QR code sends phones. '' is this copy's own address (GitHub Pages, or localhost); the
// upload for a game platform gives the public page instead, because phones can't open a platform's embedded one.
export const options = ({ phonePage = '' } = {}) => ({
  bundle: true,
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  format: 'iife',
  target: ['es2020', 'safari15'],
  loader: { '.css': 'text' },
  define: { __PHONE_PAGE__: JSON.stringify(phonePage), __APP_VERSION__: JSON.stringify(pkg.version) },
  legalComments: 'none', // (the notices are in licenses.txt)
  logLevel: 'info',
});
export const entries = (dir = 'docs') => [
  { entryPoints: ['src/host/main.js'], outfile: `${dir}/tv.js` },
  { entryPoints: ['src/phone/main.js'], outfile: `${dir}/phone.js` },
];

export function writeIndex(version, dir = 'docs') {
  // (the loading screen's pictures are drawn into the page itself, so they're there before any code)
  const art = { __SCENE__: sceneArt(), __LOGO__: logoArt(), __ICON_TV__: uiIcon('tv'), __ICON_PHONE__: uiIcon('phone'), __VERSION__: version };
  const html = fs.readFileSync('src/index.html', 'utf8').replace(/__(SCENE|LOGO|ICON_TV|ICON_PHONE|VERSION)__/g, (k) => art[k]);
  fs.writeFileSync(`${dir}/index.html`, html);
}

// the scenery pictures (src/assets: made with AssetForge, see tools/scenery/) and the font go next to the page
export function copyAssets(dir = 'docs') {
  fs.rmSync(`${dir}/assets`, { recursive: true, force: true });
  fs.cpSync('src/assets', `${dir}/assets`, { recursive: true });
  fs.writeFileSync(`${dir}/licenses.txt`, licenses());
}

export async function build(dir, opts) {
  fs.mkdirSync(dir, { recursive: true });
  const hash = crypto.createHash('sha1');
  for (const e of entries(dir)) {
    await esbuild.build({ ...options(opts), ...e });
    hash.update(fs.readFileSync(e.outfile));
  }
  writeIndex(hash.digest('hex').slice(0, 10), dir);
  copyAssets(dir);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await build('docs');
  // GitHub Pages shows 404.html for unknown paths: send people to the game
  fs.writeFileSync('docs/404.html', '<!doctype html><meta charset="utf-8"><title>Claw Inc.</title><script>location.replace(location.pathname.replace(/[^/]*$/, "") + location.search)</script>');
  fs.writeFileSync('docs/.nojekyll', '');
  console.log('built docs/');
}
