// What the Ways are built of: islands, bridges, ramps, signs and the two halves of an open Waygate. otherworlds/ways lays them
// out, each part many times over. All of it is worn, pitted and broken, as nobody has mended it since the taint.
import type { Building, Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { src } from './build';
import { GATE, greenery, KEY } from './stone';
import { GRAY, STONE } from './stuffs';

const TAU = Math.PI * 2, say = (what: string, book: Parameters<typeof src>[0], ch: number) => ({ what, basis: 'book', src: src(book, ch) }) as const;
/** An island's radius, half the width of a bridge or a ramp and of the way to a gate, how thick they are, how high a bridge rises and how high one level is over the next. */
export const R = 60, HALF = 7, LANE = 11, THICK = 4.6, RISE = 9, LEVEL = 64;
/** From one end of a bridge to the other, and the length of the way to a gate. */
export const BRIDGE = 168, CAUSEWAY = 96;
export const arch = (s: number) => RISE * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 1.3;
/** The middle of a ramp, `t` from 0 to 1 along it. It swings out past the rim and comes back in over where it began. */
export const rampR = (t: number) => R - 6 + 30 * Math.sin(Math.PI * t) ** 0.55;
export const rampY = (t: number) => LEVEL * (t < 0.03 ? 0 : t > 0.97 ? 1 : (t - 0.03) / 0.94);

/** A hole in the floor, as a dark bowl with a light lip. */
function pit(m: Model, x: number, y: number, z: number, r: number, seed: number) {
  const n = 7, at = (i: number, k: number): V => { const a = (i / n) * TAU, q = r * k * (0.8 + 0.4 * chance(i % n, seed)); return [x + q * Math.cos(a), y, z + q * Math.sin(a)]; };
  for (let i = 0; i < n; i++) m.at(0.34).tri([x, y, z], at(i + 1, 0.6), at(i, 0.6)).at(i < n / 2 ? 0.6 : 1.16).quad(at(i + 1, 0.6), at(i + 1, 1), at(i, 1), at(i, 0.6));
}
const island = (rich: boolean) => (m: Model) => {
  const n = rich ? 72 : 20, rims = rich ? [0, 14, 29, 44, 56, R] : [0, R], at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, r = rims[k] - (k === rims.length - 1 && rich ? 1.3 * chance(i % n, 3) : 0); return [r * Math.cos(a), 0, r * Math.sin(a)]; };
  for (let k = 1; k < rims.length; k++) for (let i = 0; i < n; i++) { m.at(rich && k > 1 ? 0.88 + 0.16 * chance(k * 9 + (i >> 1), k) : 0.95); if (k > 1) m.tri(at(k - 1, i), at(k, i + 1), at(k, i)).tri(at(k - 1, i), at(k - 1, i + 1), at(k, i + 1)); else m.tri([0, 0, 0], at(1, i + 1), at(1, i)); }
  const e = rims.length - 1, low = (i: number): V => { const a = ((i % n) / n) * TAU; return [(R - 5) * Math.cos(a), -THICK, (R - 5) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) m.at(0.62).quad(low(i), at(e, i), at(e, i + 1), low(i + 1)).at(0.5).tri([0, -THICK, 0], low(i), low(i + 1));
  if (rich) for (let i = 0; i < 62; i++) { const a = i * 2.39996, r = 8 + 50 * Math.sqrt(chance(i, 1)); pit(m, r * Math.cos(a), 0.04, r * Math.sin(a), 0.35 + 1.5 * chance(i, 2) ** 2, i); }
};
/** A floor that follows a line, `n` pieces long: the middle of each cut across, and the way to its side. */
function strip(m: Model, n: number, at: (i: number) => { p: V; out: readonly [number, number] }, half: number, thick: number, there: (i: number) => boolean = () => true, edge = 0, ragged = 0) {
  const c = Array.from({ length: n + 1 }, (_, i) => { const { p, out: [x, z] } = at(i), e = edge * chance(i, 11), f = edge * chance(i, 12); return [[p[0] - x * (half - e), p[1], p[2] - z * (half - e)], [p[0] + x * (half - f), p[1], p[2] + z * (half - f)], [p[0] + x * (half - 1.2), p[1] - thick, p[2] + z * (half - 1.2)], [p[0] - x * (half - 1.2), p[1] - thick, p[2] - z * (half - 1.2)]] as V[]; });
  const tone = [0.95, 0.6, 0.48, 0.6];
  const torn = (i: number, way: number) => c[i].map(([x, y, z], k): V => [x + way * ragged * (0.2 + chance(i * 5 + k, 13)), y, z]); // stone that has snapped off leaves more in some places than in others
  for (let i = 0; i < n; i++) {
    if (!there(i)) continue;
    const a = i && !there(i - 1) ? torn(i, -1) : c[i], b = i < n - 1 && !there(i + 1) ? torn(i + 1, 1) : c[i + 1];
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.at(tone[k] * (k ? 1 : 0.9 + 0.2 * chance(i, k))).quad(a[k], a[j], b[j], b[k]); }
    if (!i || !there(i - 1)) m.at(0.4).quad(a[3], a[2], a[1], a[0]);
    if (i === n - 1 || !there(i + 1)) m.at(0.4).quad(b[0], b[1], b[2], b[3]);
  }
}
/** A bridge along x. `gap` is where it has fallen, as shares of its length. Its walls have lost more than its floor. */
const bridge = (gap?: readonly [number, number]): Form => {
  const make = (rich: boolean) => (m: Model) => {
    const n = rich ? 50 : 8, x = (i: number) => (i / n - 0.5) * BRIDGE, y = (i: number) => arch(i / n) + 0.05, there = (i: number) => !gap || (i + 1) / n <= gap[0] + 1e-6 || i / n >= gap[1] - 1e-6;
    strip(m, n, (i) => ({ p: [x(i), y(i), 0], out: [0, 1] }), HALF, THICK, there, rich ? 0.5 : 0, rich ? 4 : 0);
    for (const s of [-1, 1]) for (let i = 1; i < n - 1; i++) {
      const c = chance(i >> 1, s + 20), h = rich ? (c < 0.24 ? 0 : 3.3 - (c < 0.45 ? 1.8 * chance(i, s + 3) : 0.25 * chance(i, s + 3))) : 2.4;
      if (!h || !there(i) || (gap && (!there(i - 1) || !there(i + 1)))) continue;
      const a = x(i) + (rich ? 0.1 * chance(i, 6) : 0), b = x(i + 1), z0 = s * (HALF - 0.85), z1 = s * (HALF + 0.05), lo = Math.min(z0, z1), hi = Math.max(z0, z1), q = (u: number, w: number, top: number): V => [u, (u === a ? y(i) : y(i + 1)) + top, w];
      m.at(0.8 + 0.2 * chance(i, 8));
      m.quad(q(a, hi, -0.4), q(b, hi, -0.4), q(b, hi, h), q(a, hi, h)).quad(q(b, lo, -0.4), q(a, lo, -0.4), q(a, lo, h), q(b, lo, h)).quad(q(b, hi, -0.4), q(b, lo, -0.4), q(b, lo, h), q(b, hi, h)).quad(q(a, lo, -0.4), q(a, hi, -0.4), q(a, hi, h), q(a, lo, h)).at(1.06).quad(q(a, hi, h), q(b, hi, h), q(b, lo, h), q(a, lo, h));
    }
    if (rich) for (let i = 0; i < 44; i++) { const t = 0.03 + 0.94 * chance(i, 31), k = Math.min(n - 1, Math.floor(t * n)); if (!there(k)) continue; const u = t * n - k; if (u < 0.3 || u > 0.7) continue; pit(m, x(t * n), y(k) * (1 - u) + y(k + 1) * u + 0.16, (chance(i, 32) - 0.5) * 10, 0.3 + 0.7 * chance(i, 33), i); }
  };
  return { size: [BRIDGE, RISE + 3.3, HALF * 2], stretch: 1, fine: make(true), plain: make(false) };
};
const ramp = (rich: boolean) => (m: Model) => { const n = rich ? 84 : 14; strip(m, n, (i) => { const t = i / n, a = t * TAU, r = rampR(t); return { p: [r * Math.cos(a), rampY(t) + 0.07, r * Math.sin(a)], out: [-Math.cos(a), -Math.sin(a)] }; }, HALF, THICK * 0.8, undefined, rich ? 0.5 : 0); };
/** Eight feet of a balustrade, chest high, all rounds and curves. */
const rail = (left: number): Form => ({
  size: [8, 4.3, 1.1], stretch: 1.1, plain: 'bare',
  fine: (m) => {
    const ends = -4 + 8 * left;
    m.at(0.84).box(-4, 0, -0.55, 4, 0.5, 0.55, 'b').at(1).box(-4, 3.75, -0.5, ends, 4.3, 0.5, left < 1 ? 'l' : 'lr');
    for (let k = 0; k < 3; k++) { // three rings side by side, and a stem between each two
      const x = -2.67 + k * 2.67; if (x > ends - 0.4) continue;
      const n = 14, p = (i: number, r: number, z: number): V => { const a = (i / n) * TAU; return [x + r * 0.78 * Math.cos(a), 2.12 + r * Math.sin(a), z]; };
      for (let i = 0; i < n; i++) m.at(0.92).quad(p(i, 1.18, 0.26), p(i, 1.66, 0.26), p(i + 1, 1.66, 0.26), p(i + 1, 1.18, 0.26)).quad(p(i + 1, 1.18, -0.26), p(i + 1, 1.66, -0.26), p(i, 1.66, -0.26), p(i, 1.18, -0.26)).at(0.66).quad(p(i + 1, 1.18, 0.26), p(i + 1, 1.18, -0.26), p(i, 1.18, -0.26), p(i, 1.18, 0.26)).quad(p(i, 1.66, 0.26), p(i, 1.66, -0.26), p(i + 1, 1.66, -0.26), p(i + 1, 1.66, 0.26));
    }
    for (const x of [-4, -1.33, 1.33]) if (x < ends) m.at(0.88).box(x - 0.16, 0.4, -0.22, x + 0.16, 3.8, 0.22, 'bt');
    if (left < 1) for (let i = 0; i < 5; i++) { const x = ends + 0.5 + i * 0.7, s = 0.3 + 0.3 * chance(i, 5); m.at(0.9).box(x, 0, 0.8 + chance(i, 2), x + s * 2, s, 1 + chance(i, 2) + s, 'b'); }
  },
});
/** Lines of a running hand like vines and leaves, on both faces of a slab. */
function script(m: Model, w: number, rows: readonly number[], z: number, size: number, sides: readonly (1 | -1)[] = [1, -1]) {
  for (const s of sides) rows.forEach((y, row) => {
    const n = Math.round((w / size) * 3.2), at = (i: number): readonly [number, number] => { const t = i / n, c = i * 1.45 + row * 2; return [(t - 0.5) * w + size * 0.3 * Math.cos(c), y + size * (0.26 * Math.sin(c) + 0.16 * Math.sin(i * 0.47 + row * 5))]; }, o = size * 0.055;
    for (let i = 0; i < n; i++) {
      if (chance(i + row * 40, s + 2) < 0.09) continue; // pitted away
      const [ax, ay] = at(i), [bx, by] = at(i + 1), d = Math.hypot(bx - ax, by - ay) || 1, u = (-(by - ay) / d) * o, v = ((bx - ax) / d) * o, q = (x: number, yy: number): V => [x * s, yy, z * s];
      m.at(1).quad(q(ax - u, ay - v), q(bx - u, by - v), q(bx + u, by + v), q(ax + u, ay + v));
      if (i % 4 === 1) { const e = i % 8 === 1 ? 1 : -1; m.tri(q(ax, ay), q(ax + size * 0.16, ay + e * size * 0.34), q(ax - size * 0.1, ay + e * size * 0.42)).tri(q(ax, ay), q(ax - size * 0.1, ay + e * size * 0.42), q(ax + size * 0.16, ay + e * size * 0.34)); }
    }
  });
}
const SLAB = { w: 8.4, h: 14, d: 1.7 }, ROWS = Array.from({ length: 10 }, (_, i) => 12.7 - i * 1.16);
/** Half of an open Waygate, hung at x = 0 and reaching to -x. Carved behind as it is in front. */
const leaf = (right: boolean): Form => ({
  size: [GATE.w, GATE.h, 1.7], stretch: 1.4, plain: 'bare',
  fine: (m) => {
    const half = GATE.w / 2, d = 0.26, side = right ? 1 : -1, hung = (p: V): V => [p[0] - side * half, p[1], p[2] - GATE.d / 2 + d], keys = right ? [KEY] : [], there = (x: number) => x * side > 0.12;
    m.at(0.66).box(right ? -half : 0, 0, -d, right ? 0 : half, GATE.h, d, 'b');
    greenery(m, keys, there, hung);
    greenery(m, [], there, (p) => { const [x, y, z] = hung(p); return [-side * half - x, y, -z]; });
  },
});
/** Stone that swelled and bubbled like hot pitch, and set again round whoever stood on it. */
const swollen = (m: Model) => { for (let i = 0; i < 24; i++) { const a = i * 2.39996, q = 6.5 * Math.sqrt(chance(i, 41)), r = 0.7 + 1.5 * chance(i, 42), x = q * Math.cos(a) * 1.5, z = q * Math.sin(a); m.lathe([[r * 1.25, -0.2], [r, r * 0.34], [r * 0.62, r * 0.62], [0, r * 0.74]], 9, [0.62, 0.86, 1.02], x, z); } };
const flakes = (m: Model) => { for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = 4 * Math.sqrt(chance(i, 51)), x = q * Math.cos(a), z = q * Math.sin(a), s = 0.12 + 0.4 * chance(i, 52) ** 2, t = a * 3; const p = (k: number, h: number): V => [x + s * Math.cos(t + k * 2.1), h, z + s * 0.8 * Math.sin(t + k * 2.1)]; m.at(0.9 + 0.2 * chance(i, 53)).tri(p(0, 0.16 * s + 0.07), p(2, 0.1), p(1, 0.12)).at(0.6).quad(p(0, 0), p(0, 0.16 * s + 0.07), p(1, 0.12), p(1, 0)).quad(p(1, 0), p(1, 0.12), p(2, 0.1), p(2, 0)).quad(p(2, 0), p(2, 0.1), p(0, 0.16 * s + 0.07), p(0, 0)); } };

export const ways: Forms = {
  'ways-island': { size: [R * 2, THICK, R * 2], stretch: 1, fine: island(true), plain: island(false) },
  'ways-bridge': bridge(), 'ways-bridge-fallen': bridge([0.42, 0.58]), 'ways-bridge-trap': bridge([0.2, 0.86]),
  'ways-ramp': { size: [184, LEVEL, 184], stretch: 1, fine: ramp(true), plain: ramp(false) },
  /** From an island's rim out to a gate, along z from 0. */
  'ways-causeway': { size: [LANE * 2, THICK, CAUSEWAY * 2], stretch: 1, fine: (m) => { strip(m, 24, (i) => ({ p: [0, 0.03, (i / 24) * CAUSEWAY], out: [-1, 0] }), LANE, THICK, undefined, 0.5); for (let i = 0; i < 46; i++) pit(m, (chance(i, 61) - 0.5) * 19, 0.07, 9 + chance(i, 62) * 84, 0.3 + 1.1 * chance(i, 63) ** 2, i); }, plain: (m) => strip(m, 1, (i) => ({ p: [0, 0.03, i * CAUSEWAY], out: [-1, 0] }), LANE, THICK) },
  /** Eight feet of the white line that leads from a gate to the Guiding. */
  'ways-line': { size: [1.7, 0.1, 8], stretch: 1.1, plain: 'bare', fine: (m) => { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (chance(i, s + 71) < 0.17) continue; const a = -4 + (i * 8) / 9, b = a + 8 / 9, x = s * (0.85 - 0.2 * chance(i, s + 72)); m.at(1); if (s > 0) m.quad([0, 0.1, b], [x, 0.1, b], [x, 0.1, a], [0, 0.1, a]); else m.quad([x, 0.1, b], [0, 0.1, b], [0, 0.1, a], [x, 0.1, a]); } } },
  'ways-rail': rail(1), 'ways-rail-broken': rail(0.42),
  'ways-guiding': {
    size: [SLAB.w, SLAB.h, SLAB.d], stretch: 1.1,
    fine: (m) => { const { w, h, d } = SLAB; m.at(0.98).box(-w / 2, 0, -d / 2, w / 2, h - 0.5, d / 2, 'bt').at(1.05); const p = Array.from({ length: 9 }, (_, i): [number, number] => [-w / 2 + (i * w) / 8, h - 0.5 * chance(i, 81)]); for (let i = 0; i < 8; i++) { const [a, ya] = p[i], [b, yb] = p[i + 1], low = h - 0.5; m.at(1.02).quad([a, low, d / 2], [b, low, d / 2], [b, yb, d / 2], [a, ya, d / 2]).quad([b, low, -d / 2], [a, low, -d / 2], [a, ya, -d / 2], [b, yb, -d / 2]).quad([a, ya, d / 2], [b, yb, d / 2], [b, yb, -d / 2], [a, ya, -d / 2]); } for (const s of [-1, 1]) { const x = (s * w) / 2, y = p[s < 0 ? 0 : 8][1]; if (s > 0) m.quad([x, h - 0.5, d / 2], [x, h - 0.5, -d / 2], [x, y, -d / 2], [x, y, d / 2]); else m.quad([x, h - 0.5, -d / 2], [x, h - 0.5, d / 2], [x, y, d / 2], [x, y, -d / 2]); }
      for (const s of [1, -1]) for (let i = 0; i < 46; i++) { const x = (chance(i, s + 82) - 0.5) * (w - 1), y = 0.6 + chance(i, s + 84) * (h - 1.8), r = 0.08 + 0.36 * chance(i, s + 86) ** 2, n = 6, q = (k: number): V => { const a = (k / n) * TAU; return [x + s * r * Math.cos(a), y + r * Math.sin(a), s * (d / 2 + 0.02)]; }; for (let k = 0; k < n; k++) m.at(k < 3 ? 0.36 : 0.56).tri([x, y, s * (d / 2 + 0.02)], q(k), q(k + 1)); } },
    plain: (m) => m.at(0.95).box(-SLAB.w / 2, 0, -SLAB.d / 2, SLAB.w / 2, SLAB.h - 0.2, SLAB.d / 2, 'b'),
  },
  'ways-guiding-script': { size: [SLAB.w, SLAB.h, SLAB.d], stretch: 1.1, plain: 'bare', fine: (m) => script(m, SLAB.w - 1.3, ROWS, SLAB.d / 2 + 0.05, 1.2) },
  /** A narrow post with one line on it. */
  'ways-sign': { size: [2, 6.6, 0.9], stretch: 1.1, plain: 'bare', fine: (m) => m.at(0.84).box(-0.8, 0, -0.55, 0.8, 0.7, 0.55, 'b').at(0.96).box(-0.55, 0.7, -0.35, 0.55, 4.5, 0.35, 'bt').box(-1, 4.5, -0.42, 1, 6.4, 0.42).at(1.05).box(-0.7, 6.4, -0.3, 0.7, 6.6, 0.3, 'b') },
  'ways-sign-script': { size: [2, 6.6, 0.9], stretch: 1.1, plain: 'bare', fine: (m) => script(m, 1.7, [5.75, 5.1], 0.45, 0.62) },
  'ways-sign-broken': { size: [3.4, 1.6, 3.4], stretch: 1.1, plain: 'bare', fine: (m) => { m.at(0.84).box(-0.8, 0, -0.55, 0.8, 0.7, 0.55, 'b').at(0.9).tri([-0.55, 0.7, 0.35], [0.55, 0.7, 0.35], [-0.4, 1.6, 0]).tri([0.55, 0.7, -0.35], [-0.55, 0.7, -0.35], [-0.4, 1.6, 0]).tri([0.55, 0.7, 0.35], [0.55, 0.7, -0.35], [-0.4, 1.6, 0]).tri([-0.55, 0.7, -0.35], [-0.55, 0.7, 0.35], [-0.4, 1.6, 0]); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 1 + 0.7 * chance(i, 91), s = 0.12 + 0.3 * chance(i, 92); m.at(0.95).beam([q * Math.cos(a), s / 2, q * Math.sin(a)], [q * Math.cos(a) + s, s / 2 + 0.05, q * Math.sin(a) + s], s); } } },
  'ways-swollen': { size: [24, 2, 16], stretch: 1.2, plain: 'bare', fine: swollen },
  'ways-flakes': { size: [8.6, 0.3, 8.6], stretch: 1.3, plain: 'bare', fine: flakes },
  'ways-leaf-left': leaf(false), 'ways-leaf-right': leaf(true),
};

const PALE = GRAY * 1.45;
/** One island by itself in daylight, for the gallery. On the map the Ways are laid out in otherworlds/ways. */
export const waysIsland: Building = {
  id: 'ways-island', name: 'An island in the Ways', place: 'caemlyn-waygate', ground: [420, 220], sign: null,
  says: [
    say('In the Ways flat islands of pitted stone hang in the dark with nothing to hold them up, and bridges and ramps lead from one to the next.', 'EotW', 44),
    say('A tall white slab on each, a Guiding, tells in Ogier script which bridge leads where. Much of the silver inlay has been eaten away.', 'EotW', 44),
    say('A broad white line runs from a Waygate to the first Guiding.', 'EotW', 44),
    say('The stone rail round an island is chest high, and made of plain curves.', 'EotW', 44),
    { what: 'How many feet across anything is.', basis: 'guess', why: 'An island has room for a party with horses to camp on. No number is given.' },
  ],
  build(b) {
    const g = b.from(0, 6, 0);
    g.put('ways-island', STONE, 0, 0, 0, { seen: 0, shade: GRAY }).put('ways-bridge', STONE, R - 4 + BRIDGE / 2, 0, 0, { seen: 0, shade: GRAY }).put('ways-causeway', STONE, 0, 0, R - 8, { seen: 0, shade: GRAY });
    g.put('ways-guiding', STONE, 0, 0, 0, { seen: 0, shade: PALE }).put('ways-guiding-script', 'metal', 0, 0, 0, { seen: 0 });
    for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU; if (Math.abs(Math.sin(a / 2)) < 0.09 || Math.abs(Math.sin((a - Math.PI / 2) / 2)) < 0.12) continue; g.put(i % 7 === 3 ? 'ways-rail-broken' : 'ways-rail', STONE, (R - 1.6) * Math.cos(a), 0, (R - 1.6) * Math.sin(a), { turn: a + Math.PI / 2, seen: 0, shade: GRAY * 1.2 }); }
  },
};
