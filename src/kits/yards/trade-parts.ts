// What craftsmen work with in the yard behind a workshop, and what their signs show.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { form, small, wheel } from '../streets/stalls';
import { cloth, TAU } from '../travelers/shapes';
import { boards, post, side, slope } from './shapes';

const emblem = (size: readonly [number, number, number], draw: (m: Model, rich: boolean) => void): Forms[string] => small(size, draw, { stretch: 1.3 });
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
  anvil: small([3.2, 3.4, 1.7], (m, rich) => {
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
  tenters: small([17, 7.2, 1.2], (m, rich) => { for (let i = 0; i < 4; i++) m.at(0.85).beam([-8.1 + i * 5.4, -0.7, 0], [-8.1 + i * 5.4, 7.1, 0], 0.32, 0.32); for (const y of rich ? [1, 6.7] : [6.7]) m.at(0.95).beam([-8.4, y, 0], [8.4, y, 0], 0.24, 0.2); }, { stretch: 1.3 }),
  ...Object.fromEntries([0, 1].map((k) => [k ? 'tenter-cloth-b' : 'tenter-cloth', form([16, 5.6, 0.7], (m, rich) => { cloth(m, rich ? 12 : 2, rich ? 4 : 1, (u, v) => [k ? 0.2 + u * 7.6 : -7.8 + u * 7.6, 6.6 - v * 5.4, 0.22 + 0.2 * Math.sin(u * 17 + k) * v], (u) => 1 + 0.08 * Math.sin(u * 17 + k)); }, { stretch: 1.3, keep: 0.8 })])),
  /** A copper over a fire, on a ring of stones. */
  copper: form([4.6, 4.2, 4.6], (m, rich) => { const n = rich ? 14 : 7; m.lathe([[2.2, -0.4], [2.1, 1.6], [1.5, 1.6]], n, [0.55, 0.6]); m.lathe([[1.5, 1.4], [1.85, 2.6], [1.8, 4], [1.95, 4.1], [1.65, 4.1], [1.55, 3.5], [0, 3.5]], n, [0.9, 1, 1.15, 1.1, 0.6, 0.45]); }),
  /** A pile of clay, cut in blocks, or of bark. */
  clay: form([6, 2.4, 4.6], (m, rich) => { const n = rich ? 11 : 6; m.lathe([[2.3, -0.3], [2.1, 1], [1.2, 2], [0, 2.3]], n, [0.9, 1, 1.1], -0.4, 0); for (let i = 0; i < (rich ? 6 : 2); i++) m.at(0.95 + 0.1 * chance(i, 111)).box(1.9 + 0.1 * (i % 2), Math.floor(i / 2) * 0.55, -1.4 + (i % 2) * 1.3, 2.9, Math.floor(i / 2) * 0.55 + 0.5, -0.3 + (i % 2) * 1.3, 'b'); }),

  // ---------- Stores, candles, cloth and scales ----------
  /** Twelve stones shaped like mushrooms, which no rat can climb, for a `granary` to stand on. */
  staddles: form([12, 2.15, 11], (m, rich) => {
    for (const x of [-5, -1.7, 1.7, 5]) for (const z of [-4.5, 0, 4.5]) m.lathe(rich ? [[0.55, -0.5], [0.35, 1.5], [0.95, 1.6], [0.6, 2.1], [0, 2.15]] : [[0.35, -0.5], [0.95, 1.65], [0, 2.15]], rich ? 8 : 3, rich ? [0.95, 0.7, 1.15, 1.2] : [0.75, 1.15], x, z - 1);
  }, { stretch: 1.25 }),
  /** A granary of boards. Its steps stand a stride off, so that they are no help to rats either. */
  granary: form([12.4, 14.4, 14.6], (m, rich) => {
    const top = 9.38, a = -6.3, b = 4.3;
    m.at(0.45).quad([-5.6, 2.1, a], [5.6, 2.1, a], [5.6, 2.1, b], [-5.6, 2.1, b]);
    boards(m, -5.6, 5.6, 2.1, top, a, rich, { salt: 121, rough: 0, wide: 0.9 }); boards(m, -5.6, 5.6, 2.1, top, b, rich, { salt: 122, rough: 0, wide: 0.9 });
    for (const x of [-5.6, 5.6]) { side(m, x, a, b, 2.1, () => top, rich, 123); m.at(0.9); if (x > 0) m.tri([x, top, b], [x, top, a], [x, 13.9, -1]); else m.tri([x, top, a], [x, top, b], [x, 13.9, -1]); m.at(0.7); if (x > 0) m.tri([x - 0.05, top, a], [x - 0.05, top, b], [x - 0.05, 13.9, -1]); else m.tri([x + 0.05, top, b], [x + 0.05, top, a], [x + 0.05, 13.9, -1]); }
    for (const s of [-1, 1]) slope(m, -6.1, 6.1, -1, 14, -1 + s * 6, 8.9, rich, 124);
    m.at(0.62).box(-1.7, 2.5, b + 0.05, 1.7, 8.3, b + 0.16, 'k'); if (rich) for (const y of [3.4, 7]) m.at(0.8).box(-1.6, y, b + 0.16, 1.6, y + 0.45, b + 0.26, 'k');
    for (let i = 0; i < 3; i++) m.at(1 + 0.05 * i).box(-1.5, -0.4, 5.5 + i * 0.75, 1.5, 1.75 - i * 0.6, 6.25 + i * 0.75, 'b');
  }, { stretch: 1.25 }),
  /** A beam out over the street with a rope and a hook, for lifting sacks to a loft. Hangs under the eaves, its foot at the hook. */
  hoist: small([0.9, 5.2, 4.2], (m, rich) => {
    m.at(0.85).beam([0, 4.9, 0], [0, 4.9, 4], 0.5, 0.45).beam([0, 3.3, 0], [0, 4.7, 2], 0.3, 0.3);
    if (rich) m.at(0.5).beam([-0.25, 4.5, 3.6], [0.25, 4.5, 3.6], 0.6, 0.6);
    m.at(1.2).beam([0, 4.6, 3.6], [0, 0.7, 3.6], 0.13, 0.13, false); m.at(0.45).beam([0, 0.75, 3.6], [0, 0.1, 3.5], 0.2, 0.2).beam([0, 0.15, 3.45], [0, 0.35, 3.15], 0.18, 0.18);
  }, { stretch: 1.2 }),
  /** Candles hung up by their wicks to harden between one dipping and the next. The frame is `hide-frames`' plainer cousin. */
  'candle-frame': small([8.6, 5.6, 2.6], (m, rich) => { for (const x of [-4, 4]) { for (const z of [-1, 1]) m.at(0.85).beam([x, -0.4, z * 1.1], [x, 5.3, z * 0.75], 0.24, 0.24); m.at(0.8).beam([x, 5.1, -0.9], [x, 5.1, 0.9], 0.24, 0.24); } for (const z of [-0.7, 0, 0.7]) m.at(0.95).beam([-4.2, 5.3, z], [4.2, 5.3, z], 0.16, 0.16); }, { stretch: 1.25 }),
  candles: form([7.4, 1.5, 1.8], (m, rich) => { if (!rich) { for (const z of [-0.7, 0, 0.7]) m.at(0.95).box(-3.6, 0, z - 0.09, 3.6, 1.15, z + 0.09); return; } for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) { const x = -3.5 + i * 0.5, z = (j - 1) * 0.7, l = 0.12 * chance(i, j + 125); m.at(0.95 + 0.1 * chance(j, i + 126)).lathe([[0, l], [0.13, l + 0.04], [0.1, 1.12], [0, 1.2]], 5, undefined, x, z).at(0.8).beam([x, 1.2, z], [x, 1.5, z], 0.04, 0.04, false); } }, { stretch: 1.25, keep: 0.5 }),
  /** A loom with its roller and its treadles. The web on it is `loom-web`. */
  loom: form([6.4, 6.8, 5.4], (m, rich) => {
    for (const x of [-2.9, 2.9]) { for (const z of [-2.3, 1.6]) m.at(0.78).box(x - 0.21, 0, z - 0.21, x + 0.21, z < 0 ? 6.6 : 5.6, z + 0.21, rich ? 'b' : 'bt'); for (const y of [2.6, 5.5]) m.at(0.85).beam([x, y, -2.5], [x, y, 1.9], 0.36, 0.3, rich); }
    for (const [y, z] of [[2.9, 1.9], [3.2, -2.3], [5.9, -0.3]] as const) m.at(0.95).beam([-3.1, y, z], [3.1, y, z], 0.42, 0.42, rich);
    m.at(0.9).beam([-2.5, 1.7, 3], [2.5, 1.7, 3], 0.2, 0.9, rich); if (rich) for (const x of [-2.2, 2.2]) m.at(0.75).box(x - 0.15, 0, 2.7, x + 0.15, 1.6, 3.2, 'bt');
    if (rich) for (const x of [-0.8, 0, 0.8]) { m.at(0.8).beam([x, 0.9, -0.6], [x, 0.2, 1.8], 0.14, 0.24).at(1).beam([x * 1.6, 5.8, -0.3], [x * 1.6, 4.4, -0.3], 0.07, 0.07, false); }
    if (!rich) m.at(0.6).quad([-2.3, 0, 3], [2.3, 0, 3], [2.3, 1.6, 3], [-2.3, 1.6, 3]).quad([2.3, 0, 2.9], [-2.3, 0, 2.9], [-2.3, 1.6, 2.9], [2.3, 1.6, 2.9]);
    if (!rich) m.at(0.8).beam([0, 0.9, -0.6], [0, 0.2, 1.8], 0.14, 1.8, false).at(1).quad([-2.5, 2.5, -0.3], [2.5, 2.5, -0.3], [2.5, 4.4, -0.3], [-2.5, 4.4, -0.3]).quad([2.5, 2.5, -0.3], [-2.5, 2.5, -0.3], [-2.5, 4.4, -0.3], [2.5, 4.4, -0.3]);
    if (rich) for (const y of [2.5, 4.3]) m.at(1.05).beam([-2.5, y, -0.3], [2.5, y, -0.3], 0.16, 0.16);
  }),
  'loom-web': small([4.8, 0.9, 4.2], (m, rich) => { const n = rich ? 12 : 2, up = (v: number) => 3.1 + 0.3 * v; for (let i = 0; i < n; i++) { const a = -2.3 + (4.6 * i) / n, b = a + 4.6 / n; m.at(rich && i % 3 === 0 ? 0.72 : 1).quad([a, up(0) - 2.8, 1.9], [b, up(0) - 2.8, 1.9], [b, up(1) - 2.8, -2.2], [a, up(1) - 2.8, -2.2]).at(0.7).quad([b, up(0) - 2.84, 1.9], [a, up(0) - 2.84, 1.9], [a, up(1) - 2.84, -2.2], [b, up(1) - 2.84, -2.2]); } }, { stretch: 1.2 }),
  /** Hanks of yarn over a rail to dry. Turned round, the same five hang between the first, in another dye. */
  hanks: small([9.4, 2.7, 0.7], (m) => { for (let i = 0; i < 5; i++) { const x = -4.1 + i * 1.82, l = 0.35 * chance(i, 127); m.at(0.94 + 0.1 * chance(i, 128)).box(x - 0.3, 0.1 + l, -0.24, x + 0.3, 2.5, 0.24, 'bt').at(1.15).box(x - 0.31, 2.45, -0.3, x + 0.31, 2.66, 0.3); } }, { stretch: 1.25, keep: 0.6 }),
  'yarn-rail': small([10, 5.4, 1.6], (m) => { for (const x of [-4.8, 4.8]) { m.at(0.85).box(x - 0.15, -0.4, -0.15, x + 0.15, 5.2, 0.15, 'b').at(0.8).box(x - 0.12, 0, -0.75, x + 0.12, 0.3, 0.75); } m.at(0.95).beam([-5, 4.95, 0], [5, 4.95, 0], 0.2, 0.2); }, { stretch: 1.25 }),

  // ---------- A market hall ----------
  /** From a post at -x to the beam over it. */
  'hall-brace': small([3.2, 3.2, 0.6], (m) => m.at(0.9).beam([-1.5, 0.1, 0], [1.4, 3, 0], 0.5, 0.45)),
  bell: form([2.2, 3, 2.2], (m, rich) => { m.lathe([[1.05, 0], [0.9, 0.35], [0.62, 1.1], [0.5, 1.7], [0, 2]], rich ? 14 : 7, [1, 1.05, 1.1, 1.15]); m.at(0.4).lathe([[0, 0.15], [1, 0.1]], rich ? 14 : 7); m.at(0.7).box(-0.12, 1.9, -0.12, 0.12, 3, 0.12, 'b'); }),

  // ---------- On signs ----------
  'sign-shoe': emblem([2, 2, 0.1], (m, rich) => { const n = rich ? 14 : 6, p = (i: number, r: number, z: number): V => { const a = -0.95 + (i / n) * 5.04; return [r * 0.9 * Math.cos(a), 1.05 + r * Math.sin(a), z]; }; for (let i = 0; i < n; i++) m.at(1).quad(p(i, 0.55, 0.1), p(i, 0.95, 0.1), p(i + 1, 0.95, 0.1), p(i + 1, 0.55, 0.1)).at(0.7).quad(p(i, 0.95, 0), p(i + 1, 0.95, 0), p(i + 1, 0.95, 0.1), p(i, 0.95, 0.1)); }),
  'sign-wheel': emblem([2, 2, 0.1], (m, rich) => { const n = rich ? 16 : 8, p = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * TAU), 1.05 + r * Math.sin((i / n) * TAU), z]; for (let i = 0; i < n; i++) m.at(1).quad(p(i, 0.72, 0.1), p(i, 0.98, 0.1), p(i + 1, 0.98, 0.1), p(i + 1, 0.72, 0.1)).at(0.7).quad(p(i, 0.98, 0), p(i + 1, 0.98, 0), p(i + 1, 0.98, 0.1), p(i, 0.98, 0.1)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a), w = 0.06; m.at(0.95).quad([-w * s, 1.05 + w * c, 0.08], [w * s, 1.05 - w * c, 0.08], [0.74 * c + w * s, 1.05 + 0.74 * s - w * c, 0.08], [0.74 * c - w * s, 1.05 + 0.74 * s + w * c, 0.08]); } }),
  'sign-cask': emblem([1.5, 2, 0.1], (m) => { flat(m.at(1), [[-0.5, 0.1], [0.5, 0.1], [0.72, 0.7], [0.72, 1.4], [0.5, 2], [-0.5, 2], [-0.72, 1.4], [-0.72, 0.7]], 0.08); for (const [y, w] of [[0.45, 0.63], [1.5, 0.68]] as const) m.at(0.55).box(-w, y, 0.08, w, y + 0.14, 0.12, 'k'); }),
  'sign-loaf': emblem([2.2, 1.3, 0.1], (m, rich) => { flat(m.at(1), [[-1.05, 0.5], [-0.8, 0.35], [0.8, 0.35], [1.05, 0.5], [1, 1], [0.6, 1.4], [0, 1.55], [-0.6, 1.4], [-1, 1]], 0.08); if (rich) for (const x of [-0.5, 0, 0.5]) m.at(0.65).beam([x - 0.12, 0.75, 0.1], [x + 0.12, 1.25, 0.1], 0.08, 0.04); }),
  'sign-jug': emblem([1.7, 2.1, 0.1], (m) => { flat(m.at(1), [[-0.35, 0], [0.35, 0], [0.7, 0.6], [0.62, 1.15], [0.26, 1.55], [0.36, 2.1], [-0.36, 2.1], [-0.26, 1.55], [-0.62, 1.15], [-0.7, 0.6]], 0.08); m.at(0.85).beam([0.3, 1.9, 0.05], [0.95, 1.5, 0.05], 0.12, 0.08).beam([0.95, 1.5, 0.05], [0.64, 0.9, 0.05], 0.12, 0.08); }),
  'sign-hide': emblem([2.1, 2, 0.1], (m, rich) => { const n = rich ? 20 : 10; flat(m.at(1), Array.from({ length: n }, (_, k): [number, number] => { const a = (k / n) * TAU, r = 1 + 0.22 * Math.cos(4 * a + Math.PI); return [0.84 * r * Math.cos(a), 1.02 + 0.8 * r * Math.sin(a)]; }), 0.08); }),
  'sign-drop': emblem([1.4, 2.1, 0.1], (m, rich) => { flat(m.at(1), [...round(rich ? 11 : 5, 0.66, 0.66, 0.7, -Math.PI * 1.15).filter(([, y]) => y < 1.05), [0, 2.1]].sort((a, b) => Math.atan2(a[1] - 0.9, a[0]) - Math.atan2(b[1] - 0.9, b[0])) as [number, number][], 0.08); }),
  /** A loom from in front: its frame and the threads in it. */
  'sign-loom': emblem([1.9, 2, 0.1], (m, rich) => { for (const x of [-0.85, 0.85]) m.at(1).box(x - 0.1, 0, 0, x + 0.1, 2, 0.1, 'k'); for (const y of [0.4, 1.8]) m.at(1).box(-0.75, y - 0.09, 0, 0.75, y + 0.09, 0.09, 'k'); for (let i = 0; i < (rich ? 7 : 3); i++) { const x = -0.6 + (i * 1.2) / (rich ? 6 : 2); m.at(0.75).box(x - 0.045, 0.49, 0, x + 0.045, 1.71, 0.06, 'kbt'); } m.at(0.9).box(-0.72, 0.5, 0, 0.72, 0.95, 0.08, 'k'); }),
  'sign-candle': emblem([0.9, 2.1, 0.1], (m, rich) => { m.at(1).box(-0.2, 0.3, 0, 0.2, 1.4, 0.1, 'k').at(0.7).box(-0.42, 0.1, 0, 0.42, 0.3, 0.1, 'k'); flat(m.at(1.3), rich ? [[0, 1.42], [0.17, 1.62], [0.12, 1.85], [0, 2.1], [-0.12, 1.85], [-0.17, 1.62]] : [[0, 1.42], [0.17, 1.65], [0, 2.1], [-0.17, 1.65]], 0.08); }),
  'sign-scales': emblem([2.2, 1.9, 0.1], (m, rich) => { m.at(1).box(-0.07, 0.15, 0, 0.07, 1.85, 0.1, 'k').box(-0.95, 1.55, 0, 0.95, 1.68, 0.09, 'k').box(-0.4, 0, 0, 0.4, 0.15, 0.1, 'k'); for (const s of [-1, 1]) { if (rich) for (const u of [-0.25, 0.25]) m.at(0.8).beam([s * 0.85, 1.55, 0.04], [s * 0.85 + u, 0.85, 0.04], 0.05, 0.05, false); flat(m.at(1), [[s * 0.85 - 0.2, 0.62], [s * 0.85 + 0.2, 0.62], [s * 0.85 + 0.33, 0.86], [s * 0.85 - 0.33, 0.86]], 0.08); } }),
  'sign-shield': emblem([1.7, 2, 0.1], (m) => { flat(m.at(0.95), [[0, 0], [0.55, 0.45], [0.82, 1.1], [0.85, 1.95], [-0.85, 1.95], [-0.82, 1.1], [-0.55, 0.45]], 0.08); m.at(0.45).box(-0.09, 0.35, 0.08, 0.09, 1.9, 0.11, 'k').box(-0.78, 1.2, 0.08, 0.78, 1.38, 0.11, 'k'); }),
  /** A tub with steam curling over it. */
  'sign-tub': emblem([2, 1.9, 0.1], (m) => { flat(m.at(1), [[-0.75, 0], [0.75, 0], [0.98, 0.95], [-0.98, 0.95]], 0.09); for (const y of [0.25, 0.68]) m.at(0.5).box(-0.8, y, 0.09, 0.8, y + 0.09, 0.11, 'k'); for (const x of [-0.45, 0.1, 0.6]) m.at(1.5).beam([x, 1.1, 0.04], [x + 0.14, 1.45, 0.04], 0.09, 0.08, false).beam([x + 0.14, 1.45, 0.04], [x, 1.85, 0.04], 0.09, 0.08, false); }),
  /** An open book. */
  'sign-book': emblem([2.1, 1.4, 0.16], (m) => { for (const s of [-1, 1]) { const P = (x: number, y: number, z: number): V => [s * x, y, z], q = [P(0, 0.05, 0.05), P(1, 0.2, 0.14), P(1, 1.35, 0.14), P(0, 1.2, 0.05)] as const; m.at(1.05); if (s > 0) m.quad(...q); else m.quad(q[3], q[2], q[1], q[0]); for (const y of [0.45, 0.68, 0.91]) m.at(0.35).box(s > 0 ? 0.2 : -0.85, y, 0.1, s > 0 ? 0.85 : -0.2, y + 0.07, 0.16, 'k'); m.at(0.5).box(s > 0 ? 0 : -1.05, 0, 0, s > 0 ? 1.05 : 0, 1.4, 0.04, 'k'); } }),
  /** Ears of grain in a band. */
  'sign-sheaf': emblem([1.7, 2.1, 0.1], (m, rich) => { for (let i = -1.5; i < 2; i++) { const u = i * 1.9, x = u * 0.22; m.at(0.95 + 0.04 * (i % 1)).beam([u * 0.1, 0, 0.04], [0, 0.8, 0.05], 0.12, 0.08, false).beam([0, 0.8, 0.05], [x * 0.8, 1.5, 0.04], 0.1, 0.07, false); flat(m, [[x * 0.8, 1.35], [x + 0.11, 1.65], [x * 1.1, 2.05], [x - 0.11, 1.65]], 0.07); } m.at(0.6).box(-0.3, 0.7, 0, 0.3, 0.92, 0.12, 'kb'); }),
  'sign-saw': emblem([2.4, 1, 0.1], (m, rich) => { m.at(1).quad([-1.15, 0.9, 0.08], [0.55, 0.65, 0.08], [0.55, 1.35, 0.08], [-1.15, 1.1, 0.08]); if (rich) for (let i = 0; i < 7; i++) { const x = -1.1 + i * 0.235, y = 0.9 - (i * 0.235 * 0.25) / 1.7; m.tri([x, y, 0.08], [x + 0.12, y - 0.14, 0.08], [x + 0.235, y - 0.03, 0.08]); } m.at(0.6).box(0.55, 0.62, 0, 1.15, 1.4, 0.1, 'k'); }),
  'sign-horse': emblem([2.2, 2, 0.1], (m) => { const t = 0.08; m.at(1); flat(m, [[-0.75, 0.75], [0.55, 0.75], [0.6, 1.3], [-0.8, 1.25]], t); flat(m, [[0.3, 1.1], [0.62, 1], [0.95, 1.65], [0.7, 1.95], [0.5, 1.8]], t); flat(m, [[0.68, 1.6], [1.1, 1.45], [1.15, 1.62], [0.85, 1.95], [0.68, 1.95]], t); for (const x of [-0.72, -0.42, 0.22, 0.46]) flat(m, [[x - 0.08, 0], [x + 0.08, 0], [x + 0.1, 0.8], [x - 0.1, 0.8]], t); flat(m, [[-0.95, 0.45], [-0.8, 0.5], [-0.72, 1.2], [-0.85, 1.22]], t); }),
};
