// What stands outside in Ebou Dar: a great gate's arch, the race course, the river's boats, and a farm among hills.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { camp } from '../travelers/camp';
import { ball } from '../travelers/shapes';
import { beasts } from '../travelers/beasts';
import { things as tarabon } from '../taraboner/things';
import { parts as ghealdan } from '../ghealdanin/parts';
import { parts as murandy } from '../murandian/parts';
import { arch, band, halfAt, type P } from './curves';

const TAU = Math.PI * 2;
const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- The gate ----------
/** The way through, its arch's straight part and its rise, and the face round it. */
export const WAY = 24, SPRING = 18, RISE = 20, FACE = [34, 44] as const;
const gateArch = (m: Model, rich: boolean) => {
  const n = rich ? 10 : 5, [W, H] = FACE, t = 2, line = arch(WAY, SPRING, RISE, n), right = line.slice(0, (line.length + 1) / 2);
  for (const s of [1, -1]) for (const face of [1, -1]) {
    m.at(face > 0 ? 1 : 0.86);
    const q = (a: P, b: P, c: P, d: P) => { const v = ([x, y]: P): V => [s * x, y, face > 0 ? t : 0], [A, B, C, D] = [a, b, c, d].map(v); if (s * face > 0) m.quad(A, B, C, D); else m.quad(C, B, A, D); };
    for (let i = 1; i < right.length; i++) { const [a, b] = [right[i - 1], right[i]]; q([a[0], a[1]], [W / 2, a[1]], [W / 2, b[1]], [b[0], b[1]]); }
    q([0, SPRING + RISE], [W / 2, SPRING + RISE], [W / 2, H], [0, H]);
  }
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]]; m.at(0.7).quad([a[0], a[1], 0], [a[0], a[1], t], [b[0], b[1], t], [b[0], b[1], 0]); }
  m.at(1).quad([W / 2, 0, t], [W / 2, 0, 0], [W / 2, H, 0], [W / 2, H, t]).quad([-W / 2, 0, 0], [-W / 2, 0, t], [-W / 2, H, t], [-W / 2, H, 0]).at(1.05).quad([-W / 2, H, t], [W / 2, H, t], [W / 2, H, 0], [-W / 2, H, 0]);
  if (!rich) return;
  const wide = (k: number, r: number) => arch(WAY + k, SPRING, RISE + r, n);
  band(m.at(1.08), wide(0.05, 0), wide(2.6, 1.8), t, t + 0.55); band(m.at(0.9), wide(3.6, 2.5), wide(5, 3.4), t, t + 0.35);
  for (const s of [-1, 1]) m.at(1.05).box(s * 13.4 - 2.2, 0, t, s * 13.4 + 2.2, 1.6, t + 0.9, 'kb').box(s * 13.4 - 1.9, SPRING - 1.2, t, s * 13.4 + 1.9, SPRING, t + 0.9, 'k');
  m.at(1.06).box(-W / 2, H - 1.4, t, W / 2, H, t + 0.7, 'k');
};
/** A bay of the passage: both its sides and the vault above, seen from within. */
const passage = (m: Model, rich: boolean) => {
  const n = rich ? 8 : 4, D = 12, w = WAY - 0.5, line = arch(w, SPRING, RISE - 0.4, n), rib = arch(w - 1.6, SPRING, RISE - 1.6, n);
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], low = b[1] <= SPRING || a[1] < SPRING; m.at(low ? 0.9 : 0.78 - 0.006 * (Math.max(a[1], b[1]) - SPRING)).lined((m) => m.quad([a[0], a[1], -D / 2], [a[0], a[1], D / 2], [b[0], b[1], D / 2], [b[0], b[1], -D / 2]), 1.1); }
  if (!rich) return;
  for (const z of [-D / 2, D / 2 - 1]) for (let i = 1; i < rib.length; i++) {
    const [a, b, c, d] = [rib[i - 1], rib[i], line[i], line[i - 1]];
    m.at(0.95).quad([a[0], a[1], z], [a[0], a[1], z + 1], [b[0], b[1], z + 1], [b[0], b[1], z]).at(0.88).quad([d[0], d[1], z + 1], [c[0], c[1], z + 1], [b[0], b[1], z + 1], [a[0], a[1], z + 1]).quad([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z]);
  }
};
/** One leaf, hinged at x = -6: planks and iron straps, its top cut to half the arch. */
const leaf = (m: Model, rich: boolean) => {
  const half = halfAt(WAY, SPRING, RISE), n = rich ? 9 : 4, top = (x: number) => { const from = WAY / 2 - (x + 6); let y = SPRING; while (y < SPRING + RISE && half(y) > from) y += 0.1; return Math.min(y, 37.4); };
  for (let i = 0; i < n; i++) {
    const a = -6 + (i * 12) / n, b = a + 12 / n, g = rich ? 0.06 : 0, z = 0.7;
    m.at(rich ? 0.9 + 0.16 * chance(i, 3) : 0.92).quad([a + g, 0.2, z], [b - g, 0.2, z], [b - g, top(b), z], [a + g, top(a), z]).quad([b, 0.2, 0], [a, 0.2, 0], [a, top(a), 0], [b, top(b), 0]).at(0.8).quad([a, top(a), z], [b, top(b), z], [b, top(b), 0], [a, top(a), 0]);
  }
  m.at(0.85).quad([6, 0.2, 0.7], [6, 0.2, 0], [6, 37.4, 0], [6, 37.4, 0.7]).quad([-6, 0.2, 0], [-6, 0.2, 0.7], [-6, SPRING, 0.7], [-6, SPRING, 0]);
  for (const y of [2.5, 9, 15.5, 22]) { const from = y > 20 ? -4.6 : -6; m.at(0.5).slab(from, y, 0.7, 5.6, y + 0.7, 0.95); if (rich) for (let i = 0; i < 9; i++) if (-5.6 + i * 1.35 > from) m.at(0.62).slab(-5.6 + i * 1.35, y + 0.15, 0.95, -5.2 + i * 1.35, y + 0.55, 1.15); }
};

// ---------- The Circuits of Heaven and of the Sun ----------
/** How many rows of seats a stand has, and how high and deep one is, in feet. */
export const TIERS = 9, TIER = { rise: 1.55, deep: 2.9 } as const;
/** The seats from the front of the lowest, at the height of a step, to the top, as [y, z]. */
const seats: readonly P[] = Array.from({ length: TIERS }, (_, i) => [[(i + 1) * TIER.rise, -i * TIER.deep], [(i + 1) * TIER.rise, -(i + 1) * TIER.deep]] as P[]).flat();
const FRONT = (TIERS * TIER.deep + 3) / 2, TOP = TIERS * TIER.rise;
const tiers = (m: Model, rich: boolean) => {
  const X = 20, z = (v: number) => FRONT + v, back = -TIERS * TIER.deep;
  for (let i = 0; i < TIERS; i++) {
    const [y, v] = seats[i * 2], low = i ? y - TIER.rise : -1, lip = rich ? 0.3 : 0;
    m.at(0.86).quad([-X, low, z(v)], [X, low, z(v)], [X, y - lip, z(v)], [-X, y - lip, z(v)]);
    // The edge of a seat stands out a little, and is worn bright.
    if (rich) m.at(1.12).quad([-X, y - lip, z(v) + 0.16], [X, y - lip, z(v) + 0.16], [X, y, z(v) + 0.16], [-X, y, z(v) + 0.16]).at(0.6).quad([-X, y - lip, z(v)], [X, y - lip, z(v)], [X, y - lip, z(v) + 0.16], [-X, y - lip, z(v) + 0.16]);
    m.at(1.04).quad([-X, y, z(v) + (rich ? 0.16 : 0)], [X, y, z(v) + (rich ? 0.16 : 0)], [X, y, z(v - TIER.deep)], [-X, y, z(v - TIER.deep)]);
  }
  m.at(0.95).quad([-X, TOP, z(back)], [X, TOP, z(back)], [X, TOP + 2.6, z(back)], [-X, TOP + 2.6, z(back)]).at(1.1).quad([-X, TOP + 2.6, z(back)], [X, TOP + 2.6, z(back)], [X, TOP + 2.6, z(back - 1.4)], [-X, TOP + 2.6, z(back - 1.4)]);
  m.at(0.9).quad([X, -1, z(back - 1.4)], [-X, -1, z(back - 1.4)], [-X, TOP + 2.6, z(back - 1.4)], [X, TOP + 2.6, z(back - 1.4)]);
  if (!rich) return;
  // Aisles of half steps, and flat buttresses behind.
  for (let i = 0; i < TIERS; i++) { const y = (i + 0.5) * TIER.rise, v = -i * TIER.deep; m.at(1.08).box(-2, y - TIER.rise / 2, z(v), 2, y, z(v) + 1.3, 'kb'); }
  for (const x of [-15, -5, 5, 15]) m.at(1).box(x - 1, -1, z(back - 1.6), x + 1, TOP + 1.4, z(back - 1.4), 'f');
};
const tiersEnd = (m: Model, rich: boolean) => {
  const back = FRONT - TIERS * TIER.deep - 1.4;
  // Beside each seat the wall stands a little higher than it.
  for (let i = 0; i < TIERS; i++) { const y = (i + 1) * TIER.rise + 0.7, a = FRONT - i * TIER.deep + 0.2, b = a - TIER.deep; m.at(rich ? 1 + 0.04 * (i % 2) : 1).box(-0.8, -1, i === TIERS - 1 ? back : b, 0.8, i === TIERS - 1 ? TOP + 2.6 : y, a, 'b'); }
};

// ---------- The Silver Circuit ----------
const BANK: readonly P[] = [[-46, 0], [-43, 1.5], [18, 15], [28, 15], [45, 0]]; // the slope for the crowd, a walk along the top, the back
const bank = (m: Model, rich: boolean, tip: number) => {
  const n = rich ? 10 : 4, L = 60, X = (i: number) => -L / 2 + (i * L) / n, k = (x: number) => (tip ? Math.sqrt(Math.max(0, 1 - ((tip * x + L / 2) / L) ** 2)) : 1);
  const steps: P[] = rich ? [BANK[0], BANK[1], ...Array.from({ length: 7 }, (_, j): P => [-43 + ((j + 1) * 61) / 7, 1.5 + ((j + 1) * 13.5) / 7]), BANK[3], [36, 8], BANK[4]] : [...BANK];
  for (let j = 1; j < steps.length; j++) for (let i = 0; i < n; i++) {
    const [a, b] = [steps[j - 1], steps[j]], ka = k(X(i)), kb = k(X(i + 1)), p = ([z, y]: P, f: number, x: number): V => [x, y * f, -z * f];
    m.at(0.97 + (rich ? 0.1 * (chance(i, j) - 0.3) : 0)).quad(p(a, ka, X(i)), p(a, kb, X(i + 1)), p(b, kb, X(i + 1)), p(b, ka, X(i)));
  }
};
const COACH: readonly P[] = [[-3.4, 3.2], [3.4, 3.2], [4.3, 5.2], [4, 8.4], [-4, 8.4], [-4.3, 5.2]];

// ---------- The farm among its hills ----------
/** The highest of the three: flat on top, with a cliff behind. Feet from its middle; the farm lies towards +z. */
export const HILL = { r: 104, high: 160, front: 290, back: 150 };
const soft = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const reach = (c: number, s: number) => { const e = s > 0 ? HILL.front : HILL.back + 90 * Math.abs(c); return s > 0 ? e : e; };
export const hillAt = (x: number, z: number): number => { const d = Math.hypot(x, z), c = d ? x / d : 0, s = d ? z / d : 1, foot = reach(c, s); return d <= HILL.r ? HILL.high : d >= foot ? 0 : HILL.high * (1 - soft((d - HILL.r) / (foot - HILL.r)) ** (s > 0 ? 0.85 : 0.7)); };
const hill = (m: Model, rich: boolean) => {
  const n = rich ? 56 : 14, rings = rich ? 13 : 3, p = (i: number, k: number): V => {
    const a = ((i % n) / n) * TAU, c = Math.cos(a), s = Math.sin(a), d = HILL.r + (reach(c, s) - HILL.r) * (k / rings) ** 1.05, x = d * c, z = d * s;
    return [x, k >= rings ? -1 : hillAt(x, z) + (rich && k ? 3 * (chance((i % n) + 3, k) - 0.5) : 0), z];
  };
  for (let i = 0; i < n; i++) { m.at(1.03).tri([0, HILL.high, 0], p(i + 1, 0), p(i, 0)); for (let k = 0; k < rings; k++) m.at(rich ? 0.94 + 0.1 * chance(i, k + 40) : 0.99).quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); }
};
/** The path that winds from the farm past a barn to the top. */
export const WAYUP: readonly P[] = [[-30, 300], [-62, 262], [-112, 228], [-96, 205], [-20, 196], [64, 186], [92, 168], [60, 150], [-10, 142], [-64, 128], [-54, 108], [-10, 98], [8, 70]];
const trail = (m: Model, rich: boolean) => {
  const k = rich ? 9 : 3, pts: P[] = [];
  for (let i = 1; i < WAYUP.length; i++) for (let j = 0; j < k; j++) { // through the corners, rounded
    const g = (q: number): P => WAYUP[Math.min(WAYUP.length - 1, Math.max(0, q))], t = j / k, [a, b, c, d] = [g(i - 2), g(i - 1), g(i), g(i + 1)];
    pts.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)) as unknown as P);
  }
  const edge = (i: number, s: number): V => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, x = pts[i][0] - (s * 4 * dz) / l, z = pts[i][1] + (s * 4 * dx) / l; return [x, Math.max(hillAt(pts[i][0], pts[i][1]), hillAt(x, z)) + 1.6, z]; };
  for (let i = 1; i < pts.length; i++) {
    m.at(0.95 + (rich ? 0.08 * chance(i, 5) : 0.03)).quad(edge(i - 1, 1), edge(i, 1), edge(i, -1), edge(i - 1, -1));
    for (const s of [1, -1]) { const [a, b] = [edge(i - 1, s), edge(i, s)], o = (v: V): V => [v[0], v[1] - 5, v[2]]; m.at(0.85); if (!rich) continue; if (s > 0) m.quad(o(a), o(b), b, a); else m.quad(o(b), o(a), a, b); }
  }
};
/** Like a funnel stood upside down, and pulled to one side. */
const funnel = (m: Model, rich: boolean) => {
  const n = rich ? 40 : 10, rings = rich ? 12 : 4, p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rings, r = 6 + 144 * t ** 1.5, lean = 34 * (1 - t) ** 1.3; return [lean + r * Math.cos(a), k >= rings ? -1 : 104 * (1 - t) ** 1.55 + (rich && k ? 2 * (chance((i % n) + 9, k) - 0.5) : 0), r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { m.at(1.02).tri([34, 104, 0], p(i + 1, 0), p(i, 0)); for (let k = 0; k < rings; k++) m.at(rich ? 0.94 + 0.1 * chance(i, k + 20) : 0.99).quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); }
};
const knoll = (m: Model, rich: boolean) => {
  const n = rich ? 40 : 10, rings = rich ? 11 : 3, p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rings, r = 150 * t * (1 + 0.08 * Math.sin(a * 2 + 1)); return [r * Math.cos(a), k >= rings ? -1 : 70 * (1 - soft(t)) + (rich && k ? 2 * (chance((i % n) + 5, k) - 0.5) : 0), r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < rings; k++) { m.at(rich ? 0.95 + 0.09 * chance(i, k + 30) : 0.99); if (k) m.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); else m.tri([0, 70, 0], p(i + 1, 1), p(i, 1)); }
};
/** One step of the cliff: ridged gray rock, fifty feet of it, in flat faces. Bays meet at their ends. */
const crag = (m: Model, rich: boolean) => {
  const n = rich ? 12 : 3, rows = rich ? 4 : 1, W = 50, H = 50, z = (i: number, j: number) => (i === 0 || i === n ? 2 : 1 + 5 * chance(Math.floor(i / 2), 7) + (i % 2 ? 2.5 : 0)) + (1 - j / rows) * 5, X = (i: number) => -W / 2 + (i * W) / n;
  for (let i = 0; i < n; i++) { for (let j = 0; j < rows; j++) { const y = (k: number) => (k ? (k * H) / rows : -2), a = z(i, j), b = z(i + 1, j); m.at(0.9 + 0.16 * (i % 2) + 0.06 * chance(i, j)).quad([X(i), y(j), a], [X(i + 1), y(j), b], [X(i + 1), y(j + 1), z(i + 1, j + 1)], [X(i), y(j + 1), z(i, j + 1)]); } m.at(1.06).quad([X(i), H, z(i, rows)], [X(i + 1), H, z(i + 1, rows)], [X(i + 1), H, -12], [X(i), H, -12]); }
  for (const s of [-1, 1]) { const q: V[] = [[s * W / 2, -2, 7], [s * W / 2, -2, -12], [s * W / 2, H, -12], [s * W / 2, H, 2]]; m.at(0.85); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
};
const CROWNS = [[0, 11, 0, 5.4, 4.4], [4, 9, 2, 4, 3.2], [-4, 9.4, 1.5, 4.2, 3.2], [0.5, 8.8, -4, 4, 3]] as const;

const FEW = [[0, 11, -0.6, 6.2, 4.6], [3.9, 8.9, 0.3, 4.6, 3.6], [-3.6, 9.2, -1.4, 5, 3.6]] as const;

export const outdoors: Forms = {
  'great-pointed-arch': { size: [FACE[0], FACE[1], 2.55], stretch: 1.35, keep: 0.6, fine: (m) => gateArch(m, true), plain: (m) => gateArch(m, false) },
  'great-vault-arch': { size: [WAY, SPRING + RISE, 12], stretch: 1.35, keep: 0.6, fine: (m) => passage(m, true), plain: (m) => passage(m, false) },
  'great-leaf': { size: [12, 37.4, 1.15], stretch: 1.3, keep: 0.5, fine: (m) => leaf(m, true), plain: (m) => leaf(m, false) },

  /** A bay of a long bank of earth. Its slope for the crowd faces +z. The tip rounds off its end at +x, the tail at -x. */
  'terrace-bank': { size: [60, 15, 92], stretch: 1.35, fine: (m) => bank(m, true, 0), plain: (m) => bank(m, false, 0) },
  'terrace-bank-tip': { size: [60, 15, 92], stretch: 1.35, fine: (m) => bank(m, true, 1), plain: (m) => bank(m, false, 1) },
  'terrace-bank-tail': { size: [60, 15, 92], stretch: 1.35, fine: (m) => bank(m, true, -1), plain: (m) => bank(m, false, -1) },
  /** Forty feet of a stand of polished stone, its seats facing +z and a low wall along its top. */
  'stone-tiers': form([40, TIERS * TIER.rise + 3, TIERS * TIER.deep + 3], (m, rich) => tiers(m, rich)),
  /** The wall at the end of such a stand, which is open beyond it. It is at x = 0 and seen from both sides. */
  'stone-tiers-end': form([2, TIERS * TIER.rise + 3, TIERS * TIER.deep + 3], (m, rich) => tiersEnd(m, rich)),
  /** Canvas stretched over the seats between two rows of poles, sagging a little. */
  'seat-awning': form([20, 3, 14], (m, rich) => {
    const n = rich ? 8 : 2, at = (i: number, j: number, o: number): V => { const u = i / n, v = j / 2; return [-10 + 20 * u, 2.6 - 1.4 * v - 0.9 * Math.sin(Math.PI * u) + o, -7 + 14 * v]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) m.at(0.97 + 0.08 * (i % 2)).quad(at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0), at(i, j, 0)).at(0.62).quad(at(i, j, -0.06), at(i + 1, j, -0.06), at(i + 1, j + 1, -0.06), at(i, j + 1, -0.06));
    if (rich) for (let i = 0; i < n; i++) { const a = at(i, 2, 0), b = at(i + 1, 2, 0), c: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1, 7]; m.at(1.02).tri(a, c, b).at(0.8).tri(a, b, c); }
  }, { keep: 0.6 }),
  'awning-pole': form([0.5, 12, 0.5], (m, rich) => { const n = rich ? 8 : 4, p = (i: number, y: number): V => [0.25 * Math.cos((i / n) * TAU), y, 0.25 * Math.sin((i / n) * TAU)]; for (let i = 0; i < n; i++) m.at(0.9 + 0.1 * (i % 2)).quad(p(i + 1, -0.5), p(i, -0.5), p(i, 12), p(i + 1, 12)).tri([0, 12, 0], p(i + 1, 12), p(i, 12)); }, { stretch: 1.5 }),
  mast: camp.mast, streamer: camp.streamer, 'crowd-rope': camp['crowd-rope'], 'wash-line': camp['wash-line'], washing: camp.washing, 'washing-b': camp['washing-b'], sacks: camp.sacks, 'horse-line': camp['horse-line'], 'beast-horse-grazing': beasts['beast-horse-grazing'], sedan: tarabon.sedan, 'sedan-curtain': tarabon['sedan-curtain'],
  /** Bars of a second dye across a streamer. */
  'streamer-bars': { size: [14, 3.4, 2], stretch: [1.9, 1.9, 1.5], keep: 1, ...(() => { const draw = (m: Model) => { const at = (u: number, v: number, o: number): V => [14 * u, 3.1 - 1.5 * v * (1 - 0.55 * u) - 1.9 * u * u + 0.35 * Math.sin(u * 7), 0.85 * Math.sin(u * 9) * u ** 0.6 + o]; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = 0.12 + i * 0.24 + j * 0.05, b = a + 0.05; m.at(1).quad(at(a, 1, 0.1), at(b, 1, 0.1), at(b, 0, 0.1), at(a, 0, 0.1)).quad(at(b, 1, -0.1), at(a, 1, -0.1), at(a, 0, -0.1), at(b, 0, -0.1)); } }; return { fine: draw, plain: draw }; })() },
  /** A lady's parasol on a tall staff, a little tipped. */
  parasol: form([7, 9, 7], (m, rich) => {
    const n = rich ? 12 : 6, p = (i: number, k: number): V => { const a = (i / n) * TAU, r = [0, 2.2, 3.4][k], x = r * Math.cos(a); return [x, [9, 8.3, 7][k] - x * 0.12, r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) { m.at(rich && i % 2 ? 1.08 : 0.94).tri(p(i, 0), p(i + 1, 1), p(i, 1)).quad(p(i, 1), p(i + 1, 1), p(i + 1, 2), p(i, 2)).at(0.65).tri(p(i, 0), p(i, 1), p(i + 1, 1)).quad(p(i + 1, 2), p(i + 1, 1), p(i, 1), p(i, 2)); }
    m.at(0.6).beam([0, 0, 0], [0, 8.9, 0], 0.16, 0.16, false);
  }, { keep: 0.6 }),
  /** A noble's coach, without its horses: the body is one dye, and wheels, poles and seat another. Both go in one place. */
  coach: form([22, 9.3, 7], (m, rich) => {
    for (const z of [2.6, -2.6]) { const o = z > 0 ? COACH : [...COACH].reverse(); m.at(1); for (let i = 1; i < o.length - 1; i++) m.tri([...o[0], z], [...o[i], z], [...o[i + 1], z]); if (rich) { const b = z > 0 ? z + 0.06 : z - 0.06, pane = (x0: number, x1: number, y0: number, y1: number) => (z > 0 ? m.quad([x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]) : m.quad([x1, y0, b], [x0, y0, b], [x0, y1, b], [x1, y1, b])); m.at(0.3); pane(-0.9, 0.9, 5.8, 7.8); pane(-3.3, -1.5, 5.8, 7.6); pane(1.5, 3.3, 5.8, 7.6); m.at(1.25); pane(-1.15, -1.02, 3.6, 8.1); pane(1.02, 1.15, 3.6, 8.1); pane(-4, 4, 5.2, 5.4); } }
    for (let i = 0; i < COACH.length; i++) { const [a, b] = [COACH[i], COACH[(i + 1) % COACH.length]]; m.at(i === 3 ? 1.1 : 0.9).quad([a[0], a[1], 2.6], [a[0], a[1], -2.6], [b[0], b[1], -2.6], [b[0], b[1], 2.6]); }
    m.at(1.12).box(-4.3, 8.4, -2.9, 4.3, 8.8, 2.9); if (rich) m.at(1.2).box(-3.4, 8.8, -2.1, 3.4, 9.15, 2.1, 'b');
  }),
  'coach-gear': form([22, 9.3, 7], (m, rich) => {
    for (const [x, r] of [[-5, 2.5], [5.2, 1.8]]) for (const z of [-3.2, 3.2]) { const n = rich ? 14 : 6; if (!rich) { if (z > 0) m.at(1).beam([x, r, -3.2], [x, r, 3.2], 0.3, 0.3, false); const e = (k: number, o: number): V => [x + r * Math.cos((k / n) * TAU), r + r * Math.sin((k / n) * TAU), z + o]; m.at(0.9); for (let i = 1; i < n - 1; i++) m.tri(e(0, 0.1), e(i, 0.1), e(i + 1, 0.1)).tri(e(0, -0.1), e(i + 1, -0.1), e(i, -0.1)); continue; } for (let i = 0; i < n; i++) { const p = (k: number, q: number): [number, number] => [x + q * Math.cos((k / n) * TAU), r + q * Math.sin((k / n) * TAU)], [a, b] = [p(i, r), p(i + 1, r)]; m.at(0.95).beam([a[0], a[1], z], [b[0], b[1], z], 0.28, 0.28, false); if (rich && i % 2 === 0) m.beam([x, r, z], [...p(i, r), z], 0.14, 0.14, false); } m.at(1).beam([x, r, -3.2], [x, r, 3.2], 0.3, 0.3, false); }
    m.at(0.85).beam([-5.6, 2.9, 0], [6.4, 2.6, 0], 0.5, 0.9).beam([6, 2, 0], [14, 2.4, 0], 0.25, 0.25).box(4.5, 5, -2, 7, 5.5, 2).box(6.6, 3.2, -2, 7, 5, 2, 't').box(-6.6, 3.6, -1.9, -4.5, 5.6, 1.9);
  }, { keep: 0.5 }),
  /** A booker's chest, with his slate leaning on it. */
  'booker-chest': form([3.4, 3.4, 2.2], (m, rich) => { m.at(0.95).box(-1.5, 0, -0.9, 1.5, 1.6, 0.7, 'b').at(1.05).box(-1.6, 1.6, -1, 1.6, 1.95, 0.8); if (rich) for (const x of [-1.1, 0, 1.1]) m.at(0.5).slab(x - 0.14, 0, 0.7, x + 0.14, 1.95, 0.84); m.at(0.35).box(-0.1, 1.95, -0.5, 1.5, 3.4, -0.35); }),

  /** One of the river's boats for hire: a small cabin, two oars shipped. Its roof is a part of its own, in any paint. */
  ferry: form([26, 7.6, 7], (m, rich) => {
    const n = rich ? 12 : 5, half = (x: number) => 3.4 * Math.sqrt(Math.max(0.02, 1 - Math.abs(x / 13) ** 3)), top = (x: number) => 2 + 1.5 * (x / 13) ** 4, X = (i: number) => -13 + (26 * i) / n;
    for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1); for (const s of [1, -1]) { const [l, r] = s > 0 ? [a, b] : [b, a]; m.at(0.95).quad([l, -0.6, s * half(l) * 0.8], [r, -0.6, s * half(r) * 0.8], [r, top(r), s * half(r)], [l, top(l), s * half(l)]).at(0.6).quad([r, 0.8, s * half(r) * 0.86], [l, 0.8, s * half(l) * 0.86], [l, top(l), s * half(l) * 0.94], [r, top(r), s * half(r) * 0.94]).at(1.1).quad([l, top(l), s * half(l)], [r, top(r), s * half(r)], [r, top(r), s * half(r) * 0.94], [l, top(l), s * half(l) * 0.94]); } m.at(0.75).quad([a, 0.8, half(a) * 0.86], [b, 0.8, half(b) * 0.86], [b, 0.8, -half(b) * 0.86], [a, 0.8, -half(a) * 0.86]); }
    m.at(1).box(-5.5, 0.8, -2.1, 2.5, 6.6, 2.1, 'b'); if (!rich) return;
    for (const z of [1, -1]) for (const x of [-4, -1.5, 1]) { const q: V[] = [[x - 0.7, 3.8, z * 2.14], [x + 0.7, 3.8, z * 2.14], [x + 0.7, 5.6, z * 2.14], [x - 0.7, 5.6, z * 2.14]]; m.at(0.35); if (z > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
    for (const s of [-1, 1]) m.at(0.85).beam([2, 2.2, s * 2.7], [11.5, 2.9, s * 1.6], 0.16);
  }, { keep: 0.5 }),
  'ferry-roof': form([26, 7.6, 7], (m, rich) => { const n = rich ? 6 : 2, y = (z: number) => 6.5 + 1.1 * (1 - (z / 2.6) ** 2); for (let i = 0; i < n; i++) { const a = 2.6 - (i * 5.2) / n, b = a - 5.2 / n; m.at(rich && i % 2 ? 1.06 : 0.96).quad([-6, y(a), a], [3, y(a), a], [3, y(b), b], [-6, y(b), b]).at(0.85).quad([3, 6.5, a], [3, 6.5, b], [3, y(b), b], [3, y(a), a]).quad([-6, 6.5, b], [-6, 6.5, a], [-6, y(a), a], [-6, y(b), b]); } }, { keep: 0.5 }),
  /** Cups on chains, hung from a bench seven feet long. */
  cups: form([6, 1.4, 0.7], (m, rich) => { for (let i = 0; i < 5; i++) { const x = -2.4 + i * 1.2; m.at(1).lathe((rich ? [[0.13, 1.6], [0.2, 2], [0.16, 2], [0.1, 1.66], [0, 1.66]] : [[0.13, 1.6], [0.2, 2]]).map(([r, y]) => [r, y - (i % 2 ? 0.6 : 0.45)] as const), rich ? 8 : 4, undefined, x, i % 2 ? 0.75 : 0.1); if (rich) for (let k = 0; k < 3; k++) m.at(0.7).beam([x + 0.14 * k, 1.5 - 0.3 * k, 0.68], [x + 0.14 * (k + 1), 1.2 - 0.3 * k, 0.7], 0.06, 0.06, false); } }),
  /** What a dyer keeps in front: an open vat. What is in it is `dye`. */
  vat: form([4.4, 3.2, 4.4], (m, rich) => { m.lathe([[2, 0], [2.2, 3.2], [2, 3.2], [1.95, 2.5]], rich ? 16 : 7, [0.95, 1.1, 0.6]); if (rich) for (const y of [0.5, 2.3]) m.at(0.55).lathe([[2.06 + y * 0.06, y], [2.12 + y * 0.06, y], [2.13 + y * 0.06, y + 0.25], [2.06 + y * 0.06, y + 0.25]], 16); }),
  dye: form([4, 0.1, 4], (m, rich) => { const n = rich ? 16 : 7; for (let i = 0; i < n; i++) { const p = (k: number): V => [1.97 * Math.cos((k / n) * TAU), 0.1, 1.97 * Math.sin((k / n) * TAU)]; m.at(1).tri([0, 0.1, 0], p(i + 1), p(i)); } }),
  /** A bolt of cloth hung out of an upper window to dry. Its top is at y = 14. */
  'dyed-cloth': form([5, 14, 1.2], (m, rich) => { const n = rich ? 7 : 2, x = (i: number) => -2.3 + (i * 4.6) / n, z = (i: number) => (rich ? 0.7 + 0.16 * (i % 2) : 0.78); for (let i = 0; i < n; i++) { m.at(rich && i % 2 ? 1.06 : 0.92).quad([x(i), 0.4 * (rich ? chance(i, 2) : 0.5), z(i)], [x(i + 1), 0.4 * (rich ? chance(i + 1, 2) : 0.5), z(i + 1)], [x(i + 1), 13.6, 0.75], [x(i), 13.6, 0.75]).at(0.7).quad([x(i + 1), 0.2, 0.6], [x(i), 0.2, 0.6], [x(i), 13.6, 0.6], [x(i + 1), 13.6, 0.6]); } m.at(0.5).beam([-2.5, 13.7, 0.7], [2.5, 13.7, 0.7], 0.2); for (const e of [-2.2, 2.2]) m.beam([e, 13.7, 0], [e, 13.7, 0.7], 0.16, 0.16, false); }, { stretch: [1.35, 1.8, 1.35] }),

  /** A few pigeons on a roof. */
  'beast-pigeons': form([7, 1, 5], (m, rich) => { for (let i = 0; i < 7; i++) { const x = -3 + i + 0.5 * chance(i, 1), z = -1.9 + 3.8 * chance(i, 2), s = i % 2 ? 1 : -1; if (rich) { ball(m, [x, 0.42, z], [0.42, 0.24, 0.22], 7, 5, 0.9 + 0.2 * chance(i, 3)); ball(m, [x + s * 0.36, 0.75, z], [0.15, 0.16, 0.13], 5, 4, 0.8); m.at(0.85).tri([x - s * 0.3, 0.5, z - 0.12], [x - s * 0.8, 0.36, z], [x - s * 0.3, 0.5, z + 0.12]).tri([x - s * 0.3, 0.5, z + 0.12], [x - s * 0.8, 0.36, z], [x - s * 0.3, 0.5, z - 0.12]); } else m.at(0.92).box(x - 0.4, 0.2, z - 0.2, x + 0.4, 0.66, z + 0.2, 'b'); } }),
  /** Ducks or hens in the yard. */
  'beast-ducks': form([10, 1.9, 7], (m, rich) => { for (let i = 0; i < 6; i++) { const x = -4 + 1.6 * i, z = -2.6 + 5.2 * chance(i, 12), s = i % 3 ? 1 : -1; if (rich) { ball(m, [x, 0.75, z], [0.75, 0.45, 0.45], 8, 5, 0.95 + 0.15 * chance(i, 3)); m.at(1).beam([x + s * 0.5, 0.9, z], [x + s * 0.7, 1.6, z], 0.2, 0.2, false); ball(m, [x + s * 0.74, 1.65, z], [0.24, 0.2, 0.18], 6, 4, 1.05); m.at(0.55).beam([x + s * 0.9, 1.62, z], [x + s * 1.2, 1.56, z], 0.1, 0.16).beam([x, 0, z + 0.1], [x, 0.4, z + 0.1], 0.1); } else m.at(0.97).box(x - 0.7, 0.3, z - 0.4, x + 0.7, 1.1, z + 0.4, 'b'); } }),
  'beast-goat': ghealdan.goat, 'beast-horse': beasts['beast-horse'], wagon: murandy.wagon, 'wagon-canvas': murandy['wagon-canvas'],
  /** A road shaped like the ground under it, for a sledge-worn path or a street. */
  'terrace-hill': { size: [2 * (HILL.back + 90), HILL.high, HILL.front + HILL.back], stretch: 1.1, keep: 3, fine: (m) => hill(m, true), plain: (m) => hill(m, false) },
  'terrace-trail': { size: [210, HILL.high, 250], stretch: 1.1, keep: 3, fine: (m) => trail(m, true), plain: (m) => trail(m, false) },
  'terrace-funnel': { size: [300, 104, 300], stretch: 1.3, keep: 3, fine: (m) => funnel(m, true), plain: (m) => funnel(m, false) },
  'terrace-knoll': { size: [310, 70, 310], stretch: 1.3, keep: 3, fine: (m) => knoll(m, true), plain: (m) => knoll(m, false) },
  'terrace-crag': { size: [50, 50, 16], stretch: 1.5, keep: 2, fine: (m) => crag(m, true), plain: (m) => crag(m, false) },
  /** An olive tree: low, gray-green, with a trunk in several twisted stems. */
  'wild-olive': form([17, 15.5, 15], (m, rich) => {
    for (const [x, y, z, r, h] of rich ? CROWNS : FEW) ball(m, [x, y, z], [r, h, r], rich ? 9 : 4, rich ? 6 : 3, rich ? (u, v) => 0.82 + 0.3 * v + 0.14 * (chance(Math.floor(u * 9), Math.floor(v * 6) + r) - 0.5) : (_, v) => 0.84 + 0.3 * v);
    for (const [i, [x, , z]] of CROWNS.entries()) if (rich || i < 1) m.at(0.5).beam([0.3 * (i % 2), -0.5, 0.25 * (i - 1.5)], [x * 0.25 + 0.3, 3, z * 0.2], 0.8, 0.7, false).beam([x * 0.25 + 0.3, 3, z * 0.2], [x * 0.75, 7.5, z * 0.75], 0.5, 0.5, false);
  }),
};
