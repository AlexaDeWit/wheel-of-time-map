// A vault on rows of columns, with a dome over the open floor in the middle: for halls such as the Heart of the Stone.
// Feet, counted from the middle of the hall, and from where the vault springs upwards. Pure, so that what one sees and what one may bump
// into come from the same numbers.

/** The columns stand at odd multiples of half a `bay`, both ways, and the hall ends half a bay beyond the last of them. */
export interface Groins {
  bay: number;
  /** How high each bay rises. Half a bay makes its arches round. */
  high: number;
  /** In the middle a dome on four curved triangles: half the width of what it stands over, which ends at a line of columns. Its round wall is `drum` high, and the dome itself `dome`. */
  open: number; drum: number; dome: number;
}
type P3 = [number, number, number];
/** The top of the whole. */
export const groinsRise = (g: Groins) => g.open + g.drum + g.dome;
const arch = (g: Groins, t: number) => g.high * Math.sqrt(Math.max(0, 1 - ((2 * t) / g.bay) ** 2));
const off = (g: Groins, u: number) => u - g.bay * Math.round(u / g.bay);
/** How high it is at a point. */
export function groinAt(g: Groins, u: number, v: number): number {
  if (Math.abs(u) < g.open && Math.abs(v) < g.open) {
    const r = Math.hypot(u, v);
    return r < g.open ? g.open + g.drum + g.dome * Math.sqrt(1 - (r / g.open) ** 2) : Math.sqrt(Math.max(0, 2 * g.open ** 2 - r * r));
  }
  return Math.max(arch(g, off(g, u)), arch(g, off(g, v)));
}

/** One flat piece: its corners anticlockwise as seen from inside, the way each faces, and how bright it is. */
export interface Piece { at: P3[]; out: P3[]; tone: number; /** Of the wall, not of the vault. */ wall?: boolean }
const unit = ([x, y, z]: P3): P3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const turnedTo = (p: Piece): Piece => { // makes its corners run the right way
  const [a, b, c] = p.at, n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], o = p.out[0];
  return n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? { ...p, at: [...p.at].reverse(), out: [...p.out].reverse() } : p;
};
/** All of it, for a hall `half` wide from its middle to each wall. */
export function* groinPieces(g: Groins, half: number): Generator<Piece> {
  const b = g.bay / 2, n = 10, rows = 64, side = Array.from({ length: n + 1 }, (_, i) => -b * Math.cos((i / n) * Math.PI)), first = Math.round((b - half) / g.bay), { open } = g;
  const mids = Array.from({ length: 1 - 2 * first }, (_, i) => (first + i) * g.bay);
  // The bays: in each, two round vaults that cross.
  for (const cu of mids) for (const cv of mids) {
    if (Math.abs(cu) < open && Math.abs(cv) < open) continue;
    for (const swap of [false, true]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const p = (t: number, w: number): P3 => { const [u, v] = swap ? [w, t] : [t, w]; return [cu + u, arch(g, t), cv + v]; };
      const o = (t: number): P3 => { const d = unit([t / b ** 2, arch(g, t) / g.high ** 2, 0]); return swap ? [0, -d[1], -d[0]] : [-d[0], -d[1], 0]; };
      const [t0, t1] = [side[i], side[i + 1]];
      const at = [p(t0, s * Math.abs(t0)), p(t1, s * Math.abs(t1)), p(t1, s * b), p(t0, s * b)], out = [o(t0), o(t1), o(t1), o(t0)];
      // At the ends the piece is a triangle, as the corner lies on the column.
      const keep = [0, 1, 2, 3].filter((k) => k < 2 || Math.abs(at[k][0] - at[3 - k][0]) + Math.abs(at[k][2] - at[3 - k][2]) > 1e-6);
      yield turnedTo({ at: keep.map((k) => at[k]), out: keep.map((k) => out[k]), tone: 0.97 + 0.05 * ((i + (swap ? 1 : 0)) % 2) });
    }
  }
  // The walls of the hall go up into its last bays.
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const c of mids) for (let i = 0; i < n; i++) {
    const p = (t: number, y: number): P3 => (sx ? [sx * half, y, c + t] : [c + t, y, sz * half]), [t0, t1] = [side[i], side[i + 1]], ns: P3 = [-sx, 0, -sz];
    const at = [p(t0, 0), p(t1, 0), ...(i < n - 1 ? [p(t1, arch(g, t1))] : []), ...(i ? [p(t0, arch(g, t0))] : [])];
    yield turnedTo({ at, out: at.map(() => ns), tone: 1, wall: true });
  }
  if (!open) return;
  // Under the dome: four walls over the arches, which end in a great half circle.
  const great = (v: number) => Math.sqrt(Math.max(0, open * open - v * v));
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const c of mids) if (Math.abs(c) < open) for (let i = 0; i < n; i++) {
    const t0 = c + side[i], t1 = c + side[i + 1], p = (t: number, y: number): P3 => (sx ? [sx * open, y, t] : [t, y, sz * open]), ns: P3 = [-sx, 0, -sz], lows = [arch(g, side[i]), arch(g, side[i + 1])], tops = [great(t0), great(t1)];
    for (let k = 0; k < 4; k++) {
      const y = (j: number, f: number) => lows[j] + (tops[j] - lows[j]) * f, at = [p(t0, y(0, k / 4)), p(t1, y(1, k / 4)), p(t1, y(1, (k + 1) / 4)), p(t0, y(0, (k + 1) / 4))].filter((q, j, l) => { const m = l[(j + 3) % 4]; return Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) > 1e-4; });
      if (at.length > 2) yield turnedTo({ at, out: at.map(() => ns), tone: k === 3 ? 1.06 : 0.98, wall: true });
    }
  }
  // The four triangles that lead from the square to the ring, the round wall, and the dome.
  const ang = (i: number) => (i / rows) * 2 * Math.PI, edge = (a: number) => open / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  const ring = (a: number, r: number, y: number): P3 => [r * Math.cos(a), y, r * Math.sin(a)];
  const strip = function* (steps: number, point: (a: number, k: number) => P3, face: (p: P3) => P3, tone: (i: number, k: number) => number): Generator<Piece> {
    for (let i = 0; i < rows; i++) for (let k = 0; k < steps; k++) {
      const at = [point(ang(i), k), point(ang(i + 1), k), point(ang(i + 1), k + 1), point(ang(i), k + 1)].filter((q, j, l) => { const m = l[(j + 3) % 4]; return Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) > 1e-4; });
      if (at.length > 2) yield turnedTo({ at, out: at.map(face), tone: tone(i, k) });
    }
  };
  yield* strip(3, (a, k) => { const r = edge(a) + (open - edge(a)) * (k / 3); return ring(a, r, Math.sqrt(Math.max(0, 2 * open * open - r * r))); }, ([x, y, z]) => unit([-x, -y, -z]), () => 1);
  yield* strip(4, (a, k) => ring(a, open, open + g.drum * [0, 0.16, 0.24, 0.86, 1][k]), ([x, , z]) => unit([-x, 0, -z]), (i, k) => [1.14, 0.66, 0.96 + 0.1 * (i % 2), 1.14][k]);
  const steps = 10;
  yield* strip(steps, (a, k) => { const t = ((k / steps) * Math.PI) / 2; return ring(a, open * Math.cos(t), open + g.drum + g.dome * Math.sin(t)); }, ([x, y, z]) => unit([-x / open ** 2, -(y - open - g.drum) / g.dome ** 2, -z / open ** 2]), (i, k) => (i % 8 === 0 && k < steps - 1 ? 1.14 : 0.97 + (k % 3 === 2 ? -0.07 : 0)));
}
