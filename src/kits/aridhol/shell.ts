// Walls one can see through, and domes like eggshells: how a great building looks once its floors and roofs are gone.
// Everything here is hollow. A wall has two faces and a real opening, and a dome an inside and an outside.
import type { Form } from '../format';
import { chance, type Model, type V } from '../model';

export const TAU = Math.PI * 2;
/** One bay of a storey: how wide and high, and how thick its wall. */
export const BAY = 24, STOREY = 26, THICK = 3.6;
export interface Hole { half: number; sill: number; spring: number; rise: number }
export const WINDOW: Hole = { half: 4.4, sill: 5, spring: 14.6, rise: 5.4 }, DOOR: Hole = { half: 6, sill: -1, spring: 13, rise: 6.6 };
export interface Wall { w: number; h: number; t: number; hole?: Hole; /** How high it still stands at x. */ top?: (x: number) => number; seed?: number; plainTrim?: boolean }

/** A wall with an opening in it, and with its top broken off if `top` says so. Its middle is at z = 0. */
export function pierced(m: Model, rich: boolean, { w, h, t, hole, top, seed = 1, plainTrim }: Wall) {
  const a = hole?.half ?? 0, out = rich ? (hole ? 4 : 8) : hole ? 1 : 3, xs: number[] = [], n = rich ? 10 : 4;
  for (let i = 0; i < out; i++) xs.push(-w / 2 + ((w / 2 - a) * i) / out);
  if (hole) for (let i = 0; i <= n; i++) xs.push(-a * Math.cos((i / n) * Math.PI)); else xs.push(0);
  for (let i = 1; i <= out; i++) xs.push(a + ((w / 2 - a) * i) / out);
  const jag = (x: number, i: number) => (!top ? h : Math.max(0.6, Math.min(h, top(x) + (rich && i % 2 && i < xs.length - 1 ? 2.6 * (chance(i, seed) - 0.5) : 0))));
  const tops = xs.map(jag), head = (x: number) => hole!.spring + hole!.rise * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)), z = t / 2;
  const face = (x0: number, x1: number, y00: number, y01: number, y10: number, y11: number, i: number) => { // a strip from y00..y01 at x0 to y10..y11 at x1
    const rows = rich ? Math.max(1, Math.round(Math.max(y01 - y00, y11 - y10) / 3.2)) : 1;
    for (let k = 0; k < rows; k++) {
      const u = k / rows, v = (k + 1) / rows, p = (x: number, y0: number, y1: number, s: number, o: number): V => [x, y0 + (y1 - y0) * s, o], tone = rich ? 0.94 + 0.12 * chance(i * 3 + k, seed + 40) - (chance(k, i + seed) < 0.12 ? 0.1 : 0) : 0.98;
      m.at(tone).quad(p(x0, y00, y01, u, z), p(x1, y10, y11, u, z), p(x1, y10, y11, v, z), p(x0, y00, y01, v, z));
      m.at(tone * 0.84).quad(p(x1, y10, y11, u, -z), p(x0, y00, y01, u, -z), p(x0, y00, y01, v, -z), p(x1, y10, y11, v, -z));
    }
  };
  const lid = (x0: number, y0: number, x1: number, y1: number) => m.at(1.06).quad([x0, y0, z], [x1, y1, z], [x1, y1, -z], [x0, y0, -z]);
  // What is left over the opening has to hang on to one of its sides.
  const hung = new Set<number>(), over = hole ? xs.map((_, i) => i).filter((i) => i && Math.abs(xs[i - 1] + xs[i]) < 2 * a) : [];
  const clear = (x: number) => top === undefined || top(x) > head(x) + 0.3;
  if (!rich) { let l = -a, r = a; while (l < a && clear(l)) l += 0.1; while (r > -a && clear(r)) r -= 0.1; for (const i of over) { const x = (xs[i - 1] + xs[i]) / 2; if (x < l || x > r) hung.add(i); } } else for (const i of over) { if (tops[i - 1] <= head(xs[i - 1]) + 0.01) break; hung.add(i); }
  if (rich) for (const i of [...over].reverse()) { if (tops[i] <= head(xs[i]) + 0.01) break; hung.add(i); }
  for (let i = 1; i < xs.length; i++) {
    const x0 = xs[i - 1], x1 = xs[i], t0 = tops[i - 1], t1 = tops[i], open = hole && (x0 + x1) / 2 > -a && (x0 + x1) / 2 < a;
    if (!open) { face(x0, x1, -1, t0, -1, t1, i); lid(x0, t0, x1, t1); continue; }
    const s0 = Math.min(hole.sill, t0), s1 = Math.min(hole.sill, t1);
    if (hole.sill > 0) { face(x0, x1, -1, s0, -1, s1, i); lid(x0, s0, x1, s1); }
    const h0 = head(x0), h1 = head(x1);
    if (!hung.has(i)) continue;
    const b0 = Math.min(h0, t0), b1 = Math.min(h1, t1);
    face(x0, x1, b0, t0, b1, t1, i); lid(x0, t0, x1, t1);
    m.at(0.66).quad([x1, b1, z], [x0, b0, z], [x0, b0, -z], [x1, b1, -z]);
  }
  for (const s of [-1, 1]) { // the ends, and the sides of the opening
    const end = tops[s < 0 ? 0 : tops.length - 1], x = (s * w) / 2;
    m.at(0.88); if (s > 0) m.quad([x, -1, z], [x, -1, -z], [x, end, -z], [x, end, z]); else m.quad([x, -1, -z], [x, -1, z], [x, end, z], [x, end, -z]);
    if (!hole) continue;
    const j = s * a, hi = Math.min(hole.spring, tops[xs.findIndex((v) => Math.abs(v - j) < 1e-6)]), lo = Math.min(hi, Math.max(-1, hole.sill));
    m.at(0.72); if (s < 0) m.quad([j, lo, z], [j, lo, -z], [j, hi, -z], [j, hi, z]); else m.quad([j, lo, -z], [j, lo, z], [j, hi, z], [j, hi, -z]);
  }
  // A cornice along the top, where the wall still has one.
  for (let i = 1; i < xs.length; i++) if (tops[i - 1] > h - 0.01 && tops[i] > h - 0.01) {
    const x0 = xs[i - 1], x1 = xs[i], sides = (i === 1 ? 'l' : '') + (i === xs.length - 1 ? 'r' : ''), no = 'kb' + ['l', 'r'].filter((c) => !sides.includes(c)).join('');
    if (rich) m.at(1.02).box(x0, h - 3.2, z, x1, h - 2, z + 0.5, no.replace('b', '')).at(1.1).box(x0, h - 2, z, x1, h, z + 1.3, no.replace('b', ''));
    else if (!plainTrim) m.at(1.08).box(x0, h - 2.4, z, x1, h, z + 1.1, no.replace('b', ''));
  }
  if (!rich) return;
  for (let i = 1; i < xs.length; i++) if (i % 1 === 0 && tops[i - 1] > h - 0.01 && tops[i] > h - 0.01) { const c = (xs[i - 1] + xs[i]) / 2; m.at(0.9).box(c - 0.4, h - 2.8, z + 0.5, c + 0.4, h - 2, z + 1.05, 'kt'); }
  m.at(1.04).box(-w / 2, -1, z, w / 2, Math.min(1.8, ...tops), z + 0.5, 'kb');
  if (!hole) return;
  // The moulding round the opening: pilasters up to the spring, and the arch stones above them.
  const R = 1.5, o = z + 0.55, low = Math.max(hole.sill, 0);
  for (const s of [-1, 1]) { const hi = Math.min(hole.spring, top ? Math.min(top(s * (a + R)), top(s * a)) - 1 : 99); if (hi > low + 1) { const q = [s * a, s * (a + R)].sort((p, r) => p - r); m.at(1.08).box(q[0], low, z, q[1], hi, o, 'kb'); if (hi === hole.spring) m.at(1.14).box(q[0] - 0.3, hi - 0.9, z, q[1] + 0.3, hi, o + 0.35, 'k'); } }
  const arc = 12, at = (i: number, r: number, d: number): V => { const g = (i / arc) * Math.PI; return [-(a + r) * Math.cos(g), hole.spring + (hole.rise + r) * Math.sin(g), d]; };
  for (let i = 0; i < arc; i++) {
    const far = at(i + 0.5, R, 0); if (top && top(far[0]) < far[1] + 0.8) continue;
    m.at(1.04 + 0.1 * (i % 2)).quad(at(i, R, o), at(i, 0, o), at(i + 1, 0, o), at(i + 1, R, o)).at(0.8).quad(at(i, 0, z), at(i + 1, 0, z), at(i + 1, 0, o), at(i, 0, o)).at(1.1).quad(at(i, R, o), at(i + 1, R, o), at(i + 1, R, z), at(i, R, z));
  }
  if (hole.sill > 0 && (!top || top(0) > hole.sill + 1)) m.at(1.1).box(-a - 1.9, hole.sill - 0.9, z, a + 1.9, hole.sill, z + 1, 'k');
}

/** How a dome curves: how far from its middle and how high at t, both against the radius of its foot. */
export type Curve = (t: number) => readonly [r: number, y: number];
const along = (pts: readonly (readonly [number, number])[]): Curve => (t) => { // a smooth line through points (Catmull-Rom)
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i, p = (k: number) => pts[Math.max(0, Math.min(n, k))];
  const mix = (k: 0 | 1) => { const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3); };
  return [Math.max(0, mix(0)), mix(1)];
};
export const ROUND: Curve = (t) => [Math.cos((t * Math.PI) / 2), 0.96 * Math.sin((t * Math.PI) / 2)];
export const ONION: Curve = along([[1, 0], [1.13, 0.17], [1.17, 0.38], [1.07, 0.62], [0.83, 0.85], [0.52, 1.05], [0.25, 1.22], [0.09, 1.38], [0, 1.52]]);
export const TALL: Curve = along([[1, 0], [1, 0.22], [0.97, 0.46], [0.87, 0.72], [0.7, 0.95], [0.48, 1.14], [0.24, 1.28], [0, 1.37]]);
export interface Dome { r: number; curve: Curve; /** Ribs or folds round it. */ lobes?: number; fold?: number; /** How far up it still goes, 0 to 1, by how far round. */ cut?: (round: number) => number; thick?: number; seed?: number }
/** A dome's shell. Both skins, and the broken edge between them. */
export function dome(m: Model, rich: boolean, { r, curve, lobes = 0, fold = 0.05, cut, thick = 0.05, seed = 1 }: Dome) {
  const sides = rich ? 44 : 12, rows = rich ? (cut ? 11 : 12) : cut ? 3 : 6, inner = rich || cut;
  const edge = (i: number) => { const k = ((i % sides) + sides) % sides; return cut ? Math.max(0.02, Math.min(1, cut(k / sides) + (rich ? 0.09 * (chance(k, seed) - 0.5) : 0))) : 1; };
  const at = (i: number, t: number, skin: number): V => { const a = ((i % sides) / sides) * TAU, [p, y] = curve(t), q = r * p * (1 + (lobes ? fold * (Math.abs(Math.cos((a * lobes) / 2)) - 0.6) : 0)), s = Math.max(0, q - skin * thick * r); return [s * Math.cos(a), (y - skin * thick * 0.6 * t) * r, -s * Math.sin(a)]; };
  for (let i = 0; i < sides; i++) {
    const a = edge(i), b = edge(i + 1);
    for (let k = 0; k < rows; k++) {
      const u = k / rows, v = (k + 1) / rows, rib = lobes ? Math.abs(Math.cos((((i + 0.5) / sides) * TAU * lobes) / 2)) : 1, tone = rich ? (0.93 + 0.11 * chance(i + k * 50, seed + 5)) * (lobes ? 0.86 + 0.18 * rib : 1) * (k === 0 ? 1.05 : 1) : 0.98;
      if (!cut && k === rows - 1) { m.at(tone).tri(at(i, u, 0), at(i + 1, u, 0), at(i, 1, 0)); if (inner) m.at(0.6).tri(at(i + 1, u, 1), at(i, u, 1), at(i, 0.97, 1)); continue; }
      m.at(tone).quad(at(i, u * a, 0), at(i + 1, u * b, 0), at(i + 1, v * b, 0), at(i, v * a, 0));
      if (!rich && inner) m.at(0.7).quad(at(i + 1, v * b, 0), at(i + 1, u * b, 0), at(i, u * a, 0), at(i, v * a, 0)); // from afar one skin, seen from both sides
      else if (inner) m.at(0.66 + 0.1 * chance(i + k * 31, seed + 9)).quad(at(i + 1, u * b, 1), at(i, u * a, 1), at(i, v * a, 1), at(i + 1, v * b, 1));
    }
    if (cut && rich) m.at(1.08).quad(at(i, a, 0), at(i + 1, b, 0), at(i + 1, b, 1), at(i, a, 1)).at(0.5).quad(at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, 0), at(i, 0, 0));
  }
}
const wave = (t: number, seed: number) => 0.5 * Math.sin(t * TAU * 2 + seed) + 0.3 * Math.sin(t * TAU * 5 + seed * 2) + 0.2 * Math.sin(t * TAU * 11 + seed * 3);
/** An eggshell with its top hacked off; one with a side gone; and a last shard of one (ACoS 41, LoC 21). */
export const HACKED = (t: number) => 0.56 + 0.2 * wave(t, 1), HALF = (t: number) => { const d = Math.abs(t - 0.5) * 2; return Math.max(0.06, 0.98 - 1.25 * Math.max(0, d - 0.28) ** 0.8) + 0.05 * wave(t, 4); }, SHARD = (t: number) => { const d = Math.abs(t - 0.5) * 2; return d < 0.38 ? 0.84 - 1.3 * d + 0.1 * wave(t, 2) : 0.1 + 0.05 * wave(t, 6); };

/** The height of a curve's top against its radius, and its widest. */
export const reach = (c: Curve): [wide: number, high: number] => { let w = 0, h = 0; for (let i = 0; i <= 40; i++) { const [r, y] = c(i / 40); w = Math.max(w, r); h = Math.max(h, y); } return [w, h]; };
export function domeForm(curve: Curve, r: number, more: Omit<Dome, 'r' | 'curve'> = {}): Form {
  const [w, h] = reach(curve);
  return { size: [2 * r * w, h * r, 2 * r * w], stretch: 3.2, fine: (m) => dome(m, true, { r, curve, ...more }), plain: (m) => dome(m, false, { r, curve, ...more }) };
}
/** A wall's top broken off: in heaps and dips, sloping down one way, or nearly to the ground. */
export const TORN = (x: number) => 15.5 + 3.4 * Math.sin(x * 0.42 + 1) + 2 * Math.sin(x * 0.9), FALLS = (x: number) => 24.5 - (x + 12) * 0.8 + 1.6 * Math.sin(x * 0.8), STUB = (x: number) => 5.2 + 2.2 * Math.sin(x * 0.5 + 2) + 1.2 * Math.sin(x * 1.3);
const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.6, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
export const wall = (spec: Omit<Wall, 'w' | 'h' | 't'>, h = STOREY): Form => both([BAY, h, THICK], (m, rich) => pierced(m, rich, { w: BAY, h, t: THICK, ...spec }), { keep: 1.2 });
