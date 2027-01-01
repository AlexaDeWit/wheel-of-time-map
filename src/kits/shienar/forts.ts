// What Shienar's fortresses share: lengths of wall, towers, gates, and flags in the wind.
import { DARK, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Raise } from '../format';
import { hoardings, stones } from '../borderland/build';

export const GOLD: Mat = `sail|${Biome.Beach}`, IRON = DARK, STEEL: Mat = `metal|${Biome.Ice}`, GREAT = 'ashlar-great';

/** Battlements along the edge of a wall, each bay as long as it may be. `y` is the walk. */
export function parapet(wall: Raise, length: number, y: number) {
  const n = Math.max(1, Math.ceil(length / 42));
  for (let i = 0; i < n; i++) wall.put('battlement', 'stone', ((i + 0.5) / n - 0.5) * length, y, -1.2, { size: [length / n, undefined, undefined], seen: 7 });
}
/** A length of wall with its outer face at z = 0 and +z outside. Its walk is at `walk`. `from` is where its facing starts. */
export function curtain(b: Raise, x: number, length: number, walk: number, { thick = 14, from = 0, face = GREAT }: { thick?: number; from?: number; face?: string } = {}) {
  const c = b.from(x, 0, 0);
  c.put('block', 'stone', 0, 0, -thick / 2, { size: [length, walk, thick], seen: 0 });
  parapet(c, length, walk);
  stones(c, 'stone', length, walk - from, from, face);
}
/** A flag on a pole, streaming down the wind. */
export function flag(b: Raise, x: number, y: number, z: number, { tall = 22, turn = 0.5 } = {}) {
  b.put('pole', 'wood', x, y, z, { size: [0.7 * Math.max(1, tall / 30), tall, 0.7 * Math.max(1, tall / 30)], seen: 6 });
  const c = b.from(x, y + tall * 0.95 - 4.4, z, turn);
  c.put('pennant', GOLD, 0, 0, 0, { seen: 6 });
}
/** The Black Hawk on its gold cloth, hung down a wall. `y` is the foot of the cloth. */
export function hawkBanner(wall: Raise, x: number, y: number, z = 0, big = 1) {
  wall.put('banner', GOLD, x, y, z, { size: [8 * big, 16 * big, undefined] }).put('hawk', IRON, x, y + 5.4 * big, z + 0.55, { size: [5 * big, 6.5 * big, undefined], seen: 4 });
}
/** A square tower with its front at z = 0, under a wooden gallery and a pointed roof, or under battlements. */
export function squareTower(b: Raise, x: number, w: number, d: number, high: number, { gallery = true, face = GREAT, from = 0, rise = w * 0.85, slits = 2 } = {}) {
  const t = b.from(x, 0, -d / 2), s = t.walls(w, d);
  t.put('block', 'stone', 0, 0, 0, { size: [w, high, d], seen: 0 });
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const wide = k === 'front' || k === 'back' ? w : d;
    stones(s[k], 'stone', wide, high - 6 - from, from, face);
    if (k === 'front') for (let i = 0; i < slits; i++) s[k].put('arrowslit', 'stone', (i % 2 ? 1 : -1) * w * 0.14, from + (high - from) * (0.3 + (0.42 * i) / Math.max(1, slits - 1)), 0.4);
  }
  if (gallery) { hoardings(t, w, d, high - 2, rise); flag(t, 0, high - 2 + 7 + rise, 0, { tall: 17 }); return t; }
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; s[k].bays('corbels', 'stone', wide, high - 5); }
  t.put('box', 'stone', 0, high, 0, { size: [w + 8.4, 1.2, d + 8.4], seen: 0 });
  const o = t.walls(w + 8.4, d + 8.4);
  for (const k of ['front', 'back', 'left', 'right'] as const) parapet(o[k], k === 'front' || k === 'back' ? w + 8.4 : d + 8.4 - 4.4, high + 1.2);
  return t;
}
/** A round tower of a given thickness with its flaring top. `high` is its floor. */
export function roundTower(b: Raise, x: number, z: number, thick: number, high: number, { from = 0, slits = 0, face = 0 } = {}) {
  const k = thick / 36;
  b.put('drum', 'stone', x, 0, z, { size: [thick, high, thick], seen: 0 }).put('drum-top', 'stone', x, high - 4.6, z, { size: [42 * k, 12, 42 * k], seen: 0 });
  for (let i = 0; i < slits; i++) { const a = face + (i % 2 ? 0.5 : -0.5), r = 16 * k; b.from(x + r * Math.sin(a), 0, z + r * Math.cos(a), -a).put('arrowslit', 'stone', 0, from + (high - from) * (0.35 + 0.15 * i), 0); }
}
/** A way through a wall `deep` thick, with its front at z = 0: an arch at each end, a portcullis drawn up, gates folded back.
 *  12 x `k` wide. The wall over it ends at `top`; its walk is there. The caller stands towers or walls against its sides. */
export function gateway(b: Raise, x: number, deep: number, top: number, { k = 1.25, y = 0 } = {}) {
  const c = b.from(x, y, 0), w = 20 * k, h = 26 * Math.min(1.25, k), clear = 6 * k, side = (w - clear * 2) / 2;
  c.from(0, 0, -2).put('archway', 'stone', 0, 0, 0, { size: [w, h, undefined], seen: 0 });
  c.from(0, 0, -deep + 2, Math.PI).put('archway', 'stone', 0, 0, 0, { size: [w, h, undefined], seen: 0 });
  for (const s of [-1, 1]) c.put('box', 'stone', s * (clear + side / 2), 0, -deep / 2, { size: [side, h, deep - 3.9], seen: 0, shade: 0.9 });
  const crown = 17 * Math.min(1.25, k) + 0.3;
  c.put('box', 'stone', 0, crown, -deep / 2, { size: [clear * 2, h - crown, deep - 4], seen: 0, shade: 0.7 });
  c.put('box', 'stone', 0, h, -deep / 2, { size: [w, top - h - y, deep], seen: 0 });
  const tall = 15.5 * Math.min(1.25, k);
  c.put('portcullis', IRON, 0, 9 * Math.min(1.25, k), -6, { size: [clear * 2, 13, undefined], shade: 1.2, seen: 6 });
  for (const s of [-1, 1]) c.from(s * (clear - 0.6), 0.2, -9 - clear / 2, -Math.PI / 2).put('gate-leaf', IRON, 0, 0, 0, { size: [clear, tall, undefined], shade: 1.25, seen: 6 });
  return { w, h, clear };
}
/** Steps up the inner side of a wall, from `y0` to `y1`, rising towards +x and starting at `x`. */
export function steps(wall: Raise, x: number, y0: number, y1: number) {
  const n = Math.max(1, Math.round((y1 - y0) / 12)), high = (y1 - y0) / n, run = high * 1.2;
  for (let i = 0; i < n; i++) { if (i) wall.put('block', 'stone', x + (i + 0.5) * run, y0, 2.5, { size: [run, i * high, 5], seen: 0, shade: 0.95 }); wall.put('wall-stair', 'stone', x + (i + 0.5) * run, y0 + i * high, 0, { size: [run, high, undefined], seen: 6 }); }
}
