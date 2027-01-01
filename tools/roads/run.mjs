// Lays the roads of a baked world along its land: node tools/roads/run.mjs [--world world] [--out public/world] [--only id,id]
// `npm run bake` is this with --bake: first the whole bake, given all the other options. Laying roads again always starts from those of world/.
// Ports first move to their water, and docks and ships come last: tools/harbours. `npm run harbours` is this with --harbours, and lays out nothing else.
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
  const given = [option('--world', 'world'), option('--out', 'public/world')], only = option('--only')?.split(','), alone = argv.includes('--harbours');
  if (!alone && !only) (await vite.ssrLoadModule('/tools/harbours/ashore.ts')).run(...given);
  if (!alone) (await vite.ssrLoadModule('/tools/roads/roads.ts')).run(...given, only);
  if (alone || !only) (await vite.ssrLoadModule('/tools/harbours/harbours.ts')).run(...given, only);
} finally { await vite.close(); }
