// The scripted flight. Serves dist/ (or takes --url), flies a route on a phone-sized and a desktop
// screen, saves screenshots to out/flight and fails on any error or a broken budget.
//   node tools/flight/run.mjs [--url https://...] [--world test-world] [--dir dist] [--published] [--screen phone]
// --published serves with no other host allowed (see PAGE_RULES) and also checks what the first view loads. The release uses it on the exact files it is about to publish.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: args } = parseArgs({ options: {
  url: { type: 'string' }, world: { type: 'string' }, dir: { type: 'string', default: 'dist' }, published: { type: 'boolean', default: false }, screen: { type: 'string' },
} });
if (args.url && args.published) throw new Error('--published serves the files itself, so it takes --dir and no --url');
args.world ??= args.published || args.url ? '' : 'test-world'; // a published page has one world
const FIRST_VIEW_BYTES = 8_000_000;
// Only the page's own files: no other host, no eval, workers from own files or blobs.
const PAGE_RULES = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; "
  + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:";
const SCREENS = [ // --screen flies one of them
  { name: 'phone', tier: 'low', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, budget: { drawCalls: 150, triangles: 500_000 } },
  { name: 'desktop', tier: 'high', viewport: { width: 1280, height: 720 } },
];
/** Places to land in. The test world has a city and a town of its own. */
const STREETS = [
  { label: 'street-tar-valon', ids: ['tar-valon', 'test-capital'] },
  { label: 'street-emonds-field', ids: ['emonds-field', 'test-p1'] },
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

/** One server a screen, so that each counts its own first view: `sent` is bytes on the wire, text compressed. */
async function serve() {
  const count = { sent: 0 };
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    try {
      const file = path === '/' ? '/index.html' : path;
      const body = readFileSync(join(args.dir, file)), type = TYPES[extname(file)] ?? 'application/octet-stream';
      if (args.published) count.sent += /^(text|application\/json)/.test(type) ? gzipSync(body).length : body.length;
      // Pages lets a browser keep every file for ten minutes.
      res.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=600', ...(args.published && file.endsWith('.html') ? { 'content-security-policy': PAGE_RULES } : {}) }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { count, base: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}
mkdirSync('out/flight', { recursive: true });

async function fly({ name, tier, budget, ...screen }) {
  const problems = [], local = args.url ? null : await serve(), base = args.url ?? local.base;
  // A browser each: in a shared one, both screens' drawing waits in one queue.
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext(screen)).newPage();
  // Software drawing on a small runner takes seconds a frame. Frames stop while __hold is set, or they
  // would starve the screenshot and the other screen.
  await page.addInitScript(() => {
    const draw = window.requestAnimationFrame.bind(window), held = [];
    let hold = true; // until the page has started and can be told to draw small
    window.requestAnimationFrame = (cb) => (hold ? (held.push(cb), 0) : draw(cb));
    window.__drawn = () => new Promise(draw);
    Object.defineProperty(window, '__hold', { set(v) { hold = v; if (!v) held.splice(0).forEach((cb) => draw(cb)); } });
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    // A map with no baked world yet asks for it once and gets a 404. The loader handles that.
    if (m.type() === 'error' && !m.location().url.endsWith('/world/world.json')) problems.push(`console: ${m.text()}`);
  });
  /** page.evaluate has no time limit of its own, and a stopped flight layer never arrives. */
  const evaluate = (fn, arg) => {
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('The page did not answer within 4 minutes')), 240_000); });
    return Promise.race([page.evaluate(fn, arg), late]).finally(() => clearTimeout(timer));
  };
  const url = new URL(base);
  url.searchParams.set('tier', tier);
  if (args.world) url.searchParams.set('world', args.world);

  /** Waits until the picture is loaded, with the triangle count unchanged for `calm` frames, then checks the budget.
   *  It loads at a low resolution, which changes no count, and draws the last frames in full. */
  const settle = async (label, calm = 10, most = 120) => {
    const stats = await evaluate(async ([calm, most]) => {
      const { stats, ctx } = window.__map, end = stats.frames + most;
      const sharp = (on) => ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * (on ? 1 : 0.25));
      sharp(false);
      window.__hold = false;
      for (let since = stats.frames, seen = -1; stats.frames < Math.min(end, since + calm);) {
        await new Promise(requestAnimationFrame);
        if (stats.triangles !== seen) { seen = stats.triangles; since = stats.frames; }
      }
      sharp(true);
      for (const last = stats.frames + 2; stats.frames < last;) await new Promise(requestAnimationFrame);
      window.__hold = true;
      await window.__drawn(); // the frame that was already asked for
      const gl = ctx.renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // waits until drawing is done
      return { ...stats };
    }, [calm, most]);
    for (const [k, max] of Object.entries(budget ?? {})) if (stats[k] > max) problems.push(`${label}: ${stats[k]} ${k}, budget ${max}`);
    console.log(`${name} ${label}: ${stats.drawCalls} draw calls, ${stats.triangles} triangles`);
    await page.screenshot({ path: `out/flight/${name}-${label}.png`, timeout: 90_000 });
  };
  try {
    await page.goto(url.href);
    await page.waitForFunction(() => window.__map, null, { timeout: 90_000, polling: 250 });
    await evaluate(() => {
      const { ctx, ready } = window.__map;
      ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * 0.25);
      window.__hold = false;
      return ready;
    });
    if (args.published) {
      await page.waitForLoadState('networkidle', { timeout: 90_000 });
      const { sent } = local.count;
      console.log(`${name} first view: ${(sent / 1e6).toFixed(1)} MB`);
      if (budget && sent > FIRST_VIEW_BYTES) problems.push(`first view loads ${sent} bytes, budget ${FIRST_VIEW_BYTES}`);
    }
    await settle('start');
    // Low over the most important place, then the whole world, then across the seam, whatever the world holds.
    const route = await evaluate(() => {
      const { places, meta } = window.__map.ctx.world, first = places.find((p) => p.importance === 1) ?? places[0];
      return [
        { label: 'place', pos: [first.pos[0], first.pos[1] - 6], altitudeMiles: 3 },
        { label: 'world', pos: [first.pos[0], first.pos[1] - 1500], altitudeMiles: 1800 },
        { label: 'seam', pos: [meta.xMax - 60, 420], altitudeMiles: 60 },
        { label: 'past-seam', pos: [meta.xMin + 20, 420], altitudeMiles: 60 },
      ];
    });
    for (const { label, pos, altitudeMiles } of route) {
      await evaluate(([p, altitudeMiles]) => {
        const { ctx } = window.__map;
        ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * 0.25);
        window.__hold = false;
        return ctx.flight.flyTo(p, { altitudeMiles, seconds: 0.5 });
      }, [pos, altitudeMiles]);
      const at = await evaluate(() => window.__map.ctx.flight.pos);
      if (Math.hypot(at[0] - pos[0], at[1] - pos[1]) > 0.01) problems.push(`${label}: arrived at ${at}, wanted ${pos}`);
      await settle(label);
    }
    // Down into the streets the way people go, where a floating city or a buried camera shows. Look at these pictures:
    // only the height is checked.
    for (const { label, ids } of STREETS) {
      const there = await evaluate(async (ids) => {
        const { ctx, flight, stats } = window.__map, place = ids.map((id) => ctx.world.places.find((p) => p.id === id)).find(Boolean);
        if (!place) return false;
        ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * 0.25);
        window.__hold = false;
        flight.place(place.pos, 0.4, 0, -40);
        for (const seen = stats.frames + 30; stats.frames < seen;) await new Promise(requestAnimationFrame); // the town is laid out
        await flight.land(place.pos);
        return true;
      }, ids);
      if (!there) { problems.push(`${label}: none of ${ids} is in this world`); continue; }
      await settle(label);
      // Asked once the ground is still: a finer tile may come in on the very frame of the landing.
      const feet = await evaluate(() => {
        const { ctx, flight } = window.__map;
        return flight.altitudeMiles / ctx.space.exaggeration * 6000 - ctx.terrain.elevFt(flight.pos);
      });
      if (!(feet > 0 && feet < 30)) problems.push(`${label}: stands ${feet.toFixed(0)} ft above the ground`);
    }
    const next = await evaluate(async () => {
      const { ctx } = window.__map, id = ctx.style.id === 'neutral-dusk' ? 'neutral' : 'neutral-dusk';
      ctx.bus.emit('style', { id });
      for (let i = 0; i < 200 && ctx.style.id !== id; i++) await new Promise((r) => setTimeout(r, 50));
      return ctx.style.id === id;
    });
    if (!next) problems.push('style did not switch');
    await settle('restyled');
  } catch (e) { problems.push(e.message); }
  for (const p of problems) console.error(`FAIL ${name}: ${p}`);
  await browser.close();
  local?.close();
  return problems.length;
}
// Both screens at once where there are cores for it. A small runner draws in software and needs them all for one.
let failures = 0;
const screens = SCREENS.filter((s) => !args.screen || s.name === args.screen);
if (!screens.length) throw new Error(`No screen ${args.screen}`);
if (availableParallelism() >= 4) failures = (await Promise.all(screens.map(fly))).reduce((a, b) => a + b);
else for (const s of screens) failures += await fly(s);
console.log(failures ? `Flight failed: ${failures} problem(s).` : 'Flight passed.');
process.exit(failures ? 1 : 0);
