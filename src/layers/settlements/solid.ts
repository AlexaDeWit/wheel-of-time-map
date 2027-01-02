// What of a town is solid, for the camera to slide along: every part that is drawn near by, in the plain form of its shape where that comes
// close enough. It reads the very numbers that the card gets, so nothing that a plan puts up can be forgotten. Leaves, light and water let one through.
import { FEET_PER_MILE } from '../../contracts';
import type { Around, Put, V } from '../../core/solids';
import { Use } from './basics';
import { WATER } from './kits';
import { AT, kindIn, LOST, PART, STEPS, useIn, type Numbers } from './stock';
import { BOLE, treeOf, type TreeShape } from './trees';
import { isBrought } from './brought';
import { brought, shape, type Shape } from './shapes';

/** The triangles of a shape, one unit across, and how far they are from the richer ones in shares of its size. */
export interface Skin { plain: ArrayLike<number> | null; fine: ArrayLike<number>; apart: readonly [number, number, number] }
/** Feet that a plain form may be off and still do. */
const OFF = 1;
/** Triangles in a shape up to which the rich form is taken instead. */
const MOST = 1_500;
/** Feet: what is smaller than this all ways is no obstacle. */
const TINY = 0.8;
/** Flat on the ground, or painted on a wall. */
const FLAT = /^(strip|floor|field|front\d)$/;
/** What lets one through: leaves, flames and light, water. */
const SOFT = /^(leaf|blighted|glow)/;
export const letsThrough = (shape: string, mat: string) => FLAT.test(shape) || (!treeOf(shape as Shape) && (SOFT.test(mat) || mat === WATER));

/** The bole of a tree, as broad for its crown as BOLE says. Its leaves are no hindrance. */
export const bole = (wide = BOLE, high = 1): Float32Array => {
  const out: number[] = [], n = 6, r = wide / 2, at = (i: number, y: number) => { const a = (i / n) * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const a = at(i, -0.1), b = at(i + 1, -0.1), c = at(i + 1, high), d = at(i, high); out.push(...a, ...d, ...c, ...a, ...c, ...b); }
  return Float32Array.from(out);
};

const BOLES = bole();
/** What of a kind of part is solid: nothing, one of the page's own shapes, or the name of a kit's. */
export function solidOf(key: string): Skin | Shape | null {
  const [name, mat] = key.split('/') as [Shape, string];
  if (letsThrough(name, mat)) return null;
  if (!treeOf(name) && isBrought(name)) return name; // perhaps not handed over yet
  const own = treeOf(name) ? BOLES : shape(name as Exclude<Shape, `${string}:${string}` | TreeShape>).attributes.position.array;
  return { fine: own, plain: own, apart: [0, 0, 0] };
}
/** Its triangles now. A kit's are asked for anew each time, as the page lets go of them when nobody claims them. */
export function skinOf(s: ReturnType<typeof solidOf>): Skin | null {
  if (typeof s !== 'string') return s;
  const kit = brought(s);
  return kit && { fine: kit.fine.attributes.position.array, plain: kit.plain && kit.plain.attributes.position.array, apart: kit.apart };
}

/** Stands here in a height where there is water instead of ground, and so nothing else: WET in pool.ts. */
const DRY = -5;
const x: [number, number, number] = [0, 0, 0], y: [number, number, number] = [0, 0, 0], z: [number, number, number] = [0, 0, 0], at: [number, number, number] = [0, 0, 0];
/** Puts in what of a stock is near. `mid` is the middle of its town from the point asked about, in feet east and south. `skin` gives the shape of a
 *  kind, or null for what lets one through. `closely`: its houses are drawn from another stock, part by part. */
export function solidsIn({ n, data }: Pick<Numbers, 'n' | 'data'>, mid: readonly [number, number], a: Around, put: Put, skin: (kind: number) => Skin | null, closely = false) {
  const F = FEET_PER_MILE, far = a.reach / F, px = -mid[0] / F, pz = -mid[1] / F, eye = a.ft / F;
  for (let i = 0, o = 0; i < n; i++, o += PART) {
    const wx = data[o], wz = data[o + 2], deep = data[o + AT.deep], half = ((Math.abs(wx) + Math.abs(wz)) * (1 + deep)) / 2 + far;
    const dx = data[o + AT.x] - px, dz = data[o + AT.z] - pz;
    if (dx > half || dx < -half || dz > half || dz < -half) continue;
    const ground = data[o + AT.ground], tall = data[o + AT.tall], foot = ground + data[o + AT.up] - eye;
    if (ground < DRY || foot > far || foot + tall * 1.2 + half - far < -far) continue;
    const what = data[o + AT.what], use = useIn(what);
    if (use === Use.Field || use === Use.Ground || use === Use.Quarter || use === Use.Ward || (closely && use === Use.House)) continue;
    const w = Math.hypot(wx, wz) * F, h = tall * F, d = w * deep;
    if (Math.max(w, h, d) < TINY) continue;
    const s = skin(kindIn(what));
    if (!s) continue;
    const rest = data[o + AT.lost], lost = (v: number) => (v / STEPS - 0.5) * LOST;
    x[0] = wx * F; x[1] = data[o + 1] * F; x[2] = wz * F;
    y[1] = h;
    z[0] = -wz * deep * F; z[1] = data[o + AT.deep + 1] * F; z[2] = wx * deep * F;
    at[0] = (dx + lost(Math.floor(rest / STEPS))) * F; at[1] = foot * F; at[2] = (dz + lost(rest % STEPS)) * F;
    const rough = Math.hypot(s.apart[0] * w, s.apart[1] * h, s.apart[2] * d) > OFF;
    const tris = rough && (!s.plain || s.fine.length < MOST * 9) ? s.fine : s.plain; // without a plain form and as good as flat, it only roughens a wall
    if (tris) put(tris, x as V, y as V, z as V, at as V);
  }
}
