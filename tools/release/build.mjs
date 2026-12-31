// Stages a release in out/release and says what to publish. It publishes nothing itself.
//   npm run release -- --release 3 --live <manifest of release 2> [--world test-world] [--skip-flight]
// Then follow docs/RELEASE.md.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { packTiles, planPublish, sha256 } from './stage.mjs';

const { values: args } = parseArgs({ options: {
  release: { type: 'string' }, live: { type: 'string' },
  world: { type: 'string', default: 'world' }, 'skip-flight': { type: 'boolean', default: false },
} });
const release = Number(args.release);
if (!Number.isInteger(release) || release < 1) stop('Give --release N, one more than the live map.');
if (release > 1 && !args.live) stop('Give --live, the manifest of the release that is live now.');
const run = (cmd, ...a) => { if (spawnSync(cmd, a, { stdio: 'inherit' }).status) stop(`${cmd} ${a.join(' ')} failed`); };
const git = (...a) => spawnSync('git', a, { encoding: 'utf8' }).stdout.trim();
function stop(why) { console.error(why); process.exit(1); }

const out = resolve('out/release'), site = join(out, 'site'), from = join('dist', args.world);
rmSync(out, { recursive: true, force: true });
run('npm', 'run', 'build');
if (!existsSync(join(from, 'world.json'))) stop(`No ${args.world}/world.json in the build. Bake the world first.`);

// The app, without either world.
cpSync('dist', site, { recursive: true, filter: (p) => !['world', 'test-world'].includes(relative('dist', p)) });

// The world, with its tiles in packs. Only files the world names are published.
const world = JSON.parse(readFileSync(join(from, 'world.json'), 'utf8'));
const { tiles, files } = packTiles(world.meta.tiles, (key, hash) => {
  const [z, tx, ty] = key.split('/');
  return readFileSync(join(from, 'tiles', z, `${tx}_${ty}.${hash}.png`));
});
world.meta.tiles = tiles;
world.meta.release = release;
files.set('world.json', Buffer.from(JSON.stringify(world)));
for (const [path, body] of files) {
  mkdirSync(dirname(join(site, 'world', path)), { recursive: true });
  writeFileSync(join(site, 'world', path), body);
}
for (const name of readdirSync(from)) if (name !== 'tiles' && name !== 'world.json') cpSync(join(from, name), join(site, 'world', name), { recursive: true });

const manifest = {};
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else manifest[relative(site, p).replaceAll('\\', '/')] = { size: statSync(p).size, sha256: sha256(readFileSync(p)) };
  }
};
walk(site);

if (!args['skip-flight']) run('node', 'tools/flight/run.mjs', '--dir', site, '--published');

const live = args.live ? JSON.parse(readFileSync(args.live, 'utf8')).files : {};
const { calls, remove } = planPublish(live, manifest);
const total = Object.values(manifest).reduce((n, f) => n + f.size, 0);
writeFileSync(join(out, 'manifest.json'), JSON.stringify({
  release, commit: git('rev-parse', 'HEAD'), clean: !git('status', '--porcelain'), world: args.world, bytes: total, files: manifest,
}, null, 1));
calls.forEach((c, i) => writeFileSync(join(out, `call-${i + 1}.json`), JSON.stringify(c.map((as) => ({ as, path: join(site, as) })))));
writeFileSync(join(out, 'remove.json'), JSON.stringify(remove));
console.log(`Release ${release} staged: ${Object.keys(manifest).length} files, ${(total / 1e6).toFixed(1)} MB.`);
console.log(`Publish: ${calls.map((c, i) => `call-${i + 1}.json (${c.length})`).join(', ') || 'nothing changed'}, then remove ${remove.length}.`);
