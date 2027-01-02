// What a Two Rivers village brings out for Bel Tine: the Spring Pole, rugs on a line, and the peddler's wagon that everybody waits for.
// The books say what there is, in bel-tine.ts. The shapes are ours, after farm wagons of the nineteenth century and how rugs are aired.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.3, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- The peddler's wagon ----------
// It points to +x. Its wheels are taller than a man, and the bed is hung between them.
const LONG = 17, FLOOR = 4.3, SIDE = 7.1, HALF = 2.75, WHEEL = 3.15, OUT = 3.75, AXLES = [-5.6, 5.4] as const;
/** Half the width of the bed at a height: its sides lean out. */
const wide = (y: number) => HALF + 0.55 * ((y - FLOOR) / (SIDE - FLOOR));
function bed(m: Model, rich: boolean) {
  const x0 = -LONG / 2, x1 = LONG / 2, side = (s: number, a: number, b: number, tone: number) => { const p = (x: number, y: number, o: number): V => [x, y, s * (wide(y) + o)], q = (e: V, f: V, g: V, h: V) => (s > 0 ? m.quad(e, f, g, h) : m.quad(h, g, f, e)); m.at(tone); q(p(x0, a, 0.14), p(x1, a, 0.14), p(x1, b, 0.14), p(x0, b, 0.14)); q(p(x1, a, 0), p(x0, a, 0), p(x0, b, 0), p(x1, b, 0)); q(p(x0, b, 0.14), p(x1, b, 0.14), p(x1, b, 0), p(x0, b, 0)); };
  m.at(0.6).box(x0, FLOOR - 0.35, -HALF, x1, FLOOR, HALF);
  for (const s of [-1, 1]) {
    const boards = rich ? 4 : 1, step = (SIDE - FLOOR) / boards;
    for (let i = 0; i < boards; i++) side(s, FLOOR + i * step, FLOOR + (i + 1) * step, 0.95 + 0.14 * chance(i, s + 2));
    if (rich) for (let i = 0; i < 7; i++) { const x = x0 + 0.4 + (i * (LONG - 0.8)) / 6; m.at(0.72).beam([x, FLOOR - 0.3, s * (HALF + 0.25)], [x, SIDE + 0.2, s * (wide(SIDE) + 0.25)], 0.34, 0.2); }
  }
  for (const [x, t] of [[x0, 0.9], [x1, 0.98]] as const) { // the ends
    const k = x < 0 ? -1 : 1, a = wide(SIDE);
    for (const o of [0, 0.2]) { const q: V[] = [[x - k * o, FLOOR, k * HALF], [x - k * o, FLOOR, -k * HALF], [x - k * o, SIDE, -k * a], [x - k * o, SIDE, k * a]]; m.at(t); if (o) m.quad(q[3], q[2], q[1], q[0]); else m.quad(q[0], q[1], q[2], q[3]); }
    if (rich) m.at(0.8).box(Math.min(x, x - k * 0.2), SIDE, -a, Math.max(x, x - k * 0.2), SIDE + 0.12, a);
  }
  // The seat and the board for his feet.
  m.at(1.05).box(x1 + 0.1, SIDE - 0.5, -2.3, x1 + 1.7, SIDE - 0.3, 2.3).at(0.85).beam([x1, FLOOR, 0], [x1 + 2.6, FLOOR + 0.3, 0], 0.16, 4.4);
  if (rich) for (const s of [-1, 1]) m.at(0.7).beam([x1, FLOOR + 1, s * 2], [x1 + 1.5, SIDE - 0.5, s * 2], 0.24, 0.24);
  // Axles, and the pole with its bars, let down on the ground.
  for (const x of AXLES) m.at(0.5).box(x - 0.35, WHEEL - 0.35, -OUT - 0.25, x + 0.35, WHEEL + 0.35, OUT + 0.25, rich ? '' : 'tlr');
  if (rich) for (const x of AXLES) m.at(0.5).box(x - 0.5, WHEEL + 0.35, -1.9, x + 0.5, FLOOR - 0.35, 1.9);
  m.at(0.78).beam([AXLES[1], WHEEL - 0.3, 0], [AXLES[1] + 16, 0.3, 0], 0.42, 0.42);
  if (rich) for (const x of [6.5, 15.2]) { const y = WHEEL - 0.1 - x * 0.175; m.at(0.7).beam([AXLES[1] + x, y, -2.6], [AXLES[1] + x, y, 2.6], 0.24, 0.3); }
}
function wheels(m: Model, rich: boolean) {
  const n = rich ? 24 : 8, spokes = rich ? 14 : 2;
  for (const x of AXLES) for (const s of [-1, 1]) {
    const z = s * OUT, p = (t: number, r: number, o: number): V => [x + r * Math.cos(t * TAU), WHEEL + r * Math.sin(t * TAU), z + o];
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, r0 = WHEEL - 0.42, r1 = WHEEL, h = rich ? 0.17 : 0; // from afar a rim is flat, so no gap shows through it
      m.at(0.85).quad(p(a, r0, h), p(a, r1, h), p(b, r1, h), p(b, r0, h)).quad(p(b, r0, -h), p(b, r1, -h), p(a, r1, -h), p(a, r0, -h)); if (rich) m.at(0.55).quad(p(a, r1, h), p(a, r1, -h), p(b, r1, -h), p(b, r1, h)).quad(p(b, r0, h), p(b, r0, -h), p(a, r0, -h), p(a, r0, h));
    }
    for (let i = 0; i < spokes; i++) { const t = (i + 0.5) / spokes; m.at(0.98).beam(p(t, 0.3, 0), p(t, WHEEL - 0.4, 0), 0.2, 0.2, false); }
    if (rich) m.at(0.7); if (rich) for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; m.quad(p(a, 0.48, 0.34), p(b, 0.48, 0.34), p(b, 0.48, -0.34), p(a, 0.48, -0.34)).tri(p(0, 0, 0.34), p(a, 0.48, 0.34), p(b, 0.48, 0.34)).tri(p(0, 0, -0.34), p(b, 0.48, -0.34), p(a, 0.48, -0.34)); }
  }
}
const HIGH = 5.3, TOP = SIDE - 0.25, HOOPS = 6;
/** The canvas, from one side (0) over the top to the other (1), drawn in a little between its hoops. */
const over = (u: number, t: number, out = 0): V => { const a = t * Math.PI, c = Math.cos(a), sag = 0.2 * Math.abs(Math.sin(u * (HOOPS - 1) * Math.PI)); return [(u - 0.5) * (LONG + 0.8), TOP + (HIGH - sag + out) * Math.sin(a) ** 0.75, (HALF + 0.75 - sag + out) * Math.sign(c) * Math.abs(c) ** 0.7]; };
function tilt(m: Model, rich: boolean) {
  const nu = rich ? 20 : 4, nv = rich ? 12 : 6;
  m.lined((k) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = i / nu, v = j / nv, du = 1 / nu, dv = 1 / nv; k.at(0.92 + 0.12 * Math.sin((v + dv / 2) * Math.PI) - 0.07 * Math.abs(Math.sin((u + du / 2) * (HOOPS - 1) * Math.PI))).quad(over(u, v), over(u, v + dv), over(u + du, v + dv), over(u + du, v)); } }, 0.5);
  // Drawn together at the ends, with a round hole left to look in by.
  for (const e of [0, 1]) m.lined((k) => { for (let j = 0; j < nv; j++) { const a = over(e, j / nv), b = over(e, (j + 1) / nv), x = a[0] + (e ? -0.5 : 0.5), low = TOP + 1.9, q = (p: V): V => [x, low + (p[1] - low) * 0.5, p[2] * 0.5]; k.at(0.72 + 0.16 * (j % 2)); if (e) k.quad(a, b, q(b), q(a)); else k.quad(b, a, q(a), q(b)); } });
}
/** Bunches of pots and kettles and sacks, which hang all over the outside of the canvas: `k` picks those of one paint. */
const bunches = (k: number) => (m: Model, rich: boolean) => {
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) {
    if ((i + s) % 2 !== k) continue;
    const u = 0.07 + (i * 0.86) / 8, high = 0.13 + 0.1 * chance(i, s + 3), [x, y, z] = over(u, s ? 1 - high : high, 0.3), n = rich ? 5 : 1;
    for (let j = 0; j < n; j++) {
      const a = j * 2.4, r = rich ? 0.3 + 0.16 * chance(i * 7 + j, s) : 0.85, far = rich && j ? 0.42 : 0, px = x + far * Math.cos(a), py = y - (rich ? j * 0.24 : 0.6), pz = z + far * Math.sin(a) * 0.7;
      m.at(0.85 + 0.3 * chance(i + j, 9)).lathe([[0, py - r], [r * 0.8, py - r * 0.6], [r, py], [r * 0.7, py + r * 0.55], [r * 0.45, py + r * 0.6], [0, py + r * 0.75]], rich ? 6 : 4, undefined, px, pz);
    }
  }
};
// ---------- And what the fire left of it ----------
function wreck(m: Model, rich: boolean) {
  const tip = (x: number, y: number, z: number): V => [x, Math.max(-0.4, y + x * 0.05), z], n = rich ? 8 : 2;
  for (let i = 0; i < n; i++) { const a = -LONG / 2 + (i * LONG) / n, b = a + LONG / n - (rich ? 0.3 : 0), end = HALF * (0.55 + 0.45 * chance(i, 31)); m.at(0.7 + 0.5 * chance(i, 30)).beam(tip(a, 0.5, -HALF + (HALF - end) * 0.5), tip(a, 0.5, end), 0.5, b - a); }
  const k = rich ? n : 1; for (const s of [-1, 1]) for (let i = 0; i < k; i++) { const a = -LONG / 2 + (i * LONG) / k, b = a + LONG / k, h = 0.9 + 2.1 * chance(i, 33 + s); m.at(0.75 + 0.4 * chance(i, 35)).beam(tip((a + b) / 2, h / 2 + 0.3, s * HALF), tip((a + b) / 2 + 0.01, h / 2 + 0.3, s * (HALF + 0.2)), h, b - a - (rich ? 0.12 : 0)); }
  for (const [x, lean] of [[-4, 0.5], [0.5, 0.62], [5.5, 0.44]] as const) { // three of the iron tires, leaning on it
    const k = rich ? 22 : 6, c = Math.cos(lean), t = Math.sin(lean), p = (i: number, r = WHEEL): V => { const a = (i / k) * TAU, y = WHEEL + r * Math.sin(a); return [x + r * Math.cos(a), y * c, HALF + 0.4 + WHEEL * 2 * t - y * t + 0.3]; };
    for (let i = 0; i < k; i++) if (rich) m.at(0.9 + 0.2 * (i % 2)).beam(p(i), p(i + 1), 0.16, 0.34, false); else m.at(1).lined((n) => n.quad(p(i, WHEEL - 0.3), p(i), p(i + 1), p(i + 1, WHEEL - 0.3)));
  }
}

// ---------- Spring cleaning ----------
const LINE = 15, HANG = 6.1;
const dip = (x: number) => HANG - 0.75 * (1 - ((2 * x) / LINE) ** 2);
/** A rug doubled over the line: its top on the line, and both halves hanging down. */
const rug = (x0: number, x1: number, fall: number, k: number) => (m: Model, rich: boolean) => {
  const rows = rich ? 9 : 3, cols = rich ? 5 : 1;
  for (const s of [-1, 1]) m.lined((n) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const p = (c: number, r: number): V => { const x = x0 + ((x1 - x0) * c) / cols, t = r / rows; return [x, dip(x) + 0.08 - fall * (s > 0 ? 1 : 0.82) * t, s * (0.06 + 0.24 * t + (rich ? 0.07 * Math.sin(c * 2.3 + k) * t : 0))]; }, band = rich ? (j === 1 || j === rows - 2 ? 1.5 : j % 3 === k % 3 && i % 2 ? 1.28 : 0.95) : 1.06;
    n.at(band); if (s > 0) n.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); else n.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1));
  } }, 0.8);
};

export const belTineParts: Forms = {
  /** The trunk of a fir, straight and bare, with the stubs of its branches. */
  'spring-pole': form([0.95, 10, 0.95], (m, rich) => {
    m.lathe([[0.42, -1.5], [0.4, 0], [0.36, 3.4], [0.31, 6.8], [0.25, 9.9], [0, 10]], rich ? 10 : 5, [0.9, 1, 1.06, 1.02, 1.15]);
    if (rich) for (let i = 0; i < 16; i++) { const y = 0.8 + i * 0.57, a = i * 2.4, r = 0.4 - y * 0.014; m.at(0.72).beam([r * 0.8 * Math.cos(a), y, r * 0.8 * Math.sin(a)], [(r + 0.07) * Math.cos(a), y + 0.03, (r + 0.07) * Math.sin(a)], 0.13, 0.13); }
  }),
  /** A spade left standing in the earth. */
  spade: form([0.8, 4.2, 0.4], (m, rich) => { m.at(0.95).beam([0, 0.6, 0], [0.1, 4, -0.3], 0.14, 0.14, false).beam([-0.25, 4.05, -0.3], [0.45, 4.05, -0.3], 0.15, 0.15); m.at(0.6).beam([0, -0.5, 0.1], [0, 1, 0], rich ? 0.08 : 0.12, 0.75); }),
  'peddler-bed': form([LONG + 15, SIDE + 0.2, 2 * OUT + 0.6], bed), 'peddler-wheels': form([17.5, 2 * WHEEL, 2 * OUT + 0.7], wheels, { keep: 0.5 }), 'peddler-tilt': form([LONG + 0.8, TOP + HIGH, 2 * HALF + 1.5], tilt),
  'peddler-pots': form([LONG, 11, 9], bunches(0), { keep: 0.5 }), 'peddler-sacks': form([LONG, 11, 9], bunches(1), { keep: 0.5 }), 'peddler-wreck': form([LONG, 6.2, 12], wreck),
  'rug-line': form([LINE + 0.4, HANG + 0.3, 0.5], (m, rich) => { for (const x of [-LINE / 2, LINE / 2]) m.at(0.9).beam([x, -0.8, 0], [x, HANG + 0.25, 0], 0.32, 0.32); const n = rich ? 8 : 2; for (let i = 0; i < n; i++) { const a = -LINE / 2 + (i * LINE) / n, b = a + LINE / n; m.at(1.05).beam([a, dip(a), 0], [b, dip(b), 0], 0.09, 0.09, false); } }),
  rug: form([6.2, 6.2, 0.8], rug(-6.4, -0.3, 3.5, 0)), 'rug-b': form([5, 6.2, 0.8], rug(0.9, 5.8, 4.1, 1)),
};
