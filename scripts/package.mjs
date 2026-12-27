// Makes the upload for a game platform (itch.io and others that take a zip with an index.html):
//   npm run package      → dist/claw-inc-<version>-web.zip
// It's the same game as docs/, with one difference: a platform shows it inside a frame, at an address phones
// can't open, so its QR code sends them to the public page (package.json's "homepage", or PHONE_PAGE=…).
// The two copies talk to each other, so publish docs/ (GitHub Pages) and upload the zip together.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from './build.mjs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const phonePage = process.env.PHONE_PAGE || pkg.homepage;
if (!/^https:\/\/.+\/$/.test(phonePage)) throw new Error(`the phones' page must be an https address ending in / (got ${phonePage})`);

const dir = 'dist/web', zip = `claw-inc-${pkg.version}-web.zip`;
fs.rmSync('dist', { recursive: true, force: true });
await build(dir, { phonePage });
execFileSync('zip', ['-q', '-X', '-r', `../${zip}`, '.'], { cwd: dir });
const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
console.log(`made dist/${zip}: ${files.length} files, ${(fs.statSync(`dist/${zip}`).size / 1024 / 1024).toFixed(2)} MB; phones go to ${phonePage}`);
