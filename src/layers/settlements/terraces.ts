// The walls and stairs of a city whose hills were cut to its plan. The ground itself is src/core/terraces.ts. Every step in it
// falls within one row of cells, and a wall as thick as the cell covers that, up to the level of the ground above. A narrow street goes up
// through the wall by a stair, a broad one on a ramp between two walls. Pure, like plan.ts. Feet from the middle of town.
import { Way } from '../../core/ways';
import { CELL, halfOf, isBroad, levelAt, PITCH, terraceFt, type Terraces } from '../../core/terraces';
import { Use, type P2 } from './basics';
import type { Market } from './grown';
import { GRASS, type Mat } from './kits';
import type { Builder, Root, Street } from './plan';

/** Cells each way from the middle, and how far down a wall goes on below the lower ground. */
const FAR = 30 * 8, FOOT = 4;
/** Feet of a slope in one cell from which it gets a wall, and of its rail over the ground above. */
const STEEP = 5, RAIL = 0.6;
/** Feet: a way behind the houses. */
const ALLEY = 11;
/** Feet across: the middle streets, the broad ones and the rest. */
const WIDE = (t: Terraces, k: number) => (k === 0 ? 110 : isBroad(t, k) ? 46 : 26);

/** Feet of ground to a house, as much as a terrace's wall behind it leaves. */
const deepOf = (t: Terraces, k: number) => (PITCH - WIDE(t, k) - CELL) / 2 - 6;

/** The streets of the grid as far as the walls, each with its houses as deep as the terraces leave room for. */
export function terracedStreets(t: Terraces, half: number): Street[] {
  const n = Math.floor(half / PITCH), out: Street[] = [];
  for (let k = -n; k <= n; k++) {
    const at = k * PITCH, width = WIDE(t, k), deep = deepOf(t, k);
    out.push({ pts: [[at, -half], [at, half]], width, canal: false, deep }, { pts: [[-half, at], [half, at]], width, canal: false, deep });
  }
  return out;
}

/** Its markets: whole blocks of level ground, one near the middle of each quarter of the city and farther out on each side. `free` says if a block is. */
export function* terracedMarkets(t: Terraces, half: number, free: (x: number, z: number, wide: number) => boolean): Generator<Market> {
  const n = Math.floor(half / PITCH), a = Math.round(n * 0.38), b = Math.round(n * 0.7), had = new Set<string>();
  const level = (i: number, j: number) => { const h = levelAt(t, i, j); return [[1, 0], [0, 1], [1, 1]].every(([p, q]) => levelAt(t, i + p, j + q) === h); };
  for (const [u, v] of [[a, a], [-a - 1, a], [a, -a - 1], [-a - 1, -a - 1], [b, 0], [-b - 1, 0], [0, b], [0, -b - 1]]) {
    const near = Array.from({ length: 121 }, (_, k): P2 => [u + (k % 11) - 5, v + Math.floor(k / 11) - 5]).sort((p, q) => Math.hypot(p[0] - u, p[1] - v) - Math.hypot(q[0] - u, q[1] - v));
    const at = near.find(([i, j]) => !had.has(`${i}/${j}`) && level(i, j) && free((i + 0.5) * PITCH, (j + 0.5) * PITCH, PITCH - 48));
    if (!at) continue;
    had.add(at.join('/'));
    const from = (k: number) => k * PITCH + WIDE(t, k) / 2 + 4, to = (k: number) => (k + 1) * PITCH - WIDE(t, k + 1) / 2 - 4, [i, j] = at;
    yield { ring: [[from(i), from(j)], [to(i), from(j)], [to(i), to(j)], [from(i), to(j)]], turn: 0, chief: false, exact: true };
  }
}

/** Ground for houses along a street, with its front at the street. */
export interface Front { x: number; z: number; turn: number; w: number; d: number; street: number }
/** All of it, for each level in turn: from the corner to the next wall, or halfway to the next crossing. The wider street has the corner. */
export function* fronts(t: Terraces, half: number): Generator<Front, void> {
  const n = Math.floor(half / PITCH), deep = (k: number) => deepOf(t, k);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const south of [true, false]) { // the street that runs south, and the one that runs east
    const own = south ? i : j, other = south ? j : i, wide = WIDE(t, own), cross = WIDE(t, other), corner = wide > cross || (wide === cross && south), here = levelAt(t, i, j);
    for (const way of [-1, 1]) for (const side of [-1, 1]) {
      const next = south ? levelAt(t, i, j + way) : levelAt(t, i + way, j), ramp = next < here && isBroad(t, own);
      const from = cross / 2 + 4 + (corner ? 0 : deep(other) + 3), to = PITCH / 2 - (next !== here ? CELL / 2 + 1 : south ? 1 : ALLEY / 2 + 2), d = deep(own);
      /** The middle street is one slope from block to block, so no house there stands right at it. */
      const slope = south && i === 0 && next !== here && (j > t.crown || (j === t.crown && way > 0));
      /** Beside a ramp the houses are up on the terrace, behind its wall. */
      const past = PITCH / 2 - CELL * 2.5, back = (halfOf(own) + 0.5) * CELL + 2 - wide / 2, runs = slope ? [[from, to, back]] : !ramp ? [[from, to, 4]] : [[from, past, 4], [Math.max(from, past), to, back]];
      for (const [a, c, set] of runs) {
        const w = c - a, room = d + 4 - set;
        if (w < 22 || room < 34) continue;
        const u = (way * (a + c)) / 2, v = side * (wide / 2 + set + room / 2), [x, z] = south ? [i * PITCH + v, j * PITCH + u] : [i * PITCH + u, j * PITCH + v];
        yield { x, z, turn: south ? (side * Math.PI) / 2 : side > 0 ? Math.PI : 0, w, d: room, street: wide };
      }
    }
  }
}

/** Builds them, and keeps houses off. Before anything else has its ground. */
export function* faceTerraces(b: Builder, t: Terraces, half: number, mat: Mat, shade: number): Generator<void, void> {
  const n = FAR * 2 + 1, ft = new Float32Array((n + 1) * (n + 1));
  // Sample (i, j) is the corner between cell (i - 1, j - 1) and cell (i, j). A cell's own number counts from -FAR.
  for (let j = 0; j <= n; j++) { if (j % 40 === 0) yield; for (let i = 0; i <= n; i++) ft[j * (n + 1) + i] = terraceFt(t, (i - FAR - 0.5) * CELL, (j - FAR - 0.5) * CELL); }
  const at = (i: number, j: number) => ft[j * (n + 1) + i], top = new Float32Array(n * n).fill(-1);
  const edge = (k: number) => ((k - FAR) % 8 + 8) % 8 === 4, street = (k: number) => (k - FAR) / 8;
  const broad = (k: number) => { const s = Math.round((k - FAR) / 8); return isBroad(t, s) && Math.abs(k - FAR - s * 8) < halfOf(s); };
  for (let j = 0; j < n; j++) { if (j % 40 === 0) yield; for (let i = 0; i < n; i++) {
    const all = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], hi = Math.max(...all), lo = Math.min(...all);
    if (hi - lo < 0.01 || broad(i) || broad(j)) continue;
    const x = (i - FAR) * CELL, z = (j - FAR) * CELL;
    if (Math.max(Math.abs(x), Math.abs(z)) > half) continue;
    b.ground.take(x, z, CELL, CELL, 0);
    if (edge(i) && Number.isInteger(street(j)) || edge(j) && Number.isInteger(street(i))) { // a narrow street
      const along = edge(i), up = along ? at(i + 1, j) - at(i, j) : at(i, j + 1) - at(i, j);
      const root: Root = along ? { x: x + (Math.sign(up) * CELL) / 2, z } : { x, z: z + (Math.sign(up) * CELL) / 2 }, turn = along ? (up > 0 ? Math.PI / 2 : -Math.PI / 2) : up > 0 ? Math.PI : 0;
      b.parts.push({ shape: 'cairhien:street-stair' as never, mat, use: Use.Mark, x, z, turn, w: CELL, h: t.step, d: CELL, up: -t.step, shade, order: 0, seen: CELL, root });
      continue;
    }
    if (hi - lo > STEEP) top[j * n + i] = hi;
  } }
  // Rows of cells with the same ground above make one length of wall.
  const same = (i: number, j: number, hi: number) => i < n && j < n && Math.abs(top[j * n + i] - hi) < 0.01;
  for (let j = 0; j < n; j++) { if (j % 40 === 0) yield; for (let i = 0; i < n; i++) {
    const hi = top[j * n + i];
    if (hi < 0) continue;
    let w = 1, d = 1;
    while (same(i + w, j, hi)) w++;
    while (same(i, j + d, hi)) d++;
    if (w >= d) d = 1; else w = 1;
    let lo = hi, root: Root = { x: 0, z: 0 };
    const low = { n: 0, s: 0, w: 0, e: 0 }; // feet down on each side, added up
    for (let q = 0; q <= d; q++) for (let p = 0; p <= w; p++) {
      const h = at(i + p, j + q), fall = hi - h;
      lo = Math.min(lo, h);
      if (fall < 0.01) root = { x: (i + p - FAR - 0.5) * CELL, z: (j + q - FAR - 0.5) * CELL };
      if (q === 0) low.n += fall / (w + 1); if (q === d) low.s += fall / (w + 1); if (p === 0) low.w += fall / (d + 1); if (p === w) low.e += fall / (d + 1);
      if (p < w && q < d) top[(j + q) * n + i + p] = -1;
    }
    wall(b, { x: (i - FAR + (w - 1) / 2) * CELL, z: (j - FAR + (d - 1) / 2) * CELL, w: w * CELL, d: d * CELL, high: hi - lo, step: t.step, root, mat, shade, low });
  } }
}

interface Length { x: number; z: number; w: number; d: number; high: number; step: number; root: Root; mat: Mat; shade: number; low: Record<'n' | 's' | 'w' | 'e', number> }
function wall(b: Builder, { x, z, w, d, high, step, root, mat, shade, low }: Length) {
  const put = (shape: string, m: Mat, px: number, pz: number, turn: number, pw: number, ph: number, pd: number, up: number, tone: number, seen: number) => {
    const part = { shape: shape as never, mat: m, use: seen && seen < 40 ? Use.Wall : Use.Mark, x: px, z: pz, turn, w: pw, h: ph, d: pd, up, shade: tone, order: 0, seen: seen || undefined, root };
    (part.use === Use.Wall ? b.details : b.parts).push(part);
  };
  put('block', mat, x, z, 0, w, high + FOOT + RAIL, d, -high - FOOT, shade, 60);
  // A garden on top: grass inside the rail, and here and there a tree.
  if (Math.max(w, d) > CELL * 2.5) {
    put('block', GRASS, x, z, 0, w - 7, 1.2, d - 7, 0, 1, 50);
    const long = Math.max(w, d) - 40, row = b.rng() < 0.5 ? Math.round(long / b.between(62, 90)) : 0, kind = row ? 'fruit' : 'wild';
    for (let k = 0; k < row; k++) {
      const u = ((k + 0.5) / row - 0.5) * long;
      b.tree(Use.Field, x + (w > d ? u : 0), z + (w > d ? 0 : u), 34, kind);
      const tree = b.parts.at(-1)!;
      tree.root = root; tree.up = 1;
    }
  }
  // Its courses, on the sides that look down.
  for (const [side, turn] of [['s', 0], ['n', Math.PI], ['e', -Math.PI / 2], ['w', Math.PI / 2]] as const) {
    if (low[side] < STEEP) continue;
    const long = side === 's' || side === 'n' ? w : d, out = (side === 's' || side === 'n' ? d : w) / 2, n = Math.max(1, Math.round(long / 110));
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n - 0.5) * long;
      put('cairhien:terrace-face', mat, x + u * Math.cos(turn) - out * Math.sin(turn), z + u * Math.sin(turn) + out * Math.cos(turn), turn, long / n, step + RAIL, 2.4, -step, shade, 16);
    }
  }
}

/** A way behind the houses, halfway between two streets, wherever the ground there is level. After the great buildings, as it ends at them. */
export function* alleys(b: Builder, t: Terraces, half: number): Generator<void, void> {
  const n = Math.floor(half / PITCH);
  for (let i = -n; i < n; i++) {
    yield;
    const x = (i + 0.5) * PITCH;
    let run: P2[] = [];
    const end = () => { if (run.length > 1) b.lane(run, ALLEY, Way.Dirt); run = []; };
    for (let j = -n; j < n; j++) {
      const level = levelAt(t, i, j), z = (j + 0.5) * PITCH;
      if ([[i + 1, j], [i, j + 1], [i + 1, j + 1]].some(([p, q]) => levelAt(t, p, q) !== level) || !b.ground.free(x, z, ALLEY, PITCH - 40, 0) || [-0.5, 0, 0.5].some((k) => b.set.blocked(x, z + k * PITCH))) { end(); continue; }
      b.ground.take(x, z, ALLEY + 3, PITCH, 0);
      if (!run.length) run.push([x, j * PITCH]);
      run.push([x, (j + 1) * PITCH]);
    }
    end();
  }
}
