// Pictures of the globe from a few heights and places, to look at. Serves dist/, with public/world in it.
//   node tools/globe/look.mjs OUT [name or label=x,z,miles up,heading,tilt ...] [--size 390x700] [--tier low] [--sharp 2] [--wait 45] [--hour 1] [--moon 7] [--date 3058]
// --wait is the most seconds a view gets to load. The first needs about 45 in software, and is then often still bare.
// --under x,z looks into a cave: heights are then from the ground at that point, for every view but the first, which loads the place.
// --read BOOK (WH) opens the books up to that one. The first view is as the story begins, those after it at the end of that book.
// `open` is the view the map opens with. --hour stops the sky at that hour over the Westlands, --moon is the days since new moon.
// --date is a date of the story as src/story/when.ts counts it, a thousand for each book and one for each chapter: 3058 is TSR 58.
// Between views, `date=3058` moves it there with the map in sight, as a visitor would.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, picture } from '../browser.mjs';

const { values: o, positionals: [out, ...names] } = parseArgs({ allowPositionals: true, options: { size: { type: 'string', default: '390x700' }, tier: { type: 'string', default: 'mid' }, sharp: { type: 'string', default: '1' }, wait: { type: 'string', default: '45' }, hour: { type: 'string', default: '12' }, moon: { type: 'string', default: '14' }, read: { type: 'string' }, date: { type: 'string', default: '' }, under: { type: 'string' } } });
/** Where, miles above the ground, heading, tilt. */
const VIEWS = {
  open: null,
  orbit: [[-300, -900], 11500, 0, -89], aryth: [[-5500, -1200], 11500, 0, -89], seanchan: [[-14000, -2200], 11500, 0, -89], pole: [[0, 2150], 1500, 0, -45], south: [[0, -8300], 3000, 180, -60],
  westlands: [[-500, -1900], 1400, 0, -42], high: [[0, -200], 60, 0, -14], dragonmount: [[8, -60], 30, 350, -25], street: [[-0.35, -0.2], 0.002, 60, 2], emond: [[-1210, -640], 0.3, 20, -12], coast: [[-2000, -650], 8, 300, -12],
  shadow: [[-1690, -1720], 160, 0, -48], isles: [[-2400, 80], 160, 0, -48], kabal: [[-650, -1900], 260, 0, -45], fjords: [[-15300, -100], 400, 0, -50], lagoon: [[-1800, -780], 25, 20, -25],
  west: [[-1700, -900], 4500, 15, -42], east: [[500, -700], 4500, 345, -42], farside: [[-13000, -1500], 4500, 0, -42], sun: [[-60, -120], 0.01, 330, 14], dawn: [[-60, -120], 0.01, 110, 14], dusk: [[-60, -120], 0.01, 245, 14], moon: [[-60, -120], 0.01, 180, 46], city: [[1, -6], 2.2, 350, -24], noon: [[-60, -120], 0.01, 180, 18], tear: [[300, -1700], 0.5, 330, 4],
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)), file = path === '/' ? '/index.html' : path;
  try { const body = readFileSync(join('dist', file)); r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body); } catch { r.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  const [width, height] = o.size.split('x').map(Number), page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(o.sharp) })).newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 600)); });
  await page.addInitScript(() => { // as in tools/flight/run.mjs: never ask for a frame before the last is drawn
    const draw = window.requestAnimationFrame.bind(window), device = GPUAdapter.prototype.requestDevice;
    let drawn = () => Promise.resolve();
    window.requestAnimationFrame = (cb) => { drawn().then(() => draw(cb)); return 0; };
    GPUAdapter.prototype.requestDevice = async function (...a) { const d = await device.apply(this, a); drawn = () => d.queue.onSubmittedWorkDone(); return d; };
    Object.defineProperty(document, 'hidden', { get: () => true });
  });
  if (o.read) await page.addInitScript((book) => localStorage.setItem('wot-map:read-up-to', book), o.read);
  await page.goto(`http://127.0.0.1:${server.address().port}/?tier=${o.tier}&hour=${o.hour}&moon=${o.moon}`);
  await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
  const turn = (when) => page.evaluate((w) => { localStorage.setItem('wot-map:read-up-to', 'AMoL'); window.__map.story.glide(w, 0); }, when);
  if (o.date) await turn(Number(o.date));
  for (const given of names.length ? names : Object.keys(VIEWS)) {
    const [name, numbers] = given.split('=');
    if (name === 'date') { await turn(Number(numbers)); continue; }
    const [x, z, ...rest] = (numbers ?? '').split(',').map(Number);
    if (o.under && numbers && given !== names[0]) await page.evaluate(([p, [up, heading, pitch], from]) => {
      const { ctx, flight } = window.__map;
      flight.put({ p, y: ctx.terrain.elevFt(from) / 6000 + up, heading, pitch });
    }, [[x, z], rest, o.under.split(',').map(Number)]);
    else await page.evaluate((v) => v && window.__map.flight.place(...v), numbers ? [[x, z], ...rest] : VIEWS[name]);
    const calm = await page.evaluate(async (wait) => {
      const { stats, ctx: { renderer } } = window.__map, from = performance.now(), until = from + wait * 1000, sharp = renderer.getPixelRatio();
      renderer.setPixelRatio(0.1); // small pictures while things load: drawing in software is slow
      let quiet = 0;
      for (let last = stats.frames; quiet < 12 && performance.now() < until;) {
        await new Promise((r) => setTimeout(r, 150));
        if (stats.frames === last) continue;
        last = stats.frames;
        quiet = stats.waiting || stats.missing ? 0 : quiet + 1;
      }
      renderer.setPixelRatio(sharp);
      for (const end = stats.frames + 2; stats.frames < end;) await new Promise((r) => setTimeout(r, 50));
      return { quiet, seconds: Math.round((performance.now() - from) / 1000), calls: stats.drawCalls, triangles: stats.triangles, missing: stats.missing, waiting: stats.waiting };
    }, Number(o.wait));
    writeFileSync(`${out}/${name}.png`, await picture(page));
    console.log(name, JSON.stringify(calm));
    if (o.read && given === names[0]) await page.evaluate(() => {
      document.querySelector('.story-button').click(); // the slider knows its end once the strip is open
      const slider = document.querySelector('.story-strip input[type=range]');
      slider.value = slider.max;
      slider.dispatchEvent(new Event('input'));
      document.querySelector('.story-button').click();
    });
  }
} finally { await browser.close(); server.close(); }
