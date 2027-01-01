// Ghealdan's own parts. From the books: gray stone under slate, tile or thatch, scrollwork on the eaves and gables of the
// best houses, wide windows there and narrow ones in a village inn, long narrow barns and high stone pens for goats.
// Mullions, hoods and doorways follow old upland stone farmhouses (see SAYS in build.ts). The scrolls are ours.
import type { Form, Forms } from '../format';
import { parts as andor } from '../andor/parts';
import { parts as altara } from '../altaran/parts';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, pitched, pitchedSize } from '../roofs';
import { parts as tear } from '../tear/parts';
import { parts as west } from '../two-rivers/parts';
import { emblems } from './emblems';
import { courses as laid } from '../cairhien/parts';
import { grounds as domaniGrounds } from '../domani/grounds';
import { banners, streams } from '../domani/banners';
import { borderland } from '../borderland/parts';

const from = (kit: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => [n, kit[n]]));
const slate = pitched(SLATES, pitchedSize(9, 28, 17)), tile = pitched(PANTILE, pitchedSize(8, 32, 18));
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

/** A stone scroll: a ribbon that winds in on itself, standing out from z0 to z1. It starts at the angle `a0`. */
function scroll(m: Model, x: number, y: number, r: number, a0: number, turn: 1 | -1, z0: number, z1: number, n = 14, wide = 0.27, tone = 1) {
  const p = (i: number, q: number, z: number): V => { const t = i / n, a = a0 + turn * t * 9.2, k = r * (1 - 0.8 * t); return [x + k * q * Math.cos(a), y + k * q * Math.sin(a), z]; };
  const face = (a: V, b: V, c: V, d: V) => (turn > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a));
  for (let i = 0; i < n; i++) { const w = 1 - wide * (1 + i / n); m.at(1.16 * tone); face(p(i, w, z1), p(i, 1, z1), p(i + 1, 1, z1), p(i + 1, w, z1)); m.at(0.85 * tone); face(p(i, 1, z1), p(i, 1, z0), p(i + 1, 1, z0), p(i + 1, 1, z1)); }
}
/** How high a gable stands so far from its middle, under a roof from Raise.roof(). Shares of its width and height. */
const rake = (x: number) => 1 - Math.abs(x) * 2 * 0.883;
const GW = 32, GH = 20;
/** Blocks of stone in courses, `proud` of the wall and cut back at their edges. Rough ones differ more. `half` is how far
 *  from the middle a course may reach at a height, for a gable. */
function courses(m: Model, w: number, h: number, high: number, long: number, rough: number, salt: number, half?: (y: number) => number) {
  const e = w / 2, n = Math.round(h / high), one = h / n, edge = 0.09;
  m.at(0.7); if (half) m.quad([-half(0), 0, 0.04], [half(0), 0, 0.04], [half(h), h, 0.04], [-half(h), h, 0.04]); else pane(m, -e, 0, e, h, 0.04);
  for (let j = 0; j < n; j++) for (let x = -e - long * chance(j, salt), i = 0; x < e; i++) {
    const wide = long * (1 - rough * 0.5 + rough * chance(i, j + salt + 1)), y0 = j * one, y1 = y0 + one, R = half ? Math.max(0.3, half(y1) - 0.1) : e, a = Math.max(-R, x), b = Math.min(R, x + wide), z = 0.13 + 0.16 * rough * chance(i + 5, j + salt), k = edge + 0.06 * rough * chance(j, i + salt + 2);
    x += wide;
    if (b - a < 0.35) continue;
    m.at(0.96 + 0.16 * (chance(i, j + salt + 3) - 0.5)).quad([a + k, y0 + k, z], [b - k, y0 + k, z], [b - k, y1 - k, z], [a + k, y1 - k, z]);
    m.at(0.72).quad([a, y0, 0.05], [b, y0, 0.05], [b - k, y0 + k, z], [a + k, y0 + k, z]).at(1.06).quad([a + k, y1 - k, z], [b - k, y1 - k, z], [b, y1, 0.05], [a, y1, 0.05]);
  }
}
/** A carved board of stone that climbs both edges of a gable, and a pair of scrolls under its point. */
function gable(m: Model, rich: boolean) {
  const top = (x: number) => GH * rake(x / GW) - 0.5, wide = 2.5, e = GW / 2;
  for (const s of [1, -1]) {
    const q = (x: number, d: number, z: number): V => [s * x, top(x) - d, z], face = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a));
    const X = e - 0.1; // the lower edge stops where it meets the eaves
    m.at(rich ? 0.62 : 0.86); face(q(0, wide, 0.3), q(X, wide, 0.3), q(X, 0, 0.3), q(0, 0, 0.3));
    m.at(0.55); face(q(0, wide, 0), q(X, wide, 0), q(X, wide, 0.3), q(0, wide, 0.3));
    for (const [d, h, z] of [[0, 0.32, 0.62], [wide - 0.24, 0.3, 0.55]]) { m.at(1.12); face(q(0, d + h, z), q(X, d + h, z), q(X, d, z), q(0, d, z)); m.at(0.7); if (rich) face(q(0, d + h, 0), q(X, d + h, 0), q(X, d + h, z), q(0, d + h, z)); }
    if (!rich) continue;
    for (let i = 0; i < 9; i++) { const x = 1.5 + i * 1.64; scroll(m, s * x, top(x) - wide / 2 - 0.02, 0.86, s > 0 ? 2.2 : 0.9, s > 0 ? -1 : 1, 0.3, 0.52, 11); }
  }
  const y = GH - 7.2;
  if (rich) { for (const s of [1, -1] as const) scroll(m, s * 1.55, y, 1.5, s > 0 ? 3.14 : 0, s > 0 ? -1 : 1, 0.05, 0.45, 20); m.at(1.1).plate([[-0.5, y - 1.9], [0, y - 3], [0.5, y - 1.9], [0, y + 2.2]], 0, 0.5); }
  else { m.at(0.95); for (const s of [1, -1]) m.plate([[s * 1.55 - 1, y - 1], [s * 1.55 + 1, y - 1], [s * 1.55 + 1, y + 1], [s * 1.55 - 1, y + 1]], 0, 0.15); }
}

/** Stone slabs leaded with dark glass. Bars of stone stand between the lights, and a hood throws the rain off. */
function lights(m: Model, w: number, h: number, n: number, transom: number | null, hood: boolean, rich: boolean) {
  const e = w / 2, sill = 0.5, head = h - (hood ? 1.15 : 0.6), jamb = 0.62, each = (w - 2 * jamb) / n, bar = 0.17;
  m.at(0.2); pane(m, -e + jamb, sill, e - jamb, head, 0.08);
  if (rich) { m.at(0.55); for (let i = 0; i < n; i++) { const x = -e + jamb + i * each; for (const t of [1 / 3, 2 / 3]) pane(m, x + each * t - 0.025, sill, x + each * t + 0.025, head, 0.11); } const rows = Math.round((head - sill) / 0.75); for (let j = 1; j < rows; j++) { const y = sill + ((head - sill) * j) / rows; pane(m, -e + jamb, y - 0.025, e - jamb, y + 0.025, 0.11); } }
  for (const s of [-1, 1]) if (rich) for (let j = 0, k = 4; j < k; j++) { const y0 = sill + ((head - sill) * j) / k, y1 = sill + ((head - sill) * (j + 1)) / k, o = j % 2 ? 0 : 0.3; m.at(1.02 + 0.08 * chance(j, s + 3)).slab(s < 0 ? -e - o + 0.3 : e - jamb, y0 + 0.02, 0, s < 0 ? -e + jamb : e + o - 0.3, y1 - 0.02, 0.36); } else m.at(1.03).slab(s < 0 ? -e + 0.1 : e - jamb, sill, 0, s < 0 ? -e + jamb : e - 0.1, head, 0.36);
  m.at(1.08).slab(-e, 0, 0, e, sill, 0.6).at(1.04).slab(-e + 0.1, head, 0, e - 0.1, head + 0.6, 0.38);
  for (let i = 1; i < n; i++) { const x = -e + jamb + i * each; if (rich) m.at(1.1).quad([x - bar * 0.4, sill, 0.34], [x + bar * 0.4, sill, 0.34], [x + bar * 0.4, head, 0.34], [x - bar * 0.4, head, 0.34]).at(0.9).quad([x - bar, sill, 0.1], [x - bar * 0.4, sill, 0.34], [x - bar * 0.4, head, 0.34], [x - bar, head, 0.1]).quad([x + bar * 0.4, sill, 0.34], [x + bar, sill, 0.1], [x + bar, head, 0.1], [x + bar * 0.4, head, 0.34]); else { m.at(1.03); pane(m, x - bar, sill, x + bar, head, 0.3); } }
  if (transom) { m.at(1.05); if (rich) m.slab(-e + jamb, transom - 0.16, 0.1, e - jamb, transom + 0.16, 0.36); else pane(m, -e + jamb, transom - 0.16, e - jamb, transom + 0.16, 0.3); }
  if (hood) { m.at(1.12).slab(-e - 0.25, h - 0.42, 0, e + 0.25, h, 0.7); if (rich) for (const s of [-1, 1]) m.at(1.05).slab(s < 0 ? -e - 0.25 : e - 0.17, h - 1.3, 0, s < 0 ? -e + 0.17 : e + 0.25, h - 0.42, 0.55); }
}
const window = (w: number, h: number, n: number, transom: number | null, hood: boolean): Form => ({ size: [w, h, 0.7], stretch: 1.35, keep: 0.4, fine: (m) => lights(m, w, h, n, transom, hood, true), plain: (m) => lights(m, w, h, n, transom, hood, false) });
/** One lintel cut to a low point, on stone jambs. Wide enough for a door of 4. */
function doorway(m: Model, rich: boolean) {
  for (const s of [-1, 1]) { const a = s < 0 ? -3.1 : 2; if (rich) for (let j = 0; j < 5; j++) { const o = j % 2 ? 0 : 0.35; m.at(0.98 + 0.09 * chance(j, s + 12)).slab(s < 0 ? a - o + 0.2 : a, j * 1.34 - (j ? 0 : 0.8), 0, s < 0 ? a + 1.1 : a + 0.9 + o, j * 1.34 + 1.31, 0.55); } else m.at(1.02).slab(a, -0.8, 0, a + 1.1, 6.7, 0.5); }
  for (const s of [-1, 1]) { const q = (x: number, y: number, z: number): V => [s * x, y, z], face = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)); m.at(1.08); face(q(0, 7.5, 0.58), q(2, 6.7, 0.58), q(3.2, 8.7, 0.58), q(0, 8.7, 0.58)); face(q(2, 6.7, 0.58), q(3.2, 6.7, 0.58), q(3.2, 8.7, 0.58), q(3.19, 8.7, 0.58)); m.at(0.6); face(q(0, 7.5, 0), q(2, 6.7, 0), q(2, 6.7, 0.58), q(0, 7.5, 0.58)); }
  m.at(1.12).slab(-3.5, 8.7, 0, 3.5, 9.1, 0.95);
  if (rich) for (const s of [1, -1] as const) scroll(m, s * 1.45, 8.05, 0.42, s > 0 ? 3.1 : 0, s > 0 ? -1 : 1, 0.58, 0.7, 10);
}
const planked = (m: Model, rich: boolean) => {
  const top = (x: number) => 7.5 - 0.4 * Math.abs(x);
  if (rich) for (let i = 0; i < 5; i++) { const a = -2 + i * 0.8, b = a + 0.8; m.at(0.94 + 0.16 * chance(i, 31)).quad([a + 0.02, 0, 0.16], [b - 0.02, 0, 0.16], [b - 0.02, top(b), 0.16], [a + 0.02, top(a), 0.16]); } else m.at(0.98).quad([-2, 0, 0.16], [2, 0, 0.16], [2, 6.7, 0.16], [-2, 6.7, 0.16]).tri([-2, 6.7, 0.16], [2, 6.7, 0.16], [0, 7.5, 0.16]);
  if (!rich) return;
  for (const y of [1.1, 5.5]) { m.at(0.36).slab(-1.9, y, 0.16, 1.3, y + 0.24, 0.24); for (const k of [1, -1] as const) scroll(m, 1.2, y + 0.12 + k * 0.28, 0.3, -k * 1.57, k, 0.16, 0.24, 8, 0.27, 0.32); }
  m.at(0.35).lathe([[0, 3.3], [0.16, 3.4], [0.16, 3.6], [0, 3.7]], 6, undefined, 1.5, 0.28);
};
/** Two leaves carved all over with scrolls, for Wayland's Forge. */
const carved = (m: Model, rich: boolean) => {
  m.at(0.6).slab(-3.4, 0, 0, -2.9, 8.6, 0.5).slab(2.9, 0, 0, 3.4, 8.6, 0.5).slab(-3.7, 8.5, 0, 3.7, 9.2, 0.62);
  m.at(rich ? 0.72 : 0.88).slab(-2.9, 0, 0, 2.9, 8.5, 0.16).at(0.35); pane(m, -0.06, 0, 0.06, 8.5, 0.2);
  if (!rich) return;
  for (const s of [1, -1] as const) {
    for (const [a, b] of [[0.14, 0.42], [2.5, 2.82]]) m.at(1).slab(Math.min(s * a, s * b), 0.1, 0.16, Math.max(s * a, s * b), 8.4, 0.3);
    for (const y of [0.1, 3.1, 6.05, 8.05]) m.at(1).slab(s > 0 ? 0.14 : -2.82, y, 0.16, s > 0 ? 2.82 : -0.14, y + 0.35, 0.3);
    for (const y of [1.15, 2.45, 4.1, 5.35, 7.25]) for (const k of [1, -1] as const) scroll(m, s * 1.46 + k * 0.5, y + k * 0.12, 0.56, k > 0 ? 3.1 : 0, k > 0 ? -1 : 1, 0.16, 0.34, 11);
  }
  for (const s of [-1, 1]) m.at(0.4).lathe([[0, 4.6], [0.15, 4.7], [0.15, 4.9], [0, 5]], 6, undefined, s * 0.28, 0.42);
};
/** A gabled porch of stone with a bench of shade in it. y = 0 is the floor, and its front stands 6 out. */
const porch = (m: Model, rich: boolean) => {
  const W = 4.6, D = 6, H = 8.4, P = 12.6, o = 2.3, t = 7;
  for (const s of [-1, 1]) { const q = (x: number, y: number, z: number): V => [s * x, y, z], face = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a));
    m.at(1); face(q(W, -1, D), q(W, -1, 0), q(W, H, 0), q(W, H, D)); face(q(o, -1, D), q(W, -1, D), q(W, H, D), q(o, t, D)); face(q(0, t + 0.9, D), q(o, t, D), q(W, H, D), q(0, P - 0.3, D));
    m.at(0.5); face(q(o, -1, 0), q(o, -1, D), q(o, t, D), q(o, t, 0)); m.at(0.4); face(q(0, t + 0.9, 0), q(o, t, 0), q(o, t, D), q(0, t + 0.9, D));
    const k = rich ? 5 : 1; for (let i = 0; i < k; i++) { const a = i / k, b = (i + 1) / k, y = (u: number) => P - (P - H + 0.55) * u, l = rich ? 0.16 : 0.1, x = (u: number) => (W + 0.6) * u; m.at(0.68 + 0.05 * (i % 2)); face(q(x(b), y(b) + l, D + 0.5), q(x(b), y(b) + l, 0), q(x(a), y(a) + 0.02, 0), q(x(a), y(a) + 0.02, D + 0.5)); m.at(0.45); face(q(x(b), y(b) - 0.1, D + 0.5), q(x(b), y(b) - 0.1, 0), q(x(b), y(b) + l, 0), q(x(b), y(b) + l, D + 0.5)); }
    m.at(1.08); face(q(0, P - 0.75, D + 0.5), q(W + 0.6, H - 1.15, D + 0.5), q(W + 0.6, H - 0.4, D + 0.5), q(0, P + 0.1, D + 0.5)); m.at(0.55); face(q(0, P - 0.75, D), q(W + 0.6, H - 1.15, D), q(W + 0.6, H - 1.15, D + 0.5), q(0, P - 0.75, D + 0.5));
  }
  m.at(0.95).box(-o, -1, 0, o, 0.1, D, 'bklr');
  if (!rich) return;
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const w = j % 2 ? 0.9 : 1.3; m.at(1.02 + 0.1 * chance(j, s + 40)).slab(s < 0 ? -W - 0.05 : W - w, j * 1.35, D, s < 0 ? -W + w : W + 0.05, j * 1.35 + 1.28, D + 0.12); m.slab(s < 0 ? -o - 0.55 : o, j * 1.16, D, s < 0 ? -o : o + 0.55, j * 1.16 + 1.1, D + 0.2); }
  for (const s of [1, -1] as const) scroll(m, s * 0.62, 9.7, 0.6, s > 0 ? 3.1 : 0, s > 0 ? -1 : 1, D, D + 0.2, 12);
};
/** A goat, about to eat something. It looks along +x. */
const goat = (m: Model, rich: boolean) => {
  const n = rich ? 8 : 4, ring = (x: number, y: number, r: number, k = 1): V[] => Array.from({ length: n }, (_, i) => { const a = ((i + (rich ? 0 : 0.5)) / n) * 6.28319; return [x, y + r * k * Math.sin(a), r * 0.72 * Math.cos(a)]; });
  const all = [ring(-1.5, 2.1, 0.25), ring(-1.2, 2.1, 0.62), ring(-0.2, 2.02, 0.72), ring(0.8, 2.15, 0.62), ring(1.25, 2.5, 0.42), ring(1.75, 3.05, 0.27), ring(2, 3.2, 0.3), ring(2.55, 2.95, 0.14)], body = rich ? all : [1, 3, 6, 7].map((i) => all[i]);
  for (let k = 1; k < body.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.at(0.82 + 0.3 * Math.max(0, Math.sin(((i + 0.5) / n) * 6.283))).quad(body[k - 1][j], body[k - 1][i], body[k][i], body[k][j]); }
  m.at(0.7); for (const [x, z] of [[-1.1, 0.3], [-1, -0.3], [0.75, 0.3], [0.95, -0.3]]) m.beam([x, 1.8, z], [x + (z > 0 ? 0.12 : -0.08), 0, z], 0.24, 0.24, false);
  m.at(0.45); for (const z of [0.14, -0.14]) { m.beam([1.95, 3.4, z], [1.7, 3.9, z * 1.8], 0.14, 0.14, false).beam([1.7, 3.9, z * 1.8], [1.25, 4.05, z * 2.6], 0.1, 0.1, false); }
  if (rich) m.at(0.8).beam([2.3, 2.85, 0], [2.25, 2.4, 0], 0.16, 0.1).at(0.9).beam([-1.5, 2.3, 0], [-1.8, 2.65, 0], 0.16).beam([1.9, 3.25, 0.25], [1.75, 3.15, 0.7], 0.1, 0.2).beam([1.9, 3.25, -0.25], [1.75, 3.15, -0.7], 0.1, 0.2);
};

/** A star of six points: two triangles, one over the other. */
function star6(m: Model, x: number, y: number, r: number, at: (x: number, y: number) => V, side: 1 | -1 = 1) { m.at(1); for (const k of [0, 1]) { const p = (i: number): V => { const a = Math.PI / 2 + k * Math.PI / 3 + (i / 3) * 6.28319, [q, v, z] = at(x + r * Math.cos(a), y + r * Math.sin(a)); return [q, v, z + side * 0.01 * k]; }; if (side > 0) m.tri(p(0), p(1), p(2)); else m.tri(p(2), p(1), p(0)); } }
export const parts: Forms = {
  ...from(west, 'thatch thatch-end barn-door window-small chimney'),
  ...from(tear, 'footing planks'), ...from(andor, 'ashlar ashlar-high band shopfront haystack hoist coach-arch coach-doors'), ...from(altara, 'stair'),
  ...emblems,
  // Small sheds stand under the same slate, and low walls between the same cut corners.
  slates: { ...slate.bay, stretch: [1.5, 2.2, 2.2] }, 'slates-end': { ...slate.end, stretch: [1.5, 2.2, 2.2] }, quoins: { ...andor.quoins, stretch: [1.5, 2.2, 1.5] }, tiles: { ...tile.bay, stretch: [1.5, 2.2, 2.2] }, 'tiles-end': { ...tile.end, stretch: [1.5, 2.2, 2.2] },

  /** Rough stone in courses, and the same stone in a gable. Squared stone is Andor's. */
  rubbled: { size: [16, 10, 0.35], stretch: [1.5, 1.45, 1.5], plain: 'bare', fine: (m) => courses(m, 16, 10, 0.95, 2, 0.8, 140) },
  'rubbled-gable': { size: [26, 18, 0.35], stretch: [2.2, 2.3, 1.5], plain: 'bare', fine: (m) => courses(m, 26, 17.2, 0.98, 2.1, 0.8, 150, (y) => 13 * Math.min(1, (1 - y / 18) / 0.883) - 0.25) },
  'ashlar-gable': { size: [32, 20, 0.35], stretch: 2, plain: 'bare', fine: (m) => courses(m, 32, 19.2, 1.33, 2.4, 0.1, 160, (y) => 16 * Math.min(1, (1 - y / 20) / 0.883) - 0.25) },

  /** One or two lights, for a village. */
  slit: window(3.2, 4.4, 2, null, false),
  /** A row of three lights under a hood. */
  mullion: window(6.4, 5, 3, null, true),
  /** Wide and high, with a crossbar: for the best houses. */
  'mullion-great': window(9, 7.2, 4, 4.6, true),
  doorway: { size: [7, 9.1, 0.95], stretch: 1.3, fine: (m) => doorway(m, true), plain: (m) => doorway(m, false) },
  /** Planks on hinges that end in scrolls. Fits `doorway`. */
  door: { size: [4, 7.5, 0.35], stretch: 1.3, fine: (m) => planked(m, true), plain: (m) => planked(m, false) },
  'door-scrolled': { size: [7.4, 9.2, 0.62], stretch: 1.3, fine: (m) => carved(m, true), plain: (m) => carved(m, false) },
  porch: { size: [10.4, 12.7, 6.5], stretch: 1.25, fine: (m) => porch(m, true), plain: (m) => porch(m, false) },

  /** A bay of carved stone under the eaves: scrolls that run one into the next. y = 0 is its lower edge. */
  'scroll-eaves': {
    size: [8, 2.4, 0.9], stretch: [1.4, 1.4, 1.5], keep: 0.9,
    fine: (m) => {
      m.at(0.62).slab(-4, 0, 0, 4, 2.4, 0.25).at(1.1).slab(-4, 0, 0, 4, 0.3, 0.55).at(1.14).slab(-4, 2.05, 0, 4, 2.4, 0.9);
      for (let i = 0; i < 4; i++) { const x = -3 + i * 2; scroll(m, x, 1.17, 0.84, 3.14, -1, 0.25, 0.5, 13); m.at(1.1).quad([x - 1, 0.32, 0.4], [x - 0.55, 0.32, 0.4], [x - 0.7, 1.2, 0.4], [x - 1, 1.5, 0.4]); }
    },
    plain: (m) => m.at(0.86).slab(-4, 0, 0, 4, 2.05, 0.3).at(1.12).slab(-4, 2.05, 0, 4, 2.4, 0.9),
  },
  /** The same up both edges of a gable. As wide as the wall, as high as the roof rises. */
  'scroll-gable': { size: [GW, GH, 0.65], stretch: 1.5, keep: 0.9, fine: (m) => gable(m, true), plain: (m) => gable(m, false) },

  /** Where a fire was put out in time: soot that climbs a wall. */
  scorch: {
    size: [11, 8, 0.15], stretch: 1.5, plain: 'bare', keep: 3,
    fine: (m) => { const top = (i: number) => (i % 12 ? 2 + 5.6 * Math.sin((i / 12) * Math.PI) * (0.55 + 0.45 * chance(i, 171)) : 0.4), x = (i: number) => -5.5 + (i * 11) / 12; for (let i = 0; i < 12; i++) m.at(1 + 0.25 * chance(i, 170)).quad([x(i), 0, 0.12], [x(i + 1), 0, 0.12], [x(i + 1), top(i + 1), 0.12], [x(i), top(i), 0.12]); },
  },
  goat: { size: [4.4, 4.1, 1.1], stretch: 1.35, fine: (m) => goat(m, true), plain: (m) => goat(m, false) },
  /** Old sailcloth or blanket tacked to a wall. */
  patch: {
    size: [7, 7, 0.4], stretch: 1.6,
    fine: (m) => { const p = (i: number, j: number): V => [-3.5 + i * 1.4 + (i % 5 ? 0.15 * (chance(i, j + 80) - 0.5) : 0), 7 - j * 1.75 - (j ? 0.35 * Math.sin(i * 1.3) * (j / 4) : 0.18 * (i % 2)), 0.12 + 0.24 * chance(i, 81) * (j / 4) + 0.06 * (i % 2)]; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) m.at(0.86 + 0.16 * (i % 2)).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); },
    plain: (m) => { m.at(0.94); pane(m, -3.5, 0, 3.5, 7, 0.2); },
  },
  /** Packing cases, stood one on another. */
  crates: {
    size: [5, 5.4, 2.8], stretch: 1.5,
    fine: (m) => { for (const [x0, y0, x1, y1, z] of [[-2.5, 0, 0.1, 2.5, 2.8], [0.2, 0, 2.5, 2.1, 2.5], [-1.9, 2.5, 0.9, 5.2, 2.5]]) { m.at(0.8).box(x0, y0, 0, x1, y1, z, 'b'); for (let i = 0; i < 3; i++) { const h = (y1 - y0) / 3; m.at(0.96 + 0.14 * chance(i, x0 + 7)).slab(x0, y0 + i * h + 0.05, z, x1, y0 + (i + 1) * h - 0.05, z + 0.08); } for (const x of [x0, x1 - 0.3]) m.at(0.66).slab(x, y0, z + 0.08, x + 0.3, y1, z + 0.16); } },
    plain: (m) => { m.at(0.94).box(-2.5, 0, 0, 0.1, 2.5, 2.85, 'bk').box(0.2, 0, 0, 2.5, 2.1, 2.6, 'bk').box(-1.9, 2.5, 0, 0.9, 5.2, 2.6, 'bk'); },
  },
  /** For the palaces: hedges, statues of nobody, flags, and the three stars of the realm to sew on them. */
  ...from(andor, 'dormer dormer-roof chimney-stack'), spire: borderland.spire, 'flag-field': banners.flag, hanging: banners.hanging, mast: banners.mast, bed: domaniGrounds.bed, soil: domaniGrounds.soil, 'iron-gate': domaniGrounds['iron-gate'],
  /** Squared stone for great walls: the same courses over more of the wall at once. */
  'ashlar-broad': { size: [24, 22, 0.3], stretch: 1.6, plain: 'bare', fine: (m) => laid(m, 24, 22, 11, 7, 0.22) },
  /** A long clipped hedge, square and a little rough. */
  'hedge-long': {
    size: [26, 6, 3.2], stretch: [1.6, 1.8, 1.5],
    fine: (m) => { const n = 20, at = (i: number, j: number): V => { const [y, z] = [[-0.3, 1.45], [1.6, 1.6], [3.8, 1.55], [5.7, 1.45], [5.95, 0], [5.7, -1.45], [3.8, -1.55], [1.6, -1.6], [-0.3, -1.45]][j], q = i === 0 || i === n ? 0 : chance(i, j + 51) - 0.5; return [-13 + (26 * i) / n, y + (j ? q * 0.3 : 0), z + q * 0.35 * Math.sign(z)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) m.at([0.78, 0.92, 1, 1.15, 1.15, 1, 0.92, 0.78][j] + 0.14 * (chance(i, j + 61) - 0.5)).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); m.at(0.9).box(-13, -0.3, -1.45, 13, 5.7, 1.45, 'kftb'); },
    plain: (m) => m.at(0.92).box(-13, -0.3, -1.5, 13, 5.85, 1.5, 't').at(1.1).quad([-13, 5.85, 1.5], [13, 5.85, 1.5], [13, 5.85, -1.5], [-13, 5.85, -1.5]),
  },
  'three-stars': { size: [4, 10, 0.3], stretch: 2.4, keep: 0.6, fine: (m) => { for (const y of [1.7, 5, 8.3]) star6(m, 0, y, 1.5, (x, v) => [x, v, 0]); }, plain: (m) => { for (const y of [1.7, 5, 8.3]) star6(m, 0, y, 1.5, (x, v) => [x, v, 0]); } },
  /** The same over a flag-field, one behind the other down the cloth and seen from both sides. */
  'flag-stars': { size: [14, 7, 1.6], stretch: 1.9, keep: 1.4, fine: (m) => { for (const u of [2.6, 6, 9.4]) for (const s of [1, -1] as const) star6(m, u, 3, 1.35, (x, v) => { const [a, b, c] = streams(x / 14, v / 6); return [a, b, c + s * 0.09]; }, s); }, plain: (m) => { for (const u of [2.6, 6, 9.4]) star6(m, u, 3, 1.35, (x, v) => { const [a, b, c] = streams(x / 14, v / 6); return [a, b, c + 0.09]; }); } },
};
