// Faces that lie in one plane, look the same way and are not the same colour. The graphics card can't tell which of two such
// faces is in front, so bits of both show, and they swap as the eye moves. Between two parts the shader settles it (firstOf in
// core/shader.ts), and within one part setApart() does, as it is made. See docs/ENGINE.md, "Depth". Plain sums, no graphics card.

/** Feet. What is farther apart stays apart as far as one can see it. */
const GAP = 0.004;
/** Feet that setApart puts between two. */
const APART = 0.02;

/** Sets faces of one model apart where they share a plane: what was modelled later comes out by a quarter of an inch. Depth
 *  tells that much from as far as one can see it. Changes `pos`, and gives it back. */
export function setApart(pos: number[], same: (a: number, b: number) => boolean): number[] {
  const under = new Map<number, number[]>(), n = pos.length / 9;
  const plane = meet(pos, same, (s, t) => { const list = under.get(t); if (list) list.push(s); else under.set(t, [s]); });
  const up = new Map<number, number>();
  for (const t of [...under.keys()].sort((a, b) => a - b)) up.set(t, 1 + Math.max(...under.get(t)!.map((s) => up.get(s) ?? 0)));
  for (const [t, steps] of up) if (t < n) for (let k = 0; k < 9; k++) pos[t * 9 + k] += plane[t * 4 + (k % 3)] * steps * APART;
  return pos;
}

/** Whether two triangles are of one brightness, and of one dye if there are any. Both are given for every corner. */
export const alike = (shade: ArrayLike<number>, dye?: ArrayLike<number>) => (s: number, t: number) => Math.abs(shade[s * 3] - shade[t * 3]) < 0.01 && (!dye || dye[s * 3] === dye[t * 3]);

/** Calls `each` for every two triangles that overlap in one plane and look the same way, the earlier first, with where and how
 *  many square feet. `same` says whether two look alike, and then nobody can see which is in front. Gives the planes of all: a normal and how far out. */
export function meet(pos: ArrayLike<number>, same: (a: number, b: number) => boolean, each: (s: number, t: number, on: { area: number; at: [number, number, number] }) => void): Float64Array {
  const n = pos.length / 9, plane = new Float64Array(n * 4), box = new Float64Array(n * 4), buckets = new Map<string, number[]>();
  for (let t = 0; t < n; t++) {
    const p = t * 9, ax = pos[p + 3] - pos[p], ay = pos[p + 4] - pos[p + 1], az = pos[p + 5] - pos[p + 2], bx = pos[p + 6] - pos[p], by = pos[p + 7] - pos[p + 1], bz = pos[p + 8] - pos[p + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, long = Math.hypot(x, y, z);
    if (long < 0.02) continue; // no wider than a thread
    const nx = x / long, ny = y / long, nz = z / long, d = nx * pos[p] + ny * pos[p + 1] + nz * pos[p + 2];
    plane.set([nx, ny, nz, d], t * 4);
    // Along two lines in the plane, for a quick first look at what may overlap.
    const k = Math.abs(nx) > 0.6 ? 2 : 0, l = Math.abs(ny) > 0.6 ? 2 : 1;
    box.set([Math.min(pos[p + k], pos[p + 3 + k], pos[p + 6 + k]), Math.max(pos[p + k], pos[p + 3 + k], pos[p + 6 + k]), Math.min(pos[p + l], pos[p + 3 + l], pos[p + 6 + l]), Math.max(pos[p + l], pos[p + 3 + l], pos[p + 6 + l])], t * 4);
    // A plane near the edge of its drawer lies in the next one too.
    const both = (v: number, step: number, reach: number) => { const a = Math.round((v - reach) / step), b = Math.round((v + reach) / step); return a === b ? [a] : [a, b]; };
    for (const i of both(nx, 0.05, 0.001)) for (const j of both(ny, 0.05, 0.001)) for (const k of both(nz, 0.05, 0.001)) for (const l of both(d, 2, 0.15)) {
      const key = `${i},${j},${k},${l}`, list = buckets.get(key);
      if (list) list.push(t); else buckets.set(key, [t]);
    }
  }
  const done = new Set<number>();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => box[a * 4] - box[b * 4]);
    for (let i = 0; i < list.length; i++) for (let j = i + 1, a = list[i] * 4; j < list.length && box[list[j] * 4] < box[a + 1] - 0.01; j++) {
      const b = list[j] * 4;
      if (box[b + 2] > box[a + 3] - 0.01 || box[b + 3] < box[a + 2] + 0.01) continue;
      const s = Math.min(list[i], list[j]), t = Math.max(list[i], list[j]), S = s * 4, T = t * 4;
      if (plane[S] * plane[T] + plane[S + 1] * plane[T + 1] + plane[S + 2] * plane[T + 2] < 0.999999 || same(s, t)) continue;
      const on = overlap(pos, s, t, plane, S);
      if (!on || on.area < 0.02) continue;
      const apart = Math.abs(plane[T] * on.at[0] + plane[T + 1] * on.at[1] + plane[T + 2] * on.at[2] - plane[T + 3]);
      if (apart > GAP || done.has(s * n + t)) continue;
      done.add(s * n + t);
      each(s, t, on);
    }
  }
  return plane;
}

/** Where two triangles in one plane overlap: its middle and its size. */
function overlap(pos: ArrayLike<number>, s: number, t: number, plane: Float64Array, S: number): { area: number; at: [number, number, number] } | null {
  const nx = plane[S], ny = plane[S + 1], nz = plane[S + 2], most = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)), drop = most === Math.abs(nx) ? 0 : most === Math.abs(ny) ? 1 : 2, u = drop === 0 ? 1 : 0, v = drop === 2 ? 1 : 2;
  const of = (k: number) => [0, 3, 6].map((c): [number, number] => [pos[k * 9 + c + u], pos[k * 9 + c + v]]), cut = of(t), turn = Math.sign((cut[1][0] - cut[0][0]) * (cut[2][1] - cut[0][1]) - (cut[1][1] - cut[0][1]) * (cut[2][0] - cut[0][0]));
  let poly = of(s);
  for (let e = 0; e < 3 && poly.length; e++) {
    const [ax, ay] = cut[e], [bx, by] = cut[(e + 1) % 3], side = ([x, y]: [number, number]) => turn * ((bx - ax) * (y - ay) - (by - ay) * (x - ax)), out: [number, number][] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if (a * b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    });
    poly = out;
  }
  if (poly.length < 3) return null;
  let area = 0, x = 0, y = 0;
  for (let i = 1; i + 1 < poly.length; i++) {
    const [a, b, c] = [poly[0], poly[i], poly[i + 1]], w = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    area += w; x += (w * (a[0] + b[0] + c[0])) / 3; y += (w * (a[1] + b[1] + c[1])) / 3;
  }
  if (!area) return null;
  const at: [number, number, number] = [0, 0, 0];
  at[u] = x / area; at[v] = y / area; at[drop] = (plane[S + 3] - plane[S + u] * at[u] - plane[S + v] * at[v]) / plane[S + drop];
  return { area: area / most, at };
}
