// The popping check: flies short routes over dist/ with the keys held, a sixtieth of a second a frame however long
// the frame takes, and looks for places in the picture that change far more from one frame to the next than they do
// just before and after. Steady motion never does that. See docs/SMOOTHNESS.md.
//   npm run popping -- [--flight roofs] [--dir dist] [--world test-world] [--tier high]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from '../browser.mjs';
import { serve } from '../smoothness/serve.mjs';
import { jumps, summary } from './jumps.mjs';

const { values: args } = parseArgs({ options: { world: { type: 'string' }, flight: { type: 'string' }, dir: { type: 'string', default: 'dist' }, tier: { type: 'string', default: 'low' } } });
if (!existsSync(join(args.dir, 'index.html'))) throw new Error(`Nothing in ${args.dir}. Run npm run build first.`);
args.world ??= existsSync(join(args.dir, 'world/world.json')) ? '' : 'test-world';
const flights = JSON.parse(readFileSync(join(fileURLToPath(new URL('.', import.meta.url)), 'flights.json'), 'utf8')).filter((f) => !args.flight || args.flight.split(',').includes(f.id));
if (!flights.length) throw new Error(`No flight called ${args.flight}`);
const W = 208, H = 448, BLOCK = 16;

const server = await serve(args.dir);
mkdirSync('out/popping', { recursive: true });
async function fly(f) {
  const browser = await launch(), page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { // frames wait for the drawing, and the clock counts frames
    const raf = requestAnimationFrame.bind(window), ask = GPUAdapter.prototype.requestDevice;
    let drawn = () => Promise.resolve(), clock = 0;
    GPUAdapter.prototype.requestDevice = async function (...a) { const d = await ask.apply(this, a); drawn = () => d.queue.onSubmittedWorkDone(); return d; };
    window.requestAnimationFrame = (cb) => { drawn().then(() => raf(() => { window.__before?.(); cb((clock += 1000 / 60)); })); return 0; };
    Object.defineProperty(document, 'hidden', { get: () => true });
  });
  const url = new URL(server.url);
  url.searchParams.set('tier', args.tier);
  url.searchParams.set('hour', '12'); // one light for every run, so that they compare
  if (args.world) url.searchParams.set('world', args.world);
  await page.goto(url.href);
  await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
  const raw = await page.evaluate(async ([f, W, H, BLOCK]) => {
    const { ctx, flight, ready, stats } = window.__map, { renderer } = ctx;
    renderer.setPixelRatio(0.25);
    await ready;
    ctx.ui.style.display = 'none';
    const frames = async (n) => { for (const end = stats.frames + n; stats.frames < end;) await new Promise((r) => setTimeout(r, 5)); };
    const p = ctx.world.places.find((q) => q.id === f.at)?.pos ?? ctx.world.meta.start.pos;
    flight.solid = false; // the same way each time, through a spire if need be
    const put = () => flight.place([p[0] + f.off[0], p[1] + f.off[1]], f.up, f.heading, f.pitch);
    put();
    for (let calm = 0, late = performance.now() + 25_000; calm < 15 && performance.now() < late;) { await frames(2); calm = stats.missing || stats.waiting ? 0 : calm + 1; }
    put();
    renderer.setPixelRatio(1);
    await frames(40); // a new size of picture changes what is small enough to leave out
    const cols = W / BLOCK, rows = H / BLOCK;
    const { backend } = renderer, finish = backend.finishRender, diffs = [], kept = [], missing = [];
    let last = null, on = true, read = Promise.resolve();
    const { device } = backend, row = Math.ceil((W * 4) / 256) * 256;
    const compare = (now) => {
      const d = new Float32Array(cols * rows);
      if (last) for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4; x < W; x++, i += 4) {
        d[Math.floor(y / BLOCK) * cols + Math.floor(x / BLOCK)] += Math.abs(now[i] - last[i]) + Math.abs(now[i + 1] - last[i + 1]) + Math.abs(now[i + 2] - last[i + 2]);
      }
      if (last) diffs.push(Array.from(d, (v) => v / (BLOCK * BLOCK * 3)));
      last = now;
      kept.push(now);
    };
    backend.finishRender = function (...a) { // the canvas can be read only right after it is drawn
      finish.apply(this, a);
      if (!on || renderer.getRenderTarget()) return;
      const to = device.createBuffer({ size: row * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), pass = device.createCommandEncoder();
      pass.copyTextureToBuffer({ texture: renderer.getCanvasTarget().context?.getCurrentTexture?.() ?? backend.context.getCurrentTexture() }, { buffer: to, bytesPerRow: row }, [W, H]);
      device.queue.submit([pass.finish()]);
      missing.push(stats.missing);
      read = read.then(() => to.mapAsync(GPUMapMode.READ)).then(() => {
        const from = new Uint8Array(to.getMappedRange()), now = new Uint8ClampedArray(W * H * 4), swap = navigator.gpu.getPreferredCanvasFormat() === 'bgra8unorm';
        for (let y = 0; y < H; y++) now.set(from.subarray(y * row, y * row + W * 4), y * W * 4);
        if (swap) for (let i = 0; i < now.length; i += 4) { const b = now[i]; now[i] = now[i + 2]; now[i + 2] = b; now[i + 3] = 255; }
        to.destroy();
        compare(now);
      });
    };
    for (const code of f.keys) dispatchEvent(new KeyboardEvent('keydown', { code }));
    await frames(Math.round(f.seconds * 60));
    on = false;
    await read;
    for (const code of f.keys) dispatchEvent(new KeyboardEvent('keyup', { code }));
    window.__kept = kept;
    return { diffs, missing };
  }, [f, W, H, BLOCK]);
  const found = jumps(raw.diffs, W / BLOCK), sum = summary(found, raw.diffs.length);
  let text = `\n${f.id}: ${sum.share.toFixed(2)}% of the picture jumps in a second, in ${sum.frames} of ${raw.diffs.length} frames; finer ground was late in ${raw.missing.filter(Boolean).length}`;
  for (const [k, j] of sum.worst.entries()) {
    const png = await page.evaluate(([at, W, H, box, B]) => {
      const c = new OffscreenCanvas(W * 2 + 4, H), p = c.getContext('2d');
      [at, at + 1].forEach((i, k) => { p.putImageData(new ImageData(window.__kept[i], W, H), k * (W + 4), 0); p.lineWidth = 1; p.strokeStyle = 'cyan'; p.strokeRect(box[0] * B + k * (W + 4), box[1] * B, (box[2] - box[0] + 1) * B, (box[3] - box[1] + 1) * B); });
      return c.convertToBlob().then((b) => new Promise((d) => { const r = new FileReader(); r.onload = () => d(r.result.split(',')[1]); r.readAsDataURL(b); }));
    }, [j.frame, W, H, j.box, BLOCK]);
    writeFileSync(`out/popping/${f.id}-${k}.png`, Buffer.from(png, 'base64'));
    text += `\n  at ${(j.frame / 60).toFixed(2)} s: ${(j.share * 100).toFixed(1)}% of the picture, by ${j.by.toFixed(0)} of 255 (out/popping/${f.id}-${k}.png)`;
  }
  console.log(text);
  for (const e of errors) console.log(`  page error: ${e}`);
  await browser.close();
}
const queue = [...flights];
await Promise.all([0, 1].map(async () => { while (queue.length) await fly(queue.shift()); })); // two at a time: more would wait on each other
server.close();
