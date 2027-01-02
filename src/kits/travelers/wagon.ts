// A little house on wheels, as the Tuatha'an live in and showfolk too. It points to +x, with its door and steps at -x. Every
// piece is modelled where it belongs on the wagon, so all go in one place and at one size, each in a paint of its own.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { TAU, disc, type P } from './shapes';

/** Length over all, height, and width. */
export const WAGON = [24, 15, 10.4] as const;
export const L = 7, FLOOR = 3.5, EAVE = 10;
/** How far out its side is at a height: it leans out over the wheels. */
export const out = (y: number) => 3.15 + (0.65 * (y - FLOOR)) / (EAVE - FLOOR);
const ARCH = 1.9, OVER = 4.45;
/** The line of the roof across it. */
export const top = (z: number) => EAVE + 0.1 + ARCH * (1 - (z / OVER) ** 2);
const wagon = (fine: Form['fine'], plain: Form['plain'], keep?: number): Form => ({ size: WAGON, stretch: 1.5, fine, plain, keep });

/** A piece on a side, which leans, from `a` to `b` out of it. */
function onSide(m: Model, s: number, x0: number, x1: number, y0: number, y1: number, a: number, b: number) {
  const p = (x: number, y: number, t: number): V => [x, y, s * (out(y) + t)], q = (i: V, j: V, k: V, l: V) => { if (s > 0) m.quad(i, j, k, l); else m.quad(k, j, i, l); };
  q(p(x0, y0, b), p(x1, y0, b), p(x1, y1, b), p(x0, y1, b));
  if (b - a < 0.02) return;
  q(p(x0, y1, b), p(x1, y1, b), p(x1, y1, a), p(x0, y1, a)); q(p(x0, y0, a), p(x1, y0, a), p(x1, y0, b), p(x0, y0, b));
  q(p(x1, y0, b), p(x1, y0, a), p(x1, y1, a), p(x1, y1, b)); q(p(x0, y0, a), p(x0, y0, b), p(x0, y1, b), p(x0, y1, a));
}
/** The same on an end: z from z0 to z1. */
const onEnd = (m: Model, s: number, z0: number, z1: number, y0: number, y1: number, a: number, b: number) => m.box(s > 0 ? L + a : -L - b, y0, z0, s > 0 ? L + b : -L - a, y1, z1, s > 0 ? 'l' : 'r');
const WINDOWS = [-3.1, 2.7] as const, WIN = { wide: 1.9, low: 6.9, high: 9.1 };

function box(m: Model, rich: boolean) {
  const n = rich ? 15 : 1, one = (2 * L) / n, k = rich ? 9 : 1;
  for (const s of [1, -1]) {
    if (rich) m.at(0.55), onSide(m, s, -L, L, FLOOR, EAVE, 0, 0);
    for (let i = 0; i < n; i++) { m.at(rich ? 0.94 + 0.12 * chance(i, s + 5) : 1); onSide(m, s, -L + i * one + (rich ? 0.04 : 0), -L + (i + 1) * one - (rich ? 0.04 : 0), FLOOR, EAVE, 0, rich ? 0.07 : 0.05); }
    for (let i = 0; i < k; i++) { // boards of its ends, up to the arch
      const z = (t: number, y: number) => (-1 + 2 * t) * out(Math.min(EAVE, y)), a = i / k, b = (i + 1) / k, x = s * (L + 0.05), mid = (a + b) / 2;
      m.at(rich ? 0.92 + 0.12 * chance(i, s + 9) : 0.98);
      const p: V[] = [[x, FLOOR, z(a, FLOOR)], [x, FLOOR, z(b, FLOOR)], [x, EAVE, z(b, EAVE)], [x, EAVE, z(a, EAVE)]];
      if (s > 0) m.quad(p[2], p[1], p[0], p[3]); else m.quad(p[0], p[1], p[2], p[3]);
      const up = (t: number): V => [x, top(z(t, EAVE)), z(t, EAVE)], g: V[] = rich ? [p[3], p[2], up(b), up(a)] : [p[3], p[2], up(mid)];
      if (g.length > 3) { if (s > 0) m.quad(g[3], g[2], g[1], g[0]); else m.quad(g[0], g[1], g[2], g[3]); } else if (s > 0) m.tri(g[2], g[1], g[0]); else m.tri(g[0], g[1], g[2]);
    }
  }
  m.at(0.6).quad([-L, FLOOR, -out(FLOOR)], [L, FLOOR, -out(FLOOR)], [L, FLOOR, out(FLOOR)], [-L, FLOOR, out(FLOOR)]);
}
/** Posts, rails, window frames, panels, brackets and the scalloped edge of the roof. */
function trim(m: Model, rich: boolean, windows: boolean) {
  for (const s of [1, -1]) {
    const t = rich ? 0.2 : 0.16, rails: P[] = rich ? [[FLOOR - 0.1, 0.35], [6.1, 0.25], [EAVE - 0.45, 0.45]] : [[FLOOR - 0.1, 0.4], [6.1, 0.3]];
    m.at(1); for (const [y, h] of rails) onSide(m, s, -L - 0.1, L + 0.1, y, y + h, rich ? 0.05 : t, t);
    for (const x of rich ? [-L, -0.2, L - 0.4] : [-L, L - 0.4]) onSide(m, s, x, x + 0.4, FLOOR, EAVE, rich ? 0.05 : t, t + 0.04);
    if (rich) for (let i = 0; i < 6; i++) { // carved panels under the rail: a lozenge in each
      const x = -L + 0.4 + (i + 0.5) * ((2 * L - 0.8) / 6), y = 4.95, p = (dx: number, dy: number, o: number): V => [x + dx, y + dy, s * (out(y + dy) + o)];
      const ring: P[] = [[0.9, 0], [0, 0.75], [-0.9, 0], [0, -0.75]];
      m.at(1.08); ring.forEach(([ax, ay], j) => { const [bx, by] = ring[(j + 1) % 4], q = [p(ax, ay, 0.16), p(bx, by, 0.16), p(bx * 0.62, by * 0.62, 0.2), p(ax * 0.62, ay * 0.62, 0.2)]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); });
    }
    if (windows) for (const x of WINDOWS) {
      const w = WIN.wide / 2, { low, high } = WIN;
      if (!rich) { onSide(m, s, x - w - 0.3, x + w + 0.3, high, high + 0.35, t, t); onSide(m, s, x - w - 0.3, x + w + 0.3, low - 0.3, low, t, t); continue; }
      m.at(1.06); onSide(m, s, x - w - 0.5, x + w + 0.5, low - 0.35, low, 0.05, 0.42); onSide(m, s, x - w - 0.35, x + w + 0.35, high, high + 0.3, 0.05, 0.32);
      for (const e of [-1, 1]) onSide(m, s, x + (e > 0 ? w : -w - 0.3), x + (e > 0 ? w + 0.3 : -w), low, high, 0.05, 0.26);
      m.at(0.98); onSide(m, s, x - 0.06, x + 0.06, low, high, 0.1, 0.22);
    }
    if (rich) for (const x of [-6.6, -4.9, -1.1, 0.8, 4.5, 6.5]) m.at(0.95).beam([x, 8.7, s * (out(8.7) + 0.05)], [x, EAVE + 0.05, s * (OVER - 0.1)], 0.3, 0.22, false); // brackets that carry the eaves
    const n = rich ? 15 : 1, one = 17.2 / n; // the eaves board
    for (let i = 0; i < n; i++) {
      const x0 = -8.5 + i * one, x1 = x0 + one, y = EAVE + 0.2, z = s * (OVER + 0.06), q: V[] = [[x0, y - 0.35, z], [x1, y - 0.35, z], [x1, y, z], [x0, y, z]];
      m.at(rich && i % 2 ? 0.94 : 1.06); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
      if (rich) { const d: V = [(x0 + x1) / 2, y - 0.75, z]; if (s > 0) m.tri(d, q[1], q[0]); else m.tri(d, q[0], q[1]); }
    }
    const k = rich ? 10 : 2, x = s > 0 ? 8.72 : -8.52; // and its curved ends
    for (let i = 0; i < k; i++) {
      const a = -OVER + (2 * OVER * i) / k, b = a + (2 * OVER) / k, h = 0.45, q: V[] = [[x, top(a) - h, a], [x, top(b) - h, b], [x, top(b) + 0.12, b], [x, top(a) + 0.12, a]];
      m.at(rich && i % 2 ? 0.95 : 1.05); if (s > 0) m.quad(q[2], q[1], q[0], q[3]); else m.quad(q[0], q[1], q[2], q[3]);
      if (rich) { const d: V = [x, (q[0][1] + q[1][1]) / 2 - 0.42, (a + b) / 2]; if (s > 0) m.tri(q[0], q[1], d); else m.tri(d, q[1], q[0]); }
    }
    if (rich) { for (const z of [-out(7), out(7) - 0.35]) { m.at(1); onEnd(m, s, z, z + 0.35, FLOOR, EAVE + 0.3, 0.05, 0.22); } m.at(1); onEnd(m, s, -out(4), out(4), FLOOR - 0.1, FLOOR + 0.3, 0.05, 0.25); }
  }
  if (rich) { for (const z of [-1.65, 1.35]) { m.at(1.06); onEnd(m, -1, z, z + 0.3, FLOOR, 9.9, 0.05, 0.3); } m.at(1.06); onEnd(m, -1, -1.9, 1.9, 9.8, 10.2, 0.05, 0.42); }
}
function roof(m: Model, n: number, ribs: number) {
  const X0 = -8.5, X1 = 8.7, one = (X1 - X0) / ribs;
  for (let j = 0; j < ribs; j++) for (let i = 0; i < n; i++) {
    const a = OVER - (2 * OVER * i) / n, b = OVER - (2 * OVER * (i + 1)) / n, x0 = X0 + j * one, x1 = x0 + one;
    m.at((j % 2 ? 0.95 : 1.03) + 0.05 * Math.sin((i / n) * 3.14)).quad([x0, top(a) + 0.12, a], [x1, top(a) + 0.12, a], [x1, top(b) + 0.12, b], [x0, top(b) + 0.12, b]);
  }
  const k = n > 4 ? 6 : 1; // underneath
  for (let i = 0; i < k; i++) { const a = -OVER + (2 * OVER * i) / k, b = a + (2 * OVER) / k; m.at(0.55).quad([X0, k > 1 ? top(a) : EAVE, a], [X1, k > 1 ? top(a) : EAVE, a], [X1, k > 1 ? top(b) : EAVE, b], [X0, k > 1 ? top(b) : EAVE, b]); }
}
export const WHEELS = [[-4.4, 2.65], [4.7, 2.15]] as const;
const SPOKES = 14;
/** A point on a wheel. */
const rimAt = (x: number, r: number, z: number, a: number, q: number): V => [x + q * Math.cos(a), r + q * Math.sin(a), z];
/** The rim stands between two radii. */
function rims(m: Model, rich: boolean) {
  for (const s of [1, -1]) for (const [x, r] of WHEELS) {
    const n = rich ? 22 : 7, z = s * 4.05, w = 0.15, lo = r - 0.33;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, ring = (o: number, q: number, e: number) => rimAt(x, r, z + s * o, e, q), face = (p: V[], tone: number) => { m.at(tone); if (s > 0) m.quad(p[0], p[1], p[2], p[3]); else m.quad(p[2], p[1], p[0], p[3]); };
      face([ring(w, lo, a), ring(w, r, a), ring(w, r, b), ring(w, lo, b)], 1.04);
      if (!rich) { if (r > 2.5) face([ring(w, r, b), ring(w, r, a), ring(-w, r, a), ring(-w, r, b)].reverse(), 0.8); continue; }
      face([ring(-w, lo, b), ring(-w, r, b), ring(-w, r, a), ring(-w, lo, a)], 0.85); face([ring(w, r, a), ring(-w, r, a), ring(-w, r, b), ring(w, r, b)], 0.7); face([ring(w, lo, b), ring(-w, lo, b), ring(-w, lo, a), ring(w, lo, a)], 0.7);
    }
    if (rich) { m.at(0.95); const hub = disc(x, r, 0.42, 8); hub.forEach((p, i) => { const q = hub[(i + 1) % 8]; if (s > 0) m.tri([x, r, z + 0.5], [p[0], p[1], z + 0.35], [q[0], q[1], z + 0.35]).quad([p[0], p[1], z - 0.3], [q[0], q[1], z - 0.3], [q[0], q[1], z + 0.35], [p[0], p[1], z + 0.35]); else m.tri([x, r, z - 0.5], [q[0], q[1], z - 0.35], [p[0], p[1], z - 0.35]).quad([p[0], p[1], z - 0.35], [q[0], q[1], z - 0.35], [q[0], q[1], z + 0.3], [p[0], p[1], z + 0.3]); }); }
  }
}
/** Every second spoke of all four wheels, so that they can go by turns in two paints. */
const spokes = (odd: number) => (m: Model, rich: boolean) => {
  for (const s of [1, -1]) for (const [x, r] of WHEELS) for (let i = odd; i < SPOKES; i += 2) {
    const a = ((i + 0.5) / SPOKES) * TAU, z = s * 4.05;
    if (rich) m.at(0.95).beam(rimAt(x, r, z, a, 0.3), rimAt(x, r, z, a, r - 0.28), 0.2, 0.2, false);
    else { const d = 0.11, c = Math.cos(a), e = Math.sin(a), q: V[] = [[x + e * d, r - c * d, z + s * 0.1], [x + c * (r - 0.3) + e * d, r + e * (r - 0.3) - c * d, z + s * 0.1], [x + c * (r - 0.3) - e * d, r + e * (r - 0.3) + c * d, z + s * 0.1], [x - e * d, r + c * d, z + s * 0.1]]; m.at(0.96); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  }
};
function gear(m: Model, rich: boolean) {
  for (const [x, r] of WHEELS) { m.at(0.8).beam([x, r, -4], [x, r, 4], 0.35, 0.35, false); m.at(0.9).box(x - 0.35, r + 0.1, -2.6, x + 0.35, FLOOR, 2.6, 'tb'); }
  m.at(0.85).beam([-5.4, 2.55, 0], [6, 2.55, 0], 0.35, 0.3, false);
  m.at(1).box(L, FLOOR - 0.15, -3, 9.1, FLOOR + 0.1, 3, 'l'); // the driver's platform and seat
  m.at(1.05).box(L + 0.1, 5.2, -2.4, 8.5, 5.45, 2.4, 'l');
  if (!rich) return;
  for (const z of [-2.1, 2.1]) m.at(0.85).box(L + 0.1, FLOOR, z - 0.1, 8.3, 5.2, z + 0.1, 'tb');
  m.at(0.95).beam([9.1, FLOOR, 0], [9.7, 4.5, 0], 0.15, 5.6);
  for (const z of [-2.4, 2.4]) m.at(0.9).beam([-6.6, FLOOR - 0.2, z], [6.8, FLOOR - 0.2, z], 0.4, 0.3, false);
  m.at(0.75).box(-1.9, 1.7, -1.7, 1.7, 2.5, 1.7).at(0.9).box(-2, 2.45, -1.8, 1.8, 2.6, 1.8); // the pan box, for pots
}
/** The shafts: lifted against the seat, or let down in front. */
const shafts = (up: boolean) => (m: Model, rich: boolean) => {
  const a: V = [7.2, 2.5, 1.5], b: V = up ? [10.9, 12.4, 1.5] : [11.9, 0.12, 1.5];
  for (const s of [1, -1]) { const p = (v: V): V => [v[0], v[1], s * v[2]]; if (rich) { const mid: V = [(a[0] + b[0]) / 2 + (up ? 0.3 : 0), (a[1] + b[1]) / 2 + 0.25, 1.75]; m.at(0.95).beam(p(a), p(mid), 0.26, 0.26, false).beam(p(mid), p(b), 0.24, 0.22); } else m.at(0.95).beam(p(a), p(b), 0.26, 0.24, false); }
  const t = up ? 0 : 0.16, c: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]; m.at(0.85).beam([c[0], c[1], -1.6], [c[0], c[1], 1.6], 0.24, 0.24, false).beam([5.8, 2.55, 0], c, 0.24, 0.24, false); // the bar between them, and the pole to the axle
};
const TREADS = 4;
const steps = (m: Model, rich: boolean) => {
  for (let i = 0; i < TREADS; i++) { const x = -7.5 - i * 0.85, y = FLOOR - 0.45 - i * 0.82; m.at(1 + 0.05 * (i % 2)).box(x - 0.75, y - 0.14, -1.35, x, y, 1.35, rich ? '' : 'rk'); }
  for (const z of rich ? [-1.3, 1.3] : [0]) m.at(0.85).beam([-7.1, FLOOR - 0.35, z], [-11, 0, z], rich ? 0.5 : 0.16, rich ? 0.14 : 2.4, rich);
};
function curtains(m: Model, rich: boolean) {
  for (const s of [1, -1]) for (const x of WINDOWS) {
    const w = WIN.wide / 2, { low, high } = WIN;
    if (!rich) { m.at(0.62); onSide(m, s, x - w, x + w, low, high, 0.14, 0.14); continue; }
    m.at(0.12); onSide(m, s, x - w, x + w, low, high, 0.09, 0.09);
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { // drawn aside, and narrower below
      const a = e * (w - (k * w * 0.94) / 4), b = e * (w - ((k + 1) * w * 0.94) / 4), lo = low + 0.05, hi = high, p = (t: number, y: number): V => [x + e * w + (t - e * w) * (y > lo + 0.5 ? 1 : 0.62), y, s * (out(y) + 0.12 + 0.05 * (k % 2))];
      m.at(k % 2 ? 0.94 : 1.08); const q = [p(a, lo), p(b, lo), p(b, hi), p(a, hi)]; if (s * e < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
    }
  }
}
function door(m: Model, rich: boolean) {
  const x = -L - 0.06;
  if (!rich) { m.at(0.97); onEnd(m, -1, -1.35, 1.35, FLOOR + 0.1, 9.8, 0.05, 0.12); return; }
  for (let i = 0; i < 5; i++) { m.at(0.95 + 0.1 * chance(i, 61)); onEnd(m, -1, -1.35 + i * 0.54 + 0.02, -0.81 + i * 0.54 - 0.02, FLOOR + 0.1, 9.8, 0.05, 0.14); }
  m.at(0.75); for (const y of [4.3, 6.5, 6.9, 9]) onEnd(m, -1, -1.3, 1.3, y, y + 0.28, 0.14, 0.22); // two halves, each on its own braces
  m.at(0.4).box(x - 0.34, 7.25, 0.85, x - 0.15, 7.5, 1.1);
}
/** A tin chimney through the roof, left of the door, under a cap. */
const stove = (m: Model, n: number) => { const z = -2.1, x = 1.2; m.lathe([[0.55, top(z) - 0.25], [0.34, top(z) + 0.35], [0.3, 13.9], [0.3, 13.9]], n, [0.8, 1, 1], x, z).lathe([[0.28, 13.75], [0.62, 13.95], [0, 14.7]], n, [0.6, 1.15], x, z); };
/** A box for clothes, lashed on. Its back is at z = 0. */
const trunk = (m: Model, rich: boolean) => {
  m.at(rich ? 1 : 0.88).box(-1.8, 0, 0, 1.8, 1.5, 1.5).at(rich ? 1.1 : 0.98); for (let i = 0; i < (rich ? 4 : 1); i++) { const n = rich ? 4 : 1, p = (t: number): V => [1.8, 1.5 + 0.4 * Math.sin(t * Math.PI), 1.5 - 1.5 * t], a = p(i / n), b = p((i + 1) / n); m.quad([-1.8, a[1], a[2]], a, b, [-1.8, b[1], b[2]]); }
  if (!rich) return;
  for (const s of [-1, 1]) { m.at(0.4).box(s * 1.05 - 0.09, -0.05, 0, s * 1.05 + 0.09, 1.95, 1.58, 'k'); m.at(0.7).box(s * 1.72 - 0.1, 0, 0, s * 1.72 + 0.1, 1.55, 1.56, 'k'); }
  m.at(0.35).slab(-0.2, 1.05, 1.5, 0.2, 1.45, 1.6);
};

// What fire and weather leave: the bed on its side on two wheels, as in Lord of Chaos, and the others in the ashes.
const ON = { x: -0.5, y: 3.3 };
const gearLeft = (m: Model, rich: boolean) => {
  const n = rich ? 9 : 2;
  for (let i = 0; i < n; i++) { const one = 6 / n, y = 0.15 + i * one, gap = rich ? 0.06 : 0, lost = rich ? 3.2 * chance(i, 77) ** 2 : 0.6; m.at(0.6 + 0.35 * chance(i, 78)).box(ON.x - 6.6, y + gap, -0.15, ON.x + 6.9 - lost, y + one - gap, 0.15); }
  for (const x of [-4.6, 4.4]) m.at(0.7).beam([x, 3.1, 0.2], [x, 3.1, 1.9], 0.4, 0.4).box(x - 0.35, 0.5, 0.15, x + 0.35, 5.7, 0.7, 'k');
  if (!rich) { m.at(0.3); for (const x of [-5, 5]) m.beam([x, 0.3, -0.3], [x, 0.3, -4.6], 0.3, 0.3, false); return; }
  for (let i = 0; i < 7; i++) { const x = ON.x - 6 + i * 2, h = 0.6 + 2.2 * chance(i, 79); m.at(0.3).beam([x, 0, -0.3 - 2.6 * chance(i, 80)], [x + 0.5, h, -2.6 - 2 * chance(i, 81)], 0.3, 0.3); } // the frame, burnt off
  for (let i = 0; i < 6; i++) { const a = chance(i, 82) * 6; m.at(0.32).beam([-3 + i * 1.3, 0.15, -3], [-3 + i * 1.3 + 2 * Math.cos(a), 0.3, -3 + 2 * Math.sin(a)], 0.22, 0.5); }
};
/** Two wheels still on the bed, turned to the sky, and two in the grass. [x, y, z, radius, lean] */
const LYING = [[-4.6, 3.1, 1.9, 2.6, 0], [4.4, 3.1, 1.9, 2.1, 0], [7.4, 0.25, -2.6, 2.1, 1.5], [-2, 0.3, 4.1, 2.5, 1.45]] as const;
const lying = ([x, y, z, , lean]: (typeof LYING)[number], a: number, q: number, o: number): V => { const u = q * Math.cos(a), v = q * Math.sin(a), c = Math.cos(lean), s = Math.sin(lean); return [x + u, y + v * c + o * s, z - v * s + o * c]; };
const rimsLeft = (m: Model, rich: boolean) => {
  for (const w of LYING) { const n = rich ? 20 : 8, r = w[3], lo = r - 0.33; for (let i = 0; i < n; i++) { if (w[4] && i > n * 0.8) continue; const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = (e: number, q: number, o: number) => lying(w, e, q, o); m.at(0.85).quad(p(a, lo, 0.15), p(a, r, 0.15), p(b, r, 0.15), p(b, lo, 0.15)); if (rich) m.quad(p(b, lo, -0.15), p(b, r, -0.15), p(a, r, -0.15), p(a, lo, -0.15)).at(0.6).quad(p(a, r, 0.15), p(a, r, -0.15), p(b, r, -0.15), p(b, r, 0.15)).quad(p(b, lo, 0.15), p(b, lo, -0.15), p(a, lo, -0.15), p(a, lo, 0.15)); } }
};
const spokesLeft = (odd: number) => (m: Model, rich: boolean) => {
  for (const w of LYING) for (let i = odd; i < SPOKES; i += 2) { if (w[4] && i > SPOKES * 0.7) continue; const a = ((i + 0.5) / SPOKES) * TAU, r = w[3] - 0.25; if (rich) m.at(0.85).beam(lying(w, a, 0.15, 0), lying(w, a, r, 0), 0.2, 0.2, false); else { const d = 0.1 / r; m.at(0.85).tri(lying(w, a, 0.1, 0.08), lying(w, a - d, r, 0.08), lying(w, a + d, r, 0.08)); } }
};

const both = (draw: (m: Model, rich: boolean) => void, keep?: number) => wagon((m) => draw(m, true), (m) => draw(m, false), keep);
/** The house on its wheels. `trim-blind` is for one without windows. */
export const houseWagon: Forms = {
  'wagon-box': both(box), 'wagon-trim': both((m, r) => trim(m, r, true), 0.5), 'wagon-trim-blind': both((m, r) => trim(m, r, false), 0.5),
  'wagon-roof': wagon((m) => roof(m, 14, 9), (m) => roof(m, 4, 1)),
  'wagon-curtains': both(curtains), 'wagon-door': both(door), 'wagon-stove': wagon((m) => stove(m, 9), (m) => stove(m, 5)),
  'wagon-steps': both(steps), 'wagon-shafts-up': both(shafts(true)), 'wagon-shafts': both(shafts(false)),
  'wagon-trunk': { size: [3.6, 1.95, 1.6], stretch: 1.3, fine: (m) => trunk(m, true), plain: (m) => trunk(m, false) },
};
/** What it rolls on. Cages roll on the same. */
export const wheels: Forms = { 'wagon-rims': both(rims), 'wagon-spokes': both(spokes(0)), 'wagon-spokes-b': both(spokes(1)), 'wagon-gear': both(gear) };
/** What ruin() leaves of them, if their paints are among what lasts. */
export const wrecked: Forms = { 'wagon-gear-broken': both(gearLeft), 'wagon-rims-broken': both(rimsLeft), 'wagon-spokes-broken': both(spokesLeft(0)), 'wagon-spokes-b-broken': both(spokesLeft(1)) };

// ---------- A cage on the same wheels ----------
const CAGE = { low: FLOOR, high: 9.8, half: 3.1, long: 6.9 };
function cageBed(m: Model, rich: boolean) {
  const { low, high, half, long } = CAGE;
  m.at(1).box(-long, low - 0.3, -half, long, low + 0.35, half);
  m.at(1.02).box(-long - 0.2, high, -half - 0.35, long + 0.2, high + 0.5, half + 0.35);
  for (const s of [-1, 1]) m.at(0.95).box(s > 0 ? long - 0.3 : -long, low + 0.35, -half, s > 0 ? long : -long + 0.3, high, half, 'tb');
  if (!rich) return;
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = -long + (i + 0.5) * (2 * long / 12), z = s * (half + 0.36); m.at(i % 2 ? 1.12 : 0.9); const q: V[] = [[x - 0.57, high, z], [x + 0.57, high, z], [x, high - 0.55, z]]; if (s > 0) m.tri(q[2], q[1], q[0]); else m.tri(q[0], q[1], q[2]); onEdge(m, s, x, low, half); }
  for (const s of [-1, 1]) for (const y of [5, 7.4]) m.at(1.1).box(s > 0 ? long : -long - 0.12, y, -half * 0.8, s > 0 ? long + 0.12 : -long, y + 0.9, half * 0.8);
}
const onEdge = (m: Model, s: number, x: number, low: number, half: number) => m.at(1.12).box(x - 0.2, low - 0.15, s > 0 ? half : -half - 0.06, x + 0.2, low + 0.2, s > 0 ? half + 0.06 : -half);
function cageBars(m: Model, rich: boolean) {
  const { low, high, half, long } = CAGE, n = rich ? 21 : 9;
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const x = -long + 0.5 + ((2 * long - 1) * (i + 0.5)) / n, z = s * (half - 0.15), w = rich ? 0.06 : 0.05; if (rich) m.at(1).box(x - w, low + 0.35, z - w, x + w, high, z + w, 'tb'); else { const q: V[] = [[x - w, low + 0.35, z], [x + w, low + 0.35, z], [x + w, high, z], [x - w, high, z]]; m.at(0.95).quad(q[0], q[1], q[2], q[3]).quad(q[2], q[1], q[0], q[3]); } } if (rich) for (const y of [5.2, 7.9]) m.at(0.9).beam([-long, y, s * (half - 0.15)], [long, y, s * (half - 0.15)], 0.2, 0.16, false); }
}
export const cage: Forms = {
  'cage-bed': both(cageBed), 'cage-bars': both(cageBars, 0.3),
  straw: { size: [13, 0.5, 5.8], stretch: 3, plain: (m) => m.at(0.95).box(-6.5, 0, -2.9, 6.5, 0.25, 2.9, 'b'), fine: (m) => { m.at(0.9).box(-6.5, 0, -2.9, 6.5, 0.2, 2.9, 'b'); for (let i = 0; i < 70; i++) { const x = -6.2 + 12.4 * chance(i, 1), z = -2.7 + 5.4 * chance(i, 2), a = chance(i, 3) * 6; m.at(0.85 + 0.35 * chance(i, 4)).beam([x - 0.5 * Math.cos(a), 0.22, z - 0.5 * Math.sin(a)].map((v, k) => (k === 2 ? Math.max(-2.85, Math.min(2.85, v)) : v)) as unknown as V, [Math.max(-6.4, Math.min(6.4, x + 0.5 * Math.cos(a))), 0.3 + 0.2 * chance(i, 5), Math.max(-2.85, Math.min(2.85, z + 0.5 * Math.sin(a)))], 0.07, 0.09, false); } } },
};
