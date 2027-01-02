// One sheet of pictures for each model, from all round, near and in its simple form. Run npm run build first. See docs/KITS.md, "All round".
//   node tools/gallery/round.mjs OUT common:well street:cart two-rivers/winespring-inn [--ruin fallen] [--in 0,5,0] [--page people]
// An item is anything the gallery shows, one part (<kit>:<part>) or one thing from a street (street:<thing>). `--in` is where to
// stand inside, in feet; without it the middle is tried. The sheet has: eight sides at the height of somebody's eyes; then from the ground
// looking up, from right under it, from a roof and from the sky; then up close, if it is large, and from its middle, if one can stand there; and the last row is the simple
// form, which is what one sees from farther off.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, paced, picture } from '../browser.mjs';
import { serve } from '../smoothness/serve.mjs';

const o = { type: 'string' }, { values: a, positionals: [out, ...ids] } = parseArgs({ allowPositionals: true, options: { ruin: o, in: o, page: { ...o, default: 'gallery' } } });
if (!out || !ids.length) { console.error('Say where to put the sheets, and which models.'); process.exit(1); }
mkdirSync(out, { recursive: true });
const W = 400, H = 320, EYE = 5.5, FOV = (55 * Math.PI) / 180, server = await serve('dist'), browser = await launch(), people = a.page === 'people', FRONT = people ? Math.PI : 0; // they look the other way
let bad = 0;

/** What one sees from `eye` looking at `at`, as the gallery's camera wants it. */
const look = (name, eye, at) => { const d = eye.map((v, i) => v - at[i]), back = Math.hypot(...d); return { name, at, back, yaw: Math.atan2(d[0], d[2]), pitch: Math.asin(d[1] / back) }; };
function views([x0, y0, z0, x1, y1, z1]) {
  const mid = [(x0 + x1) / 2, (Math.max(0, y0) + y1) / 2, (z0 + z1) / 2], wide = Math.hypot(x1 - x0, z1 - z0) / 2, high = y1 - Math.max(0, y0);
  const far = (k) => k * Math.max(high / 2 / Math.tan(FOV / 2) + wide * 0.7, wide / Math.tan(FOV / 2) / (W / H) + wide * 0.3, 3), from = (turn, d, y) => [mid[0] + Math.sin(turn + FRONT) * d, y, mid[2] + Math.cos(turn + FRONT) * d];
  const eye = Math.max(EYE, y0 > EYE ? mid[1] : 0), side = (k, what = '') => look(`${what}${['front', 'front right', 'right', 'back right', 'back', 'back left', 'left', 'front left'][k]}`, from((k / 8) * 2 * Math.PI + 0.02, far(1.12), eye), mid);
  const all = Array.from({ length: 8 }, (_, k) => side(k));
  all.push(look('up, from the ground', from(0.6, wide + Math.max(1.5, high * 0.35), 0.6), [mid[0], y1 * 0.7, mid[2]]), look('from right under it', from(0.5, far(0.45), Math.min(0, y0) - far(0.9)), mid), look('from a roof', from(3.7, far(0.85), mid[1] + far(0.85)), mid), look('from the sky', from(0.02, 0.3, mid[1] + far(1.15)), mid));
  // What is large fills a picture only from far off. So walk up to each of its sides as well.
  if (wide > 25) for (const [k, n, x, z] of [[0, 'front', mid[0], z1], [1, 'right', x1, mid[2]], [2, 'back', mid[0], z0], [3, 'left', x0, mid[2]]]) { const t = (k / 2) * Math.PI, c = Math.cos(t), s = Math.sin(t); all.push(look(`close up, ${n}`, [x + 16 * s + 9 * c, EYE, z + 16 * c - 9 * s], [x, Math.max(y0, 0) + Math.min(high * 0.5, 13), z])); }
  return { all, plain: [1, 3, 5].map((k) => side(k, 'simple form, ')).concat({ ...all[8], name: 'simple form, up' }), mid };
}
/** Whether somebody could stand there: all round, the first thing in sight shows its face and not its back. Runs in the page. */
const roomAt = (at) => {
  const pos = window.__gallery.faces();
  for (let i = 0; i < 12; i++) {
    const a = 0.1 + (i / 12) * 2 * Math.PI, d = [Math.cos(a), 0, Math.sin(a)];
    let near = Infinity, back = false;
    for (let t = 0; t < pos.length; t += 9) {
      const e = [0, 1, 2].map((k) => pos[t + 3 + k] - pos[t + k]), f = [0, 1, 2].map((k) => pos[t + 6 + k] - pos[t + k]), s = at.map((v, k) => v - pos[t + k]);
      const p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
      if (Math.abs(det) < 1e-9) continue;
      const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det, q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det, far = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det;
      if (u >= 0 && v >= 0 && u + v <= 1 && far > 1e-4 && far < near) { near = far; back = det < 0; }
    }
    if (back || near < 1) return false;
  }
  return true;
};
async function open(id, plain) {
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  page.on('pageerror', (e) => { bad++; console.error('page error:', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.error(m.text().slice(0, 600)); } });
  await paced(page);
  await page.goto(`${server.url}${a.page}.html?tier=high&still&item=${encodeURIComponent(id)}${plain ? (people ? '&level=1' : '&plain') : ''}${a.ruin ? `&ruin=${a.ruin}` : ''}`);
  await page.waitForFunction(() => window.__gallery, null, { timeout: 60_000 });
  return page;
}
const set = (page, id, first) => page.evaluate(([id, ruin]) => window.__gallery.show(id, ruin), [id, a.ruin ?? null]).then(() => first);
async function take(page, v) {
  const from = await page.evaluate((v) => { const { view, middle } = window.__gallery; Object.assign(view, { yaw: v.yaw, pitch: v.pitch, back: v.back, free: true }); middle().set(...v.at); return window.__map.stats.frames; }, v);
  await page.waitForFunction((n) => window.__map.stats.frames > n + 3 && !window.__map.stats.waiting, from, { timeout: 120_000, polling: 50 });
  return { name: v.name, png: (await picture(page)).toString('base64') };
}
try {
  const near = await open(ids[0], false), simple = await open(ids[0], true), paper = await browser.newPage({ deviceScaleFactor: 1 });
  for (const id of ids) {
    await Promise.all([set(near, id), set(simple, id)]);
    const box = await near.evaluate(() => { const { box } = window.__gallery; if (box) return box(); const p = window.__gallery.faces(), b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i++) { const k = i % 3; b[k] = Math.min(b[k], p[i]); b[k + 3] = Math.max(b[k + 3], p[i]); } return b; });
    const { all, plain, mid } = views(box), stand = a.in ? a.in.split(',').map(Number) : [mid[0], Math.min(EYE, box[4] * 0.75), mid[2]];
    if (a.in || (!people && Math.min(box[3] - box[0], box[5] - box[2]) > 6 && await near.evaluate(roomAt, stand))) for (let k = 0; k < 4; k++) { const t = (k / 4) * 2 * Math.PI + 0.3; all.push(look(`from the middle, ${['front', 'right', 'back', 'left'][k]}`, stand, [stand[0] + Math.sin(t) * 2, stand[1] + 0.5, stand[2] + Math.cos(t) * 2])); }
    const shots = (await Promise.all([[near, all], [simple, plain]].map(async ([page, list]) => { const got = []; for (const v of list) got.push(await take(page, v)); return got; }))).flat();
    await paper.setViewportSize({ width: W * 4, height: (H + 20) * Math.ceil(shots.length / 4) + 28 });
    await paper.setContent(`<style>body{margin:0;font:13px sans-serif;background:#222;color:#eee}h1{font-size:15px;margin:0;padding:5px;height:18px}main{display:grid;grid-template-columns:repeat(4,${W}px)}div{height:${H + 20}px}img{display:block;width:${W}px;height:${H}px}</style><h1></h1><main>${shots.map((s) => `<div><img src="data:image/png;base64,${s.png}">${s.name}</div>`).join('')}</main>`);
    await paper.evaluate((t) => { document.querySelector('h1').textContent = t; }, `${id}${a.ruin ? `, ${a.ruin}` : ''}: ${[3, 4, 5].map((k) => (box[k] - box[k - 3]).toFixed(1)).join(' by ')} feet`);
    const file = join(out, `${id.replace(/[/:]/g, '-')}${a.ruin ? `-${a.ruin}` : ''}-round.png`);
    writeFileSync(file, await paper.screenshot());
    console.log(file);
  }
} finally { await browser.close(); server.close(); }
if (bad) process.exitCode = 1;
