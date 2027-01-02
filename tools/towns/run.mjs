// Lays out every town of a baked world ahead of time: node tools/towns/run.mjs [public/world] [--only id,id]
// The files go into its folder `towns`, and their names into `meta.towns` of its world.json. The map works without them, but then a
// city stays bare while the page lays it out. See docs/WORLD.md, "Towns laid out ahead".
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { argv, exit } from 'node:process';
import { build } from 'vite';

const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null, root = argv[2] && !argv[2].startsWith('--') ? argv[2] : 'public/world', code = resolve('out/towns'), began = performance.now();
await build({ configFile: false, publicDir: false, logLevel: 'error', build: { ssr: 'tools/towns/towns.ts', outDir: code, emptyOutDir: true, target: 'es2022' } });
if (!only) rmSync(join(root, 'towns'), { recursive: true, force: true });
mkdirSync(join(root, 'towns'), { recursive: true });

const made = {}, hands = Math.min(8, availableParallelism());
let left = null, bytes = 0;
await Promise.all(Array.from({ length: hands }, () => new Promise((done, fail) => {
  const hand = fork(join(code, 'towns.js'), [root], { stdio: 'inherit' });
  hand.on('message', (m) => {
    if (m.towns) left ??= m.towns.filter(([id]) => !only || only.includes(id)).sort((a, b) => b[1] - a[1]).map(([id]) => id); // the largest first, so that none is left over at the end
    else { made[m.id] = m.files; bytes += m.bytes; }
    hand.send(left.shift() ?? null);
  });
  hand.on('error', fail);
  hand.on('exit', (status, signal) => (status === 0 ? done() : fail(new Error(`A town could not be laid out: see above (${signal ?? status})`)))); // killed for want of memory it has no status
}))).catch((e) => { console.error(e.message); exit(1); });

const path = join(root, 'world.json'), world = JSON.parse(readFileSync(path, 'utf8'));
world.meta.towns = Object.fromEntries(Object.entries({ ...(only && world.meta.towns), ...made }).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(`${path}.new`, JSON.stringify(world));
renameSync(`${path}.new`, path);
console.log(`${Object.keys(made).length} towns laid out, ${(bytes / 1e6).toFixed(1)} MB, ${Math.round((performance.now() - began) / 1000)} s`);
exit(0);
