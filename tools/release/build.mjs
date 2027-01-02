// Stages the public site in out/release/site and flies over it. It publishes nothing itself: see docs/RELEASE.md.
//   npm run release -- --release 3 [--live <live world.json>] [--world test-world] [--no-flight] [--no-towns]
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { number, UNNUMBERED } from './number.mjs';
import { findPrivate, packTiles, readNews } from './stage.mjs';

const { values: args } = parseArgs({ options: { release: { type: 'string' }, live: { type: 'string' }, world: { type: 'string', default: 'world' }, 'no-flight': { type: 'boolean' }, 'no-towns': { type: 'boolean' } } });
const release = Number(args.release);
if (!Number.isInteger(release) || release < 1) stop('Give --release N, one more than the live map.');
const run = (cmd, ...a) => { if (spawnSync(cmd, a, { stdio: 'inherit' }).status !== 0) stop(`${cmd} ${a.join(' ')} failed`); };
function stop(why) { console.error(why); process.exit(1); }

const out = resolve('out/release'), site = join(out, 'site'), from = join('dist', args.world);
rmSync(out, { recursive: true, force: true });
if (args.world === 'world' && !existsSync('public/world/world.json')) run('npm', 'run', 'bake', '--if-present');
if (args.world === 'world' && !args['no-towns']) run('npm', 'run', 'towns'); // after the bake, since all the code of the towns goes into them
run('npm', 'run', 'build');
if (!existsSync(join(from, 'world.json'))) stop(`No ${args.world}/world.json in the build. Bake the world first.`);

// The app, without either world.
cpSync('dist', site, { recursive: true, filter: (p) => !['world', 'test-world'].includes(relative('dist', p)) });
const licenses = [...['three', 'fast-png', 'fflate', 'iobuffer'].map((p) => `node_modules/${p}/LICENSE`), ...globSync('src/styles/*/OFL.txt').sort()];
writeFileSync(join(site, 'licenses.txt'), licenses.map((p) => `${p.split('/').at(-2)}\n\n${readFileSync(p, 'utf8')}`).join('\n\n'));

// What is left to build, as a page to read. The map can go out without it, so a fault here stops nothing.
spawnSync('node', ['tools/order/to_build.mjs', '--site', site], { stdio: 'inherit' });

// The world: world.json and the tiles it names, in packs. Anything else in the folder stays behind.
const world = JSON.parse(readFileSync(join(from, 'world.json'), 'utf8'));
const { tiles, files } = packTiles(world.meta.tiles, (key, hash) => {
  const [z, tx, ty] = key.split('/');
  return readFileSync(join(from, 'tiles', z, `${tx}_${ty}.${hash}.png`));
});
world.meta.tiles = tiles;
world.meta.news = readNews(Object.fromEntries(readdirSync('news').map((f) => [f, readFileSync(join('news', f), 'utf8')])));
world.meta.page = /<script type="module"[^>]* src="\.\/(assets\/[^"]+)"/.exec(readFileSync(join(site, 'index.html'), 'utf8'))?.[1] ?? stop('index.html names no script.');
writeFileSync(join(out, UNNUMBERED), JSON.stringify(world));
for (const [path, body] of files) {
  mkdirSync(dirname(join(site, 'world', path)), { recursive: true });
  writeFileSync(join(site, 'world', path), body);
}
// The towns that were laid out ahead, by the names that world.json gives them.
const towns = Object.entries(world.meta.towns ?? {}).flatMap(([id, looks]) => Object.values(looks).flatMap((names) => names.split(' ').map((hash) => `towns/${id.replaceAll('/', '_')}.${hash}.bin`)));
if (towns.length) mkdirSync(join(site, 'world/towns'), { recursive: true });
for (const path of new Set(towns)) cpSync(join(from, path), join(site, 'world', path));
number(out, release, args.live);

const staged = {};
for (const e of readdirSync(site, { recursive: true, withFileTypes: true })) if (e.isFile()) {
  const p = join(e.parentPath, e.name);
  staged[relative(site, p).replaceAll('\\', '/')] = readFileSync(p);
}
const found = findPrivate(staged);
if (found.length) stop(`This must not go public:\n${found.join('\n')}`);

if (!args['no-flight']) run('node', 'tools/flight/run.mjs', '--dir', site, '--published', '--screen', 'desktop');
const bytes = Object.values(staged).reduce((n, b) => n + b.length, 0);
console.log(`Release ${release} staged: ${Object.keys(staged).length} files, ${(bytes / 1e6).toFixed(1)} MB.`);
