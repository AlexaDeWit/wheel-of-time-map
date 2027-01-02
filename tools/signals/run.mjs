// Finds a hill for every tower of the signal chains: node tools/signals/run.mjs (needs a baked world, half a minute).
// Writes src/layers/settlements/signal-towers.json. Run it again only if the hills of the Borderlands have moved.
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try { (await vite.ssrLoadModule('/tools/signals/sites.ts')).run('public/world', 'src/layers/settlements/signal-towers.json'); } finally { await vite.close(); }
