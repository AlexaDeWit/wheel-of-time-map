// The Black Tower's wall and gate. The double arch with its hanging spike, and a wall that is still coming up.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
export const two = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });

/** The gate: how wide, how high to its walk, how deep; where its arches spring, and where the spike between them ends. */
export const GATE = { w: 60, walk: 43, deep: 30, spring: 25, r: 13, tip: 19.5, open: 27 } as const;
/** The underside of the two arches, from left to right. */
const line = (n: number): [number, number][] => [-1, 1].flatMap((s) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = Math.PI * (1 - i / n); return [s * 13.5 + GATE.r * Math.cos(a) + (i === 0 && s < 0 ? -0.5 : 0) + (i === n && s > 0 ? 0.5 : 0), GATE.spring + GATE.r * Math.sin(a)]; }));
const doubleArch = (m: Model, rich: boolean) => {
  const { w, walk, deep, spring, r, tip, open } = GATE, z = deep / 2, n = rich ? 16 : 4, q = line(n);
  for (const s of [1, -1]) {
    const face = (x0: number, y0: number, x1: number, y1: number, top: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y1, z], [x1, top, z], [x0, top, z]) : m.quad([x1, y1, -z], [x0, y0, -z], [x0, top, -z], [x1, top, -z]));
    m.at(1); face(-w / 2, -1, -open, -1, walk); face(open, -1, w / 2, -1, walk);
    for (let i = 1; i < q.length; i++) face(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], walk);
  }
  m.at(0.7); for (const s of [1, -1]) { const x = s * open, a: V = [x, -1, s * z], b: V = [x, -1, -s * z]; m.quad(b, a, [x, spring, s * z], [x, spring, -s * z]); }
  for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], [bx, by] = q[i]; m.at(0.6).quad([bx, by, z], [ax, ay, z], [ax, ay, -z], [bx, by, -z]); }
  m.at(1.06).quad([-w / 2, walk, z], [w / 2, walk, z], [w / 2, walk, -z], [-w / 2, walk, -z]).at(0.9).box(-w / 2, -1, -z, w / 2, walk, z, 'fktb');
  // The keel between the arches, and the spike that hangs from its middle.
  m.at(0.85).box(-0.9, spring - 1.6, -z, 0.9, spring + 0.6, z, 'tkf');
  m.at(1).lathe(rich ? [[0, tip], [0.75, tip + 1.2], [1.95, tip + 3.2], [3, tip + 4.4], [3.75, tip + 4.8], [3.75, tip + 5.8], [2.85, tip + 6.2], [2.85, tip + 9], [0, tip + 11]] : [[0, tip], [3.45, tip + 5], [2.85, tip + 9], [0, tip + 11]], rich ? 8 : 5, rich ? [1.2, 1.1, 1, 1.3, 1.5, 1.2, 1, 1.1] : [1.1, 1.2, 1], 0, 0);
  if (!rich) return;
  for (const s of [1, -1]) {
    const on = (x: number, y: number, o: number): V => [s * x, y, s * (z + o)];
    for (const c of [-1, 1]) for (let i = 0; i < 15; i++) { // wedges round both arches
      const g = 0.012, a = Math.PI * (i / 15) + g, b = Math.PI * ((i + 1) / 15) - g, far = i === 7 ? 4.6 : 3.6, at = (t: number, d: number, o: number) => on(c * 13.5 + d * Math.cos(t), spring + d * Math.sin(t), o);
      const reach = (t: number) => { const u = Math.cos(t); return Math.abs(u) < 0.05 ? 99 : (u * c > 0 ? 16.4 : 13.5) / Math.abs(u) - r; }, cut = Math.min(far, reach(a), reach(b));
      m.at(i % 2 ? 1.35 : 1.15).quad(at(a, r, 0.5), at(a, r + cut, 0.5), at(b, r + cut, 0.5), at(b, r, 0.5)).at(1.5).quad(at(a, r + cut, 0.5), at(a, r + cut, 0), at(b, r + cut, 0), at(b, r + cut, 0.5)).at(0.6).quad(at(a, r, 0), at(a, r, 0.5), at(b, r, 0.5), at(b, r, 0));
    }
    m.at(1.5).quad(on(-30, 40.6, 0.7), on(30, 40.6, 0.7), on(30, 42, 0.7), on(-30, 42, 0.7)).at(0.5).quad(on(-30, 40.6, 0), on(30, 40.6, 0), on(30, 40.6, 0.7), on(-30, 40.6, 0.7)).at(1.7).quad(on(-30, 42, 0.7), on(30, 42, 0.7), on(30, 42, 0), on(-30, 42, 0));
    for (const e of [-1, 1]) for (let j = 0; j < 9; j++) { const x = e * 28.5; m.at(j % 2 ? 1.1 : 1.35).quad(on(x - 1.4, j * 2.8 + 0.1, 0.25), on(x + 1.4, j * 2.8 + 0.1, 0.25), on(x + 1.4, j * 2.8 + 2.7, 0.25), on(x - 1.4, j * 2.8 + 2.7, 0.25)); }
  }
};
/** One of the gates that came last: thick planks under bands of iron. Hinged at its left. */
const leaf = (m: Model, rich: boolean) => {
  m.at(0.9).box(-13.4, 0.3, -0.5, 13.4, 19.3, 0.5);
  for (const s of [1, -1]) { const o = (x0: number, y0: number, x1: number, y1: number, d: number) => (s > 0 ? m.box(x0, y0, 0.5, x1, y1, 0.5 + d, 'k') : m.box(x0, y0, -0.5 - d, x1, y1, -0.5, 'f'));
    if (rich) for (let i = 0; i < 12; i++) { m.at(0.95 + 0.25 * chance(i, 3)); o(-13.3 + i * 2.22, 0.4, -11.2 + i * 2.22, 19.2, 0.1); }
    for (let j = 0; j < 4; j++) { m.at(1.5); const y = 1.4 + j * 5.1; if (rich) { o(-13.4, y, 13.4, y + 1.3, 0.25); m.at(1.9); for (let i = 0; i < 12; i++) o(-12.5 + i * 2.22, y + 0.4, -12 + i * 2.22, y + 0.9, 0.45); } else m.quad([-13.4 * s, y, s * 0.6], [13.4 * s, y, s * 0.6], [13.4 * s, y + 1.3, s * 0.6], [-13.4 * s, y + 1.3, s * 0.6]); } }
};
/** Iron in the heads of both arches, over the gates. y = 0 is the top of the gates. */
const grate = (m: Model, rich: boolean) => {
  const low = GATE.tip, top = (x: number) => GATE.spring + Math.sqrt(Math.max(0, GATE.r ** 2 - (Math.abs(x) - 13.5) ** 2)) - low, step = rich ? 1.55 : 3.4;
  for (const s of [-1, 1]) for (let x = 1.6; x < 26.4; x += step) { const t = rich ? 0.2 : 0.3; if (rich) m.at(1).box(s * x - t, 0, -t, s * x + t, top(x), t, 'tb'); else m.at(1).quad([s * x - t, 0, 0], [s * x + t, 0, 0], [s * x + t, top(x), 0], [s * x - t, top(x), 0]).quad([s * x + t, 0, 0], [s * x - t, 0, 0], [s * x - t, top(x), 0], [s * x + t, top(x), 0]); }
  m.at(1.3).box(-27, -0.2, -0.5, 27, 0.5, 0.5); if (rich) for (const s of [-1, 1]) for (const y of [6, 12]) { const h = Math.sqrt(Math.max(0, GATE.r ** 2 - Math.max(0, y + low - GATE.spring) ** 2)); m.box(s * 13.5 - h, y, -0.3, s * 13.5 + h, y + 0.4, 0.3); }
};

/** A length of the wall as it came up: courses laid in steps, no two alike, nowhere over fifteen feet. */
const rising = (salt: number) => (m: Model, rich: boolean) => {
  const X = 6, Z = rich ? 3 : 1, w = 5, d = 30 / Z, one = (i: number, j: number) => 7.5 + 2.5 * Math.floor(chance(i + salt * 7, j + salt) * 2.99), high = (i: number, j: number): number => (i < 0 || i >= X || j < 0 || j >= Z ? -1 : rich ? one(i, j) : (one(i, 0) + one(i, 1) + one(i, 2)) / 3);
  for (let i = 0; i < X; i++) for (let j = 0; j < Z; j++) {
    const h = high(i, j), x = -15 + i * w, z = -15 + j * d; m.at(1.3 + 0.25 * chance(i, j + 3)).quad([x, h, z + d], [x + w, h, z + d], [x + w, h, z], [x, h, z]);
    for (const [di, dj, a, b] of [[0, 1, [x, z + d], [x + w, z + d]], [0, -1, [x + w, z], [x, z]], [1, 0, [x + w, z + d], [x + w, z]], [-1, 0, [x, z], [x, z + d]]] as const) { const g = high(i + di, j + dj); if (g < h) m.at(0.95).quad([a[0], g, a[1]], [b[0], g, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]); }
    if (!rich) continue;
    for (const s of [1, -1]) if (s > 0 ? j === Z - 1 : j === 0) for (let k = 0; k * 2.5 < h - 0.1; k++) { const e = k % 2 ? 1.2 : -1.2, o = 0.12 + 0.14 * chance(i + k, 5 + s), q = (u: number, y: number, v: number): V => [s * u, y, s * v], c = s * (x + w / 2) + e * 0, l = c - w / 2 + 0.1, r = c + w / 2 - 0.1, y0 = k * 2.5 + 0.1, y1 = y0 + 2.3; m.at(0.95 + 0.4 * chance(i * 3 + k, j + s + 9)).quad(q(l, y0, 15 + o), q(r, y0, 15 + o), q(r, y1, 15 + o), q(l, y1, 15 + o)).at(1.6).quad(q(l, y1, 15 + o), q(r, y1, 15 + o), q(r, y1, 15), q(l, y1, 15)).at(0.6).quad(q(r, y0, 15 + o), q(r, y0, 15), q(r, y1, 15), q(r, y1, 15 + o)).quad(q(l, y0, 15), q(l, y0, 15 + o), q(l, y1, 15 + o), q(l, y1, 15)); }
    if (h < 12 && chance(i, j + 40 + salt) < 0.45) m.at(1.5).box(x + 0.5, h, z + 2, x + 4.3, h + 1.9, z + 5, 'b'); // blocks waiting to be laid
  }
};
/** The first courses of a round tower, or of half of one. */
const ring = (half: boolean) => (m: Model, rich: boolean) => {
  const n = rich ? (half ? 14 : 28) : half ? 5 : 9, sweep = half ? Math.PI : TAU, R = 22, r = 15, top = (i: number) => 3 + 2.4 * Math.floor(2.99 * chance(Math.floor((i * 28) / n / 2) % 14, half ? 71 : 70)), p = (i: number, y: number, q: number): V => { const a = (i / n) * sweep; return [q * Math.cos(a), y, q * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const h = top(i), l = half && i === 0 ? -1 : top((i + n - 1) % n), g = half && i === n - 1 ? -1 : top((i + 1) % n);
    m.at(0.95 + 0.25 * chance(i, 6)).quad(p(i + 1, -1, R), p(i, -1, R), p(i, h, R), p(i + 1, h, R)).at(0.75).quad(p(i, -1, r), p(i + 1, -1, r), p(i + 1, h, r), p(i, h, r)).at(1.45).quad(p(i, h, r), p(i + 1, h, r), p(i + 1, h, R), p(i, h, R));
    if (l < h) m.at(1).quad(p(i, l, R), p(i, l, r), p(i, h, r), p(i, h, R)); if (g < h) m.at(1).quad(p(i + 1, g, r), p(i + 1, g, R), p(i + 1, h, R), p(i + 1, h, r));
    if (rich) for (let y = 2.4; y < h; y += 2.4) m.at(0.45).quad(p(i + 1, y - 0.1, R + 0.05), p(i, y - 0.1, R + 0.05), p(i, y + 0.1, R + 0.05), p(i + 1, y + 0.1, R + 0.05));
  }
};
/** Blocks in a heap, where a gateway let them fall. */
const heap = (m: Model, rich: boolean) => {
  const all: readonly (readonly [number, number, number, number])[] = [[-5, 0, 2, 0.1], [0, 0, 0, 0.3], [5, 0, 1, -0.2], [-2, 0, -5, 1.4], [4, 0, -5, 0.9], [-6, 0, -3, 0.6], [-2.5, 2.5, 1, 0.5], [3, 2.5, -0.5, 0.1], [0, 2.5, -4, 1.1], [0.5, 5, -0.6, 0.35]];
  for (const [x, y, z, t] of rich ? all : all.filter((_, i) => [0, 2, 3, 4, 5, 6, 9].includes(i))) { const c = Math.cos(t), s = Math.sin(t), a: V = [x - 2.4 * c, y + 1.25, z - 2.4 * s], b: V = [x + 2.4 * c, y + 1.25, z + 2.4 * s]; m.at(1 + 0.4 * chance(x + 7, z + 9)).beam(a, b, 2.5, 2.9); }
};
/** Grass and weeds in a seam of the stones. */
const weeds = (m: Model, rich: boolean) => { const n = rich ? 30 : 16; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 2.2 * Math.sqrt(chance(i, 20)), h = 0.9 + 1.5 * chance(i, 21), x = r * Math.cos(a) * 1.5, z = r * Math.sin(a), w = rich ? 0.13 : 0.5, t: V = [x + 0.5, h, z + 0.25]; m.at(0.85 + 0.4 * chance(i, 22)).tri([x - w, -0.2, z], [x + w, -0.2, z], t).tri([x + w, -0.2, z], [x - w, -0.2, z], t); } };
/** A roof on four posts, for two men to stand under on the wall. */
const post = (m: Model, rich: boolean) => {
  for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) m.at(0.85).box(x - 0.3, 0, z - 0.3, x + 0.3, 7.4, z + 0.3, 'tb');
  const e = 5, y = 7, p: V[] = [[-e, y, e], [e, y, e], [e, y, -e], [-e, y, -e]]; for (let i = 0; i < 4; i++) m.at(i % 2 ? 0.95 : 1.05).tri(p[i], p[(i + 1) % 4], [0, 10, 0]); m.at(0.45).quad(p[2], p[1], p[0], p[3]);
  if (!rich) return;
  for (let i = 0; i < 4; i++) for (let k = 1; k < 5; k++) { const a = p[i], b = p[(i + 1) % 4], t = k / 5, at = (v: V): V => [v[0] * t, 10 - 3 * t + 0.07, v[2] * t]; m.at(0.6).beam(at(a), at(b), 0.16, 0.2, false); }
  for (const s of [-1, 1]) m.at(1).box(s * 3.4 - 0.12, 0.6, -3.1, s * 3.4 + 0.12, 3.2, 3.1); m.at(0.9).box(-3.1, 0.6, -3.5, 3.1, 1, -3.3);
};
/** Polished stone: faces that lie quite flush, with only the finest seams. */
const polish = (m: Model) => { for (let j = 1; j < 9; j++) m.at(0.45).quad([-20, j * 5 - 0.07, 0.05], [20, j * 5 - 0.07, 0.05], [20, j * 5 + 0.07, 0.05], [-20, j * 5 + 0.07, 0.05]); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = -20 + i * 10 + (j % 2 ? 5 : 0); m.at(0.45).quad([x, j * 5, 0.05], [x + 0.14, j * 5, 0.05], [x + 0.14, j * 5 + 5, 0.05], [x, j * 5 + 5, 0.05]); const o = chance(i, j + 15); if (o > 0.62) m.at(1.25 + 0.5 * (o - 0.62)).quad([x + 0.2, j * 5 + 0.1, 0.03], [x + 9.9 - (j % 2 && i === 3 ? 5 : 0), j * 5 + 0.1, 0.03], [x + 9.9 - (j % 2 && i === 3 ? 5 : 0), j * 5 + 4.9, 0.03], [x + 0.2, j * 5 + 4.9, 0.03]); } };

export const stone: Forms = {
  'double-arch': { size: [60, 43, 31.4], stretch: 1.1, ...two(doubleArch) },
  'black-leaf': { size: [27, 19.5, 1.9], stretch: 1.2, ...two(leaf) }, 'arch-grate': { size: [54, 19, 1], stretch: 1.1, ...two(grate) },
  'rising-wall': { size: [30, 12.5, 30.5], stretch: [1.4, 1.25, 1.1], ...two(rising(1)) }, 'rising-b-wall': { size: [30, 12.5, 30.5], stretch: [1.4, 1.25, 1.1], ...two(rising(4)) },
  'basin-tower': { size: [44, 8, 44], stretch: 1.4, ...two(ring(false)) }, 'basin-bastion': { size: [44, 8, 22], stretch: 1.4, ...two(ring(true)) },
  'block-heap': { size: [16, 7.5, 11], stretch: 1.5, ...two(heap) }, weeds: { size: [7, 2.4, 4.6], stretch: 1.6, ...two(weeds) },
  'guard-post': { size: [10, 10, 10], stretch: 1.3, ...two(post) }, polish: { size: [40, 45, 0.1], stretch: [1.6, 1.6, 1.5], plain: 'bare', fine: polish },
};
