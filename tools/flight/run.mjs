// The scripted flight. Serves dist/ (or takes --url), flies a route on a desktop
// screen, saves screenshots to out/flight and fails on any error or a broken budget.
//   node tools/flight/run.mjs [--url https://...] [--world test-world] [--dir dist] [--published] [--screen phone]
// --published serves with no other host allowed (see PAGE_RULES) and also checks what the first view loads. The release uses it on the exact files it is about to publish.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';
import { launch } from '../browser.mjs';

const { values: args } = parseArgs({ options: {
  url: { type: 'string' }, world: { type: 'string' }, dir: { type: 'string', default: 'dist' }, published: { type: 'boolean', default: false }, screen: { type: 'string' },
} });
if (args.url && args.published) throw new Error('--published serves the files itself, so it takes --dir and no --url');
args.world ??= args.published || args.url ? '' : 'test-world'; // a published page has one world
// GitHub's machines have no graphics card, so there the real map only has to open and draw two light views without an error, from orbit
// and from the air over its first place, where the towns' and trees' shaders compile. Nothing may depend on how fast or steadily it draws.
// The whole route over it is for a machine like ours, before something big is published: look at its pictures.
const OPENS_ONLY = !!process.env.CI && (args.published || !!args.url);
const FIRST_VIEW_BYTES = 8_000_000;
// Only the page's own files: no other host, no eval, workers from own files or blobs.
const PAGE_RULES = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; "
  + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:";
// Only the desktop flies unless --screen phone asks: a phone holds no merge and no publish up.
const SCREENS = [
  { name: 'phone', tier: 'low', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, budget: { drawCalls: 150, triangles: 850_000 } },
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
  // A browser each, so that a screen starts clean.
  const browser = await launch({ trouble: (text) => { if (problems.length < 20) problems.push(`browser: ${text.trim().slice(0, 300)}`); } });
  const page = await (await browser.newContext({ ...screen, ...(args.published && { serviceWorkers: 'block' }) })).newPage(); // without one nothing is fetched ahead, so what is counted is the first view alone
  // Software drawing on a small runner takes seconds a frame. Frames stop while __hold is set, or they
  // would starve the screenshot.
  await page.addInitScript(() => {
    const draw = window.requestAnimationFrame.bind(window), held = [];
    let hold = true; // until the page has started and can be told to draw small
    window.requestAnimationFrame = (cb) => (hold ? held.push(cb) : drawnUp().then(() => draw(cb)), 0);
    // Frames are asked for faster than software can draw them, and new shaders wait behind them all. So each frame
    // waits until the last is drawn. three.js also waits for a frame between pieces of shader work, unless the page is hidden.
    const device = GPUAdapter.prototype.requestDevice;
    let drawnUp = () => Promise.resolve();
    GPUAdapter.prototype.requestDevice = async function (...a) { const d = await device.apply(this, a); drawnUp = () => d.queue.onSubmittedWorkDone(); return d; };
    Object.defineProperty(document, 'hidden', { get: () => true });
    window.__drawn = () => new Promise(draw);
    Object.defineProperty(window, '__hold', { set(v) { hold = v; if (!v) held.splice(0).forEach((cb) => draw(cb)); } });
  });
  page.on('pageerror', (e) => { if (problems.length < 20) problems.push(`page error: ${e.message}`); });
  page.on('console', (m) => {
    // A map with no baked world yet asks for it once and gets a 404. The loader handles that.
    if (m.type() === 'error' && !m.location().url.endsWith('/world/world.json')) problems.push(`console: ${m.text()}`);
  });
  /** page.evaluate has no time limit of its own, and a stopped flight layer never arrives. Landing in a city the size
   *  of Tar Valon can take GitHub's machine over 4 minutes. */
  const evaluate = (fn, arg) => {
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error('The page did not answer within 10 minutes')), 600_000); });
    return Promise.race([page.evaluate(fn, arg), late]).finally(() => clearTimeout(timer));
  };
  const url = new URL(base);
  url.searchParams.set('tier', tier);
  if (args.world) url.searchParams.set('world', args.world);

  /** Waits until the picture is loaded and the triangle count is steady, then draws some frames and checks the budget.
   *  It loads at a low resolution, where some more houses are plain ones, and draws the last frames in full. Until then it draws nothing:
   *  in software a city takes a second a frame, and details can take a hundred frames to settle. */
  const settle = async (label) => {
    const stats = await evaluate(async (opens) => {
      const { stats, ctx } = window.__map, late = performance.now() + (opens ? 60_000 : 120_000), first = stats.frames;
      const sharp = (on) => ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * (on ? 1 : 0.25));
      sharp(false);
      window.__hold = false;
      let since = performance.now(), begun = since, seen = -1, same = 0, shown = 0, shownAt = 0, steady = true;
      for (;;) {
        const now = performance.now();
        if (stats.waiting) { if (now > late) break; begun = since = now; same = shown = 0; }
        else if (!shown) {
          if (stats.triangles !== seen || stats.missing) { // ground on its way is in no count while it is hidden
            seen = stats.triangles; since = now; same = 0;
          }
          // The card's own count comes back some frames late, so a second as well.
          steady = same >= 10 && now > since + 1000;
          if (steady || (opens && same >= 10) || now > begun + 25_000) { shown = 1; shownAt = now; }
        } else if (++shown > 4 && now > shownAt + 700) break; // smoke looks for its vents twice a second, and only among what shows
        ctx.scene.visible = shown > 0;
        await new Promise(requestAnimationFrame);
        same++;
      }
      ctx.scene.visible = true;
      const stuck = stats.waiting && performance.now() >= late ? stats.waiting : 0, passed = stats.frames - first;
      sharp(true);
      for (const last = stats.frames + 2; stats.frames < last;) await new Promise(requestAnimationFrame);
      window.__hold = true;
      await window.__drawn(); // the frame that was already asked for
      // A screenshot misses what WebGPU drew, so a copy of the picture is laid over the canvas for it. It can
      // only be read right after a frame is drawn.
      const { renderer } = ctx, canvas = renderer.domElement, { backend } = renderer, finish = backend.finishRender;
      const picture = new Promise((done, no) => {
        backend.finishRender = function (...a) {
          finish.apply(this, a);
          if (renderer.getRenderTarget()) return;
          backend.finishRender = finish;
          try { done(canvas.toDataURL()); } catch (e) { no(e); }
        };
      });
      window.__hold = false;
      const src = await picture;
      window.__hold = true;
      await window.__drawn();
      await backend.device.queue.onSubmittedWorkDone();
      const copy = document.querySelector('#copy') ?? canvas.parentElement.insertBefore(Object.assign(new Image(), { id: 'copy' }), canvas.nextSibling);
      copy.src = src;
      const box = canvas.getBoundingClientRect();
      copy.style.cssText = `position:absolute;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;pointer-events:none`;
      await copy.decode();
      const small = new OffscreenCanvas(32, 32).getContext('2d');
      small.drawImage(copy, 0, 0, 32, 32);
      const colours = new Set(new Uint32Array(small.getImageData(0, 0, 32, 32).data.buffer)).size;
      return { ...stats, colours, stuck, passed, steady };
    }, OPENS_ONLY);
    // The real world is heavy for a machine that draws in software: with few frames in that time, though nothing
    // was drawn in them, the map may be fine. The small test world has no such excuse, so it must all get ready.
    // On GitHub's machines time decides nothing: Caemlyn is laid out there in about two minutes.
    if (stats.stuck && (OPENS_ONLY || (stats.passed < 600 && (args.published || args.url)))) console.log(`${name} ${label}: ${stats.stuck} things not ready after ${OPENS_ONLY ? 60 : 120} s and only ${stats.passed} frames, so its picture may be unfinished`);
    else if (stats.stuck) problems.push(`${label}: ${stats.stuck} things still not ready after 120 s`);
    else if (!stats.steady && !OPENS_ONLY) console.log(`${name} ${label}: still changing after 25 s, so its picture may be unfinished`);
    if (stats.colours < 8) problems.push(`${label}: the picture is blank`);
    for (const [k, max] of Object.entries(budget ?? {})) if (stats[k] > max) problems.push(`${label}: ${stats[k]} ${k}, budget ${max}`);
    console.log(`${name} ${label}: ${stats.drawCalls} draw calls, ${stats.triangles} triangles`);
    await page.screenshot({ path: `out/flight/${name}-${label}.png`, timeout: 90_000 });
  };
  const end = async () => {
    for (const p of problems) console.error(`FAIL ${name}: ${p}`);
    await browser.close();
    local?.close();
    return problems.length;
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
      if (sent > FIRST_VIEW_BYTES) problems.push(`first view loads ${sent} bytes, budget ${FIRST_VIEW_BYTES}`);
    }
    await settle('start');
    // Low over the most important place, then the whole world, then across the seam, whatever the world holds.
    const route = await evaluate(() => {
      const { places, meta } = window.__map.ctx.world, first = places.find((p) => p.importance === 1) ?? places[0];
      return [
        { label: 'place', pos: [first.pos[0], first.pos[1] - 6], altitudeMiles: 3 },
        { label: 'world', pos: [first.pos[0], first.pos[1] - 1500], altitudeMiles: 1800, tilt: -60 },
        { label: 'seam', pos: [meta.xMax - 60, 420], altitudeMiles: 60 },
        { label: 'past-seam', pos: [meta.xMin + 20, 420], altitudeMiles: 60 },
      ];
    });
    for (const { label, pos, altitudeMiles, tilt = -20 } of OPENS_ONLY ? route.slice(0, 1) : route) {
      await evaluate(([p, altitudeMiles, tilt]) => {
        const { ctx } = window.__map;
        ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * 0.25);
        window.__hold = false;
        // The map opens looking straight down from orbit, and a flight keeps that tilt. Each stop has its horizon in view, where most is drawn:
        // from high up, the edge of the globe is far below level.
        ctx.flight.place(ctx.flight.pos, ctx.flight.altitudeMiles, 0, tilt);
        return ctx.flight.flyTo(p, { altitudeMiles, seconds: 0.5 });
      }, [pos, altitudeMiles, tilt]);
      const at = await evaluate(() => window.__map.ctx.flight.pos);
      if (Math.hypot(at[0] - pos[0], at[1] - pos[1]) > 0.01) problems.push(`${label}: arrived at ${at}, wanted ${pos}`);
      await settle(label);
    }
    if (OPENS_ONLY) return await end();
    // Down into the streets the way people go, where a floating city or a buried camera shows. Look at these pictures:
    // only the height is checked.
    for (const { label, ids } of STREETS) {
      const there = await evaluate(async (ids) => {
        const { ctx, flight, stats } = window.__map, place = ids.map((id) => ctx.world.places.find((p) => p.id === id)).find(Boolean);
        if (!place) return false;
        ctx.renderer.setPixelRatio(ctx.quality.pixelRatio * 0.25);
        window.__hold = false;
        flight.place(place.pos, 0.4, 0, -40);
        // Until nothing in view is waiting to be made, and the count has hardly changed for 6 s and 120 frames, or
        // for 25 s where frames are slow. Nothing is drawn meanwhile, as in settle(): the count is the graphics card's own.
        ctx.scene.visible = false;
        const late = performance.now() + 150_000;
        for (let n = 0, since = performance.now(), seen = 0; performance.now() < Math.min(late, since + (n < 120 ? 25_000 : 6000)); n++) {
          await new Promise(requestAnimationFrame);
          if (stats.waiting || Math.abs(stats.triangles - seen) > seen * 0.03) { seen = stats.triangles; n = 0; since = performance.now(); }
        }
        const done = performance.now() < late;
        ctx.scene.visible = true;
        await flight.land(place.pos);
        return done ? 'done' : 'changing';
      }, ids);
      if (!there) { problems.push(`${label}: none of ${ids} is in this world`); continue; }
      if (there === 'changing') console.log(`${name} ${label}: still changing after 150 s, so its picture may be unfinished`);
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
  return await end();
}
let failures = 0;
const screens = SCREENS.filter((s) => s.name === (args.screen ?? 'desktop'));
if (!screens.length) throw new Error(`No screen ${args.screen}`);
for (const s of screens) failures += await fly(s);
console.log(failures ? `Flight failed: ${failures} problem(s).` : 'Flight passed.');
process.exit(failures ? 1 : 0);
