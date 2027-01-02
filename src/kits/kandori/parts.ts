// Kandor's own parts. From the books: glazed tile in bright colours on roofs and on whole walls, arrow slits for windows
// near the Blight, a farmer's two-handed sword for a sign, a Spring Pole with its ribbons, stone bridges over a dry moat.
// How they are put together is ours. Doors, windows and cut stone are Andor's, and what guards a town is Shienar's.
import { parts as andor } from '../andor/parts';
import { parts as murandy } from '../murandian/parts';
import { borderland } from '../borderland/parts';
import { mine as shienar } from '../shienar/parts';
import { parts as amadicia } from '../amadician/parts';
import { shard } from '../altaran/grand';
import { parts as altara } from '../altaran/parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, hipped, pitched, pitchedSize } from '../roofs';
import { aesdaishar } from './aesdaishar-parts';
import { emblems } from './emblems';

const some = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
const tile = pitched(PANTILE, pitchedSize(8, 28, 21)), great = pitched(PANTILE, pitchedSize(12, 42, 27)), slate = pitched(SLATES, pitchedSize(8, 30, 17));
const small = pitched(PANTILE, pitchedSize(7, 9.5, 7));
const quad = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A flat lozenge on a wall, its corners in the middle of each side of a box. */
const lozenge = (m: Model, x: number, y: number, rx: number, ry: number, z: number) => m.quad([x - rx, y, z], [x, y - ry, z], [x + rx, y, z], [x, y + ry, z]);

/** Squared stone in a piece large enough for the walls of a great inn. */
const broad: Form = {
  size: [24, 22, 0.35], stretch: 1.5, plain: 'bare',
  fine: (m) => {
    quad(m.at(0.7), -12, 0, 12, 22, 0.03);
    for (let j = 0; j < 13; j++) for (let i = -1; i < 9; i++) {
      const y0 = (j * 22) / 13, y1 = y0 + 22 / 13, a = -12 + (i + (j % 2 ? 0.5 : 0) + 0.24 * (chance((i + 9) % 9, j) - 0.5)) * 2.6667, b = -12 + (i + 1 + (j % 2 ? 0.5 : 0) + 0.24 * (chance((i + 10) % 9, j) - 0.5)) * 2.6667, x0 = Math.max(-12, a), x1 = Math.min(12, b), e = 0.07;
      if (x1 - x0 < 0.25) continue;
      m.at(0.97 + 0.11 * (chance((i + 9) % 9, j + 40) - 0.5)).quad([x0 + e, y0 + e, 0.2], [x1 - e, y0 + e, 0.2], [x1 - e, y1 - e, 0.2], [x0 + e, y1 - e, 0.2]).at(0.62).quad([x0, y0, 0.03], [x1, y0, 0.03], [x1 - e, y0 + e, 0.2], [x0 + e, y0 + e, 0.2]);
    }
  },
};
// ---------- Glazed tile on walls ----------
const GW = 24, GH = 10; // two patterns wide, so that a wall takes few parts
const glaze: Form = {
  size: [GW, GH, 0.2], stretch: 1.6, keep: 3,
  plain: (m) => quad(m.at(1), -GW / 2, 0, GW / 2, GH, 0.12),
  fine: (m) => {
    quad(m.at(0.7), -GW / 2, 0, GW / 2, GH, 0.07);
    for (let j = 0; j < 10; j++) for (let i = 0; i < 24; i++) quad(m.at(1.01 + 0.14 * (chance(i, j + 3) - 0.5)), i - 12 + 0.04, j + 0.04, i - 11 - 0.04, j + 1 - 0.04, 0.13);
  },
};
/** What is laid over it in a second colour. A quarter lozenge in each corner, so that neighbours make whole ones. */
const figure = (m: Model, rich: boolean) => {
  for (const o of [-6, 6]) star(m, rich, o);
};
const star = (m: Model, rich: boolean, o: number) => {
  const z = 0.17, x = 6, c = 2.2;
  for (const [a, b] of [[-1, 0], [1, 0], [1, GH], [-1, GH]] as const) { const p: V = [o + a * x, b, z], q: V = [o + a * (x - c), b, z], r: V = [o + a * x, b ? GH - c : c, z]; (a > 0 === b > 0 ? m.at(0.95).tri(p, q, r) : m.at(0.95).tri(p, r, q)); }
  if (!rich) { lozenge(m.at(0.97), o, 5, 3.6, 3.6, z); return; }
  // A large lozenge out of smaller ones, with the ground showing through between them.
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const u = (i - j) * 0.76, v = (i + j) * 0.76; lozenge(m.at(1 + 0.16 * (chance(i + 3, j + 8) - 0.5)), o + u, 5 + v, 0.72, 0.72, z + (i || j ? 0 : 0.02)); }
};
// ---------- A band of tile under the eaves ----------
const BW = 20;
const band = (m: Model) => m.at(1).slab(-BW / 2, 0, 0, BW / 2, 2, 0.22);
const bandFigure = (m: Model) => { for (let i = 0; i < 10; i++) lozenge(m.at(1), -9 + i * 2, 1, 0.82, 0.78, 0.27); };

// ---------- Lozenges on a roof ----------
/** In the frame of a roof bay: the same size, turned the same way, just over the tiles. Two rows of them on each slope. */
const RW = 16, [, RH, RD] = pitchedSize(16, 28, 21);
const onRoof = (m: Model, rich: boolean) => {
  const run = Math.hypot(RH, RD / 2), nz = RH / run, ny = RD / 2 / run;
  for (const s of [1, -1]) {
    const at = (u: number, t: number, lift = 0.62): V => [s * u, RH * (1 - t) + lift * ny, s * ((RD / 2) * t + lift * nz)];
    const shape = (cu: number, ct: number, ru: number, rt: number) => {
      if (!rich) { const q = [[cu - ru, ct], [cu, ct + rt], [cu + ru, ct], [cu, ct - rt]] as const; m.at(0.97).quad(at(...q[0]), at(...q[1]), at(...q[2]), at(...q[3])); q.forEach((a, i) => { const b = q[(i + 1) % 4]; m.quad(at(...a, -0.5), at(...b, -0.5), at(...b), at(...a)); }); return; }
      const rows = Math.max(3, Math.round((rt * 2 * run) / 1.15));
      for (let k = 0; k < rows; k++) { // tiles in courses, each lapping the next
        const a = ct - rt + (2 * rt * k) / rows, b = ct - rt + (2 * rt * (k + 1)) / rows, w = ru * (1 - Math.abs((a + b) / 2 - ct) / rt);
        const n = Math.max(1, Math.round((2 * w) / 1.1));
        for (let i = 0; i < n; i++) { const x0 = cu - w + (2 * w * i) / n, x1 = cu - w + (2 * w * (i + 1)) / n; m.at(0.98 + 0.16 * (chance(i + k * 7, s + 4) - 0.5)).quad(at(x0, b, 0.72), at(x1, b, 0.72), at(x1, a, 0.52), at(x0, a, 0.52)); }
        m.at(0.5).quad(at(cu - w, b, 0.4), at(cu + w, b, 0.4), at(cu + w, b, 0.72), at(cu - w, b, 0.72));
      }
    };
    shape(0, 0.5, 5.2, 0.25); for (const u of [-4, 4]) for (const t of [0.17, 0.83]) shape(u, t, 2.1, 0.1);
  }
};

// ---------- The Plowman's Blade ----------
const LONG = 6.6;
const blade: Form = {
  size: [0.5, 4.8, 0.3], stretch: 1.4, keep: 0.4, // point down
  fine: (m) => { const p = (y: number, w: number, z: number) => [[-w, y, 0.08], [0, y, z], [w, y, 0.08]] as [V, V, V]; const a = p(4.8, 0.24, 0.26), b = p(0.7, 0.2, 0.22), t: V = [0, 0, 0.1]; m.at(1.1).quad(b[0], b[1], a[1], a[0]).at(0.85).quad(b[1], b[2], a[2], a[1]).at(1.05).tri(b[0], t, b[1]).at(0.8).tri(b[1], t, b[2]).at(0.6).quad([-0.05, 1.8, 0.27], [0.05, 1.8, 0.27], [0.05, 4.8, 0.29], [-0.05, 4.8, 0.29]); },
  plain: (m) => m.at(0.97).quad([-0.2, 0.7, 0.2], [0.2, 0.7, 0.2], [0.24, 4.8, 0.24], [-0.24, 4.8, 0.24]).tri([-0.2, 0.7, 0.2], [0, 0, 0.1], [0.2, 0.7, 0.2]),
};
const hilt: Form = {
  size: [1.9, LONG - 4.7, 0.5], stretch: 1.4, keep: 0.4, // its guard is at the foot
  fine: (m) => { m.at(1).beam([-0.95, 0.02, 0.2], [0, 0.16, 0.2], 0.2, 0.26).beam([0, 0.16, 0.2], [0.95, 0.02, 0.2], 0.2, 0.26); for (let i = 0; i < 6; i++) m.at(0.72 + 0.2 * (i % 2)).lathe([[0.13, 0.22 + i * 0.22], [0.16, 0.33 + i * 0.22], [0.13, 0.44 + i * 0.22]], 7, undefined, 0, 0.2); m.at(1.1).lathe([[0, 1.5], [0.24, 1.6], [0.24, 1.78], [0, 1.9]], 8, undefined, 0, 0.2); },
  plain: (m) => m.at(0.95).slab(-0.95, 0, 0.1, 0.95, 0.22, 0.32).slab(-0.14, 0.2, 0.1, 0.14, 1.5, 0.3).slab(-0.22, 1.5, 0.05, 0.22, 1.88, 0.34),
};

// ---------- A Spring Pole, two spans tall ----------
const TALL = 12, TURNS = 2.5;
/** Ribbons half wound round the pole from the top, and then out to the hands that hold them. `k` of 3 colours. */
const ribbons = (k: number): Form => {
  const make = (m: Model, steps: number) => {
    for (let j = 0; j < 2; j++) {
      const from = ((k + j * 3) / 6) * Math.PI * 2, at = (t: number): V => { const a = from + Math.min(1, t / 0.5) * TURNS * Math.PI * 2; const r = t < 0.5 ? 0.34 : 0.34 + 7 * ((t - 0.5) / 0.5) ** 1.3, y = t < 0.5 ? TALL - 0.6 - t * 9 : 6.9 - 4 * ((t - 0.5) / 0.5); return [r * Math.cos(a), y, r * Math.sin(a)]; };
      for (let i = 0; i < steps; i++) { const a = at(i / steps), b = at((i + 1) / steps), h = 0.22, tone = 0.95 + 0.12 * Math.sin(i * 1.1); m.at(tone).quad([a[0], a[1] - h, a[2]], [b[0], b[1] - h, b[2]], [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]).quad([b[0], b[1] - h, b[2]], [a[0], a[1] - h, a[2]], [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]]); }
    }
  };
  return { size: [14.7, TALL, 14.7], stretch: 1.3, keep: 0.5, fine: (m) => make(m, 64), plain: (m) => make(m, 11) };
};

// ---------- One span of a bridge over the moat ----------
const SPAN = 50, DECK = 30, WIDE = 32, RADIUS = 19, SPRING = 7, UP = 17;
const span = (m: Model, n: number, rich: boolean) => {
  const p = (i: number, more = 0): [number, number] => { const a = (i / n) * Math.PI; return [-(RADIUS + more) * Math.cos(a), SPRING + (UP + more) * Math.sin(a)]; }, x = SPAN / 2, z = WIDE / 2;
  for (const s of [1, -1]) {
    const face = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => { const q = [a, b, c, d].map(([u, v]): V => [u, v, s * z]); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); };
    m.at(1); face([-x, -1], [-RADIUS, -1], [-RADIUS, SPRING], [-x, SPRING]); face([RADIUS, -1], [x, -1], [x, SPRING], [RADIUS, SPRING]); face([-x, SPRING], [-RADIUS, SPRING], [-RADIUS, DECK], [-x, DECK]); face([RADIUS, SPRING], [x, SPRING], [x, DECK], [RADIUS, DECK]);
    for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); face(a, b, [b[0], DECK], [a[0], DECK]); }
    if (rich) {
      for (let i = 0; i < n; i++) { // the ring of wedges
        const a = p(i + 0.05), b = p(i + 0.95), c = p(i + 0.95, 2.5 + 0.5 * (i % 2)), d = p(i + 0.05, 2.5 + 0.5 * (i % 2)), o = s * (z + 0.35), q = [a, b, c, d].map(([u, v]): V => [u, v, o]), r = [a, b, c, d].map(([u, v]): V => [u, v, s * z]);
        m.at(1.06 + 0.07 * (i % 2)); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
        m.at(1.1); if (s > 0) m.quad(q[3], q[2], r[2], r[3]); else m.quad(r[2], q[2], q[3], r[3]);
      }
      for (let j = 0; j < 9; j++) { const y = j * 3.1, long = 8 + 9 * chance(j, 4); for (const k of [-1, 1]) { const u0 = k > 0 ? x - 5.6 : -x, a: [number, number] = [u0 + 0.15, y + 0.15], b: [number, number] = [u0 + 5.4, y + 2.9]; if (long && y < 27) { m.at(0.95 + 0.12 * chance(j, k + 9)); const o = s * (z + 0.2); if (s > 0) m.quad([a[0], a[1], o], [b[0], a[1], o], [b[0], b[1], o], [a[0], b[1], o]); else m.quad([b[0], b[1], o], [b[0], a[1], o], [a[0], a[1], o], [a[0], b[1], o]); } } }
    }
    m.at(1.08).box(-x, DECK - 1.6, s > 0 ? z : -z - 0.7, x, DECK, s > 0 ? z + 0.7 : -z, s > 0 ? 'klr' : 'flr'); // a string course under the parapet
  }
  for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); m.at(0.5 + 0.1 * (i % 2)).quad([b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z]); }
  for (const s of [1, -1]) { const u = s * RADIUS, q: V[] = [[u, -1, -s * z], [u, -1, s * z], [u, SPRING, s * z], [u, SPRING, -s * z]]; m.at(0.62).quad(q[0], q[1], q[2], q[3]); }
  m.at(1).quad([-x, DECK, z], [x, DECK, z], [x, DECK, -z], [-x, DECK, -z]).at(0.9).quad([x, -1, z], [x, -1, -z], [x, DECK, -z], [x, DECK, z]).quad([-x, -1, -z], [-x, -1, z], [-x, DECK, z], [-x, DECK, -z]); // and the ends it rests on
};
/** Parapet of the bridge: waist high, with a coping. */
const rail = (m: Model, rich: boolean) => {
  m.at(1).box(-SPAN / 2, 0, -0.7, SPAN / 2, 3.6, 0.7, 'lrb').at(1.1).box(-SPAN / 2, 3.6, -0.95, SPAN / 2, 4.2, 0.95, 'lr');
  if (rich) for (const s of [1, -1]) for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { const a = -25 + (i + (j ? 0.5 : 0)) * 2.5 + 0.06, b = Math.min(25, a + 2.38), y = j * 1.8 + 0.06; m.at(0.94 + 0.13 * chance(i, j + s + 5)); if (s > 0) m.quad([a, y, 0.8], [b, y, 0.8], [b, y + 1.68, 0.8], [a, y + 1.68, 0.8]); else m.quad([b, y, -0.8], [a, y, -0.8], [a, y + 1.68, -0.8], [b, y + 1.68, -0.8]); }
};
/** Ground that falls away from a raised edge at the back, 30 high and straight along x. */
const glacis: Form['fine'] = (m) => m.at(1).quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5]).at(0.8).tri([0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5]).tri([-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, -0.5]);

// ---------- Poor streets, pedlars, a building site ----------
/** A window that has lost some of its glass, with a board nailed over the worst of it. */
const broken: Form = {
  size: [3.8, 4.8, 0.6], stretch: 1.4,
  fine: (m) => {
    quad(m.at(0.2), -1.5, 0.4, 1.5, 4.4, 0.06); m.at(0.85).slab(-1.9, 0, 0, -1.5, 4.8, 0.45).slab(1.5, 0, 0, 1.9, 4.8, 0.45).slab(-1.9, 4.4, 0, 1.9, 4.8, 0.5).slab(-1.9, 0, 0, 1.9, 0.4, 0.6).at(0.75).slab(-0.08, 0.4, 0.06, 0.08, 4.4, 0.25).slab(-1.5, 2.3, 0.06, 1.5, 2.46, 0.25);
    quad(m.at(0.5), -1.5, 2.46, -0.08, 4.4, 0.1); m.at(0.5).tri([0.08, 0.4, 0.1], [1.5, 0.4, 0.1], [1.5, 1.7, 0.1]).tri([0.08, 2.46, 0.1], [0.7, 2.46, 0.1], [0.08, 3.9, 0.1]);
    m.at(1.15).beam([-1.75, 0.9, 0.5], [0.3, 1.75, 0.5], 0.6, 0.14);
  },
  plain: (m) => { m.at(0.85).slab(-1.9, 0, 0, 1.9, 4.8, 0.3); quad(m.at(0.27), -1.5, 0.4, 1.5, 4.4, 0.4); },
};
/** Pots and pans, strung along the cover of a pedlar's wagon. They hang down from y = 2.2. */
const pots: Form = {
  size: [13, 2.2, 1.2], stretch: 1.3,
  fine: (m) => { for (let i = 0; i < 9; i++) { const x = -5.8 + i * 1.45, r = 0.38 + 0.24 * chance(i, 5), y = 0.5 + 0.7 * chance(i, 6); m.at(0.7).beam([x, y + r * 1.3, 0.5], [x, 2.2, 0.2], 0.06); m.at(0.85 + 0.35 * chance(i, 7)).lathe([[0, y], [r * 0.8, y], [r, y + r * 1.3], [0, y + r * 1.2]], 7, undefined, x, 0.5); } },
  plain: (m) => { for (let i = 0; i < 9; i++) { const x = -5.8 + i * 1.45, r = 0.38 + 0.24 * chance(i, 5), y = 0.5 + 0.7 * chance(i, 6); m.at(0.9).box(x - r, y, 0.1, x + r, y + r * 1.3, 0.9, 'kb'); } },
};
/** An iron ring to tie a horse to. */
const ring: Form = { size: [1, 1.2, 0.5], stretch: 1.3, fine: (m) => { m.at(0.8).slab(-0.2, 0.85, 0, 0.2, 1.2, 0.3); for (let i = 0; i < 10; i++) { const p = (k: number): V => [0.42 * Math.cos((k / 10) * 6.2832), 0.46 + 0.42 * Math.sin((k / 10) * 6.2832), 0.3]; m.at(0.95).beam(p(i), p(i + 1), 0.11, 0.11, false); } }, plain: 'bare' };
/** A column with a round foot and head. */
const column: Form = { size: [1.9, 11, 1.9], stretch: [1.4, 1.4, 1.4], fine: (m) => m.at(1).lathe([[0.95, 0], [0.95, 0.6], [0.7, 0.9], [0.62, 1.2], [0.56, 9.5], [0.66, 9.7], [0.62, 9.9], [0.95, 10.5], [0.95, 11], [0, 11]], 12, [0.9, 1.05, 0.9, 1, 1, 1.1, 0.85, 1.05, 1]), plain: (m) => m.at(0.98).lathe([[0.75, 0], [0.6, 1.2], [0.6, 9.6], [0.95, 11]], 6) };
/** A bay of lean-to roof over a porch. It falls from the wall, 4 up, to its front edge. */
const lean = (m: Model, rich: boolean) => { // the front half of a little pitched roof
  const n = rich ? 5 : 1, c = 7; if (!rich) { m.at(0.93).quad([-4, 0, 9.5], [4, 0, 9.5], [4, 4, 0], [-4, 4, 0]).at(0.5).quad([-4, 0, 0], [4, 0, 0], [4, 0, 9.5], [-4, 0, 9.5]).at(0.6).tri([4, 0, 9.5], [4, 0, 0], [4, 4, 0]).tri([-4, 0, 0], [-4, 0, 9.5], [-4, 4, 0]); return; }
  m.at(0.5).quad([-4, 0, 0], [4, 0, 0], [4, 0, 9.5], [-4, 0, 9.5]);
  for (let k = 0; k < n; k++) for (let i = 0; i < c; i++) {
    const a = k / n, b = (k + 1) / n, x0 = -4 + (i * 8) / c, x1 = x0 + 8 / c, mid = x0 + 5 / c, at = (x: number, t: number, l: number): V => [x, 4 * (1 - t) + l * 0.92, 9.5 * t + l * 0.38], tone = 1 + 0.1 * (chance(i, k + 70) - 0.5);
    m.at(tone).quad(at(x0, b, 0.2), at(mid, b, 0.42), at(mid, a, 0.22), at(x0, a, 0)).at(tone * 0.82).quad(at(mid, b, 0.42), at(x1, b, 0.2), at(x1, a, 0), at(mid, a, 0.22)).at(0.5).quad(at(x0, b, 0), at(x1, b, 0), at(x1, b, 0.2), at(x0, b, 0.2)).tri(at(x0, b, 0.2), at(x1, b, 0.2), at(mid, b, 0.42));
  }
  for (const s of [1, -1]) { const p: V[] = [[s * 4, 0, 0], [s * 4, 0, 9.5], [s * 4, 4, 0]]; if (s > 0) m.at(0.6).tri(p[1], p[0], p[2]); else m.at(0.6).tri(p[0], p[1], p[2]); }
};
/** A chair in a box, for two to sit face to face, and the poles that four men carry it by. */
const sedan = (m: Model, rich: boolean) => {
  m.at(1).box(-2.9, 0.7, -1.6, 2.9, 6, 1.6).at(0.8).quad([-2.9, 6, 1.6], [2.9, 6, 1.6], [2.3, 6.9, 0], [-2.3, 6.9, 0]).quad([2.9, 6, -1.6], [-2.9, 6, -1.6], [-2.3, 6.9, 0], [2.3, 6.9, 0]).tri([2.9, 6, 1.6], [2.9, 6, -1.6], [2.3, 6.9, 0]).tri([-2.9, 6, -1.6], [-2.9, 6, 1.6], [-2.3, 6.9, 0]);
  for (const s of [1, -1]) for (const x of [-1.7, 1.7]) { const q: V[] = [[x - 0.75, 3.2, s * 1.66], [x + 0.75, 3.2, s * 1.66], [x + 0.75, 5.4, s * 1.66], [x - 0.75, 5.4, s * 1.66]]; m.at(0.25); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  if (!rich) return;
  for (const s of [1, -1]) for (const [x0, y0, x1, y1] of [[-2.9, 0.7, 2.9, 1], [-2.9, 5.7, 2.9, 6.05], [-2.9, 2.6, 2.9, 2.85], [-0.55, 1, 0.55, 5.7]]) m.at(1.15).box(x0 - 0.05, y0, s > 0 ? 1.6 : -1.75, x1 + 0.05, y1, s > 0 ? 1.75 : -1.6);
};
const poles = (m: Model) => { for (const s of [1, -1]) m.at(1).box(-8, 2.9, s * 1.9 - 0.16, 8, 3.2, s * 1.9 + 0.16); for (const x of [-2.6, 2.6]) m.at(0.8).box(x - 0.2, 0, -1.5, x + 0.2, 0.8, 1.5); };
/** The top of a wall that masons are still laying, with openings left for windows: two courses here, five there. */
const rising = (m: Model, rich: boolean) => {
  const t = 1.5, steps = [[-8, -6.2, 3.4], [-6.2, -4, 6.4], [-4, 0, 2.6], [0, 2.4, 7.4], [2.4, 4, 5.2], [4, 8, 2.6]] as const;
  for (const [a, b, h] of steps) {
    m.at(0.97).box(a, 0, -t, b, h, 0, 'b').at(1.12).quad([a, h + 0.01, 0], [b, h + 0.01, 0], [b, h + 0.01, -t], [a, h + 0.01, -t]);
    if (rich) for (let j = 0; j * 1.25 + 1.2 < h; j++) { const n = Math.max(1, Math.round((b - a) / 2.1)); for (let i = 0; i < n; i++) { const x0 = a + ((b - a) * i) / n + 0.05, x1 = a + ((b - a) * (i + 1)) / n - 0.05, y = j * 1.25 + 0.05; quad(m.at(0.96 + 0.14 * (chance(i + a * 3, j + 8) - 0.5)), x0, y, x1, y + 1.15, 0.1); } }
  }
};

const HELM: readonly (readonly [number, number])[] = [[15.8, 0], [16, 3], [15.9, 6.4], [15.3, 10], [14, 13.6], [12, 17], [9.3, 20.2], [6.2, 23], [3.4, 25.4], [1.6, 28], [0.7, 31.5], [0, 36]];
/** Its foot reaches past the drum below, and has an underside there. */
const UNDER = [12.6, 0] as const;
export const parts: Forms = {
  ...some(andor, ['brick', 'brick-high', 'ashlar', 'ashlar-high', 'footing', 'door', 'barn-door', 'window', 'window-small', 'window-tall', 'quoins', 'band', 'cornice', 'surround', 'casement', 'portal', 'door-arched', 'dormer', 'dormer-roof', 'shopfront', 'awning', 'chimney-stack', 'chimney-brick', 'balcony', 'coach-arch', 'coach-doors', 'stall', 'stall-cloth', 'goose', 'goose-gold', 'hoist']),
  ...some(murandy, ['ladder', 'wagon', 'wagon-canvas', 'pig']),
  ...some(borderland, ['window-shuttered', 'door-strapped', 'lamp-post', 'cone-roof', 'brazier']),
  ...some(shienar, ['pole', 'banner', 'moat-wall']),
  ...some(amadicia, ['scaffold', 'fieldstone']),
  ...some(altara, ['cupola-drum']),
  /** A tall plain dome like a helmet: upright, then over to a short spike, as on the oldest churches of Novgorod and Vladimir. */
  'dome-helm': {
    size: [32, 36, 32], stretch: 1.5,
    fine: (m) => { const at = HELM.flatMap(([r, y], k): (readonly [number, number])[] => (k && k < 8 ? [[r + 0.35, y], [r, y + 0.05]] : [[r, y]])); m.at(1).lathe([UNDER, ...at], 36, [0.7, ...at.slice(1).map((_, k) => (k % 2 ? 0.8 : 1.02))]); },
    plain: (m) => m.at(0.98).lathe([UNDER, ...[0, 2, 4, 6, 8, 11].map((i) => HELM[i])], 12),
  },
  'dome-helm-broken': shard([...HELM.slice(0, 8), ...[28, 29, 30, 31, 32, 33].map((y) => [2, y] as const)], 32),
  ...emblems, ...aesdaishar,
  tiles: tile.bay, 'tiles-end': tile.end, 'tiles-great': great.bay, 'tiles-great-end': great.end, slates: slate.bay, 'slates-end': slate.end, 'tiles-low': small.bay, 'tiles-low-end': small.end,
  'tile-hip': hipped(PANTILE, [44, 20, 32]), 'slate-hip': hipped(SLATES, [34, 15, 31]),
  /** Lozenges of a second colour for a tiled roof. `lozenges()` in build.ts lays them. */
  'roof-figure': { size: [RW, RH, RD], stretch: [1.5, 1.7, 1.7], keep: 4, fine: (m) => onRoof(m, true), plain: (m) => onRoof(m, false) },
  /** A wall of glazed tile, and the pattern on it. */
  glaze, 'glaze-figure': { size: [GW, GH, 0.2], stretch: 1.6, keep: 3, fine: (m) => figure(m, true), plain: (m) => figure(m, false) },
  'tile-band': { size: [BW, 2, 0.25], stretch: 1.5, keep: 1.6, fine: band, plain: band }, 'tile-band-figure': { size: [BW, 2, 0.3], stretch: 1.5, keep: 1.2, fine: bandFigure, plain: bandFigure },
  'ashlar-broad': broad, blade, hilt,
  'spring-pole': { size: [0.6, TALL, 0.6], stretch: 1.3, fine: (m) => m.at(1).lathe([[0.26, -0.5], [0.2, 11.4], [0.34, 11.5], [0.3, 11.9], [0, TALL]], 8), plain: (m) => m.at(1).lathe([[0.26, -0.5], [0.2, 11.4], [0, TALL]], 5) },
  'ribbons-1': ribbons(0), 'ribbons-2': ribbons(1), 'ribbons-3': ribbons(2),
  'moat-arch': { size: [SPAN, DECK, WIDE], stretch: 1.25, fine: (m) => span(m, 18, true), plain: (m) => span(m, 8, false) },
  'bridge-wall': { size: [SPAN, 4.2, 1.9], stretch: 1.4, fine: (m) => rail(m, true), plain: (m) => rail(m, false) },
  'terrace-glacis': { size: [1, 1, 1], stretch: Infinity, fine: glacis, plain: glacis },
  'porch-roof': { size: [8, 4, 9.5], stretch: 1.4, fine: (m) => lean(m, true), plain: (m) => lean(m, false) },
  sedan: { size: [5.8, 6.9, 3.5], stretch: 1.3, fine: (m) => sedan(m, true), plain: (m) => sedan(m, false) }, 'sedan-poles': { size: [16, 3.2, 4.1], stretch: 1.3, fine: poles, plain: poles },
  'window-broken': broken, pots, ring, column,
  /** A stretch of wall going up. z = 0 is its outer face. */
  'rising-wall': { size: [16, 7.4, 1.7], stretch: 1.4, fine: (m) => rising(m, true), plain: (m) => rising(m, false) },
};
