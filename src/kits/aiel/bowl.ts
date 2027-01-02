// Alcair Dal close up: the end of the bowl where the wall curls over like a wave, the deep ledge beneath it from which the
// chiefs speak (TSR 34, 57), and the tents of the fair, low and without walls. The ground round it is src/core/reshape/alcair-dal.ts.
import type { Building, Forms, Raise } from '../format';
import { chance, type Model, type V } from '../model';
import { ROCK, tone } from './mats';

/** The wall of the far end: how far its foot is from the middle of the bowl, and how high it goes. */
export const FOOT = 216, HIGH = 176;
/** The ledge: feet from the middle of the bowl to its front, how deep and broad it is, and how high over the floor. A rider steps
 *  from the saddle straight onto it. */
export const LEDGE = { front: 158, deep: 62, wide: 112, ft: 4.6 } as const;
const GRAY = tone(ROCK), BACK = -112;

/** How far the face of the wall hangs out over its foot, by height 0 to 1: hollow below, and thrown forward above. */
const CURVE: readonly (readonly [t: number, out: number])[] = [[0, 6], [0.14, -5], [0.34, -12], [0.52, -6], [0.66, 9], [0.78, 29], [0.88, 48], [0.95, 57], [1, 50]];
const out = (t: number): number => { for (let i = 1; i < CURVE.length; i++) { const [a, p] = CURVE[i - 1], [b, q] = CURVE[i]; if (t <= b) return p + ((q - p) * (t - a)) / (b - a); } return CURVE.at(-1)![1]; };
/** A stretch of that wall in beds of rock, each standing out a little more than the one below. `over` is how much of the curl it has. */
function curl(m: Model, over: number, rich: boolean) {
  const rows = rich ? 15 : 8, cols = rich ? 3 : 1, W = 34;
  for (let j = 0; j < rows; j++) {
    const y0 = j ? (j / rows) * HIGH : -6, y1 = ((j + 1) / rows) * HIGH, face = out((j + 0.5) / rows);
    for (let i = 0; i < cols; i++) {
      const z = face * (face > 0 ? over : 0.4 + 0.6 * over) - (1 - over) * 34 * ((j + 0.5) / rows) + (rich ? 5 * (chance(i + j * 7, 611) - 0.5) : 0), x = -W / 2 + (i * W) / cols;
      m.at(0.9 + 0.17 * chance(j, 612) + (rich ? 0.06 * chance(i + j * 3, 613) : 0.03)).box(x, y0, BACK, x + W / cols, y1, z);
    }
  }
}
const wall = (over: number) => ({ size: [34, HIGH, 170], stretch: [1.4, 1.5, 1.3], fine: (m: Model) => curl(m, over, true), plain: (m: Model) => curl(m, over, false) }) as const;

/** A cloth over low poles, open all round: one stoops to get under it. */
function low(m: Model, rich: boolean) {
  const nx = rich ? 8 : 4, nz = rich ? 6 : 2, p = (i: number, j: number): V => { const u = (i / nx) * 2 - 1, v = (j / nz) * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)); return [u * 9, 4.9 - 2.5 * e ** 1.6 - (rich ? 0.18 * Math.abs(Math.sin(i * 1.9 + j * 2.3)) : 0.08), v * 7.5]; };
  m.lined((o) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.at(rich ? 0.92 + 0.13 * chance(i, j + 614) : 0.98).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); }, 0.45);
  for (const [x, z, y] of [[-8.8, -7.3, 2.3], [8.8, -7.3, 2.3], [-8.8, 7.3, 2.3], [8.8, 7.3, 2.3], [0, 0, 4.8], ...(rich ? [[0, 7.3, 2.3], [0, -7.3, 2.3]] : [])]) m.at(0.5).beam([x, -0.5, z], [x, y, z], 0.2, 0.2, false);
}

export const bowl: Forms = {
  'rock-curl': wall(1), 'rock-curl-half': wall(0.55), 'rock-curl-end': wall(0.08),
  'speaking-ledge': {
    size: [LEDGE.wide, LEDGE.ft, LEDGE.deep], stretch: 1.3,
    fine: (m) => { const n = 14; for (let i = 0; i < n; i++) { const x = -LEDGE.wide / 2 + (i * LEDGE.wide) / n, bow = 9 * ((2 * (i + 0.5)) / n - 1) ** 2, z = LEDGE.deep / 2 - bow - 1.6 * chance(i, 615); m.at(0.95 + 0.12 * chance(i, 616)).box(x, -2, -LEDGE.deep / 2, x + LEDGE.wide / n, LEDGE.ft, z).at(0.86).box(x + 0.4, -2, z, x + LEDGE.wide / n - 0.4, 1.2 + 1.3 * chance(i, 617), z + 1.4); } },
    plain: (m) => { const n = 4; for (let i = 0; i < n; i++) { const x = -LEDGE.wide / 2 + (i * LEDGE.wide) / n; m.at(1).box(x, -2, -LEDGE.deep / 2, x + LEDGE.wide / n, LEDGE.ft, LEDGE.deep / 2 - 1 - 9 * ((2 * (i + 0.5)) / n - 1) ** 2); } },
  },
  'tent-open': { size: [18, 4.9, 15], stretch: 1.6, fine: (m) => low(m, true), plain: (m) => low(m, false) },
};

/** The whole far end, round a bowl whose middle is at 0, 0. */
export function farWall(b: Raise) {
  // Broad slabs in the middle, and narrower ones where the wall comes down to the slopes at its ends, each a little lower.
  for (let a = -1.14; a < 1.16; a += Math.abs(a) < 0.5 ? 0.103 : 0.05) {
    const far = Math.abs(a), end = Math.max(0, far - 0.52) / 0.62, kind = far < 0.72 ? 'rock-curl' : far < 0.94 ? 'rock-curl-half' : 'rock-curl-end', r = FOOT + (end ? 13 : 5) * (b.rng() - 0.5) + 34 * Math.max(0, far - 0.8);
    b.from(r * Math.sin(a), 0, -r * Math.cos(a), a + (end ? 0.16 * (b.rng() - 0.5) : 0)).put(kind, ROCK, 0, 0, 0, { size: [(end ? 20 : 34) * (1.02 + 0.2 * b.rng()), HIGH * (1 - 0.9 * end ** 1.25) * (0.9 + 0.2 * b.rng()), undefined], seen: 0, shade: 0.82 * GRAY * (0.93 + 0.14 * b.rng()) });
  }
  b.put('speaking-ledge', ROCK, 0, 0, -LEDGE.front - LEDGE.deep / 2, { seen: 0, shade: GRAY * 1.08 });
  for (const [x, z, s, t] of [[-66, -182, 0.9, 0.4], [70, -178, 1.1, 2], [-88, -160, 0.6, 1.1], [93, -150, 0.5, 3]]) b.apart(x, z, t).put('boulder', ROCK, 0, 0, 0, { size: [12 * s, 6 * s, 9 * s], seen: 0, shade: GRAY });
}

const src = [{ book: 'TSR', ch: 57 }], why = 'The book gives no measures.';
export const speaking: Building = {
  id: 'alcair-dal-ledge', name: 'The ledge of Alcair Dal', place: 'alcair-dal', ground: [680, 720], sign: null,
  says: [
    { what: 'At the far end of a round canyon the gray wall curls over like a wave about to break.', basis: 'book', src },
    { what: 'A deep ledge lies beneath it, which a rider can step onto from the saddle. What is said there is heard all round the bowl.', basis: 'book', src: [{ book: 'TSR', ch: 34 }, ...src] },
    { what: 'How high the wall is and how broad the ledge.', basis: 'guess', why },
  ],
  build: farWall,
};
