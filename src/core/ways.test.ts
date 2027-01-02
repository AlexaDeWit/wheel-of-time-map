import { expect, it } from 'vitest';
import { AHEAD, asField, BEDDED, codeOf, COURSES, Cut, emptied, fill, greenOf, growsIn, HOLE, isBedded, MADE, MOST, N, paving, PIT, plotsOf, Rim, rounded, SHAPE, SWEPT, thinned, TOLD, Way, WINDOWS, type Sheet } from './ways';

const [NEAR, FAR] = WINDOWS, LAP = 21_900;
const filled = (sheets: Sheet[], corner: [number, number], window: typeof NEAR | typeof FAR = NEAR) => { const out = emptied(window); for (const s = fill(out, corner, window, sheets, LAP); !s.next().done;); return out; };
/** The shapes listed in the cell at a point in feet from the window's corner. */
const at = (w: ReturnType<typeof filled>, x: number, z: number, cell: number = NEAR.cell) => { const c = Math.floor(z / cell) * N + Math.floor(x / cell); return Array.from(w.lists.subarray(w.lists[c * 2], w.lists[c * 2] + w.lists[c * 2 + 1]), (i) => i * MADE); };
const sheet = (pos: [number, number], ...shapes: number[][]): Sheet => ({ pos, reach: 5, shapes: new Float32Array(shapes.flat()) });

it('lists a way in every cell it touches, in the order they lie', () => {
  const w = filled([sheet([101, 199], [-2000, 0, 2000, 0, 15, codeOf(Way.Dirt)], [0, 0, 300, 0, 900, codeOf(Way.Grass)])], [100, 200]);
  for (let x = 4000; x <= 8000; x += 100) { const here = at(w, x, 6000); expect(w.shapes[here.at(-1)! + 5]).toBe(Way.Dirt); }
  expect(at(w, 6000, 6000).map((o) => w.shapes[o + 5])).toEqual([Way.Grass, Way.Dirt]);
  expect(at(w, 6000, 9000)).toEqual([]);
  expect([...w.shapes.slice(at(w, 6000, 6000)[1], at(w, 6000, 6000)[1] + 4)].map((v) => Math.round(v * 6000))).toEqual([4000, 6000, 8000, 6000]);
});
it('digs a hole through everything that lies there, also in the far window', () => {
  const both = [sheet([101, 199], [-2000, 0, 2000, 0, 75, PIT], [0, 0, 300, 0, 900, codeOf(Way.Paved, { over: true })])];
  for (const [w, cell] of [[filled(both, [100, 200]), NEAR.cell], [filled(both, [100, 200], FAR), FAR.cell]] as const) expect(at(w, 6000, 6000, cell).map((o) => w.shapes[o + 5])).toEqual([Way.Paved, HOLE]);
});
it('finds ways on the other side of the seam', () => {
  const w = filled([sheet([-10_949.5, 0], [0, 0, 500, 0, 15, codeOf(Way.Dirt)])], [10_949.5, 1]);
  expect(at(w, 6100, 6000)).toHaveLength(1);
});
it('leaves narrow ways out far off, and never lists more than a shader will read', () => {
  const many = Array.from({ length: 120 }, (_, i) => [0, i, 100, i, 10 + (i % 2) * 40, codeOf(Way.Dirt)]);
  expect(filled([sheet([1, -1], ...many)], [0, 0], FAR).most).toBe(60);
  const w = filled([sheet([1, -1], ...many)], [0, 0]);
  expect(w.most).toBe(120);
  expect(at(w, 6050, 6050)).toHaveLength(MOST);
});
it('turns a bend into few stretches that stay on the curve', () => {
  const curve = rounded([[0, 0], [300, 0], [500, 200], [500, 900]]), out: number[] = [];
  thinned(curve, 24, codeOf(Way.Dirt), out);
  expect(out.length / SHAPE).toBeLessThan(curve.length / 2);
  for (const [x, z] of curve) {
    let off = Infinity;
    for (let i = 0; i < out.length; i += SHAPE) { const [ax, az, bx, bz] = out.slice(i), dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); off = Math.min(off, Math.hypot(x - ax - t * dx, z - az - t * dz)); }
    expect(off).toBeLessThan(0.6);
  }
  for (let i = SHAPE; i < out.length; i += SHAPE) expect(out.slice(i, i + 2)).toEqual(out.slice(i - 4, i - 2));
});
it('hands on the paving of a street whole, and nothing of it for other ways', () => {
  const plain = paving({ light: 0.5, kind: 'sett' }), most = paving({ light: 1, kind: 'broad', wear: 1, cut: Cut.Yellow, rim: Rim.Field });
  const w = filled([sheet([0, 0], [100, -100, 900, -100, 20, codeOf(Way.Paved, { stone: plain })], [100, -100, 900, -100, 30, codeOf(Way.Paved, { stone: most, over: true, square: true })], [100, -100, 900, -100, 10, codeOf(Way.Dirt, { stone: plain })])], [-0.1, 0.1]);
  const ways = Array.from({ length: w.n }, (_, i) => ({ code: w.shapes[i * MADE + 5], square: w.shapes[i * MADE + 6] > 0 }));
  const told = (square: boolean) => ways.filter((q) => q.square === square && Math.round(q.code) === Way.Paved).map((q) => (q.code - Way.Paved) * TOLD);
  expect(told(false)).toEqual([plain]);
  expect(told(true)).toEqual([most]);
  expect(ways.some((q) => q.code === Way.Dirt)).toBe(true);
  expect(most / TOLD).toBeLessThan(0.5); // or it would count as the next kind of way
  expect([COURSES[(most >> 6) & 15], (most >> 4) & 3, (most >> 2) & 3, most & 3]).toEqual(['broad', 3, Cut.Yellow, Rim.Field]);
});
it('lets courses go on from one stretch of a street to the next, and from one piece of a floor to the other', () => {
  const street = codeOf(Way.Paved, { stone: paving({ light: 0.5, kind: 'sett' }) }), floor = codeOf(Way.Paved, { square: true, stone: asField(paving({ light: 0.5, kind: 'sett' }), 900) });
  const w = filled([sheet([0, 0], [100, 0, 500, 0, 20, street], [500, 0, 500, 300, 20, street], [-900, -50, 0, -50, 50, floor], [-700, 50, 0, 50, 50, floor])], [-0.1, 0.1]);
  const starts = Array.from({ length: 4 }, (_, i) => [Math.abs(w.shapes[i * MADE + 6]) - AHEAD, Math.abs(w.shapes[i * MADE + 7]) - AHEAD]);
  expect(starts.slice(0, 2)).toEqual([[0, 0], [400, 0]]);
  expect(starts[2][0] + 200).toBeCloseTo(starts[3][0], 2);
  expect(starts[2][1] - 100).toBeCloseTo(starts[3][1], 2); // across runs to the north
  expect(COURSES[(asField(paving({ light: 0.5, kind: 'sett' }), 900) >> 6) & 15]).toBe('block'); // small stones would be lost there
});
it('hands on what grows in every yard of a row, as the shader reads it', () => {
  for (const [count, own] of [[1, 0], [7, 0.31], [31, 0.999], [0, 0.5]]) {
    const w = filled([sheet([0, 0], [100, -100, 900, -100, 40, plotsOf(count, own)])], [-0.1, 0.1]), code = w.shapes[5]; // a float of 32 bits, as on the card
    expect(Math.round(code)).toBe(Way.Plots);
    const told = Math.floor((code - Way.Plots) * 16384 + 0.5), seed = told % 256;
    expect(Math.floor(told / 256)).toBe(count);
    for (let nth = 0; nth < count; nth++) expect(((seed * 37 + nth * 101 + nth * nth * 29) % 251) / 251).toBe(growsIn(own, nth));
  }
  expect(filled([sheet([0, 0], [100, -100, 900, -100, 40, plotsOf(3, 0.5)])], [-0.1, 0.1], FAR).n).toBe(0);
  const green = filled([sheet([0, 0], [100, -100, 900, -100, 256, greenOf(0.75)])], [-0.1, 0.1]).shapes[5];
  expect(Math.round(green)).toBe(Way.Green);
  expect((green - Way.Green) * 2).toBe(0.75);
  expect(filled([sheet([0, 0], [100, -100, 900, -100, 40, codeOf(Way.Trodden) + SWEPT], [100, -100, 900, -100, 40, codeOf(Way.Trodden) + BEDDED])], [-0.1, 0.1], FAR).n).toBe(1);
  expect([codeOf(Way.Trodden) + SWEPT, codeOf(Way.Trodden) + BEDDED, codeOf(Way.Trodden), plotsOf(9, 0.9), codeOf(Way.Paved, { stone: paving({ light: 1, kind: 'broad' }) })].map(isBedded)).toEqual([false, true, false, false, false]);
});
