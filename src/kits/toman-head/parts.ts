// What gives Toman Head its look: stepped gables that hold the slates down against the sea wind, small deep windows
// under long lintels, stoops, flat clay roofs inland. The books give the dark stone, the slate, the flat roofs, the
// stoops and the garden walls; docs/KITS.md says how the rest was chosen.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { SLATES, pitched, pitchedSize } from '../roofs';
import { parts as andor } from '../andor/parts';
import { parts as coast } from '../altaran/parts';
import { parts as domani } from '../domani/parts';
import { mine as shienar } from '../shienar/parts';
import { parts as tear } from '../tear/parts';
import { parts as west } from '../two-rivers/parts';
import { emblems } from './emblems';
import { parts as arafel } from '../arafellin/parts';
import { manyHorses } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { harbour } from '../ships/harbour';
import { ships } from '../ships/hulls';
import { rooms } from './rooms';

const slates = pitched(SLATES, pitchedSize(8, 30, 16.5));
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

export const CROW = { run: 18, drop: 17.5, up: 0.5, z: 0.25 };
/** Half of a stepped gable, from the ridge at x = 0 down to the eaves at x = ±run. */
function crow(m: Model, s: number, rich: boolean) {
  const n = 8, { run, drop, up } = CROW, line = (x: number) => drop * (1 - x / run), B = -1.05, F = 1.05;
  for (let k = 0; k < n; k++) {
    const a = (k * run) / n, b = ((k + 1) * run) / n, x0 = s > 0 ? a : -b, x1 = s > 0 ? b : -a, top = line(a) + up, low = line(b) - 1.3;
    m.at(0.95 + 0.1 * chance(k, 3)).box(x0, low, B, x1, top - (rich ? 0.35 : 0), F, s > 0 ? (rich ? 'lbt' : 'lb') : rich ? 'rbt' : 'rb');
    if (rich) m.at(1.2).box(x0 - (s < 0 ? 0.15 : 0), top - 0.35, B - 0.12, x1 + (s > 0 ? 0.15 : 0), top, F + 0.12);
  }
}
/** A bay of high dry wall with slabs along its top, good to climb. */
const shutWall = (m: Model) => { for (const s of [1, -1]) m.at(0.85).quad([s * 5, -1, s * 0.95], [s * 5, -1, -s * 0.95], [s * 5, 8.5, -s * 0.72], [s * 5, 8.5, s * 0.72]); };
function garden(m: Model) {
  shutWall(m);
  const W = 10, H = 9, z = (y: number) => 0.85 - y * 0.03;
  for (const s of [1, -1]) {
    const q = (x: number, y: number, o: number): V => [s * x, y, s * (z(y) + o)];
    m.at(0.72).quad(q(-W / 2, -1, -0.1), q(W / 2, -1, -0.1), q(W / 2, H - 0.5, -0.1), q(-W / 2, H - 0.5, -0.1));
    for (let j = 0; j < 9; j++) {
      const n = 5 + (j % 3), wide = W / n, h = (H - 0.5) / 9;
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + (i + 0.5) * wide, r = wide * 0.46, y0 = j * h + 0.05, y1 = y0 + h * 0.9, o = 0.02 + 0.2 * chance(i, j * 2 + s);
        m.at(0.92 + 0.24 * chance(i + 3, j + s)).quad(q(x - r * 0.9, y0 + 0.08, o), q(x + r * 0.9, y0 + 0.08, o), q(x + r * 0.9, y1 - 0.08, o), q(x - r * 0.9, y1 - 0.08, o));
        m.at(1.15).quad(q(x - r * 0.9, y1 - 0.08, o), q(x + r * 0.9, y1 - 0.08, o), q(x + r, y1, -0.1), q(x - r, y1, -0.1)).at(0.62).quad(q(x - r, y0, -0.1), q(x + r, y0, -0.1), q(x + r * 0.9, y0 + 0.08, o), q(x - r * 0.9, y0 + 0.08, o));
      }
    }
  }
  for (let i = 0; i < 5; i++) m.at(1.05 + 0.16 * chance(i, 8)).box(-W / 2 + i * 2 + 0.03, H - 0.5, -0.95 - 0.1 * chance(i, 2), -W / 2 + i * 2 + 1.97, H, 0.95 + 0.1 * chance(i, 4));
}
/** Rough stones of many lengths, fitted close in uneven courses, as on a house that means to stand in the wind. */
function rubblework(m: Model) {
  const W = 16, H = 10, rows = [1.25, 0.85, 1.4, 1, 1.2, 0.8, 1.35, 0.95, 1.2];
  m.at(0.6); pane(m, -W / 2, 0, W / 2, H, 0.04);
  rows.forEach((h, j) => {
    const y = rows.slice(0, j).reduce((a, b) => a + b, 0);
    for (let x = -W / 2, i = 0; x < W / 2 - 0.01; i++) {
      let long = 1 + 1.7 * chance(i, j + 70);
      if (W / 2 - x - long < 0.9) long = W / 2 - x;
      const a = x + 0.05, b = x + long - 0.05, c = y + 0.05, d = y + h - 0.05, e = 0.14, o = 0.12 + 0.2 * chance(i, j + 80), lean = 0.12 * (chance(i, j + 90) - 0.5), tone = 0.9 + 0.3 * chance(i, j + 75);
      const q = [[a + e, c + e + lean], [b - e, c + e - lean], [b - e, d - e + lean], [a + e, d - e - lean]] as const, r = [[a, c], [b, c], [b, d], [a, d]] as const;
      m.at(tone).quad([...q[0], o], [...q[1], o], [...q[2], o], [...q[3], o]);
      for (const [k, t] of [[0, 0.7], [1, 0.9], [2, 1.2], [3, 0.9]] as const) { const l = (k + 1) % 4; m.at(tone * t).quad([...r[k], 0.04], [...r[l], 0.04], [...q[l], o], [...q[k], o]); }
      x += long;
    }
  });
}
/** A bar along x with eight sides. */
function log(m: Model, x0: number, x1: number, y: number, z: number, r: number, n = 8) {
  const p = (i: number, x: number): V => { const a = (i / n) * 6.28319; return [x, y + r * Math.cos(a), z + r * Math.sin(a)]; };
  const tone = m.tone;
  for (let i = 0; i < n; i++) { m.at(tone * (0.94 + 0.08 * (i % 2))).quad(p(i + 1, x0), p(i + 1, x1), p(i, x1), p(i, x0)).tri([x1, y, z], p(i, x1), p(i + 1, x1)).tri([x0, y, z], p(i + 1, x0), p(i, x0)); }
  m.at(tone);
}
/** Stairs up to a door, with a low wall on each side. They come down towards the street. */
function stoop(m: Model, rich: boolean) {
  const n = 5, W = 3.4, H = 3, L = 3.6, D = 8;
  if (rich) for (let i = 0; i < n; i++) { const y = (H * (i + 1)) / n, z = L + ((D - L) * (n - i)) / n; m.at(0.92).box(-W, i ? y - H / n : -1, 0, W, y - 0.14, z - 0.1, 'kblrt').at(1.12).box(-W, y - 0.14, 0, W, y, z, 'klr'); }
  else m.at(0.98).quad([-W, 0.3, D], [W, 0.3, D], [W, H, L], [-W, H, L]).quad([-W, H, L], [W, H, L], [W, H, 0], [-W, H, 0]).quad([-W, -1, D], [W, -1, D], [W, 0.3, D], [-W, 0.3, D]);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -W - 0.9 : W, b = a + 0.9, top = H + 1;
    m.at(0.95).box(a, -1, 0, b, top, L, 'kbf').at(1.12).quad([a, top, L], [b, top, L], [b, top, 0], [a, top, 0]);
    const y = 1.1; m.at(0.95).quad([b, -1, D], [b, -1, L], [b, top, L], [b, y, D]).quad([a, -1, L], [a, -1, D], [a, y, D], [a, top, L]).quad([a, -1, D], [b, -1, D], [b, y, D], [a, y, D]).at(1.12).quad([a, y, D], [b, y, D], [b, top, L], [a, top, L]);
  }
}
const SASH = (m: Model, rich: boolean) => {
  m.at(0.2); pane(m, -1.35, 0.1, 1.35, 4.1, 0.1);
  if (!rich) { m.at(0.9).slab(-1.5, 0, -0.6, -1.2, 4.2, 0.22).slab(1.2, 0, -0.6, 1.5, 4.2, 0.22); for (const s of [-1, 1]) m.at(0.95).slab(s < 0 ? -3.55 : 2.15, 0, 0, s < 0 ? -2.15 : 3.55, 4.2, 0.62); return; }
  m.at(0.95).slab(-1.5, 0, -0.6, -1.25, 4.2, 0.28).slab(1.25, 0, -0.6, 1.5, 4.2, 0.28).slab(-1.25, 3.95, -0.6, 1.25, 4.2, 0.28).slab(-1.25, 0, -0.6, 1.25, 0.22, 0.3).slab(-0.09, 0.2, -0.6, 0.09, 4, 0.26).slab(-1.25, 2.5, -0.6, 1.25, 2.68, 0.26);
  for (const y of [1.35, 3.3]) m.at(0.85).slab(-1.25, y - 0.05, 0, 1.25, y + 0.05, 0.2);
  for (const s of [-1, 1]) { // stout shutters, folded back over the jambs
    const a = s < 0 ? -3.55 : 2.15;
    for (let i = 0; i < 3; i++) m.at(0.92 + 0.16 * chance(i, 12 + s)).slab(a + i * 0.467 + 0.02, 0, 0.3, a + (i + 1) * 0.467 - 0.02, 4.2, 0.55);
    for (const y of [0.5, 3.2]) m.at(0.72).slab(a + 0.05, y, 0.55, a + 1.35, y + 0.42, 0.68);
    m.at(0.72).beam([a + 0.15, 0.95, 0.6], [a + 1.25, 3.2, 0.6], 0.3, 0.1, false); for (const y of [0.6, 3.35]) m.at(0.35).slab(s < 0 ? -2.25 : 1.4, y, 0.1, s < 0 ? -1.4 : 2.25, y + 0.2, 0.6); // the hinges reach from the jamb
  }
};
const sill = (m: Model, rich: boolean) => {
  m.at(1.15).slab(-2.5, 0, 0, 2.5, 0.5, 0.7).at(1.08).slab(-2.6, 4.7, 0, 2.6, 5.7, 0.42);
  if (!rich) { for (const s of [-1, 1]) m.at(0.98).slab(s < 0 ? -2.15 : 1.45, 0.5, 0, s < 0 ? -1.45 : 2.15, 4.7, 0.28); return; }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const w = j % 2 ? 0.55 : 0.95, a = s < 0 ? -1.45 - w : 1.45; m.at(0.92 + 0.14 * chance(j, s + 4)).slab(a, 0.52 + j * 1.05, 0, a + w, 1.53 + j * 1.05, 0.28); }
  m.at(0.6); pane(m, -1.9, 4.95, 1.9, 5, 0.43);
};

const roofEarth: Form = {
  size: [14, 0.3, 14], stretch: [3.5, 1.5, 3.5], keep: 1,
  // Level all over: on a slope, however small, the weave changes its direction and the clay looks like boards.
  fine: (m) => { const n = 9, w = 14 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -7 + i * w, z = -7 + j * w; m.at(0.95 + 0.06 * chance(i, j) + 0.04 * Math.sin(i + j * 0.6)).quad([x, 0.24, z + w], [x + w, 0.24, z + w], [x + w, 0.24, z], [x, 0.24, z]); } },
  plain: (m) => m.at(0.98).quad([-7, 0.24, 7], [7, 0.24, 7], [7, 0.24, -7], [-7, 0.24, -7]),
};

export const parts: Forms = {
  ...emblems, ...rooms,
  slates: slates.bay, 'slates-end': slates.end,
  footing: tear.footing, door: { ...west.door, stretch: 1.35 }, 'window-small': west['window-small'], 'barn-door': west['barn-door'],
  quoins: andor.quoins, hoist: andor.hoist, shopfront: andor.shopfront, dormer: andor.dormer, 'dormer-roof': andor['dormer-roof'],
  stair: coast.stair, 'fish-rack': domani['fish-rack'], bed: domani.bed, soil: domani.soil, pole: shienar.pole,

  'crow-r': { size: [CROW.run, CROW.drop + CROW.up, 2.1], stretch: 1.55, fine: (m) => crow(m, 1, true), plain: (m) => crow(m, 1, false) },
  'crow-l': { size: [CROW.run, CROW.drop + CROW.up, 2.1], stretch: 1.55, fine: (m) => crow(m, -1, true), plain: (m) => crow(m, -1, false) },
  /** A broad stack on the head of a gable, with a thin slab to throw off the rain and a pot for each hearth. Broad along x. */
  chimney: {
    size: [6, 13, 3.2], stretch: [1.5, 2.2, 1.4],
    fine: (m) => {
      const n = 9, h = 10.6 / n;
      for (let k = 0; k < n; k++) { const o = 0.07 * (k % 2); m.at(0.94 + 0.12 * chance(k, 1)).box(-2.7 - o, k * h, -1.3 - o, 2.7 + o, (k + 1) * h - 0.09, 1.3 + o).at(0.6).box(-2.66, (k + 1) * h - 0.09, -1.26, 2.66, (k + 1) * h, 1.26, 'tb'); for (const s of [-1, 1]) { const x = -1.6 + 3.2 * chance(k, 4 + s), z = s * (1.32 + o); m.at(0.55); if (s > 0) pane(m, x - 0.05, k * h, x + 0.05, (k + 1) * h - 0.09, z); } }
      m.at(0.9).box(-3, 7, -1.6, 3, 7.25, 1.6).at(1.12).box(-3, 10.6, -1.6, 3, 11.1, 1.6);
      for (const x of [-1.8, 0, 1.8]) m.at(0.85).lathe([[0.55, 11.1], [0.46, 12.4], [0.58, 12.5], [0.58, 12.9], [0.4, 12.9], [0.4, 12.2], [0, 12.2]], 8, [0.9, 1, 0.8, 0.7, 0.35, 0.2], x, 0);
    },
    plain: (m) => { m.at(0.96).box(-2.75, 0, -1.35, 2.75, 10.6, 1.35, 'tb').at(1.06).box(-3, 10.6, -1.6, 3, 11.1, 1.6); for (const x of [-1.8, 0, 1.8]) m.lathe([[0.53, 11.1], [0.53, 12.9], [0, 12.9]], 4, [0.85, 0.4], x, 0); },
  },
  /** Cut stone round a small window: a thick sill, and a lintel in one piece. For `sash`, whose foot is at y = 0.5 here. */
  sill: { size: [5.2, 5.7, 0.7], stretch: 1.4, fine: (m) => sill(m, true), plain: (m) => sill(m, false) },
  /** The window itself, and its storm shutters. */
  sash: { size: [7.1, 4.2, 0.7], stretch: 1.4, fine: (m) => SASH(m, true), plain: (m) => SASH(m, false) },
  /** Cut stone round a door, under a slab that sheds the rain. */
  'door-frame': {
    size: [7.4, 9.8, 1.6], stretch: 1.35,
    fine: (m) => { for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const w = j % 2 ? 0.8 : 1.2, a = s < 0 ? -2.4 - w : 2.4; m.at(0.95 + 0.13 * chance(j, s + 9)).slab(a, j * 1.3 + 0.02, 0, a + w, j * 1.3 + 1.27, 0.5); } m.at(1.08).slab(-3.5, 7.8, 0, 3.5, 9.1, 0.6).at(1.2).slab(-3.7, 9.1, 0, 3.7, 9.45, 1.6).at(0.9).slab(-3.5, 9.45, 0, 3.5, 9.8, 0.7); for (const s of [-1, 1]) m.at(0.85).box(s * 2.9 - 0.3, 8.4, 0.6, s * 2.9 + 0.3, 9.1, 1.3, 'kt'); },
    plain: (m) => { for (const s of [-1, 1]) m.at(1).slab(s < 0 ? -3.4 : 2.4, 0, 0, s < 0 ? -2.4 : 3.4, 7.8, 0.5); m.at(1.06).slab(-3.5, 7.8, 0, 3.5, 9.1, 0.6).slab(-3.7, 9.1, 0, 3.7, 9.6, 1.5); },
  },
  'steps-stoop': { size: [8.6, 4, 8], stretch: [1.6, 1.8, 2], fine: (m) => stoop(m, true), plain: (m) => stoop(m, false) },
  rubblework: { size: [16, 10, 0.35], stretch: [1.5, 1.4, 1.5], plain: 'bare', fine: rubblework },
  'garden-wall': { size: [10, 9, 2], stretch: [1.8, 1.3, 1.3], fine: garden, plain: (m) => { for (const s of [1, -1]) m.at(0.98).quad([-5 * s, -1, s * 0.95], [5 * s, -1, s * 0.95], [5 * s, 8.5, s * 0.72], [-5 * s, 8.5, s * 0.72]); m.at(1.12).box(-5, 8.5, -1, 5, 9, 1); shutWall(m); } },
  /** Paving of small set stones, in rows. Its top is at y = 0.3. */
  setts: {
    size: [16, 0.3, 16], stretch: [2.4, 1.5, 2.4], keep: 0.5,
    fine: (m) => { m.at(0.66).quad([-8, 0.16, 8], [8, 0.16, 8], [8, 0.16, -8], [-8, 0.16, -8]); const n = 16; for (let j = 0; j < n; j++) { const k = 9 + (j % 2); for (let i = 0; i < k; i++) { const w = 16 / k, x = -8 + i * w, z = -8 + j, y = 0.22 + 0.08 * chance(i, j); m.at(0.92 + 0.2 * chance(i, j + 30)).quad([x + 0.07, y, z + 0.93], [x + w - 0.07, y, z + 0.93], [x + w - 0.07, y, z + 0.07], [x + 0.07, y, z + 0.07]); } } },
    plain: (m) => m.at(0.96).quad([-8, 0.26, 8], [8, 0.26, 8], [8, 0.26, -8], [-8, 0.26, -8]),
  },

  'roof-earth': roofEarth,
  /** The slabs along the edge of a flat roof. They hang out over the wall, whose face is at z = 0. */
  kerb: {
    size: [8, 1.5, 2.1], stretch: [1.5, 1.4, 1.4],
    fine: (m) => { m.at(0.9).box(-4, 0.35, -1.1, 4, 1.15, 0.25, 'bt'); for (let i = 0; i < 4; i++) { const o = 0.14 * chance(i, 1); m.at(1.02 + 0.14 * chance(i, 2)).box(-4 + i * 2 + 0.03, -0, -0.3, -4 + i * 2 + 1.97, 0.35, 0.72 + o, 'k').at(1.05 + 0.12 * chance(i, 5)).box(-4 + i * 2 - 0.4 * (i ? 1 : 0) + 0.03, 1.15, -1.25, -4 + i * 2 + 1.57 + (i === 3 ? 0.4 : 0), 1.5, 0.42, 'b'); } },
    plain: (m) => m.at(1).box(-4, 0.3, -1.2, 4, 1.5, 0.35, 'b').at(1.05).box(-4, 0, -0.3, 4, 0.35, 0.8, 'k'),
  },
  /** Roof poles that come through the top of the wall. */
  'beam-ends': {
    size: [8, 0.8, 1.2], stretch: [1.5, 1.4, 1.5], plain: 'bare', keep: 0.7,
    fine: (m) => { for (let i = 0; i < 4; i++) { const x = -3 + i * 2 + 0.3 * (chance(i, 6) - 0.5), r = 0.3 + 0.08 * chance(i, 7), z = 0.8 + 0.4 * chance(i, 8), p = (k: number, d: number): V => [x + r * Math.cos((k / 7) * 6.28319), 0.4 + r * Math.sin((k / 7) * 6.28319), d]; for (let k = 0; k < 7; k++) m.at(0.8).quad(p(k, 0), p(k + 1, 0), p(k + 1, z), p(k, z)).at(1.3).tri([x, 0.4, z], p(k, z), p(k + 1, z)); } },
  },
  /** A clay spout that carries the roof's water clear of the wall. */
  spout: { size: [0.9, 0.8, 3], stretch: 1.4, fine: (m) => { const p = (k: number, r: number, z: number): V => { const a = Math.PI + (k / 6) * Math.PI; return [r * Math.cos(a), 0.45 + r * Math.sin(a) - z * 0.05, z]; }; for (let k = 0; k < 6; k++) m.at(1).quad(p(k, 0.45, 0), p(k, 0.45, 3), p(k + 1, 0.45, 3), p(k + 1, 0.45, 0)).at(0.55).quad(p(k + 1, 0.33, 0), p(k + 1, 0.33, 3), p(k, 0.33, 3), p(k, 0.33, 0)).at(1.15).quad(p(k, 0.45, 3), p(k, 0.33, 3), p(k + 1, 0.33, 3), p(k + 1, 0.45, 3)); }, plain: (m) => m.at(0.95).box(-0.4, 0, 0, 0.4, 0.5, 3, 'k') },
  /** The stone that rolls a clay roof hard again after rain. */
  roller: { size: [3.6, 1.3, 1.3], stretch: 1.3, fine: (m) => { m.at(1); log(m, -1.5, 1.5, 0.65, 0, 0.62, 12); m.at(0.5); log(m, -1.8, 1.8, 0.65, 0, 0.12, 5); }, plain: (m) => { m.at(0.98); log(m, -1.5, 1.5, 0.65, 0, 0.6, 6); } },

  /** A net hung over a rail to dry, corks along its foot. */
  'net-rack': {
    size: [13, 6.6, 3.4], stretch: 1.4, keep: 0.5,
    fine: (m) => {
      for (const x of [-6, 6]) m.at(0.6).beam([x, 0, -1.5], [x, 6.5, 0.1], 0.26).beam([x, 0, 1.5], [x, 6.5, -0.1], 0.26);
      m.at(0.7).beam([-6.5, 6.3, 0], [6.5, 6.3, 0], 0.24);
      const N = 20, M = 7, p = (i: number, j: number, s: number): V => { const t = j / M; return [-5.5 + (11 * i) / N, 6.45 - t * (4.6 + 0.5 * Math.sin(i * 0.7 + s)), s * (0.16 + t * (0.9 + 0.25 * Math.sin(i * 1.1)))]; };
      for (const s of [1, -1]) for (let j = 0; j < M; j++) for (let i = (j % 2); i < N; i += 2) { m.at(1.05).beam(p(i, j, s), p(i + 1, j + 1, s), 0.07, 0.07, false); if (i + 2 <= N) m.beam(p(i + 2, j, s), p(i + 1, j + 1, s), 0.07, 0.07, false); }
      for (let i = 0; i <= N; i += 2) { const [x, y, z] = p(i, M, 1); m.at(1.3).box(x - 0.16, y - 0.16, z - 0.14, x + 0.16, y + 0.16, z + 0.14, 'kb'); }
    },
    plain: (m) => { for (const x of [-6, 6]) m.at(0.6).beam([x, 0, -1.5], [x, 6.5, 0.1], 0.26, 0.26, false).beam([x, 0, 1.5], [x, 6.5, -0.1], 0.26, 0.26, false); m.at(0.7).beam([-6.5, 6.3, 0], [6.5, 6.3, 0], 0.24); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const x = -5.5 + i * 2.1; m.at(1).beam([x, 6.4, s * 0.16], [x + 0.9, 1.9, s * 1.05], 0.11, 0.11, false); } },
  },
  /** Round baskets for crabs, piled up. */
  creels: {
    size: [5, 3.4, 3], stretch: 1.3,
    fine: (m) => { for (const [x, y, z] of [[-1.5, 0, 0], [1, 0, 0.3], [-0.3, 1.65, 0.1]]) { m.at(0.3).lathe([[0.95, y + 0.1], [1, y + 1.1], [0.5, y + 1.55], [0, y + 1.55]], 8, undefined, x, z); for (const [r, h] of [[1.05, 0.05], [1.12, 0.6], [1.05, 1.1], [0.62, 1.5]]) m.at(1.1).lathe([[r - 0.06, y + h], [r + 0.05, y + h], [r + 0.05, y + h + 0.16], [r - 0.06, y + h + 0.16]], 10, undefined, x, z); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28319, c = Math.cos(a), s = Math.sin(a); m.at(0.95).beam([x + 1.06 * c, y, z + 1.06 * s], [x + 1.06 * c, y + 1.15, z + 1.06 * s], 0.1, 0.1, false).beam([x + 1.06 * c, y + 1.15, z + 1.06 * s], [x + 0.6 * c, y + 1.6, z + 0.6 * s], 0.1, 0.1, false); } } },
    plain: (m) => { for (const [x, y, z] of [[-1.5, 0, 0], [1, 0, 0.3], [-0.3, 1.65, 0.1]]) m.at(0.75).lathe([[1.08, y], [1.08, y + 1.15], [0.6, y + 1.62], [0, y + 1.62]], 6, undefined, x, z); },
  },
  /** A shrub that keeps its leaves. */
  shrub: {
    size: [4.4, 4, 4.4], stretch: 1.6,
    fine: (m) => { const n = 11, rings = [[1.5, 0], [2.1, 1], [2, 2.1], [1.3, 3.2], [0, 4]]; for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const p = (q: number, j: number): V => { const a = ((j % n) / n) * 6.28319, r = rings[q][0] * (0.86 + 0.28 * chance(j % n, q)); return [r * Math.cos(a), rings[q][1], r * Math.sin(a)]; }; m.at(0.8 + 0.1 * k + 0.12 * chance(i, k)).tri(p(k - 1, i), p(k, i), p(k, i + 1)).tri(p(k - 1, i), p(k, i + 1), p(k - 1, i + 1)); } },
    plain: (m) => m.lathe([[1.5, 0], [2.1, 1.2], [1.6, 2.9], [0, 3.9]], 7, [0.9, 1.05, 1.2]),
  },
  /** An iron cage for one watcher, open to every wind, and the chain it hangs by. Its floor is at y = 0. */
  cage: {
    size: [5.4, 16, 5.4], stretch: 1.3, keep: 0.5,
    fine: (m) => {
      const n = 14, r = 2.5, ring = (y: number, q: number, h = 0.24) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; m.beam([q * Math.cos(a), y, q * Math.sin(a)], [q * Math.cos(b), y, q * Math.sin(b)], h, 0.2, false); } };
      m.at(1).lathe([[0, -0.1], [r, -0.1], [r, 0.1], [0, 0.1]], n, [0.7, 1, 1.1]); for (const y of [1.6, 3.6, 5.8]) ring(y, r);
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a); m.at(0.95 + 0.1 * (i % 2)).beam([r * c, 0, r * s], [r * c, 5.8, r * s], 0.15, 0.15, false).beam([r * c, 5.8, r * s], [0, 7.8, 0], 0.15, 0.15, false); }
      m.at(0.85); for (let i = 0; i < 9; i++) { const y = 7.8 + i * 0.92; m.beam([0, y, 0], [0, y + 0.8, 0], i % 2 ? 0.34 : 0.1, i % 2 ? 0.1 : 0.34, false); }
    },
    plain: (m) => { m.at(0.95).lathe([[0, -0.1], [2.5, -0.1], [2.5, 0.1], [0, 0.1]], 6); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832, c = 2.5 * Math.cos(a), s = 2.5 * Math.sin(a); m.tri([c - 0.12, 0, s], [c + 0.12, 0, s], [0, 7.8, 0]).tri([c + 0.12, 0, s], [c - 0.12, 0, s], [0, 7.8, 0]); } m.at(0.85).beam([0, 7.8, 0], [0, 16, 0], 0.22, 0.22, false); },
  },
  /** A slanting prop under a beam that comes out of a wall: from y = 0 on the wall up to 15, 10 out. */
  strut: { size: [1, 15.5, 11], stretch: 1.4, fine: (m) => m.at(0.95).beam([0, 0, -2], [0, 15, 9], 1, 0.9), plain: (m) => m.at(0.95).beam([0, 0, -2], [0, 15, 9], 1, 0.9) },
  /** A gull at rest. */
  'beast-gull': { size: [0.8, 1.3, 1.9], stretch: 1.4, fine: (m) => { const e = (y: number, z: number, x: number, q: number): V[] => [[0, y + q, z], [x, y, z], [0, y - q, z], [-x, y, z]], rings = [e(0.75, -0.95, 0.05, 0.05), e(0.62, -0.5, 0.26, 0.2), e(0.62, 0.1, 0.36, 0.3), e(0.8, 0.45, 0.24, 0.24), e(1.1, 0.55, 0.17, 0.19), e(1.05, 0.95, 0.02, 0.02)]; for (let k = 1; k < rings.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.at(i === 0 || i === 3 ? (k < 3 ? 0.72 : 1.1) : 1.05).quad(rings[k - 1][j], rings[k - 1][i], rings[k][i], rings[k][j]); } m.at(0.7); for (const s of [-0.1, 0.1]) m.beam([s, 0, 0.1], [s, 0.4, 0.1], 0.06, 0.06, false); }, plain: (m) => m.at(0.98).box(-0.3, 0.3, -0.7, 0.3, 0.9, 0.6) },
  'terrace-cliff': { ...arafel['terrace-cliff'], stretch: [2, 1.5, 1.6] }, brazier: arafel.brazier, wagon: arafel.wagon, 'wagon-canvas': arafel['wagon-canvas'],
  'beast-horse': manyHorses['beast-horse'], 'beast-horse-grazing': manyHorses['beast-horse-grazing'], hay: camp.hay, embers: camp.embers, 'horse-line': camp['horse-line'],
  wheel: { ...andor.wheel, stretch: 2.4 },
  ...ships, ...harbour,
};
