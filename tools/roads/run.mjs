// Lays the roads of a baked world along its land: node tools/roads/run.mjs [--world world] [--out public/world] [--only id,id]
// `npm run bake` is this with --bake: first the whole bake, given all the other options. Laying roads again always starts from those of world/.
// Ports first move to their water, and docks and ships come after the roads: tools/harbours. Sea lanes come last.
// `npm run harbours` is this with --harbours, and lays out nothing else. With --lanes it finds the sea lanes alone.
// The ground comes from the map's own code, which Vite loads, so that the roads fit what is drawn.
// Stretches and harbours that nothing has changed under are kept from the last time: see kept.ts. --fresh lays all anew, and
// --tidy throws out what is no longer used.
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { argv, exit, version } from 'node:process';
import { build, createServer } from 'vite';

const option = (name, usual) => { const at = argv.indexOf(name); return at > 0 ? argv[at + 1] : usual; };
if (argv.includes('--bake')) {
  const { status } = spawnSync('python3', ['tools/bake/bake.py', ...argv.slice(2).filter((a) => a !== '--bake')], { stdio: 'inherit' });
  if (status !== 0) exit(status ?? 1);
}
const KEPT = 'out/kept/roads';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const world = option('--world', 'world'), out = option('--out', 'public/world'), only = option('--only')?.split(','), harbours = argv.includes('--harbours'), lanes = argv.includes('--lanes'), roads = !harbours && !lanes;
  const { Kept, hash } = await vite.ssrLoadModule('/tools/roads/kept.ts');
  /** A hash of the code that a file runs: what is left of it and of all it loads once Vite has thrown out everything unused, as
   *  for a page. Most changes to a landmark touch nothing that the roads ask about it, and then the roads are kept. */
  const code = async (file) => {
    const { output } = await build({ configFile: false, logLevel: 'error', build: { ssr: file.slice(1), write: false, minify: true } });
    return hash(version, readFileSync('package-lock.json'), ...output.map((o) => o.code ?? o.source));
  };
  /** Does a part of the work with what was kept of it, or without if that turns out to be no good. */
  const keeping = async (name, file) => {
    const { run } = await vite.ssrLoadModule(file), from = `${KEPT}/${name}`;
    for (let fresh = argv.includes('--fresh'); ; fresh = true) {
      const kept = new Kept(from, await code(file), fresh);
      try { run(kept, world, out, only); } catch (e) {
        if (e.name !== 'Stale') throw e;
        console.log(`Warning: ${e.message} Doing all of it again.`);
        rmSync(from, { recursive: true, force: true });
        continue;
      }
      console.log(`${name}: ${kept.again} of ${kept.all} pieces as before`);
      if (argv.includes('--tidy')) kept.tidy();
      return;
    }
  };
  if (roads && !only) (await vite.ssrLoadModule('/tools/harbours/ashore.ts')).run(world, out);
  if (roads) await keeping('roads', '/tools/roads/roads.ts');
  if (harbours || (roads && !only)) await keeping('harbours', '/tools/harbours/harbours.ts');
  if (lanes || argv.includes('--bake')) await keeping('lanes', '/tools/roads/lanes.ts');
} finally { await vite.close(); }
