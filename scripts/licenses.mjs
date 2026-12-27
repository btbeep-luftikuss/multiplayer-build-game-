// The notices of everything that ships inside the game (each of these licences asks for its text to
// travel with the code), gathered into one licenses.txt next to the page.
import fs from 'node:fs';

// what the bundles contain (three's and peerjs's own dependencies included)
const LIBS = ['three', 'planck', 'peerjs', 'peerjs-js-binarypack', 'webrtc-adapter', 'sdp', 'eventemitter3', '@msgpack/msgpack', 'qrcode-generator'];
// (no licence file in the package, only its name in package.json)
const MIT = (who) => `MIT License

Copyright (c) ${who}

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
const FALLBACK = { 'qrcode-generator': MIT('2009 Kazuhiko Arase') };

export function licenses() {
  const parts = [];
  for (const name of LIBS) {
    const dir = `node_modules/${name}`;
    const pkg = JSON.parse(fs.readFileSync(`${dir}/package.json`, 'utf8'));
    const file = fs.readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
    const text = file ? fs.readFileSync(`${dir}/${file}`, 'utf8') : FALLBACK[name];
    if (!text) throw new Error(`no licence text for ${name}`);
    parts.push([`${name} ${pkg.version} (${pkg.license})`, text]);
  }
  parts.push(['Baloo 2, the font (OFL-1.1)', fs.readFileSync('src/assets/fonts/OFL.txt', 'utf8')]);
  const line = '='.repeat(72);
  return `Claw Inc. is made with these open-source works. Thank you!\n\n${parts.map(([t, text]) => `${line}\n${t}\n${line}\n\n${text.replace(/\r\n/g, '\n').trim()}\n`).join('\n')}`;
}
