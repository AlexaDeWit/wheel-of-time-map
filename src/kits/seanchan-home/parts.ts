// What gives Seanchan its look here: roofs laid in overlapping plates like the army's armor, with a plume at each end of
// the ridge, lacquered frames on white walls, lattices like an insect's wing, and painted folding screens. All sizes are feet.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { hipped, pitched, type Cover } from '../roofs';
import { TAU, cloth } from '../travelers/shapes';

export const both = (size: Form['size'], stretch: Form['stretch'], draw: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
/** A face turned towards `out`, whichever way its corners run. */
export function face(m: Model, out: V, ...p: V[]) {
  const u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[2][k] - p[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const q = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? p : [...p].reverse();
  for (let i = 1; i < q.length - 1; i++) m.tri(q[0], q[i], q[i + 1]);
}
const FRONT: V = [0, 0, 1], UP: V = [0, 1, 0.6];
/** Overlapping plates, wide and thick at the lip. */
const PLATES: Cover = { wide: 2.7, shows: 2.3, wave: 0, lip: 0.3, bond: true, mix: 0.07 };
const row = pitched(PLATES, [9, 17, 36]), low = pitched({ ...PLATES, wide: 2.2, shows: 1.8 }, [10, 6.5, 17]), wing = pitched({ ...PLATES, wide: 3.4, shows: 3 }, [22, 13.5, 42]);

/** How far up the eaves are bent at a corner, u from 0 to 1 towards it. */
const lift = (u: number) => u ** 2.2;
/** A strip of roof below the wall it hangs on: y = 0 at its lower edge, which is D out. Its plates lap downwards. */
function skirt(m: Model, [W, H, D]: V, rich: boolean) {
  const at = (x: number, t: number, l = 0): V => [x, H * (1 - t) ** 0.85 + l, D * t], n = Math.round(W / 2.4), rows = rich ? 4 : 1;
  for (let k = 0; k < rows; k++) {
    const a = k / rows, b = (k + 1) / rows, lip = rich ? 0.26 : 0;
    if (!rich) { face(m.at(0.93), UP, at(-W / 2, 1), at(W / 2, 1), at(W / 2, 0), at(-W / 2, 0)); continue; }
    for (let i = 0; i < n; i++) { const x = -W / 2 + (i * W) / n, e = x + W / n; face(m.at(0.97 + 0.12 * (chance(i, k) - 0.5)), UP, at(x, b, lip), at(e, b, lip), at(e, a, 0.02), at(x, a, 0.02)); }
    face(m.at(0.5), FRONT, at(-W / 2, b, -0.1), at(W / 2, b, -0.1), at(W / 2, b, lip), at(-W / 2, b, lip));
  }
  face(m.at(0.5), [0, -1, 0], [-W / 2, -0.1, D], [W / 2, -0.1, D], [W / 2, H * 0.55, 0], [-W / 2, H * 0.55, 0]);
}
/** The piece that turns such a strip round a corner. It stands in the corner of the walls and reaches out to +x and +z, its tip bent up. */
function skirtCorner(m: Model, [, H, D]: V, rich: boolean) {
  const n = rich ? 5 : 2, rows = rich ? 4 : 1, tip = H * 0.42;
  const at = (s: number, u: number, t: number, l = 0): V => { const x = u * D * t, y = H * (1 - t) ** 0.85 + tip * lift(u) * t ** 1.5 + l; return s ? [D * t, y, x] : [x, y, D * t]; };
  for (const s of [0, 1]) for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const a = k / rows, b = (k + 1) / rows, u = i / n, w = (i + 1) / n, lip = rich ? 0.26 : 0, out: V = s ? [0.6, 1, 0] : UP;
    m.at(rich ? 0.97 + 0.1 * (chance(i + s * 7, k) - 0.5) : 0.93);
    if (k) face(m, out, at(s, u, b, lip), at(s, w, b, lip), at(s, w, a, 0.02), at(s, u, a, 0.02)); else face(m, out, at(s, u, b, lip), at(s, w, b, lip), [0, H, 0]);
    if (rich) face(m.at(0.5), s ? [1, 0, 0] : FRONT, at(s, u, b, -0.1), at(s, w, b, -0.1), at(s, w, b, lip), at(s, u, b, lip));
    if (k === rows - 1) face(m.at(0.5), [0, -1, 0], at(s, u, 1, -0.1), at(s, w, 1, -0.1), [0, H * 0.55, 0]);
  }
  const r = D * 0.05, p = (t: number): V => { const q = at(0, 1, t, 0.2); return q; }, steps = rich ? 5 : 2;
  for (let i = 0; i < steps; i++) m.at(0.84 + 0.06 * (i % 2)).beam(p(i / steps), p((i + 1) / steps), r, r * 1.3, i === steps - 1);
  const e = p(1); m.at(0.88).beam(e, [e[0] + D * 0.06, e[1] + H * 0.34, e[2] + D * 0.06], r * 0.6, r * 0.6);
}
/** A long thin plume, as on an officer's helmet: it rises from a boss and bends back. It leans towards +z. */
function plume(m: Model, H: number, rich: boolean) {
  const n = rich ? 9 : 3, p = (t: number): V => [0, H * (0.06 + 0.94 * Math.sin(t * 1.9) / Math.sin(1.57)), H * (0.62 * t ** 2.1 - 0.12 * Math.sin(t * Math.PI))];
  for (let i = 0; i < n; i++) { const a = i / n, w = H * 0.085 * (1 - 0.75 * a); m.at(0.95 + 0.08 * (i % 2)).beam(p(a), p((i + 1) / n), w * 1.5, w * 0.6, i === n - 1 || i === 0); }
  m.at(0.86).lathe([[H * 0.1, -0.5], [H * 0.12, H * 0.05], [H * 0.06, H * 0.13], [0, H * 0.14]], rich ? 8 : 4);
}
/** Cells like those of a dragonfly's wing, in flat strips at z. Inside x0..x1, y0..y1. */
function wingLattice(m: Model, x0: number, y0: number, x1: number, y1: number, z: number, cols: number, rows: number, t = 0.1) {
  const X = (i: number) => x0 + ((x1 - x0) * i) / cols, Y = (j: number) => y0 + ((y1 - y0) * j) / rows, sag = ((y1 - y0) / rows) * 0.26;
  const strip = (a: readonly [number, number], b: readonly [number, number]) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / n) * t, v = ((b[0] - a[0]) / n) * t; face(m, FRONT, [a[0] - u / 2, a[1] - v / 2, z], [b[0] - u / 2, b[1] - v / 2, z], [b[0] + u / 2, b[1] + v / 2, z], [a[0] + u / 2, a[1] + v / 2, z]); };
  for (let j = 0; j < rows; j++) {
    const off = j % 2 ? 0.5 : 0;
    for (let i = 0; i <= cols; i++) { const x = Math.min(x1, X(i + off)); if (i + off < cols + 0.01 && i + off > 0.01) strip([x, Y(j) + (j ? sag : 0)], [x, Y(j + 1) - (j < rows - 1 ? sag : 0)]); }
    if (j) for (let i = 0; i < cols * 2; i++) strip([X(i / 2), Y(j) + (i % 2 === (j % 2) ? -sag : sag)], [X((i + 1) / 2), Y(j) + (i % 2 === (j % 2) ? sag : -sag)]);
  }
}

const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => face(m, FRONT, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A round plate on a wall. */
const roundel = (m: Model, x: number, y: number, r: number, z0: number, z1: number, n: number) => m.plate(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [x + r * Math.cos(a), y + r * Math.sin(a)] as const; }), z0, z1);

/** The posts and rails of one bay, W wide and H high, over white plaster. */
function frame(m: Model, W: number, H: number, rich: boolean) {
  const t = W * 0.032;
  for (const s of [-1, 1]) m.at(1).slab(s > 0 ? W / 2 - t : -W / 2, 0, 0, s > 0 ? W / 2 : -W / 2 + t, H, 0.5);
  for (const [y, h, z] of [[0, 0.06, 0.55], [0.93, 0.07, 0.6]] as const) m.at(0.95).slab(-W / 2, y * H, 0, W / 2, (y + h) * H, z);
  if (!rich) { m.at(0.9).slab(-W / 2, H * 0.8, 0, W / 2, H * 0.825, 0.34); return; }
  m.at(0.9).slab(-W / 2, H * 0.8, 0, W / 2, H * 0.825, 0.34);
  for (const s of [-1, 1]) {
    const e = s * (W / 2 - t), i = s * (W / 2 - t - W * 0.09);
    m.at(0.9).plate(s > 0 ? [[e, H * 0.85], [e, H * 0.93], [i, H * 0.93]] : [[e, H * 0.85], [i, H * 0.93], [e, H * 0.93]], 0, 0.3);
  }
}
/** Two sliding leaves of paper behind a lattice. */
function lattice(m: Model, W: number, H: number, rich: boolean) {
  const f = 0.3;
  m.at(rich ? 1.15 : 1.02).quad([-W / 2, 0, 0.12], [W / 2, 0, 0.12], [W / 2, H, 0.12], [-W / 2, H, 0.12]);
  for (const [a, b, c, d] of [[-W / 2, 0, W / 2, f], [-W / 2, H - f, W / 2, H], [-W / 2, f, -W / 2 + f, H - f], [W / 2 - f, f, W / 2, H - f], [-f / 2, f, f / 2, H - f]]) m.at(0.62).slab(a, b, 0, c, d, 0.34);
  if (!rich) return;
  m.at(0.66); for (const s of [-1, 1]) wingLattice(m, s > 0 ? f / 2 : -W / 2 + f, f, s > 0 ? W / 2 - f : -f / 2, H - f, 0.2, 3, 4);
}
/** A pair of doors, each a panel with a moon for a pull. */
function door(m: Model, W: number, H: number, rich: boolean) {
  m.at(0.8).slab(-W / 2, 0, 0, -W / 2 + 0.35, H, 0.5).slab(W / 2 - 0.35, 0, 0, W / 2, H, 0.5).slab(-W / 2, H - 0.4, 0, W / 2, H, 0.6);
  m.at(1).slab(-W / 2 + 0.35, 0, 0, -0.05, H - 0.4, 0.22).slab(0.05, 0, 0, W / 2 - 0.35, H - 0.4, 0.22);
  if (!rich) return;
  for (const s of [-1, 1]) {
    const a = s > 0 ? 0.25 : -W / 2 + 0.55, b = s > 0 ? W / 2 - 0.55 : -0.25;
    for (const [p, q] of [[0.06, 0.3], [0.56, 0.9]]) { pane(m.at(0.8), a, p * H, b, q * H, 0.24); pane(m.at(1.08), a + 0.16, p * H + 0.16, b - 0.16, q * H - 0.16, 0.26); }
    roundel(m.at(1.35), s * 0.62, H * 0.43, 0.36, 0.2, 0.34, 12); roundel(m.at(0.6), s * 0.62, H * 0.43, 0.2, 0.3, 0.35, 10);
  }
}
/** A walk along the front of a house, one step up: boards, posts and a low rail. */
function veranda(m: Model, [W, H, D]: V, rich: boolean) {
  m.at(1.05).box(-W / 2, 0, 0, W / 2, 1.2, D, 'kb'); const post = (x: number) => m.at(0.85).box(x - 0.24, 1.2, D - 0.8, x + 0.24, H, D - 0.32, 'b');
  post(-W / 2 + 0.24); post(W / 2 - 0.24); m.at(0.8).box(-W / 2, H - 0.7, D - 0.85, W / 2, H, D - 0.25);
  if (!rich) return;
  for (let i = 1; i < 9; i++) pane(m.at(0.6), -W / 2 + (W * i) / 9 - 0.04, 0, -W / 2 + (W * i) / 9 + 0.04, 1.2, D + 0.01);
  for (const s of [-1, 1]) m.at(0.78).beam([s * (W / 2 - 0.4), H - 2, D - 0.55], [s * (W / 2 - 2), H - 0.6, D - 0.55], 0.3, 0.25);
}
function rail(m: Model, [W, H]: V, rich: boolean) {
  m.at(1).box(-W / 2, H - 0.4, -0.25, W / 2, H, 0.25).at(0.9).box(-W / 2, 0.35, -0.16, W / 2, 0.65, 0.16);
  for (const x of rich ? [-W / 2 + 0.25, 0, W / 2 - 0.25] : [-W / 2 + 0.25, W / 2 - 0.25]) m.at(0.95).box(x - 0.22, 0, -0.22, x + 0.22, H + 0.35, 0.22, 'b');
  if (rich) for (let i = 0; i < 8; i++) { const a = -W / 2 + (W * i) / 8, b = a + W / 8; m.at(0.85).beam([a, i % 2 ? H - 0.4 : 0.65, 0], [b, i % 2 ? 0.65 : H - 0.4, 0], 0.18, 0.18, false); } else m.at(0.8).box(-W / 2, 1.5, -0.08, W / 2, 1.85, 0.08);
}
/** An open shop front: a broad counter and shelves behind it. */
function shop(m: Model, [W, H, D]: V, rich: boolean) {
  pane(m.at(0.28), -W / 2 + 0.3, 2.4, W / 2 - 0.3, H, 0.1); m.at(0.95).box(-W / 2, 0, 0, W / 2, 2.6, D - 0.4, 'kb').at(1.1).box(-W / 2 - 0.1, 2.6, 0, W / 2 + 0.1, 2.9, D, 'k');
  for (const s of [-1, 1]) m.at(0.85).slab(s * (W / 2 - 0.2) - 0.2, 0, 0, s * (W / 2 - 0.2) + 0.2, H, 0.5); m.at(0.85).slab(-W / 2, H - 0.45, 0, W / 2, H, 0.6);
  if (rich) for (const y of [4.3, 5.9]) m.at(0.9).slab(-W / 2 + 0.4, y, 0.1, W / 2 - 0.4, y + 0.16, 0.8);
}
/** Lacquered boxes, bowls and trays, on such a counter and its shelves. */
function wares(m: Model, [W]: V, rich: boolean) {
  const n = rich ? 7 : 3;
  for (const [y, z, k] of [[2.92, 1.9, 1], [4.48, 0.5, 0.62], [6.08, 0.5, 0.62]] as const) for (let i = 0; i < n; i++) {
    const x = -W / 2 + 1 + ((W - 2) * i) / (n - 1), s = k * (0.75 + 0.5 * chance(i, y)); m.at(0.85 + 0.35 * chance(i, y + 3));
    if (!rich || chance(i, y + 5) < 0.45) m.box(x - 0.45 * s, y, z - 0.35 * s, x + 0.45 * s, y + 0.7 * s, z + 0.35 * s, 'b'); else m.lathe([[0.2 * s, y], [0.45 * s, y + 0.35 * s], [0.5 * s, y + 0.55 * s], [0.4 * s, y + 0.5 * s], [0, y + 0.25 * s]], 7, undefined, x, z);
  }
}
/** One vent on a ridge, with its own small roof. Smoke goes out at its sides. */
function vent(m: Model, rich: boolean) {
  m.at(0.95).box(-3, 0, -1.7, 3, 2.6, 1.7, 'b'); for (const s of [-1, 1]) { const q = (a: number, b: number, c: number, d: number, t: number, o: number) => { m.at(t); face(m, [0, 0, s], [a, b, s * (1.7 + o)], [c, b, s * (1.7 + o)], [c, d, s * (1.7 + o)], [a, d, s * (1.7 + o)]); }; q(-2.7, 0.5, 2.7, 2.3, 0.3, 0.02); if (rich) for (let i = 0; i < 3; i++) q(-2.7, 0.75 + i * 0.55, 2.7, 1 + i * 0.55, 1, 0.1); }
  for (const s of [-1, 1]) { face(m.at(0.9), [0, 1, s], [-3.6, 2.3, s * 2.6], [3.6, 2.3, s * 2.6], [3.6, 4, 0], [-3.6, 4, 0]); face(m.at(0.5), [0, -1, 0], [-3.6, 2.28, s * 2.6], [3.6, 2.28, s * 2.6], [3.6, 2.5, 0], [-3.6, 2.5, 0]); face(m.at(0.7), [s, 0, 0], [s * 3.6, 2.3, 2.6], [s * 3.6, 2.3, -2.6], [s * 3.6, 4, 0]); }
}

// ---------- The great houses ----------
/** One storey of a great front, 24 wide. */
function greatFrame(m: Model, [W, H]: V, rich: boolean) {
  for (const s of [-1, 1]) m.at(1).slab(s > 0 ? W / 2 - 0.9 : -W / 2, 0, 0, s > 0 ? W / 2 : -W / 2 + 0.9, H, 1.2);
  m.at(0.94).slab(-W / 2, 0, 0, W / 2, 1.3, 1.35).slab(-W / 2, H - 2, 0, W / 2, H, 1.35);
  for (const x of [-4, 4]) m.at(0.94).slab(x - 0.35, 1.3, 0, x + 0.35, H - 2, 0.9); m.at(0.9).slab(-W / 2, H * 0.72, 0, W / 2, H * 0.72 + 0.6, 0.85);
  if (!rich) return;
  for (let i = 0; i < 6; i++) { const x = -W / 2 + 0.9 + ((W - 1.8) * (i + 0.5)) / 6; m.at(1.25).plate([[x - 1.2, H - 1], [x, H - 1.65], [x + 1.2, H - 1], [x, H - 0.35]], 1.3, 1.5); }
  for (const s of [-1, 1]) m.at(0.85).plate(s > 0 ? [[W / 2 - 0.9, H - 5], [W / 2 - 0.9, H - 2], [W / 2 - 4, H - 2]] : [[-W / 2 + 0.9, H - 5], [-W / 2 + 4, H - 2], [-W / 2 + 0.9, H - 2]], 0, 0.8);
}
function greatLattice(m: Model, [W, H]: V, rich: boolean) {
  pane(m.at(rich ? 1.08 : 1), -W / 2 + 0.9, 1.3, W / 2 - 0.9, H - 2, 0.15); if (!rich) return;
  for (const [a, b] of [[-W / 2 + 0.9, -4.35], [-3.65, 3.65], [4.35, W / 2 - 0.9]]) { wingLattice(m.at(0.55), a, 4.4, b, H * 0.72, 0.3, 4, 4, 0.16); wingLattice(m.at(0.55), a, H * 0.72 + 0.6, b, H - 2, 0.3, 4, 2, 0.14); m.at(0.72).slab(a, 1.3, 0, b, 4.4, 0.34); m.at(0.95).slab(a + 0.5, 1.8, 0, b - 0.5, 3.9, 0.42); }
}
/** Arms that carry the eaves, stepping out like a beetle's legs. */
function brackets(m: Model, [W, H, D]: V, rich: boolean) {
  const n = 4; m.at(0.8).slab(-W / 2, 0, 0, W / 2, H * 0.25, 0.5); m.at(0.95).box(-W / 2, H * 0.84, D * 0.72, W / 2, H, D);
  for (let i = 0; i < n; i++) { const x = -W / 2 + (W * (i + 0.5)) / n; m.at(1); if (rich) for (const s of [-1, 0, 1]) m.beam([x, H * 0.15, 0.2], [x + s * W * 0.07, H * 0.88, D * 0.85], 0.5, 0.45, false); else m.beam([x, H * 0.15, 0.2], [x, H * 0.88, D * 0.85], 0.6, 0.9, false); if (rich) m.at(1.3).box(x - 0.5, H * 0.1, 0, x + 0.5, H * 0.34, 0.9, 'k'); }
}
function column(m: Model, [W, H]: V, rich: boolean) {
  const r = W / 2; if (!rich) { m.lathe([[r, 0], [r * 0.8, H * 0.04], [r * 0.72, H * 0.95], [r, H]], 8, [0.75, 0.97, 0.8]); return; } m.lathe([[r, 0], [r, H * 0.02], [r * 0.82, H * 0.045], [r * 0.78, H * 0.5], [r * 0.7, H * 0.93], [r * 0.95, H * 0.96], [r, H]], rich ? 18 : 8, [0.7, 0.8, 1, 1, 0.8, 0.8]);
  if (rich) for (const y of [0.1, 0.9]) m.at(1.35).lathe([[r * 0.8, H * y], [r * 0.9, H * (y + 0.004)], [r * 0.9, H * (y + 0.014)], [r * 0.78, H * (y + 0.018)]], 18);
}
export const ARCH = { w: 64, h: 60, d: 12, r: 21, mid: 17 } as const;
/** A wall with a round way through it, cut off level at the ground. */
function moonArch(m: Model, rich: boolean) {
  const { w, h, d, r, mid } = ARCH, n = rich ? 40 : 12, from = Math.asin(-mid / r), to = Math.PI - from, at = (i: number, k: number = r): readonly [number, number] => { const a = from + ((to - from) * i) / n; return [k * Math.cos(a), mid + k * Math.sin(a)]; };
  const rim = (x: number, y: number): readonly [number, number] => { const q = Math.max(Math.abs(x) / (w / 2), y > mid ? (y - mid) / (h - mid) : 0); return [x / q, mid + (y - mid) / q]; };
  for (const s of [-1, 1]) {
    const z = (s * d) / 2, edge = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(i), [X, Y] = rim(x, y); return [X, Math.max(0, Math.min(h, Y))] as const; });
    for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)], [p, q] = [edge[i], edge[i + 1]]; m.at(1); face(m, [0, 0, s], [a[0], a[1], z], [p[0], p[1], z], [q[0], q[1], z], [b[0], b[1], z]); if (p[1] < h && q[1] === h || p[1] === h && q[1] < h) face(m, [0, 0, s], [p[0], p[1], z], [Math.sign(p[0]) * (w / 2), h, z], [q[0], q[1], z]); }
    if (rich) for (let i = 0; i < n; i++) { const [a, b, c, e] = [at(i, r + 0.05), at(i + 1, r + 0.05), at(i, r + 2.6), at(i + 1, r + 2.6)], o = z + s * 0.5; m.at(i % 2 ? 0.86 : 0.94); face(m, [0, 0, s], [a[0], Math.max(0, a[1]), o], [b[0], Math.max(0, b[1]), o], [e[0], Math.max(0, e[1]), o], [c[0], Math.max(0, c[1]), o]); face(m.at(0.7), [c[0], c[1] - mid, 0], [c[0], Math.max(0, c[1]), o], [e[0], Math.max(0, e[1]), o], [e[0], Math.max(0, e[1]), z], [c[0], Math.max(0, c[1]), z]); }
    face(m.at(0.9), [s, 0, 0], [(s * w) / 2, 0, d / 2], [(s * w) / 2, 0, -d / 2], [(s * w) / 2, h, -d / 2], [(s * w) / 2, h, d / 2]);
  }
  for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)]; face(m.at(0.72), [-a[0], mid - a[1], 0], [a[0], a[1], -d / 2 - 0.5], [b[0], b[1], -d / 2 - 0.5], [b[0], b[1], d / 2 + 0.5], [a[0], a[1], d / 2 + 0.5]); }
  face(m.at(1), [0, 1, 0], [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]);
}
/** The lit part of a moon, `k` from 0 (new) to 1 (full), waxing. It lies just proud of the dark disc. */
function phase(m: Model, k: number, rich: boolean) {
  const r = 10, n = rich ? 24 : 10, f = 1 - 2 * k, p = (i: number, s: number): V => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [r * Math.cos(a) * s, 11 + r * Math.sin(a), 0.75]; };
  for (let i = 0; i < n; i++) { const q = [p(i, f), p(i, 1), p(i + 1, 1), p(i + 1, f)]; m.at(1); if (i && i < n - 1) face(m, FRONT, ...q); else face(m, FRONT, ...(i ? [q[0], q[1], q[2]] : [q[0], q[2], q[3]])); }
}
const phases: Forms = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`moon-${i + 1}`, both([22, 22, 0.8], [2.2, 2.2, 2.2], (m, rich) => phase(m, (i + 1) / 9, rich))]));

/** The folds of a standing screen of six leaves. */
const LEAVES = 6, foldAt = (x: number) => { const u = ((x + 8) / 16) * LEAVES, i = Math.floor(u), t = u - i; return 1.3 * (i % 2 ? 1 - t : t) - 0.65; };
function screen(m: Model, rich: boolean) {
  for (let i = 0; i < LEAVES; i++) {
    const a = -8 + (16 * i) / LEAVES, b = a + 16 / LEAVES, za = i % 2 ? 0.65 : -0.65, zb = -za;
    for (const s of [-1, 1]) { const o = s * 0.07; face(m.at(0.97 + 0.08 * (i % 2)), [0, 0, s], [a, 0.3, za + o], [b, 0.3, zb + o], [b, 8, zb + o], [a, 8, za + o]); }
    if (rich) for (const y of [0.3, 7.75]) m.at(0.45).beam([a, y + 0.12, za], [b, y + 0.12, zb], 0.26, 0.26, false);
    if (rich) m.at(0.45).beam([a, 0, za], [a, 8, za], 0.2, 0.2);
  }
}
/** A flat shape painted on both faces of a screen: [x, y] corners, anticlockwise. */
const painted = (m: Model, pts: readonly (readonly [number, number])[]) => { for (const s of [-1, 1]) for (let i = 1; i < pts.length - 1; i++) face(m, [0, 0, s], ...[pts[0], pts[i], pts[i + 1]].map(([x, y]): V => [x, y, foldAt(x) + s * 0.16])); };
const leaf = (x: number, y: number, a: number, l: number, w: number): [number, number][] => { const c = Math.cos(a), s = Math.sin(a); return [[x, y], [x + l * 0.5 * c + w * s, y + l * 0.5 * s - w * c], [x + l * c, y + l * s], [x + l * 0.5 * c - w * s, y + l * 0.5 * s + w * c]]; };
/** Strange long-tailed birds. */
function birds(m: Model, rich: boolean) {
  for (const [x, y, s, k] of [[-4.6, 4.8, 1, 1], [2.9, 5.6, -1, 0.9], [5.4, 2.4, -1, 0.75]] as const) {
    m.at(1.05); painted(m, leaf(x, y, s > 0 ? 0.25 : Math.PI - 0.25, 1.9 * k, 0.45 * k)); painted(m, leaf(x + s * 1.5 * k, y + 0.45 * k, s > 0 ? 0.9 : Math.PI - 0.9, 1.1 * k, 0.16 * k));
    for (let i = 0; i < (rich ? 4 : 2); i++) { m.at(0.85 + 0.1 * i); painted(m, leaf(x + 0.1 * s, y, (s > 0 ? Math.PI + 0.3 : -0.3) + s * i * 0.24, (2.5 - i * 0.2) * k, 0.13 * k)); painted(m, leaf(x + s * 0.8 * k, y + 0.2 * k, (s > 0 ? 1.9 : 1.24) + s * i * 0.28, 1.8 * k, 0.16 * k)); }
  }
}
/** Branches in flower. */
function blooms(m: Model, rich: boolean) {
  const n = rich ? 26 : 9; for (let i = 0; i < n; i++) { const t = chance(i, 1), x = -7.2 + 14.4 * chance(i, 2), y = 0.9 + 6.2 * t * (0.5 + 0.5 * Math.abs(Math.sin(x * 0.8))), r = (rich ? 0.3 : 0.5) * (0.8 + 0.6 * chance(i, 3)); m.at(0.85 + 0.35 * chance(i, 4)); painted(m, Array.from({ length: 5 }, (_, j) => [x + r * Math.cos(j * 1.2566), y + r * Math.sin(j * 1.2566)] as const)); }
}
/** A throne of clear crystal: blades that rise round a seat. */
function throne(m: Model, rich: boolean) {
  m.at(0.95).box(-3, 0, -2.4, 3, 2.6, 2.6, 'b').at(1.15).box(-3.3, 2.6, -2.4, 3.3, 3, 2.8);
  const n = rich ? 13 : 5;
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, h = 16 - 8.4 * Math.abs(u) ** 1.3 + (rich ? 0.9 * (chance(i, 4) - 0.5) : 0), x = u * 4, w = 8.4 / n / 2, z = -2.6 + 1.6 * u * u, lean = u * 1.5; const f: V[] = [[x - w, 0, z], [x, 0, z + w * 1.3], [x + w, 0, z], [x, 0, z - w * 1.3]], t: V[] = f.map(([a, , c]): V => [a + lean * 0.8, h * 0.84, c - 0.3]), tip: V = [x + lean, h, z - 0.4]; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4, o: V = [[-1, 0.1, 1], [1, 0.1, 1], [1, 0.1, -1], [-1, 0.1, -1]][j] as unknown as V; m.at([1.25, 0.9, 0.75, 1.05][j]); face(m, o, f[j], f[k], t[k], t[j]); face(m, o, t[j], t[k], tip); } }
  for (const s of [-1, 1]) for (let i = 0; i < (rich ? 3 : 0); i++) m.at(1.1 - i * 0.12).beam([s * 3.4, 2, 1.8 - i * 1.5], [s * (4.2 + i * 0.2), 5.4 + i * 1.3, 2 - i * 1.5], 0.7, 0.7);
}
/** A walk under its own posts, open on both sides. */
function arcade(m: Model, [W, H, D]: V, rich: boolean) {
  m.at(0.9).box(-W / 2, 0, -D / 2, W / 2, 1.5, D / 2, 'b');
  for (const z of [-D / 2 + 1, D / 2 - 1]) { for (const x of rich ? [-W / 3, 0, W / 3] : [-W / 3, 0, W / 3]) if (rich) { m.at(1).lathe([[0.75, 1.5], [0.6, 2.2], [0.55, H - 1.6]], 8, undefined, x, z); for (const s of [-1, 1]) m.at(0.9).beam([x, H - 3.4, z], [x + s * 2, H - 1.5, z], 0.35, 0.3, false); } else m.at(1).box(x - 0.55, 1.5, z - 0.55, x + 0.55, H - 1.5, z + 0.55, 'bt'); m.at(0.95).box(-W / 2, H - 1.6, z - 0.5, W / 2, H, z + 0.5); }
}
/** The tiled top of a wall, and the lines of plates down both its sides. */
function cap(m: Model, [W, H, D]: V, rich: boolean) {
  const n = rich ? 6 : 1;
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const a = -W / 2 + (W * i) / n, b = a + W / n; face(m.at(rich ? (i % 2 ? 0.9 : 1.04) : 0.95), [0, 1, s], [a, 0, (s * D) / 2], [b, 0, (s * D) / 2], [b, H * 0.8, 0], [a, H * 0.8, 0]); } face(m.at(0.5), [0, -1, 0], [-W / 2, 0, (s * D) / 2], [W / 2, 0, (s * D) / 2], [W / 2, 0.3, 0], [-W / 2, 0.3, 0]); face(m.at(0.7), [s, 0, 0], [(s * W) / 2, 0, D / 2], [(s * W) / 2, 0, -D / 2], [(s * W) / 2, H * 0.8, 0]); }
  m.at(0.85).box(-W / 2, H * 0.68, -0.45, W / 2, H, 0.45, 'b');
}
/** A lantern of stone on a post, for a garden or a stair. */
function lampStone(m: Model, rich: boolean) { const k = rich ? 8 : 4; m.lathe([[1.3, 0], [1.3, 0.5], [0.6, 0.9], [0.5, 3.9], [1.25, 4.5], [1.25, 4.7]], k, [0.9, 1, 0.95, 0.9, 1]); if (!rich) m.at(0.95).box(-0.9, 4.7, -0.9, 0.9, 6.3, 0.9, 'tb'); else for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.785; m.at(0.95).box(1.05 * Math.cos(a) - 0.16, 4.7, 1.05 * Math.sin(a) - 0.16, 1.05 * Math.cos(a) + 0.16, 6.3, 1.05 * Math.sin(a) + 0.16, 'b'); } m.lathe([[0, 6.25], [1.9, 6.25], [1.7, 6.6], [0.5, 7.4], [0, 8.1]], k, [0.5, 0.9, 1.05, 0.95]); }
/** Curtains round a litter, and its poles are apart. */
const silk = (m: Model, rich: boolean) => { const n = rich ? 8 : 2; for (const s of [-1, 1]) { cloth(m, n, 1, (u, v) => [(-2.6 + 5.2 * u) * 1, 6 - 4.6 * v, s * (1.72 + (rich ? 0.09 * Math.sin(u * 26) * v : 0))], rich ? (u) => 0.95 + 0.12 * Math.sin(u * 26) : 1); cloth(m, 2, 1, (u, v) => [s * 2.72, 6 - 4.6 * v, -1.6 + 3.2 * u], 0.9); } };
/** The pole frame of a pen for great beasts. */
const pen = (m: Model, [W, H]: V, rich: boolean) => { for (const s of [-1, 1]) m.at(0.95).box(s * (W / 2 - 0.7) - 0.7, 0, -0.7, s * (W / 2 - 0.7) + 0.7, H, 0.7, 'b'); for (const y of [0.25, 0.55, 0.85]) { m.at(1).beam([-W / 2, H * y, 0], [W / 2, H * y, 0], 0.8, 0.7, false); if (rich) for (const s of [-1, 1]) m.at(0.5).box(s * (W / 2 - 0.7) - 0.8, H * y - 0.6, -0.85, s * (W / 2 - 0.7) + 0.8, H * y + 0.6, 0.85); } };
function moonBridge(m: Model, rich: boolean) {
  const n = rich ? 24 : 8, W = 8, D = 52, r = 9.5, top = (z: number) => 12 * Math.max(0, Math.cos((z / D) * 1.5708)) ** 0.9 + 0.5, under = (z: number) => (Math.abs(z) < r ? Math.sqrt(r * r - z * z) * 0.98 : 0), Z = (i: number) => -D + (2 * D * i) / n;
  const cuts = [...new Set([...Array.from({ length: n + 1 }, (_, i) => Z(i)), ...Array.from({ length: rich ? 17 : 5 }, (_, i) => r * Math.sin(((i / (rich ? 16 : 4)) - 0.5) * Math.PI))])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], p = Math.max(0.02, top(a)), q = Math.max(0.02, top(b)); if (b - a < 1e-6) continue;
    face(m.at(rich ? 0.95 + 0.08 * (i % 2) : 0.99), [0, 1, 0], [-W, p, a], [W, p, a], [W, q, b], [-W, q, b]);
    for (const s of [-1, 1]) { face(m.at(0.95), [s, 0, 0], [s * W, Math.min(p, under(a)), a], [s * W, Math.min(q, under(b)), b], [s * W, q, b], [s * W, p, a]); if (rich) m.at(1.06).beam([s * (W - 0.4), p + 2.6, a], [s * (W - 0.4), q + 2.6, b], 0.5, 0.7, false); if (rich && i % 3 === 0) m.at(1).box(s * (W - 0.4) - 0.3, q, b - 0.3, s * (W - 0.4) + 0.3, q + 2.6, b + 0.3, 'bt'); }
    if (Math.abs((a + b) / 2) < r) face(m.at(0.6), [0, -1, 0], [-W, under(a), a], [W, under(a), a], [W, under(b), b], [-W, under(b), b]);
  }
}
const both3 = (size: V, stretch: Form['stretch'], f: (m: Model, size: V, rich: boolean) => void, keep?: number) => both(size, stretch, (m, r) => f(m, size, r), keep);

export const parts: Forms = {
  ...phases,
  plates: hipped(PLATES, [40, 17, 32]), 'plates-great': hipped({ ...PLATES, wide: 4, shows: 3.6 }, [120, 34, 76]), 'plates-mid': hipped({ ...PLATES, wide: 3.2, shows: 2.8 }, [72, 20, 42]), 'plates-long': hipped({ ...PLATES, wide: 3.2, shows: 2.8 }, [125, 17, 29]), 'plates-hall': hipped({ ...PLATES, wide: 5, shows: 4.4 }, [210, 42, 96]), 'plates-vast': hipped({ ...PLATES, wide: 6, shows: 5 }, [260, 74, 160]),
  'plates-row': row.bay, 'plates-row-end': row.end, 'plates-low': low.bay, 'plates-low-end': low.end, 'plates-wing': wing.bay, 'plates-wing-end': wing.end,
  skirt: both3([17, 3.4, 6], [1.7, 1.6, 1.5], skirt), 'skirt-corner': both3([6, 3.4, 6], [1.5, 1.6, 1.5], skirtCorner),
  'skirt-great': both3([24, 9, 15], [1.7, 1.7, 1.6], skirt), 'skirt-great-corner': both3([15, 9, 15], [1.6, 1.7, 1.6], skirtCorner),
  /** A plume at the end of a ridge. It leans along +z. */
  finial: both([0.9, 6.4, 4], [3.2, 3.2, 3.2], (m, r) => plume(m, 6.4, r)),
  frame: both([13, 10, 0.6], [1.6, 1.35, 1.35], (m, r) => frame(m, 13, 10, r), 0.45),
  lattice: both([7, 5.4, 0.4], [1.6, 1.5, 1.35], (m, r) => lattice(m, 7, 5.4, r)),
  door: both([5.4, 7.8, 0.6], 1.4, (m, r) => door(m, 5.4, 7.8, r)),
  veranda: both3([12, 9.6, 6], [1.7, 1.35, 1.35], veranda), rail: both3([12, 3.4, 0.6], [1.6, 1.4, 1.6], rail),
  shop: both3([11, 8, 3], [1.6, 1.3, 1.3], shop), wares: both3([11, 7, 3], [1.6, 1.3, 1.3], wares, 0.8),
  plinth: both([18, 1.8, 0.7], [1.7, 1.6, 1.5], (m, r) => { m.at(0.92).slab(-9, 0, 0, 9, 1.5, 0.7).at(1.06).slab(-9, 1.5, 0, 9, 1.8, 0.8); if (r) for (let i = 1; i < 5; i++) pane(m.at(0.6), -9 + i * 3.6 - 0.05, 0, -9 + i * 3.6 + 0.05, 1.5, 0.72); }),
  /** A painted board by the door that says whose house it is. */
  tally: both([1.5, 2.8, 0.25], 1.4, (m, r) => { m.at(r ? 1 : 0.82).slab(-0.75, 0, 0, 0.75, 2.8, 0.18); if (r) { m.at(0.45).slab(-0.75, 2.6, 0, 0.75, 2.8, 0.25).slab(-0.75, 0, 0, 0.75, 0.2, 0.25); roundel(m.at(0.5), 0, 1.95, 0.42, 0.18, 0.22, 10); for (let i = 0; i < 3; i++) m.at(0.5).slab(-0.45, 0.4 + i * 0.35, 0.1, 0.45 - 0.25 * (i % 2), 0.55 + i * 0.35, 0.21); } }),
  vent: both([7.2, 4, 5.2], 1.5, vent),
  'emblem-bowl': both([2.6, 2.2, 0.2], 1.3, (m, r) => { const n = r ? 12 : 6; m.at(1).plate(Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * Math.PI; return [0.95 * Math.cos(a), 1.35 + 0.8 * Math.sin(a)] as const; }), 0, 0.12).slab(-0.4, 0.3, 0, 0.4, 0.6, 0.12).at(1.2).slab(-1.1, 1.35, 0, 1.1, 1.5, 0.18); }),
  'emblem-cloth': both([2.6, 2.2, 0.2], 1.3, (m, r) => { m.at(1).slab(-0.9, 0.4, 0, 0.9, 1.9, 0.1); for (let i = 0; i < (r ? 4 : 2); i++) m.at(0.6).slab(-0.9, 0.5 + i * (r ? 0.38 : 0.7), 0, 0.9, 0.62 + i * (r ? 0.38 : 0.7), 0.14); }),

  'great-frame': both3([24, 18, 1.5], [1.6, 1.6, 1.35], greatFrame, 0.9), 'great-lattice': both3([24, 18, 0.5], [1.6, 1.6, 1.35], greatLattice),
  brackets: both3([24, 4.4, 5], [1.5, 1.6, 2.2], brackets), 'lacquer-column': both3([4, 44, 4], [1.6, 1.7, 1.6], column),
  'moon-arch': both([ARCH.w, ARCH.h, ARCH.d + 1], [1.9, 1.9, 2.2], moonArch), 'moon-dark': both([22, 22, 0.7], 2.2, (m, r) => { roundel(m.at(1), 0, 11, 11, 0, 0.6, r ? 32 : 14); }),
  screen: both([16, 8, 1.6], [1.5, 1.5, 1.5], screen), 'screen-birds': both([16, 8, 1.8], 1.5, birds, 0.5), 'screen-blooms': both([16, 8, 1.8], 1.5, blooms, 0.6),
  'crystal-throne': both([11, 16, 7], 1.6, throne), arcade: both3([24, 15, 15], [1.5, 1.35, 1.4], arcade), 'wall-cap': both3([18, 3.4, 6], [1.7, 1.6, 2.4], cap),
  /** A tall round cabinet. */
  cabinet: both([5, 8, 5], 1.4, (m, r) => { m.lathe([[1.9, 0], [1.9, 0.7], [2.4, 0.9], [2.4, 7], [2.6, 7.2], [2.5, 7.6], [0, 8]], r ? 18 : 8, [0.7, 0.9, 1, 1.1, 1, 0.95]); if (r) for (const a of [-0.55, 0, 0.55]) m.at(0.5).beam([2.42 * Math.sin(a), 1.2, 2.42 * Math.cos(a)], [2.42 * Math.sin(a), 6.7, 2.42 * Math.cos(a)], 0.1, 0.1); }),
  'log-perch': both([12, 8, 3], 1.4, (m, r) => { for (const s of [-1, 1]) m.at(0.9).beam([s * 4.5, 0, 0], [s * 4, 7, 0], 0.7); m.at(1.05).beam([-6, 7.2, 0], [6, 7.5, 0], 0.8); if (r) for (const s of [-1, 1]) m.at(0.85).beam([s * 4.5, 0, -1.4], [s * 4.2, 4, 0], 0.4); }),
  /** A bridge whose arch and its image in the water make a round moon. It runs along z. */
  'span-moon': both([16, 15, 104], [1.7, 1.5, 1.6], moonBridge),
  'beast-eagle': both([2.6, 4, 3], 1.2, (m, r) => { const n = r ? 10 : 4; m.at(1).lathe([[0, 0.2], [0.5, 0.6], [0.95, 1.5], [0.9, 2.4], [0.45, 3], [0.42, 3.4], [0, 3.7]], n); for (const s of [-1, 1]) { m.at(0.9).beam([s * 0.95, 2.6, 0], [s * 0.75, 0.1, -0.7], 0.55); if (r) m.at(0.8).beam([s * 0.3, 0, 0.1], [s * 0.3, 0.7, 0.1], 0.2); } m.at(0.85).beam([0, 1, -0.5], [0, -0.9, -1.1], 0.7); if (r) m.at(1.1).beam([0, 3.35, 0.3], [0, 3.1, 0.95], 0.24); }),
  'beast-eagle-crest': both([2.6, 4, 3], 1.2, (m, r) => { m.at(1).beam([0, 3.5, 0.1], [0, 3.95, -0.75], 0.34); if (r) m.at(0.95).beam([0, 3.4, -0.2], [0, 3.55, -0.95], 0.26); for (const s of [-1, 1]) m.at(0.95).beam([s * 0.78, 0.5, -0.62], [s * 0.72, -0.35, -0.95], 0.6); }),
  // Turak's furniture has no straight line in it (TGH 29).
  'curved-chair': both([3.4, 5.6, 3], 1.3, (m, r) => { const bow = (p: readonly V[], t: number) => { for (let i = 1; i < p.length; i++) m.beam(p[i - 1] as V, p[i] as V, t); }; m.at(1); const n = r ? 7 : 1;
    for (const s of [-1, 1]) { const arc = (f: (t: number) => V) => Array.from({ length: n + 1 }, (_, i) => f(i / n)); if (!r) m.beam([s * 1.25, 0, 1.2], [s * 1.25, 3.5, 1], 0.24); else bow(arc((t) => [s * (1.1 + 0.3 * Math.sin(t * Math.PI)), 2 * t, 1.3 - 0.9 * Math.sin(t * Math.PI) - 0.2 * t]), 0.24); bow(arc((t) => [s * (1.1 + 0.25 * Math.sin(t * Math.PI) - 0.5 * t * t), 5.2 * t, -1.2 + 0.8 * Math.sin(t * Math.PI) - 0.1 * t]), 0.24); if (r) bow(arc((t) => [s * (1.2 + 0.25 * Math.sin(t * Math.PI)), 3.3 + 0.35 * Math.sin(t * Math.PI), -0.5 + 1.6 * t]), 0.2); }
    for (let i = 0; i < (r ? 5 : 1); i++) m.at(0.95).box(-1.15, 1.95 - 0.08 * Math.sin((i / 4) * Math.PI), -0.8 + i * 0.4, 1.15, 2.2 - 0.08 * Math.sin((i / 4) * Math.PI), r ? -0.4 + i * 0.4 : 1.2);
    bow(Array.from({ length: n + 1 }, (_, i) => [-0.7 + (1.4 * i) / n, 5.05 + 0.4 * Math.sin((i / n) * Math.PI), -1.3] as V), 0.26); if (r) for (const x of [-0.4, 0, 0.4]) bow([[x, 2.1, -0.6], [x * 1.3, 3.4, -0.55], [x, 5.2, -1.25]], 0.2); }),
  'stone-lamp': both([3.8, 8.1, 3.8], 1.6, lampStone), 'litter-silk': both([5.6, 6, 3.6], 1.3, silk), pen: both3([24, 11, 1.7], [1.5, 1.35, 1.35], pen),
};
