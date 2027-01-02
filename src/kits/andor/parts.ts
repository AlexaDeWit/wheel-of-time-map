// Andor's own parts. From the books: red brick, gray stone and white plaster, red tile, tall windows up to the eaves,
// dormers, squat warehouses without windows, long open markets of brick. How they are put together follows common old
// practice. What a village shares with the Two Rivers, such as thatch, comes from that kit.
import { gardenParts } from './garden-parts';
import { palaceParts } from './palace-parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, hipped, pitched } from '../roofs';
import { parts as south } from '../taraboner/parts';
import { parts as west } from '../two-rivers/parts';
import { emblems } from './emblems';
import { moreEmblems } from './more-emblems';
import { moreParts } from './more-parts';
import { ownParts } from './own/parts';
import { baerlonParts } from './baerlon-parts';
import { gateParts } from './gate-parts';

const tile = pitched(PANTILE, [8, 18, 37]), slate = pitched(SLATES, [8, 18, 37]);
const FROM_WEST = ['thatch', 'thatch-end', 'boards', 'footing', 'door', 'barn-door', 'window', 'window-small', 'terrace-bank', 'wild-river'] as const;
/** What the palace has like the great houses of Tarabon: basins, lilies, balustrades, paving in two colours. */
const FROM_SOUTH = ['basin', 'basin-broken', 'water', 'lilies', 'lily-flowers', 'balustrade', 'checks', 'flight', 'laundry', 'laundry-poles', 'jar'] as const;

/** An arch of cut stones from angle 0 to half a turn, standing on (cx ± r, cy). */
function arch(m: Model, cy: number, r: number, thick: number, z: number, n: number, back = 0) {
  const p = (k: number, q: number, d: number): V => { const a = (k / n) * Math.PI; return [q * Math.cos(a), cy + q * Math.sin(a), d]; };
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2, R = r + thick * (key ? 1.35 : 1), d = z + (key ? 0.15 : 0);
    m.at(0.96 + 0.09 * (i % 2)).quad(p(i, r, d), p(i, R, d), p(i + 1, R, d), p(i + 1, r, d)).at(0.68).quad(p(i, r, d), p(i + 1, r, d), p(i + 1, r, back), p(i, r, back)).at(0.9).quad(p(i, R, back), p(i + 1, R, back), p(i + 1, R, d), p(i, R, d));
  }
}
/** What fills such an arch: a flat half round. */
/** The outline of an arched door, for its back, where it stands open. */
const behind: readonly (readonly [number, number])[] = [[-2.25, 0], [2.25, 0], ...[0, 1, 2, 3, 4, 5].map((k): [number, number] => [2.25 * Math.cos((k / 5) * Math.PI), 7.5 + 2.25 * Math.sin((k / 5) * Math.PI)])];
const lunette = (m: Model, cy: number, r: number, z: number, n: number) => { const p = (k: number): V => [r * Math.cos((k / n) * Math.PI), cy + r * Math.sin((k / n) * Math.PI), z]; for (let i = 0; i < n; i++) m.tri([0, cy, z], p(i), p(i + 1)); };
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** Glass in lead: a dark pane under a net of thin strips. */
function leads(m: Model, x0: number, y0: number, x1: number, y1: number, z: number, nx: number, ny: number) {
  m.at(0.2); pane(m, x0, y0, x1, y1, z); m.at(0.75);
  for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; pane(m, x - 0.03, y0, x + 0.03, y1, z + 0.03); }
  for (let j = 1; j < ny; j++) { const y = y0 + ((y1 - y0) * j) / ny; pane(m, x0, y - 0.03, x1, y + 0.03, z + 0.03); }
}
const frame = (m: Model, x0: number, y0: number, x1: number, y1: number, w: number, z: number) => m.slab(x0, y0, 0, x0 + w, y1, z).slab(x1 - w, y0, 0, x1, y1, z).slab(x0 + w, y1 - w, 0, x1 - w, y1, z).slab(x0 + w, y0, 0, x1 - w, y0 + w, z);

/** Brick laid in English bond: a course of long sides, a course of ends. */
const brick = (w: number, h: number): Form => ({
  size: [w, h, 0.3], stretch: 1.5, plain: 'bare',
  fine: (m) => {
    const rows = Math.round(h / 0.3), one = h / rows, e = w / 2;
    m.at(0.72); pane(m, -e, 0, e, h, 0.04);
    for (let j = 0; j < rows; j++) {
      const ends = j % 2, long = ends ? 0.5 : 1, n = w / long;
      for (let i = -1; i < n; i++) {
        const a = -e + (i + (ends ? 0.75 : 0.5)) * long, x0 = Math.max(-e, a + 0.03), x1 = Math.min(e, a + long - 0.03);
        if (x1 - x0 < 0.05) continue;
        m.at(0.96 + 0.1 * (chance((i + n) % n, j) - 0.5) + 0.04 * Math.sin(j * 0.5)); pane(m, x0, j * one + 0.03, x1, (j + 1) * one - 0.02, 0.09);
      }
    }
  },
});
/** Squared stone, its blocks cut back at the edges. */
const ashlar = (w: number, rows: number, deep = 0.05): Form => ({
  size: [w, (rows * 4) / 3, 0.35], stretch: 1.5, plain: 'bare',
  fine: (m) => {
    const E = w / 2;
    m.at(0.7); pane(m, -E, 0, E, (rows * 4) / 3, 0.03);
    for (let j = 0, y = 0; j < rows; j++) {
      const h = j % 3 === 1 ? 1.1 : 1.45, n = Math.round(w / 2.3) + (j % 2);
      for (let i = 0; i < n + 1; i++) {
        const long = w / n, a = -E + (i - (j % 2 ? 0.5 : 0.25)) * long, x0 = Math.max(-E, a), x1 = Math.min(E, a + long), e = 0.07, y1 = y + h;
        if (x1 - x0 < 0.2) continue;
        m.at(0.97 + 0.11 * (chance(i % n, j + 20) - 0.5)).quad([x0 + e, y + e, 0.2], [x1 - e, y + e, 0.2], [x1 - e, y1 - e, 0.2], [x0 + e, y1 - e, 0.2]);
        m.at(0.76).quad([x0, y, deep], [x1, y, deep], [x1 - e, y + e, 0.2], [x0 + e, y + e, 0.2]).at(1.1).quad([x0 + e, y1 - e, 0.2], [x1 - e, y1 - e, 0.2], [x1, y1, deep], [x0, y1, deep]);
      }
      y += h;
    }
  },
});

export const parts: Forms = {
  ...Object.fromEntries(FROM_WEST.map((k) => [k, west[k]])), ...Object.fromEntries(FROM_SOUTH.filter((k) => k in south).map((k) => [k, south[k]])), ...emblems, ...moreEmblems, ...gateParts, ...moreParts, ...ownParts, ...baerlonParts, ...palaceParts, ...gardenParts,
  tiles: tile.bay, 'tiles-end': tile.end, slates: slate.bay, 'slates-end': slate.end,
  'tile-hip': hipped(PANTILE, [44, 16, 30]), 'slate-hip': hipped(SLATES, [44, 16, 30]),
  // Houses are higher here than in the Two Rivers, and a fallen stack can stand 23 high.
  'chimney-brick': { ...west['chimney-brick'], stretch: [1.4, 2, 1.4] },
  /** For walls up to two storeys, and in larger pieces for high ones. */
  brick: brick(10, 12), 'brick-high': brick(14, 16), ashlar: ashlar(10, 9), 'ashlar-high': ashlar(14, 12), 'ashlar-flat': ashlar(10, 9, 0.2), 'ashlar-high-flat': ashlar(14, 12, 0.2),
  /** What steps forward from a house, without the side that lies against it: those in the rooms behind would look out at that. */
  jutting: { size: [28, 37.5, 6], stretch: 1.3, fine: (m) => m.at(1).box(-14, 0, 0, 14, 37.5, 6, 'kb'), plain: (m) => m.at(1).box(-14, 0, 0, 14, 37.5, 6, 'kb') },
  /** Cut stones up the corner of a wall, long and short by turns. x = 0 is their middle. */
  quoins: {
    size: [2.4, 15, 0.4], stretch: 1.5, plain: 'bare', keep: 2,
    fine: (m) => { for (let j = 0; j < 12; j++) { const w = j % 2 ? 0.85 : 1.2; m.at(1 + 0.08 * (chance(j, 3) - 0.5)).slab(-w, j * 1.25 + 0.04, 0, w, j * 1.25 + 1.21, 0.28); } },
  },
  /** A course of stone that runs round a building between its floors. */
  band: {
    size: [10, 0.9, 0.6], stretch: [1.5, 1.4, 1.4],
    fine: (m) => m.at(0.8).slab(-5, 0, 0, 5, 0.3, 0.3).at(1.02).slab(-5, 0.3, 0, 5, 0.9, 0.5), plain: (m) => m.at(0.95).box(-5, 0.1, 0, 5, 0.9, 0.45), // it runs on past the corner of a wall
  },
  /** Under the eaves: a moulding on a row of blocks. */
  cornice: {
    size: [10, 2, 1.5], stretch: [1.5, 1.4, 1.4],
    fine: (m) => { m.at(0.92).slab(-5, 0, 0, 5, 0.4, 0.35).at(0.78).slab(-5, 0.4, 0, 5, 1.2, 0.25).at(1).slab(-5, 1.2, 0, 5, 1.55, 1.15).at(1.06).slab(-5, 1.55, 0, 5, 2, 1.45); for (let i = 0; i < 8; i++) { const x = -4.375 + i * 1.25; m.at(0.95).box(x - 0.24, 0.55, 0.2, x + 0.24, 1.2, 1, 'kt'); } },
    plain: (m) => m.at(0.88).slab(-5, 0, 0, 5, 1.2, 0.4).at(1).slab(-5, 1.2, 0, 5, 2, 1.35),
  },
  /** A flat pier of brick or stone that stiffens a long wall. */
  pier: { size: [2, 12, 0.9], stretch: [1.5, 1.8, 1.5], fine: (m) => m.at(0.95).slab(-1, -1, 0, 1, 11.2, 0.7).at(1.05).slab(-1.15, -1, 0, 1.15, 1.2, 0.9).quad([-1, 11.2, 0.7], [1, 11.2, 0.7], [1, 12, 0], [-1, 12, 0]), plain: (m) => m.at(0.97).slab(-1, -1, 0, 1, 11.6, 0.7) },

  /** Dressed stone round a tall window: jambs, a flat arch with its keystone, and a sill. For `casement`. */
  surround: {
    size: [5.2, 8.2, 0.7], stretch: 1.35,
    fine: (m) => {
      m.at(1.04).slab(-2.45, 0, 0, 2.45, 0.5, 0.7).at(0.8).slab(-2, 0.5, 0, 2, 0.72, 0.5);
      for (const s of [-1, 1]) for (let j = 0; j < 6; j++) { const w = j % 2 ? 0.65 : 0.95, a = 1.65, y = 0.72 + j; m.at(0.96 + 0.07 * chance(j, s + 2)).slab(s < 0 ? -a - w : a, y + 0.02, 0, s < 0 ? -a : a + w, y + 0.98, 0.34); }
      for (let i = 0; i < 7; i++) { const k = i - 3, key = !k, x = k * 0.56, l = x - 0.28, r = x + 0.28, lean = 0.16; m.at(key ? 1.08 : 0.94 + 0.08 * (i % 2)).plate([[l * 1.0, 6.72], [r * 1.0, 6.72], [r + (k + 0.5) * lean, key ? 8.2 : 7.8], [l + (k - 0.5) * lean, key ? 8.2 : 7.8]], 0, key ? 0.55 : 0.38); }
    },
    plain: (m) => m.at(1.02).slab(-2.45, 0, 0, 2.45, 0.6, 0.6).at(0.97).slab(-2.5, 0.6, 0, -1.65, 6.72, 0.3).slab(1.65, 0.6, 0, 2.5, 6.72, 0.3).slab(-2.4, 6.72, 0, 2.4, 7.85, 0.36),
  },
  /** Two lights under two smaller ones, glazed in lead. Fits into `surround`, its foot at y = 0.7 there. */
  casement: {
    size: [3.4, 6.1, 0.35], stretch: 1.35,
    fine: (m) => { for (const [x0, x1] of [[-1.5, -0.1], [0.1, 1.5]]) { leads(m, x0, 0.2, x1, 3.9, 0.05, 3, 7); leads(m, x0, 4.2, x1, 5.9, 0.05, 3, 3); } m.at(0.95); frame(m, -1.7, 0, 1.7, 6.1, 0.2, 0.25); m.slab(-0.1, 0.2, 0, 0.1, 5.9, 0.28).slab(-1.5, 3.9, 0, 1.5, 4.2, 0.3); },
    plain: (m) => { m.at(0.8).slab(-1.7, 0, 0, 1.7, 6.1, 0.1); m.at(0.32); pane(m, -1.5, 0.2, 1.5, 3.9, 0.15); pane(m, -1.5, 4.2, 1.5, 5.9, 0.15); },
  },
  /** The same without dressed stone, in a plain wooden frame with a brick-high sill: for backs and humbler walls. */
  'window-tall': {
    size: [4, 6, 0.55], stretch: 1.4,
    fine: (m) => { for (const [x0, x1] of [[-1.55, -0.08], [0.08, 1.55]]) { leads(m, x0, 0.55, x1, 3.8, 0.05, 2, 4); leads(m, x0, 4.05, x1, 5.5, 0.05, 2, 2); } m.at(0.9); frame(m, -1.85, 0.25, 1.85, 5.8, 0.3, 0.3); m.slab(-0.08, 0.5, 0, 0.08, 5.5, 0.24).slab(-1.55, 3.8, 0, 1.55, 4.05, 0.26).at(1).slab(-2, 0, 0, 2, 0.3, 0.55).at(0.8).slab(-2, 5.7, 0, 2, 6, 0.42); },
    plain: (m) => { m.at(0.85).slab(-1.9, 0, 0, 1.9, 5.95, 0.14); m.at(0.34); pane(m, -1.55, 0.5, 1.55, 3.8, 0.2); pane(m, -1.55, 4.05, 1.55, 5.5, 0.2); },
  },
  /** A round-headed doorway of dressed stone between two flat pillars. For `door-arched`. */
  portal: {
    size: [8, 11.2, 1.1], stretch: 1.3,
    fine: (m) => {
      for (const s of [-1, 1]) { const a = s < 0 ? -3.5 : 2.3; for (let j = 0; j < 5; j++) m.at(0.96 + 0.08 * chance(j, s + 8)).slab(a, 0.9 + j * 1.2, 0, a + 1.2, 2.06 + j * 1.2, 0.6); m.at(1.04).slab(a - 0.2, -0.5, 0, a + 1.4, 0.9, 0.85).slab(a - 0.2, 6.9, 0, a + 1.4, 7.5, 0.9); }
      arch(m, 7.5, 2.3, 0.95, 0.6, 11);
      for (const s of [-1, 1]) m.at(0.9).quad([s > 0 ? 2.3 : -3.5, 7.5, 0.3], [s > 0 ? 3.5 : -2.3, 7.5, 0.3], [s > 0 ? 3.5 : -2, 10.4, 0.3], [s > 0 ? 2 : -3.5, 10.4, 0.3]);
      m.at(1).slab(-3.7, 10.35, 0, 3.7, 10.7, 0.8).at(1.08).slab(-4, 10.7, 0, 4, 11.2, 1.1);
    },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.98).slab(s < 0 ? -3.6 : 2.3, -0.5, 0, s < 0 ? -2.3 : 3.6, 7.5, 0.6); arch(m, 7.5, 2.3, 0.95, 0.6, 5); m.at(1.04).slab(-3.9, 10.4, 0, 3.9, 11.2, 1); },
  },
  /** Two panelled leaves under a fan of glass. */
  'door-arched': {
    size: [4.6, 9.8, 0.4], stretch: 1.3,
    fine: (m) => {
      m.at(0.7).plate(behind, 0, 0, true); m.at(0.25); lunette(m, 7.5, 2.1, 0.06, 10); m.at(0.85); for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; m.beam([0.4 * Math.cos(a), 7.5 + 0.4 * Math.sin(a), 0.1], [2.1 * Math.cos(a), 7.5 + 2.1 * Math.sin(a), 0.1], 0.1, 0.1, false); }
      arch(m, 7.5, 2.1, 0.2, 0.25, 11); m.at(0.7).slab(-2.3, 7.25, 0, 2.3, 7.6, 0.35);
      for (const s of [-1, 1]) { const a = s < 0 ? -2.2 : 0.04, b = a + 2.16; m.at(0.95).slab(a, 0, 0, b, 7.25, 0.14); for (const [y0, y1] of [[0.4, 2.2], [2.6, 4.6], [5, 6.9]]) { m.at(0.78).slab(a + 0.3, y0, 0.14, b - 0.3, y1, 0.17).at(1.1).slab(a + 0.5, y0 + 0.22, 0.17, b - 0.5, y1 - 0.22, 0.25); } m.at(0.35).lathe([[0, 3.5], [0.1, 3.6], [0.1, 3.75], [0, 3.85]], 6, undefined, s * 0.3, 0.26); }
    },
    plain: (m) => { m.at(0.7).plate(behind, 0, 0, true); m.at(0.3); lunette(m, 7.5, 2.2, 0.08, 5); m.at(0.92).slab(-2.25, 0, 0, 2.25, 7.5, 0.16); m.at(0.5); pane(m, -0.05, 0, 0.05, 7.3, 0.18); },
  },
  /** A window that stands up out of a roof. Its back goes into the slope, and `dormer-roof` covers it. */
  dormer: {
    size: [5, 6, 9], stretch: 1.35,
    fine: (m) => {
      for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const y = j * 0.72 - 0.6, x = s * 2.3, o = s * 2.42; const q: V[] = [[o, y, -4.5], [o, y, 4.3], [x, y + 0.72, 4.3], [x, y + 0.72, -4.5]]; m.at(0.85 + 0.1 * chance(j, s + 1)); if (s < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
      m.at(0.85).box(-2.4, -2, 3.9, 2.4, 4.4, 4.3, 'k').tri([-2.4, 4.4, 4.3], [2.4, 4.4, 4.3], [0, 6, 4.3]);
      const glass = (x0: number, x1: number) => { m.at(0.2); pane(m, x0, 0.9, x1, 4, 4.36); m.at(0.8); for (let j = 1; j < 4; j++) pane(m, x0, 0.9 + j * 0.775 - 0.03, x1, 0.9 + j * 0.775 + 0.03, 4.39); pane(m, (x0 + x1) / 2 - 0.03, 0.9, (x0 + x1) / 2 + 0.03, 4, 4.39); };
      glass(-1.5, -0.1); glass(0.1, 1.5);
      m.at(1).box(-1.75, 0.65, 4.3, -1.5, 4.2, 4.48, 'k').box(1.5, 0.65, 4.3, 1.75, 4.2, 4.48, 'k').box(-0.1, 0.9, 4.3, 0.1, 4, 4.45, 'k').box(-1.9, 4, 4.3, 1.9, 4.28, 4.5, 'k').box(-2, 0.45, 4.3, 2, 0.8, 4.5, 'k');
    },
    plain: (m) => { m.at(0.86).box(-2.4, -2, -4.5, 2.4, 4.4, 4.3, 'kbt').tri([-2.4, 4.4, 4.3], [2.4, 4.4, 4.3], [0, 6, 4.3]); m.at(0.3); pane(m, -1.5, 0.9, 1.5, 4, 4.36); },
  },
  'dormer-roof': {
    size: [6, 2.4, 10], stretch: 1.35,
    fine: (m) => { const n = 10; for (const s of [1, -1]) for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const z0 = -5 + i, z1 = z0 + 1, a = k / 3, b = (k + 1) / 3, x = (t: number) => s * t * 3, y = (t: number, l: number) => 2.2 * (1 - t) + l; m.at(0.95 + 0.1 * (chance(i, k + s) - 0.5)); const q: V[] = [[x(b), y(b, 0.2), z0], [x(b), y(b, 0.2), z1], [x(a), y(a, 0.06), z1], [x(a), y(a, 0.06), z0]], e: V[] = [[x(b), y(b, 0), z0], [x(b), y(b, 0), z1], [x(b), y(b, 0.2), z1], [x(b), y(b, 0.2), z0]]; if (s > 0) { m.quad(q[2], q[1], q[0], q[3]).at(0.5).quad(e[3], e[2], e[1], e[0]); } else { m.quad(q[0], q[1], q[2], q[3]).at(0.5).quad(e[0], e[1], e[2], e[3]); } } for (const s of [-1, 1]) m.at(0.6).beam([0, 2.15, 4.95], [s * 3, 0, 4.95], 0.5, 0.2); m.at(0.9).beam([0, 2.35, -5], [0, 2.35, 5], 0.35, 0.5).at(0.5).quad([0, 2.2, -5], [3, 0, -5], [3, 0, 5], [0, 2.2, 5]).quad([0, 2.2, 5], [-3, 0, 5], [-3, 0, -5], [0, 2.2, -5]); },
    plain: (m) => { m.at(0.93).quad([0, 2.35, 5], [3, 0.1, 5], [3, 0.1, -5], [0, 2.35, -5]).quad([-3, 0.1, 5], [0, 2.35, 5], [0, 2.35, -5], [-3, 0.1, -5]).at(0.6).tri([-3, 0.1, 5], [3, 0.1, 5], [0, 2.35, 5]); },
  },
  /** A room's window that hangs out over the street on brackets, with lights on three sides and a small roof. */
  oriel: {
    size: [8.4, 12, 3.4], stretch: 1.35,
    fine: (m) => {
      const A: V = [-4, 0, 0], B: V = [-2.6, 0, 2.7], C: V = [2.6, 0, 2.7], D: V = [4, 0, 0], at = ([x, , z]: V, y: number, o = 0): V => [x * (1 + o * 0.1), y, z + (z ? o : 0)];
      for (const [p, q, n] of [[A, B, 2], [B, C, 4], [C, D, 2]] as [V, V, number][]) {
        const on = (t: number, y: number, o = 0): V => { const a = at(p, y, o), b = at(q, y, o); return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; }, sheet = (t0: number, y0: number, t1: number, y1: number, o = 0) => m.quad(on(t0, y0, o), on(t1, y0, o), on(t1, y1, o), on(t0, y1, o));
        m.at(0.9); sheet(0, 2, 1, 4.6); m.at(0.22); sheet(0, 4.6, 1, 9.4); m.at(0.85); sheet(0, 9.4, 1, 10.2);
        for (let i = 0; i < n; i++) { m.at(1.08); sheet((i + 0.16) / n, 2.5, (i + 0.84) / n, 4.1, 0.1); }
        m.at(0.95); for (let i = 0; i <= n; i++) { const t = i / n, w = 0.13 / (n === 4 ? 5.2 : 3); sheet(Math.max(0, t - w), 4.6, Math.min(1, t + w), 9.4, 0.12); } sheet(0, 7.5, 1, 7.75, 0.12);
        m.at(0.55); for (let i = 0; i < n * 2; i++) { const t = (i + 0.5) / (n * 2); sheet(t - 0.008, 4.6, t + 0.008, 9.4, 0.04); } for (const y of [5.5, 6.5, 8.5]) sheet(0, y, 1, y + 0.06, 0.04);
        for (const [y0, y1, o] of [[1.7, 2.1, 0.25], [4.35, 4.65, 0.2], [9.4, 9.8, 0.2], [10.1, 10.5, 0.4]]) { m.at(1.02); sheet(0, y0, 1, y1, o); m.at(1.1).quad(on(0, y1, o), on(1, y1, o), on(1, y1, 0), on(0, y1, 0)).at(0.6).quad(on(0, y0, 0), on(1, y0, 0), on(1, y0, o), on(0, y0, o)); }
        for (let k = 0; k < 3; k++) { const s = (v: number): V[] => [p, q].map((c) => [c[0] * (1 - v * 0.75), 10.5 + v * 1.5, c[2] * (1 - v)] as unknown as V), lo = s(k / 3), hi = s((k + 1) / 3); m.at(0.7 + 0.08 * k).quad(lo[0], lo[1], hi[1], hi[0]); }
        m.at(0.7).tri(at(p, 1.7), [0, 1, 0], at(q, 1.7));
      }
      for (const x of [-2.4, 0, 2.4]) m.at(0.75).beam([x, 0.1, 0.1], [x, 0.9, 0.9], 0.4).beam([x, 0.9, 0.9], [x, 1.7, 2.3], 0.4);
    },
    plain: (m) => {
      const c: [number, number][] = [[-4, 0], [-2.6, 2.7], [2.6, 2.7], [4, 0]], wall = (y0: number, y1: number, k0 = 1, k1 = 1) => { for (let i = 0; i < 3; i++) m.quad([c[i][0] * k0, y0, c[i][1] * k0], [c[i + 1][0] * k0, y0, c[i + 1][1] * k0], [c[i + 1][0] * k1, y1, c[i + 1][1] * k1], [c[i][0] * k1, y1, c[i][1] * k1]); };
      m.at(0.7); wall(0.2, 1.7, 0.2, 1); m.at(0.95); wall(1.7, 4.6); m.at(0.42); wall(4.6, 9.4); m.at(0.92); wall(9.4, 10.5, 1, 1.05); m.at(0.78); wall(10.5, 12, 1.05, 0.15);
    },
  },
  /** A rail of wrought iron round a stone slab, before an upper window. */
  balcony: {
    size: [9, 4, 3.4], stretch: [1.4, 1.2, 1.3],
    fine: (m) => {
      m.at(1.3).box(-4.5, 0, 0, 4.5, 0.4, 3.3, 'k').at(0.9); const bar2 = (a: V, b: V) => m.beam(a, b, 0.12);
      bar2([-4.35, 3.8, 3.15], [4.35, 3.8, 3.15]); bar2([-4.35, 0.8, 3.15], [4.35, 0.8, 3.15]); for (const s of [-4.35, 4.35]) { bar2([s, 3.8, 0], [s, 3.8, 3.15]); bar2([s, 0.8, 0], [s, 0.8, 3.15]); }
      for (let i = 0; i <= 14; i++) { const x = -4.35 + (i * 8.7) / 14; m.beam([x, 0.4, 3.15], [x, 3.8, 3.15], 0.09, 0.09, false); if (i < 14) m.beam([x, 1.2, 3.15], [x + 0.31, 2.3, 3.15], 0.07, 0.07, false).beam([x + 0.31, 2.3, 3.15], [x + 0.62, 1.2, 3.15], 0.07, 0.07, false); }
      for (const s of [-4.35, 4.35]) for (let i = 0; i < 5; i++) m.beam([s, 0.4, i * 0.63], [s, 3.8, i * 0.63], 0.09, 0.09, false);
      for (const x of [-3.5, 3.5]) m.at(1.2).beam([x, -1.4, 0.1], [x, 0, 2.2], 0.4, 0.5);
    },
    plain: (m) => { m.at(1.25).box(-4.5, 0, 0, 4.5, 0.4, 3.3, 'k'); m.at(0.9).beam([-4.35, 3.8, 3.15], [4.35, 3.8, 3.15], 0.14); for (const x of [-4.35, 0, 4.35]) m.beam([x, 0.4, 3.15], [x, 3.8, 3.15], 0.12, 0.12, false); for (const x of [-4.35, 4.35]) m.beam([x, 3.8, 0], [x, 3.8, 3.15], 0.14, 0.14, false); for (const x of [-3.5, 3.5]) m.at(1.2).beam([x, -1.4, 0.1], [x, 0, 2.2], 0.4, 0.5, false); },
  },
  /** A shop's window on the ground floor, its lower shutter let down into a counter. */
  shopfront: {
    size: [12, 9, 2.6], stretch: [1.4, 1.2, 1.2],
    fine: (m) => {
      m.at(0.85).slab(-6, -0.5, 0, 6, 2.7, 0.45); for (let i = 0; i < 6; i++) m.at(1.05).slab(-5.7 + i * 1.95, 0.5, 0.45, -4.05 + i * 1.95, 2.2, 0.58);
      for (let k = 0; k < 2; k++) leads(m, -5.6 + k * 5.8, 3, -0.2 + k * 5.8, 7, 0.1, 6, 4);
      m.at(0.95); for (const x of [-6, -0.3, 5.5]) m.slab(x, 2.7, 0, x + (x === -0.3 ? 0.6 : 0.5), 7.3, 0.6); m.slab(-5.5, 2.7, 0, 5.5, 3, 0.55);
      m.at(1.06).slab(-6, 7.2, 0, 6, 8.5, 0.55).at(0.8).slab(-6.2, 8.5, 0, 6.2, 8.9, 1);
      for (let i = 0; i < 4; i++) m.at(1 + 0.1 * (chance(i, 4) - 0.5)).box(-5.5, 2.75, 0.55 + i * 0.5, 5.5, 2.95, 1.03 + i * 0.5); for (const x of [-4.8, 0, 4.8]) m.at(0.7).beam([x, 1.2, 0.5], [x, 2.75, 2.2], 0.18);
    },
    plain: (m) => { m.at(0.88).slab(-6, -0.5, 0, 6, 2.7, 0.5).slab(-6, 7.2, 0, 6, 8.9, 0.7); m.at(0.36); pane(m, -6, 2.7, 6, 7.2, 0.12); m.at(0.95); for (const x of [-6, -0.3, 5.5]) m.slab(x, 2.7, 0, x + 0.5, 7.2, 0.5); m.at(1).box(-5.5, 2.75, 0.5, 5.5, 2.95, 2.5); },
  },
  /** Cloth stretched from a wall over a stall, in stripes. y = 0 is the foot of its poles. */
  awning: {
    size: [12, 9.6, 5.4], stretch: [1.4, 1.2, 1.3],
    fine: (m) => {
      const n = 12, w = 12 / n, sag = (t: number) => 9.6 - 2.2 * t - 0.5 * Math.sin(t * Math.PI);
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const x0 = -6 + i * w, x1 = x0 + w, a = k / 4, b = (k + 1) / 4, z = (t: number) => t * 5; m.at(i % 2 ? 0.78 : 1.06).quad([x0, sag(b), z(b)], [x1, sag(b), z(b)], [x1, sag(a), z(a)], [x0, sag(a), z(a)]).at(0.55).quad([x1, sag(a), z(a)], [x1, sag(b), z(b)], [x0, sag(b), z(b)], [x0, sag(a), z(a)]); }
      for (let i = 0; i < n; i++) { const x0 = -6 + i * w, y = sag(1); m.at(i % 2 ? 0.74 : 1); m.quad([x0, y - 0.6, 5.05], [x0 + w, y - 0.6, 5.05], [x0 + w, y, 5], [x0, y, 5]).tri([x0, y - 0.6, 5.05], [x0 + w / 2, y - 0.95, 5.05], [x0 + w, y - 0.6, 5.05]); }
      for (const x of [-5.8, 5.8]) m.at(0.45).beam([x, 0, 4.95], [x, 7.35, 4.95], 0.2);
    },
    plain: (m) => { m.at(0.92).quad([-6, 7.2, 5], [6, 7.2, 5], [6, 9.6, 0], [-6, 9.6, 0]).quad([-6, 6.6, 5.02], [6, 6.6, 5.02], [6, 7.4, 5.02], [-6, 7.4, 5.02]).at(0.55).quad([6, 9.6, 0], [6, 7.2, 5], [-6, 7.2, 5], [-6, 9.6, 0]); for (const x of [-5.8, 5.8]) m.at(0.45).beam([x, 0, 4.95], [x, 7.3, 4.95], 0.2, 0.2, false); },
  },
  /** A broad brick stack that gathers the flues of several hearths, with a pot for each. Its foot goes down inside the roof. */
  'chimney-stack': {
    size: [7, 14, 3.2], stretch: [1.35, 1.8, 1.35],
    fine: (m) => {
      const n = 24, out = (k: number) => (k > n - 5 ? 0.12 * (k - n + 5) : k === 15 || k === 16 ? 0.14 : k % 2 ? 0.02 : 0);
      for (let k = 0; k < n; k++) { const a = (k * 11.6) / n, h = 11.6 / n, o = out(k); m.at(0.97 + 0.06 * Math.sin(k * 1.3)).box(-2.9 - o, a, -1.05 - o, 2.9 + o, a + h * 0.84, 1.05 + o).at(0.68).box(-2.86 - o, a + h * 0.84, -1 - o, 2.86 + o, a + h, 1 + o, 'tb'); }
      for (const s of [-1, 1]) for (const x of [-1.45, 1.45]) m.at(0.82).box(x - 1, 1, s > 0 ? 1.05 : -1.16, x + 1, 6.9, s > 0 ? 1.16 : -1.05, s > 0 ? 'k' : 'f');
      for (let i = 0; i < 4; i++) m.at(0.85).lathe([[0.55, 11.6], [0.46, 12.9], [0.58, 13.05], [0.58, 13.3 + 0.5 * (i % 2)], [0.42, 13.3 + 0.5 * (i % 2)], [0.42, 12.6], [0, 12.6]], 8, [0.92, 1, 0.8, 0.7, 0.35, 0.2], -2.1 + i * 1.4, 0);
    },
    plain: (m) => { m.at(0.93).box(-2.9, 0, -1.05, 2.9, 10.4, 1.05, 'tb').box(-3.3, 10.4, -1.45, 3.3, 11.6, 1.45); for (let i = 0; i < 4; i++) m.at(0.8).lathe([[0.52, 11.6], [0.54, 13.3 + 0.5 * (i % 2)], [0, 13.3 + 0.5 * (i % 2)]], 4, [0.85, 0.4], -2.1 + i * 1.4, 0); },
  },
  /** One bay of an open gallery along an upper floor: its boards, its rail, and the post that carries the next one up. */
  gallery: {
    size: [10, 10, 6], stretch: [1.35, 1.25, 1.3],
    fine: (m) => {
      m.at(0.9).box(-5, -0.9, 5.2, 5, 0, 5.9, 'lr').at(0.95).quad([-5, 0, 5.9], [5, 0, 5.9], [5, 0, 0], [-5, 0, 0]).at(0.5).quad([-5, -0.25, 0], [5, -0.25, 0], [5, -0.25, 5.9], [-5, -0.25, 5.9]);
      for (let i = 0; i < 5; i++) m.at(0.72).box(-4.6 + i * 2.2, -0.75, 0, -4.2 + i * 2.2, -0.25, 5.3, 'kt');
      m.at(0.9).lathe([[0.42, 0], [0.42, 0.5], [0.3, 0.6], [0.34, 3.4], [0.24, 3.6], [0.24, 7.6], [0.42, 8], [0.42, 8.4]], 8, undefined, -5 + 0.45, 5.5).box(-4.95, 8.4, 5.1, -4.15, 9.1, 5.9);
      for (const s of [[-4.2, -2.6], [5, 4]]) m.beam([s[0], 7.6, 5.5], [s[1], 9, 5.5], 0.35, 0.3, false);
      m.at(1.08).box(-4.3, 3.2, 5.3, 5, 3.5, 5.8, 'lr').box(-4.3, 0.35, 5.4, 5, 0.6, 5.7, 'lr');
      for (let i = 0; i < 11; i++) m.at(0.95).lathe([[0.1, 0.6], [0.2, 1.3], [0.09, 2], [0.14, 2.7], [0.1, 3.2]], 5, undefined, -3.8 + i * 0.83, 5.55);
    },
    plain: (m) => { m.at(0.88).box(-5, -0.9, 5.2, 5, 0, 5.9, 'lr').at(0.9).quad([-5, 0, 5.9], [5, 0, 5.9], [5, 0, 0], [-5, 0, 0]).at(0.5).quad([-5, -0.25, 0], [5, -0.25, 0], [5, -0.25, 5.9], [-5, -0.25, 5.9]).at(0.9).box(-4.85, 0, 5.2, -4.25, 9.1, 5.8, 'tb').at(1).box(-4.3, 3.2, 5.3, 5, 3.5, 5.8, 'lr'); m.at(0.9).beam([5, 7.6, 5.5], [4, 9, 5.5], 0.35, 0.3, false); for (let i = 0; i < 4; i++) m.beam([-3.4 + i * 2.5, 0.3, 5.55], [-3.4 + i * 2.5, 3.2, 5.55], 0.2, 0.2, false); },
  },
  /** A round arch high enough for a coach, of dressed stone. For a pair of `barn-door`. */
  'coach-arch': {
    size: [15, 15, 1.2], stretch: 1.3,
    fine: (m) => { for (const s of [-1, 1]) { const a = s < 0 ? -7 : 5.4; for (let j = 0; j < 5; j++) m.at(0.96 + 0.08 * chance(j, s + 30)).slab(s < 0 ? a - (j % 2 ? 0 : 0.35) : a, 1 + j * 1.3, 0, s < 0 ? a + 1.6 : a + 1.6 + (j % 2 ? 0 : 0.35), 2.26 + j * 1.3, 0.55); m.at(1.02).slab(a - 0.3, -0.5, 0, a + 1.9, 1, 0.9).at(1.05).slab(a - 0.25, 7.5, 0, a + 1.85, 8.05, 0.8); } arch(m, 8.05, 5.4, 1.15, 0.6, 15); },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.98).slab(s < 0 ? -7.1 : 5.4, -0.5, 0, s < 0 ? -5.4 : 7.1, 8.05, 0.55); arch(m, 8.05, 5.4, 1.15, 0.6, 6); },
  },
  /** Two leaves that fill `coach-arch`, one of them with a small door for people on foot. */
  'coach-doors': {
    size: [10.8, 13.45, 0.5], stretch: 1.3,
    fine: (m) => {
      const n = 12, top = (x: number) => 8.05 + Math.sqrt(Math.max(0, 5.4 ** 2 - x * x));
      for (let i = 0; i < n; i++) { const a = -5.4 + i * 0.9, b = a + 0.9; m.at(0.92 + 0.14 * chance(i, 50)).quad([a + 0.03, 0.1, 0.15], [b - 0.03, 0.1, 0.15], [b - 0.03, top(b), 0.15], [a + 0.03, top(a), 0.15]).at(0.45).quad([b - 0.03, 0.1, 0.12], [b + 0.03, 0.1, 0.12], [b + 0.03, top(b), 0.12], [b - 0.03, top(b), 0.12]); }
      for (let i = 0; i < 6; i++) { const a = -5.4 + i * 1.8, b = a + 1.8; m.at(0.8).quad([b, 0.1, 0.1], [a, 0.1, 0.1], [a, top(a), 0.1], [b, top(b), 0.1]); }
      for (const s of [-1, 1]) for (const y of [0.7, 4.6, 8.2]) m.at(0.78).slab(s < 0 ? -5.35 : 0.1, y, 0.15, s < 0 ? -0.1 : 5.35, y + 0.55, 0.32);
      m.at(0.55).slab(1.2, 0.2, 0.15, 1.38, 6.6, 0.4).slab(4.2, 0.2, 0.15, 4.38, 6.6, 0.4).slab(1.2, 6.5, 0.15, 4.38, 6.75, 0.4).at(0.35).slab(1.6, 3.2, 0.32, 1.9, 3.7, 0.45).slab(-0.07, 0.1, 0.15, 0.07, 13.4, 0.2);
      for (const s of [-1, 1]) for (const y of [0.97, 8.47]) for (let i = 0; i < 6; i++) m.at(0.4).slab(s * (0.8 + i * 0.85) - 0.09, y - 0.09, 0.32, s * (0.8 + i * 0.85) + 0.09, y + 0.09, 0.39);
    },
    plain: (m) => { m.at(0.88).lined((m) => { pane(m, -5.4, 0.1, 5.4, 8.05, 0.16); lunette(m, 8.05, 5.4, 0.16, 6); }); m.at(0.5); pane(m, -0.08, 0.1, 0.08, 13.2, 0.2); },
  },
  /** High in a warehouse wall: a beam with a pulley over a pair of hatches. */
  hoist: {
    size: [6, 11, 5], stretch: 1.3,
    fine: (m) => {
      m.at(0.6); frame(m, -2.6, 0, 2.6, 7.4, 0.4, 0.4); for (let i = 0; i < 6; i++) m.at(0.92 + 0.14 * chance(i, 77)).slab(-2.2 + i * 0.735 + 0.02, 0.4, 0, -1.465 + i * 0.735 - 0.02, 7, 0.16); for (const y of [1.2, 5.6]) m.at(0.72).slab(-2.2, y, 0.16, 2.2, y + 0.45, 0.28);
      m.at(0.75).beam([0, 9.6, -0.5], [0, 9.6, 4.8], 0.75, 0.6).beam([0, 7.6, 0.2], [0, 9.3, 2.4], 0.4); for (const z of [0.4, 4.5]) m.beam([-1.6, 9.8, z], [1.6, 9.8, z], 0.2, 0.2); m.at(0.45).lathe([[0, 8.5], [0.4, 8.6], [0.4, 8.85], [0, 8.95]], 8, undefined, 0, 4.2).beam([0.25, 8.7, 4.2], [0.25, 3.4, 4.2], 0.1, 0.1, false).beam([0, 8.6, 4.2], [0, 9.3, 4.2], 0.14).lathe([[0, 2.9], [0.2, 3], [0.2, 3.3], [0, 3.5]], 6, undefined, 0.25, 4.2);
      for (const s of [-1, 1]) { const q: V[] = [[s * 1.6, 9.7, 5], [s * 1.6, 9.7, 0], [0, 11, 0], [0, 11, 5]]; m.at(0.85); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); m.at(0.5); if (s > 0) m.quad(q[2], q[1], q[0], q[3]); else m.quad(q[0], q[1], q[2], q[3]); }
    },
    plain: (m) => { m.at(0.84).box(-2.5, 0, 0, 2.5, 7.3, 0.2).at(0.75).beam([0, 9.6, -0.5], [0, 9.6, 4.8], 0.75, 0.6).beam([-1.6, 9.8, 2.4], [1.6, 9.8, 2.4], 0.2, 0.2).beam([0, 7.1, 0.1], [0, 9.4, 2.4], 0.4, 0.4, false).at(0.8).quad([1.6, 9.7, 5], [1.6, 9.7, 0], [0, 11, 0], [0, 11, 5]).quad([0, 11, 5], [0, 11, 0], [-1.6, 9.7, 0], [-1.6, 9.7, 5]).at(0.45).beam([0.25, 8.9, 4.2], [0.25, 3, 4.2], 0.14, 0.14, false); },
  },
  /** One bay of an open market hall: brick piers that carry an arch, the same from both sides. */
  'market-arch': {
    size: [13, 13, 2.2], stretch: [1.25, 1.25, 1.3],
    fine: (m) => {
      m.at(0.9).box(-6.5, 6.8, -0.9, 6.5, 13, 0.9, 'fkb');
      const r = 5, cy = 6.8, n = 12, z = 0.9, p = (i: number, d: number): V => [r * Math.cos((i / n) * Math.PI), cy + r * Math.sin((i / n) * Math.PI), d];
      for (const s of [-1, 1]) { const a = s < 0 ? -6.5 : 5; m.at(0.9); if (s < 0) m.quad([-6.5, -0.6, -z], [-6.5, -0.6, z], [-6.5, 6.8, z], [-6.5, 6.8, -z]); else m.quad([6.5, -0.6, z], [6.5, -0.6, -z], [6.5, 6.8, -z], [6.5, 6.8, z]); for (let k = 0; k < 17; k++) m.at(0.95 + 0.06 * Math.sin(k * 2.1)).box(a, -0.6 + k * 0.435, -z, a + 1.5, -0.24 + k * 0.435, z, s < 0 ? 'bl' : 'br').at(0.68).box(s < 0 ? a : a + 0.05, -0.24 + k * 0.435, -z + 0.05, s < 0 ? a + 1.45 : a + 1.5, -0.165 + k * 0.435, z - 0.05, 'tblr'); m.at(1.06).box(s < 0 ? a : a - 0.15, 6.4, -z - 0.15, s < 0 ? a + 1.65 : a + 1.5, 6.8, z + 0.15).box(s < 0 ? a : a - 0.15, -0.6, -z - 0.15, s < 0 ? a + 1.65 : a + 1.5, 1, z + 0.15, 'b'); }
      for (let i = 0; i < n; i++) { const a = p(i, z), b = p(i + 1, z), up = (q: V): V => [q[0], 13, q[2]]; m.at(0.96).quad(a, up(a), up(b), b).quad(p(i + 1, -z), up(p(i + 1, -z)), up(p(i, -z)), p(i, -z)).at(0.66).quad(a, b, p(i + 1, -z), p(i, -z)); }
      for (const s of [1, -1]) for (let i = 0; i < 22; i++) { const q = (k: number, R: number): V => [s * R * Math.cos((k / 22) * Math.PI), cy + R * Math.sin((k / 22) * Math.PI), s * (z + 0.1)]; m.at(i % 2 ? 1.1 : 0.9).quad(q(i + 0.06, r), q(i + 0.06, r + 0.9), q(i + 0.94, r + 0.9), q(i + 0.94, r)); }
      for (const s of [1, -1]) for (const e of [-1, 1]) { const x0 = e * s < 0 ? -6.5 : 5, c: V[] = [[x0, 6.8, 0.9], [x0 + 1.5, 6.8, 0.9], [x0 + 1.5, 13, 0.9], [x0, 13, 0.9]]; m.at(0.96).quad(...(c.map(([x, y, d]) => [s * (s > 0 ? x : x), y, s * d]) as unknown as [V, V, V, V])); }
    },
    plain: (m) => { const z = 0.9, r = 5, n = 4, p = (i: number, d: number): V => [r * Math.cos((i / n) * Math.PI), 6.8 + r * Math.sin((i / n) * Math.PI), d]; m.at(1).quad([-6.5, 13, z], [6.5, 13, z], [6.5, 13, -z], [-6.5, 13, -z]); for (const a of [-6.5, 5]) m.at(0.95).box(a, -0.6, -z, a + 1.5, 13, z, 'tb'); for (let i = 0; i < n; i++) { const a = p(i, z), b = p(i + 1, z), c = p(i + 1, -z), d = p(i, -z), up = (q: V): V => [q[0], 13, q[2]]; m.at(0.96).quad(a, up(a), up(b), b).quad(c, up(c), up(d), d).at(0.66).quad(a, b, c, d); } },
  },
  /** A trestle heaped with goods, under two poles. `stall-cloth` goes over it. */
  stall: {
    size: [9, 8, 5], stretch: 1.3,
    fine: (m) => {
      for (const x of [-4.2, 4.2]) for (const z of [-2.2, 2.2]) m.at(0.75).beam([x, 0, z], [x, z > 0 ? 7.2 : 8, z], 0.24, 0.24, false); for (let i = 0; i < 5; i++) m.at(0.95 + 0.1 * (chance(i, 31) - 0.5)).box(-4, 2.7, -1 + i * 0.6, 4, 2.9, -0.45 + i * 0.6);
      for (const x of [-3, 3]) m.at(0.75).beam([x, 0, -0.9], [x, 2.7, 1.6], 0.2).beam([x, 0, 1.7], [x, 2.7, -0.7], 0.2);
      for (let i = 0; i < 4; i++) { const x = -3 + i * 2; m.at(0.85).lathe([[0.6, 2.9], [0.8, 3.5], [0.7, 3.5], [0.6, 3.25], [0, 3.6]], 8, [0.9, 1.1, 0.5, 1.25], x, 0.4 + 0.3 * (i % 2)); m.at(0.8).lathe([[0.55, 0], [0.75, 1], [0.65, 1], [0, 0.95]], 8, [0.9, 1.05, 0.55], x, 2 - 0.3 * (i % 2)); }
    },
    plain: (m) => { for (const x of [-4.2, 4.2]) for (const z of [-2.2, 2.2]) m.at(0.75).beam([x, 0, z], [x, z > 0 ? 7.2 : 8, z], 0.24, 0.24, false); m.at(0.92).box(-4, 2.6, -1, 4, 3.3, 2, 'b').at(0.85).box(-3.6, 0, 1.1, 3.6, 0.9, 2.4, 'b'); },
  },
  'stall-cloth': {
    size: [10.4, 2.6, 6.4], stretch: 1.3,
    fine: (m) => { const n = 10, w = 1.04; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const x0 = -5.2 + i * w, x1 = x0 + w, z = (t: number) => -3.2 + 6.4 * t, y = (t: number) => 2.5 - 1.2 * t - 0.3 * Math.sin(t * Math.PI), a = k / 4, b = a + 0.25; m.at(i % 2 ? 0.76 : 1.06).quad([x0, y(b), z(b)], [x1, y(b), z(b)], [x1, y(a), z(a)], [x0, y(a), z(a)]).at(0.55).quad([x1, y(a), z(a)], [x1, y(b), z(b)], [x0, y(b), z(b)], [x0, y(a), z(a)]); if (k === 3) m.at(i % 2 ? 0.74 : 1).quad([x0, 0.75, 3.2], [x1, 0.75, 3.2], [x1, 1.3, 3.2], [x0, 1.3, 3.2]).tri([x0, 0.75, 3.2], [x0 + w / 2, 0.4, 3.2], [x1, 0.75, 3.2]); } },
    plain: (m) => m.at(0.92).quad([-5.2, 1.3, 3.2], [5.2, 1.3, 3.2], [5.2, 2.5, -3.2], [-5.2, 2.5, -3.2]).quad([-5.2, 0.6, 3.2], [5.2, 0.6, 3.2], [5.2, 1.3, 3.2], [-5.2, 1.3, 3.2]).at(0.55).quad([5.2, 2.5, -3.2], [5.2, 1.3, 3.2], [-5.2, 1.3, 3.2], [-5.2, 2.5, -3.2]),
  },

  /** A round stack of hay, cut into on one side for the winter's feed. */
  haystack: {
    size: [16, 14, 16], stretch: 1.4,
    fine: (m) => {
      const s = 18, prof: [number, number][] = [[6.6, -0.5], [7.2, 1.5], [7.7, 4.5], [7.9, 6.6], [6.6, 8.4], [4.4, 10.6], [2, 12.6], [0, 13.8]];
      for (let k = 1; k < prof.length; k++) for (let i = 0; i < s; i++) { const p = (j: number, c: number): V => { const a = ((c % s) / s) * 6.28319, r = prof[j][0] * (1 + 0.035 * Math.sin((c % s) * 2.3 + j)) + (j === k - 1 && k > 1 ? 0.25 : 0); return [r * Math.cos(a), prof[j][1], r * Math.sin(a)]; }, a = p(k - 1, i), b = p(k - 1, i + 1), c = p(k, i + 1), d = p(k, i); m.at(0.84 + 0.035 * k + 0.1 * (chance(i, k + 60) - 0.5)).tri(a, d, c); m.tri(a, c, b); }
      for (let i = 0; i < 40; i++) { const a = chance(i, 61) * 6.28, r = 7.6 + 1 * chance(i, 62), t = chance(i, 63) * 3; m.at(1.05).beam([r * Math.cos(a) - 0.5 * Math.cos(t), 0.1, r * Math.sin(a) - 0.5 * Math.sin(t)], [r * Math.cos(a) + 0.5 * Math.cos(t), 0.35, r * Math.sin(a) + 0.5 * Math.sin(t)], 0.2, 0.35, false); }
    },
    plain: (m) => m.lathe([[6.8, -0.5], [7.9, 6.2], [4.5, 10.5], [0, 13.8]], 7, [0.88, 1, 1.05]),
  },
  /** A cloth tied down over a haystack against the rain. */
  tarp: {
    size: [16, 8, 16], stretch: 1.4,
    fine: (m) => { const s = 18, prof: [number, number][] = [[8.15, 0.3], [6.9, 2.1], [4.7, 4.3], [2.2, 6.3], [0, 7.5]]; for (let k = 1; k < prof.length; k++) for (let i = 0; i < s; i++) { const p = (j: number, c: number): V => { const q = c % s, a = (q / s) * 6.28319, r = prof[j][0] * (1 + 0.035 * Math.sin(q * 2.3 + j)) + 0.15; return [r * Math.cos(a), prof[j][1] + (j ? 0 : 0.5 * (q % 2)), r * Math.sin(a)]; }, a = p(k - 1, i), b = p(k - 1, i + 1), c = p(k, i + 1), d = p(k, i); m.at(0.9 + 0.08 * (i % 2)).tri(a, d, c); m.tri(a, c, b); } for (let i = 0; i < 6; i++) { const a = i * 1.047; m.at(0.5).beam([8.3 * Math.cos(a), 0.8, 8.3 * Math.sin(a)], [8 * Math.cos(a), -5.5, 8 * Math.sin(a)], 0.14, 0.14, false); } },
    plain: (m) => { m.lathe([[8.2, 0.4], [4.8, 4.4], [0, 7.5]], 7, [0.92, 0.95]); for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a); m.at(0.6).quad([8.1 * c + 0.07 * s, -5.5, 8.1 * s - 0.07 * c], [8.3 * c + 0.07 * s, 0.8, 8.3 * s - 0.07 * c], [8.3 * c - 0.07 * s, 0.8, 8.3 * s + 0.07 * c], [8.1 * c - 0.07 * s, -5.5, 8.1 * s + 0.07 * c]); } },
  },
  /** A bay of hedge, clipped flat on top and sides. */
  hedge: {
    size: [9, 4.6, 3.4], stretch: [1.35, 1.35, 1.3],
    fine: (m) => {
      m.at(0.55).box(-4.5, -0.5, -1.3, 4.5, 4.2, 1.3, 'b');
      const puff = (c: V, n: V, r: number, t: number) => { const u: V = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [n[2], 0, -n[0]], v: V = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], p = (i: number): V => { const a = (i % 5) * 1.2566 + t * 6; return [0, 1, 2].map((k) => c[k] + r * (u[k] * Math.cos(a) + v[k] * Math.sin(a))) as unknown as V; }, top: V = [c[0] + n[0] * 0.38, c[1] + n[1] * 0.38, c[2] + n[2] * 0.38]; for (let i = 0; i < 5; i++) m.tri(top, p(i), p(i + 1)); };
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) for (const s of [1, -1]) { m.at(0.72 + 0.1 * j + 0.16 * chance(i, j + s + 40)); puff([-4 + i + (j % 2 ? 0.25 : -0.1), 0.5 + j * 1.05, s * 1.3], [0, 0, s], 0.72, chance(i, j + 44)); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { m.at(1.06 + 0.16 * chance(i, j + 50)); puff([-4 + i, 4.2, -0.95 + j * 0.95], [0, 1, 0], 0.7, chance(j, i + 51)); }
      for (const s of [1, -1]) for (let j = 0; j < 4; j++) { m.at(0.8 + 0.08 * j); for (const z of [-0.6, 0.6]) puff([s * 4.15, 0.6 + j * 1.05, z], [s, 0, 0], 0.7, chance(j, 57)); }
    },
    plain: (m) => m.at(0.82).box(-4.5, -0.5, -1.55, 4.5, 4.4, 1.55, 'bt').at(1.08).quad([-4.5, 4.4, 1.55], [4.5, 4.4, 1.55], [4.5, 4.4, -1.55], [-4.5, 4.4, -1.55]),
  },

  /** Places where paint has come off old boards. */
  peel: {
    size: [8, 9, 0.35], stretch: 1.5, plain: 'bare', keep: 1.6,
    fine: (m) => { for (let i = 0; i < 9; i++) { const x = -3.4 + 6.8 * chance(i, 120), y = 0.9 * Math.floor(1 + 8 * chance(i, 121)), w = 0.35 + 0.5 * chance(i, 122), h = 0.34; m.at(0.95 + 0.2 * chance(i, 123)).plate([[x - w, y + 0.1], [x - w * 0.3, y + 0.03], [x + w * 0.6, y + 0.08], [x + w, y + 0.3], [x + w * 0.5, y + 0.1 + h * 1.9], [x - w * 0.2, y + 0.1 + h * 1.5], [x - w * 0.8, y + 0.1 + h * 1.8]], 0.3, 0.3); } },
  },
  /** Iron bars before a small window. */
  bars: { size: [2.2, 2.4, 0.5], stretch: 1.5, fine: (m) => { for (let i = 0; i < 5; i++) m.beam([-0.9 + i * 0.45, 0, 0.4], [-0.9 + i * 0.45, 2.4, 0.4], 0.1); for (const y of [0.3, 2.1]) m.slab(-1.1, y - 0.07, 0, 1.1, y + 0.07, 0.46); }, plain: (m) => { for (let i = 0; i < 5; i++) m.beam([-0.9 + i * 0.45, 0, 0.4], [-0.9 + i * 0.45, 2.4, 0.4], 0.1, 0.1, false); } },
};
