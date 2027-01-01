// Parts for the other inns of the Two Rivers, for a house that is not finished yet, and for one that nobody has kept.
import type { Form, Forms } from '../format';
import { chance, Model, type V } from '../model';
import { PANTILE, pitched } from '../roofs';

/** Adds a shape that leans: `kx` along the wall and `kz` out of it, for each foot of height. */
function leaning(m: Model, kx: number, kz: number, build: (u: Model) => void) {
  const u = new Model(); build(u);
  for (let i = 0; i < u.pos.length; i += 9) { const p = (k: number): V => { const [x, y, z] = u.pos.slice(i + k, i + k + 3); return [x + kx * y, y, z + kz * y]; }; m.at(u.shade[i / 3]).tri(p(0), p(3), p(6)); }
}
const LEAN = 0.2, BAY = 12, TALL = 9;
/** A bay of the old sickhouse's walls: boards on posts, both faces, some of them gone. */
function oldWall(kx: number, kz: number, kind: 'window' | 'door' | 'torn'): Form {
  const open = kind === 'window' ? [-1.7, 3, 1.7, 7] : kind === 'door' ? [-2.1, 0, 2.1, 7] : null, h = BAY / 2;
  return {
    size: [BAY + 2 * Math.abs(kx) * TALL, TALL, 1.6 + 2 * Math.abs(kz) * TALL], stretch: 1.25,
    fine: (m) => leaning(m, kx, kz, (u) => {
      for (const x of [-h + 0.25, h - 0.25]) u.at(0.7).box(x - 0.25, -1, -0.4, x + 0.25, TALL, 0.4, 'b');
      u.at(0.66).box(-h, kind === 'torn' ? TALL * 0.55 : TALL - 0.5, -0.35, kind === 'torn' ? -h * 0.1 : h, kind === 'torn' ? TALL * 0.55 + 0.4 : TALL, 0.35);
      for (let k = 0; k < 10; k++) {
        const y = k * 0.9, cut = kind === 'torn' ? Math.max(0, (k - 3.5) * 1.7) + 2 * chance(k, 61) : 0, gone = chance(k, kind === 'window' ? 62 : 63) < 0.12;
        if (gone && k > 1) continue;
        const spans: [number, number][] = open && y + 0.9 > open[1] && y < open[3] ? [[-h, open[0]], [open[2], h]] : [[-h, h - cut]];
        for (const [a, b] of spans) if (b - a > 0.6) u.at(0.84 + 0.3 * chance(k, a + 64)).box(a, y, -0.3, b - 0.1 * chance(k, 65), y + 0.84, 0.3 + 0.1 * chance(k, 66), k ? 'b' : '');
      }
      if (open) { for (const x of [open[0], open[2]]) u.at(0.62).box(x - 0.2, open[1], -0.45, x + 0.2, open[3], 0.5); u.at(0.62).box(open[0] - 0.2, open[3], -0.45, open[2] + 0.2, open[3] + 0.4, 0.5); }
      if (kind === 'window') u.at(0.18).box(open![0], open![1], -0.1, open![2], open![3], 0.02, 'lrtb').at(0.9).box(1.9, 2.8, 0.45, 3.3, 7.1, 0.6); // one shutter left
    }),
    plain: (m) => leaning(m, kx, kz, (u) => {
      if (kind === 'torn') { u.at(0.7).box(h - 0.5, -1, -0.4, h, TALL, 0.4, 'b'); for (const [a, k] of [[-1, 4], [3.6, 5], [5.4, 7], [7.2, 9]]) { const to = k === 4 ? 3.6 : k === 5 ? 5.4 : k === 7 ? 7.2 : TALL; u.at(0.96).box(-h, a, -0.3, Math.max(-h + 0.5, h - Math.max(0, (k - 3.5) * 1.7) - (k > 4 ? 1 : 0)), to, 0.35, 'b'); } return; }
      u.at(0.9).box(-h, -1, -0.35, open![0], TALL, 0.38, 'b').box(open![2], -1, -0.35, h, TALL, 0.38, 'b').box(open![0], open![3], -0.3, open![2], TALL, 0.38, 'lr'); if (open![1]) u.box(open![0], -1, -0.3, open![2], open![1], 0.38, 'lr').at(0.18).box(open![0], open![1], -0.1, open![2], open![3], 0.02, 'lrtb');
    }),
  };
}

const RW = 10, RH = 20, RD = 29;
/** A bay of roof that waits for its thatch: rafters, a collar to each pair, and battens. It fits where `thatch` would go. */
function rafters(m: Model, rich: boolean) {
  const n = rich ? 4 : 2;
  for (let i = 0; i < n; i++) { const x = -RW / 2 + ((i + 0.5) * RW) / n; for (const s of [-1, 1]) m.at(1).beam([x, 0, (s * RD) / 2], [x, RH, 0], rich ? 0.6 : 0.8, rich ? 0.42 : 0.6, false); m.at(0.8).beam([x, RH * 0.55, -RD * 0.225], [x, RH * 0.55, RD * 0.225], 0.5, 0.35, false); }
  for (const s of [-1, 1]) for (let k = 0; k < (rich ? 12 : 2); k++) { const t = (k + 0.5) / (rich ? 12 : 2); m.at(1.12).beam([-RW / 2, RH * (1 - t) + 0.35, s * ((RD / 2) * t + 0.25)], [RW / 2, RH * (1 - t) + 0.35, s * ((RD / 2) * t + 0.25)], rich ? 0.16 : 0.3, rich ? 0.3 : 0.5, false); }
  m.at(0.95).beam([-RW / 2, RH, 0], [RW / 2, RH, 0], 0.8, 0.45, rich);
}

/** Letters of straight strokes, each in a box 1 wide and 1.5 high. */
const STROKES: Record<string, number[][]> = {
  T: [[0, 1.5, 1, 1.5], [0.5, 1.5, 0.5, 0]], H: [[0.05, 0, 0.05, 1.5], [0.95, 0, 0.95, 1.5], [0.05, 0.75, 0.95, 0.75]], E: [[0.1, 0, 0.1, 1.5], [0.1, 1.5, 0.95, 1.5], [0.1, 0.78, 0.8, 0.78], [0.1, 0, 0.95, 0]],
  A: [[0, 0, 0.5, 1.5], [0.5, 1.5, 1, 0], [0.2, 0.55, 0.8, 0.55]], R: [[0.1, 0, 0.1, 1.5], [0.1, 1.5, 0.75, 1.5], [0.75, 1.5, 0.95, 1.15], [0.95, 1.15, 0.75, 0.8], [0.75, 0.8, 0.1, 0.8], [0.45, 0.8, 0.95, 0]],
  C: [[0.95, 1.3, 0.7, 1.5], [0.7, 1.5, 0.3, 1.5], [0.3, 1.5, 0.05, 1.15], [0.05, 1.15, 0.05, 0.35], [0.05, 0.35, 0.3, 0], [0.3, 0, 0.7, 0], [0.7, 0, 0.95, 0.2]], S: [[0.95, 1.3, 0.7, 1.5], [0.7, 1.5, 0.3, 1.5], [0.3, 1.5, 0.08, 1.2], [0.08, 1.2, 0.25, 0.85], [0.25, 0.85, 0.75, 0.68], [0.75, 0.68, 0.94, 0.35], [0.94, 0.35, 0.7, 0], [0.7, 0, 0.3, 0], [0.3, 0, 0.05, 0.2]],
};
function letters(m: Model, text: string, wide: number, high: number) {
  const k = high / 1.5, step = wide / text.length, w = Math.min(step * 0.72, k);
  [...text].forEach((c, i) => { for (const [x0, y0, x1, y1] of STROKES[c] ?? []) { const ox = -wide / 2 + i * step + (step - w) / 2; m.at(1).beam([ox + x0 * w, y0 * k + 0.12, 0.1], [ox + x1 * w, y1 * k + 0.12, 0.1], 0.26, 0.2); } });
}
/** Both faces of a flat shape, in x and y, `z` out. */
const goose = (m: Model, rich: boolean) => {
  const n = rich ? 9 : 5;
  m.at(1).lathe([[0, 0.55], [0.55, 0.75], [0.72, 1.1], [0.5, 1.5], [0, 1.62]], n, [0.75, 0.95, 1.05, 1.1]);
  if (rich) for (const s of [-1, 1]) m.at(0.55).beam([s * 0.22, 0, 0.1], [s * 0.22, 0.7, 0], 0.13, 0.13, false);
  if (!rich) m.at(0.55).beam([0, 0, 0.1], [0, 0.7, 0], 0.13, 0.5, false);
  const neck: V[] = [[0, 1.3, 0.45], [0, 1.9, 0.78], [0, 2.5, 0.72], [0, 2.75, 0.95]]; for (let i = 1; i < 4; i++) m.at(1.02).beam(neck[i - 1], neck[i], i > 2 ? 0.34 : 0.28, 0.27, rich);
  m.at(0.6).beam([0, 2.7, 1.05], [0, 2.62, 1.4], 0.16, 0.18).at(0.95).beam([0, 1.25, -0.4], [0, 1.5, -1.15], 0.28, 0.6);
};

const POND = 23;
/** The wall round a spring, low and old, with worn cuts where the water spills over. */
function ring(m: Model, rich: boolean) {
  const n = rich ? 44 : 14;
  for (let i = 0; i < n; i++) {
    const cut = rich ? i % 22 === 4 : false, a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, j = rich ? 0.35 * (chance(i, 71) - 0.5) : 0, h = cut ? 0.7 : 2.4 + j, p = (t: number, r: number, y: number): V => [r * Math.cos(t), y, -r * Math.sin(t)], R = POND, r = POND - 2.2;
    m.at(0.9 + 0.2 * (rich ? chance(i, 72) : 0.5));
    m.quad(p(a, R, -2), p(b, R, -2), p(b, R, h), p(a, R, h)).quad(p(b, r, -1), p(a, r, -1), p(a, r, h), p(b, r, h)).at(1.1).quad(p(a, R, h), p(b, R, h), p(b, r, h), p(a, r, h));
    if (!rich) continue;
    m.at(0.7).quad(p(a, r, -1), p(a, R, -2), p(a, R, h), p(a, r, h)).quad(p(b, R, -2), p(b, r, -1), p(b, r, h), p(b, R, h));
    for (let k = 0; k < 3 && !cut; k++) { const y = -0.1 + k * 0.82, u = a + 0.008 + (k % 2) * 0.03, v = b - 0.008 - (k % 2) * 0.02; m.at(0.85 + 0.3 * chance(i, k + 73)).quad(p(u, R + 0.18, y), p(v, R + 0.18, y), p(v, R + 0.14, y + 0.7), p(u, R + 0.14, y + 0.7)).at(1.15).quad(p(u, R + 0.14, y + 0.7), p(v, R + 0.14, y + 0.7), p(v, R, y + 0.72), p(u, R, y + 0.72)); }
  }
}

const broad = pitched(PANTILE, [14, 27, 48]);

export const laterParts: Forms = {
  'tiles-broad': broad.bay, 'tiles-broad-end': broad.end,
  'sick-window': oldWall(LEAN, 0, 'window'), 'sick-door': oldWall(LEAN, 0, 'door'), 'sick-torn': oldWall(LEAN, 0, 'torn'),
  'sick-back': oldWall(-LEAN, 0, 'window'), 'sick-back-torn': oldWall(-LEAN, 0, 'torn'), 'sick-back-door': oldWall(-LEAN, 0, 'door'),
  'sick-end': oldWall(0, LEAN, 'torn'), 'sick-end-in': oldWall(0, -LEAN, 'window'),
  /** Old thatch that has sunk between its rafters, leaning as its walls do. */
  'sick-thatch': {
    size: [18, 14, 30], stretch: 1.3,
    fine: (m) => {
      const N = 6, K = 6, sag = (x: number, t: number) => -1.5 * Math.cos((x / 12) * Math.PI) * Math.sin(Math.min(1, t * 1.1) * Math.PI) - 0.9 * Math.cos((x / 12) * Math.PI), on = (x: number, t: number, s: number, o: number): V => { const y = 11.2 * (1 - t) + sag(x, t) + o; return [s * x + LEAN * y, y, s * 14 * t]; };
      for (const s of [1, -1]) for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
        const a = -6 + i * 2, b = a + 2, t0 = k / K, t1 = (k + 1) / K, e = (j: number) => (k === K - 1 ? 0.07 * chance(j, 75 + s) : 0); // a ragged edge
        m.at(0.82 + 0.3 * chance(i * 3 + s, k + 76)).quad(on(a, t1 + e(i), s, 0.7), on(b, t1 + e(i + 1), s, 0.7), on(b, t0, s, 0.6), on(a, t0, s, 0.6));
        m.at(0.5).quad(on(a, t0, s, -0.3), on(b, t0, s, -0.3), on(b, t1 + e(i + 1), s, -0.2), on(a, t1 + e(i), s, -0.2));
        if (k === K - 1) m.at(0.6).quad(on(a, 1 + e(i), s, -0.2), on(b, 1 + e(i + 1), s, -0.2), on(b, 1 + e(i + 1), s, 0.7), on(a, 1 + e(i), s, 0.7));
        for (const [x, f] of [[-6, 1], [6, -1]] as const) if (i === 0) { const q = [on(x, t0, s, -0.3), on(x, t1, s, -0.2), on(x, t1, s, 0.7), on(x, t0, s, 0.6)]; m.at(0.62); if (f > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
      }
    },
    plain: (m) => { const on = (x: number, t: number, s: number, o: number): V => { const y = 11.2 * (1 - t) - (Math.abs(x) < 1 ? 1.1 : 0) + o; return [s * x + LEAN * y, y, s * 14 * t]; }; for (const s of [1, -1]) for (const [a, b] of [[-6, 0], [0, 6]]) m.at(0.96).quad(on(a, 1.03, s, 0.7), on(b, 1.03, s, 0.7), on(b, 0, s, 0.6), on(a, 0, s, 0.6)).at(0.5).quad(on(a, 0, s, -0.3), on(b, 0, s, -0.3), on(b, 1.03, s, -0.2), on(a, 1.03, s, -0.2)).at(0.6).quad(on(a, 1.03, s, -0.2), on(b, 1.03, s, -0.2), on(b, 1.03, s, 0.7), on(a, 1.03, s, 0.7)); },
  },
  /** What is left of a roof over an open room: a few rafters, some of them fallen in. */
  'sick-rafters': {
    size: [18, 13, 30], stretch: 1.3,
    fine: (m) => { for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8, whole = chance(i, 78); for (const s of [-1, 1]) { if (chance(i, 79 + s) < 0.35) { m.at(0.8).beam([x + 0.6, -7, s * (4 + 5 * chance(i, 80))], [x + 2.4, 0.5 + 3 * whole, s * 13.2], 0.4, 0.34); continue; } const t = whole > 0.3 ? 1 : 0.6; m.at(0.85 + 0.2 * chance(i, 81)).beam([x, 0, s * 13.6], [x + LEAN * 11 * t, 11 * t, s * 13.6 * (1 - t)], 0.42, 0.34); } } m.at(0.9).beam([-6, 10.4, 0], [7.6, 11.6, 0], 0.55, 0.4); for (const s of [-1, 1]) m.at(0.8).beam([-5, 4, s * 8.8], [4, 4.4, s * 8.6], 0.16, 0.3); },
    plain: (m) => { for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8, whole = chance(i, 78); for (const s of [-1, 1]) { if (chance(i, 79 + s) < 0.35) m.at(0.85).beam([x + 0.6, -7, s * (4 + 5 * chance(i, 80))], [x + 2.4, 0.5 + 3 * whole, s * 13.2], 0.4, 0.34, false); else if (i % 2 === 0) m.at(0.92).beam([x, 0, s * 13.6], [x + LEAN * 11, 11, 0], 0.5, 0.4, false); } } m.at(0.9).beam([-6, 10.4, 0], [7.6, 11.6, 0], 0.55, 0.4, false); },
  },
  /** Creepers that have gone over a roof: a net of leaves with a few gaps. It lies on the slope towards +z of `sick-thatch`. */
  'vine-net': {
    size: [18, 14, 16], stretch: 1.3, plain: 'bare', keep: 3,
    fine: (m) => { for (let k = 0; k < 11; k++) for (let i = 0; i < 9; i++) { if (chance(i, k + 82) < 0.16) continue; const t = 1.06 - k / 10.4, x = -6 + (i + (k % 2 ? 0.7 : 0.3)) * 1.35, lift = 1 + 0.45 * chance(i, k + 83), at = (u: number, v: number, o: number): V => { const q = t - v / 14, y = 11.2 * (1 - q) - 0.9 * Math.cos((x / 12) * Math.PI) - 1.3 * Math.cos((x / 12) * Math.PI) * Math.sin(Math.max(0, Math.min(1, q)) * Math.PI) + lift + o; return [x + u + LEAN * y, y, 14 * q + o]; }; m.at(0.8 + 0.4 * chance(i, k + 84)).quad(at(-0.95, 0.2, -0.25), at(-0.35, -0.9, 0.15), at(0.4, -0.9, 0.15), at(0.95, 0.2, -0.25)).quad(at(-0.95, 0.2, -0.25), at(0.95, 0.2, -0.25), at(0.5, 1.1, -0.35), at(-0.5, 1.1, -0.35)); } },
  },
  'bare-roof': { size: [RW, RH, RD], stretch: [1.7, 2.2, 2.3], fine: (m) => rafters(m, true), plain: (m) => rafters(m, false) },
  'bare-roof-end': { size: [RW, RH, RD], stretch: [1.7, 2.2, 2.3], fine: (m) => rafters(m, true), plain: (m) => rafters(m, false) },
  /** Poles lashed together against a wall, with boards to stand on at three heights. */
  scaffold: {
    size: [14, 30, 6], stretch: [1.3, 1.4, 1.2],
    fine: (m) => { for (const x of [-6.3, 0, 6.3]) for (const z of [1, 5]) m.at(0.95).beam([x, 0, z], [x + 0.2 * chance(x + 9, z), 29.6, z], 0.3, 0.3); for (const y of [9, 18, 27]) { for (const z of [1, 5]) m.at(0.85).beam([-7, y - 0.3, z], [7, y - 0.3, z], 0.26, 0.26); for (const x of [-6.3, 0, 6.3]) m.at(0.8).beam([x, y - 0.1, 0.1], [x, y - 0.1, 5.8], 0.24, 0.24); for (let i = 0; i < 4; i++) m.at(1 + 0.2 * chance(i, y)).box(-6.9 + chance(i, 3), y, 1 + i * 1.02, 6.9 - chance(i, 4), y + 0.16, 1.95 + i * 1.02); } for (const [a, b] of [[0, 9], [9, 18], [18, 27]]) { for (const z of [2.2, 3.5]) m.at(1.1).beam([-5 + b / 9, a, z], [-3.4 + b / 9, b + 2.5, z], 0.2, 0.16); for (let k = 1; k < 9; k++) { const t = k / 9; m.at(1).beam([-5 + b / 9 + 1.6 * t, a + (b + 2.5 - a) * t, 2.2], [-5 + b / 9 + 1.6 * t, a + (b + 2.5 - a) * t, 3.5], 0.13, 0.13, false); } } m.at(0.85).beam([-6.3, 0.5, 5.1], [0, 17, 5.1], 0.24, 0.24).beam([6.3, 9, 5.1], [0, 27, 5.1], 0.24, 0.24); },
    plain: (m) => { for (const x of [-6.3, 0, 6.3]) for (const z of [1, 5]) m.at(0.95).beam([x, 0, z], [x, 29.6, z], 0.34, 0.34, false); for (const y of [9, 18, 27]) m.at(1).box(-6.9, y - 0.3, 1, 6.9, y + 0.16, 5.1); },
  },
  /** Reed in bundles, ready for the thatcher. */
  'reed-stack': {
    size: [9, 4.4, 7.4], stretch: 1.25,
    fine: (m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const x = -4.4 + (i + 0.5 + j / 2) * 1.47, y = 0.65 + j * 1.02, d = 3.3 + 0.3 * chance(i, j); for (const [a, b, r] of [[-d, d, 1.02]] as const) m.at(0.88 + 0.24 * chance(i, j + 5)).beam([x, y, a], [x, y, b], r, 1.35).beam([x, y, a + 0.05], [x, y, b - 0.05], 1.28, 0.8); for (const z of [-1.8, 1.8]) m.at(0.5).box(x - 0.7, y - 0.55, z - 0.1, x + 0.7, y + 0.67, z + 0.1, 'b'); } },
    plain: (m) => { for (let j = 0; j < 4; j++) m.at(0.98).box(-4.4 + j * 0.74, j * 1.02, -3.35, 4.4 - j * 0.74, j * 1.02 + 1.1, 3.35, 'b'); },
  },
  /** A rail between two posts of a porch, with balusters. */
  'porch-rail': { size: [8, 3.3, 0.4], stretch: [1.5, 1.2, 1.3], fine: (m) => { m.at(1.05).box(-4, 2.95, -0.2, 4, 3.3, 0.2).at(0.9).box(-4, 0.4, -0.13, 4, 0.65, 0.13); for (let i = 0; i < 11; i++) m.at(0.92 + 0.12 * chance(i, 2)).box(-3.72 + i * 0.744 - 0.1, 0.65, -0.1, -3.72 + i * 0.744 + 0.1, 2.95, 0.1, 'tb'); }, plain: (m) => { m.at(1.05).box(-4, 2.95, -0.2, 4, 3.3, 0.2).at(0.9).box(-4, 0.4, -0.13, 4, 0.65, 0.13); for (let i = 0; i < 4; i++) m.at(0.92).box(-3.4 + i * 2.27 - 0.17, 0.65, -0.1, -3.4 + i * 2.27 + 0.17, 2.95, 0.1, 'tblr'); } },
  'pond-wall': { size: [46.6, 2.8, 46.6], stretch: [3, 1.3, 3], fine: (m) => ring(m, true), plain: (m) => ring(m, false) },
  'beast-goose': { size: [1.4, 2.95, 2.7], stretch: 1.3, fine: (m) => goose(m, true), plain: (m) => goose(m, false) },

  /** The name of the new inn, in large letters. */
  'archers-name': { size: [22, 2.6, 0.24], stretch: 1.3, keep: 0.6, fine: (m) => letters(m, 'THE ARCHERS', 21.6, 2.3), plain: (m) => { for (let i = 0; i < 11; i++) if (i !== 3) m.at(1).quad([-10.6 + i * 1.964, 0.1, 0.12], [-9.3 + i * 1.964, 0.1, 0.12], [-9.3 + i * 1.964, 2.5, 0.12], [-10.6 + i * 1.964, 2.5, 0.12]); } },
  'name-board': { size: [25, 4, 0.5], stretch: 1.3, fine: (m) => { for (let i = 0; i < 4; i++) m.at(0.95 + 0.1 * chance(i, 3)).slab(-12.2, 0.3 + i * 0.85, 0, 12.2, 1.1 + i * 0.85, 0.25); m.at(0.6).slab(-12.5, 0, 0, 12.5, 0.3, 0.45).slab(-12.5, 3.7, 0, 12.5, 4, 0.45).slab(-12.5, 0.3, 0, -12.2, 3.7, 0.45).slab(12.2, 0.3, 0, 12.5, 3.7, 0.45); }, plain: (m) => m.at(0.92).slab(-12.5, 0, 0, 12.5, 4, 0.3) },
  /** For the signs of three inns. */
  'emblem-boar': {
    size: [2.5, 1.7, 0.16], stretch: 1.2,
    fine: (m) => m.at(1).plate([[-1.05, 0.75], [-0.6, 0.5], [0.35, 0.5], [0.75, 0.75], [0.7, 1.35], [0.2, 1.65], [-0.5, 1.5], [-1, 1.2]], 0, 0.11).plate([[0.55, 0.7], [1.2, 0.5], [1.25, 0.72], [0.95, 1.25], [0.6, 1.4]], 0.02, 0.13).plate([[-0.95, 0.05], [-0.7, 0.05], [-0.55, 0.65], [-0.9, 0.75]], 0, 0.1).plate([[-0.45, 0.05], [-0.22, 0.05], [-0.15, 0.6], [-0.45, 0.6]], 0, 0.08).plate([[0.2, 0.05], [0.42, 0.05], [0.5, 0.6], [0.15, 0.6]], 0, 0.1).plate([[0.6, 0.05], [0.8, 0.05], [0.8, 0.8], [0.5, 0.7]], 0, 0.08).at(0.45).plate([[0.92, 0.98], [1, 0.98], [1, 1.06], [0.92, 1.06]], 0.13, 0.15).at(1.3).plate([[1.05, 0.68], [1.15, 0.66], [1.2, 0.95]], 0.13, 0.16).at(0.85).plate([[0.55, 1.3], [0.78, 1.25], [0.62, 1.68]], 0.11, 0.14),
    plain: (m) => m.at(0.98).plate([[-1.05, 0.5], [0.4, 0.5], [1.22, 0.55], [0.95, 1.3], [0.2, 1.65], [-1, 1.25]], 0, 0.11).plate([[-0.95, 0.05], [-0.3, 0.05], [-0.3, 0.6], [-0.95, 0.6]], 0, 0.09).plate([[0.2, 0.05], [0.8, 0.05], [0.7, 0.6], [0.2, 0.6]], 0, 0.09),
  },
  'emblem-goose': {
    size: [2.4, 2.1, 0.15], stretch: 1.2,
    fine: (m) => m.at(1).plate([[-1.1, 1], [-0.7, 0.55], [0, 0.45], [0.35, 0.75], [0.3, 1.05], [-0.3, 1.2]], 0, 0.11).plate([[0.05, 0.75], [0.35, 0.7], [0.45, 1.6], [0.15, 1.7]], 0, 0.12).plate([[0.12, 1.6], [0.45, 1.5], [0.62, 1.75], [0.45, 2], [0.18, 1.95]], 0, 0.13).at(0.85).plate([[-0.85, 0.95], [-0.5, 0.65], [0, 0.7], [-0.2, 1.05]], 0.11, 0.13).at(0.55).plate([[-0.4, 0.05], [-0.1, 0.05], [-0.25, 0.5], [-0.35, 0.5]], 0, 0.08).plate([[0.5, 1.68], [0.85, 1.66], [0.55, 1.82]], 0, 0.12).plate([[0.36, 1.8], [0.43, 1.8], [0.43, 1.87], [0.36, 1.87]], 0.13, 0.14),
    plain: (m) => m.at(0.96).plate([[-1.1, 1], [-0.7, 0.55], [0, 0.45], [0.35, 0.75], [0.3, 1.1], [-0.3, 1.2]], 0, 0.11).plate([[0.05, 0.75], [0.35, 0.7], [0.6, 1.75], [0.4, 2], [0.15, 1.9]], 0, 0.12),
  },
  'emblem-pipe': { size: [2.4, 1.8, 0.15], stretch: 1.2, fine: (m) => m.at(1).beam([0.62, 1.68, 0.08], [1, 0.95, 0.08], 0.08, 0.08).plate([[0.88, 0.55], [1.18, 0.55], [1.22, 1], [0.86, 1]], 0, 0.14).at(1.35).plate([[0.96, 1.15], [1.08, 1.2], [1, 1.4]], 0, 0.06), plain: (m) => m.at(1).beam([0.62, 1.68, 0.08], [1, 0.95, 0.08], 0.09, 0.09, false).plate([[0.88, 0.55], [1.18, 0.55], [1.22, 1], [0.86, 1]], 0, 0.14) },
};
