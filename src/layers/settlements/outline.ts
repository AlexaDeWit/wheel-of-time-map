// How much of the ground a part from a kit really covers. Its size is that of a box round it, and an oval hill, a wing set
// at a slant or a winding street leaves much of that box empty: as a box, it would be a wall that nobody sees.
import { formOf, modelled } from '../../kits/shapes';
import { isBrought } from './brought';
import type { Outline } from './spot';

/** Feet from one strip to the next, and the most there can be. */
const STEP = 16, MOST = 240;
/** Feet: what is smaller than this keeps its box, as nobody would notice. */
const LARGE = 40;
/** A part that fills this share of its box counts as the whole box. */
const FULL = 0.9;
const known = new Map<string, Outline | null>();

/** For a shape as it is modelled, strips from side to side, each as wide as the shape is there. Null if it fills its box. All
 *  are shares of its width and depth, from its middle. What is hollow counts as full: nobody gets into it. */
export function outlineOf(shape: string): Outline | null {
  if (!isBrought(shape)) return null;
  let it = known.get(shape);
  if (it === undefined) known.set(shape, (it = drawn(shape)));
  return it;
}

function drawn(shape: string): Outline | null {
  const form = formOf(shape), { size: [w, , d] } = form;
  if (Math.max(w, d) < LARGE) return null;
  const { pos } = modelled(form.plain === 'bare' ? form.fine : form.plain);
  const ways = [strips(pos, 0, 2, w, d), strips(pos, 2, 0, d, w)], area = ({ length }: number[][], of: number[][]) => of.reduce((n, [a, b]) => n + Math.max(0, b - a), 0) / length;
  const [across, along] = ways.map((way) => area(way, way)), out: Outline = [];
  if (Math.min(across, along) > FULL) return null;
  const turned = along < across, best = ways[+turned], deep = 1 / best.length;
  best.forEach(([from, to], i) => {
    if (to <= from) return;
    const mid = (from + to) / 2, at = (i + 0.5) * deep - 0.5;
    out.push(turned ? { x: at, z: mid, w: deep, d: to - from } : { x: mid, z: at, w: to - from, d: deep });
  });
  return out;
}

/** From where to where a model reaches along the axis `u`, in each of some steps along `v`. */
function strips(pos: readonly number[], u: 0 | 2, v: 0 | 2, long: number, wide: number): [number, number][] {
  const n = Math.min(MOST, Math.max(4, Math.ceil(wide / STEP))), out = Array.from({ length: n }, (): [number, number] => [Infinity, -Infinity]);
  const half = (x: number) => Math.min(0.5, Math.max(-0.5, x));
  for (let t = 0; t < pos.length; t += 9) for (let k = 0; k < 9; k += 3) {
    const o = t + k, q = t + ((k + 3) % 9), a = pos[o + v] / wide + 0.5, b = pos[q + v] / wide + 0.5, au = pos[o + u] / long, bu = pos[q + u] / long, lo = Math.min(a, b), hi = Math.max(a, b);
    for (let i = Math.max(0, Math.floor(lo * n)); i <= Math.min(n - 1, Math.floor(hi * n)); i++) { // the two ends of what this side has in the strip
      const at = (y: number) => half(hi - lo < 1e-9 ? au : au + ((bu - au) * (Math.min(hi, Math.max(lo, y)) - a)) / (b - a)), s = out[i], p = at(i / n), r = at((i + 1) / n);
      s[0] = Math.min(s[0], p, r, ...(hi - lo < 1e-9 ? [half(bu)] : [])); s[1] = Math.max(s[1], p, r, ...(hi - lo < 1e-9 ? [half(bu)] : []));
    }
  }
  return out;
}
