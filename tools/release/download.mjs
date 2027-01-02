// Makes the copy of the staged map that people can keep and open themselves: see docs/RELEASE.md.
//   node tools/release/download.mjs    after `npm run release`, writes out/release/wheel-of-time-map.zip and notes.md
// A browser won't let a page opened from disk load modules or fetch files. So each page here is one file with its
// code and styles inside, and the map's data comes as scripts, which a page on disk may load.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decode } from 'fast-png';
import { build } from 'vite';
import { launch, paced, picture } from '../browser.mjs';
import { opening } from '../opening.mjs';
import { dataScript, onePage, releaseNotes } from './one-page.mjs';
import { findPrivate } from './stage.mjs';

const NAME = 'wheel-of-time-map', out = resolve('out/release'), site = join(out, 'site'), dir = join(out, NAME), zip = `${dir}.zip`;
function stop(why) { console.error(why); process.exit(1); }
const python = (...a) => { if (spawnSync('python3', ['-m', 'zipfile', ...a], { cwd: out, stdio: 'inherit' }).status !== 0) stop('The zip failed.'); };
for (const old of [dir, zip, join(out, 'unzipped')]) rmSync(old, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const pages = {};
for (const page of ['index.html', 'gallery.html', 'people.html']) {
  const { output } = await build({
    configFile: false, base: './', publicDir: false, logLevel: 'warn', plugins: [opening({ list: false })],
    build: { target: 'es2022', write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 1e5, rolldownOptions: { input: page, output: { codeSplitting: false } } },
  });
  pages[page] = Buffer.from(onePage(output));
}
const found = findPrivate(pages);
if (found.length) stop(`This must not go public:\n${found.join('\n')}`);
for (const [page, body] of Object.entries(pages)) writeFileSync(join(dir, page), body);

for (const e of readdirSync(join(site, 'world'), { recursive: true, withFileTypes: true })) if (e.isFile()) {
  const from = join(e.parentPath, e.name), path = from.slice(site.length + 1).replaceAll('\\', '/');
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, `${path}.js`), dataScript(path, readFileSync(from)));
}
copyFileSync(join(site, 'still.jpg'), join(dir, 'still.jpg')); // for a browser without WebGPU
copyFileSync('LICENSE', join(dir, 'LICENSE'));
writeFileSync(join(dir, 'NOTICE.md'), readFileSync('NOTICE.md', 'utf8').replace('src/styles/woven/OFL.txt', 'licenses.txt'));
copyFileSync(join(site, 'licenses.txt'), join(dir, 'licenses.txt'));
writeFileSync(join(dir, 'README.txt'), `The world of the Wheel of Time, as a map to fly through

Unzip the whole folder first, then open index.html in an up-to-date Chrome or Edge.
Nothing needs to be installed, and the map works without an internet connection.
gallery.html shows the buildings made for the map, and people.html how its peoples dress.

This is an unofficial fan project. See NOTICE.md and LICENSE.
`);
python('-c', zip, NAME);
writeFileSync(join(out, 'notes.md'), releaseNotes(JSON.parse(readFileSync(join(site, 'world/world.json'), 'utf8')).meta));

// Unzips it again and opens it from disk, as a person would.
python('-e', zip, 'unzipped');
const problems = [];
for (const name of Object.keys(pages)) {
  const browser = await launch(), context = await browser.newContext({ viewport: { width: 320, height: 240 } });
  // Nothing may come from anywhere but the folder itself.
  await context.route(/^https?:/, (r) => { problems.push(`${name} asks for ${r.request().url()}`); return r.abort(); });
  const page = await context.newPage();
  await paced(page);
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${name}: ${m.text()}`); });
  await page.goto(pathToFileURL(join(out, 'unzipped', NAME, name)).href);
  // The map's ground and towns are all there. The galleries have neither, only the first thing they show, which takes a few frames.
  const ready = await page.waitForFunction(() => {
    const { stats, ctx } = window.__map ?? {};
    return stats && (ctx.terrain ? stats.frames > 2 && !stats.missing && !stats.waiting && ctx.terrain.elevFt([0, 0]) > 0 : stats.frames > 24 && !stats.waiting && stats.triangles > 0);
  }, null, { timeout: 300_000, polling: 500 }).then(() => true, () => false);
  if (!ready) problems.push(`${name} did not start within 5 minutes`);
  else if (new Set(decode(await picture(page)).data).size < 32) problems.push(`${name}: the picture is blank`);
  await browser.close();
}
if (problems.length) stop(`Opened from disk:\n${problems.slice(0, 20).join('\n')}`);
console.log(`${NAME}.zip opens from disk: ${(statSync(zip).size / 1e6).toFixed(1)} MB.`);
