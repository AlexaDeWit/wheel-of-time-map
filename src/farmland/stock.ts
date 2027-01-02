// What people put in their fields: a length of hedge, dry-stone wall or split-rail fence, and a cock of hay.
// The beasts are in src/layers/animals.
// Cut from cloth like the trees (src/trees/sheets.ts): each level starts out as exactly the one before it. All run or look along +x, and z is south.
import { HERBS, leaf } from '../trees/herbs';
import { add, chance, Cloth, TAU, unit, type Level, type Packed, type V } from '../trees/sheets';
import { DYES, LEVEL, SPECIES } from '../trees/species';

export const STOCK = ['hedge', 'wall', 'rail', 'haycock'] as const;
export type Stock = (typeof STOCK)[number];
/** Length and height in feet. */
const SIZE: Record<Stock, readonly [long: number, tall: number]> = { hedge: [12, 5.4], wall: [12, 4], rail: [12, 4.2], haycock: [7.5, 5.6] };
export const sizeOfStock = (k: Stock) => SIZE[k];

/** A flat piece of four corners, cut into `n` by `m` near by, each part a little out of line and with a tone of its own. */
function face(c: Cloth, [a, b, d, e]: readonly [V, V, V, V], out: V, n: number, m: number, tone: number, rough: number, seed: number, accent = false) {
  const at = (u: number, v: number): V => { const p = add(a, add(b, a, -1), u), q = add(e, add(d, e, -1), u); return add(p, add(q, p, -1), v); };
  if (c.level === 0) { const s: [V, V, V][] = [[a, b, d], [a, d, e]]; for (const t of s) c.sheet(t, t, out, tone, tone, accent, true); return; }
  for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) {
    const shift = (q: number, r: number) => (q > 0 && q < n ? q + (r % 2 ? 0.28 : -0.22) + 0.3 * (chance(q + seed, r) - 0.5) : q), own = tone * (1 + 1.5 * rough * (chance(i * 13 + seed, k + 5) - 0.5));
    const flat: V[] = [at(shift(i, k) / n, k / m), at(shift(i + 1, k) / n, k / m), at(shift(i + 1, k) / n, (k + 1) / m), at(shift(i, k) / n, (k + 1) / m)];
    const near = flat.map((p, q) => add(p, out, rough * 0.28 * (chance(i * 7 + seed, k * 5 + q) - 0.35)));
    for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) c.sheet([near[x], near[y], near[z]], c.level === 1 ? [flat[x], flat[y], flat[z]] : [near[x], near[y], near[z]], out, own, c.level === 1 ? tone : own, accent, true);
  }
}
/** A board or pole from one end to the other, as its two sides and its top. */
function pole(c: Cloth, a: V, b: V, half: number, high: number, tone: number) {
  const up: V = [0, high, 0], way = unit(add(b, a, -1)), side = unit([-way[2], 0, way[0]]);
  for (const s of [-1, 1]) { const p = add(a, side, half * s), q = add(b, side, half * s); face(c, [p, q, add(q, up), add(p, up)], [side[0] * s, 0, side[2] * s], 1, 1, tone * (s > 0 ? 1 : 0.9), 0, 1); }
  face(c, [add(add(a, side, -half), up), add(add(b, side, -half), up), add(add(b, side, half), up), add(add(a, side, half), up)], [0, 1, 0], 1, 1, tone * 1.15, 0, 1);
}
function hedge(c: Cloth) {
  const long = 6.3, foot = 1.7, top = 1.15, tall = 4.7;
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x0 = -long + (k * long) / 2, x1 = x0 + long / 2, high = (x: number) => tall * (0.94 + 0.08 * Math.sin((x * TAU) / 12));
    face(c, [[x0, -0.5, s * foot], [x1, -0.5, s * foot], [x1, high(x1), s * top], [x0, high(x0), s * top]], unit([0, 0.3, s]), 1, 1, 0.72 + 0.05 * (k % 2), 0, 3);
    if (s > 0) face(c, [[x0, high(x0), -top], [x1, high(x1), -top], [x1, high(x1), top], [x0, high(x0), top]], [0, 1, 0], 1, 1, 0.96, 0, 3);
  }
  const each = 84;
  for (let i = 0; i < each; i++) {
    const s = i % 2 ? 1 : -1, x = -long + 0.3 + ((i + 0.5) / each) * (2 * long - 0.6), up = chance(i, 51), over = up > 0.72, z = over ? (chance(i, 52) - 0.5) * 2 * top : s * (foot + (top - foot) * up * 1.3 + 0.12), y = over ? tall + 0.35 : 0.9 + up * 1.3 * (tall - 0.7);
    const out = unit(over ? [0, 1, z * 0.3] : [0, 0.35, s]), lean = (chance(i, 53) - 0.5) * 0.9;
    leaf(c, [x, y, z], over ? unit([lean, 0.2, s]) : unit([lean, -0.8, s * 0.35]), unit([1, 0, lean * s]), out, 1.15 * (0.8 + 0.4 * chance(i, 54)), 0.62, (0.82 + 0.24 * up) * (0.88 + 0.24 * chance(i, 55)), i);
  }
}
function wall(c: Cloth) {
  const long = 6.05, foot = 1.35, top = 0.85, tall = 3.7;
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) face(c, [[(k - 1) * long, -0.6, s * foot], [k * long, -0.6, s * foot], [k * long, tall, s * top], [(k - 1) * long, tall, s * top]], unit([0, 0.14, s]), 5, 6, 0.9, 0.42, 20 + k * 7 + s);
  for (let k = 0; k < 2; k++) face(c, [[(k - 1) * long, tall, -top], [k * long, tall, -top], [k * long, tall, top], [(k - 1) * long, tall, top]], [0, 1, 0], 5, 1, 1.12, 0.22, 60 + k);
  for (const s of [-1, 1]) face(c, [[s * long, -0.6, -foot], [s * long, -0.6, foot], [s * long, tall, top], [s * long, tall, -top]], [s, 0, 0], 1, 1, 0.8, 0, 2);
}
function rail(c: Cloth) {
  for (const x of [-5.9, 0.1]) { pole(c, [x, -0.6, 0], [x + 0.42, -0.6, 0], 0.24, 4.7, 0.84); }
  for (let k = 0; k < 3; k++) for (let h = 0; h < 2; h++) { const y = 0.95 + k * 1.15, x = -6 + h * 6; pole(c, [x - 0.3, y + 0.16 * (chance(k, h) - 0.5), 0.2], [x + 6.3, y + 0.34 * (chance(k, h + 4) - 0.5), 0.2], 0.1, 0.38, 0.95 + 0.12 * chance(k, h + 9)); }
}
/** A length of fence or a haycock at one level, one unit long and tall. */
export function cutStock(k: Stock, level: Level): Packed {
  const c = new Cloth(level);
  if (k === 'hedge') hedge(c);
  else if (k === 'wall') wall(c);
  else if (k === 'rail') rail(c);
  else if (k === 'haycock') {
    const rows = [[0, 3], [0.18, 3.55], [0.45, 2.9], [0.75, 1.7], [0.94, 0.6], [1, 0]] as const, wide = (v: number) => { let i = 1; while (i < 5 && rows[i][0] < v) i++; const [a, p] = rows[i - 1], [b, q] = rows[i]; return p + ((q - p) * (v - a)) / (b - a); };
    c.lay({
      at: (u, v, l) => { const a = u * TAU, r = wide(v) * (1 + (l ? 0.07 * Math.sin(u * TAU * 7 + v * 5) : 0)); return [r * Math.cos(a), v * 5.7 - 0.2, r * Math.sin(a)]; },
      out: (u, v) => unit([Math.cos(u * TAU), 0.25 + v, Math.sin(u * TAU)]), tone: (u, v, l) => 0.8 + 0.3 * v + (l ? 0.16 * (chance(Math.floor(u * 30), Math.floor(v * 9)) - 0.5) : 0),
    }, 9, rows.map((r) => r[0]));
  }
  return c.pack(SIZE[k], (SPECIES.length + HERBS.length + STOCK.indexOf(k)) * DYES + level * LEVEL);
}
