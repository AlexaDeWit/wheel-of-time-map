// Lays the roads of a baked world along its land: node tools/roads/run.mjs [--world world] [--out public/world] [--only id,id]
// `npm run bake` is this with --bake: first the whole bake, given all the other options. Laying roads again always starts from those of world/.
// Ports first move to their water, and docks and ships come after the roads: tools/harbours. Sea lanes come last.
// `npm run harbours` is this with --harbours, and lays out nothing else. With --lanes it finds the sea lanes alone.
// The ground comes from the map's own code, which Vite loads, so that the roads fit what is drawn.
import { spawnSync } from 'node:child_process';
import { argv, exit } from 'node:process';
import { createServer } from 'vite';

const option = (name, usual) => { const at = argv.indexOf(name); return at > 0 ? argv[at + 1] : usual; };
if (argv.includes('--bake')) {
  const { status } = spawnSync('python3', ['tools/bake/bake.py', ...argv.slice(2).filter((a) => a !== '--bake')], { stdio: 'inherit' });
  if (status !== 0) exit(status ?? 1);
}
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const world = option('--world', 'world'), out = option('--out', 'public/world'), only = option('--only')?.split(','), harbours = argv.includes('--harbours'), lanes = argv.includes('--lanes'), roads = !harbours && !lanes;
  const run = async (loading, ...given) => (await loading).run(...given);
  if (roads && !only) await run(vite.ssrLoadModule('/tools/harbours/ashore.ts'), world, out);
  if (roads) await run(vite.ssrLoadModule('/tools/roads/roads.ts'), world, out, only);
  if (harbours || (roads && !only)) await run(vite.ssrLoadModule('/tools/harbours/harbours.ts'), world, out, only);
  if (lanes || argv.includes('--bake')) await run(vite.ssrLoadModule('/tools/roads/lanes.ts'), out);
} finally { await vite.close(); }
