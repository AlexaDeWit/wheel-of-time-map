// What stands in people's rooms, plain enough for any of them: tables and seats, beds, hearths, lamps and crockery. They are
// part of `common`, so every kit can use them, in rooms (docs/ROOMS.md) or out of doors. Shapes and sizes follow farmhouses
// and inns of the 17th century. A piece that gives a people its look belongs in that people's own kit.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** Boards side by side along x, `n` of them over the depth, each a little its own. */
const planks = (m: Model, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: number, tone = 1, seed = 0) => {
  const d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) m.at(tone * (0.93 + 0.14 * chance(i, seed + 31))).box(x0, y0, z0 + i * d + 0.012, x1, y1, z0 + (i + 1) * d - 0.012);
  return m;
};
/** A turned leg from the floor up. */
const turned = (m: Model, x: number, z: number, r: number, h: number, sides = 6, y = 0) => m.lathe([[r * 0.7, y], [r, y + h * 0.12], [r * 0.62, y + h * 0.3], [r * 1.05, y + h * 0.62], [r * 0.7, y + h * 0.72], [r, y + h]], sides, [0.85, 0.95, 1, 1.05, 0.95], x, z);
/** One pointed tongue of fire, seen from both sides. It bends towards its tip. */
const tongue = (m: Model, x: number, z: number, w: number, h: number, turn: number, lean: number, tone: number) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = (u: number, v: number): V => [x + (u * w + lean * v * v) * c, v * h, z + (u * w + lean * v * v) * s];
  m.lined((o) => { o.at(tone).quad(at(-0.5, 0), at(0.5, 0), at(0.44, 0.3), at(-0.44, 0.3)).at(tone * 0.92).quad(at(-0.44, 0.3), at(0.44, 0.3), at(0.24, 0.66), at(-0.24, 0.66)).at(tone * 0.8).tri(at(-0.24, 0.66), at(0.24, 0.66), at(0, 1)); }, 1);
};
/** A fireplace built out from a wall: the way in, `open` wide and up to `lintel`, two cheeks, a shelf and the breast over it. */
const hearth = (m: Model, w: number, h: number, d: number, open: number, lintel: number, rich: boolean) => {
  const a = open / 2, b = w / 2, over = lintel + 1.1, back = d - 0.25;
  // Its mouth: soot at the back, and a floor of stone.
  m.at(0.3).quad([-a, 0, 0.1], [a, 0, 0.1], [a, lintel, 0.1], [-a, lintel, 0.1]).at(0.42).quad([-a, 0, back], [-a, 0, 0.1], [-a, lintel, 0.1], [-a, lintel, back]).quad([a, 0, 0.1], [a, 0, back], [a, lintel, back], [a, lintel, 0.1]).at(0.25).quad([-a, lintel, 0.1], [a, lintel, 0.1], [a, lintel, back], [-a, lintel, back]);
  m.at(0.72).box(-b - 0.1, 0, 0, b + 0.1, 0.3, d, 'bk');
  for (const s of [-1, 1]) { const x0 = s < 0 ? -b : a, x1 = s < 0 ? -a : b; m.at(rich ? 0.78 : 0.95).box(x0, 0.3, 0, x1, lintel, back, 'bkt'); }
  m.at(0.98).box(-b - 0.05, lintel, 0, b + 0.05, over, back + 0.1, 'k').at(1.12).box(-b - 0.45, over, 0, b + 0.45, over + 0.36, d, 'k');
  m.at(rich ? 0.8 : 0.96).quad([-b + 0.4, over + 0.36, d * 0.62], [b - 0.4, over + 0.36, d * 0.62], [b - 0.9, h, d * 0.5], [-b + 0.9, h, d * 0.5]);
  for (const s of [-1, 1]) { const q: V[] = [[s * (b - 0.4), over + 0.36, d * 0.62], [s * (b - 0.4), over + 0.36, 0], [s * (b - 0.9), h, 0], [s * (b - 0.9), h, d * 0.5]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
  if (!rich) return;
  const round = (x0: number, x1: number, y0: number, y1: number, z: (y: number) => number, seed: number, size: number) => {
    const rows = Math.max(1, Math.round((y1 - y0) / size)), high = (y1 - y0) / rows;
    for (let j = 0; j < rows; j++) { const n = Math.max(1, Math.round((x1 - x0) / (size * 1.35))), wide = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * wide, y = y0 + (j + 0.5) * high; m.at(0.92 + 0.24 * chance(i + seed, j)); const r = m.pos.length; m.stone(x, y, wide * 0.5, high * 0.5, 0.14 + 0.1 * chance(j, i + seed), 6, 0.5 + 0.3 * chance(i, j)); for (let k = r + 2; k < m.pos.length; k += 3) m.pos[k] += z(y); } }
  };
  const size = w > 10 ? 1.05 : 0.72;
  for (const s of [-1, 1]) round(s < 0 ? -b : a, s < 0 ? -a : b, 0.3, lintel, () => back, s + 5, size);
  const top = over + 0.36; round(-b + 0.75, b - 0.75, top, h, (y) => d * (0.62 - 0.12 * ((y - top) / (h - top))) - 0.02, 40, size * 1.15);
};
const plainHearth = (w: number, h: number, d: number, open: number, lintel: number) => (m: Model) => hearth(m, w, h, d, open, lintel, false);
/** A vessel turned on a wheel, with its inside. */
const vessel = (m: Model, profile: readonly (readonly [number, number])[], sides: number, deep: number, tones?: readonly number[]) => {
  const [r, h] = profile[profile.length - 1];
  m.lathe([...profile, [r * 0.86, h], [r * 0.7, h - deep], [0, h - deep]], sides, tones ? [...tones, 1.08, 0.66, 0.6] : undefined);
};
const book = (m: Model, x: number, w: number, h: number, d: number, tone: number, lean = 0) => { const at = (u: number, v: number, z: number): V => [x + u + lean * v, v, z]; m.at(tone).quad(at(0, 0, d), at(w, 0, d), at(w, h, d), at(0, h, d)).at(tone * 0.8).quad(at(w, 0, d), at(w, 0, 0), at(w, h, 0), at(w, h, d)).quad(at(0, 0, 0), at(0, 0, d), at(0, h, d), at(0, h, 0)).at(1.6).quad(at(0, h, d * 0.94), at(w, h, d * 0.94), at(w, h, 0), at(0, h, 0)).at(tone * 0.6).quad(at(w, 0, 0), at(0, 0, 0), at(0, h, 0), at(w, h, 0)); };

const plankDoor = (m: Model) => { for (let i = 0; i < 5; i++) { m.at(0.9 + 0.12 * chance(i, 12)); const x = -2.5 + i; m.quad([x, 0, 0.05], [x + 1, 0, 0.05], [x + 1, 8, 0.05], [x, 8, 0.05]); } m.at(0.5); for (const y of [1.4, 6.2]) m.quad([-2.3, y, 0.07], [1.9, y, 0.07], [1.9, y + 0.3, 0.07], [-2.3, y + 0.3, 0.07]); };
const panelled = (n: number) => (m: Model) => {
  const flat = (x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]), r = 2.2;
  m.at(0.95); flat(-2.25, 0, 2.25, 7.5, 0.05); m.at(0.45); flat(-0.04, 0, 0.04, 7.3, 0.07);
  for (const a of [-2.05, 0.15]) for (const [y0, y1] of [[0.4, 2.2], [2.6, 4.6], [5, 6.9]]) { m.at(0.72); flat(a, y0, a + 1.9, y1, 0.07); m.at(1.12); flat(a + 0.2, y0 + 0.22, a + 1.7, y1 - 0.22, 0.09); }
  m.at(0.28); for (let i = 0; i < n; i++) { const p = (k: number): [number, number, number] => [r * Math.cos((k / n) * Math.PI), 7.5 + r * Math.sin((k / n) * Math.PI), 0.06]; m.tri([0, 7.5, 0.06], p(i), p(i + 1)); }
  m.at(0.7); flat(-2.25, 7.25, 2.25, 7.55, 0.08);
};
export const furniture: Forms = {
  // ---------- To sit at and on ----------
  /** A long table of thick boards on two trestles. */
  'trestle-table': {
    size: [7, 2.55, 2.9], stretch: [1.6, 1.15, 1.4],
    fine: (m) => {
      planks(m, -3.5, 2.36, -1.45, 3.5, 2.55, 1.45, 4, 1.05, 1);
      for (const s of [-1, 1]) { const x = s * 2.5; m.at(0.84).box(x - 0.14, 0, -1.2, x + 0.14, 0.24, 1.2, 'b').box(x - 0.16, 2.12, -1.25, x + 0.16, 2.36, 1.25, 't'); for (const z of [-1, 1]) m.at(0.92).beam([x, 0.2, z * 0.85], [x, 2.16, z * 0.62], 0.3, 0.22, false); }
      m.at(0.88).box(-2.9, 0.84, -0.14, 2.9, 1.12, 0.14);
    },
    plain: (m) => { m.at(1.05).box(-3.5, 2.36, -1.45, 3.5, 2.55, 1.45); for (const s of [-1, 1]) m.at(0.86).box(s * 2.5 - 0.15, 0, -1, s * 2.5 + 0.15, 2.36, 1, 'bt'); m.at(0.88).box(-2.4, 0.84, -0.14, 2.4, 1.12, 0.14, 'lr'); },
  },
  'round-table': {
    size: [3.6, 2.5, 3.6], stretch: [1.35, 1.15, 1.35],
    fine: (m) => { m.lathe([[1.7, 2.3], [1.8, 2.36], [1.8, 2.44], [1.74, 2.5], [0, 2.5]], 18, [0.8, 1, 1.05, 1.02]).at(0.6).lathe([[0, 2.3], [1.7, 2.3]], 18); m.lathe([[0.3, 0.3], [0.18, 0.7], [0.3, 1.2], [0.2, 2], [0.4, 2.3]], 8, [0.85, 0.95, 1, 0.9]); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a); m.at(0.9).beam([c * 0.1, 0.62, s * 0.1], [c * 1.25, 0.13, s * 1.25], 0.26, 0.24); } },
    plain: (m) => { m.lathe([[1.76, 2.32], [1.8, 2.48], [0, 2.5]], 10, [1, 1.02]).at(0.6).lathe([[0, 2.32], [1.76, 2.32]], 10).at(0.92).lathe([[0.28, 0], [0.24, 2.32]], 5); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a); m.at(0.9).beam([c * 0.1, 0.5, s * 0.1], [c * 1.2, 0.15, s * 1.2], 0.26, 0.24); } },
  },
  'long-bench': {
    size: [6, 1.5, 1.05], stretch: [1.6, 1.15, 1.25],
    fine: (m) => { planks(m, -3, 1.34, -0.52, 3, 1.5, 0.52, 2, 1.04, 7); for (const s of [-1, 1]) m.at(0.88).box(s * 2.35 - 0.09, 0, -0.42, s * 2.35 + 0.09, 1.34, 0.42, 'bt'); m.at(0.9).box(-2.3, 0.62, -0.07, 2.3, 0.86, 0.07); },
    plain: (m) => { m.at(1.04).box(-3, 1.34, -0.52, 3, 1.5, 0.52); for (const s of [-1, 1]) m.at(0.88).box(s * 2.35 - 0.08, 0, -0.4, s * 2.35 + 0.08, 1.34, 0.4, 'bt'); },
  },
  stool: {
    size: [1.2, 1.55, 1.2], stretch: 1.25,
    fine: (m) => { m.lathe([[0.5, 1.38], [0.6, 1.42], [0.6, 1.52], [0, 1.55]], 10, [0.8, 0.95, 1.05]).at(0.6).lathe([[0, 1.38], [0.5, 1.38]], 10); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a); m.at(0.9).beam([c * 0.3, 1.4, s * 0.3], [c * 0.5, 0, s * 0.5], 0.12, 0.12, false); } },
    plain: (m) => { m.lathe([[0.6, 1.4], [0.6, 1.53], [0, 1.53]], 7, [0.95, 1.05]).at(0.6).lathe([[0, 1.4], [0.6, 1.4]], 7); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a); m.at(0.9).beam([c * 0.3, 1.4, s * 0.3], [c * 0.5, 0, s * 0.5], 0.12, 0.12, false); } },
  },
  /** A chair with slats across its back, which is at -z. */
  chair: {
    size: [1.55, 3.3, 1.5], stretch: 1.25,
    fine: (m) => { for (const s of [-1, 1]) { m.at(0.9).beam([s * 0.66, 0, -0.62], [s * 0.66, 3.3, -0.72], 0.13, 0.13).beam([s * 0.66, 0, 0.62], [s * 0.66, 1.5, 0.62], 0.13, 0.13); for (const [y, z] of [[0.5, 0], [0.9, 0]]) m.at(0.85).beam([s * 0.66, y, -0.62 + z], [s * 0.66, y, 0.62], 0.08, 0.08, false); } m.at(0.85).beam([-0.66, 0.7, 0.62], [0.66, 0.7, 0.62], 0.08, 0.08, false).beam([-0.66, 0.6, -0.64], [0.66, 0.6, -0.64], 0.08, 0.08, false); planks(m, -0.72, 1.44, -0.66, 0.72, 1.55, 0.7, 3, 1.08, 3); for (let i = 0; i < 3; i++) m.at(1).box(-0.62, 1.98 + i * 0.44, -0.72 - i * 0.012, 0.62, 2.22 + i * 0.44, -0.65 - i * 0.012); },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.9).beam([s * 0.66, 0, -0.62], [s * 0.66, 3.3, -0.72], 0.13).beam([s * 0.66, 0, 0.62], [s * 0.66, 1.5, 0.62], 0.13, 0.13, false); m.at(1.08).box(-0.72, 1.44, -0.66, 0.72, 1.55, 0.7).at(0.98).box(-0.62, 2, -0.72, 0.62, 3.1, -0.66); },
  },
  /** A chair for long evenings: a high panelled back and arms. */
  'high-chair': {
    size: [2.3, 4.7, 2.1], stretch: 1.25,
    fine: (m) => {
      for (const s of [-1, 1]) { m.at(0.88).box(s * 1.04 - 0.11, 0, -1, s * 1.04 + 0.11, 4.45, -0.78, 'b').box(s * 1.04 - 0.1, 0, 0.74, s * 1.04 + 0.1, 2.3, 0.96, 'b').at(1).box(s * 1.04 - 0.16, 2.3, -0.8, s * 1.04 + 0.16, 2.46, 1.04).at(0.85).box(s * 1.04 - 0.06, 0.4, -0.8, s * 1.04 + 0.06, 0.6, 0.78, 'kf').at(0.95).lathe([[0.1, 4.45], [0.16, 4.56], [0, 4.7]], 6, undefined, s * 1.04, -0.89); }
      m.at(1.04).box(-0.94, 1.34, -0.8, 0.94, 1.52, 1).at(0.9).box(-0.94, 1.1, 0.8, 0.94, 1.34, 0.92, 'bt').box(-0.94, 0.4, 0.8, 0.94, 0.6, 0.92);
      for (let i = 0; i < 4; i++) m.at(0.92 + 0.14 * chance(i, 5)).box(-0.93 + i * 0.465 + 0.01, 1.52, -0.96, -0.93 + (i + 1) * 0.465 - 0.01, 4.12, -0.86);
      m.at(1.02).box(-0.94, 4.1, -1, 0.94, 4.4, -0.8).plate([[-0.94, 4.4], [0.94, 4.4], [0.5, 4.6], [0, 4.68], [-0.5, 4.6]], -0.96, -0.84, true);
    },
    plain: (m) => { m.at(0.96).box(-1.15, 1.3, -1, 1.15, 4.5, -0.82); for (const s of [-1, 1]) m.at(0.9).box(s * 1.04 - 0.1, 0, -1, s * 1.04 + 0.1, 1.4, -0.8, 'b').box(s * 1.04 - 0.1, 0, 0.74, s * 1.04 + 0.1, 2.3, 0.96, 'b').at(1).box(s * 1.04 - 0.16, 2.3, -0.82, s * 1.04 + 0.16, 2.46, 1.04); m.at(1.02).box(-0.94, 1.1, -0.82, 0.94, 1.52, 1); },
  },

  // ---------- Fire and light ----------
  /** A fireplace for a whole village, its back against the wall. */
  'great-hearth': { size: [17, 10, 3.6], stretch: [1.35, 1.3, 1.25], fine: (m) => hearth(m, 17, 10, 3.6, 12.4, 4.6, true), plain: plainHearth(17, 10, 3.6, 12.4, 4.6) },
  /** One for a bedroom. */
  'small-hearth': { size: [5.2, 9.4, 2], stretch: [1.35, 1.3, 1.25], fine: (m) => hearth(m, 5.2, 9.4, 2, 3.2, 2.9, true), plain: plainHearth(5.2, 9.4, 2, 3.2, 2.9) },
  /** Logs across two irons. */
  'fire-logs': {
    size: [4.4, 1.5, 1.7], stretch: [2, 1.5, 1.5],
    fine: (m) => { for (const s of [-1, 1]) m.at(0.4).box(s * 1.5 - 0.06, 0.25, -0.7, s * 1.5 + 0.06, 0.37, 0.8).box(s * 1.5 - 0.05, 0, 0.6, s * 1.5 + 0.05, 1.3, 0.72, 'b').box(s * 1.5 - 0.05, 0, -0.66, s * 1.5 + 0.05, 0.3, -0.56, 'b'); for (let i = 0; i < 6; i++) { const y = i < 3 ? 0.6 : i < 5 ? 1 : 1.32, z = i < 3 ? (i - 1) * 0.5 : i < 5 ? (i - 3.5) * 0.52 : 0, t = 0.08 * (chance(i, 3) - 0.5), r = 0.23; m.at(0.55 + 0.3 * chance(i, 9)); const a: V = [-2.1 + 0.3 * chance(i, 1), y + t, z + t], b: V = [2.1 - 0.3 * chance(i, 2), y - t, z - t]; log(m, a, b, r); } },
    plain: (m) => { m.at(0.74); for (const z of [-0.5, 0, 0.5]) log(m, [-2, 0.6, z], [2, 0.6, z], 0.24, 5); for (const z of [-0.26, 0.26]) log(m, [-1.9, 1, z], [1.9, 1, z], 0.23, 5); for (const s of [-1, 1]) m.at(0.4).box(s * 1.5 - 0.05, 0, 0.6, s * 1.5 + 0.05, 1.3, 0.72, 'b'); },
  },
  /** Flames over them, for the material `glow`. In a room they move. */
  flames: {
    size: [3.6, 2.4, 1.2], stretch: 3,
    fine: (m) => { for (let i = 0; i < 13; i++) { const x = -1.5 + (3 * (i + 0.5)) / 13, mid = 1 - Math.abs(x) / 2.1; tongue(m, x, 0.35 * (chance(i, 2) - 0.5), 0.34 + 0.24 * chance(i, 4), 2.35 * mid * (0.55 + 0.45 * chance(i, 6)), 2.2 * (chance(i, 8) - 0.5), 0.3 * (chance(i, 5) - 0.5), 0.85 + 0.35 * chance(i, 7)); } },
    plain: (m) => { for (let i = 0; i < 5; i++) tongue(m, -1.2 + i * 0.6, 0, 0.6, 2 - Math.abs(i - 2) * 0.5, 0.5 * (i % 2 ? 1 : -1), 0.1, 1); },
  },
  'candle-flame': { size: [0.13, 0.32, 0.13], stretch: 2, fine: (m) => m.lathe([[0.02, 0], [0.06, 0.1], [0.035, 0.22], [0, 0.32]], 5, [0.9, 1.1, 1.2]), plain: (m) => m.lathe([[0.04, 0], [0.05, 0.12], [0, 0.32]], 4, [0.9, 1.15]) },
  candlestick: { size: [0.5, 0.95, 0.5], stretch: 1.6, fine: (m) => m.lathe([[0.25, 0], [0.22, 0.05], [0.06, 0.1], [0.08, 0.28], [0.05, 0.42], [0.13, 0.46], [0.13, 0.5], [0.06, 0.5]], 8, [0.8, 1.1, 0.95, 1.05, 0.9, 1.1, 1.1]).at(1.5).lathe([[0.055, 0.5], [0.05, 0.95], [0, 0.95]], 6), plain: (m) => m.lathe([[0.25, 0], [0.07, 0.1], [0.07, 0.45]], 5, [1, 1]).at(1.5).lathe([[0.055, 0.45], [0.05, 0.95], [0, 0.95]], 4) },
  /** An oil lamp: its glass is `lamp-glass`, 0.65 above its foot, in `glow`. */
  'oil-lamp': { size: [0.7, 0.72, 0.7], stretch: 1.6, fine: (m) => { m.lathe([[0.3, 0], [0.28, 0.07], [0.1, 0.14], [0.12, 0.26], [0.33, 0.4], [0.33, 0.55], [0.14, 0.64], [0.14, 0.7], [0, 0.7]], 10, [0.8, 1.1, 0.95, 0.9, 1.05, 1.1, 1, 1]); }, plain: (m) => m.lathe([[0.3, 0], [0.1, 0.14], [0.33, 0.42], [0.14, 0.68], [0, 0.7]], 6, [0.95, 0.95, 1.05, 1]) },
  'lamp-glass': { size: [0.36, 0.72, 0.36], stretch: 3, fine: (m) => m.lathe([[0.1, 0], [0.18, 0.16], [0.16, 0.34], [0.09, 0.5], [0.08, 0.72], [0, 0.72]], 8, [0.9, 1.2, 1.15, 0.95, 0.8]), plain: (m) => m.lathe([[0.1, 0], [0.18, 0.2], [0.08, 0.6], [0, 0.72]], 5, [1, 1.15, 0.9]) },
  /** A lamp on a chain. Its foot is the bottom of the bowl, and its glass goes 0.5 above that. */
  'hanging-lamp': {
    size: [1.5, 3, 1.5], stretch: [1.5, 2, 1.5],
    fine: (m) => { m.lathe([[0, 0], [0.16, 0.05], [0.4, 0.2], [0.44, 0.42], [0.2, 0.5], [0, 0.5]], 10, [0.8, 0.9, 1, 1.1, 1]).lathe([[0.72, 1.28], [0.2, 1.62], [0.1, 1.7], [0, 1.7]], 12, [1, 1.05, 1]).at(0.55).lathe([[0, 1.6], [0.16, 1.58], [0.72, 1.28]], 12); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3; m.at(0.8).beam([0.42 * Math.cos(a), 0.4, 0.42 * Math.sin(a)], [0.6 * Math.cos(a), 1.34, 0.6 * Math.sin(a)], 0.04, 0.04, false); } for (let i = 0; i < 8; i++) { const y = 1.7 + i * 0.163; if (i % 2) m.at(0.6).box(-0.05, y, -0.015, 0.05, y + 0.18, 0.015); else m.at(0.7).box(-0.015, y, -0.05, 0.015, y + 0.18, 0.05); } },
    plain: (m) => m.lathe([[0, 0], [0.42, 0.2], [0.2, 0.5], [0, 0.5]], 6, [0.9, 1.05, 1]).lathe([[0.72, 1.28], [0.1, 1.7], [0, 1.7]], 7, [1.03, 1]).at(0.55).lathe([[0, 1.5], [0.72, 1.28]], 7).at(0.65).box(-0.04, 1.7, -0.04, 0.04, 3, 0.04, 'bt'),
  },
  'fire-irons': { size: [0.9, 2.4, 0.5], stretch: 1.3, fine: (m) => { m.at(0.8).box(-0.4, 0, -0.2, 0.4, 0.07, 0.2).box(-0.03, 0, -0.03, 0.03, 2.3, 0.03).beam([-0.34, 2, 0], [0.34, 2, 0], 0.05); for (const x of [-0.3, 0.3]) m.at(0.95).beam([x, 2.04, 0.05], [x * 1.05, 0.12, 0.05], 0.05).lathe([[0.03, 2.02], [0.07, 2.14], [0, 2.24]], 5, undefined, x, 0.05); m.at(0.9).box(-0.42, 0.1, 0.02, -0.2, 0.4, 0.09); }, plain: (m) => { m.at(0.8).box(-0.4, 0, -0.2, 0.4, 0.07, 0.2).box(-0.03, 0, -0.03, 0.03, 2.3, 0.03); for (const x of [-0.3, 0.3]) m.at(0.95).box(x - 0.03, 0.1, 0.02, x + 0.03, 2.2, 0.08); } },
  /** A box of split wood for the night. */
  'wood-box': { size: [2.7, 1.9, 1.6], stretch: 1.3, fine: (m) => { m.at(0.9).box(-1.35, 0, -0.8, 1.35, 1.3, -0.7, 'b').box(-1.35, 0, 0.7, 1.35, 1.1, 0.8, 'b').box(-1.35, 0, -0.7, -1.25, 1.2, 0.7, 'bfk').box(1.25, 0, -0.7, 1.35, 1.2, 0.7, 'bfk').at(0.5).quad([-1.25, 0.7, 0.7], [1.25, 0.7, 0.7], [1.25, 0.7, -0.7], [-1.25, 0.7, -0.7]); for (let i = 0; i < 9; i++) { const y = i < 5 ? 0.95 : i < 8 ? 1.28 : 1.6, z = i < 5 ? (i - 2) * 0.28 : i < 8 ? (i - 6) * 0.3 : 0; m.at(0.9 + 0.35 * chance(i, 2)); log(m, [-1.1 + 0.2 * chance(i, 1), y, z], [1.05 - 0.2 * chance(i, 5), y + 0.06, z], 0.15, 5); } }, plain: (m) => m.at(0.92).box(-1.35, 0, -0.8, 1.35, 1.15, 0.8, 'b').at(1).box(-1.1, 1.1, -0.5, 1.1, 1.65, 0.5, 'b') },

  // ---------- To keep things in and on ----------
  /** Open shelves against a wall. Books and crocks go on them at 0.2, 1.7, 3.2 and 4.7. */
  shelves: { size: [5, 6.2, 1.1], stretch: [1.5, 1.3, 1.3], fine: (m) => { for (const s of [-1, 1]) m.at(0.92).box(s * 2.44 - 0.07, 0, 0, s * 2.44 + 0.07, 6.1, 1.05, 'b'); for (let i = 0; i < 5; i++) m.at(1.02).box(-2.37, 0.1 + i * 1.5 - (i === 4 ? 0.05 : 0), 0, 2.37, 0.2 + i * 1.5 - (i === 4 ? 0.05 : 0), 1, 'lr'); for (let i = 0; i < 6; i++) m.at(0.62 + 0.1 * chance(i, 3)).quad([-2.37 + i * 0.79, 0.1, 0.05], [-2.37 + (i + 1) * 0.79, 0.1, 0.05], [-2.37 + (i + 1) * 0.79, 6.1, 0.05], [-2.37 + i * 0.79, 6.1, 0.05]); m.at(1.05).box(-2.6, 6.08, 0, 2.6, 6.2, 1.1); }, plain: (m) => { for (const s of [-1, 1]) m.at(0.92).box(s * 2.44 - 0.07, 0, 0, s * 2.44 + 0.07, 6.1, 1.05, 'b'); for (let i = 0; i < 4; i++) m.at(1.02).box(-2.37, 0.1 + i * 1.5, 0, 2.37, 0.2 + i * 1.5, 1, 'lr'); m.at(0.66).quad([-2.37, 0.1, 0.05], [2.37, 0.1, 0.05], [2.37, 6.1, 0.05], [-2.37, 6.1, 0.05]).at(1.05).box(-2.6, 6.05, 0, 2.6, 6.2, 1.1); } },
  /** Some books in a row, all in one dye. Put two or three rows of different dyes into each other. */
  books: { size: [2, 1.05, 0.75], stretch: [1.6, 1.3, 1.3], fine: (m) => { let x = -1; for (let i = 0; x < 0.8; i++) { const w = 0.13 + 0.12 * chance(i, 3); if (chance(i, 12) < 0.28 && i) { x += w; continue; } book(m, x, w, 0.72 + 0.32 * chance(i, 5), 0.52 + 0.2 * chance(i, 7), 0.78 + 0.45 * chance(i, 9), i % 7 === 6 ? 0.18 : 0); x += w + 0.01; } }, plain: (m) => m.at(0.9).box(-1, 0, 0.02, 0.95, 0.86, 0.6, 'b').at(1.5).quad([-1, 0.87, 0.58], [0.95, 0.87, 0.58], [0.95, 0.87, 0.02], [-1, 0.87, 0.02]) },
  'open-book': { size: [1.4, 0.16, 0.95], stretch: 1.4, fine: (m) => { for (const s of [-1, 1]) { const p = (u: number, z: number): V => [s * u, 0.03 + 0.11 * Math.sin(Math.min(1, u / 0.66) * 2.6 + 0.3), z]; for (let i = 0; i < 4; i++) { const a = (i * 0.66) / 4, b = ((i + 1) * 0.66) / 4, q: V[] = [p(a, 0.44), p(b, 0.44), p(b, -0.44), p(a, -0.44)]; m.at(1 - 0.05 * i); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } m.at(0.5).box(s > 0 ? 0 : -0.7, 0, -0.475, s > 0 ? 0.7 : 0, 0.03, 0.475, 'b'); } }, plain: (m) => m.at(0.72).box(-0.68, 0, -0.46, 0.68, 0.12, 0.46, 'b') },
  /** A dresser: cupboards below, and plates on show above. Shelves at 3.1, 4.5 and 5.9. */
  dresser: {
    size: [5.4, 7, 1.7], stretch: 1.3,
    fine: (m) => {
      m.at(0.92).box(-2.7, 0.2, 0, 2.7, 2.9, 1.6, 'k').at(1.06).box(-2.8, 2.9, 0, 2.8, 3.1, 1.7, 'k').at(0.7).box(-2.6, 0, 0, 2.6, 0.2, 1.5, 'kb');
      for (let i = 0; i < 3; i++) { const x = -2.6 + i * 1.74; m.at(1).slab(x + 0.06, 0.4, 1.6, x + 1.66, 2.1, 1.68).at(0.86).slab(x + 0.3, 0.64, 1.68, x + 1.42, 1.86, 1.7).at(1.02).slab(x + 0.06, 2.2, 1.6, x + 1.66, 2.76, 1.68).at(0.5).slab(x + 0.78, 2.4, 1.68, x + 0.94, 2.54, 1.78).slab(x + 1.4, 1.2, 1.68, x + 1.52, 1.34, 1.78); }
      for (const s of [-1, 1]) m.at(0.94).box(s * 2.62 - 0.07, 3.1, 0, s * 2.62 + 0.07, 6.8, 0.95, 'bk'); for (const y of [4.4, 5.8]) m.at(1.03).box(-2.55, y, 0, 2.55, y + 0.1, 0.85, 'lrk').at(0.9).box(-2.55, y + 0.3, 0.78, 2.55, y + 0.35, 0.83, 'lr'); m.at(1.05).box(-2.8, 6.8, 0, 2.8, 7, 1.05, 'k').at(0.66).quad([-2.55, 3.1, 0.06], [2.55, 3.1, 0.06], [2.55, 6.8, 0.06], [-2.55, 6.8, 0.06]);
    },
    plain: (m) => { m.at(0.94).box(-2.7, 0, 0, 2.7, 2.9, 1.64, 'kb').at(1.06).box(-2.8, 2.9, 0, 2.8, 3.1, 1.7, 'k'); for (const s of [-1, 1]) m.at(0.94).box(s * 2.62 - 0.07, 3.1, 0, s * 2.62 + 0.07, 6.8, 0.95, 'bk'); for (const y of [4.4, 5.8]) m.at(1.03).box(-2.55, y, 0, 2.55, y + 0.1, 0.85, 'lrk'); m.at(1.05).box(-2.8, 6.8, 0, 2.8, 7, 1.05, 'k').at(0.68).quad([-2.55, 3.1, 0.06], [2.55, 3.1, 0.06], [2.55, 6.8, 0.06], [-2.55, 6.8, 0.06]); },
  },
  chest: { size: [3.5, 2, 1.8], stretch: 1.35, fine: (m) => { planks(m, -1.7, 0.15, -0.85, 1.7, 1.35, 0.85, 1, 0.95, 2); m.at(0.8).box(-1.75, 0, -0.9, 1.75, 0.2, 0.9, 'b'); const lid: [number, number][] = [[0.9, 1.35], [0.9, 1.52], [0.6, 1.84], [0, 2], [-0.6, 1.84], [-0.9, 1.52], [-0.9, 1.35]]; for (let i = 1; i < lid.length; i++) { const [za, ya] = lid[i - 1], [zb, yb] = lid[i]; m.at(0.94 + 0.05 * i * (i < 4 ? 1 : 0.5)).quad([-1.75, ya, za], [1.75, ya, za], [1.75, yb, zb], [-1.75, yb, zb]); } for (const s of [-1, 1]) for (let i = 1; i + 1 < lid.length; i++) { const p = [lid[0], lid[i], lid[i + 1]].map(([z, y]): V => [s * 1.75, y, z]); m.at(0.9); if (s > 0) m.tri(p[0], p[2], p[1]); else m.tri(p[0], p[1], p[2]); } for (const x of [-1.1, 1.1]) m.at(0.42).slab(x - 0.1, 0.2, 0.85, x + 0.1, 1.5, 0.93); m.at(0.4).slab(-0.16, 1.1, 0.85, 0.16, 1.5, 0.97); }, plain: (m) => m.at(0.94).box(-1.75, 0, -0.9, 1.75, 1.5, 0.9, 'bt').quad([-1.75, 1.5, 0.9], [1.75, 1.5, 0.9], [1.75, 2, 0], [-1.75, 2, 0]).quad([1.75, 1.5, -0.9], [-1.75, 1.5, -0.9], [-1.75, 2, 0], [1.75, 2, 0]).tri([1.75, 1.5, 0.9], [1.75, 1.5, -0.9], [1.75, 2, 0]).tri([-1.75, 1.5, -0.9], [-1.75, 1.5, 0.9], [-1.75, 2, 0]) },
  /** A cask on its side with its head towards +z and a tap in it. Its foot is where it lies. */
  'cask-lying': {
    size: [2.5, 2.5, 3.3], stretch: 1.5,
    fine: (m) => { lyingCask(m, 14, true); },
    plain: (m) => { lyingCask(m, 8, false); },
  },
  /** What a row of such casks lies on, one of 2.5 ft in each bay. Floors at 0.5 and 3.2. */
  'cask-rack': { size: [2.9, 5.6, 2.7], stretch: [1.25, 1.2, 1.3], fine: (m) => { for (const x of [-1.38, 1.38]) for (const z of [-1.1, 1.1]) m.at(0.9).box(x - 0.13, 0, z - 0.13, x + 0.13, 5.6, z + 0.13, 'b'); for (const y of [0.3, 3]) for (const z of [-1.1, 1.1]) { m.at(1).box(-1.45, y, z - 0.16, 1.45, y + 0.26, z + 0.16); for (const s of [-1, 1]) m.at(0.85).beam([s * 0.75, y + 0.26, z], [s * 1.2, y + 0.75, z], 0.2, 0.28); } }, plain: (m) => { for (const x of [-1.38, 1.38]) for (const z of [-1.1, 1.1]) m.at(0.9).box(x - 0.13, 0, z - 0.13, x + 0.13, 5.6, z + 0.13, 'b'); for (const y of [0.3, 3]) for (const z of [-1.1, 1.1]) m.at(1).box(-1.45, y, z - 0.16, 1.45, y + 0.3, z + 0.16); } },
  /** Pegs on a board for cloaks and hats. */
  pegs: { size: [4, 0.5, 0.5], stretch: [1.5, 1.3, 1.3], fine: (m) => { m.at(1).slab(-2, 0.1, 0, 2, 0.45, 0.1); for (let i = 0; i < 5; i++) m.at(0.85).beam([-1.6 + i * 0.8, 0.24, 0.1], [-1.6 + i * 0.8, 0.36, 0.48], 0.09); }, plain: (m) => { m.at(1).slab(-2, 0.1, 0, 2, 0.45, 0.1); for (let i = 0; i < 5; i++) m.at(0.85).beam([-1.6 + i * 0.8, 0.24, 0.1], [-1.6 + i * 0.8, 0.36, 0.48], 0.09, 0.09, false); } },
  /** A cloak on a peg, which is at its top. */
  'hung-cloth': { size: [1.5, 4, 0.6], stretch: 1.5, fine: (m) => hung(m, 9, 6), plain: (m) => hung(m, 4, 3) },

  // ---------- To sleep ----------
  /** The frame of a bed with a post at each corner. Its head is at -z, and `bedding` goes on it. */
  'four-poster': {
    size: [5.8, 6.8, 7.2], stretch: [1.25, 1.2, 1.2],
    fine: (m) => { for (const x of [-2.74, 2.74]) for (const z of [-3.44, 3.44]) { m.at(0.9).box(x - 0.15, 0, z - 0.15, x + 0.15, 1.7, z + 0.15, 'b'); turned(m, x, z, 0.16, 4.7, 8, 1.7); m.at(1).lathe([[0.1, 6.4], [0.17, 6.52], [0, 6.8]], 6, undefined, x, z); } for (const s of [-1, 1]) m.at(0.95).box(s * 2.74 - 0.08, 0.9, -3.3, s * 2.74 + 0.08, 1.45, 3.3, 'kf'); m.at(0.95).box(-2.6, 0.9, 3.36, 2.6, 1.45, 3.52, 'lr'); planksUp(m, -2.6, 0.9, 2.6, 3.9, -3.5, -3.38, 6); m.at(1.05).box(-2.62, 3.9, -3.56, 2.62, 4.12, -3.32); planksUp(m, -2.6, 1.45, 2.6, 2.3, 3.38, 3.5, 6); m.at(1.05).box(-2.62, 2.3, 3.34, 2.62, 2.48, 3.54); },
    plain: (m) => { for (const x of [-2.74, 2.74]) for (const z of [-3.44, 3.44]) m.at(0.93).box(x - 0.14, 0, z - 0.14, x + 0.14, 6.7, z + 0.14, 'b'); for (const s of [-1, 1]) m.at(0.95).box(s * 2.74 - 0.08, 0.9, -3.3, s * 2.74 + 0.08, 1.45, 3.3, 'kf'); m.at(0.98).box(-2.6, 0.9, -3.52, 2.6, 4.1, -3.36, 'lr').box(-2.6, 0.9, 3.36, 2.6, 2.46, 3.52, 'lr'); },
  },
  /** A feather mattress with a turned-down sheet and two pillows, 1.1 above the floor. For a white. */
  bedding: {
    size: [5.3, 1.6, 6.6], stretch: [1.4, 1.3, 1.2],
    fine: (m) => { puffed(m, -2.62, 2.62, 0, 1, -3.28, 3.28, 9, 11, 1); for (const s of [-1, 1]) cushion(m, s * 1.22, 0.86, -2.45, 1.05, 0.38, 0.66, s * 0.06); },
    plain: (m) => { m.at(1).box(-2.55, 0, -3.2, 2.55, 0.95, 3.2, 'b'); for (const s of [-1, 1]) m.at(1.03).box(s * 1.22 - 0.95, 0.95, -3, s * 1.22 + 0.95, 1.36, -1.95, 'b'); },
  },
  /** What lies over it, hanging down both sides. In any dye. */
  comforter: { size: [5.7, 1.5, 4.5], stretch: [1.35, 1.3, 1.3], fine: (m) => { cover(m, 12, 9); }, plain: (m) => { cover(m, 4, 1); } },
  /** A washstand with a hole for its basin. */
  washstand: { size: [2.5, 2.6, 1.6], stretch: 1.25, fine: (m) => { for (const x of [-1.05, 1.05]) for (const z of [-0.6, 0.6]) turned(m, x, z, 0.1, 2.4, 6); m.at(1.05).box(-1.25, 2.4, -0.8, 1.25, 2.55, 0.8).at(0.92).box(-1.08, 1.95, -0.64, 1.08, 2.4, 0.64, 't').at(0.95).box(-1.1, 0.45, -0.64, 1.1, 0.55, 0.64).at(0.5).slab(-0.1, 2.1, 0.64, 0.1, 2.22, 0.74).at(1).box(-1.25, 2.55, -0.8, 1.25, 2.6, -0.72); }, plain: (m) => { for (const x of [-1.05, 1.05]) for (const z of [-0.6, 0.6]) m.at(0.95).box(x - 0.08, 0, z - 0.08, x + 0.08, 2.4, z + 0.08, 'bt'); m.at(1.02).box(-1.25, 2.4, -0.8, 1.25, 2.58, 0.8).at(0.92).box(-1.08, 1.95, -0.64, 1.08, 2.4, 0.64, 't').at(0.95).box(-1.1, 0.45, -0.64, 1.1, 0.55, 0.64); } },
  'pitcher-and-basin': { size: [1.5, 1.15, 1.2], stretch: 1.3, fine: (m) => { vessel(m, [[0.26, 0], [0.5, 0.2], [0.58, 0.34]], 14, 0.24, [0.95, 1.02]); const from = m.pos.length; vessel(m, [[0.15, 0.2], [0.27, 0.44], [0.24, 0.72], [0.13, 0.94], [0.18, 1.15]], 10, 0.2, [0.92, 1, 1.02, 0.96]); m.at(0.95).beam([0.22, 0.58, 0], [0.42, 0.72, 0], 0.07).beam([0.42, 0.72, 0], [0.36, 1, 0], 0.07).beam([0.36, 1, 0], [0.16, 1.04, 0], 0.07); for (let i = from; i < m.pos.length; i += 3) m.pos[i] += 0.05; }, plain: (m) => m.lathe([[0.26, 0], [0.58, 0.32], [0, 0.3]], 8, [0.98, 0.8]).lathe([[0.15, 0.2], [0.26, 0.5], [0.13, 0.94], [0.18, 1.15], [0, 1.1]], 6, [0.95, 1, 1, 0.8]).beam([0.22, 0.6, 0], [0.42, 0.75, 0], 0.07).beam([0.42, 0.75, 0], [0.16, 1.02, 0], 0.07) },
  /** A pair on a rod, drawn back. */
  curtains: { size: [6.4, 5.6, 0.5], stretch: [1.6, 1.6, 1.5], fine: (m) => { drapes(m, 9, 5); }, plain: (m) => { drapes(m, 3, 2); } },
  rug: { size: [7, 0.06, 4.6], stretch: [2, 2, 2], fine: (m) => { rug(m, true); }, plain: (m) => { rug(m, false); } },

  // ---------- In the kitchen ----------
  /** An iron stove. Its pipe is another part, at its back. */
  stove: { size: [3.8, 3.2, 2.6], stretch: 1.3, fine: (m) => { for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) m.at(0.8).beam([x, 0.5, z], [x * 1.08, 0, z * 1.1], 0.2, 0.2); m.at(0.9).box(-1.8, 0.45, -1.2, 1.8, 2.9, 1.15).at(1.1).box(-1.9, 2.9, -1.3, 1.9, 3.08, 1.3); for (const x of [-0.9, 0.1, 1.05]) m.at(0.75).lathe([[0.42, 3.08], [0.42, 3.12], [0, 3.12]], 12, [0.7, 1.2], x, 0.3); m.at(1.15).slab(-1.6, 0.8, 1.15, -0.2, 2, 1.25).slab(0.1, 0.8, 1.15, 1.6, 2.5, 1.25).at(0.3).slab(-1.35, 1.15, 1.25, -0.45, 1.5, 1.27).at(1.3).beam([0.3, 2.25, 1.38], [1.4, 2.25, 1.38], 0.08).beam([-0.35, 1.7, 1.38], [-0.35, 2.05, 1.38], 0.08).at(1).beam([-1.7, 2.75, 1.42], [1.7, 2.75, 1.42], 0.09); }, plain: (m) => { m.at(0.94).box(-1.8, 0.45, -1.2, 1.8, 2.9, 1.18).at(1.1).box(-1.9, 2.9, -1.3, 1.9, 3.1, 1.3); for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) m.at(0.8).box(x - 0.1, 0, z - 0.1, x + 0.1, 0.45, z + 0.1, 'tb'); } },
  'stove-pipe': { size: [0.7, 7, 0.7], stretch: [1.5, 2, 1.5], fine: (m) => { for (let i = 0; i < 4; i++) m.at(0.9 + 0.1 * (i % 2)).lathe([[0.28, i * 1.75], [0.28, i * 1.75 + 1.6], [0.33, i * 1.75 + 1.62], [0.33, (i + 1) * 1.75]], 10); }, plain: (m) => m.at(0.95).lathe([[0.29, 0], [0.29, 7]], 6) },
  /** Pots, a ladle and a pan on a rail, which is at the top. */
  'pot-rail': { size: [5, 2.1, 0.8], stretch: 1.3, fine: (m) => { m.at(0.7).beam([-2.5, 2, 0.3], [2.5, 2, 0.3], 0.08); for (const x of [-2.3, 2.3]) m.beam([x, 2, 0], [x, 2, 0.3], 0.08); for (let i = 0; i < 5; i++) { const x = -1.9 + i * 0.95, r = 0.44 - 0.055 * i, y = 1.15 - 0.03 * i; m.at(0.75).beam([x, 2, 0.3], [x, y + r, 0.3], 0.05); dish(m, x, y, 0.3, r, 0.14 + 0.05 * (i % 2), 12); } }, plain: (m) => { m.at(0.7).beam([-2.5, 2, 0.3], [2.5, 2, 0.3], 0.08); for (let i = 0; i < 5; i++) dish(m, -1.9 + i * 0.95, 1.15 - 0.03 * i, 0.3, 0.44 - 0.055 * i, 0.16, 5); } },
  kettle: { size: [1.1, 1.05, 0.85], stretch: 1.4, fine: (m) => { m.lathe([[0.3, 0], [0.42, 0.14], [0.42, 0.36], [0.22, 0.62], [0.1, 0.66], [0.06, 0.74], [0, 0.78]], 12, [0.8, 0.95, 1.05, 1.1, 1.1, 1]).at(0.95).beam([0.36, 0.3, 0], [0.62, 0.6, 0], 0.11).at(0.8).beam([-0.3, 0.5, 0], [-0.24, 0.98, 0], 0.05).beam([-0.24, 0.98, 0], [0.24, 0.98, 0], 0.07).beam([0.24, 0.98, 0], [0.3, 0.5, 0], 0.05); }, plain: (m) => m.lathe([[0.32, 0], [0.42, 0.3], [0, 0.76]], 7, [0.95, 1.07]).beam([0.36, 0.3, 0], [0.62, 0.6, 0], 0.11).at(0.8).beam([-0.26, 0.5, 0], [-0.22, 0.98, 0], 0.05).beam([-0.24, 0.98, 0], [0.24, 0.98, 0], 0.07).beam([0.22, 0.98, 0], [0.26, 0.5, 0], 0.05) },
  mug: { size: [0.52, 0.5, 0.38], stretch: 1.4, fine: (m) => { vessel(m, [[0.17, 0], [0.19, 0.06], [0.16, 0.1], [0.16, 0.5]], 9, 0.3, [0.9, 1, 1]); m.at(0.95).beam([0.15, 0.4, 0], [0.29, 0.37, 0], 0.045).beam([0.29, 0.37, 0], [0.27, 0.15, 0], 0.045).beam([0.27, 0.15, 0], [0.15, 0.12, 0], 0.045); }, plain: (m) => m.lathe([[0.18, 0], [0.16, 0.5], [0, 0.34]], 6, [1, 0.72]).at(0.95).beam([0.15, 0.38, 0], [0.28, 0.3, 0], 0.045).beam([0.28, 0.3, 0], [0.15, 0.14, 0], 0.045) },
  plate: { size: [0.95, 0.09, 0.95], stretch: 1.4, fine: (m) => m.lathe([[0.26, 0], [0.46, 0.08], [0.475, 0.09], [0.3, 0.04], [0, 0.035]], 16, [0.8, 1.05, 1, 0.94]), plain: (m) => m.lathe([[0.26, 0], [0.47, 0.09], [0, 0.04]], 8, [0.85, 0.97]) },
  bowl: { size: [0.7, 0.3, 0.7], stretch: 1.6, fine: (m) => vessel(m, [[0.14, 0], [0.17, 0.05], [0.3, 0.17], [0.345, 0.3]], 12, 0.2, [0.85, 0.95, 1.02]), plain: (m) => m.lathe([[0.15, 0], [0.34, 0.3], [0, 0.12]], 7, [1, 0.72]) },
  teapot: { size: [1.3, 0.95, 0.8], stretch: 1.3, fine: (m) => { m.lathe([[0.2, 0], [0.36, 0.14], [0.4, 0.38], [0.3, 0.6], [0.17, 0.68], [0.18, 0.72], [0.05, 0.8], [0.08, 0.88], [0, 0.94]], 14, [0.9, 1, 1.03, 1.05, 0.9, 1.05, 1, 1]).at(0.97).beam([0.34, 0.3, 0], [0.52, 0.46, 0], 0.13).beam([0.52, 0.46, 0], [0.63, 0.68, 0], 0.09).beam([-0.34, 0.5, 0], [-0.58, 0.5, 0], 0.07).beam([-0.58, 0.5, 0], [-0.55, 0.22, 0], 0.07).beam([-0.55, 0.22, 0], [-0.35, 0.18, 0], 0.07); }, plain: (m) => m.lathe([[0.22, 0], [0.4, 0.35], [0.16, 0.7], [0, 0.92]], 8, [0.97, 1.03, 1]).beam([0.34, 0.3, 0], [0.62, 0.66, 0], 0.11).beam([-0.34, 0.48, 0], [-0.56, 0.4, 0], 0.07).beam([-0.56, 0.4, 0], [-0.35, 0.18, 0], 0.07) },
  /** Stripes round that teapot, for a second dye at the same place. */
  'teapot-stripes': { size: [0.84, 0.62, 0.84], stretch: 1.3, fine: (m) => { for (const [r, y] of [[0.325, 0.08], [0.405, 0.28], [0.385, 0.44], [0.3, 0.57]]) m.lathe([[r + 0.008, y], [r + 0.014, y + 0.05]], 14); }, plain: (m) => m.lathe([[0.412, 0.3], [0.412, 0.35]], 7).lathe([[0.39, 0.46], [0.38, 0.51]], 7).lathe([[0.335, 0.08], [0.35, 0.13]], 7).lathe([[0.31, 0.57], [0.3, 0.62]], 7) },
  crock: { size: [0.95, 1.15, 0.95], stretch: 1.7, fine: (m) => m.lathe([[0.34, 0], [0.45, 0.25], [0.46, 0.7], [0.34, 0.94], [0.38, 1], [0.38, 1.05], [0.1, 1.1], [0.1, 1.15], [0, 1.15]], 12, [0.85, 0.95, 1.02, 0.95, 1.05, 1.1, 1.05, 1]), plain: (m) => m.lathe([[0.36, 0], [0.47, 0.45], [0.36, 1], [0, 1.1]], 7, [0.95, 1.02, 1.08]) },
  /** Loaves, for a brown. */
  loaf: { size: [1.1, 0.5, 0.65], stretch: 1.4, fine: (m) => { cushion(m, 0, 0.24, 0, 0.55, 0.25, 0.32, 0); for (let i = 0; i < 3; i++) m.at(1.35).beam([-0.24 + i * 0.22, 0.475, -0.12], [-0.16 + i * 0.22, 0.475, 0.12], 0.03, 0.05); }, plain: (m) => m.lathe([[0.3, 0], [0.33, 0.25], [0, 0.48]], 6, [0.9, 1.05]).box(-0.5, 0, -0.16, 0.5, 0.36, 0.16, 'b') },
  /** Herbs, onions or the like in a bunch. It hangs from its top. */
  'hung-herbs': { size: [0.8, 1.6, 0.8], stretch: 1.6, fine: (m) => { m.at(0.6).beam([0, 1.6, 0], [0, 1.1, 0], 0.04); m.lined((o) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.12 + 0.26 * chance(i, 3), low = 0.25 * chance(i, 5), c = Math.cos(a), s = Math.sin(a); o.at(0.75 + 0.5 * chance(i, 7)).tri([0, 1.15, 0], [c * r - s * 0.07, low, s * r + c * 0.07], [c * r + s * 0.07, low + 0.05, s * r - c * 0.07]); } }, 0.85); }, plain: (m) => m.at(0.95).lathe([[0, 0.1], [0.3, 0.25], [0.05, 1.15], [0.02, 1.6]], 5, [0.8, 1, 0.8]) },

  // ---------- To pass the time, and what stands on a mantel ----------
  /** A board for the game of stones. Its stones are `stones-laid`, in a white and a black. */
  'stones-board': { size: [1.6, 0.16, 1.6], stretch: 1.4, fine: (m) => { m.at(1).box(-0.8, 0, -0.8, 0.8, 0.14, 0.8, 'b'); for (let i = 0; i < 9; i++) { const u = -0.68 + i * 0.17; m.at(0.5).quad([u - 0.008, 0.145, 0.7], [u + 0.008, 0.145, 0.7], [u + 0.008, 0.145, -0.7], [u - 0.008, 0.145, -0.7]).quad([-0.7, 0.145, u + 0.008], [0.7, 0.145, u + 0.008], [0.7, 0.145, u - 0.008], [-0.7, 0.145, u - 0.008]); } }, plain: (m) => m.at(0.95).box(-0.8, 0, -0.8, 0.8, 0.145, 0.8, 'b') },
  'stones-laid': { size: [1.4, 0.06, 1.4], stretch: 1.4, fine: (m) => { for (let i = 0; i < 13; i++) m.lathe([[0.066, 0], [0.07, 0.03], [0, 0.055]], 6, [0.9, 1.05], -0.68 + 0.17 * Math.floor(9 * chance(i, 2)), -0.68 + 0.17 * Math.floor(9 * chance(i, 6))); }, plain: (m) => { for (let i = 0; i < 13; i++) m.lathe([[0.07, 0], [0, 0.05]], 4, undefined, -0.68 + 0.17 * Math.floor(9 * chance(i, 2)), -0.68 + 0.17 * Math.floor(9 * chance(i, 6))); } },
  'mantel-clock': { size: [1.3, 1.7, 0.7], stretch: 1.3, fine: (m) => { m.at(0.85).box(-0.65, 0, -0.35, 0.65, 0.16, 0.35).at(0.95).box(-0.52, 0.16, -0.28, 0.52, 1.3, 0.28, 'bt').at(1.05).plate([[-0.62, 1.3], [0.62, 1.3], [0.4, 1.56], [0, 1.68], [-0.4, 1.56]], -0.3, 0.33, true); disc(m, 0, 0.78, 0.285, 0.4, 16, 1.7); disc(m, 0, 0.78, 0.29, 0.34, 16, 2.1); m.at(0.2).beam([0, 0.78, 0.3], [0, 1.06, 0.3], 0.03, 0.03).beam([0, 0.78, 0.3], [0.16, 0.7, 0.3], 0.03, 0.03); }, plain: (m) => { m.at(0.92).box(-0.6, 0, -0.33, 0.6, 1.34, 0.28).at(1.05).plate([[-0.62, 1.3], [0.62, 1.3], [0, 1.68]], -0.3, 0.33, true); disc(m, 0, 0.78, 0.29, 0.38, 8, 1.95); } },
  jar: { size: [0.7, 0.95, 0.7], stretch: 1.6, fine: (m) => m.lathe([[0.26, 0], [0.33, 0.12], [0.33, 0.62], [0.26, 0.7], [0.3, 0.72], [0.3, 0.78], [0.08, 0.84], [0.1, 0.92], [0, 0.95]], 12, [0.85, 1, 1.05, 0.9, 1.1, 1.15, 1, 1]), plain: (m) => m.lathe([[0.3, 0], [0.33, 0.4], [0.28, 0.75], [0, 0.92]], 7, [0.97, 1.03, 1.1]) },

  /** A cat asleep, its tail round it. */
  'sleeping-cat': { size: [1.3, 0.55, 1], stretch: 1.3, fine: (m) => { m.at(1); cushion(m, 0, 0.24, 0, 0.56, 0.26, 0.42, 0.1); cushion(m, -0.38, 0.3, 0.26, 0.2, 0.17, 0.18, 0.4); for (const s of [-1, 1]) m.at(0.85).lathe([[0.06, 0.42], [0, 0.55]], 4, undefined, -0.38 + s * 0.1, 0.24); for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.32, b = a + 0.34; m.at(i % 2 ? 0.78 : 1).beam([0.56 * Math.cos(a), 0.09, 0.46 * Math.sin(a)], [0.56 * Math.cos(b), 0.09, 0.46 * Math.sin(b)], 0.13); } }, plain: (m) => m.at(0.92).lathe([[0.46, 0], [0.5, 0.2], [0.3, 0.44], [0, 0.5]], 8).at(0.95).lathe([[0.15, 0.2], [0.17, 0.35], [0, 0.48]], 5, undefined, -0.38, 0.26) },

  // ---------- Joinery ----------
  /** Plaster under the slope of a roof, its back to the low wall: three feet up it starts to lean into the room. */
  'attic-slope': { size: [5, 8, 6], stretch: 3, plain: 'bare', fine: (m) => m.at(0.95).quad([-2.5, 3, 0], [2.5, 3, 0], [2.5, 8, 6], [-2.5, 8, 6]).at(0.85).tri([-2.5, 3, 0], [-2.5, 8, 6], [-2.5, 8, 0]).tri([2.5, 3, 0], [2.5, 8, 0], [2.5, 8, 6]) },
  /** A door painted flat on the outside of a house that one can walk into, where its leaf has to lie in one plane: docs/ROOMS.md. */
  'flat-door': { size: [5, 8, 0.2], stretch: 2, fine: plankDoor, plain: plankDoor },
  /** The same of two panelled leaves under a fan of glass, for a doorway with a round head. */
  'flat-door-arched': { size: [4.6, 9.8, 0.2], stretch: 1.3, fine: panelled(10), plain: panelled(5) },
  /** The leaf of a plank door, seen from both sides, its back at z = 0. */
  'door-leaf': { size: [3.5, 7, 0.24], stretch: [1.5, 1.5, 1.5], fine: (m) => { for (let i = 0; i < 5; i++) m.at(0.95 + 0.14 * chance(i, 8)).box(-1.75 + i * 0.7 + 0.01, 0.06, 0.05, -1.05 + i * 0.7 - 0.01, 7, 0.17); for (const y of [1.3, 5.6]) m.at(0.38).plate([[-1.7, y - 0.13], [0.9, y - 0.07], [1.2, y - 0.2], [1.5, y], [1.2, y + 0.2], [0.9, y + 0.07], [-1.7, y + 0.13]], 0.17, 0.23); m.at(0.35).slab(1.15, 3.3, 0.17, 1.45, 3.9, 0.22).at(0.5).slab(-1.75, 3.35, 0.17, 1, 3.65, 0.24); for (const y of [0.9, 3.4, 5.9]) m.at(0.84).box(-1.7, y, 0, 1.7, y + 0.42, 0.06, 'f'); m.at(0.84).beam([-1.5, 1.3, 0.03], [1.5, 3.4, 0.03], 0.4, 0.06, false).beam([-1.5, 3.8, 0.03], [1.5, 5.9, 0.03], 0.4, 0.06, false); }, plain: (m) => m.at(0.98).box(-1.75, 0.06, 0.03, 1.75, 7, 0.18) },
  /** The same beside a stair that climbs along +x by 0.69 of its run. Its foot is that of the first step. */
  'stair-rail': { size: [7.2, 8, 0.4], stretch: [1.4, 1.4, 1.3], fine: (m) => { for (const s of [-1, 1]) m.at(0.92).box(s * 3.45 - 0.16, s > 0 ? 4.3 : 0, -0.17, s * 3.45 + 0.16, s > 0 ? 8 : 3.5, 0.17); for (let i = 0; i < 11; i++) { const x = -3 + i * 0.6, y = (x + 3.6) * 0.694; m.at(0.96).lathe([[0.07, y + 0.1], [0.12, y + 0.9], [0.06, y + 1.6], [0.08, y + 2.9]], 5, undefined, x, 0); } m.at(1.05).beam([-3.5, 3, 0], [3.5, 7.85, 0], 0.26, 0.34); }, plain: (m) => { for (const s of [-1, 1]) m.at(0.92).box(s * 3.45 - 0.16, s > 0 ? 4.3 : 0, -0.17, s * 3.45 + 0.16, s > 0 ? 8 : 3.5, 0.17); for (let i = 0; i < 11; i++) { const x = -3 + i * 0.6, y = (x + 3.6) * 0.694; m.at(0.96).lathe([[0.08, y + 0.1], [0.08, y + 2.9]], 3, undefined, x, 0); } m.at(1.05).beam([-3.5, 3, 0], [3.5, 7.85, 0], 0.26, 0.34); } },
  /** A rail on turned posts, for a stair's head or a gallery. Its bays stand side by side. */
  balustrade: { size: [6, 3.1, 0.4], stretch: [1.6, 1.2, 1.3], fine: (m) => { m.at(1.05).box(-3, 2.88, -0.2, 3, 3.1, 0.2).at(0.9).box(-3, 0.12, -0.12, 3, 0.3, 0.12); for (const s of [-1, 1]) m.at(0.92).box(s * 2.86 - 0.14, 0, -0.16, s * 2.86 + 0.14, 2.9, 0.16, 'b'); for (let i = 0; i < 9; i++) turned(m, -2.24 + i * 0.56, 0, 0.09, 2.6, 6, 0.3); }, plain: (m) => { m.at(1.05).box(-3, 2.88, -0.2, 3, 3.1, 0.2).at(0.9).box(-3, 0.12, -0.12, 3, 0.3, 0.12); for (const s of [-1, 1]) m.at(0.92).box(s * 2.86 - 0.14, 0, -0.16, s * 2.86 + 0.14, 2.9, 0.16, 'b'); for (let i = 0; i < 9; i++) m.at(0.96).lathe([[0.08, 0.3], [0.08, 2.9]], 3, undefined, -2.24 + i * 0.56, 0); } },
};

/** A round log along x between two points, with pale ends. */
function log(m: Model, a: V, b: V, r: number, sides = 7) {
  const tone = m.tone, p = (q: V, i: number): V => { const t = (i * TAU) / sides; return [q[0], q[1] + r * Math.cos(t), q[2] + r * Math.sin(t)]; };
  for (let i = 0; i < sides; i++) { m.at(tone * (0.85 + 0.2 * chance(i, 5))).quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i)).at(tone * 1.5).tri(b, p(b, i), p(b, i + 1)).tri(a, p(a, i + 1), p(a, i)); }
  m.at(tone);
}
/** Boards side by side, standing up. */
function planksUp(m: Model, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, n: number) { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) m.at(0.92 + 0.14 * chance(i, 21)).box(x0 + i * w + 0.01, y0, z0, x0 + (i + 1) * w - 0.01, y1, z1); }
function disc(m: Model, x: number, y: number, z: number, r: number, sides: number, tone: number) { for (let i = 0; i < sides; i++) { const a = (i * TAU) / sides, b = ((i + 1) * TAU) / sides; m.at(tone).tri([x, y, z], [x + r * Math.cos(a), y + r * Math.sin(a), z], [x + r * Math.cos(b), y + r * Math.sin(b), z]); } }
/** A pan seen from below, hanging on a wall. */
function dish(m: Model, x: number, y: number, z: number, r: number, deep: number, sides: number) { const p = (a: number, k: number, d: number): V => [x + k * Math.cos(a), y + k * Math.sin(a), z + d]; for (let i = 0; i < sides; i++) { const a = (i * TAU) / sides, b = ((i + 1) * TAU) / sides; m.at(1).tri(p(a, 0, deep), p(a, r * 0.85, deep), p(b, r * 0.85, deep)).at(0.86).quad(p(a, r, -0.02), p(b, r, -0.02), p(b, r * 0.85, deep), p(a, r * 0.85, deep)).at(0.6).tri(p(a, 0, -0.02), p(b, r, -0.02), p(a, r, -0.02)); } }
function lyingCask(m: Model, sides: number, rich: boolean) {
  const rows: [number, number, number][] = rich ? [[-1.5, 1.02, 0.95], [-1.2, 1.1, 0.5], [-1.06, 1.13, 1], [-0.6, 1.2, 0.5], [-0.46, 1.21, 1.02], [0.46, 1.21, 0.5], [0.6, 1.2, 1], [1.06, 1.13, 0.5], [1.2, 1.1, 0.95], [1.5, 1.02, 1]] : [[-1.5, 1.02, 0.85], [0, 1.24, 0.85], [1.5, 1.02, 1]];
  const p = (k: number, i: number): V => { const a = (i * TAU) / sides; return [rows[k][1] * Math.cos(a), 1.24 + rows[k][1] * Math.sin(a), rows[k][0]]; };
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < sides; i++) m.at(rows[k - 1][2] * (rows[k - 1][2] > 0.6 ? 0.94 + 0.12 * chance(i, 8) : 1)).quad(p(k - 1, i), p(k - 1, i + 1), p(k, i + 1), p(k, i));
  for (const s of [-1, 1]) for (let i = 0; i < sides; i++) { const z = s * 1.42, c: V = [0, 1.24, z], a = (i * TAU) / sides, b = ((i + 1) * TAU) / sides, q = (t: number, r: number, d: number): V => [r * Math.cos(t), 1.24 + r * Math.sin(t), d]; m.at(1.06 * (0.95 + 0.1 * chance(Math.floor(i / 2), 4))); const u = q(a, 0.92, z), v = q(b, 0.92, z); if (s > 0) m.tri(c, u, v).at(0.9).quad(u, q(a, 1.02, s * 1.5), q(b, 1.02, s * 1.5), v); else m.tri(c, v, u).at(0.9).quad(v, q(b, 1.02, s * 1.5), q(a, 1.02, s * 1.5), u); }
  m.at(0.55).beam([0, 0.55, 1.4], [0, 0.5, 1.78], 0.12).beam([0, 0.42, 1.7], [0, 0.8, 1.7], 0.07);
}
/** Cloth on a peg: folds that widen downwards. */
function hung(m: Model, n: number, rows: number) {
  const p = (i: number, j: number): V => { const u = i / n - 0.5, v = j / rows, wide = 0.28 + 1.2 * Math.pow(1 - v, 0.7); return [u * wide, 4 * v * (1 - 0.05 * Math.cos(u * 9)) , 0.16 + (1 - v) * 0.14 + 0.13 * (1 - v * 0.5) * Math.sin(u * 21)]; };
  m.lined((o) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) o.at(0.86 + 0.28 * Math.max(0, Math.sin(((i + 0.5) / n - 0.5) * 21))).quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); }, 0.7);
}
/** A box that has been slept on: rounded at its edges, and a little uneven on top. */
function puffed(m: Model, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, nx: number, nz: number, tone: number) {
  const top = (i: number, j: number): V => { const u = i / nx, v = j / nz, e = Math.min(u, 1 - u, v, 1 - v), soft = Math.min(1, e * 7); return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * (0.8 + 0.2 * Math.sqrt(soft)) + 0.05 * (chance(i, j + 3) - 0.5) * soft, z0 + (z1 - z0) * v]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.at(tone * (0.97 + 0.08 * chance(i, j))).quad(top(i, j + 1), top(i + 1, j + 1), top(i + 1, j), top(i, j));
  const low = (p: V): V => [p[0], y0, p[2]];
  for (let i = 0; i < nx; i++) { const a = top(i, nz), b = top(i + 1, nz), c = top(i, 0), d = top(i + 1, 0); m.at(tone * 0.9).quad(low(a), low(b), b, a).quad(low(d), low(c), c, d); }
  for (let j = 0; j < nz; j++) { const a = top(nx, j), b = top(nx, j + 1), c = top(0, j), d = top(0, j + 1); m.at(tone * 0.9).quad(low(b), low(a), a, b).quad(low(c), low(d), d, c); }
}
/** A pillow or a loaf. */
function cushion(m: Model, x: number, y: number, z: number, rx: number, ry: number, rz: number, turn: number) {
  const N = 12, R = 6, c = Math.cos(turn), s = Math.sin(turn), sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
  const p = (i: number, j: number): V => { const a = ((i % N) * TAU) / N, b = -Math.PI / 2 + (j * Math.PI) / R, k = Math.pow(Math.cos(b), 0.7) * (j % R ? 1 : 0), u = rx * sq(Math.cos(a)) * k, w = rz * sq(Math.sin(a)) * k; return [x + u * c - w * s, y + ry * Math.sin(b), z + u * s + w * c]; };
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = p(i, j), b = p(i + 1, j), d = p(i, j + 1), e = p(i + 1, j + 1); m.at(0.84 + 0.04 * j); if (j) m.tri(a, e, b); if (j < R - 1) m.tri(a, d, e); }
}
/** A quilt over a mattress: flat on top, and down both sides and the foot. */
function cover(m: Model, n: number, rows: number) {
  const line: [number, number][] = [[-2.85, 0.1], [-2.8, 1], [-2.55, 1.32], [0, 1.44], [2.55, 1.32], [2.8, 1], [2.85, 0.1]], at = (t: number): [number, number] => { const k = Math.min(line.length - 2, Math.floor(t * (line.length - 1))), f = t * (line.length - 1) - k; return [line[k][0] + (line[k + 1][0] - line[k][0]) * f, line[k][1] + (line[k + 1][1] - line[k][1]) * f]; };
  const N = n < 6 ? 6 : n, p = (i: number, j: number): V => { const [x, y] = at(i / N), v = j / rows; return [x, y + (rows > 1 ? 0.05 * Math.sin(i * 2.1 + j * 1.7) : 0), -2.2 + 4.4 * v]; };
  m.lined((o) => { for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) o.at((i + j) % 2 && rows > 1 ? 0.9 : 1.04).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); for (let i = 0; i < N; i++) { const a = p(i, rows), b = p(i + 1, rows); o.at(0.92).quad([a[0], 0.1, 2.24], [b[0], 0.1, 2.24], b, a); } }, 0.6);
}
/** Curtains on a rod, each tied back to its side. */
function drapes(m: Model, n: number, rows: number) {
  m.at(0.55).beam([-3.2, 5.5, 0.25], [3.2, 5.5, 0.25], 0.1);
  for (const s of [-1, 1]) {
    const p = (i: number, j: number): V => { const u = i / n, v = j / rows, tie = Math.exp(-(((v - 0.42) / 0.2) ** 2)), wide = 1.7 * (1 - 0.62 * tie) * (0.72 + 0.28 * v); return [s * (3.05 - wide * u), 5.5 * v, 0.25 + 0.13 * Math.sin(u * 19) * (1 - 0.5 * tie)]; };
    m.lined((o) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; o.at(0.9 + 0.2 * Math.max(0, Math.sin(((i + 0.5) / n) * 19))); if (s < 0) o.quad(q[0], q[1], q[2], q[3]); else o.quad(q[1], q[0], q[3], q[2]); } }, 0.9);
  }
}
/** A woven rug: a border, a band, and lozenges in the middle. */
function rug(m: Model, rich: boolean) {
  const X = 3.5, Z = 2.3, y = 0.05, flat = (x0: number, z0: number, x1: number, z1: number, h: number, t: number) => m.at(t).quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]);
  m.at(0.85).box(-X, 0, -Z, X, y, Z, 'b');
  flat(-X + 0.25, -Z + 0.25, X - 0.25, Z - 0.25, y + 0.003, 1.25); flat(-X + 0.45, -Z + 0.45, X - 0.45, Z - 0.45, y + 0.006, 0.92);
  if (rich) for (let i = -2; i <= 2; i++) for (const [r, t, h] of [[1, 1.35, 0.008], [0.62, 0.7, 0.0095]]) { const x = i * 1.15; m.at(t).quad([x - 0.5 * r, y + h, 0], [x, y + h, 1.5 * r], [x + 0.5 * r, y + h, 0], [x, y + h, -1.5 * r]); }
}
