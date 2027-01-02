// Draws the picture that a link to the map shows when it is shared: a real view of the map with its name over it.
// Needs the real world in the build: npm run bake && npm run build, then
//   node tools/card/make.mjs [--view east,north,miles up,heading,tilt] [--out public/social-card.jpg] [--bare] [--size 1200x630] [--hour 17] [--moon 7]
// The picture for browsers that can't draw the map:
//   node tools/card/make.mjs --bare --size 1400x1400 --view=-500,-1100,12500,345,-86 --out public/still.jpg
// Keep index.html's og:image:alt true to what the picture shows.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, picture } from '../browser.mjs';

const { values: o } = parseArgs({ options: {
  view: { type: 'string', default: '1,0.6,4,218,11' }, out: { type: 'string', default: 'public/social-card.jpg' }, bare: { type: 'boolean', default: false }, size: { type: 'string', default: '1200x630' }, hour: { type: 'string', default: '17' }, moon: { type: 'string', default: '7' },
} });
const [width, height] = o.size.split('x').map(Number), SIZE = { width, height };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), file = path === '/' ? '/index.html' : path;
  try { const body = readFileSync(join('dist', file)); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body); } catch { r.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: SIZE })).newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript(() => { // as in tools/flight/run.mjs: never ask for a frame before the last is drawn
    const draw = window.requestAnimationFrame.bind(window), device = GPUAdapter.prototype.requestDevice;
    let drawn = () => Promise.resolve();
    window.requestAnimationFrame = (cb) => { drawn().then(() => draw(cb)); return 0; };
    GPUAdapter.prototype.requestDevice = async function (...a) { const d = await device.apply(this, a); drawn = () => d.queue.onSubmittedWorkDone(); return d; };
    Object.defineProperty(document, 'hidden', { get: () => true });
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?tier=high&hour=${o.hour}&moon=${o.moon}`);
  await page.waitForFunction(() => window.__map, null, { timeout: 90_000 });
  const [east, north, ...rest] = o.view.split(',').map(Number);
  const calm = await page.evaluate(async (view) => {
    const { ctx, stats, flight } = window.__map, until = performance.now() + 240_000;
    /** Until nothing is on its way for some frames in a row. */
    const quiet = async (frames) => {
      for (let n = 0, last = stats.frames; n < frames;) {
        if (performance.now() > until) return false;
        await new Promise((r) => setTimeout(r, 50));
        if (stats.frames === last) continue;
        last = stats.frames;
        n = stats.waiting || stats.missing ? 0 : n + 1;
      }
      return true;
    };
    ctx.renderer.setPixelRatio(0.25); // drawing in software is slow, so it loads small
    flight.place(...view);
    await quiet(30);
    ctx.renderer.setPixelRatio(1);
    return quiet(6);
  }, [[east, north], ...rest]);
  if (!calm) console.log('Still loading after 4 minutes, so the picture may be unfinished.');
  const view = (await picture(page)).toString('base64');
  // The name wears the style's own colours and letters.
  const css = await page.evaluate(() => window.__map.ctx.style.css);
  const font = readFileSync('src/styles/woven/almendra.woff2').toString('base64');
  const card = await browser.newPage({ viewport: SIZE });
  await card.setContent(`<style>
    @font-face { font-family: Almendra; src: url(data:font/woff2;base64,${font}) }
    * { margin: 0 } body { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; color: ${css['--ui-text']}; font-family: Almendra, serif }
    img { display: block; width: 100%; height: 100% }
    div { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; padding-left: 56px; background: linear-gradient(90deg, ${css['--ui-bg']}d9 20%, transparent 62%) }
    h1 { font-size: 92px; font-weight: 400; line-height: 1 } p { font-size: 34px; line-height: 1.2; margin-top: 24px; color: ${css['--ui-accent']} }
  </style><img src="data:image/png;base64,${view}">${o.bare ? '' : '<div><h1>The world<br>of the Wheel<br>of Time</h1><p>Fly over all of it,<br>or come down and walk.<br>An unofficial fan map.</p></div>'}`);
  await card.evaluate(() => Promise.all([document.fonts.load('78px Almendra'), document.querySelector('img').decode()]));
  mkdirSync(dirname(o.out), { recursive: true });
  await card.screenshot({ path: o.out, type: 'jpeg', quality: 86 });
  console.log(`${o.out}: ${(readFileSync(o.out).length / 1000).toFixed(0)} KB`);
} finally { await browser.close(); server.close(); }
