// The drift check: looks straight down on a place from one height after another, over dist/, and finds what lies
// somewhere else from higher up. Detail may become simpler with height, but nothing may move. See docs/SMOOTHNESS.md.
//   npm run drift -- [--at cairhien-city,caemlyn] [--dir dist] [--world test-world]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from '../browser.mjs';
import { serve } from '../smoothness/serve.mjs';
import { drift } from './jumps.mjs';

const { values: args } = parseArgs({ options: { world: { type: 'string' }, at: { type: 'string', default: 'cairhien-city,tear-city,tar-valon' }, dir: { type: 'string', default: 'dist' } } });
if (!existsSync(join(args.dir, 'index.html'))) throw new Error(`Nothing in ${args.dir}. Run npm run build first.`);
args.world ??= existsSync(join(args.dir, 'world/world.json')) ? '' : 'test-world';
/** Share of shapes that may seem to lie elsewhere. Fields that divide as one comes closer make up to 0.09. */
const MOVED = 0.11;
const SIDE = 384, HEIGHTS = [6, 9, 13.5, 20, 30, 45];
const server = await serve(args.dir), browser = await launch(), page = await browser.newPage({ viewport: { width: SIDE, height: SIDE } });
const url = new URL(server.url);
url.searchParams.set('tier', 'low');
if (args.world) url.searchParams.set('world', args.world);
url.searchParams.set('hour', '12'); // or the day would go on and change the colors
await page.goto(url.href);
await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
await page.evaluate(() => window.__map.ready);
mkdirSync('out/drift', { recursive: true });
let bad = 0;
for (const at of args.at.split(',')) {
  const shots = [];
  for (const up of HEIGHTS) shots.push(await page.evaluate(async ([at, up, SIDE]) => {
    const { ctx, flight, stats } = window.__map, place = ctx.world.places.find((p) => p.id === at);
    if (!place) return null;
    const frames = async (n) => { for (const end = stats.frames + n; stats.frames < end;) await new Promise((r) => setTimeout(r, 5)); };
    flight.place(place.pos, up, 0, -90);
    ctx.renderer.setPixelRatio(0.25); // small pictures while it loads
    let calm = 0;
    for (const late = performance.now() + 45_000; calm < 12 && performance.now() < late;) { await frames(1); calm = stats.missing || stats.waiting ? 0 : calm + 1; }
    if (calm < 12) throw new Error(`The view from ${up} miles over ${at} did not finish loading`);
    ctx.renderer.setPixelRatio(1);
    await frames(6);
    const { canvas: shown } = (await new Promise((done) => { // the canvas can be read only right after it is drawn
      const { backend } = ctx.renderer, finish = backend.finishRender;
      backend.finishRender = function (...a) { finish.apply(this, a); if (ctx.renderer.getRenderTarget()) return; backend.finishRender = finish; done({ canvas: ctx.renderer.domElement.toDataURL() }); };
    }));
    const img = new Image();
    img.src = shown;
    await img.decode();
    const c = new OffscreenCanvas(SIDE, SIDE), p = c.getContext('2d');
    p.drawImage(img, 0, 0, SIDE, SIDE);
    return { png: shown.split(',')[1], rgba: Array.from(p.getImageData(0, 0, SIDE, SIDE).data) };
  }, [at, up, SIDE]));
  if (!shots[0]) throw new Error(`This world has no place called ${at}`);
  for (let i = 0; i < shots.length; i++) writeFileSync(`out/drift/${at}-${HEIGHTS[i]}.png`, Buffer.from(shots[i].png, 'base64'));
  for (let i = 1; i < shots.length; i++) {
    const { share, most, clear } = drift(shots[i - 1].rgba, shots[i].rgba, SIDE, HEIGHTS[i] / HEIGHTS[i - 1]);
    if (clear < 10) throw new Error(`Too few clear shapes over ${at} to tell: see out/drift/`);
    if (share > MOVED) bad++;
    console.log(`${at}, ${HEIGHTS[i - 1]} to ${HEIGHTS[i]} miles up: ${(share * 100).toFixed(0)}% of the clear shapes lie elsewhere, by up to ${most.toFixed(0)} pixels${share > MOVED ? '  MOVED' : ''}`);
  }
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
