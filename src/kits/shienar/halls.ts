// What stands within the walls of Shienar's fortresses: long halls of plain stone, and the gardens that soften them.
import { CROPS, GRASS, PAVING, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { stones } from '../borderland/build';
import { parapet } from './forts';

export const SHINGLE: Mat = 'wood', VAST = 'ashlar-vast';
const all = ['front', 'back', 'left', 'right'] as const;

/** A hall of plain stone: tall slits in rows, and a steep roof along its length or battlements. Nothing of its wall's face stands
 *  before its `doors` that lead to rooms. */
export function hall(b: Raise, w: number, d: number, h: number, { rise = 0, rows = [0.3, 0.68], every = 1, sides = all as readonly (typeof all)[number][], doors = {} as Partial<Record<(typeof all)[number], readonly [x: number, half: number]>> } = {}) {
  const s = b.walls(w, d);
  b.put('block', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0 });
  for (const k of sides) {
    const wide = k === 'front' || k === 'back' ? w : d, n = Math.max(1, Math.round((wide * every) / 66));
    const gap = doors[k];
    for (const [a, z] of gap ? [[-wide / 2, gap[0] - gap[1]], [gap[0] + gap[1], wide / 2]] : [[-wide / 2, wide / 2]]) stones(s[k].from((a + z) / 2, 0, 0), 'stone', z - a, h - 2, 0, VAST);
    for (const y of rows) for (let i = 0; i < n; i++) s[k].put('arrowslit-row', 'stone', ((i + 0.5) / n - 0.5) * wide, h * y, 0.2, { size: [wide / n, undefined, undefined], seen: 8 });
  }
  if (rise) { b.roof('shingles-great', SHINGLE, { w: w + 1.5, deep: d, rise, up: h, shade: 1.15 }).gables('stone', { w, deep: d, rise, up: h }); for (const k of ['left', 'right'] as const) s[k].put('arrowslit', 'stone', 0, h + rise * 0.3, 0); }
  else for (const k of all) parapet(s[k], k === 'front' || k === 'back' ? w : d - 4.4, h);
  return s;
}

/** Beds and clipped trees round a path: what the women of the keep plant against all that stone. */
export function garden(b: Raise, w: number, d: number) {
  b.put('box', GRASS, 0, 0, 0, { size: [w, 0.5, d], seen: 0 }).put('strip', PAVING, 0, 0.5, 0, { size: [6, 0.1, d], seen: 4 }).put('strip', PAVING, 0, 0.52, 0, { size: [w, 0.1, 6], seen: 4 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    for (let i = d > 60 ? 0 : 1; i < 3; i++) b.put('box', CROPS[(i * 2 + (x > 0 ? 1 : 0)) % CROPS.length], x * (w * 0.27), 0.4, z * (d * 0.12 + i * d * 0.12), { size: [w * 0.36, 1.1 + 0.5 * (i % 2), d * 0.07], seen: 3, shade: 1.1 + 0.15 * i });
    b.tree(x * w * 0.43, z * d * 0.43, 20, { kind: 'fir' });
  }
  b.put('bench', 'wood', 5.5, 0.4, 6, { turn: 0.5 });
}
