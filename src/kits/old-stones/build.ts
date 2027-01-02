// How the old places go together: open ground, woods round them, walls that the forest has, and fields of fallen stone.
import type { Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { mound } from './parts';
import { BRUSH, GRAY, MOSS, STONE, TURF, VINE } from './stuffs';

type From = readonly [book: string, ch: number | string];
export const src = (...from: readonly From[]): NonNullable<Say['src']> => from.map(([book, ch]) => ({ book, ch }) as NonNullable<Say['src']>[number]);
type Clear = (x: number, z: number) => boolean;
/** Trees over w by d feet, `n` of them at most, where it is clear. */
export function wood(b: Raise, w: number, d: number, n: number, free: Clear, { low = 34, high = 64, ...more }: { low?: number; high?: number; kind?: Parameters<Raise['tree']>[3] extends infer T | undefined ? T extends { kind?: infer K } ? K : never : never; lift?: (x: number, z: number) => number } = {}) {
  for (let i = 0; i < n; i++) { const x = b.between(-0.47, 0.47) * w, z = b.between(-0.47, 0.47) * d, h = b.between(low, high); if (free(x, z)) b.tree(x, z, h, { kind: more.kind, y: (more.lift?.(x, z) ?? 0) - 0.5, shade: b.between(0.82, 1.06) }); }
}
export function grass(b: Raise, w: number, d: number, n: number, free: Clear = () => true, mat: Mat = TURF, y: (x: number, z: number) => number = () => 0) { for (let i = 0; i < n; i++) { const x = b.between(-0.48, 0.48) * w, z = b.between(-0.48, 0.48) * d; if (free(x, z)) b.put('wild-grass', mat, x, y(x, z), z, { turn: b.rng() * 6, shade: b.between(0.85, 1.15) }); } }
export const bramble = (b: Raise, x: number, z: number, y = 0, k = 1) => b.put('wild-bramble', BRUSH, x, y, z, { size: [b.between(10, 19) * k, b.between(3, 5) * k, b.between(7, 12) * k], turn: b.rng() * 6, seen: 3, shade: b.between(0.75, 1) });
/** A round hill of turf. Give the same numbers to `mound()` for its height. */
export const hill = (b: Raise, w: number, h: number, d: number, mat: Mat = TURF, shade = 1) => b.put('wild-hill', mat, 0, 0, 0, { size: [w, h, d], seen: 0, shade });
/** Worked stones that lie about, sunk to their waists, some under moss. */
export function blocks(b: Raise, w: number, d: number, n: number, { big = 6, free = (() => true) as Clear, y = (() => 0) as (x: number, z: number) => number, mat = STONE, shade = GRAY, moss = 0.35 } = {}) { for (let i = 0; i < n; i++) { const x = b.between(-0.5, 0.5) * w, z = b.between(-0.5, 0.5) * d, k = big * b.between(0.4, 1); if (free(x, z)) b.put('stone-block', b.rng() < moss ? MOSS : mat, x, y(x, z) - k * b.between(0.1, 0.45), z, { size: [k * 1.3 * b.between(0.9, 1.4), k, k], turn: b.rng() * 6, seen: 0, shade: shade * b.between(0.85, 1.15) }); } }
/** A line of old wall from one corner to the next, as high as it is let, with the forest on it. */
export function wallLine(b: Raise, pts: readonly (readonly [number, number])[], high: (x: number, z: number) => number, { thick = 2.2, mat = STONE as Mat, shade = GRAY, vines = 0.35, roots = 0.08, y = 0 } = {}) {
  for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [cx, cz] = pts[k], l = Math.hypot(cx - ax, cz - az), n = l <= 11 ? 1 : Math.ceil(l / 10.2), one = l / n, at = b.from((ax + cx) / 2, y, (az + cz) / 2, Math.atan2(cz - az, cx - ax));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * one - l / 2, t = (i + 0.5) / n, h = high(ax + (cx - ax) * t, az + (cz - az) * t); if (h < 2) { if (b.rng() < 0.6) at.put('rubble', mat, u, 0, 0, { size: [one * 1.1, 2.6, 7], seen: 0, shade: shade * 0.9 }); continue; }
      at.put('broken-wall', mat, u, 0, 0, { size: [one + 0.3, h, thick], turn: i % 2 ? Math.PI : 0, seen: 0, shade: shade * b.between(0.92, 1.08) }); for (const s of [1, -1]) if (b.rng() < vines) at.put('creeper', VINE, u, 0, (s * thick) / 2, { size: [Math.max(5.3, Math.min(12, one * b.between(0.9, 1.3))), Math.min(15, Math.max(5.1, h * b.between(0.6, 0.95))), undefined], turn: s > 0 ? 0 : Math.PI, seen: 0, shade: b.between(0.7, 1) });
      if (b.rng() < roots && h < 28) { at.put('roots', 'trunk', u, 0, 0, { size: [9, h, Math.max(4.2, Math.min(8.8, thick + 4))], seen: 0, shade: 0.9 }); at.tree(u, 0, b.between(26, 40), { y: h - 1.5 }); } } }
}
/** A roofless house of stone, w by d, with a gap for its door. */
export function shell(b: Raise, w: number, d: number, high: number) { const g = 2.6; wallLine(b, [[-g, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [g, d / 2]], () => high * b.between(0.45, 1.1), { thick: 1.9, roots: 0.05 }); b.put('rubble', STONE, w * 0.18, 0, -d * 0.1, { size: [13, 2.6, 10], seen: 0, shade: GRAY * 0.9 }); }
export { mound };
