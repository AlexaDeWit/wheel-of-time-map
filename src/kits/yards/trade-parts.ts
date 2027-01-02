// What craftsmen work with in the yard behind a workshop, and what their signs show.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { form, wheel } from '../streets/stalls';
import { cloth, TAU } from '../travelers/shapes';
import { post, slope } from './shapes';

const emblem = (size: readonly [number, number, number], draw: (m: Model, rich: boolean) => void): Forms[string] => form(size, draw, { stretch: 1.3 });
/** A flat shape from a closed outline, thick enough to stand out from a board. */
const flat = (m: Model, points: readonly (readonly [number, number])[], thick = 0.1) => m.plate(points, 0, thick);
const round = (n: number, rx: number, ry: number, y: number, from = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * TAU; return [rx * Math.cos(a), y + ry * Math.sin(a)]; });

export const tradeParts: Forms = {
  // ---------- Under a roof in the yard ----------
  /** Six posts and a roof of boards, open to the front. */
  shelter: form([15, 10, 12], (m, rich) => {
    for (const x of [-7, 0, 7]) { post(m, x, 5.2, -0.6, 9.2, 0.45); post(m, x, -5.2, -0.6, 7.2, 0.45); }
    if (rich) { for (const x of [-7, 0, 7]) m.at(0.72).beam([x, 7.1, -5.3], [x, 9.1, 5.3], 0.35, 0.3); for (const s of [-1, 1]) m.at(0.7).beam([s * 7, 7.6, 5.2], [s * 5.4, 9, 5.2], 0.25, 0.25); m.at(0.75).beam([-7.3, 9.2, 5.2], [7.3, 9.2, 5.2], 0.35, 0.3); }
    slope(m, -7.5, 7.5, 5.9, 9.85, -6, 7.35, rich, 101);
  }, { stretch: 1.35 }),
  /** A raised hearth under a hood, with its chimney. It is taller than the shelter it stands in. */
  forge: form([5, 13.5, 4.6], (m, rich) => {
    m.at(0.9).box(-2.5, -0.6, -2.1, 2.5, 2.9, 2.1, 'b').at(0.28).box(-1.9, 2.9, -1.4, 1.9, 3.1, 1.6, 'b');
    const a = 5.2, b = 8.4, p = (x: number, y: number, z: number): V => [x, y, z];
    for (const s of [-1, 1]) m.at(0.85).box(s * 2.15 - 0.3, 2.9, -2.1, s * 2.15 + 0.3, a, -1.3, 'b');
    m.at(0.95).quad(p(-2.5, a, 2.1), p(2.5, a, 2.1), p(1.1, b, -0.2), p(-1.1, b, -0.2)).quad(p(2.5, a, 2.1), p(2.5, a, -2.1), p(1.1, b, -2), p(1.1, b, -0.2)).quad(p(2.5, a, -2.1), p(-2.5, a, -2.1), p(-1.1, b, -2), p(1.1, b, -2)).quad(p(-2.5, a, -2.1), p(-2.5, a, 2.1), p(-1.1, b, -0.2), p(-1.1, b, -2)).at(0.35).quad(p(-2.5, a, -2.1), p(2.5, a, -2.1), p(2.5, a, 2.1), p(-2.5, a, 2.1));
    m.at(0.92).box(-1.1, b, -2, 1.1, 13.2, -0.2, 'bt').at(0.25).quad(p(-1.1, 13.2, -0.2), p(1.1, 13.2, -0.2), p(1.1, 13.2, -2), p(-1.1, 13.2, -2));
    if (rich) for (let i = 0; i < 9; i++) m.at(0.55 + 0.3 * chance(i, 102)).box(-1.6 + (i % 3) * 1.1, 3.1, -1 + Math.floor(i / 3) * 0.8, -0.9 + (i % 3) * 1.1, 3.3 + 0.2 * chance(i, 103), -0.5 + Math.floor(i / 3) * 0.8, 'b');
  }, { stretch: 1.2 }),
  /** An anvil on its block, all in the dark of the forge. */
  anvil: form([3.2, 3.4, 1.7], (m, rich) => {
    m.at(0.75).lathe([[0.8, -0.2], [0.72, 2], [0, 2]], rich ? 9 : 5); m.at(1).box(-0.45, 2, -0.3, 0.45, 2.6, 0.3, 'b').box(-0.9, 2.6, -0.4, 0.9, 3.3, 0.4);
    m.at(1.08).tri([0.9, 2.65, 0.3], [0.9, 2.65, -0.3], [1.7, 3.2, 0]).tri([0.9, 3.3, -0.35], [0.9, 3.3, 0.35], [1.7, 3.2, 0]).tri([0.9, 3.3, 0.35], [0.9, 2.65, 0.3], [1.7, 3.2, 0]).tri([0.9, 2.65, -0.3], [0.9, 3.3, -0.35], [1.7, 3.2, 0]);
  }),
  /** A kiln for pots: a fire mouth below, a dome, and a short stack. */
  kiln: form([8.4, 12, 9], (m, rich) => {
    const n = rich ? 18 : 9;
    m.lathe(rich ? [[4, -0.6], [3.95, 3.2], [3.6, 5.6], [2.8, 7.7], [1.7, 9.2], [1.2, 10], [1.25, 12], [0.85, 12], [0.8, 10.5], [0, 10.5]] : [[4, -0.6], [3.9, 3.6], [2.8, 7.7], [1.2, 10], [1.2, 12], [0, 12]], n, rich ? [0.92, 0.96, 1, 1.03, 1, 0.92, 0.9, 0.5, 0.2] : [0.94, 0.98, 1.03, 0.92, 0.5], 0, -0.3);
    m.at(0.85).box(-1.5, -0.6, 3, 1.5, 3.3, 4.4, 'b').at(0.15).plate([[-0.9, 0], [0.9, 0], [0.9, 1.7], [0.45, 2.3], [-0.45, 2.3], [-0.9, 1.7]], 4.41, 4.43);
    if (rich) for (const y of [2.2, 5]) m.lathe([[3.99 - (y > 3 ? 0.28 : 0), y], [4.1 - (y > 3 ? 0.28 : 0), y], [4.08 - (y > 3 ? 0.3 : 0), y + 0.35], [3.9 - (y > 3 ? 0.3 : 0), y + 0.35]], n, [0.75, 0.8, 0.85], 0, -0.3);
  }, { stretch: 1.25 }),

  // ---------- What they make, and out of what ----------
  /** Staves laid crosswise to dry, in a hollow tower. */
  staves: form([4.6, 5.6, 4.6], (m, rich) => {
    if (!rich) { m.at(0.84).box(-2.1, 0, -2.1, 2.1, 5.4, 2.1, 'b'); return; }
    m.at(0.3).box(-1.3, 0, -1.3, 1.3, 5.2, 1.3, 'b');
    for (let j = 0; j < 14; j++) for (let i = 0; i < 4; i++) { const u = (i < 2 ? -1.95 : 1.05) + (i % 2) * 0.72, y = j * 0.39, t = 0.1 * (chance(i, j + 104) - 0.5); m.at(0.85 + 0.3 * chance(j, i + 105)); if (j % 2) m.box(u + t, y, -2.25 + t, u + 0.4 + t, y + 0.3, 2.25 + t, 'b'); else m.box(-2.25 + t, y, u + t, 2.25 + t, y + 0.3, u + 0.4 + t, 'b'); }
  }, { stretch: 1.25 }),
  /** Wheels that wait for a cart, leaning on a rail. */
  wheels: form([10.4, 4.6, 2.2], (m, rich) => {
    for (const x of [-4.9, 4.9]) post(m, x, -0.7, -0.5, 3.6); m.at(0.85).beam([-5.1, 3.2, -0.7], [5.1, 3.2, -0.7], 0.24, 0.24);
    wheel(m, -2.8, 0.1, 2.2, rich); wheel(m, 0.4, 0.5, 1.9, rich); wheel(m, 3.2, 0.1, 1.75, rich);
  }),
  /** Beams and boards with laths between, so that the wind gets through. */
  timber: form([14, 3.8, 5], (m, rich) => {
    if (!rich) { m.at(0.94).box(-6.8, 0.1, -2.3, 6.8, 3.7, 2.3, 'b'); return; }
    m.at(0.35).box(-6.3, 0.1, -2, 6.3, 3.3, 2, 'b');
    for (let j = 0; j < 4; j++) { for (const x of [-5, 0, 5]) m.at(0.7).box(x - 0.2, j * 0.95, -2.3, x + 0.2, j * 0.95 + 0.18, 2.3, 'b'); for (let i = 0; i < 5; i++) { const o = 0.5 * (chance(i, j + 106) - 0.5); m.at(0.86 + 0.28 * chance(j, i + 107)).box(-6.7 + o, j * 0.95 + 0.18, -2.3 + i * 0.94, 6.7 + o, j * 0.95 + 0.9, -1.48 + i * 0.94); } }
  }, { stretch: 1.3 }),
  /** A log up on trestles, half sawn into boards, with the long saw still in it. */
  sawing: form([13, 7.4, 4.6], (m, rich) => {
    for (const x of [-4.4, 4.4]) { for (const s of [-1, 1]) m.at(0.75).beam([x - 0.5, -0.2, 2 * s], [x, 4.3, 0.35 * s], 0.34, 0.34, rich); if (rich) m.at(0.8).beam([x, 4.1, -1.3], [x, 4.1, 1.3], 0.34, 0.4); }
    m.at(0.95).beam([-6.2, 5, 0], [0.6, 5, 0], 1.5, 1.5);
    for (const s of [-1, 0, 1]) m.at(1.15).beam([0.6, 5, s * 0.52], [6.2, 5, s * 0.52], 1.45, 0.4);
    m.at(0.4).box(0.75, 2.4, 0.22, 1.25, 7, 0.3); if (rich) for (const y of [2.3, 7]) m.at(0.8).beam([1, y, -0.5], [1, y, 1], 0.2, 0.2);
  }),
  /** Pots on boards to dry. */
  'pot-rack': form([9, 6, 2.2], (m, rich) => {
    for (const x of [-4.3, 0, 4.3]) for (const z of rich ? [-0.85, 0.85] : [0]) m.at(0.75).box(x - 0.12, -0.3, z - (rich ? 0.12 : 0.9), x + 0.12, 6, z + (rich ? 0.12 : 0.9), 'b');
    for (const y of [1.1, 3, 4.9]) { m.at(0.85).box(-4.45, y, -0.95, 4.45, y + 0.14, 0.95); if (!rich) { m.at(1.05).box(-4.1, y + 0.14, -0.5, 4.1, y + 0.95, 0.5, 'b'); continue; } for (let i = 0; i < 9; i++) if (chance(i, y + 108) > 0.15) { const x = -3.9 + i * 0.97, k = 0.75 + 0.35 * chance(i, y + 109); m.lathe((i % 3 ? [[0.24, 0], [0.46, 0.5], [0.34, 1], [0.4, 1.15], [0, 1]] : [[0.25, 0], [0.5, 0.5], [0.42, 0.52], [0, 0.2]]).map(([r, h]) => [r * k, y + 0.14 + h * k] as const), 7, [1.05, 1.1, 1.15, 0.5], x, 0.2 * (i % 2 ? 1 : -1)); } }
  }, { stretch: 1.25 }),
  /** Six pits with a wooden rim, full of oak bark and water. */
  vats: form([13, 1.1, 9], (m, rich) => { for (let i = 0; i < 6; i++) { const x = -4.3 + (i % 3) * 4.3, z = i > 2 ? 2.2 : -2.2, dark = 0.22 + 0.16 * chance(i, 110); if (rich) m.lathe([[1.85, -0.4], [1.85, 0.9], [1.6, 0.9], [1.6, 0.35], [0, 0.35]], 14, [0.85, 1.1, 0.6, dark], x, z); else m.lathe([[1.85, -0.4], [1.85, 0.8], [0, 0.6]], 6, [0.85, dark + 0.15], x, z); } }, { stretch: 1.3, keep: 0.6 }),
  /** Frames to stretch a hide in, and the hides. */
  'hide-frames': form([12, 7, 1.2], (m, rich) => { for (let i = 0; i < 2; i++) { const x = -3 + i * 6; for (const s of [-1, 1]) m.at(0.85).beam([x + s * 2.6, -0.5, 0], [x + s * 2.6, 6.9, 0], 0.3, 0.3); for (const y of [0.9, 6.5]) m.at(0.9).beam([x - 2.8, y, 0], [x + 2.8, y, 0], 0.26, 0.26); if (rich) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, c = Math.cos(a), s = Math.sin(a), far = Math.min(2.6 / Math.max(0.01, Math.abs(c)), 2.8 / Math.max(0.01, Math.abs(s))); m.at(0.6).beam([x + 1.8 * c, 3.7 + 2.1 * s, 0], [x + far * c, 3.7 + far * s, 0], 0.05, 0.05, false); } } }, { stretch: 1.25 }),
  hides: form([10, 5, 0.3], (m, rich) => { for (let i = 0; i < 2; i++) { const x = -3 + i * 6, n = rich ? 20 : 8, at = Array.from({ length: n }, (_, k): [number, number] => { const a = (k / n) * TAU, r = 1 + 0.16 * Math.cos(4 * a + 0.6) + 0.05 * Math.sin(7 * a + i); return [x + 1.85 * r * Math.cos(a), 3.7 + 2.05 * r * Math.sin(a)]; }); m.at(1).plate(at, -0.04, 0.04, true); } }, { stretch: 1.25, keep: 0.8 }),
  /** Long racks that a dyer hooks wet cloth on, and the cloth, in two dyes. */
  tenters: form([17, 7.2, 1.2], (m, rich) => { for (let i = 0; i < 4; i++) m.at(0.85).beam([-8.1 + i * 5.4, -0.7, 0], [-8.1 + i * 5.4, 7.1, 0], 0.32, 0.32); for (const y of rich ? [1, 6.7] : [6.7]) m.at(0.95).beam([-8.4, y, 0], [8.4, y, 0], 0.24, 0.2); }, { stretch: 1.3 }),
  ...Object.fromEntries([0, 1].map((k) => [k ? 'tenter-cloth-b' : 'tenter-cloth', form([16, 5.6, 0.7], (m, rich) => { cloth(m, rich ? 12 : 2, rich ? 4 : 1, (u, v) => [k ? 0.2 + u * 7.6 : -7.8 + u * 7.6, 6.6 - v * 5.4, 0.22 + 0.2 * Math.sin(u * 17 + k) * v], (u) => 1 + 0.08 * Math.sin(u * 17 + k)); }, { stretch: 1.3, keep: 0.8 })])),
  /** A loom in its frame, with the weaver's bench, and the web on it. */
  loom: form([6.4, 6.3, 6.6], (m, rich) => {
    for (const x of [-2.9, 2.9]) { for (const [z, h] of [[-2.4, 5.9], [1.6, 5.9]] as const) m.at(0.85).box(x - 0.2, -0.3, z - 0.2, x + 0.2, h, z + 0.2, 'b'); m.at(0.95).beam([x, 5.8, -2.6], [x, 5.8, 1.8], 0.3, 0.34); if (rich) m.at(0.8).beam([x, 1.2, -2.4], [x, 1.2, 1.6], 0.24, 0.3); }
    for (const [y, z, w] of [[2.9, -2.4, 0.5], [2.7, 1.7, 0.42], [5.9, -0.3, 0.26]] as const) m.at(1.05).beam([-3.1, y, z], [3.1, y, z], w, w);
    if (rich) { for (const z of [-0.5, -0.1]) for (const y of [2.1, 3.9]) m.at(0.7).beam([-2.5, y, z], [2.5, y, z], 0.1, 0.12); for (const x of [-0.7, 0.7]) m.at(0.8).beam([x, 0.25, -1.8], [x, 0.5, 1.2], 0.3, 0.1); }
    m.at(1).box(-2, 1.5, 2.3, 2, 1.68, 3.1); if (rich) for (const x of [-1.7, 1.7]) m.at(0.8).box(x - 0.1, -0.3, 2.4, x + 0.1, 1.5, 3, 'b');
  }, { stretch: 1.25 }),
  'loom-cloth': form([5, 3.3, 4.6], (m, rich) => { m.at(1).plate([[-2.3, 1.1], [2.3, 1.1], [2.3, 2.6], [-2.3, 2.6]], 1.92, 1.98); m.quad([-2.3, 2.95, 1.7], [2.3, 2.95, 1.7], [2.3, 3.05, 0.2], [-2.3, 3.05, 0.2]); if (rich) m.at(1.3).quad([-2.3, 3.05, 0.2], [2.3, 3.05, 0.2], [2.3, 3.16, -2.3], [-2.3, 3.16, -2.3]); }, { stretch: 1.25, keep: 0.8 }),
  'skein-pole': form([8.8, 6.3, 1], (m) => { for (const x of [-4.1, 4.1]) m.at(0.85).beam([x, -0.5, 0], [x, 6.2, 0], 0.28, 0.28); m.at(0.95).beam([-4.3, 5.9, 0], [4.3, 5.9, 0], 0.18, 0.18); }, { stretch: 1.25 }),
  'skein-row': form([3.6, 6, 0.6], (m, rich) => { const n = rich ? 6 : 3; for (let i = 0; i < n; i++) { const x = -1.6 + (i + 0.5) * (3.2 / n), low = 2.9 + 0.7 * chance(i, 131), w = (3.2 / n) * 0.34; m.at(0.88 + 0.24 * chance(i, 132)).box(x - w, low, -0.16, x + w, 6, 0.16, 'b'); } }, { stretch: 1.25, keep: 0.8 }),
  skeins: form([3.4, 2.4, 3], (m, rich) => { for (let i = 0; i < (rich ? 7 : 3); i++) { const x = -1 + (i % 3) * 1, y = Math.floor(i / 3) * 0.72; m.at(0.85 + 0.3 * chance(i, 133)).box(x - 0.45, y, -1.2 + 0.2 * chance(i, 134), x + 0.45, y + 0.68, 1 + 0.2 * chance(i, 135)); } }, { stretch: 1.25 }),
  /** A copper over a fire, on a ring of stones. */
  copper: form([4.6, 4.2, 4.6], (m, rich) => { const n = rich ? 14 : 7; m.lathe([[2.2, -0.4], [2.1, 1.6], [1.5, 1.6]], n, [0.55, 0.6]); m.lathe([[1.5, 1.4], [1.85, 2.6], [1.8, 4], [1.95, 4.1], [1.65, 4.1], [1.55, 3.5], [0, 3.5]], n, [0.9, 1, 1.15, 1.1, 0.6, 0.45]); }),
  /** A pile of clay, cut in blocks, or of bark. */
  clay: form([6, 2.4, 4.6], (m, rich) => { const n = rich ? 11 : 6; m.lathe([[2.3, -0.3], [2.1, 1], [1.2, 2], [0, 2.3]], n, [0.9, 1, 1.1], -0.4, 0); for (let i = 0; i < (rich ? 6 : 2); i++) m.at(0.95 + 0.1 * chance(i, 111)).box(1.9 + 0.1 * (i % 2), Math.floor(i / 2) * 0.55, -1.4 + (i % 2) * 1.3, 2.9, Math.floor(i / 2) * 0.55 + 0.5, -0.3 + (i % 2) * 1.3, 'b'); }),

  // ---------- A market hall ----------
  /** From a post at -x to the beam over it. */
  'hall-brace': form([3.2, 3.2, 0.6], (m) => m.at(0.9).beam([-1.5, 0.1, 0], [1.4, 3, 0], 0.5, 0.45)),
  bell: form([2.2, 3, 2.2], (m, rich) => { m.lathe([[1.05, 0], [0.9, 0.35], [0.62, 1.1], [0.5, 1.7], [0, 2]], rich ? 14 : 7, [1, 1.05, 1.1, 1.15]); m.at(0.4).lathe([[0, 0.15], [1, 0.1]], rich ? 14 : 7); m.at(0.7).box(-0.12, 1.9, -0.12, 0.12, 3, 0.12, 'b'); }),

  // ---------- On signs ----------
  'sign-shoe': emblem([2, 2, 0.1], (m, rich) => { const n = rich ? 14 : 6, p = (i: number, r: number, z: number): V => { const a = -0.95 + (i / n) * 5.04; return [r * 0.9 * Math.cos(a), 1.05 + r * Math.sin(a), z]; }; for (let i = 0; i < n; i++) m.at(1).quad(p(i, 0.55, 0.1), p(i, 0.95, 0.1), p(i + 1, 0.95, 0.1), p(i + 1, 0.55, 0.1)).at(0.7).quad(p(i, 0.95, 0), p(i + 1, 0.95, 0), p(i + 1, 0.95, 0.1), p(i, 0.95, 0.1)); }),
  'sign-wheel': emblem([2, 2, 0.1], (m, rich) => { const n = rich ? 16 : 8, p = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * TAU), 1.05 + r * Math.sin((i / n) * TAU), z]; for (let i = 0; i < n; i++) m.at(1).quad(p(i, 0.72, 0.1), p(i, 0.98, 0.1), p(i + 1, 0.98, 0.1), p(i + 1, 0.72, 0.1)).at(0.7).quad(p(i, 0.98, 0), p(i + 1, 0.98, 0), p(i + 1, 0.98, 0.1), p(i, 0.98, 0.1)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a), w = 0.06; m.at(0.95).quad([-w * s, 1.05 + w * c, 0.08], [w * s, 1.05 - w * c, 0.08], [0.74 * c + w * s, 1.05 + 0.74 * s - w * c, 0.08], [0.74 * c - w * s, 1.05 + 0.74 * s + w * c, 0.08]); } }),
  'sign-cask': emblem([1.5, 2, 0.1], (m) => { flat(m.at(1), [[-0.5, 0.1], [0.5, 0.1], [0.72, 0.7], [0.72, 1.4], [0.5, 2], [-0.5, 2], [-0.72, 1.4], [-0.72, 0.7]], 0.08); for (const [y, w] of [[0.45, 0.63], [1.5, 0.68]] as const) m.at(0.55).box(-w, y, 0.08, w, y + 0.14, 0.12, 'k'); }),
  'sign-loaf': emblem([2.2, 1.3, 0.1], (m, rich) => { flat(m.at(1), [[-1.05, 0.5], [-0.8, 0.35], [0.8, 0.35], [1.05, 0.5], [1, 1], [0.6, 1.4], [0, 1.55], [-0.6, 1.4], [-1, 1]], 0.08); if (rich) for (const x of [-0.5, 0, 0.5]) m.at(0.65).beam([x - 0.12, 0.75, 0.1], [x + 0.12, 1.25, 0.1], 0.08, 0.04); }),
  'sign-jug': emblem([1.7, 2.1, 0.1], (m) => { flat(m.at(1), [[-0.35, 0], [0.35, 0], [0.7, 0.6], [0.62, 1.15], [0.26, 1.55], [0.36, 2.1], [-0.36, 2.1], [-0.26, 1.55], [-0.62, 1.15], [-0.7, 0.6]], 0.08); m.at(0.85).beam([0.3, 1.9, 0.05], [0.95, 1.5, 0.05], 0.12, 0.08).beam([0.95, 1.5, 0.05], [0.64, 0.9, 0.05], 0.12, 0.08); }),
  'sign-hide': emblem([2.1, 2, 0.1], (m, rich) => { const n = rich ? 20 : 10; flat(m.at(1), Array.from({ length: n }, (_, k): [number, number] => { const a = (k / n) * TAU, r = 1 + 0.22 * Math.cos(4 * a + Math.PI); return [0.84 * r * Math.cos(a), 1.02 + 0.8 * r * Math.sin(a)]; }), 0.08); }),
  'sign-drop': emblem([1.4, 2.1, 0.1], (m, rich) => { flat(m.at(1), [...round(rich ? 11 : 5, 0.66, 0.66, 0.7, -Math.PI * 1.15).filter(([, y]) => y < 1.05), [0, 2.1]].sort((a, b) => Math.atan2(a[1] - 0.9, a[0]) - Math.atan2(b[1] - 0.9, b[0])) as [number, number][], 0.08); }),
  'sign-shuttle': emblem([2.3, 0.9, 0.1], (m) => { flat(m.at(1), [[-1.1, 0.45], [-0.6, 0.12], [0.6, 0.12], [1.1, 0.45], [0.6, 0.78], [-0.6, 0.78]], 0.08); m.at(0.5).box(-0.5, 0.32, 0.08, 0.5, 0.58, 0.11, 'k'); }),
  'sign-saw': emblem([2.4, 1, 0.1], (m, rich) => { m.at(1).quad([-1.15, 0.9, 0.08], [0.55, 0.65, 0.08], [0.55, 1.35, 0.08], [-1.15, 1.1, 0.08]); if (rich) for (let i = 0; i < 7; i++) { const x = -1.1 + i * 0.235, y = 0.9 - (i * 0.235 * 0.25) / 1.7; m.tri([x, y, 0.08], [x + 0.12, y - 0.14, 0.08], [x + 0.235, y - 0.03, 0.08]); } m.at(0.6).box(0.55, 0.62, 0, 1.15, 1.4, 0.1, 'k'); }),
  'sign-horse': emblem([2.2, 2, 0.1], (m) => { const t = 0.08; m.at(1); flat(m, [[-0.75, 0.75], [0.55, 0.75], [0.6, 1.3], [-0.8, 1.25]], t); flat(m, [[0.3, 1.1], [0.62, 1], [0.95, 1.65], [0.7, 1.95], [0.5, 1.8]], t); flat(m, [[0.68, 1.6], [1.1, 1.45], [1.15, 1.62], [0.85, 1.95], [0.68, 1.95]], t); for (const x of [-0.72, -0.42, 0.22, 0.46]) flat(m, [[x - 0.08, 0], [x + 0.08, 0], [x + 0.1, 0.8], [x - 0.1, 0.8]], t); flat(m, [[-0.95, 0.45], [-0.8, 0.5], [-0.72, 1.2], [-0.85, 1.22]], t); }),
};
