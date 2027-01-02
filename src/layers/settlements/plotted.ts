// Which plots of a town lie over each other. For those who lay towns out: two yards in one place have their walls and trees in each other's way.
import type { Home } from './plan';

export type Box = Pick<Home, 'x' | 'z' | 'turn' | 'w' | 'd'>;
/** Feet by which two turned rectangles reach into each other: how far one must move to be clear. Below 0 they are apart.
 *  With `more` it stops as soon as it is no more than that, and gives what it has. */
export function into(a: Box, b: Box, more = -Infinity): number {
  const dx = b.x - a.x, dz = b.z - a.z;
  let least = Infinity;
  for (const turn of [a.turn, a.turn + Math.PI / 2, b.turn, b.turn + Math.PI / 2]) {
    const c = Math.cos(turn), s = Math.sin(turn), half = (o: Box) => (Math.abs(Math.cos(o.turn) * c + Math.sin(o.turn) * s) * o.w + Math.abs(Math.cos(o.turn) * s - Math.sin(o.turn) * c) * o.d) / 2;
    least = Math.min(least, half(a) + half(b) - Math.abs(dx * c + dz * s));
    if (least <= more) return least;
  }
  return least;
}
/** Plots by where they lie, to ask for what is near one. */
export class Plotted<T extends Box> {
  private readonly cells = new Map<number, T[]>();
  private *keys({ x, z, w, d }: Box) {
    const r = Math.hypot(w, d) / 2, at = (v: number) => Math.floor(v / CELL);
    for (let u = at(x - r); u <= at(x + r); u++) for (let v = at(z - r); v <= at(z + r); v++) yield u * 65536 + v;
  }
  add(o: T) { for (const k of this.keys(o)) { const list = this.cells.get(k); if (list) list.push(o); else this.cells.set(k, [o]); } }
  /** Those that reach more than `more` feet into it. */
  under(o: Box, more = 1): Map<T, number> {
    const out = new Map<T, number>();
    for (const k of this.keys(o)) for (const p of this.cells.get(k) ?? []) if (!out.has(p) && (p.x - o.x) ** 2 + (p.z - o.z) ** 2 < (Math.hypot(p.w, p.d) + Math.hypot(o.w, o.d)) ** 2 / 4) { const feet = into(p, o, more); if (feet > more) out.set(p, feet); }
    return out;
  }
  /** Is there any? */
  isOver(o: Box, more = 1): boolean {
    const far = Math.hypot(o.w, o.d);
    for (const k of this.keys(o)) for (const p of this.cells.get(k) ?? []) if ((p.x - o.x) ** 2 + (p.z - o.z) ** 2 < (Math.hypot(p.w, p.d) + far) ** 2 / 4 && into(p, o, more) > more) return true;
    return false;
  }
}
const CELL = 300;
/** Every pair that reaches more than `more` feet into each other, the worst first. */
export function overlaps<T extends Box>(boxes: readonly T[], more = 1): { a: T; b: T; feet: number }[] {
  const plotted = new Plotted<T>(), out: { a: T; b: T; feet: number }[] = [];
  for (const b of boxes) { for (const [a, feet] of plotted.under(b, more)) out.push({ a, b, feet }); plotted.add(b); }
  return out.sort((p, q) => q.feet - p.feet);
}
