// Saldaea's own parts. From the books: pointed domes and spires (KoD epilogue), houses like small keeps with little windows and
// sturdy doors, slate and nothing that burns (ToM 24, 28), balconies that bowmen shoot from (ToM 28), long white ice peppers
// (Companion). How each is made is ours. What the Borderlands build alike comes from ../borderland, ../shienar and ../kandori.
import { parts as andor } from '../andor/parts';
import { parts as murandy } from '../murandian/parts';
import { parts as amadicia } from '../amadician/parts';
import { parts as kandor } from '../kandori/parts';
import { borderland } from '../borderland/parts';
import { mine as shienar } from '../shienar/parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { emblems } from './emblems';

type P = readonly [number, number];
const TAU = Math.PI * 2, some = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));

// ---------- Pointed domes and spires ----------
/** Widest just over its foot, then drawn up into a needle. */
const OGEE: readonly P[] = [[18.4, 0], [19.6, 2], [20, 5], [19.5, 8.5], [18, 12.5], [15.6, 16.5], [12.5, 20.5], [9.3, 24.4], [6.5, 28.4], [4.3, 32.6], [2.7, 37], [1.5, 42], [0.6, 48]];
const dome = (m: Model, rich: boolean) => {
  if (!rich) { m.at(0.98).lathe(OGEE.filter((_, i) => [0, 2, 5, 8, 10].includes(i)).concat([[0, 48]]), 12); return; }
  m.at(1).lathe([...OGEE, [0, 48.2]], 32, [...OGEE.slice(1).map((_, k) => 0.95 + 0.07 * (k % 2)), 1]);
  for (let i = 0; i < 16; i++) { // a raised seam up each side of every sheet
    const a = ((i + 0.5) / 16) * TAU, e = 0.3, at = (k: number, s: number, o: number): V => { const [r, y] = OGEE[k], q = r + o, w = (s * e * (0.4 + (0.6 * r) / 20)) / Math.max(r, 1); return [q * Math.cos(a + w), y, -q * Math.sin(a + w)]; };
    for (let k = 0; k < 10; k++) m.at(1.16).quad(at(k, -1, 0.45), at(k, 1, 0.45), at(k + 1, 1, 0.45), at(k + 1, -1, 0.45)).at(0.68).quad(at(k, 1, 0.45), at(k, 1, -0.2), at(k + 1, 1, -0.2), at(k + 1, 1, 0.45)).quad(at(k, -1, -0.2), at(k, -1, 0.45), at(k + 1, -1, 0.45), at(k + 1, -1, -0.2));
  }
};
/** What is left of one: some of its shell, standing in the heap. */
const shard = (m: Model, rich: boolean) => {
  const n = rich ? 20 : 6, by = rich ? 1 : 2, p = (i: number, k: number, r: number): V => { const a = 0.4 + (i / n) * 3.4; return [(OGEE[k][0] - r) * Math.cos(a), OGEE[k][1] - 1, -(OGEE[k][0] - r) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const top = 2 + Math.round(4.5 * Math.sin(((i + 0.5) / n) * Math.PI) + 1.6 * (chance(Math.floor((i * 20) / n), 7) - 0.5)); for (let k = 0; k < top; k += by) m.at(0.93 + 0.08 * (k % 2)).quad(p(i, k, 0), p(i + 1, k, 0), p(i + 1, k + by, 0), p(i, k + by, 0)).at(0.6).quad(p(i + 1, k, 0.9), p(i, k, 0.9), p(i, k + by, 0.9), p(i + 1, k + by, 0.9)); }
};
/** A drum for a dome to stand on, with pointed lights round it. */
const collar = (m: Model, rich: boolean) => {
  const r = 18, h = 12;
  if (rich) m.at(1).lathe([[r, -1], [r, h - 1.6], [r + 1.3, h - 0.8], [r + 1.3, h], [0, h]], 32, [0.98, 0.8, 1.1, 1]); else m.at(0.98).lathe([[r, -1], [r, h - 1], [r + 1.3, h], [0, h]], 12);
  const many = 12;
  for (let i = 0; i < many; i++) {
    const a = (i / many) * TAU, at = (u: number, y: number, o: number): V => [(r + o) * Math.cos(a) - u * Math.sin(a), y, -((r + o) * Math.sin(a) + u * Math.cos(a))];
    if (!rich) { m.at(0.3).tri(at(-1.3, 2, 0.1), at(1.3, 2, 0.1), at(0, 9.4, 0.1)); continue; }
    m.at(1.12).quad(at(-2, 1.4, 0.25), at(2, 1.4, 0.25), at(2, 6.4, 0.25), at(-2, 6.4, 0.25)).tri(at(-2, 6.4, 0.25), at(2, 6.4, 0.25), at(0, 10, 0.25)).at(0.2).quad(at(-1.3, 2, 0.35), at(1.3, 2, 0.35), at(1.3, 6.3, 0.35), at(-1.3, 6.3, 0.35)).tri(at(-1.3, 6.3, 0.35), at(1.3, 6.3, 0.35), at(0, 8.9, 0.35));
  }
};
/** A tall spire with eight sides. */
const needle = (m: Model, rich: boolean) => {
  const line: P[] = [[5.6, 0], [5.9, 1.2], [5, 3], [4.1, 12], [3, 26], [1.8, 42], [0.5, 58], [0, 60]];
  if (!rich) { m.at(0.99).lathe([[5.7, 0], [4.1, 12], [1.8, 42], [0, 60]], 8); return; }
  m.at(1).lathe(line, 8, [0.8, 1.1, 0.96, 1, 0.97, 1, 1.05]);
  for (const [r, y] of [[4.15, 11.6], [3.05, 25.6], [1.85, 41.6]]) m.at(1.18).lathe([[r, y], [r + 0.45, y + 0.35], [r + 0.4, y + 0.9], [r - 0.1, y + 1.1]], 8);
};
/** A rod through three balls, for the point of a dome. y = 0 is where the dome ends. */
const finial = (m: Model, n: number) => m.at(1).lathe([[0.3, -1], [0.3, 0.8], [1.3, 1.9], [0.35, 3.1], [0.3, 4], [0.9, 4.9], [0.25, 5.8], [0.2, 6.6], [0.5, 7.2], [0.15, 7.8], [0, 12]], n, [1, 0.85, 1.15, 1, 0.85, 1.15, 1, 0.9, 1.15, 1]);

// ---------- Turrets on a house's corners ----------
/** Carried on rings of stone that widen as they rise. Its middle stands on the corner itself. */
const turret = (m: Model, rich: boolean) => {
  const n = rich ? 20 : 9;
  if (!rich) m.at(0.97).lathe([[0, 0], [3.9, 6], [3.9, 19], [4.4, 20], [0, 20]], n, [0.78, 1, 1.05, 1]);
  else {
    m.at(1).lathe([[0, 0], [1, 0.4], [1, 1.2], [2, 1.9], [2, 2.8], [3, 3.5], [3, 4.4], [4, 5.2], [4, 6.2], [3.8, 6.4], [3.8, 18.2], [4.3, 18.8], [4.3, 20], [0, 20]], n, [0.6, 0.95, 0.62, 0.98, 0.64, 1, 0.66, 1.1, 1.08, 0.98, 0.8, 1.12, 1]);
    for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) if (chance(i, j + 12) < 0.3) { const a = ((i + (j % 2) / 2 + 0.06) / n) * TAU, b = ((i + (j % 2) / 2 + 0.94) / n) * TAU, p = (t: number, y: number): V => [3.95 * Math.cos(t), y, -3.95 * Math.sin(t)], y = 6.6 + j * 1.95; m.at(0.96 + 0.14 * chance(i, j)).quad(p(a, y + 0.06), p(b, y + 0.06), p(b, y + 1.86), p(a, y + 1.86)); }
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, o = rich ? 4.02 : 3.95, p = (u: number, y: number): V => [o * Math.cos(a) - u * Math.sin(a), y, -(o * Math.sin(a) + u * Math.cos(a))]; m.at(0.16).quad(p(-0.22, 10), p(0.22, 10), p(0.22, 14.6), p(-0.22, 14.6)); }
};
/** Its roof: a steep cone in scales of slate. */
const cap = (m: Model, rich: boolean) => {
  const R = 5, H = 14, n = rich ? 18 : 9, K = 9;
  m.at(rich ? 0.62 : 0.95).lathe([[R, 0], [0, H]], n); m.at(0.5).lathe([[0, 0], [R, 0]], n);
  if (rich) for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) { const a = k / K, b = (k + 1) / K, t0 = (i + (k % 2) / 2) / n, t1 = t0 + 1 / n, p = (t: number, v: number, l: number): V => [(R * v + l) * Math.cos(t * TAU), H * (1 - v) + l * 0.4, -(R * v + l) * Math.sin(t * TAU)], lift = 0.16 + 0.06 * chance(i, k); m.at(0.95 + 0.14 * chance(i + 3, k)).quad(p(t0, b, lift), p(t1, b, lift), p(t1, a, 0.03), p(t0, a, 0.03)); }
  m.at(1.1).lathe([[0.28, H - 1], [0.24, H + 0.4], [0.5, H + 0.9], [0, H + 2.4]], 5);
};

// ---------- Walls and openings ----------
/** The foot of a house, sloped so that nothing can shelter against it. */
const talus: Form = {
  size: [9, 4.2, 1.5], stretch: 1.7,
  fine: (m) => {
    m.at(0.66).quad([-4.5, -1, 1.5], [4.5, -1, 1.5], [4.5, 4.2, 0.1], [-4.5, 4.2, 0.1]).at(0.8).tri([4.5, -1, 1.5], [4.5, -1, 0], [4.5, 4.2, 0]).tri([-4.5, -1, 0], [-4.5, -1, 1.5], [-4.5, 4.2, 0]);
    const z = (y: number) => 1.5 - ((y + 1) / 5.2) * 1.4 + 0.1;
    for (let j = 0; j < 4; j++) { const n = j % 2 ? 4 : 3, y0 = -1 + j * 1.3 + 0.06, y1 = y0 + 1.18; for (let i = 0; i < n; i++) { const x0 = -4.5 + (i * 9) / n + 0.06, x1 = -4.5 + ((i + 1) * 9) / n - 0.06; m.at(0.95 + 0.13 * chance(i, j + 4)).quad([x0, y0, z(y0)], [x1, y0, z(y0)], [x1, y1, z(y1)], [x0, y1, z(y1)]); } }
  },
  plain: (m) => m.at(0.97).quad([-4.5, -1, 1.55], [4.5, -1, 1.55], [4.5, 4.2, 0.1], [-4.5, 4.2, 0.1]).tri([4.5, -1, 1.5], [4.5, -1, 0], [4.5, 4.2, 0]).tri([-4.5, -1, 0], [-4.5, -1, 1.5], [-4.5, 4.2, 0]),
};
/** A pointed opening, its sides bending in and then up as the domes do: half of its outline, from the foot. */
const POINT: readonly P[] = [[1, 0], [1, 0.56], [0.94, 0.66], [0.78, 0.75], [0.5, 0.83], [0.24, 0.9], [0, 1]];
const pointed = (m: Model, x: number, w: number, y: number, h: number, z: number, steps = POINT) => { for (let i = 1; i < steps.length; i++) { const [a, p] = steps[i - 1], [b, q] = steps[i]; if (b > 0) m.quad([x - a * w, y + p * h, z], [x + a * w, y + p * h, z], [x + b * w, y + q * h, z], [x - b * w, y + q * h, z]); else m.tri([x - a * w, y + p * h, z], [x + a * w, y + p * h, z], [x, y + q * h, z]); } };
const FEW = POINT.filter((_, i) => i === 0 || i === 1 || i === 3 || i === 6);
/** The stone round it, standing out from the wall. */
const surround = (m: Model, w: number, h: number, t: number, out: number) => {
  for (const s of [1, -1]) for (let i = 1; i < POINT.length; i++) {
    const [a, p] = POINT[i - 1], [b, q] = POINT[i], k = (w + t) / w, top = (h + t * 1.6) / h, I = (u: number, y: number, z: number): V => [s * u * w, y * h, z], O = (u: number, y: number, z: number): V => [s * u * w * k, y * h * top, z];
    const f = (c: V, d: V, e: V, g: V) => (s > 0 ? m.quad(c, d, e, g) : m.quad(g, e, d, c));
    m.at(0.97 + 0.1 * (i % 2)); f(I(a, p, out), O(a, p, out), O(b, q, out), I(b, q, out));
    m.at(0.72); f(I(a, p, 0), I(a, p, out), I(b, q, out), I(b, q, 0)); m.at(1); f(O(a, p, out), O(a, p, 0), O(b, q, 0), O(b, q, out));
  }
};
/** A tall pointed window for a palace: y = 0 is the underside of its sill. */
const light: Form = {
  size: [5.6, 11.6, 0.9], stretch: 1.5,
  fine: (m) => { const was = new Shifted(m, 0.7); pointed(was.m.at(0.18), 0, 1.9, 0.7, 9.8, 0.1); was.run(() => surround(m, 1.9, 9.8, 0.7, 0.55)); m.at(1.1).slab(-2.8, 0, 0, 2.8, 0.7, 0.9).at(0.9).slab(-0.14, 0.7, 0.1, 0.14, 9.4, 0.32); for (const y of [3, 5.4, 7.5]) m.slab(-1.8, y, 0.1, 1.8, y + 0.2, 0.28); },
  plain: (m) => { pointed(m.at(1), 0, 2.6, 0.2, 11.3, 0.3, FEW); pointed(m.at(0.25), 0, 1.9, 0.7, 9.8, 0.42, FEW); m.at(1.1).slab(-2.8, 0, 0, 2.8, 0.7, 0.8); },
};
/** Moves what is drawn inside `run` up by so much. */
class Shifted { constructor(readonly m: Model, private readonly by: number) {} run(draw: () => void) { const from = this.m.pos.length; draw(); for (let i = from + 1; i < this.m.pos.length; i += 3) (this.m.pos as number[])[i] += this.by; } }
/** The great door of a palace: the stone, and the two leaves that fill it. */
const gatehood: Form = {
  size: [17, 24, 1.8], stretch: 1.5,
  fine: (m) => { surround(m, 6, 18.5, 1.4, 1.2); surround(m, 7.3, 20.8, 0.9, 0.7); for (const s of [-1, 1]) m.at(1.05).slab(s * 7.6 - 0.9, -0.5, 0, s * 7.6 + 0.9, 1.6, 1.8).at(1.1).slab(s * 7.6 - 0.9, 10.6, 0, s * 7.6 + 0.9, 11.7, 1.5); },
  plain: (m) => { for (const s of [1, -1]) for (let i = 1; i < FEW.length; i++) { const [a, p] = FEW[i - 1], [b, q] = FEW[i], f = (c: V, d: V, e: V, g: V) => (s > 0 ? m.quad(c, d, e, g) : m.quad(g, e, d, c)); m.at(1); f([s * a * 6, p * 18.5, 1], [s * a * 8.2, p * 22.3, 1], [s * b * 8.2, q * 22.3, 1], [s * b * 6, q * 18.5, 1]); } for (const s of [-1, 1]) m.at(1.05).slab(s * 7.6 - 0.9, -0.5, 0, s * 7.6 + 0.9, 1.6, 1.8); },
};
const gateleaves: Form = {
  size: [12, 18.5, 0.7], stretch: 1.5,
  fine: (m) => { pointed(m.at(0.95), 0, 6, 0, 18.5, 0.2); m.at(0.3).slab(-0.08, 0, 0.1, 0.08, 17.6, 0.3); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = s * (1.6 + i * 2.5), y = 0.8 + j * 2.7; m.at(1.12).slab(x - 1, y, 0.1, x + 1, y + 2.1, 0.42).at(0.85).slab(x - 0.6, y + 0.4, 0.3, x + 0.6, y + 1.7, 0.55); } for (const y of [0.1, 11.3]) m.at(0.6).slab(-5.9, y, 0.1, 5.9, y + 0.5, 0.5); },
  plain: (m) => { pointed(m.at(1), 0, 6, 0, 18.5, 0.35, FEW); m.at(0.3).slab(-0.1, 0, 0.1, 0.1, 17, 0.42); },
};
/** A stone balcony for bowmen: a solid front with slits in it, on three brackets. y = 0 is the foot of those. */
const balcony: Form = {
  size: [10, 7.4, 4], stretch: 1.5,
  fine: (m) => {
    for (const x of [-3.8, 0, 3.8]) m.at(0.82).box(x - 0.55, 0, 0, x + 0.55, 1.2, 1.3, 'k').at(0.9).box(x - 0.55, 1.2, 0, x + 0.55, 2.4, 2.7, 'k');
    m.at(1.08).box(-5, 2.4, 0, 5, 3, 4, 'k').at(1).box(-4.8, 3, 3.1, 4.8, 6.9, 3.8, 'b').at(0.96); for (const s of [-1, 1]) m.box(s * 4.45 - 0.35, 3, 0, s * 4.45 + 0.35, 6.9, 3.1, 'kfb');
    m.at(1.12).box(-5, 6.9, 2.9, 5, 7.4, 4); for (const s of [-1, 1]) m.box(s * 4.5 - 0.5, 6.9, 0, s * 4.5 + 0.5, 7.4, 2.9, 'kf');
    for (const x of [-2.9, 0, 2.9]) m.at(0.18).quad([x - 0.17, 3.6, 3.84], [x + 0.17, 3.6, 3.84], [x + 0.17, 6.2, 3.84], [x - 0.17, 6.2, 3.84]).at(1.1).slab(x - 0.55, 3.3, 3.8, x - 0.25, 6.5, 3.95).slab(x + 0.25, 3.3, 3.8, x + 0.55, 6.5, 3.95);
  },
  plain: (m) => { for (const x of [-3.8, 0, 3.8]) m.at(0.86).box(x - 0.55, 0, 0, x + 0.55, 2.4, 2, 'ktb'); m.at(1.02).box(-4.9, 2.4, 0, 4.9, 7.3, 3.9, 'kt').quad([-4.5, 4, 3.4], [4.5, 4, 3.4], [4.5, 4, 0], [-4.5, 4, 0]); for (const x of [-2.9, 0, 2.9]) m.at(0.2).quad([x - 0.17, 3.6, 3.96], [x + 0.17, 3.6, 3.96], [x + 0.17, 6.2, 3.96], [x - 0.17, 6.2, 3.96]); },
};

// ---------- Horses ----------
/** Rings along a line: a tube that bends and swells. Each ring: where, half its height across the line, half its width. */
const tube = (m: Model, line: readonly (readonly [z: number, y: number, tall: number, wide: number, lean?: number])[], n: number, x = 0, closed = true) => {
  const p = (k: number, i: number): V => { const [z, y, t, w, lean = 0] = line[k], a = (i / n) * TAU, u = Math.cos(a) * w, v = Math.sin(a) * t; return [x + u, y + v * Math.cos(lean), z - v * Math.sin(lean)]; };
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) { m.quad(p(k - 1, i), p(k - 1, i + 1), p(k, i + 1), p(k, i)); }
  if (closed) for (const [k, flip] of [[0, true], [line.length - 1, false]] as const) { const [z, y] = line[k], c: V = [x, y, z]; for (let i = 0; i < n; i++) if (flip) m.tri(c, p(k, i + 1), p(k, i)); else m.tri(c, p(k, i), p(k, i + 1)); }
};
/** A light, fast horse, standing with its head to +z. */
const horse = (m: Model, rich: boolean) => {
  const n = rich ? 10 : 4;
  m.at(1); tube(m, rich ? [[-3.6, 4.3, 0.5, 0.35], [-3.3, 4.2, 1, 0.8], [-2.4, 4.1, 1.28, 1.05], [-1.2, 3.95, 1.2, 1.02], [0.4, 3.9, 1.22, 1.05], [1.6, 4.05, 1.25, 0.95], [2.4, 4.3, 1, 0.65], [2.75, 4.5, 0.5, 0.3]] : [[-3.5, 4.2, 0.8, 0.7], [-2.2, 4.05, 1.28, 1.05], [1.5, 4, 1.25, 1], [2.7, 4.4, 0.7, 0.5]], n);
  m.at(1.03); tube(m, rich ? [[1.7, 4.5, 1.05, 0.55, 0.7], [2.5, 5.5, 0.8, 0.42, 0.75], [3.1, 6.5, 0.62, 0.34, 0.8], [3.4, 7.1, 0.5, 0.3, 0.9]] : [[1.8, 4.6, 1, 0.5, 0.7], [3.4, 7.1, 0.5, 0.3, 0.9]], rich ? 8 : 4, 0, rich);
  m.at(1.05); tube(m, rich ? [[3, 7.35, 0.4, 0.3, -0.5], [3.5, 7.2, 0.52, 0.36, -0.5], [4.3, 6.6, 0.38, 0.25, -0.5], [4.9, 6.15, 0.32, 0.23, -0.5]] : [[3.1, 7.3, 0.5, 0.33, -0.5], [4.9, 6.2, 0.32, 0.23, -0.5]], rich ? 8 : 4);
  for (const s of [-1, 1]) {
    for (const [z, hock] of [[1.9, 0.12], [-2.8, -0.35]] as const) { const q = (y: number, r: number): [number, number] => [r, y]; if (rich) { m.at(0.95).beam([s * 0.62, 3.6, z], [s * 0.6, 1.8, z + hock], 0.5, 0.48, false).at(0.86).beam([s * 0.6, 1.9, z + hock], [s * 0.6, 0.45, z], 0.3, 0.3, false).at(0.45).lathe([q(0, 0.34), q(0.5, 0.24), q(0.5, 0)], 6, undefined, s * 0.6, z); } else m.at(0.88).lathe([[0.26, 0], [0.34, 3.6]], 3, undefined, s * 0.6, z); }
    if (rich) m.at(0.95).tri([s * 0.12, 7.6, 3.15], [s * 0.34, 7.6, 3.2], [s * 0.26, 8.2, 3.15]).tri([s * 0.34, 7.6, 3.2], [s * 0.12, 7.6, 3.15], [s * 0.26, 8.2, 3.15]);
  }
  if (rich) for (let i = 0; i < 9; i++) { const t = i / 8; m.at(0.42).beam([0.1, 7.7 - t * 2.3, 2.95 - t * 1.75], [0.34, 6.7 - t * 2.2, 2.75 - t * 1.6], 0.34, 0.2, false); } // mane
  if (!rich) { for (const s of [1, -1]) m.at(0.42).quad([0, 1.9, -4.2 - s * 0.2], [0, 1.9, -4.2 + s * 0.2], [0, 4.7, -3.6 + s * 0.2], [0, 4.7, -3.6 - s * 0.2]); return; }
  m.at(0.42).beam([0, 4.7, -3.55], [0, 3.6, -4.1], 0.32, 0.3).beam([0, 3.7, -4.1], [0, 1.9, -4.15], 0.42, 0.34);
};
/** A post to tie a horse to, its head carved as one. */
const post = (m: Model, rich: boolean) => {
  m.at(0.95).lathe([[0.5, -1], [0.5, 0.5], [0.3, 0.8], [0.26, 4.1], [0.42, 4.3], [0.42, 4.6], [0, 4.6]], rich ? 8 : 5);
  m.at(1.08); tube(m, [[-0.2, 4.4, 0.35, 0.3, 0.3], [0.05, 5.2, 0.36, 0.24, 0.8], [0.3, 5.7, 0.3, 0.2, 0.2], [0.95, 5.35, 0.18, 0.14, -0.4]], rich ? 7 : 4);
  if (rich) for (const s of [-1, 1]) m.at(0.9).beam([s * 0.12, 5.85, 0.1], [s * 0.18, 6.25, 0.05], 0.14, 0.1);
};
/** Three steps of stone to mount from. */
const block: Form = { size: [2.6, 2.4, 4.2], stretch: 1.3, fine: (m) => { for (let i = 0; i < 3; i++) m.at(0.94 + 0.05 * i).box(-1.3, i ? i * 0.8 : -0.5, -2.1, 1.3, (i + 1) * 0.8, 2.1 - i * 1.3, 'b').at(1.1).box(-1.36, (i + 1) * 0.8 - 0.12, -2.1, 1.36, (i + 1) * 0.8 + 0.02, 2.16 - i * 1.3); }, plain: (m) => { for (let i = 0; i < 3; i++) m.at(0.99).box(-1.3, i ? i * 0.8 : -0.5, -2.1, 1.3, (i + 1) * 0.8, 2.1 - i * 1.3, 'b'); } };

// ---------- Ice peppers, and the water that grows things ----------
/** Long white peppers plaited into ropes and hung from a pole to dry. The pole is at y = 6. */
const peppers: Form = {
  size: [7, 6.3, 0.9], stretch: 1.4, keep: 0.8,
  fine: (m) => { for (let i = 0; i < 7; i++) { const x = -3 + i, long = 4.2 + 1.3 * chance(i, 2); for (let k = 0; k < 11; k++) { const y = 5.9 - (k / 11) * long, a = k * 2.4 + i, c = Math.cos(a), s = Math.sin(a) * 0.5 + 0.5; m.at(0.92 + 0.2 * chance(k, i)).beam([x + c * 0.08, y, 0.3 + s * 0.1], [x + c * 0.36, y - 0.62, 0.3 + s * 0.4], 0.17, 0.17); } } },
  plain: (m) => { for (let i = 0; i < 7; i++) { const x = -3 + i, long = 4.6 + 1.3 * chance(i, 2); m.at(0.97).tri([x - 0.3, 5.9, 0.45], [x - 0.28, 6 - long, 0.5], [x + 0.28, 6 - long, 0.5]).tri([x - 0.3, 5.9, 0.45], [x + 0.28, 6 - long, 0.5], [x + 0.3, 5.9, 0.45]); } },
};
/** A cone of earth, where two slopes of `terrace-glacis` meet round the corner of a hill. */
const hillCorner = (m: Model) => { const at = (i: number): V => [0.5 * Math.cos((i * Math.PI) / 8), 0, 0.5 * Math.sin((i * Math.PI) / 8)]; m.at(1); for (let i = 0; i < 16; i++) m.tri([0, 1, 0], at(i + 1), at(i)); };
/** A reach of ditch between two banks. The water in it is a strip of its own, 0.35 up. */
const ditch = (m: Model, rich: boolean) => { const n = rich ? 10 : 2, w = (i: number, s: number) => (i % n === 0 ? 0 : 0.5 * (chance(i, s + 4) - 0.5)); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const x0 = -15 + (i * 30) / n, x1 = x0 + 30 / n, q = (x: number, k: number, z: number, y: number): V => [x, y, s * (z + w(k, s))], f = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)); m.at(1); f(q(x0, i, 4, 0), q(x1, i + 1, 4, 0), q(x1, i + 1, 2.7, 1.1), q(x0, i, 2.7, 1.1)); m.at(0.72); f(q(x0, i, 2.7, 1.1), q(x1, i + 1, 2.7, 1.1), q(x1, i + 1, 1.8, 0), q(x0, i, 1.8, 0)); } };

export const parts: Forms = {
  ...some(andor, ['ashlar', 'ashlar-high', 'footing', 'door', 'barn-door', 'window', 'window-small', 'window-tall', 'quoins', 'band', 'cornice', 'surround', 'casement', 'portal', 'door-arched', 'dormer', 'dormer-roof', 'shopfront', 'chimney-stack', 'coach-arch', 'coach-doors']),
  ...some(murandy, ['wagon', 'wagon-canvas']), ...some(amadicia, ['fieldstone']),
  ...some(borderland, ['window-shuttered', 'door-strapped', 'lamp-post', 'cone-roof', 'spire', 'brazier', 'hayrick']),
  ...some(shienar, ['pole', 'pennant', 'banner', 'moat-wall', 'drawbridge', 'archers-balcony']),
  ...some(kandor, ['slates', 'slates-end', 'slate-hip', 'ashlar-broad', 'moat-arch', 'bridge-wall', 'terrace-glacis', 'tiles-low', 'tiles-low-end', 'ring']),
  ...emblems,
  /** A dome drawn up into a point, in sheets of metal, and the drum it stands on. */
  'pointed-dome': { size: [40, 48.2, 40], stretch: 3, fine: (m) => dome(m, true), plain: (m) => dome(m, false) }, 'pointed-dome-broken': { size: [40, 20, 40], stretch: 3, fine: (m) => shard(m, true), plain: (m) => shard(m, false) },
  'dome-collar': { size: [38.6, 12, 38.6], stretch: [3, 2, 3], fine: (m) => collar(m, true), plain: (m) => collar(m, false) },
  needle: { size: [11.8, 60, 11.8], stretch: 2, fine: (m) => needle(m, true), plain: (m) => needle(m, false) },
  finial: { size: [2.6, 12, 2.6], stretch: 2.5, fine: (m) => finial(m, 8), plain: (m) => m.at(1).lathe([[0.3, -1], [1.1, 1.9], [0.3, 3.4], [0, 12]], 5) },
  turret: { size: [8.6, 20, 8.6], stretch: 1.5, fine: (m) => turret(m, true), plain: (m) => turret(m, false) }, 'turret-cap': { size: [10, 16.4, 10], stretch: 1.6, fine: (m) => cap(m, true), plain: (m) => cap(m, false) },
  talus, 'window-pointed': light, gatehood, gateleaves, 'bowmens-balcony': balcony,
  'beast-horse': { size: [2.1, 8, 9.2], stretch: 1.2, fine: (m) => horse(m, true), plain: (m) => horse(m, false) },
  'horse-post': { size: [1.2, 6.2, 1.9], stretch: 1.3, fine: (m) => post(m, true), plain: (m) => post(m, false) }, 'mounting-block': block,
  'hill-corner': { size: [1, 1, 1], stretch: Infinity, fine: hillCorner, plain: hillCorner },
  peppers, ditch: { size: [30, 1.1, 8], stretch: [1.6, 1.4, 1.5], fine: (m) => ditch(m, true), plain: (m) => ditch(m, false) },
};
