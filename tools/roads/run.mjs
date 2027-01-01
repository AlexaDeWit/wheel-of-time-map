// Lays the roads of a baked world along its land: node tools/roads/run.mjs [--world world] [--out public/world] [--only id,id]
// `npm run bake` is this with --bake: first the whole bake, given all the other options, and last the sea lanes. With --lanes it is those alone. Laying roads again always starts from those of world/.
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
  if (!argv.includes('--lanes')) (await vite.ssrLoadModule('/tools/roads/roads.ts')).run(option('--world', 'world'), option('--out', 'public/world'), option('--only')?.split(','));
  if (argv.includes('--bake') || argv.includes('--lanes')) (await vite.ssrLoadModule('/tools/roads/lanes.ts')).run(option('--out', 'public/world'));
} finally { await vite.close(); }
