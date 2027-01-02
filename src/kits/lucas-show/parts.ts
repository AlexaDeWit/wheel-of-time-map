// What only the show has: its banner, its way in, stages and the performers' gear, and the gold and silver on Luca's own wagon.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { TAU, bar, cloth, disc, limb, sewn, type P } from '../travelers/shapes';
import { EAVE, L, WAGON, out, top } from '../travelers/wagon';

const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.3, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- The banner ----------
const LONG = 84, TALL = 13, WORD = 40;
/** How the wind moves it. It hangs a little between its poles. */
const blow = (x: number, y: number) => 0.3 * Math.sin(x * 0.21) * Math.cos((x / LONG) * Math.PI) + 0.02 * y;
const sag = (x: number) => -1.1 * Math.cos((x / LONG) * Math.PI);
/** Capitals on a field 4 wide and 6 high, each as lines through points. Ours, and only those the name needs. */
const ABC: Record<string, P[][]> = {
  A: [[[0, 0], [2, 6], [4, 0]], [[0.8, 2], [3.2, 2]]], V: [[[0, 6], [2, 0], [4, 6]]], L: [[[0, 6], [0, 0], [3.6, 0]]], N: [[[0, 0], [0, 6], [4, 0], [4, 6]]], U: [[[0, 6], [0, 1.4], [1.2, 0], [2.8, 0], [4, 1.4], [4, 6]]],
  C: [[[4, 5], [2.9, 6], [1.1, 6], [0, 4.6], [0, 1.4], [1.1, 0], [2.9, 0], [4, 1]]], S: [[[3.9, 5], [2.9, 6], [1, 6], [0.1, 5], [0.3, 3.7], [3.7, 2.4], [3.9, 1.1], [2.9, 0], [1, 0], [0, 1]]], G: [[[4, 5], [2.9, 6], [1.1, 6], [0, 4.6], [0, 1.4], [1.1, 0], [2.9, 0], [4, 1], [4, 2.8], [2.4, 2.8]]],
  R: [[[0, 0], [0, 6], [2.8, 6], [3.8, 5.2], [3.8, 3.9], [2.8, 3], [0, 3]], [[2, 3], [4, 0]]], D: [[[0, 0], [0, 6], [2.5, 6], [4, 4.5], [4, 1.5], [2.5, 0], [0, 0]]], T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]], E: [[[3.8, 6], [0, 6], [0, 0], [3.8, 0]], [[0, 3], [3, 3]]],
  I: [[[2, 0], [2, 6]]], H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]], O: [[[1.1, 0], [0, 1.4], [0, 4.6], [1.1, 6], [2.9, 6], [4, 4.6], [4, 1.4], [2.9, 0], [1.1, 0]]], W: [[[0, 6], [1, 0], [2, 4.4], [3, 0], [4, 6]]], '’': [[[2, 6.3], [1.6, 4.6]]],
};
const WIDE: Record<string, number> = { L: 3, I: 2.4, '’': 1.8, ' ': 2.6 };
/** A line of them with its middle at x = 0, its foot at y, `h` high. */
function write(m: Model, text: string, y: number, h: number, rich: boolean) {
  const k = h / 6, step = (c: string) => ((WIDE[c] ?? 4) + 1.5) * k, all = [...text].reduce((s, c) => s + step(c), -1.5 * k);
  let x = -all / 2;
  for (const c of text) {
    const off = c === 'I' || c === '’' ? 1 : 0;
    for (const line of ABC[c] ?? []) for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]].map(([u, v]): P => [x + (u - off) * k, y + v * k + sag(x)]), q = bar(a, b, 0.95 * k).map(([u, v]): V => [u, v, blow(u, v) + 0.24]);
      m.at(1).quad(q[0], q[1], q[2], q[3]);
    }
    x += step(c);
  }
}
/** From afar each line of letters is a few short bars. */
const words = (m: Model, spans: readonly (readonly [number, number])[], y: number, h: number) => { for (const [a, b] of spans) { const n = Math.max(1, Math.round((b - a) / 7)); for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 0.8)) / n, p = (x: number, v: number): V => [x, v + sag(x), blow(x, v) + 0.24]; m.at(1).quad(p(x0, y), p(x1, y), p(x1, y + h * 0.3), p(x0, y + h * 0.3)).quad(p(x0, y + h * 0.66), p(x1, y + h * 0.66), p(x1, y + h), p(x0, y + h)); } } };

// ---------- The way in ----------
const GATE = { w: 50, h: 21, hole: 14, top: 16 };
const hole = (t: number, grow = 0): V => { const a = Math.PI * (1 - t), s = Math.sin(a), low = 7; return t <= 0 || t >= 1 ? [(t <= 0 ? -1 : 1) * (GATE.hole + grow), 0, 0] : [(GATE.hole + grow) * Math.cos(a), low + (GATE.top - low + grow) * s, 0]; };
function gate(m: Model, rich: boolean) {
  const n = rich ? 18 : 6, edge = (t: number): V => { const a = Math.PI * (1 - t), c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) * 0.86, s); return [(GATE.w / 2) * Math.max(-1, Math.min(1, c * k)), t <= 0 || t >= 1 ? 0 : 5 + (GATE.h - 5) * Math.min(1, s * k) * (0.86 + 0.24 * s), 0]; };
  for (let i = 0; i < n; i++) cloth(m, 1, rich ? 4 : 1, (u, v) => { const a = hole((i + u) / n), b = edge((i + u) / n), k = rich ? 0.08 * Math.sin(v * Math.PI) * Math.sin(i * 2.1 + u) : 0; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, k]; }, 0.95 + 0.06 * (i % 2));
}
/** A band round the opening, and a fringe under it. */
function gateTrim(m: Model, rich: boolean) {
  const n = rich ? 22 : 8;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const p = (t: number, g: number): V => { const q = hole(t, g); return [q[0], q[1], s * 0.45]; }, a = i / n, b = (i + 1) / n, q = [p(a, 0), p(b, 0), p(b, 1.7), p(a, 1.7)];
    m.at(rich && i % 2 ? 0.92 : 1.02); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
    if (rich) { const d = p((a + b) / 2, -1.1); if (s > 0) m.tri(q[1], q[0], d); else m.tri(q[0], q[1], d); }
  }
}

// ---------- On a wagon like ../travelers/wagon.ts, at its size ----------
/** A flat shape on a leaning side (s = 1 or -1), on an end, or on the roof, `lift` clear of it. */
function onWagon(m: Model, face: 'side' | 'end' | 'roof', s: number, points: readonly P[], lift: number) {
  const at = ([u, v]: P): V => (face === 'side' ? [u, v, s * (out(v) + lift)] : face === 'end' ? [s * (L + lift), v, u] : [u, top(v) + 0.12 + lift, v]);
  const up = face === 'side' ? s > 0 : face === 'end' ? s < 0 : false;
  for (let i = 1; i < points.length - 1; i++) { const [a, b, c] = [points[0], points[i], points[i + 1]].map(at); if (up) m.tri(a, b, c); else m.tri(a, c, b); }
}
/** Points of a star as triangles. */
const star = (x: number, y: number, r: number, rich: boolean, turn = 0): P[][] => (rich ? Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + TAU / 4 + turn, p = (t: number, q: number): P => [x + q * Math.cos(t), y + q * Math.sin(t)]; return [[x, y], p(a - TAU / 10, r * 0.42), p(a, r), p(a + TAU / 10, r * 0.42)]; }) : [disc(x, y, r * 0.62, 4, 0.4)]);
const comet = (x: number, y: number, r: number, way: number, rich: boolean): P[][] => [...star(x, y, r, rich), ...(rich ? [-0.22, 0, 0.22] : [0]).map((k): P[] => { const q = bar([x + way * r * 0.5, y + k], [x + way * r * (4 - 4 * Math.abs(k)), y + 0.7 + k * 3.2], 0.24, 0.05); return q; })];
function stars(m: Model, rich: boolean) {
  for (const s of [1, -1]) {
    for (const [i, x] of [-5.9, -3.6, -1.6, 1, 3.3, 5.6].entries()) { const y = 7.35 + 0.55 * Math.sin(i * 2.4 + s); for (const p of i % 3 === 1 ? comet(x, y, 0.5, s, rich) : star(x, y, 0.55, rich, i)) { m.at(1); onWagon(m, 'side', s, p, 0.16); } }
    if (rich) for (let i = 0; i < 9; i++) for (const p of star(-6 + i * 1.5, 6.6 + 1.9 * chance(i, s + 90), 0.2, true, i)) onWagon(m, 'side', s, p, 0.15);
    for (const z of s > 0 ? [-2.2, 0, 2.2] : [-2.4, 2.4]) for (const p of star(z, 6.9 + (z ? 0 : 1), 0.5, rich, z)) onWagon(m, 'end', s, p, 0.16);
    for (let i = 0; i < 6; i++) for (const p of i % 2 ? comet(-6.6 + i * 2.5, s * 2.5, 0.5, 1, rich).slice(0, rich ? 5 : 1) : star(-6.6 + i * 2.5, s * 2.1, 0.62, rich, i)) onWagon(m, 'roof', 1, p, 0.1);
  }
}
/** The moon from new to full and back, in a row all the way round. */
function moons(m: Model, rich: boolean) {
  const y = EAVE - 0.95, r = 0.36;
  const phase = (x: number, k: number): P[][] => { // lit from one side; k from 0 (new) to 1 (full) to 2
    if (!rich) return [disc(x, y, r * 0.8, 4)];
    const full = k > 1 ? 2 - k : k, dir = k > 1 ? -1 : 1, n = 5, at = (i: number, q: number): P => { const a = -TAU / 4 + (i / n) * (TAU / 2); return [x + dir * q * r * Math.cos(a), y + r * Math.sin(a)]; };
    return Array.from({ length: n }, (_, i) => { const inner = 1 - 2 * Math.max(0.16, full), q: P[] = [at(i, inner), at(i, 1), at(i + 1, 1), at(i + 1, inner)]; return dir > 0 ? q : q.reverse(); });
  };
  for (const s of [1, -1]) { const n = 11; for (let i = 0; i < n; i++) for (const p of phase(-6.2 + (i * 12.4) / (n - 1), (i / (n - 1)) * 2)) { m.at(1); onWagon(m, 'side', s, p, 0.2); } for (const [i, z] of [-2.6, 2.6].entries()) for (const p of phase(z, 0.6 + i)) onWagon(m, 'end', s, p, 0.2); }
}
const wagon = (draw: (m: Model, rich: boolean) => void, keep?: number) => form(WAGON, draw, { keep, stretch: 1.5 });

// ---------- Performers ----------
const SPAN = 90, STAND = 30;
function highwalk(m: Model, rich: boolean) {
  for (const s of [-1, 1]) {
    const x = (s * SPAN) / 2; m.at(0.95).beam([x, -1, 0], [x, STAND + 2.5, 0], 0.9, 0.9, false).at(1.1).box(x - 1.6, STAND - 0.3, -1.6, x + 1.6, STAND, 1.6, rich ? '' : 'bkf');
    for (const [ex, ez] of [[s * 12, 9], [s * 12, -9]]) m.at(0.7).beam([x, STAND, 0], [x + ex, 0, ez], rich ? 0.16 : 0.2, 0.16, false);
    for (const z of rich ? [0.9, 1.7] : [1.3]) m.at(0.8).beam([x + s, 0, z + 0.6], [x + s * 0.8, STAND, z], 0.12, 0.12, false);
    for (let i = 1; i < (rich ? 24 : 0); i++) m.at(1).beam([x + s, i * 1.25, 1.45 - i * 0.012], [x + s, i * 1.25, 2.3 - i * 0.012], 0.12, 0.12, false);
  }
  m.at(0.8).beam([-SPAN / 2, STAND + 0.15, 0], [SPAN / 2, STAND + 0.15, 0], 0.16, 0.16, false);
}
/** An egg-shaped wheel, twenty feet long, that turns on a trestle as a man runs on top. */
function egg(m: Model, rich: boolean) {
  const n = rich ? 26 : 9, Y = 13, at = (i: number, q = 1): P => { const a = (i / n) * TAU, c = Math.cos(a); return [10 * c * q, Y + (c > 0 ? 5.2 : 6) * Math.sin(a) * (1 - 0.12 * c) * q]; };
  if (!rich) { for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)]; m.at(1).beam([a[0], a[1], 0], [b[0], b[1], 0], 0.5, 2.9, false); } for (const s of [-1, 1]) m.at(0.85).beam([0, Y, s * 2.3], [s * 4.5, 4, s * 3], 0.5, 0.5, false); m.at(0.8).beam([-10, Y, 0], [10, Y, 0], 0.5, 0.5, false).beam([0, Y, -2.6], [0, Y, 2.6], 0.5, 0.5, false); m.at(0.85).box(-9, 0, -5, 9, 4, 5, 'b'); return; }
  for (const z of [-1.3, 1.3]) for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)]; m.at(1).beam([a[0], a[1], z], [b[0], b[1], z], 0.5, 0.3, false); if (i % 4 === 0) m.at(0.85).beam([0, Y, z], [a[0], a[1], z], 0.3, 0.22, false); }
  for (let i = 0; i < n; i++) { const a = at(i); m.at(1.12).beam([a[0], a[1], -1.5], [a[0], a[1], 1.5], 0.16, 0.5); }
  m.at(0.7).beam([0, Y, -2.6], [0, Y, 2.6], 0.55, 0.55, false);
  for (const z of [-2.3, 2.3]) for (const x of [-4.5, 4.5]) m.at(0.85).beam([0, Y + 0.3, z], [x, 4, z * 1.3], 0.5, 0.45, false);
  m.at(0.95).box(-9, 3.6, -5, 9, 4, 5); for (const x of [-8.6, 8.2]) for (const z of [-4.8, 4.4]) m.at(0.75).box(x, 0, z, x + 0.4, 3.6, z + 0.4, 'tb');
}
function stage(m: Model, rich: boolean) {
  const n = rich ? 14 : 1; for (let i = 0; i < n; i++) m.at(rich ? 0.92 + 0.16 * chance(i, 3) : 1).box(-12 + (24 * i) / n, 3.7, -7, -12 + (24 * (i + 1)) / n - (rich ? 0.05 : 0), 4, 7);
  for (const x of rich ? [-11.6, -4, 3.7, 11.3] : [-11.6, 11.3]) for (const z of [-6.8, 6.5]) m.at(0.75).box(x, -0.5, z, x + 0.3, 3.7, z + 0.3, 'tb');
  m.at(0.35).lined((o) => o.quad([-11.5, 0, -6], [11.5, 0, -6], [11.5, 3.7, -6], [-11.5, 3.7, -6]));
  for (let i = 0; i < 3; i++) m.at(1).box(12 + i * 0.9, 2.7 - i, 3, 13 + i * 0.9, 3 - i, 6.4, rich ? '' : 'bk');
  for (const z of [3.2, 6.2]) m.at(0.7).beam([11.9, 3.4, z], [14.9, 0, z], 0.4, 0.16, rich); // what carries the steps
}
/** Swags of cloth along a stage's front and ends, in two dyes by turns. */
const bunting = (odd: number) => (m: Model, rich: boolean) => {
  const swag = (at: (t: number, y: number) => V) => cloth(m, rich ? 6 : 2, rich ? 2 : 1, (u, v) => at(u, 3.75 - v * (0.7 + 1.4 * Math.sin(u * Math.PI))), (u, v) => 1 + 0.08 * Math.sin(u * 20) - 0.1 * v);
  for (let i = odd; i < 6; i += 2) swag((t, y) => [-12 + (i + t) * 4, y, 7.12]);
  for (const s of [-1, 1]) for (let i = odd; i < 3; i += 2) swag((t, y) => [s * 12.12, y, s * (7 - (i + t) * (14 / 3))]);
};

export const show: Forms = {
  /** The cloth between two poles, and the name on it. */
  'show-banner': form([LONG, TALL, 1.8], (m, rich) => { const at = (u: number, v: number): V => { const x = (u - 0.5) * LONG, y = v * TALL; return [x, y + sag(x) + 0.5 * (rich && v < 0.05 ? Math.abs(Math.sin(u * 40)) : 0), blow(x, y)]; }; cloth(m, rich ? 40 : 20, rich ? 4 : 1, at, (u, v) => 0.97 + 0.07 * Math.cos(u * 17.6 + v)); }),
  'show-letters': form([LONG, TALL, 1.8], (m, rich) => { if (rich) { write(m, 'VALAN LUCA’S', 7, 4.2, true); write(m, 'GRAND TRAVELING SHOW', 2.1, 3.3, true); } else { words(m, [[-23, -3], [-0.3, 21]], 7, 4.2); words(m, [[-30, -14.3], [-11, 13.8], [17, 30]], 2.1, 3.3); } }, { keep: 1.5 }),
  /** What the show had before it could afford the banner: a wide board of cloth with one line on it, to be read from both sides. */
  'show-sign': form([WORD, 6.4, 1.8], (m, rich) => { const at = (u: number, v: number): V => { const x = (u - 0.5) * WORD, y = v * 6.4; return [x, y + sag(x), blow(x, y)]; }; cloth(m, rich ? 20 : 10, rich ? 3 : 1, at, (u) => 0.97 + 0.06 * Math.cos(u * 11)); }),
  'show-sign-name': form([WORD, 6.4, 1.8], (m, rich) => { if (rich) write(m, 'VALAN LUCA', 1.3, 3.9, true); else words(m, [[-16, -2.4], [1.6, 15.6]], 1.3, 3.9); }, { keep: 1.5 }),
  'show-gate': form([GATE.w, GATE.h, 1], gate), 'show-gate-trim': form([GATE.w, GATE.h, 1], gateTrim),
  'gold-stars': wagon(stars, 1), 'silver-moons': wagon(moons, 0.6),
  /** Rings of a second paint on the chimney. */
  'stove-rings': wagon((m, rich) => { for (const y of [12.3, 13, 13.7]) m.at(1).lathe([[0.36, y - 0.36], [0.36, y]], rich ? 9 : 5, undefined, 1.2, -2.1); }, 0.4),
  /** A table that folds down from a wagon's side, on two chains. */
  'flap-table': wagon((m, rich) => { const z = out(6); m.at(1).box(1, 5.7, z, 5.4, 5.9, z + 2.6); if (!rich) return; for (const x of [1.15, 5.25]) m.at(0.5).beam([x, 5.9, z + 2.4], [x, 8, z + 0.2], 0.08, 0.08, false); for (let i = 0; i < 5; i++) m.at(0.55 + 0.5 * chance(i, 3)).lathe([[0.2, 5.9], [0.2, 6.3 + 0.5 * chance(i, 4)], [0, 6.4 + 0.5 * chance(i, 4)]], 6, undefined, 1.5 + i * 0.85, z + 0.8 + chance(i, 5)); }),
  stage: form([24, 4.2, 15], stage), bunting: form([24.4, 4, 14.4], bunting(0)), 'bunting-b': form([24.4, 4, 14.4], bunting(1)),
  highwalk: form([114, 32.5, 18], highwalk, { stretch: 1.1 }),
  /** A rope that sags between two poles, for swinging on. */
  'slack-rope': form([44, 20, 8], (m, rich) => { for (const s of [-1, 1]) { m.at(0.95).beam([s * 15, -1, 0], [s * 15, 20, 0], 0.7, 0.7, false); for (const z of [-4, 4]) m.at(0.7).beam([s * 15, 19, 0], [s * 22, 0, z], 0.16, 0.16, false); } const n = rich ? 12 : 4, p = (i: number): V => { const u = (2 * i) / n - 1; return [u * 15, 13 + 6 * u * u, 0]; }; for (let i = 0; i < n; i++) m.at(1).beam(p(i), p(i + 1), 0.24, 0.24, false); }),
  'egg-wheel': form([21, 19.5, 10.4], egg),
  /** A piece of wooden fence for an archer to shoot at, two paces wide and as high. Its front is +z. */
  'archery-fence': form([6, 6, 2.4], (m, rich) => { const n = rich ? 9 : 1; for (let i = 0; i < n; i++) m.at(rich ? 0.9 + 0.2 * chance(i, 7) : 1).box(-2.9 + (5.8 * i) / n, 0, -0.15, -2.9 + (5.8 * (i + 1)) / n - (rich ? 0.06 : 0), 5.8, 0.05); for (const y of [1.3, 4.5]) m.at(0.8).box(-2.9, y, -0.4, 2.9, y + 0.4, -0.15); for (const x of [-2.3, 2.3]) m.at(0.7).beam([x, 4.6, -0.3], [x, 0, -2], 0.28, 0.24, false); }),
  /** A round board to throw knives at, with rings on it. Its front is +z. */
  target: form([6, 7, 3], (m, rich) => { const n = rich ? 18 : 8; m.at(1).plate(disc(0, 3.9, 2.9, n), 0, 0.35); m.at(0.6).plate(disc(0, 3.9, 2.9, n).reverse(), 0, 0); if (rich) for (const [r, t] of [[2.2, 0.55], [1.5, 1.15], [0.7, 0.45]] as const) m.at(t).plate(disc(0, 3.9, r, 14), 0.35, 0.37 + 0.02 * (3 - r)); for (const x of [-2, 2]) m.at(0.8).beam([x, 0, 1.2], [x * 0.6, 6.6, -0.2], 0.3, 0.25, false); m.at(0.8).beam([0, 0, -1.8], [0, 5.5, -0.15], 0.3, 0.25, false); }),
  /** A wooden horse on wheels, a hoop, a ball, left where children dropped them. */
  toys: form([5, 1.7, 4], (m, rich) => { m.at(1).beam([-1.9, 0.9, -0.8], [-0.7, 0.9, -0.8], 0.45, 0.4).beam([-0.8, 1, -0.8], [-0.35, 1.6, -0.8], 0.35, 0.3); for (const x of rich ? [-1.7, -0.9] : [-1.3]) m.at(0.85).beam([x, 0.1, -0.8], [x, 0.8, -0.8], 0.2, 0.34, false); if (rich) { for (const x of [-1.8, -0.8]) for (const z of [-1.15, -0.45]) m.at(0.7).beam([x, 0.22, z - 0.05], [x, 0.22, z + 0.05], 0.44, 0.44); limb(m, [[-0.4, 1.55, -0.8, 0.14, 0.16], [0, 1.4, -0.8, 0.1, 0.1]], 5, 1); } const n = rich ? 16 : 5; for (let i = 0; i < n; i++) { const p = (k: number): V => [1.4 + Math.cos((k / n) * TAU), 0.12 + 0.05 * Math.sin(k), 0.9 + Math.sin((k / n) * TAU)]; m.at(1.05).beam(p(i), p(i + 1), 0.12, 0.16, false); } m.at(1.1).lathe([[0, 0], [0.4, 0.2], [0.4, 0.55], [0, 0.75]], rich ? 8 : 3, undefined, 0.3, -1.6); }),
  /** A small flag on a tall pole's top, three-cornered. Its pole is at x = 0. */
  pennant: { size: [7, 3, 0.8], stretch: 1.6, keep: 1, fine: (m) => { const wave = (x: number) => 0.3 * Math.sin(x * 1.1); for (let i = 0; i < 6; i++) { const a = (i * 7) / 6, b = a + 7 / 6, w = (x: number) => 1.5 * (1 - x / 7.01); m.at(0.94 + 0.1 * (i % 2)); sewn(m, [[a, 1.5 - w(a)], [b, 1.5 - w(b)], [b, 1.5 + w(b)], [a, 1.5 + w(a)]], 0.01, wave); } }, plain: (m) => { m.at(0.98); sewn(m, [[0, 0], [7, 1.5], [0, 3]], 0.01); } },
};
