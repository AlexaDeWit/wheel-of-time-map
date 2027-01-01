// Malkier's own parts. From the books: seven towers that brushed the clouds, now jagged like hills (TGH 23, EotW 48), a city
// threaded with lakes, the Golden Crane, and a huge thing in the water (EotW 48). Every shape here is ours.
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';
import { borderland } from '../borderland/parts';
import type { Form, Forms } from '../format';
import { parts as kandor } from '../kandori/parts';
import { chance, type Model, type V } from '../model';
import { parts as saldaea } from '../saldaean/parts';
import { mine as shienar } from '../shienar/parts';

const TAU = Math.PI * 2, some = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** A point on a round wall: `a` round it, u sideways along it, `o` out from it. */
const on = (r: number, a: number) => (u: number, y: number, o: number): V => [(r + o) * Math.cos(a) - u * Math.sin(a), y, -((r + o) * Math.sin(a) + u * Math.cos(a))];

// ---------- The Seven Towers ----------
const N = 12, R = 46, T = 60;
/** One storey of a tower: twelve sides, a rib up each corner, and a pair of tall pointed lights in each side. */
const tier = (m: Model, rich: boolean) => {
  if (rich) m.at(1).lathe([[R + 1.5, -0.5], [R + 1.5, 2.5], [R, 3.5], [R - 1, T - 4], [R + 1.6, T - 2], [R + 1.6, T], [0, T]], N, [1.08, 1.05, 0.97, 0.78, 1.12, 1]);
  else m.at(1).lathe([[R + 0.8, -0.5], [R - 0.8, T - 4], [R + 1.6, T], [0, T]], N, [0.98, 0.95, 1]);
  for (let i = 0; i < N; i++) {
    const c = on(R, (i / N) * TAU), f = on(R * Math.cos(Math.PI / N), ((i + 0.5) / N) * TAU), w = 2.6;
    m.at(1.1).quad(c(-w, 0, 2.6), c(w, 0, 2.6), c(w * 0.8, T - 4, 1.4), c(-w * 0.8, T - 4, 1.4)).at(0.86).quad(c(w, 0, 2.6), c(w, 0, -2), c(w * 0.8, T - 4, -2.6), c(w * 0.8, T - 4, 1.4)).quad(c(-w, 0, -2), c(-w, 0, 2.6), c(-w * 0.8, T - 4, 1.4), c(-w * 0.8, T - 4, -2.6));
    for (const u of [-4.4, 4.4]) {
      const at = (x: number, y: number, o: number) => f(u + x, y, o);
      if (!rich) { m.at(0.25).quad(at(-1.6, 16, 0.3), at(1.6, 16, 0.3), at(0.9, 41, 0.3), at(-0.9, 41, 0.3)); continue; }
      m.at(0.2).quad(at(-1.5, 16, 0.25), at(1.5, 16, 0.25), at(1.5, 37, 0.2), at(-1.5, 37, 0.2)).tri(at(-1.5, 37, 0.2), at(1.5, 37, 0.2), at(0, 42, 0.2));
      for (const s of [-1, 1]) { m.at(1.16); const q = [at(s * 1.5, 15, 0.9), at(s * 2.5, 15, 0.9), at(s * 2.5, 37.4, 0.8), at(s * 1.5, 37, 0.8)], p = [at(s * 1.5, 37, 0.8), at(s * 2.5, 37.4, 0.8), at(0, 44.6, 0.8), at(0, 42.4, 0.8)]; for (const [a, b, d, e] of [q, p]) if (s > 0) m.quad(a, b, d, e); else m.quad(b, a, e, d); }
      m.at(1.14).quad(at(-2.8, 14, 1.3), at(2.8, 14, 1.3), at(2.8, 15.2, 1.3), at(-2.8, 15.2, 1.3)).at(1).quad(at(-0.14, 16, 0.5), at(0.14, 16, 0.5), at(0.14, 41, 0.5), at(-0.14, 41, 0.5));
    }
    if (rich) for (let k = 0; k < 9; k++) { const y = 3 + k * 6.2, w0 = 2.6 - 0.009 * y + 0.12, o = 2.6 - 0.021 * y + 0.12; m.at(0.7).quad(c(-w0, y, o), c(w0, y, o), c(w0, y + 0.35, o), c(-w0, y + 0.35, o)); }
    if (rich) for (let j = 0; j < 34; j++) { const y = 4.4 + Math.floor(j / 2) * 3.2, x = -9.4 + 9.6 * (j % 2) + 4 * chance(i, j), long = 2.4 + 2.6 * chance(j, i); if (y > 11 && y < 43 && Math.abs(x + long / 2) > 1.6) continue; m.at(0.9 + 0.2 * chance(i, j + 20)).quad(f(x, y, 0.35), f(x + long, y, 0.35), f(x + long, y + 2.6, 0.35), f(x, y + 2.6, 0.35)).at(0.72).quad(f(x, y - 0.3, -0.2), f(x + long, y - 0.3, -0.2), f(x + long, y, 0.35), f(x, y, 0.35)); }
  }
};
/** What is left of one: a hollow stump with a jagged top, open on one side. Its walls are as thick as a house. */
const jag = (i: number, n: number) => { const t = i / n; return 34 + 44 * Math.max(0, Math.sin(t * TAU + 0.7)) + 22 * Math.sin(t * 19) * Math.sin(t * 31 + 1) + 14 * (chance(Math.floor(t * 24), 5) - 0.5) - 26 * Math.exp(-(((t - 0.72) / 0.055) ** 2)); };
const stump = (m: Model, rich: boolean) => {
  const n = rich ? 72 : 24, rows = rich ? 7 : 2, deep = 11, high = (i: number) => Math.max(5, jag(i % n, n)), at = (i: number, y: number, r: number): V => { const a = ((i % n) / n) * TAU, k = (i * 24) / n, rib = k % 2 === 0 && rich ? 2 : 0; return [(r + rib) * Math.cos(a), y, -(r + rib) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const a = high(i), b = high(i + 1), o = (y: number) => R + 1.5 - y * 0.02;
    for (let j = 0; j < rows; j++) { const u = j / rows, v = (j + 1) / rows; m.at((rich ? 0.86 + 0.22 * chance(i, j) : 0.96) * (v > 0.9 ? 1.06 : 1)).quad(at(i, a * u, o(a * u)), at(i + 1, b * u, o(b * u)), at(i + 1, b * v, o(b * v)), at(i, a * v, o(a * v))); }
    for (let j = 0; j < (rich ? 5 : 1); j++) { const k = rich ? 5 : 1, u = j / k, v = (j + 1) / k; m.at(rich ? 0.55 + 0.12 * chance(i, j + 30) : 0.6).quad(at(i + 1, b * u, R - deep), at(i, a * u, R - deep), at(i, a * v, R - deep + 2), at(i + 1, b * v, R - deep + 2)); }
    m.at(1.12).quad(at(i, a, o(a)), at(i + 1, b, o(b)), at(i + 1, b, R - deep + 2), at(i, a, R - deep + 2));
  }
  m.at(0.6).lathe([[R - 3, 4], [R * 0.5, 9], [0, 12]], rich ? 18 : 6); // what fell inside
};
/** A walk that stands out round a tower, on arches, with battlements like the wings of birds. */
const crown = (m: Model, rich: boolean) => {
  const r = 40, n = 24;
  if (rich) m.at(1).lathe([[r - 5, 0], [r - 4.4, 5], [r, 10], [r, 15], [r - 2, 15], [r - 2, 12], [0, 12]], n, [0.9, 0.7, 1, 1.1, 0.7, 0.9]); else m.at(1).lathe([[r - 4.6, 0], [r - 0.3, 10], [r - 0.6, 15], [0, 13]], N, [0.85, 1, 0.9]);
  for (let i = 0; i < n; i++) {
    const f = on(r * (rich ? 1 : 0.985), ((i + 0.5) / n) * TAU), w = 3.1, d = (s: number): [number, number][] => [[s * w, 15], [s * w * 1.25, 20], [s * w * 0.4, 18.2]];
    m.at(1.06); const [a, b, c] = d(1), [p, q, t] = d(-1), z = (k: readonly [number, number], o: number) => f(k[0], k[1], o);
    if (!rich) { m.quad(z(p, 0.3), z(a, 0.3), z(b, 0.3), z(q, 0.3)); continue; }
    m.quad(z(p, 0), z(a, 0), z(c, 0), z(t, 0)).tri(z(a, 0), z(b, 0), z(c, 0)).tri(z(q, 0), z(p, 0), z(t, 0));
    m.at(0.72).quad(z(a, -1.6), z(p, -1.6), z(t, -1.6), z(c, -1.6)).tri(z(b, -1.6), z(a, -1.6), z(c, -1.6)).tri(z(p, -1.6), z(q, -1.6), z(t, -1.6)).at(1.15).quad(z(c, 0), z(b, 0), z(b, -1.6), z(c, -1.6)).quad(z(q, 0), z(t, 0), z(t, -1.6), z(q, -1.6)).quad(z(t, 0), z(c, 0), z(c, -1.6), z(t, -1.6));
    for (const e of [0, 0.5]) { const g = on(r - 4, ((i + e) / n) * TAU); m.at(1.02).quad(g(-0.9, 1, 1), g(0.9, 1, 1), g(0.9, 10, 4.6), g(-0.9, 10, 4.6)).at(0.75).quad(g(0.9, 1, 1), g(0.9, 1, -1), g(0.9, 10, -1), g(0.9, 10, 4.6)).quad(g(-0.9, 1, -1), g(-0.9, 1, 1), g(-0.9, 10, 4.6), g(-0.9, 10, -1)); }
  }
};
/** A block of the wall as it fell, courses and all. */
const fallen = (m: Model, rich: boolean) => {
  const c = Math.cos(0.5), s = Math.sin(0.5), p = (x: number, y: number, z: number): V => [x * c - y * s * 0.8, x * s * 0.8 + y * c + 3, z + 0.18 * y], X = [-15, 15], Y = [-6, 9], Z = [-5, 5];
  const wob = (x: number, y: number) => 2.6 * (chance(Math.round(x), Math.round(y) + 40) - 0.5), n = rich ? 6 : 2, k = rich ? 4 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const x0 = X[0] + (30 * i) / n, x1 = x0 + 30 / n, y0 = Y[0] + (15 * j) / k, y1 = y0 + 15 / k, top = (x: number, y: number) => (y > 8.9 ? y + wob(x, y) * (rich ? 1.4 : 0.8) : y);
    m.at(rich ? 0.9 + 0.2 * chance(i, j) : 1).quad(p(x0, y0, Z[1]), p(x1, y0, Z[1]), p(x1, top(x1, y1), Z[1]), p(x0, top(x0, y1), Z[1])).at(0.8).quad(p(x1, y0, Z[0]), p(x0, y0, Z[0]), p(x0, top(x0, y1), Z[0]), p(x1, top(x1, y1), Z[0]));
    if (j === k - 1) m.at(1.1).quad(p(x0, top(x0, y1), Z[1]), p(x1, top(x1, y1), Z[1]), p(x1, top(x1, y1), Z[0]), p(x0, top(x0, y1), Z[0]));
    for (const [e, x] of [[i === 0, x0], [i === n - 1, x1]] as const) if (e) { const q = [p(x, y0, Z[0]), p(x, y0, Z[1]), p(x, top(x, y1), Z[1]), p(x, top(x, y1), Z[0])]; m.at(0.85); if (i === 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[1], q[0], q[3], q[2]); }
  }
};

// ---------- Lakes ----------
/** A lake, or ground, with an uneven shore. Flat, 1 by 1, to be stretched. */
const shore = (from: number) => (m: Model) => { const n = 36, p = (i: number): V => { const a = ((i % n) / n) * TAU, r = 0.5 * (0.86 + 0.09 * Math.sin(a * 3 + from) + 0.05 * Math.sin(a * 5 + from * 2)); return [r * Math.cos(a), 1, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(1).tri([0, 1, 0], p(i + 1), p(i)); };
/** The thing in the lake: two coils of a body thicker than a man is tall, rows of fat tentacles, and a tail with a sting. */
const beast = (m: Model, rich: boolean) => {
  const k = rich ? 9 : 5, tube = (line: V[], r: (t: number) => number, sides = k) => { const n = line.length - 1, ring = (i: number, j: number): V => { const a = (j / sides) * TAU, [x, y, z] = line[i], q = line[Math.min(n, i + 1)], w = line[Math.max(0, i - 1)], dx = q[0] - w[0], dy = q[1] - w[1], l = Math.hypot(dx, dy) || 1, t = r(i / n); return [x - (dy / l) * Math.cos(a) * t, y + (dx / l) * Math.cos(a) * t, z + Math.sin(a) * t]; }; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) m.at(0.9 + 0.14 * (i % 2)).quad(ring(i, j), ring(i, j + 1), ring(i + 1, j + 1), ring(i + 1, j)); };
  for (const [x, w, h] of [[-26, 21, 9], [12, 16, 6]] as const) { // the coils
    const n = rich ? 16 : 4; tube(Array.from({ length: n + 1 }, (_, i): V => { const a = Math.PI * (i / n); return [x - w * Math.cos(a), -2 + h * Math.sin(a), 2 * Math.sin(a * 2)]; }), () => 3);
    for (const s of [-1, 1]) for (let i = 1; i < (rich ? 9 : 4); i++) { const a = (Math.PI * i) / (rich ? 9 : 4), b: V = [x - w * Math.cos(a), -2 + h * Math.sin(a), s * 2.6], e: V = [b[0] + 2 * chance(i, s + 3), b[1] + 2.6 + 2 * chance(i, s + 5), s * 6.4], f: V = [e[0] + 2, e[1] - 2.4 - 2 * chance(i, 8), s * 9]; if (rich) m.at(0.8).beam(b, e, 1.1, 1.1, false).beam(e, f, 0.7, 0.7); else m.at(0.8).tri(b, [b[0] + 1.6, b[1], b[2]], e).tri([b[0] + 1.6, b[1], b[2]], b, e); }
  }
  const n = rich ? 14 : 5; tube(Array.from({ length: n + 1 }, (_, i): V => { const t = i / n; return [36 + 9 * Math.sin(t * 2.6), -2 + 34 * t - 6 * t ** 4, 0]; }), (t) => 2.5 * (1 - 0.72 * t));
  m.at(1.25).lathe([[1.5, 25.5], [1.1, 27.5], [0, 33]], rich ? 8 : 5, undefined, 40.6, 0);
};

// ---------- The Golden Crane ----------
const turn = (points: readonly P[], k: number): P[] => points.map(([x, y]): P => [x * k, y * k]);
const big = (k: number, w: number, h: number, ...pieces: Piece[]): Form => ({ ...cut(...pieces.map(([t, points, out = 0.1]): Piece => [t, turn(points, k), out * 2])), size: [w * k, h * k, 0.3], stretch: 2.2 });
/** A crane in flight to the left: neck and legs stretched, one wing raised and one lowered. */
const crane = big(2, 3.4, 2.9,
  [1, [[-0.75, 1.3], [-0.3, 1.16], [0.35, 1.2], [0.75, 1.36], [0.3, 1.52], [-0.35, 1.52]], 0.13], // body
  [1.05, bar([-0.6, 1.4], [-1.25, 1.72], 0.13, 0.17)], [1.1, disc(-1.3, 1.75, 0.13, 8)], [0.9, [[-1.38, 1.82], [-1.7, 1.68], [-1.36, 1.69]]],
  [0.95, bar([0.6, 1.36], [1.68, 1.18], 0.05)], [0.95, bar([0.6, 1.3], [1.6, 1.04], 0.05)],
  ...[0, 1, 2, 3].map((i): Piece => [1.02 + 0.07 * (i % 2), [[-0.28 + i * 0.16, 1.42], [-0.05 + i * 0.16, 1.42], [0.34 + i * 0.3, 2.84 - i * 0.24], [0.16 + i * 0.26, 2.8 - i * 0.26]], 0.1 + 0.015 * i]),
  ...[0, 1, 2, 3].map((i): Piece => [0.86 + 0.07 * (i % 2), [[-0.05 + i * 0.15, 1.28], [-0.26 + i * 0.15, 1.28], [0.02 + i * 0.26, 0.12 + i * 0.2], [0.2 + i * 0.28, 0.16 + i * 0.22]], 0.08 + 0.015 * i]));

/** The flag's cloth, streaming along +x from its pole. The crane goes on both sides of it, 5 along and 2.2 up. */
const cloth = (m: Model, rich: boolean) => { const n = rich ? 14 : 4, p = (i: number, y: number): V => { const t = i / n; return [13 * t, y * (1 - 0.12 * t) - 0.9 * t * t + 0.9, 0.55 * Math.sin(t * 7.5) * t]; }; for (let i = 0; i < n; i++) m.at(rich ? 0.96 + 0.1 * Math.sin(i * 1.4) : 0.96).quad(p(i, 0), p(i + 1, 0), p(i + 1, 8), p(i, 8)).quad(p(i + 1, 0), p(i, 0), p(i, 8), p(i + 1, 8)); };

// ---------- The hall of the Crowning Stone ----------
/** The Stone: rough, waist high, flat on top, on a step. The rods lie on it. */
const crowning = (m: Model, rich: boolean) => {
  const n = rich ? 14 : 6; m.at(1.05).lathe([[5.6, -0.5], [5.6, 0.6], [4.6, 0.6], [4.6, 1.2], [0, 1.2]], rich ? 20 : 6);
  const p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, r = [3, 3.4, 3.1, 2.7][k] * (1 + 0.1 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 2)); return [r * Math.cos(a) * 1.2, [1.1, 2.2, 3.4, 4.2][k], -r * Math.sin(a)]; };
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) m.at(0.66 + (rich ? 0.1 * chance(i, k) : 0.05)).quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1));
  for (let i = 0; i < n; i++) m.at(0.84).tri([0, 4.25, 0], p(i, 3), p(i + 1, 3));
};
/** A rod laid down by a Great Lord, as long as a forearm is twice. */
const rod = (m: Model, rich: boolean) => { m.at(1).beam([-1.5, 0.12, 0], [1.5, 0.12, 0], 0.2, 0.2); if (rich) for (const x of [-1.5, 1.5]) m.at(1.3).beam([x - 0.1, 0.12, 0], [x + 0.1, 0.12, 0], 0.28, 0.28); };
/** One bay of the ring: two pillars' worth of a tall pointed arch with a carved head. Its front is at z = 2, its back at z = -2. */
const arch = (m: Model, rich: boolean) => {
  const n = rich ? 8 : 3, curve = (t: number): P => [5.6 * Math.cos((t * Math.PI) / 2) ** 0.9, 17 + 11 * Math.sin((t * Math.PI) / 2)], W = 8, H = 33;
  for (const z of [1, -1]) for (const s of [1, -1]) {
    const f = (a: P, b: P, c: P, d: P, o = 2) => { const v = (q: P): V => [s * q[0], q[1], z * o]; if (s * z > 0) m.quad(v(a), v(b), v(c), v(d)); else m.quad(v(b), v(a), v(d), v(c)); };
    m.at(0.98); f([5.6, 0], [W, 0], [W, 17], [5.6, 17]);
    for (let i = 0; i < n; i++) { const a = curve(i / n), b = curve((i + 1) / n), y = (t: number) => 17 + (H - 17) * t; m.at(1); f(a, [W, y(i / n)], [W, y((i + 1) / n)], b); if (rich) { m.at(1.14); f([a[0], a[1]], [a[0] + 1, a[1] + 0.7], [b[0] + 1, b[1] + 0.7], [b[0], b[1]], 2.35); } }
    m.at(1); f(curve(1), [W, H], [W, H], [0, H]);
  }
  for (const s of [1, -1]) { // the inside of the arch
    const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(b, a, d, c));
    m.at(0.72); q([s * 5.6, 0, -2], [s * 5.6, 0, 2], [s * 5.6, 17, 2], [s * 5.6, 17, -2]);
    for (let i = 0; i < n; i++) { const a = curve(i / n), b = curve((i + 1) / n); m.at(0.66); q([s * a[0], a[1], -2], [s * a[0], a[1], 2], [s * b[0], b[1], 2], [s * b[0], b[1], -2]); }
    if (rich) m.at(1.1).box(s * 7 - 1.7, 0, -2.6, s * 7 + 1.7, 1.6, 2.6, 'b').box(s * 7 - 1.5, 16, -2.5, s * 7 + 1.5, 17.4, 2.5); else m.at(1.1).box(s * 7 - 1.6, 0, -2.6, s * 7 + 1.6, 1.6, 2.6, 'bt');
  }
  m.at(1.12).box(-W - 0.2, H, -2.8, W + 0.2, H + 2, 2.8);
};
/** A harp on a stand, taller than who plays it. */
const harp = (m: Model, rich: boolean) => {
  const top = (t: number): V => [-1.5 + 3.1 * t, 4.9 - 1.5 * Math.sin(t * 2.2) * t + 0.3 * Math.sin(t * 6), 0], n = rich ? 10 : 3; m.at(1).beam([-1.5, 0.3, 0], [-1.5, 5, 0], 0.3, 0.3).beam([-1.5, 0.4, 0], [1.6, 3.9, 0], 0.5, 0.6);
  for (let i = 0; i < n; i++) m.at(1.08).beam(top(i / n), top((i + 1) / n), 0.3, 0.26, false);
  if (rich) for (let i = 1; i < 14; i++) { const t = i / 15, a = top(t); m.at(1.5).beam(a, [a[0], 0.4 + 3.5 * t, 0], 0.03, 0.03, false); } m.at(0.9).box(-1.9, 0, -0.8, 0.3, 0.3, 0.8, 'b');
};

export const parts: Forms = {
  ...kandor, ...shienar, ...some(borderland, ['spire', 'hoarding', 'little-roof']), ...some(saldaea, ['beast-horse', 'turret-cap']),
  'tower-tier': both([97, T, 97], tier, { stretch: [3.2, 1.6, 3.2] }), 'tower-crown': both([80, 20, 80], crown, { stretch: 2.2 }),
  /** What a ruin keeps of a tower's lowest storey. `terrace-stump` is the same, for a place that lies in ruins already. */
  'tower-tier-broken': both([99, 96, 99], stump, { stretch: [1.6, 2.2, 1.6] }), 'terrace-stump': both([99, 96, 99], stump, { stretch: [1.6, 2.2, 1.6] }),
  'terrace-fallen': both([40, 24, 14], fallen, { stretch: 2.5 }),
  /** Round ground of stone for something to stand on, with a step up it. */
  'terrace-round': { size: [100, 4, 100], stretch: [3, 2, 3], fine: (m) => m.lathe([[50, -1], [50, 1.9], [48.4, 2], [48.4, 3.6], [47.9, 4], [0, 4]], 48, [0.9, 1.1, 0.92, 1.12, 1]), plain: (m) => m.lathe([[49.8, -1], [48.6, 4], [0, 4]], 24, [0.95, 1]) },
  'terrace-shore': { size: [1, 1, 1], stretch: Infinity, fine: shore(0.4), plain: shore(0.4) }, 'terrace-lake': { size: [1, 1, 1], stretch: Infinity, fine: shore(2.1), plain: shore(2.1) },
  'beast-lake': both([96, 33, 18], beast),
  crane, 'crane-flag': both([13, 8.9, 1.1], cloth, { stretch: 2 }), 'crowning-stone': both([11.2, 4.3, 11.2], crowning), rod: both([3.2, 0.3, 0.3], rod), 'ring-arch': both([16.4, 35, 5.6], arch), harp: both([3.6, 5.3, 1.6], harp),
};
