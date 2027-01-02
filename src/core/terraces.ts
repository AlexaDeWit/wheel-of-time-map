// A city whose hills were cut to its plan: level ground round every crossing of a square grid of streets, a step up or down
// between one crossing and the next, and broad streets that run through the steps on ramps. hills.ts lays it on the land, and
// src/layers/settlements/terraces.ts builds its walls and stairs. Pure. Feet from the middle of town, x east and z south.

/** Feet between two samples of the finest ground, which are at whole multiples of this from the map's corner. */
export const CELL = 46.875;
/** Feet between two streets. Each step lies halfway between them, and falls within one cell. */
export const PITCH = CELL * 8;
/** How long a ramp is, in cells. */
const RAMP = 3;

/** A hill cut square. `at`: the crossing on its top. `top`: how many steps it has. Then how many streets from there each step
 *  down lies, on each side: the last number counts on for the steps that are left. */
export interface Cut { at: number[]; top: number; n: number[]; e: number[]; s: number[]; w: number[] }
export interface Terraces {
  /** Feet of each step. */ step: number;
  /** Every so many streets there is a broad one, with ramps. The rest have stairs. */ broad: number;
  /** South of this crossing the middle street is one long slope: a ramp to what stands there. */ crown: number;
  hills: Cut[];
}

/** How many steps down a hill is, so many streets from its top. */
function down(at: readonly number[], off: number): number {
  let n = 0;
  while (n < at.length && off >= at[n]) n++;
  const each = at.length > 1 ? at[at.length - 1] - at[at.length - 2] : 1;
  return n < at.length ? n : n + Math.floor((off - at[at.length - 1]) / each);
}
/** Streets each way that the grid is worked out for. Beyond, all is level. */
const SPAN = 32;
const grids = new WeakMap<Terraces, Int8Array>();
function gridOf(t: Terraces): Int8Array {
  let g = grids.get(t);
  if (g) return g;
  const n = SPAN * 2 + 1;
  grids.set(t, (g = new Int8Array(n * n)));
  for (const { at: [x, z], top, n: north, e, s, w } of t.hills) for (let j = -SPAN; j <= SPAN; j++) for (let i = -SPAN; i <= SPAN; i++) {
    const k = (j + SPAN) * n + i + SPAN, h = top - Math.max(down(i < x ? w : e, Math.abs(i - x)), down(j < z ? north : s, Math.abs(j - z)));
    if (h > g[k]) g[k] = h;
  }
  return g;
}
/** How many steps up the ground round a crossing lies. */
export function levelAt(t: Terraces, i: number, j: number): number {
  return Math.abs(i) > SPAN || Math.abs(j) > SPAN ? 0 : gridOf(t)[(j + SPAN) * (SPAN * 2 + 1) + i + SPAN];
}
export const isBroad = (t: Terraces, k: number) => k % t.broad === 0;
/** Half the width that a broad street keeps level from side to side, in cells. */
export const halfOf = (k: number) => (k === 0 ? 2 : 1);

/** Feet that the ground at a point has been raised. */
export function terraceFt(t: Terraces, x: number, z: number): number {
  const i = Math.round(x / PITCH), j = Math.round(z / PITCH), u = x - i * PITCH, v = z - j * PITCH, here = levelAt(t, i, j);
  /** Along a broad street: its ramps are cut into the upper side, so that none gets in the way below. */
  const along = (off: number, next: number, slope: boolean) => {
    if (slope) return here + ((next - here) * Math.abs(off)) / PITCH;
    return next < here ? next + Math.min(1, (PITCH / 2 - Math.abs(off) + CELL / 2) / (RAMP * CELL)) : here;
  };
  let h = here;
  if (isBroad(t, i) && Math.abs(u) < halfOf(i) * CELL) h = along(v, levelAt(t, i, j + (v < 0 ? -1 : 1)), i === 0 && z > t.crown * PITCH);
  else if (isBroad(t, j) && Math.abs(v) < halfOf(j) * CELL) h = along(u, levelAt(t, i + (u < 0 ? -1 : 1), j), false);
  return h * t.step;
}
/** Feet from the middle to where the last step ends. */
export function spreadOf(t: Terraces): number {
  let far = 0;
  for (let j = -SPAN; j <= SPAN; j++) for (let i = -SPAN; i <= SPAN; i++) if (levelAt(t, i, j)) far = Math.max(far, Math.hypot(Math.abs(i) + 1, Math.abs(j) + 1) * PITCH);
  return far;
}
/** The nearest place in miles whose streets lie halfway between samples of the ground. */
export const seated = (miles: number) => (Math.round((miles * 6000) / CELL - 0.5) + 0.5) * CELL / 6000;
