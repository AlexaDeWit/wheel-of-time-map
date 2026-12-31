// Proves that hiding what stands behind hills and houses never changes the picture: looks from many low
// places with and without it, and compares every pixel.
//   npm run hiding -- [--world test-world] [--views 24] [--dir dist]
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const { values: args } = parseArgs({ options: { world: { type: 'string' }, views: { type: 'string', default: '24' }, dir: { type: 'string', default: 'dist' } } });
args.world ??= existsSync(join(args.dir, 'world/world.json')) ? '' : 'test-world';
const server = await serve(args.dir);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function look(tier) {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
  // While __still is set the map's clock stands, so nothing moves between two pictures.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => cb(window.__still || t));
  });
  await page.goto(`${server.url}?tier=${tier}&style=neutral${args.world ? `&world=${args.world}` : ''}`);
  await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
  await page.evaluate(() => window.__map.ready);
  const views = await page.evaluate(async (views) => {
    const map = window.__map, { ctx, stats } = map, gl = ctx.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, out = [];
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, frame = () => new Promise(requestAnimationFrame);
    const picture = async () => {
      for (let i = 0; i < 6; i++) await frame();
      const p = new Uint8Array(w * h * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p);
      return p;
    };
    const differ = (a, b) => {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) n++;
      return n;
    };
    // Peaks and big towns first, since that is where things stand behind other things.
    const places = ctx.world.places.filter((p) => p.type === 'peak' || p.type === 'mountain' || (p.type === 'city' && p.importance <= 2));
    if (!places.length) places.push(...ctx.world.places);
    for (let i = 0; i < views; i++) {
      const p = places[i % places.length], spread = p.type === 'city' ? 2 : 26, up = [0.01, 0.03, 0.08, 0.3, 1][i % 5];
      const pos = [p.pos[0] + (random() - 0.5) * spread, p.pos[1] + (random() - 0.5) * spread], heading = random() * 360;
      map.flight.place(pos, up, heading, -random() * 10);
      // Wait until nothing more loads.
      const from = performance.now();
      for (let same = 0, was = ''; same < 40 && performance.now() - from < 5000;) { await frame(); const v = `${stats.drawCalls},${stats.triangles}`; same = v === was ? same + 1 : 0; was = v; }
      window.__still = performance.now();
      ctx.culling.occlusion = false;
      const before = await picture(), all = stats.triangles;
      ctx.culling.occlusion = true;
      const hidden = await picture(), drawn = stats.triangles, groups = stats.culling.hidden;
      ctx.culling.occlusion = false;
      const after = await picture();
      window.__still = 0;
      // A picture that changes by itself, as when a tile arrives late, says nothing.
      out.push({ place: p.id, pos: pos.map((v) => Number(v.toFixed(2))), up, heading: Math.round(heading), settled: differ(before, after) === 0, wrong: differ(before, hidden), all, drawn, groups });
    }
    return out;
  }, Number(args.views));
  await page.close();
  return views.map((v) => ({ tier, ...v }));
}
const views = (await Promise.all(['low', 'high'].map(look))).flat(), settled = views.filter((v) => v.settled), wrong = settled.filter((v) => v.wrong > 0);
await browser.close();
server.close();
const sum = (k) => settled.reduce((n, v) => n + v[k], 0), helped = settled.filter((v) => v.groups > 0);
console.log(`${settled.length} of ${views.length} views compared. Something was hidden in ${helped.length}. Triangles over all of them: ${sum('all')} -> ${sum('drawn')}.`);
for (const v of wrong) console.error(`FAIL ${v.tier}, near ${v.place} at ${v.pos}, ${v.up} miles up, facing ${v.heading}: ${v.wrong} pixels differ`);
if (settled.length < views.length / 2) { console.error('FAIL too few views settled to tell'); process.exit(1); }
console.log(wrong.length ? 'Hiding changes the picture.' : !helped.length ? 'Nothing was hidden, so this proves nothing. No layer asks ctx.culling yet, or none of these places has anything to hide.' : 'The picture is the same with and without hiding.');
process.exit(wrong.length ? 1 : 0);
