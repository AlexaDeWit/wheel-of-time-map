// Parts for the grounds of the White Tower: its wall and gates, the guardhouse like a star, bridges over the stream and the
// ponds, and what Warders train with. Also the ring of arches round the Ogier Grove, and the iron fence inside it.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { gardenParts } from '../andor/garden-parts';
import { parts as andor } from '../andor/parts';
import { palaceParts as palace } from '../andor/palace-parts';
import { palaces as cairhien } from '../cairhien/palace-parts';
import { great } from '../cairhien/great-parts';
import { things as tarabon } from '../taraboner/things';
import { stone as works } from '../black-tower/stone-parts';

type P = readonly [number, number];
const TAU = Math.PI * 2;
const two = (size: Form['size'], stretch: Form['stretch'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

/** A length of the wall round the grounds, the same from both sides: dressed stone between piers, under a walk with a crest. */
export const WALL = { w: 48, h: 46, thick: 10 } as const;
function wall(m: Model, rich: boolean) {
  const X = WALL.w / 2, T = WALL.thick / 2, H = WALL.h, top = H - 6;
  for (const s of [1, -1]) {
    const q = (x0: number, y0: number, x1: number, y1: number, z: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]) : m.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]));
    if (rich) for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { m.at(0.94 + 0.08 * chance(i, j + (s > 0 ? 20 : 30))); const o = j % 2 ? 3 : 0, a = Math.max(-X, -X + i * 6 - o), b = i === 7 ? X : -X + (i + 1) * 6 - o; q(a, -3 + (j * (top + 3)) / 9, b, -3 + ((j + 1) * (top + 3)) / 9, T - 1); } else { m.at(0.98); q(-X, -3, X, top, T - 1); }
    const slab = (x0: number, y0: number, x1: number, y1: number, z: number, out = '') => (s > 0 ? m.box(x0, y0, T - 1, x1, y1, z, `k${out}`) : m.box(x0, y0, -z, x1, y1, -T + 1, `f${out}`));
    m.at(1); slab(-X, -3, X, 3, T + 0.8, rich ? 'b' : 'blr'); for (const x of [-X + 3, X - 3]) { m.at(1.03); slab(x - 3, 3, x + 3, top - 4, T + 0.4, 'tb'); } if (rich) { m.at(1.05); slab(-X, top - 4, X, top - 1.6, T + 0.6); } m.at(0.98); slab(-X, top - (rich ? 1.6 : 2.8), X, top, T + (rich ? 1.4 : 1), rich ? '' : 'lr');
    if (rich) for (let i = 0; i < 16; i++) { const x = -X + 1.5 + i * 3; m.at(0.85); slab(x - 0.6, top - 5.4, x + 0.6, top - 4, T + 0.3); }
    m.at(1); m.box(-X, top, s > 0 ? T - 0.6 : -T - 0.6, X, top + 2.6, s > 0 ? T + 0.6 : -T + 0.6, 'lrb');
    for (let i = 0; i < 6; i++) { const x = -X + 4 + i * 8; if (rich) { m.at(1.05).box(x - 2.2, top + 2.6, s > 0 ? T - 0.6 : -T - 0.6, x + 2.2, top + 4.6, s > 0 ? T + 0.6 : -T + 0.6, 'b'); for (const [a, b] of [[-2.2, 0], [0, 2.2]] as const) { const y0 = a < 0 ? top + 4.6 : top + 6, y1 = a < 0 ? top + 6 : top + 4.6, z0 = s > 0 ? T - 0.6 : -T - 0.6, z1 = z0 + 1.2; m.at(1.08).quad([x + a, top + 4.6, z1], [x + b, top + 4.6, z1], [x + b, y1, z1], [x + a, y0, z1]).quad([x + b, top + 4.6, z0], [x + a, top + 4.6, z0], [x + a, y0, z0], [x + b, y1, z0]).quad([x + a, y0, z1], [x + b, y1, z1], [x + b, y1, z0], [x + a, y0, z0]); } } else { const v = (u: number, up: number, z: number): V => [x + s * u, top + up, s * (T + z)]; /* slopes at the back, which closes it with no more faces */ m.at(1.05).quad(v(-2, 2.6, 0.6), v(2, 2.6, 0.6), v(2, 5.5, 0.6), v(-2, 5.5, 0.6)).quad(v(2, 2.6, -0.6), v(-2, 2.6, -0.6), v(-2, 5.5, 0.6), v(2, 5.5, 0.6)).tri(v(2, 2.6, 0.6), v(2, 2.6, -0.6), v(2, 5.5, 0.6)).tri(v(-2, 2.6, -0.6), v(-2, 2.6, 0.6), v(-2, 5.5, 0.6)); } }
  }
  m.at(1).quad([-X, top, T], [X, top, T], [X, top, -T], [-X, top, -T]);
}
/** A way through it under a round arch, in a piece of wall that is thicker and higher. */
export const WAY = { w: 44, h: 64, thick: 26, half: 10, spring: 17 } as const;
function way(m: Model, rich: boolean) {
  const { w, h, thick, half, spring } = WAY, X = w / 2, T = thick / 2, n = rich ? 16 : 4, p = (i: number, r: number = half): P => { const a = (i / n) * Math.PI; return [r * Math.cos(a), spring + r * Math.sin(a)]; };
  for (const s of [1, -1]) {
    const q = (a: P, b: P, c: P, d: P, z: number) => { const f = ([x, y]: P): V => [x * s, y, z * s]; m.quad(f(a), f(b), f(c), f(d)); };
    m.at(0.98); q([half, -3], [X, -3], [X, spring], [half, spring], T); q([-X, -3], [-half, -3], [-half, spring], [-X, spring], T); q([-X, h - 9], [X, h - 9], [X, h - 6], [-X, h - 6], T);
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1), e = ([x, y]: P): P => { const c = Math.min(X / Math.max(1e-6, Math.abs(x)), (h - 9 - spring) / Math.max(1e-6, y - spring)); return [x * c, spring + (y - spring) * c]; }, A = e(a), B = e(b), f = ([x, y]: P): V => [x * s, y, T * s]; m.at(0.98); q(a, A, B, b, T); if (Math.abs(A[0]) > X - 0.01 !== Math.abs(B[0]) > X - 0.01) m.tri(f(A), f([Math.sign(A[0] + B[0]) * X, h - 9]), f(B)); if (rich) { const o = p(i, half + 2.4), r = p(i + 1, half + 2.4), g = ([x, y]: P, z: number): V => [x * s, y, z * s]; m.at(i % 2 ? 1.08 : 0.9); m.quad(g(a, T + 0.7), g(o, T + 0.7), g(r, T + 0.7), g(b, T + 0.7)).at(0.8).quad(g(o, T), g(r, T), g(r, T + 0.7), g(o, T + 0.7)).quad(g(b, T), g(a, T), g(a, T + 0.7), g(b, T + 0.7)); } }
    m.at(1.04).box(-X - 0.6, h - 6, s > 0 ? T - 3 : -T - 1.6, X + 0.6, h - 3, s > 0 ? T + 1.6 : -T + 3, rich ? '' : 'lr'); for (let i = 0; i < 4; i++) m.at(1.05).box(-X + 2 + i * 10.8, h - 3, s > 0 ? T - 1.4 : -T - 1, -X + 9.6 + i * 10.8, h, s > 0 ? T + 1 : -T + 1.4, rich ? 'b' : 'lrb');
  }
  for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); m.at(0.6).quad([b[0], b[1], -T], [a[0], a[1], -T], [a[0], a[1], T], [b[0], b[1], T]); }
  for (const s of [1, -1]) { m.at(0.7); if (s > 0) m.quad([half, -3, -T], [half, -3, T], [half, spring, T], [half, spring, -T]); else m.quad([-half, -3, T], [-half, -3, -T], [-half, spring, -T], [-half, spring, T]); }
  m.at(0.97); m.quad([X, -3, T], [X, -3, -T], [X, h - 6, -T], [X, h - 6, T]).quad([-X, -3, -T], [-X, -3, T], [-X, h - 6, T], [-X, h - 6, -T]).at(1).quad([-X, h - 6, T], [X, h - 6, T], [X, h - 6, -T], [-X, h - 6, -T]);
}
/** One heavy leaf of a gate: planks, and broad iron straps over them as a part of its own. Its hinge is at x = 0. */
const gateTop = (x: number, W: number, H: number) => H - W + Math.sqrt(Math.max(0, W * W - (W - x) ** 2));
function gateLeaf(m: Model, rich: boolean) { const W = 10, H = 27, n = rich ? 8 : 3; for (let i = 0; i < n; i++) { const a = (i * W) / n, b = a + W / n, y0 = gateTop(a, W, H), y1 = gateTop(b, W, H); m.at(0.85 + 0.2 * chance(i, 4)).quad([a, 0, 0.5], [b, 0, 0.5], [b, y1, 0.5], [a, y0, 0.5]).quad([b, 0, -0.5], [a, 0, -0.5], [a, y0, -0.5], [b, y1, -0.5]).quad([a, y0, 0.5], [b, y1, 0.5], [b, y1, -0.5], [a, y0, -0.5]); } m.at(0.8).quad([W, 0, 0.5], [W, 0, -0.5], [W, H, -0.5], [W, H, 0.5]).quad([0, 0, -0.5], [0, 0, 0.5], [0, gateTop(0, W, H), 0.5], [0, gateTop(0, W, H), -0.5]); }
function straps(m: Model, rich: boolean) { for (let j = 0; j < 5; j++) { const y = 2 + j * 3.7; m.at(1).box(0, y, -0.75, 9.8, y + 1, 0.75); if (rich) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.at(1.2).lathe([[0, y + 0.1], [0.3, y + 0.5], [0, y + 0.9]], 5, undefined, 0.9 + i * 1.6, s * 0.72); } }

// ---- the guardhouse like a star ----
const R1 = 34, R0 = R1 / Math.sqrt(3), star = (i: number, k = 1): P => { const a = (i / 12) * TAU + Math.PI / 2, r = (i % 2 ? R0 : R1) * k; return [r * Math.cos(a), r * Math.sin(a)]; };
/** Its walls, a door in one notch and a window in each of the others. y = 0 is the ground. */
function starWalls(m: Model, rich: boolean) {
  const H = 15; for (let i = 0; i < 12; i++) { const a = star(i), b = star(i + 1), n = rich ? 5 : 1, r = rich ? 7 : 1; for (let u = 0; u < n; u++) for (let j = 0; j < r; j++) { const t0 = u / n, t1 = (u + 1) / n, p = (t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], y0 = -2 + (j * (H + 2)) / r, y1 = -2 + ((j + 1) * (H + 2)) / r; m.at(rich ? 0.9 + 0.18 * chance(u + i * 5, j) : 0.99).quad(p(t1, y0), p(t0, y0), p(t0, y1), p(t1, y1)); } const A = star(i, 1.05), B = star(i + 1, 1.05), v = (p: P, y: number): V => [p[0], y, p[1]]; m.at(1.06).quad(v(B, H - 1.4), v(A, H - 1.4), v(A, H), v(B, H)).at(0.6).quad(v(a, H - 1.4), v(A, H - 1.4), v(B, H - 1.4), v(b, H - 1.4)).at(1).tri(v(A, H), [0, H, 0], v(B, H)); }
}
/** Six gables that meet in one peak. */
function starRoof(m: Model, rich: boolean) {
  const H = 15, rows = rich ? 9 : 2; for (let i = 0; i < 12; i++) { const a = star(i, 1.08), b = star(i + 1, 1.08), odd = i % 2; for (let j = 0; j < rows; j++) { const at = (p: P, t: number): V => [p[0] * (1 - t), H * t, p[1] * (1 - t)], t0 = j / rows, t1 = (j + 1) / rows, lip = (v: V): V => (rich ? [v[0] * 1.015, v[1] + 0.3, v[2] * 1.015] : v), A = at(a, t0), B = at(b, t0), C = at(b, t1), D = at(a, t1); m.at((rich ? 0.92 + 0.16 * chance(i, j) : 1) * (odd ? 0.94 : 1.04)); if (j === rows - 1) m.tri(lip(B), lip(A), at(a, 1)); else m.quad(lip(B), lip(A), D, C); if (rich) m.at(0.55).quad(B, A, lip(A), lip(B)); } m.at(0.5).tri([a[0], 0, a[1]], [b[0], 0, b[1]], [0, 0, 0]); }
}

// ---- over water ----
/** A low bridge of one arch, its coping broad enough to sit on. It lies along x. */
function lowBridge(m: Model, rich: boolean) {
  const X = 13, Z = 4.6, n = rich ? 16 : 5, road = (x: number) => 0.3 + 2.5 * Math.cos((x / X) * (Math.PI / 2)) ** 0.9, under = (x: number) => (Math.abs(x) < 7 ? -1.2 + 2.9 * Math.sqrt(1 - (x / 7) ** 2) : -2);
  const xs = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n); if (rich) xs.push(-7, 7); xs.sort((a, b) => a - b); const rail = (x: number) => road(x) + 2;
  for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i]; if (b - a < 1e-3) continue; const u = (a + b) / 2, ua = Math.abs(u) < 7 ? under(Math.max(-6.99, Math.min(6.99, a))) : -2, ub = Math.abs(u) < 7 ? under(Math.max(-6.99, Math.min(6.99, b))) : -2;
    m.at(0.9 + 0.12 * chance(i, 3)).quad([a, ua, Z], [b, ub, Z], [b, rail(b), Z], [a, rail(a), Z]).quad([b, ub, -Z], [a, ua, -Z], [a, rail(a), -Z], [b, rail(b), -Z]).at(0.5).quad([a, ua, -Z], [b, ub, -Z], [b, ub, Z], [a, ua, Z]);
    m.at(1.08).quad([a, rail(a), Z], [b, rail(b), Z], [b, rail(b), Z - 1.5], [a, rail(a), Z - 1.5]).quad([a, rail(a), 1.5 - Z], [b, rail(b), 1.5 - Z], [b, rail(b), -Z], [a, rail(a), -Z]).at(0.85).quad([a, road(a), 1.5 - Z], [a, rail(a), 1.5 - Z], [b, rail(b), 1.5 - Z], [b, road(b), 1.5 - Z]).quad([b, road(b), Z - 1.5], [b, rail(b), Z - 1.5], [a, rail(a), Z - 1.5], [a, road(a), Z - 1.5]).at(0.95 + 0.08 * chance(i, 5)).quad([a, road(a), Z - 1.5], [b, road(b), Z - 1.5], [b, road(b), 1.5 - Z], [a, road(a), 1.5 - Z]); }
  for (const s of [-1, 1]) for (const z of [Z - 0.75, 0.75 - Z]) m.at(1).box(s * X - 0.9, -2, z - 0.9, s * X + 0.9, rail(X) + 0.5, z + 0.9, 'b');
}
/** A bridge that goes up like a hoop over the water lilies, its rails cut like lace. It lies along x. */
function lace(m: Model, rich: boolean) {
  const X = 19, Z = 3.6, H = 7, n = rich ? 18 : 5, y = (x: number) => H * (1 - (x / X) ** 2), at = (i: number) => -X + (2 * X * i) / n;
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), lo = (x: number) => Math.max(-1, y(x) - 1.3 - 0.9 * (x / X) ** 2); m.at(0.96 + 0.07 * (i % 2)).quad([a, y(a), Z], [b, y(b), Z], [b, y(b), -Z], [a, y(a), -Z]).at(0.55).quad([a, lo(a), -Z], [b, lo(b), -Z], [b, lo(b), Z], [a, lo(a), Z]).at(1.02).quad([a, lo(a), Z], [b, lo(b), Z], [b, y(b), Z], [a, y(a), Z]).quad([b, lo(b), -Z], [a, lo(a), -Z], [a, y(a), -Z], [b, y(b), -Z]);
    for (const z of [Z - 0.25, 0.25 - Z]) { m.at(1.06).beam([a, y(a) + 3.2, z], [b, y(b) + 3.2, z], 0.35, 0.5, i === 0 || i === n - 1); if (rich) m.at(1.06).beam([a, y(a) + 0.3, z], [b, y(b) + 0.3, z], 0.3, 0.4, false).at(0.98).beam([a, y(a) + 0.3, z], [b, y(b) + 3.1, z], 0.18, 0.2, false).beam([a, y(a) + 3.1, z], [b, y(b) + 0.3, z], 0.18, 0.2, false).at(1.05).box((a + b) / 2 - 0.35, (y(a) + y(b)) / 2 + 1.35, z - 0.18, (a + b) / 2 + 0.35, (y(a) + y(b)) / 2 + 2.05, z + 0.18); m.at(1).box(a - 0.15, y(a), z - 0.2, a + 0.15, y(a) + 3.2, z + 0.2, 'tb'); }
  }
}
/** Blades and blue heads that stand in the shallows. */
const iris = (flowers: boolean) => (m: Model) => { const n = 26; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 3.6 * Math.sqrt((i + 0.5) / n), x = r * Math.cos(a), z = r * Math.sin(a), h = 2.2 + 1.2 * chance(i, 2); if (!flowers) { const b = a + 1, w = 0.16, l = 0.5; m.at(0.85 + 0.25 * chance(i, 3)); const q: V[] = [[x - w * Math.sin(b), 0, z + w * Math.cos(b)], [x + w * Math.sin(b), 0, z - w * Math.cos(b)], [x + l * Math.cos(a), h, z + l * Math.sin(a)]]; m.tri(q[0], q[1], q[2]).tri(q[1], q[0], q[2]); } else if (i % 3 === 0) for (let k = 0; k < 3; k++) { const b = a + (k * TAU) / 3, t: V = [x + 0.45 * Math.cos(b), h + 0.3, z + 0.45 * Math.sin(b)], u: V = [x + 0.2 * Math.cos(b + 1.2), h + 0.75, z + 0.2 * Math.sin(b + 1.2)], c: V = [x, h, z]; m.at(1).tri(c, t, u).tri(t, c, u); } } };
/** A tub of stone for things that flower. */
const planter = (m: Model, rich: boolean) => m.at(1).lathe([[2.4, 0], [2.7, 0.5], [2.2, 0.9], [3, 2.6], [3.4, 2.8], [3.4, 3.2], [2.9, 3.2], [2.8, 2.7], [0, 2.7]], rich ? 18 : 8, [1, 1.05, 0.9, 1, 0.95, 1.06, 1.06, 0.6, 0.3]);

// ---- where Warders train ----
/** A stand with quarterstaffs leaning in a row. */
function staffs(m: Model, rich: boolean) { for (const x of [-4.4, 4.4]) { m.at(0.8).beam([x, 0, 1.6], [x, 5.2, 0], 0.4, 0.4).beam([x, 0, -1.6], [x, 5.2, 0], 0.4, 0.4); } m.at(0.9).beam([-4.9, 4.9, 0], [4.9, 4.9, 0], 0.4, 0.5).beam([-4.9, 0.8, 1.2], [4.9, 0.8, 1.2], 0.3, 0.6); const n = rich ? 12 : 4; for (let i = 0; i < n; i++) { const x = -3.9 + (i * 7.8) / (n - 1), w = rich ? 0.17 : 0.3; if (rich && i === 7) continue; m.at(1 + 0.25 * chance(i, 2)).beam([x + 0.4 * (chance(i, 3) - 0.5), 0.9, 1.5], [x, 7.2, -0.5], w, w); } }
/** A stand with two rails of practice swords: bundles of laths, their long hilts up. */
function swords(m: Model, rich: boolean) { for (const x of [-3.6, 3.6]) m.at(0.8).box(x - 0.2, 0, -0.9, x + 0.2, 4.6, 0.9, 'b'); for (const [y, z] of [[3.4, 0.6], [1, 0.6], [3.4, -0.6], [1, -0.6]] as const) m.at(0.9).beam([-3.8, y, z], [3.8, y, z], 0.28, 0.28, rich); for (const s of [1, -1]) for (let i = 0; i < (rich ? 9 : s > 0 ? 3 : 2); i++) { const x = -3.1 + (i * 6.2) / (rich ? 8 : s > 0 ? 2 : 1); if (rich && i === (s > 0 ? 3 : 6)) continue; m.at(1.15).beam([x, 0.2, s * 0.95], [x, 3.6, s * 0.85], 0.28, rich ? 0.3 : 0.5); if (rich) m.at(0.55).beam([x, 3.6, s * 0.85], [x, 4.7, s * 0.82], 0.22).at(0.7).box(x - 0.3, 3.5, s * 0.85 - 0.14, x + 0.3, 3.7, s * 0.85 + 0.14); } }
/** A post to strike at, its bark long gone. */
const pell = (m: Model, rich: boolean) => { m.at(0.95).lathe([[0.55, -1], [0.55, 2.6], [0.42, 3.4], [0.5, 4.3], [0.4, 5], [0.52, 6], [0, 6.2]], rich ? 9 : 5, [0.9, 1.1, 1.15, 1.1, 1.05, 1.2]); m.at(0.8).beam([-1.9, 4.5, 0], [1.9, 4.6, 0], 0.3); };

// ---- round the Grove ----
/** One arch of the ring, thirty feet high and twice as wide: two strands of stone that wind round each other like vines. */
function spiral(m: Model, rich: boolean) {
  const A = 28.5, H = 27.4, n = rich ? 52 : 11, sides = rich ? 6 : 4, turns = 5, mid = (t: number): V => [-A * Math.cos(t * Math.PI), H * Math.sin(t * Math.PI) ** 0.82, 0];
  for (const phase of [0, Math.PI]) {
    const centre = (i: number): V => { const t = i / n, [x, y] = mid(t), a = t * turns * TAU + phase, nx = -Math.cos(t * Math.PI), ny = Math.sin(t * Math.PI); return [x + nx * 1.35 * Math.cos(a), Math.max(0, y + ny * 1.35 * Math.cos(a)) + (i === 0 || i === n ? -1 : 0), 1.35 * Math.sin(a)]; };
    const ring = (i: number, k: number): V => { const c = centre(i), t = i / n, a = (k / sides) * TAU, r = 1.15 + 0.5 * Math.abs(Math.cos(t * Math.PI)) ** 3, nx = -Math.cos(t * Math.PI), ny = Math.sin(t * Math.PI); return [c[0] + r * nx * Math.cos(a), c[1] + r * ny * Math.cos(a), c[2] + r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) m.at(0.92 + 0.12 * (k % 2) + 0.04 * Math.sin(i)).quad(ring(i, k), ring(i, k + 1), ring(i + 1, k + 1), ring(i + 1, k));
  }
}
/** Twelve feet of stout iron bars, each with a tip like a razor. */
function pales(m: Model, rich: boolean) { const n = rich ? 16 : 6, T = rich ? 0.22 : 0.3; for (const y of [1.2, 11.2]) m.at(1).box(-6, y, -0.28, 6, y + 0.5, 0.28, 'lr'); for (let i = 0; i < n; i++) { const x = -6 + ((i + 0.5) * 12) / n; m.at(0.9 + 0.2 * (i % 2)).box(x - T, -0.5, -T, x + T, 13, T, 'tb'); const c: V = [x, 15, 0], w = rich ? 0.42 : 0.5; for (const [a, b] of [[[x - w, 13, 0.1], [x + w, 13, 0.1]], [[x + w, 13, -0.1], [x - w, 13, -0.1]]] as [V, V][]) m.at(1.3).tri(a, b, c); m.at(1.1).quad([x - w, 13, -0.1], [x + w, 13, -0.1], [x + w, 13, 0.1], [x - w, 13, 0.1]); } m.at(1).box(-6.35, -1, -0.45, -5.65, 14, 0.45, 'b').lathe([[0.4, 14], [0.7, 14.6], [0, 15.8]], 5, undefined, -6, 0); }
function lock(m: Model, rich: boolean) { m.at(1).box(-1.1, 5, 0.3, 1.1, 7.4, 1.1).at(0.4).box(-0.2, 5.7, 1.1, 0.2, 6.5, 1.14, 'k'); const n = rich ? 8 : 3; for (let i = 0; i < n; i++) { const p = (k: number): V => { const a = (k / n) * Math.PI; return [0.7 * Math.cos(a), 7.4 + 0.9 * Math.sin(a), 0.7]; }; m.at(1.1).beam(p(i), p(i + 1), 0.3); } for (const s of [-1, 1]) m.at(0.9).box(s * 0.5 - 0.25, -0.5, -0.4, s * 0.5 + 0.25, 15, 0.4); }

const pick = (kit: Forms, names: readonly string[], stretch?: number): Forms => Object.fromEntries(names.map((k) => [k, stretch ? { ...kit[k], stretch } : kit[k]]));
export const groundsParts: Forms = {
  ...pick(gardenParts, ['bed-leaves', 'bed-flowers', 'bush', 'bush-bloom', 'crown-bloom', 'stone-bench', 'fish']), ...pick(gardenParts, ['pond-rim', 'pond-water'], 3.2), ...pick(andor, ['hedge'], 1.6), ...pick(palace, ['fountain-bowls', 'fountain-falls'], 2.6),
  ...pick(tarabon, ['lilies', 'lily-flowers'], 2.2), ...pick(cairhien, ['crane'], 1.8), ...pick(great, ['scaffold']), ...pick(works, ['block-heap']),
  'precinct-wall': two([WALL.w, WALL.h, WALL.thick + 3], [1.5, 1.5, 1.5], wall), 'precinct-way': two([WAY.w + 1.2, WAY.h, WAY.thick + 3], 2.4, way), 'gate-leaf': two([10, 27, 1], 2.4, gateLeaf), 'gate-straps': two([10, 18, 1.5], 2.4, straps),
  'star-walls': two([R1 * 2, 15, R1 * 2], 1.3, starWalls), 'star-roof': two([R1 * 2.16, 15, R1 * 2.16], 1.3, starRoof),
  'low-bridge': two([28, 7, 9.2], 1.6, lowBridge), 'lace-bridge': two([38, 11, 7.2], 1.7, lace), 'iris-leaves': two([7.6, 3.6, 7.6], 2, iris(false)), 'iris-heads': two([7.6, 4.2, 7.6], 2, iris(true)), planter: two([6.8, 3.2, 6.8], 2, planter),
  'staff-stand': two([9.8, 7.3, 3.4], 1.4, staffs), 'lath-stand': two([7.6, 4.8, 2], 1.4, swords), 'strike-post': two([3.8, 6.2, 1.1], 1.4, pell),
  'grove-arch': two([60, 30, 5.4], 1.35, spiral), 'iron-pales': two([12.4, 15.8, 0.9], [1.5, 1.3, 1.6], pales), 'pale-lock': two([2.2, 15, 1.5], 1.4, lock),
};
