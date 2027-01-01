// What the round places of Tanchico are made of: a wedge of benches, and the field they look down on.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** A ring of so many straight sides, from the edge of the field out to the foot of the high wall, and how the benches climb. */
export const RING = { sides: 44, inner: 132, outer: 222, low: 8, high: 52, rows: 22 };
/** How wide one side of a ring is, so far from its middle. */
export const side = (r: number, n = RING.sides) => 2 * r * Math.tan(Math.PI / n);
const DEEP = RING.outer - RING.inner;
/** One wedge: z = DEEP / 2 is the edge of the field. With `aisle`, steps run up its middle. */
function wedge(m: Model, rich: boolean, aisle: boolean) {
  const half = (z: number) => side(RING.inner + DEEP / 2 - z) / 2 + 0.05, y = (k: number) => RING.low + ((RING.high - RING.low) * k) / RING.rows, n = rich ? RING.rows : 1, run = DEEP / n;
  const strip = (z0: number, y0: number, z1: number, y1: number, a = -1, b = 1) => m.quad([half(z0) * a, y0, z0], [half(z0) * b, y0, z0], [half(z1) * b, y1, z1], [half(z1) * a, y1, z1]);
  const front = DEEP / 2; m.at(0.94).quad([-half(front), 0, front], [half(front), 0, front], [half(front), RING.low, front], [-half(front), RING.low, front]);
  if (!rich) { m.at(1); strip(front, RING.low, -front, RING.high); return; }
  m.at(1.1).box(-half(front), RING.low, front - 0.9, half(front), RING.low + 3.4, front, 'lrb'); // the rail over the field
  for (let k = 0; k < n; k++) {
    const z0 = front - k * run - (k ? 0 : 1), z1 = front - (k + 1) * run, mid = z1 + run * 0.46, lo = y(k), hi = y(k + 1), seat = hi;
    m.at(0.86 + 0.06 * chance(k, 3)); strip(z0, lo, mid, lo); // where one puts one's feet
    m.at(0.72); strip(mid, lo, mid, seat); m.at(1.12 + 0.06 * chance(k, 5)); strip(mid, seat, z1, seat);
    if (aisle) { const w = 2.4, h = (hi - lo) / 2; m.at(0.98).box(-w, lo, mid, w, lo + h, mid + run * 0.24, 'lrbk').at(1.14).box(-w, lo + h, mid - run * 0.02, w, hi + 0.04, mid + run * 0.12, 'bk'); }
  }
}
const both = (size: V, stretch: Form['stretch'], draw: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
export const circle: Forms = {
  seats: both([side(RING.outer), RING.high, DEEP], 1.1, (m, rich) => wedge(m, rich, false)),
  'seats-steps': both([side(RING.outer), RING.high, DEEP], 1.1, (m, rich) => wedge(m, rich, true)),
  /** A round floor of trodden earth, wheel tracks and all. */
  'field-round': both([264, 0.3, 264], 2, (m, rich) => {
    const n = rich ? 44 : 22, R = 132.5, rings = rich ? [0, 24, 52, 78, 96, 104, 112, 122, R] : [0, R];
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const p = (j: number, r: number): V => { const a = (((j % n) + 0.5) / n) * Math.PI * 2; return [r * Math.cos(a), 0.3, r * Math.sin(a)]; }; m.at(rich ? (k === 5 || k === 7 ? 0.84 : 0.97) + 0.1 * chance(i, k + 9) : 0.98); m.tri(p(i, rings[k - 1]), p(i + 1, rings[k]), p(i, rings[k])); if (k > 1) m.tri(p(i, rings[k - 1]), p(i + 1, rings[k - 1]), p(i + 1, rings[k])); }
  }),
};
