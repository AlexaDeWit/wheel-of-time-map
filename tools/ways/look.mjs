// Pictures of an open Waygate and of the Ways behind it, to look at. Serves dist/, with public/world in it.
//   node tools/ways/look.mjs OUT GATE name=x,y,z,turn,tilt[,seconds] ... [--size 800x500] [--tier low] [--hour 12] [--date 1] [--out 20]
// The first picture, `before`, is from `--out` feet before the gate. Then one goes in by the button. x, y, z are feet as in
// src/otherworlds/ways/net.ts, and turn is degrees, 0 towards its +z and 90 towards -x. With seconds, the key W is held that long from there.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, paced, picture } from '../browser.mjs';

const { values: o, positionals: [out, place, ...views] } = parseArgs({ allowPositionals: true, options: { size: { type: 'string', default: '800x500' }, tier: { type: 'string', default: 'low' }, sharp: { type: 'string', default: '1' }, hour: { type: 'string', default: '12' }, date: { type: 'string', default: '' }, out: { type: 'string', default: '20' }, page: { type: 'boolean', default: false } } });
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
  const shoot = async (name) => { const calm = await settle(12); writeFileSync(`${out}/${name}.png`, o.page ? await page.screenshot() : await picture(page)); console.log(name, JSON.stringify(calm), await page.evaluate(() => { const { rooms: { open, into }, flight } = window.__map, now = open.now; if (!now) return 'nothing open'; const [x, z] = into(now, flight.pos); return `in ${open.indoors} at ${x.toFixed(1)}, ${(flight.altitudeMiles * 6000 - now.house.elevFt()).toFixed(1)}, ${z.toFixed(1)}, gate open ${now.gates[0].open.toFixed(2)}. ${document.querySelector('.flight-door')?.innerText.replace(/\s+/g, ' ')}`; })); };
  await page.evaluate((place) => { const { ctx: { world }, flight } = window.__map; flight.place(world.places.find((p) => p.id === place).pos, 0.02, 0, -40); }, place);
  for (const from = Date.now(); Date.now() < from + 90_000;) { await settle(10); if (await page.evaluate(() => window.__map.rooms.open.now)) break; }
  await page.evaluate((far) => { const { rooms: { open: { now }, outOf, headingOf }, flight } = window.__map, g = now.gates[0]; flight.place(outOf(now, g.at[0] - Math.sin(g.turn) * far, g.at[2] + Math.cos(g.turn) * far), 0.00095, headingOf(now, g.turn) + 180, 0); }, Number(o.out));
  await settle(30); await shoot('before');
  await page.keyboard.press('Enter');
  for (const from = Date.now(); Date.now() < from + 40_000;) { await page.waitForTimeout(300); if (await page.evaluate(() => window.__map.rooms.open.indoors)) break; }
  await page.waitForTimeout(2500); await shoot('within');
  for (const given of views) {
    const [name, numbers] = given.split('='), [x, y, z, turn, tilt, seconds] = numbers.split(',').map(Number);
    await page.evaluate(([x, y, z, turn, tilt]) => { const { rooms: { open: { now }, outOf, headingOf }, flight } = window.__map; flight.put({ p: outOf(now, x, z), y: (now.house.elevFt() + y) / 6000, heading: headingOf(now, (turn * Math.PI) / 180), pitch: tilt }); }, [x, y, z, turn, tilt]);
    if (seconds) { await page.keyboard.down('KeyW'); await page.waitForTimeout(seconds * 1000); await page.keyboard.up('KeyW'); }
    await shoot(name);
  }
} finally { await browser.close(); server.close(); }
