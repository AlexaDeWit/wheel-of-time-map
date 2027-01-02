// Pictures of the building gallery, in dist/. Run npm run build first. See docs/KITS.md.
//   node tools/gallery/look.mjs OUT two-rivers/winespring-inn [--back 60] [--yaw 30] [--pitch 10] [--at 0,8,20] [--tier high] [--size 1280x800] [--ruin buried] [--panel]
//   --page people takes them of people.html, and --level 0, 1 or 2 shows one degree of detail from any distance: two-rivers/all, two-rivers/street or two-rivers/farmer. See docs/FIGURES.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, picture } from '../browser.mjs';
import { serve } from '../smoothness/serve.mjs';

const o = { type: 'string' }, { values: a, positionals: [out, ...ids] } = parseArgs({ allowPositionals: true, options: { back: o, yaw: o, pitch: o, at: o, tier: { ...o, default: 'high' }, size: { ...o, default: '1280x800' }, ruin: o, level: o, page: { ...o, default: 'gallery' }, panel: { type: 'boolean' } } });
mkdirSync(out, { recursive: true });
const [width, height] = a.size.split('x').map(Number), server = await serve('dist'), browser = await launch();
let bad = 0;
try {
  const page = await (await browser.newContext({ viewport: { width, height }, ...(width < 640 && { hasTouch: true, isMobile: true }) })).newPage();
  page.on('pageerror', (e) => { bad++; console.error('page error:', e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { if (m.type() === 'error') bad++; console.error(`${m.type()}:`, m.text().slice(0, 600)); } });
  await page.addInitScript(() => { // a frame at a time, or software falls behind: see tools/flight/run.mjs
    const raf = requestAnimationFrame.bind(window), ask = GPUAdapter.prototype.requestDevice;
    let drawn = () => Promise.resolve();
    GPUAdapter.prototype.requestDevice = async function (...x) { const d = await ask.apply(this, x); drawn = () => d.queue.onSubmittedWorkDone(); return d; };
    window.requestAnimationFrame = (f) => { drawn().then(() => raf(f)); return 0; };
    Object.defineProperty(document, 'hidden', { get: () => true });
  });
  await page.goto(`${server.url}${a.page}.html?tier=${a.tier}&item=${ids[0]}${a.level ? `&level=${a.level}` : ''}`);
  await page.waitForFunction(() => window.__gallery, null, { timeout: 90_000 });
  for (const id of ids) {
    const views = Math.max(1, ...['back', 'yaw', 'pitch', 'at'].map((k) => a[k]?.split(k === 'at' ? ';' : ',').length ?? 1));
    for (let i = 0; i < views; i++) {
      const pick = (k, cut = ',') => { const l = a[k]?.split(cut); return l?.[Math.min(i, l.length - 1)]; }, rad = (v) => v && (Number(v) * Math.PI) / 180;
      const from = await page.evaluate(([name, first, back, yaw, pitch, at, ruin]) => {
        const { view, show, middle } = window.__gallery;
        if (first) show(name, ruin);
        if (back) view.back = Number(back);
        if (yaw !== undefined) view.yaw = yaw;
        if (pitch !== undefined) view.pitch = pitch;
        if (at) middle().set(...at.split(',').map(Number));
        return window.__map.stats.frames;
      }, [id, i === 0, pick('back'), rad(pick('yaw')), rad(pick('pitch')), pick('at', ';'), a.ruin ?? null]);
      await page.waitForFunction((n) => window.__map.stats.frames > n + 24 && !window.__map.stats.waiting, from, { timeout: 240_000, polling: 300 });
      const file = join(out, `${id.replace('/', '-')}${a.ruin ? `-${a.ruin}` : ''}${views > 1 ? `-${i + 1}` : ''}.png`);
      writeFileSync(file, a.panel ? await page.screenshot() : await picture(page));
      console.log(file, await page.evaluate(() => JSON.stringify(window.__map.stats)));
    }
  }
} finally { await browser.close(); server.close(); }
if (bad) process.exitCode = 1;
