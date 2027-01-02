// Pictures from inside a building, or before its door, to look at. Serves dist/, with public/world in it.
//   node tools/rooms/look.mjs OUT PLACE BUILDING name=x,y,z,turn,tilt ... [--size 1100x700] [--tier mid] [--sharp 1] [--hour 12] [--date 1]
// x, y, z are where the eye is, in feet in the building's own frame, as in its recipe. turn is degrees: 0 looks out of its front, 90 to its
// left as one leaves it, 180 to its back. A view named `walk...` holds the key W for a while from there: name=x,y,z,turn,tilt,seconds.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, paced, picture } from '../browser.mjs';

const { values: o, positionals: [out, town, id, ...views] } = parseArgs({ allowPositionals: true, options: { size: { type: 'string', default: '1100x700' }, tier: { type: 'string', default: 'mid' }, sharp: { type: 'string', default: '1' }, hour: { type: 'string', default: '12' }, date: { type: 'string', default: '' }, page: { type: 'boolean', default: false } } });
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
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 900)); });
  await paced(page);
  await page.goto(`http://127.0.0.1:${server.address().port}/?tier=${o.tier}&hour=${o.hour}`);
  await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
  if (o.date) await page.evaluate((w) => { localStorage.setItem('wot-map:read-up-to', 'AMoL'); window.__map.story.glide(w, 0); }, Number(o.date));
  const settle = (wait) => page.evaluate(async (wait) => {
    const { stats, ctx: { renderer } } = window.__map, from = performance.now(), sharp = renderer.getPixelRatio();
    renderer.setPixelRatio(0.1);
    let quiet = 0;
    for (let last = stats.frames; quiet < 8 && performance.now() < from + wait * 1000;) { await new Promise((r) => setTimeout(r, 60)); if (stats.frames !== last) { last = stats.frames; quiet = stats.waiting || stats.missing ? 0 : quiet + 1; } }
    renderer.setPixelRatio(sharp);
    for (const end = stats.frames + 2; stats.frames < end;) await new Promise((r) => setTimeout(r, 30));
    return { seconds: Math.round((performance.now() - from) / 1000), calls: stats.drawCalls, triangles: stats.triangles, waiting: stats.waiting };
  }, wait);
  await page.evaluate((town) => { const { ctx: { world }, flight } = window.__map; flight.place(world.places.find((p) => p.id === town).pos, 0.03, 0, -40); }, town);
  for (const from = Date.now(); Date.now() < from + 90_000;) { await settle(20); if (await page.evaluate((id) => [...window.__map.rooms.houses].some((h) => h.id === id), id)) break; }
  await page.evaluate((id) => { const { rooms, flight } = window.__map, house = [...rooms.houses].find((h) => h.id === id); flight.put({ p: rooms.outOf({ house }, 0, (house.ground?.[1] ?? 40) / 2 + 40), y: (house.elevFt() + 7) / 6000, heading: rooms.headingOf({ house }, Math.PI), pitch: 0 }); }, id);
  for (const from = Date.now(); Date.now() < from + 90_000;) { await settle(20); if (await page.evaluate(() => window.__map.rooms.open.now)) break; }
  // Those who live there come in a little after the rooms.
  await page.waitForFunction(() => window.__map.rooms.open.now?.peopled !== false, null, { timeout: 60_000 }).catch(() => console.log('nobody came'));
  for (const given of views) {
    const [name, numbers] = given.split('='), [x, y, z, turn, tilt, seconds] = numbers.split(',').map(Number);
    await page.evaluate(([x, y, z, turn, tilt]) => {
      const { rooms: { open, outOf, headingOf }, flight } = window.__map, o = open.now;
      const pose = { p: outOf(o, x, z), y: (o.house.elevFt() + y) / 6000, heading: headingOf(o, (turn * Math.PI) / 180), pitch: tilt };
      flight.put(pose);
    }, [x, y, z, turn, tilt]);
    const calm = await settle(9);
    if (seconds) { await page.keyboard.down('KeyW'); await page.waitForTimeout(seconds * 1000); await page.keyboard.up('KeyW'); await settle(10); }
    writeFileSync(`${out}/${name}.png`, o.page ? await page.screenshot() : await picture(page));
    console.log(name, JSON.stringify(calm), await page.evaluate(() => { const { rooms: { open, into }, flight } = window.__map, [x, z] = into(open.now, flight.pos); return `indoors ${open.indoors} at ${x.toFixed(1)}, ${(flight.altitudeMiles * 6000 - open.now.house.elevFt()).toFixed(1)}, ${z.toFixed(1)}`; }));
  }
} finally { await browser.close(); server.close(); }
