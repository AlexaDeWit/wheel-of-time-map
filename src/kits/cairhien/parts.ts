// What the walled city of Cairhien is built of. From the books: stone, straight lines and sharp angles and nothing else,
// tall narrow windows, angular balconies, broad steps between blocky rails, stepped towers, square arches.
// How the blocks, mouldings and bars go together follows common old masonry. The rest is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { SLATES, hipped, pitched, pitchedSize } from '../roofs';

/** Squared stones in level courses, each standing out of its dark joints. A stone cut by the edge goes on in the next bay. */
export function courses(m: Model, wide: number, high: number, rows: number, each: number, out: number, z = 0, at: (x: number, y: number, z: number) => V = (x, y, q) => [x, y, q]) {
  const h = high / rows, w = wide / each, gap = Math.min(0.09, h * 0.05), x0 = -wide / 2;
  m.at(0.6).quad(at(x0, 0, z + out * 0.3), at(-x0, 0, z + out * 0.3), at(-x0, high, z + out * 0.3), at(x0, high, z + out * 0.3));
  for (let j = 0; j < rows; j++) {
    const shift = j % 2 ? 0.5 : 0, y = j * h + gap, t = (j + 1) * h - gap;
    for (let i = -shift; i < each; i++) {
      const a = Math.max(x0, x0 + i * w + gap), b = Math.min(-x0, x0 + (i + 1) * w - gap), edge = a === x0 || b === -x0;
      m.at(edge && shift ? 1 : 0.95 + 0.09 * chance(i + 3, j * 5 + each)).quad(at(a, y, z + out), at(b, y, z + out), at(b, t, z + out), at(a, t, z + out));
      m.at(1.1).quad(at(a, t, z + out), at(b, t, z + out), at(b, t, z), at(a, t, z));
    }
  }
}
/** The four faces of a square block, x along each as one faces it. */
export const faces = (w: number, d: number): [(x: number, y: number, z: number) => V, number][] => [
  [(x, y, z) => [x, y, d / 2 + z], w], [(x, y, z) => [-x, y, -d / 2 - z], w], [(x, y, z) => [w / 2 + z, y, -x], d], [(x, y, z) => [-w / 2 - z, y, x], d]];
export type Face = (x: number, y: number, z: number) => V;
/** A box standing out of a face, without its back. */
export const slab = (m: Model, at: Face, a: number, y: number, b: number, t: number, z0: number, z1: number, lid = true) => {
  m.quad(at(a, y, z1), at(b, y, z1), at(b, t, z1), at(a, t, z1)).quad(at(a, y, z0), at(a, y, z1), at(a, t, z1), at(a, t, z0)).quad(at(b, y, z1), at(b, y, z0), at(b, t, z0), at(b, t, z1));
  if (lid) m.quad(at(a, t, z1), at(b, t, z1), at(b, t, z0), at(a, t, z0)).quad(at(a, y, z0), at(b, y, z0), at(b, y, z1), at(a, y, z1));
};
/** A tall narrow light between square jambs, with a stepped head. */
export const light = (m: Model, at: Face, x: number, y: number, w: number, h: number, rich: boolean, bars = 5, trim = 1) => {
  m.at(0.2).quad(at(x - w / 2, y, 0.1), at(x + w / 2, y, 0.1), at(x + w / 2, y + h, 0.1), at(x - w / 2, y + h, 0.1));
  if (!rich) { m.at(1.05 * trim); const e = w * 0.3; m.quad(at(x - w / 2 - e, y + h, 0.3), at(x + w / 2 + e, y + h, 0.3), at(x + w / 2 + e, y + h + e * 2, 0.3), at(x - w / 2 - e, y + h + e * 2, 0.3)); if (trim > 1) for (const i of [-1, 1]) { const c = x + i * (w / 2 + e / 2); m.at(trim).quad(at(c - e / 2, y, 0.5), at(c + e / 2, y, 0.5), at(c + e / 2, y + h, 0.5), at(c - e / 2, y + h, 0.5)); } return; }
  const e = w * 0.3;
  for (const s of [-1, 1]) { const a = x + s * (w / 2 + e / 2); m.at(1.04 * trim); slab(m, at, a - e / 2, y, a + e / 2, y + h, 0, 0.45, false); }
  m.at(1.08 * trim); slab(m, at, x - w / 2 - e, y + h, x + w / 2 + e, y + h + e, 0, 0.6); slab(m, at, x - w / 2 - e * 2, y + h + e, x + w / 2 + e * 2, y + h + e * 2, 0, 0.85);
  slab(m, at, x - w / 2 - e * 1.4, y - e, x + w / 2 + e * 1.4, y, 0, 0.7);
  m.at(0.42); slab(m, at, x - 0.09, y, x + 0.09, y + h, 0.1, 0.22, false);
  for (let k = 1; k < bars; k++) slab(m, at, x - w / 2, y + (h * k) / bars - 0.06, x + w / 2, y + (h * k) / bars + 0.06, 0.1, 0.2, false);
};
/** Straight bands, each standing further out than the one below. */
export const steps = (m: Model, at: Face, half: number, y: number, bands: readonly (readonly [high: number, out: number, tone: number])[]) => {
  for (const [h, out, tone] of bands) { m.at(tone); slab(m, at, -half - out, y, half + out, y + h, 0, out); y += h; }
};

/** Palaces are of a stone so dark that only a much paler edge shows: that is how bright theirs are. */
export const TRIM = 1.55;
const TIER = { w: 24, h: 26, d: 24 };
/** One storey of a square tower. Another, smaller, stands on its lid. */
const tier = (rich: boolean) => (m: Model) => {
  const { w, h, d } = TIER, top = h - 3.4;
  m.at(0.92).box(-w / 2, -1, -d / 2, w / 2, h, d / 2, 'b');
  for (const [at, wide] of faces(w, d)) {
    const half = wide / 2;
    if (rich) courses(m, wide - 5, top - 3, 6, 3, 0.22, 0, (x, y, z) => at(x, y + 3, z));
    for (const s of [-1, 1]) { // the corners stand out as square piers
      const a = s < 0 ? -half - 0.5 : half - 2.6, b = s < 0 ? -half + 2.6 : half + 0.5;
      if (rich) for (let k = 0; k < 5; k++) { m.at(1.12 + 0.1 * (k % 2)); slab(m, at, a, 3 + (k * (top - 3)) / 5 + 0.06, b, 3 + ((k + 1) * (top - 3)) / 5 - 0.06, 0, 0.5, false); }
      else m.at(1.15).quad(at(a, 0, 0.5), at(b, 0, 0.5), at(b, top, 0.5), at(a, top, 0.5));
    }
    if (rich) steps(m, at, half, -1, [[2.6, 1.1, 0.95], [1.4, 0.8, 1.05]]);
    for (const x of [-4.2, 4.2]) light(m, at, (x * wide) / 24, 6.5, 2, 12, rich, 3, TRIM);
    if (rich) { steps(m, at, half, top, [[0.9, 0.6, 1.2], [0.9, 1.1, 1.35], [1.6, 1.6, TRIM]]); m.at(0.9); for (let i = 0; i < 5; i++) { const x = -half + ((i + 0.5) * wide) / 5; slab(m, at, x - 0.8, top + 0.95, x + 0.8, top + 1.75, 1.1, 1.5, false); } }
  }
  if (!rich) m.at(1.45).box(-w / 2 - 1.5, top + 0.6, -d / 2 - 1.5, w / 2 + 1.5, h, d / 2 + 1.5).at(0.98).box(-w / 2 - 1, -1, -d / 2 - 1, w / 2 + 1, 2.6, d / 2 + 1, 'b');
  m.at(1.05).quad([-w / 2 - 1.6, h + 0.01, d / 2 + 1.6], [w / 2 + 1.6, h + 0.01, d / 2 + 1.6], [w / 2 + 1.6, h + 0.01, -d / 2 - 1.6], [-w / 2 - 1.6, h + 0.01, -d / 2 - 1.6]);
};

export const bare = (form: Omit<Form, 'plain'>): Form => ({ ...form, plain: 'bare' });
/** Square slates in straight courses: nobody here would lay them any other way. */
const DARK_SLATE = { ...SLATES, wide: 1.5, shows: 1.5, mix: 0.07 }, LONG = pitched(DARK_SLATE, pitchedSize(12, 24, 9));
const WIN = { w: 3.8, h: 7.4 };

/** A bay of a walk between square columns. z = 0 is the wall. */
const walk = (rail: boolean): Form => ({
  size: [14, 22, 9], stretch: [1.4, 1.5, 1.4],
  fine: (m) => {
      m.at(0.3).quad([-7, 2, 0.2], [7, 2, 0.2], [7, 18, 0.2], [-7, 18, 0.2]).at(0.96).box(-7, -1, 0, 7, 1.4, 9, 'kblr').at(1.06).box(-7, 1.4, 0, 7, 2, 9.1, 'kblr');
      m.at(1).box(-1.3, 2, 6.2, 1.3, 18, 8.8, 'tb'); for (const [y, h, o] of [[2, 1, 0.45], [3, 0.6, 0.2], [16.4, 0.7, 0.25], [17.1, 0.9, 0.6]]) m.at(1.06).box(-1.3 - o, y, 6.2 - o, 1.3 + o, y + h, 8.8 + o);
      for (const x of [-0.75, 0.75]) m.at(0.7).box(x - 0.1, 3.7, 8.8, x + 0.1, 16.3, 8.82, 'k');
      m.at(0.94).box(-7, 18, 0, 7, 19.6, 8.6, 'klr').at(1.02).box(-7, 19.6, 0, 7, 20.6, 9, 'klr').at(1.08).box(-7, 20.6, 0, 7, 22, 9.5, 'klr'); for (let i = 0; i < 9; i++) { const x = -7 + (i + 0.5) * (14 / 9); m.at(0.9).box(x - 0.4, 18.7, 8.6, x + 0.4, 19.6, 9, 'k'); }
      if (rail) for (let i = 0; i < 9; i++) { const x = -7 + (i + 0.5) * (14 / 9); if (Math.abs(x) > 1.8) m.at(1).box(x - 0.25, 2, 7.6, x + 0.25, 4.6, 8.1, 'tb'); } if (rail) for (const [a, b] of [[-7, -1.3], [1.3, 7]]) m.at(1.08).box(a, 4.6, 7.4, b, 5.1, 8.3, 'lr');
    },
    plain: (m) => { m.at(0.3).quad([-7, 2, 0.2], [7, 2, 0.2], [7, 18, 0.2], [-7, 18, 0.2]).at(1).box(-7, -1, 0, 7, 2, 9.1, 'kblr').box(-1.4, 2, 6.1, 1.4, 18, 8.9, 'tb').at(1.03).box(-7, 18, 0, 7, 22, 9.2, 'klr'); if (rail) m.at(0.95).quad([-7, 2, 8], [-1.3, 2, 8], [-1.3, 5, 8], [-7, 5, 8]).quad([1.3, 2, 8], [7, 2, 8], [7, 5, 8], [1.3, 5, 8]); },
});

export const city: Forms = {
  'slate-hip': hipped(DARK_SLATE, [30, 7.5, 36]),
  /** For a square block of a building. */
  'slate-great-hip': hipped(DARK_SLATE, [62, 13, 62]),
  /** A long low building's, and the ends of it. */
  slates: LONG.bay, 'slates-end': LONG.end,
  /** Dressed stone over a wall. The great one is for palaces, whose stones are as long as a man and more. */
  ashlar: bare({ size: [14, 18, 0.3], stretch: [1.4, 1.8, 1.5], fine: (m) => courses(m, 14, 18, 12, 4, 0.2) }),
  'ashlar-great': bare({ size: [26, 24, 0.5], stretch: [1.5, 1.75, 1.5], fine: (m) => courses(m, 26, 24, 9, 4, 0.34) }),
  /** The foot of a wall: two square steps of big stones. */
  footing: {
    size: [10, 2.8, 0.9], stretch: [1.75, 2.6, 2],
    fine: (m) => { m.at(0.94).slab(-5, -1, 0, 5, 1.9, 0.8).at(1.06).slab(-5, 1.9, 0, 5, 2.8, 0.5); m.at(0.6); for (let i = 0; i < 4; i++) m.slab(-3.79 + i * 2.5, -1, 0.8, -3.71 + i * 2.5, 1.9, 0.805); },
    plain: (m) => m.at(0.94).slab(-5, -1, 0, 5, 1.9, 0.8).at(1.06).slab(-5, 1.9, 0, 5, 2.8, 0.5),
  },
  /** A flat band that marks a floor. */
  band: { size: [10, 0.9, 0.45], stretch: [Infinity, 1.8, 2], fine: (m) => m.at(1.02).slab(-5, 0, 0, 5, 0.5, 0.28).at(1.08).slab(-5, 0.5, 0, 5, 0.9, 0.45), plain: 'bare' },
  /** The head of a wall: bands stepping out over a row of square blocks. */
  cornice: {
    size: [10, 2.4, 1.3], stretch: [1.75, 2.6, 2.6],
    fine: (m) => { m.at(0.92).slab(-5, 0, 0, 5, 0.5, 0.35).at(0.7).slab(-5, 0.5, 0, 5, 1.3, 0.4).at(1).slab(-5, 1.3, 0, 5, 1.8, 1).at(1.08).slab(-5, 1.8, 0, 5, 2.4, 1.3); for (let i = 0; i < 8; i++) { const x = -5 + (i + 0.5) * 1.25; m.at(1).slab(x - 0.33, 0.6, 0.4, x + 0.33, 1.3, 0.9); } },
    plain: (m) => m.at(0.84).slab(-5, 0, 0, 5, 1.3, 0.5).at(1.05).slab(-5, 1.3, 0, 5, 2.4, 1.2),
  },
  /** A square pier up a wall or over its corner: z = 0 is its middle. Blocks long and short by turns. */
  pier: {
    size: [3, 12, 3], stretch: [1.6, 3, 1.6],
    fine: (m) => { for (let k = 0; k < 8; k++) { const o = k % 2 ? 0.12 : 0, y = k * 1.5; m.at(1 + 0.05 * (k % 2)).box(-1.5 + o, y + 0.05, -1.5 + o, 1.5 - o, y + 1.45, 1.5 - o, 'b').at(0.62).box(-1.36, y - 0.05, -1.36, 1.36, y + 0.05, 1.36, 'tb'); } },
    plain: (m) => m.at(1).box(-1.47, 0, -1.47, 1.47, 12, 1.47, 'b'),
  },

  /** A tall narrow casement in a square stone frame. y = 0 is the underside of its sill. */
  window: {
    size: [WIN.w, WIN.h, 0.85], stretch: [1.4, 1.5, 1.4],
    fine: (m) => light(m, (x, y, z) => [x, y, z], 0, 0.55, 1.75, 5.8, true),
    plain: (m) => m.at(1.04).slab(-1.4, 0, 0, 1.4, 7.1, 0.16).at(0.26).quad([-0.875, 0.55, 0.22], [0.875, 0.55, 0.22], [0.875, 6.35, 0.22], [-0.875, 6.35, 0.22]),
  },
  /** A square-headed doorway: jambs and a stepped lintel round nothing. Put `door` in it. */
  doorway: {
    size: [7.6, 11.4, 1.3], stretch: 1.6,
    fine: (m) => { for (const s of [-1, 1]) m.at(0.98).slab(s > 0 ? 2.1 : -3, 0, 0, s > 0 ? 3 : -2.1, 8.6, 0.75).at(1.06).slab(s > 0 ? 3 : -3.6, 0, 0, s > 0 ? 3.6 : -3, 9.4, 1).at(0.92).slab(s > 0 ? 2.95 : -3.7, 0, 0, s > 0 ? 3.7 : -2.95, 1.2, 1.15); m.at(1).slab(-3, 8.6, 0, 3, 9.4, 0.85).at(1.08).slab(-3.8, 9.4, 0, 3.8, 10.1, 1.3).at(1.02).slab(-2.9, 10.1, 0, 2.9, 10.8, 1).at(1.08).slab(-1.9, 10.8, 0, 1.9, 11.4, 0.75).at(0.85).slab(-0.5, 8.3, 0, 0.5, 9.5, 1.1); },
    plain: (m) => { for (const s of [-1, 1]) m.at(1).slab(s > 0 ? 2.1 : -3.6, 0, 0, s > 0 ? 3.6 : -2.1, 9.4, 0.9); m.at(1.05).slab(-3.8, 8.7, 0, 3.8, 10.1, 1.2).slab(-2.5, 10.1, 0, 2.5, 11.3, 0.9); },
  },
  /** Two leaves, all squares. */
  door: {
    size: [4.3, 8.7, 0.4], stretch: 1.9,
    fine: (m) => { m.at(0.5).quad([-2.15, 0, 0.06], [2.15, 0, 0.06], [2.15, 8.7, 0.06], [-2.15, 8.7, 0.06]); for (const s of [-1, 1]) { const a = s < 0 ? -2.12 : 0.04, b = a + 2.08; for (const [x0, x1] of [[a, a + 0.34], [b - 0.34, b]]) m.at(0.95).slab(x0, 0, 0, x1, 8.65, 0.26); for (let k = 0; k <= 5; k++) m.at(0.98).slab(a + 0.34, k * 1.66, 0, b - 0.34, k * 1.66 + 0.35, 0.24); for (let k = 0; k < 5; k++) m.at(1.08).slab(a + 0.6, k * 1.66 + 0.6, 0, b - 0.6, k * 1.66 + 1.4, 0.2); m.at(0.3).slab(s < 0 ? -0.34 : 0.14, 3.9, 0.26, s < 0 ? -0.14 : 0.34, 4.9, 0.4); } },
    plain: (m) => m.at(0.95).quad([-2.15, 0, 0.2], [2.15, 0, 0.2], [2.15, 8.7, 0.2], [-2.15, 8.7, 0.2]),
  },
  /** An angular balcony on square brackets, with the dark of its doorway behind. y = 0 is the foot of the brackets. */
  balcony: {
    size: [11, 16, 4.6], stretch: [1.6, 1.4, 1.5],
    fine: (m) => {
      for (const x of [-4, -1.4, 1.4, 4]) for (let k = 0; k < 3; k++) m.at(0.88 + 0.05 * k).box(x - 0.45, k * 0.75, 0, x + 0.45, (k + 1) * 0.75, 1.5 + k * 1.2, 'kt');
      m.at(1.02).box(-5.3, 2.25, 0, 5.3, 2.8, 4.4, 'k').at(1.08).box(-5.5, 2.8, 0, 5.5, 3.2, 4.6, 'k');
      const rail = (at: Face, half: number) => { m.at(1.08); slab(m, at, -half, 6.1, half, 6.6, -0.5, 0.06); const n = Math.round(half * 1.5); for (let i = 0; i < n; i++) { const x = -half + ((i + 0.5) * half * 2) / n; m.at(0.98); slab(m, at, x - 0.24, 3.2, x + 0.24, 6.1, -0.4, 0, false); } };
      rail((x, y, z) => [x, y, 4.5 + z], 5.4); rail((x, y, z) => [5.4 + z, y, 2.2 - x], 2.2); rail((x, y, z) => [-5.4 - z, y, 2.2 + x], 2.2);
      for (const x of [-5.1, 5.1]) m.at(1.05).box(x - 0.45, 3.2, 3.7, x + 0.45, 7.1, 4.6, 'b');
      m.at(0.2).quad([-1.9, 3.2, 0.12], [1.9, 3.2, 0.12], [1.9, 13.6, 0.12], [-1.9, 13.6, 0.12]).at(0.42).slab(-0.1, 3.2, 0.1, 0.1, 13.6, 0.24); for (let k = 1; k < 6; k++) m.slab(-1.9, 3.2 + k * 1.73, 0.1, 1.9, 3.3 + k * 1.73, 0.2);
      for (const s of [-1, 1]) m.at(1.03).slab(s > 0 ? 1.9 : -2.7, 3.2, 0, s > 0 ? 2.7 : -1.9, 13.6, 0.6);
      m.at(1.08).slab(-3.2, 13.6, 0, 3.2, 14.4, 1.1).at(1.02).slab(-2.4, 14.4, 0, 2.4, 15.2, 0.8).at(1.08).slab(-1.5, 15.2, 0, 1.5, 16, 0.6);
    },
    plain: (m) => m.at(0.9).box(-4.4, 0.6, 0, 4.4, 2.25, 2.6, 'kt').at(1.05).box(-5.5, 2.25, 0, 5.5, 3.2, 4.6, 'k').at(0.9).box(-5.4, 3.2, 4.1, 5.4, 6.4, 4.5, 'b').box(-5.4, 3.2, 0, -5, 6.4, 4.1, 'kfb').box(5, 3.2, 0, 5.4, 6.4, 4.1, 'kfb')
      .at(1.04).slab(-2.7, 3.2, 0, 2.7, 13.6, 0.3).slab(-2.9, 13.6, 0, 2.9, 15.6, 0.8).at(0.26).quad([-1.9, 3.2, 0.36], [1.9, 3.2, 0.36], [1.9, 13.6, 0.36], [-1.9, 13.6, 0.36]),
  },
  /** Broad steps between square stone rails, for a door that stands high. Their top is level with y = the height. */
  'steps-broad': {
    size: [16, 4, 9], stretch: [3, 2.2, 2.2],
    fine: (m) => { for (let k = 0; k < 7; k++) { const y = ((k + 1) * 4) / 7, z = 9 - k * 1.1; m.at(0.96).box(-6.4, -1, 0, 6.4, y - 0.08, z, 'kblr').at(1.07).box(-6.4, y - 0.1, 0, 6.4, y, z + 0.06, 'kblr'); } for (const s of [-1, 1]) { const a = s < 0 ? -8 : 6.4; m.at(1).box(a, -1, 0, a + 1.6, 5.2, 4.4, 'kb').box(a, -1, 4.4, a + 1.6, 3.1, 9.1, 'kb').at(1.08).box(a - 0.15, 5.2, 0, a + 1.75, 5.6, 4.6, 'k').box(a - 0.15, 3.1, 4.6, a + 1.75, 3.5, 9.3); } },
    plain: (m) => { m.at(1).quad([-6.4, 0.3, 9], [6.4, 0.3, 9], [6.4, 4, 1.6], [-6.4, 4, 1.6]).quad([-6.4, 4, 1.6], [6.4, 4, 1.6], [6.4, 4, 0], [-6.4, 4, 0]).quad([-6.4, -1, 9], [6.4, -1, 9], [6.4, 0.3, 9], [-6.4, 0.3, 9]); for (const s of [-1, 1]) { const a = s < 0 ? -8 : 6.4; m.at(1.03).box(a, -1, 0, a + 1.6, 5.5, 4.5, 'kb').box(a, -1, 4.5, a + 1.6, 3.4, 9.2, 'kb'); } },
  },
  /** A wall's own rail round a flat roof, both faces, cut into squares. z = 0 is its outer face: it stands on the wall. */
  parapet: {
    size: [10, 3.6, 1.1], stretch: [1.75, 1.8, 1.8],
    fine: (m) => {
      m.at(0.94).box(-5, 0, -1, 5, 3, 0, 'bt').at(1.08).box(-5, 3, -1.15, 5, 3.6, 0.15);
      for (const s of [1, -1]) { const at: Face = s > 0 ? (x, y, z) => [x, y, z] : (x, y, z) => [-x, y, -1 - z]; for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5; m.at(0.66).quad(at(x - 1, 0.45, 0.03), at(x + 1, 0.45, 0.03), at(x + 1, 2.6, 0.03), at(x - 1, 2.6, 0.03)).at(1.03); slab(m, at, x - 0.72, 0.75, x + 0.72, 2.3, 0, 0.13, false); } }
    },
    plain: (m) => m.at(0.96).box(-5, 0, -1, 5, 3, 0.05, 'btlr').at(1.06).box(-5, 3, -1.1, 5, 3.6, 0.12),
  },
  /** A bay of a walk between square columns, the length of a wall. z = 0 is the wall. */
  colonnade: walk(true),
  /** The same without its rail, to go in by. */
  'colonnade-open': walk(false),
  /** A storey of a square tower. Stack them, each narrower, and end with `crown-tier`. Its foot goes on below the ground. */
  tier: { size: [TIER.w, TIER.h, TIER.d], stretch: [4, 2.6, 4], fine: tier(true), plain: tier(false) },
  /** The top of such a tower: three square steps and a block. */
  'crown-tier': {
    size: [24, 12, 24], stretch: [4, 3, 4],
    fine: (m) => { [[11.4, 0, 3], [8.6, 3, 6], [5.6, 6, 9]].forEach(([r, y, t], k) => { m.at(0.94 + 0.03 * k).box(-r, y, -r, r, t - 0.6, r, 'tb').at(TRIM).box(-r - 0.35, t - 0.6, -r - 0.35, r + 0.35, t, r + 0.35); for (const [at] of faces(r * 2, r * 2)) for (let i = 0; i < 5; i++) { const x = -r + ((i + 0.5) * r * 2) / 5; m.at(1); slab(m, at, x - r * 0.1, y + 0.3, x + r * 0.1, t - 0.8, 0, 0.2, false); } }); m.at(1).box(-2.4, 9, -2.4, 2.4, 11.4, 2.4, 'tb').at(1.1).box(-2.8, 11.4, -2.8, 2.8, 12, 2.8); },
    plain: (m) => { for (const [r, y, t] of [[11.5, 0, 3], [8.7, 3, 6], [5.7, 6, 9], [2.6, 9, 12]]) m.at(1).box(-r, y, -r, r, t - 0.6, r, 'tb').at(TRIM).box(-r - 0.2, t - 0.6, -r - 0.2, r + 0.2, t, r + 0.2, 'b'); },
  },
  /** A square chimney under a flat stone on four blocks. */
  chimney: {
    size: [3.6, 10, 3.6], stretch: [1.7, 2.5, 1.7],
    fine: (m) => { for (let k = 0; k < 6; k++) m.at(0.96 + 0.06 * (k % 2)).box(-1.5, k * 1.3 + 0.04, -1.5, 1.5, k * 1.3 + 1.26, 1.5, 'tb'); m.at(0.6).box(-1.42, 0, -1.42, 1.42, 7.8, 1.42, 'tb').at(1.05).box(-1.8, 7.8, -1.8, 1.8, 8.3, 1.8).at(0.25).box(-1.1, 8.3, -1.1, 1.1, 9.4, 1.1, 'tb').at(1); for (const x of [-1.25, 1.25]) for (const z of [-1.25, 1.25]) m.box(x - 0.3, 8.3, z - 0.3, x + 0.3, 9.4, z + 0.3, 'tb'); m.at(1.08).box(-1.75, 9.4, -1.75, 1.75, 10, 1.75); },
    plain: (m) => m.at(0.98).box(-1.5, 0, -1.5, 1.5, 8.3, 1.5, 'b').at(0.5).box(-1.3, 8.3, -1.3, 1.3, 9.4, 1.3, 'tb').at(1.06).box(-1.75, 9.4, -1.75, 1.75, 10, 1.75),
  },
  /** A stone shed on a flat roof, over the head of the stairs. */
  'stair-tier': {
    size: [9, 9, 11], stretch: 1.4,
    fine: (m) => { m.at(0.97).box(-4.5, 0, -5.5, 4.5, 8.2, 5.5, 'tb').at(1.08).box(-4.9, 8.2, -5.9, 4.9, 9, 5.9).at(0.9).box(-4.7, 7.7, -5.7, 4.7, 8.2, 5.7, 't').at(0.3).quad([-1.6, 0, 5.55], [1.6, 0, 5.55], [1.6, 6.6, 5.55], [-1.6, 6.6, 5.55]); for (const s of [-1, 1]) m.at(1.05).box(s > 0 ? 1.6 : -2.2, 0, 5.5, s > 0 ? 2.2 : -1.6, 6.6, 5.8, 'kb'); m.box(-2.5, 6.6, 5.5, 2.5, 7.2, 5.95, 'k'); for (const z of [-3, 0, 3]) for (const s of [-1, 1]) { const at: Face = (x, y, q) => [s * (4.5 + q), y, z - s * x]; light(m, at, 0, 3, 1, 2.6, true); } },
    plain: (m) => m.at(0.97).box(-4.5, 0, -5.5, 4.5, 8.2, 5.5, 'tb').at(1.06).box(-4.9, 8.2, -5.9, 4.9, 9, 5.9).at(0.3).quad([-1.6, 0, 5.6], [1.6, 0, 5.6], [1.6, 6.6, 5.6], [-1.6, 6.6, 5.6]),
  },
  /** A shop's front: one wide square opening with a counter, and no wares put out. */
  shopfront: {
    size: [10, 8.6, 1.1], stretch: 1.35,
    fine: (m) => { m.at(0.22).quad([-4.2, 2.6, 0.12], [4.2, 2.6, 0.12], [4.2, 7.3, 0.12], [-4.2, 7.3, 0.12]).at(0.98).slab(-4.6, 0, 0, 4.6, 2.2, 0.5).at(1.08).slab(-4.9, 2.2, 0, 4.9, 2.7, 1.1).slab(-5, 7.3, 0, 5, 8, 0.8).slab(-3.6, 8, 0, 3.6, 8.6, 0.55); for (const x of [-4.4, -1.47, 1.47, 4.4]) m.at(1.02).slab(x - 0.25, 2.7, 0, x + 0.25, 7.3, 0.5); m.at(0.42); for (const y of [4.2, 5.75]) m.slab(-4.2, y, 0.12, 4.2, y + 0.12, 0.25); for (const x of [-3.4, 0, 3.4]) m.at(0.85).slab(x - 0.7, 0.5, 0.5, x + 0.7, 1.7, 0.6); },
    plain: (m) => m.at(1).slab(-4.7, 0, 0, 4.7, 2.6, 0.7).at(1.06).slab(-5, 7.3, 0, 5, 8.5, 0.7).at(1).slab(-4.65, 2.6, 0, 4.65, 7.3, 0.16).at(0.28).quad([-4.2, 2.6, 0.22], [4.2, 2.6, 0.22], [4.2, 7.3, 0.22], [-4.2, 7.3, 0.22]),
  },
  /** The small sign that is all a shop here allows itself, flat on the wall. */
  plaque: { size: [3, 1.5, 0.25], stretch: 1.4, plain: 'bare', fine: (m) => { m.at(0.6).slab(-1.5, 0, 0, 1.5, 1.5, 0.12).at(1.2); for (const [a, y, b, t] of [[-1.5, 0, 1.5, 0.12], [-1.5, 1.38, 1.5, 1.5], [-1.5, 0.12, -1.38, 1.38], [1.38, 0.12, 1.5, 1.38], [-0.9, 0.45, 0.9, 0.58], [-0.9, 0.9, 0.9, 1.03]]) m.slab(a, y, 0.12, b, t, 0.24); } },
  /** A bed of clipped green, as square as a table, in its stone kerb. */
  'square-bed': {
    size: [14, 2.4, 14], stretch: [2, 1.5, 2],
    fine: (m) => { m.at(0.92).box(-7, 0, -7, 7, 1.9, 7, 'b'); for (const [x0, z0, x1, z1] of [[-7, -7, 7, -5.4], [-7, 5.4, 7, 7], [-7, -5.4, -5.4, 5.4], [5.4, -5.4, 7, 5.4]]) m.at(1.12).box(x0, 1.9, z0, x1, 2.4, z1, 'b'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i - 1) * 3.4, z = (j - 1) * 3.4; m.at(0.95 + 0.28 * ((i + j) % 2)).box(x - 1.3, 1.9, z - 1.3, x + 1.3, 2.3, z + 1.3, 'b'); } },
    plain: (m) => m.at(1).box(-7, 0, -7, 7, 2.1, 7, 'b'),
  },
  /** A tree cut to a cube. Its stem is the town's own `trunk`. */
  'square-tree': {
    size: [8, 8, 8], stretch: 1.8,
    fine: (m) => { for (let k = 0; k < 4; k++) { const r = 3.85 + 0.15 * (k % 2); m.at(0.78 + 0.14 * k).box(-r, k * 2, -r, r, k * 2 + 2, r, k ? 'b' : ''); } for (const [at] of faces(8, 8)) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = -3.9 + i * 1.56, y = j * 1.55 + 0.1, z = -0.05 + 0.2 * chance(i, j); m.at(0.75 + 0.1 * j + 0.15 * chance(j, i)).quad(at(x, y, z + 0.1), at(x + 1.56, y, z + 0.1), at(x + 1.56, y + 1.55, z), at(x, y + 1.55, z)); } },
    plain: (m) => m.at(0.9).box(-4, 0, -4, 4, 4, 4, 't').at(1.14).box(-4, 4, -4, 4, 8, 4, 'b'),
  },
};
