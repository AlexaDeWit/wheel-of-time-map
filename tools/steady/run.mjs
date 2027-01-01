// The steadiness check: turns the camera on the spot over dist/, on a phone-sized screen, and fails if the
// ground changes. See docs/SMOOTHNESS.md.
//   npm run steady -- [--world test-world] [--at dragonmount] [--dir dist]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { decode } from 'fast-png';
import { launch, picture } from '../browser.mjs';
import { serve } from '../smoothness/serve.mjs';

const { values: args } = parseArgs({ options: { world: { type: 'string' }, at: { type: 'string' }, dir: { type: 'string', default: 'dist' }, globe: { type: 'boolean', default: false } } });
if (!existsSync(join(args.dir, 'index.html'))) throw new Error(`Nothing in ${args.dir}. Run npm run build first.`);
args.world ??= existsSync(join(args.dir, 'world/world.json')) ? '' : 'test-world';
/** `off` is miles east and north of the place, `up` miles above the ground there. Each looks out over mountains. */
const SPOTS = [
  { name: 'dragonmount-low', ids: ['dragonmount', 'test-capital'], off: [0, -14], up: 1.5, pitch: -6 },
  { name: 'dragonmount-high', ids: ['dragonmount', 'test-capital'], off: [0, -60], up: 25, pitch: -22 },
  { name: 'two-rivers', ids: ['emonds-field', 'test-p1'], off: [-10, 0], up: 4, pitch: -10 },
  { name: 'valley', ids: ['emonds-field', 'test-p1'], off: [0, -2], up: 0.15, pitch: 0 },
].filter((s) => !args.at || s.name.startsWith(args.at));
if (!SPOTS.length) throw new Error(`No spot called ${args.at}`);
const STEP = 5, SECONDS = 6; // degrees between looks, and the time a full turn takes

const server = await serve(args.dir), problems = [];
const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
const url = new URL(server.url);
url.searchParams.set('tier', 'low');
if (args.world) url.searchParams.set('world', args.world);
await page.addInitScript(() => { // a frame at a time, or software falls behind: see tools/flight/run.mjs
  const raf = requestAnimationFrame.bind(window), ask = GPUAdapter.prototype.requestDevice;
  let drawn = () => Promise.resolve();
  GPUAdapter.prototype.requestDevice = async function (...a) { const d = await ask.apply(this, a); drawn = () => d.queue.onSubmittedWorkDone(); return d; };
  window.requestAnimationFrame = (f) => { drawn().then(() => raf(f)); return 0; };
  Object.defineProperty(document, 'hidden', { get: () => true });
});
if (args.globe) url.searchParams.set('globe', '');
await page.goto(url.href);
await page.waitForFunction(() => window.__map, null, { timeout: 90_000 });
await page.evaluate(async () => {
  const { ctx, ready } = window.__map;
  ctx.renderer.setPixelRatio(0.5);
  await ready;
  // The ground alone: sky, water and smoke move by themselves.
  const ground = ctx.scene.children.find((o) => o.geometry?.getAttribute('aPatch'));
  ctx.scene.onBeforeRender = () => { for (const o of ctx.scene.children) if (o !== ground) o.visible = false; };
  ctx.ui.style.display = 'none';
  // Ground that is loaded but out of view shows only as it goes to the graphics card.
  const copy = ctx.renderer.copyTextureToTexture;
  window.__sent = 0;
  ctx.renderer.copyTextureToTexture = function (...a) { window.__sent++; return copy.apply(this, a); };
  /** What is drawn now: each patch by place and size, with its detail distance and how far it has faded in. */
  window.__ground = () => {
    const g = ground.geometry, a = g.getAttribute('aPatch').array, m = g.getAttribute('aMore').array, cells = Math.sqrt(g.index.count / 6 + 4) - 2;
    const { x, y } = ctx.space.patternOrigin;
    return Array.from({ length: g.instanceCount }, (_, i) => {
      const size = a[i * 4 + 2] * Math.round(cells);
      return { key: `${(a[i * 4] + x).toFixed(2)},${(y - a[i * 4 + 1]).toFixed(2)},${size.toFixed(4)}`, reach: a[i * 4 + 3] / size / 2, fade: m[i * 3 + 2] };
    });
  };
  window.__frames = async (n) => { for (const last = window.__map.stats.frames + n; window.__map.stats.frames < last;) await new Promise(requestAnimationFrame); };
});
mkdirSync('out/steady', { recursive: true });
const shot = async (path) => { const png = await picture(page); writeFileSync(`out/steady/${path}.png`, png); return decode(png); };
/** Share of pixels that differ by more than a hair. */
const apart = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.data.length; i += a.channels) n += Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k]))) > 8;
  return n / (a.width * a.height);
};

for (const { name, ids, off, up, pitch } of SPOTS) {
  const r = await page.evaluate(async ([ids, off, up, pitch]) => {
    const { ctx, flight } = window.__map, p = ids.map((id) => ctx.world.places.find((q) => q.id === id)).find(Boolean)?.pos;
    if (!p) return null;
    const look = (h) => flight.place([p[0] + off[0], p[1] + off[1]], up, h, pitch);
    look(0);
    for (let calm = 0, seen = '', tries = 0; calm < 60 && tries < 1500; tries++) { // loaded, and at rest
      await window.__frames(1);
      const now = JSON.stringify([window.__ground(), window.__sent]);
      calm = now === seen ? calm + 1 : 0;
      seen = now;
      look(0); // the ground there may have sharpened
    }
    window.__look = look;
    return window.__ground();
  }, [ids, off, up, pitch]);
  if (!r) { problems.push(`${name}: none of ${ids} is in this world`); continue; }
  const before = await shot(`${name}-before`);
  const turn = await page.evaluate(async ([STEP, SECONDS]) => {
    const reaches = [], drawn = new Map(), changed = new Set();
    let fading = 0;
    for (let h = 0; h <= 360; h += STEP) {
      window.__look(h);
      const wait = performance.now() + (SECONDS * 1000 * STEP) / 360;
      await window.__frames(1);
      const now = window.__ground();
      for (const { key, reach, fade } of now) {
        reaches.push(reach);
        if (fade < 1) fading++;
        const [x, y, size] = key.split(',').map(Number), at = `${x},${y}`, was = drawn.get(at);
        if (was && was !== size) changed.add(at);
        drawn.set(at, size);
      }
      while (performance.now() < wait) await window.__frames(1);
    }
    return { least: Math.min(...reaches), most: Math.max(...reaches), fading, changed: changed.size, after: window.__ground() };
  }, [STEP, SECONDS]);
  const diff = apart(before, await shot(`${name}-after`)), same = JSON.stringify(r) === JSON.stringify(turn.after);
  console.log(`${name}: detail reaches ${turn.least.toFixed(2)} to ${turn.most.toFixed(2)}, ${turn.fading} patches fading in, ${turn.changed} patches changed size, ${(diff * 100).toFixed(1)}% of the picture changed after a full turn`);
  if (turn.fading || turn.changed || !same || diff > 0.001 || turn.most - turn.least > 1e-3) problems.push(`${name}: the ground changed while the camera only turned`);
}
await browser.close();
server.close();
for (const p of problems) console.error(`FAIL ${p}`);
process.exit(problems.length ? 1 : 0);
