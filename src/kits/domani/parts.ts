// What Arad Doman is built of. From the books: square wooden houses with a ridge at every floor, balconies, boardwalks and
// a great banner on every building; walls of thick logs in the hills. How boards and logs go together follows common old
// carpentry. The rest is ours.
import type { Form, Forms } from '../format';
import { turned } from '../domes';
import { chance, type Model, type V } from '../model';
import { SLATES, hipped, pitched } from '../roofs';
import { parts as west } from '../two-rivers/parts';
import { parts as andor } from '../andor/parts';
import { banners } from './banners';
import { grounds } from './grounds';
import { harbour } from '../ships/harbour';
import { ships } from '../ships/hulls';

const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A square frame on a wall. */
const frame = (m: Model, x0: number, y0: number, x1: number, y1: number, w: number, z: number) => m.slab(x0, y0, -0.35, x0 + w, y1, z).slab(x1 - w, y0, -0.35, x1, y1, z).slab(x0 + w, y1 - w, -0.35, x1 - w, y1, z).slab(x0 + w, y0, -0.35, x1 - w, y0 + w, z);
/** Dark glass behind bars, nx by ny panes. */
function glass(m: Model, x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, bar = 0.06) {
  m.at(0.2); pane(m, x0, y0, x1, y1, 0.08); m.at(0.9);
  for (let i = 1; i < nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; pane(m, x - bar, y0, x + bar, y1, 0.16); }
  for (let j = 1; j < ny; j++) { const y = y0 + ((y1 - y0) * j) / ny; pane(m, x0, y - bar, x1, y + bar, 0.16); }
}
/** A round log or pole from a to b along x or z, with pale ends. */
function rod(m: Model, a: V, b: V, r: number, sides: number, ends = 1.3) {
  const along = a[0] !== b[0], p = (c: V, i: number): V => { const t = (i / sides) * 6.28319, u = r * Math.cos(t), v = r * Math.sin(t); return along ? [c[0], c[1] + v, c[2] - u] : [c[0] + u, c[1] + v, c[2]]; }, was = m.tone;
  for (let i = 0; i < sides; i++) m.at(was * (0.86 + 0.2 * Math.sin((i + 0.5) * 6.28319 / sides))).quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i)).at(was * ends).tri(a, p(a, i + 1), p(a, i)).tri(b, p(b, i), p(b, i + 1));
  m.at(was);
}
/** A leaf of a door or shutter with a raised lozenge in it. */
const leaf = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, w = (x1 - x0) / 2 - 0.22, h = Math.min((y1 - y0) / 2 - 0.22, w * 2);
  m.at(1).slab(x0, y0, 0, x1, y1, z).at(0.72); pane(m, x0 + 0.15, y0 + 0.15, x1 - 0.15, y1 - 0.15, z + 0.02);
  m.at(1.22).plate([[x + w, y], [x, y + h], [x - w, y], [x, y - h]], z, z + 0.1);
};

const SHAKES = { ...SLATES, wide: 1.15, shows: 1.7, lip: 0.24, mix: 0.13 }, shake = pitched(SHAKES, [12, 16, 38]);

/** The ridge that runs round a house at each floor: a frieze, the ends of the joists, and a ledge with a slope on it to shed rain. */
const RIDGE: Form = {
  size: [24, 2.6, 1.9], stretch: [1.8, 1.4, 1.4],
  fine: (m) => {
    m.at(0.9).quad([12, 0, 0], [-12, 0, 0], [-12, 2.6, 0.1], [12, 2.6, 0.1]).at(0.95).slab(-12, 0, 0, 12, 0.45, 0.45).at(0.55).slab(-12, 0.45, 0, 12, 1.15, 0.3);
    for (let i = 0; i < 16; i++) { const x = -12 + (i + 0.5) * 1.5; m.at(0.92).box(x - 0.27, 0.5, 0.2, x + 0.27, 1.15, 1.35, 'kt'); }
    m.at(1.16).slab(-12, 1.15, 0, 12, 1.55, 1.9);
    for (let k = 0; k < 3; k++) { const z = (t: number) => 1.9 - 1.75 * t, y = (t: number) => 1.55 + 1.05 * t, a = k / 3, b = (k + 1) / 3; for (let i = 0; i < 24; i++) { const x = -12 + i; m.at(0.98 + 0.16 * (chance(i, k + 3) - 0.5)).quad([x, y(a) + 0.1, z(a)], [x + 1, y(a) + 0.1, z(a)], [x + 1, y(b), z(b)], [x, y(b), z(b)]); } m.at(0.6).quad([-12, y(a), z(a)], [12, y(a), z(a)], [12, y(a) + 0.1, z(a)], [-12, y(a) + 0.1, z(a)]); }
  },
  plain: (m) => m.at(0.9).quad([12, 0, 0], [-12, 0, 0], [-12, 2.6, 0.1], [12, 2.6, 0.1]).at(0.68).slab(-12, 0, 0, 12, 1.15, 0.5).at(1.16).slab(-12, 1.15, 0, 12, 1.55, 1.9).at(0.98).quad([-12, 1.55, 1.9], [12, 1.55, 1.9], [12, 2.6, 0.15], [-12, 2.6, 0.15]),
};
/** Turned posts and rails round a floor of boards, on brackets. The boards are at y = 2.2. */
const balcony = (rich: boolean) => (m: Model) => {
  for (const x of [-4.6, 0, 4.6]) { m.at(0.8).box(x - 0.2, 1.45, 0, x + 0.2, 1.8, 3.9, 'kt'); if (rich) m.beam([x, 0.1, 0.1], [x, 0.95, 1.1], 0.34, 0.34).beam([x, 0.95, 1.1], [x, 1.5, 3], 0.34, 0.34); else m.beam([x, 0.1, 0.1], [x, 1.5, 3], 0.34, 0.34, false); }
  if (rich) for (let i = 0; i < 6; i++) m.at(1 + 0.12 * (chance(i, 2) - 0.5)).box(-5.7, 1.8, i * 0.7, 5.7, 2.15, i * 0.7 + 0.66, i === 5 ? 'k' : i ? 'kf' : 'f'); else m.at(1).box(-5.7, 1.8, 0, 5.7, 2.15, 4.2);
  m.at(1.2).box(-5.9, 5.1, 3.8, 5.9, 5.4, 4.3); for (const s of [-1, 1]) m.box(s * 5.65 - 0.2, 5.1, 0, s * 5.65 + 0.2, 5.4, 3.8, 'kf');
  for (const x of rich ? [-5.6, 0, 5.6] : [-5.6, 5.6]) m.at(1.1).box(x - 0.24, 2.15, 3.8, x + 0.24, rich ? 5.95 : 5.1, 4.28, 'b');
  if (!rich) { m.at(0.8); pane(m, -5.3, 2.5, 5.3, 4.6, 4.05); return; }
  const post = (x: number, z: number) => m.at(1.02).lathe([[0.1, 2.15], [0.2, 2.9], [0.08, 3.7], [0.17, 4.5], [0.1, 5.1]], 5, [0.95, 1.05, 0.95, 1.1], x, z);
  for (let i = 0; i < 14; i++) if (Math.abs(-5.1 + i * 0.785) > 0.3) post(-5.1 + i * 0.785, 4.05);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) post(s * 5.65, 0.6 + i * 0.85);
};
/** Boards laid like the scales of a fish, each over the one below. */
const LAP: Form = {
  size: [24, 10, 0.35], stretch: 1.8, plain: 'bare',
  fine: (m) => { const n = 13, h = 10 / n; for (let j = 0; j < n; j++) { const y = j * h, cuts = [-12, -7 + 6 * chance(j, 8), 2 + 7 * chance(j, 9), 12]; m.at(0.5).quad([-12, y, 0.02], [12, y, 0.02], [12, y, 0.3], [-12, y, 0.3]); for (let i = 0; i < 3; i++) m.at(0.99 + 0.14 * (chance(j, i + 5) - 0.5)).quad([cuts[i] + 0.02, y, 0.3], [cuts[i + 1] - 0.02, y, 0.3], [cuts[i + 1] - 0.02, y + h, 0.08], [cuts[i] + 0.02, y + h, 0.08]);  } },
};
/** Logs and the clay between them. Nothing of it shows from afar but their colour. */
const LOGS: Form = {
  size: [14, 10, 0.8], stretch: [1.5, 1.4, 1.3], plain: 'bare', keep: 1.1,
  fine: (m) => {
    const n = 9, h = 10 / n;
    m.at(1.32); pane(m, -7, 0, 7, 10, 0.12);
    for (let j = 0; j < n; j++) { const y = (j + 0.5) * h, r = h * 0.49, t = 0.98 + 0.16 * (chance(j, 4) - 0.5), p = (k: number): [number, number] => { const a = -1.35 + (k / 5) * 2.7; return [y + r * Math.sin(a), 0.08 + 0.72 * Math.cos(a)]; }; for (let k = 0; k < 5; k++) { const [y0, z0] = p(k), [y1, z1] = p(k + 1); m.at(t * (0.68 + 0.1 * k)).quad([-7, y0, z0], [7, y0, z0], [7, y1, z1], [-7, y1, z1]); } }
  },
};
/** Where two log walls cross, their ends run on past each other. Stands on the corner itself. */
const CROSSING: Form = {
  size: [4.2, 10, 4.2], stretch: [1.3, 1.4, 1.3],
  fine: (m) => { const n = 9, h = 10 / n; for (let j = 0; j < n; j++) { const y = (j + 0.5) * h, long = 1.85 + 0.25 * chance(j, 12), a = m.at(0.98 + 0.14 * (chance(j, 13) - 0.5)); if (j % 2) rod(a, [-long, y, 0], [long, y, 0], 0.56, 7); else rod(a, [0, y, -long], [0, y, long], 0.56, 7); } },
  plain: (m) => m.at(0.94).box(-1.9, 0, -0.5, 1.9, 9.95, 0.5, 'b').box(-0.5, 0, -1.9, 0.5, 9.95, 1.9, 'b'),
};
/** Marquetry. Two woods, laid in the same place: see `inlay-pale`. */
const star = (m: Model, x: number, y: number, r: number, z: number, lean = 0) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28319 + lean, R = i % 2 ? r * 0.72 : r, p = (t: number, q: number): V => [x + q * Math.cos(t), y + q * Math.sin(t), z]; m.at(i % 2 ? 0.9 : 1.05).tri([x, y, z], p(a - 0.26, r * 0.4), p(a, R)).at(i % 2 ? 0.78 : 0.92).tri([x, y, z], p(a, R), p(a + 0.26, r * 0.4)); } };

export const parts: Forms = {
  thatch: west.thatch, 'thatch-end': west['thatch-end'], 'barn-door': west['barn-door'], 'window-small': west['window-small'], chimney: west.chimney, footing: west.footing,
  shopfront: { ...andor.shopfront, stretch: [1.4, 1.5, 1.2] }, awning: andor.awning, ...banners, ...grounds,
  shakes: shake.bay, 'shakes-end': shake.end, 'shake-hip': hipped(SHAKES, [33, 11, 28]),
  lap: LAP, logs: LOGS, 'log-crossing': CROSSING, ridge: RIDGE,
  /** A board up the edge of a wall. Its other edge is round the corner, on the next wall. */
  edge: { size: [1, 24, 0.5], stretch: [1.6, 2.8, 1.3], fine: (m) => { m.at(1.12).slab(-0.5, 0, 0, 0.5, 24, 0.42); }, plain: 'bare' },
  /** A bay of the low wall round a flat roof. z = 0 is its outer face. */
  rim: {
    size: [24, 2.8, 0.9], stretch: [1.8, 1.5, 1.3],
    fine: (m) => { m.at(0.9).box(-12, 0, -0.55, 12, 2.4, -0.15, 'btlr').at(1.15).box(-12, 2.4, -0.75, 12, 2.8, 0.1, 'lr'); for (let i = 0; i < 12; i++) { const x = -11 + i * 2; m.at(1.06).box(x - 0.85, 0.35, -0.15, x + 0.85, 2.1, -0.05, 'kb').at(0.6); pane(m, x - 0.05, 0.6, x + 0.05, 1.9, -0.03); } },
    plain: (m) => m.at(0.96).box(-12, 0, -0.55, 12, 2.4, -0.1, 'btlr').at(1.15).box(-12, 2.4, -0.75, 12, 2.8, 0.1, 'lr'),
  },
  /** The boards of a flat roof, tarred at the seams. */
  deck: {
    size: [32, 0.3, 32], stretch: 2.2,
    fine: (m) => { m.at(0.5).quad([-16, 0.1, 16], [16, 0.1, 16], [16, 0.1, -16], [-16, 0.1, -16]); for (let i = 0; i < 28; i++) for (let k = 0; k < 2; k++) { const x = -16 + (i * 32) / 28, c = -6 + 12 * chance(i, 21), z0 = k ? -16 : c + 0.06, z1 = k ? c - 0.06 : 16; m.at(1 + 0.16 * (chance(i, k + 22) - 0.5)).quad([x + 0.06, 0.28, z1], [x + 1.08, 0.28, z1], [x + 1.08, 0.28, z0], [x + 0.06, 0.28, z0]); } },
    plain: (m) => m.at(0.84).quad([-16, 0.25, 16], [16, 0.25, 16], [16, 0.25, -16], [-16, 0.25, -16]),
  },
  /** Over the head of the stairs: a hut with a sloping lid. */
  hut: {
    size: [6.4, 8.4, 8], stretch: 1.4,
    fine: (m) => { m.at(0.94).box(-2.9, 0, -3.6, 2.9, 6.4, 3.6, 'bt').at(0.9).quad([-2.9, 6.4, 3.6], [2.9, 6.4, 3.6], [2.9, 8, 3.6], [-2.9, 8, 3.6]).tri([2.9, 6.4, 3.6], [2.9, 6.4, -3.6], [2.9, 8, 3.6]).tri([-2.9, 6.4, -3.6], [-2.9, 6.4, 3.6], [-2.9, 8, 3.6]);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.at(0.6).box(s * 2.9 - 0.04, i * 1.05 + 0.6, -3.6, s * 2.9 + 0.04, i * 1.05 + 0.68, 3.6, 'bt');
      m.at(1.05).beam([0, 6.45, -4], [0, 8.2, 4], 0.3, 6.4).at(0.3); pane(m, -1.5, 0, 1.5, 6.6, 3.63); m.at(1.1).box(-1.35, 0, 3.6, 1.35, 6.4, 3.72, 'kb').at(0.7); for (const x of [-0.45, 0.45]) pane(m, x - 0.04, 0.1, x + 0.04, 6.3, 3.74); },
    plain: (m) => m.at(0.94).box(-2.9, 0, -3.6, 2.9, 6.4, 3.6, 'bt').at(0.9).quad([-2.9, 6.4, 3.6], [2.9, 6.4, 3.6], [2.9, 8, 3.6], [-2.9, 8, 3.6]).tri([2.9, 6.4, 3.6], [2.9, 6.4, -3.6], [2.9, 8, 3.6]).tri([-2.9, 6.4, -3.6], [-2.9, 6.4, 3.6], [-2.9, 8, 3.6]).at(1.05).beam([0, 6.45, -4], [0, 8.2, 4], 0.3, 6.4),
  },

  /** Two lights between shutters, under a carved head. */
  window: {
    size: [6, 6, 0.75], stretch: 1.4,
    fine: (m) => { glass(m, -1.5, 0.6, -0.08, 5, 2, 3); glass(m, 0.08, 0.6, 1.5, 5, 2, 3); m.at(1.1); frame(m, -1.75, 0.35, 1.75, 5.2, 0.25, 0.34); m.slab(-0.09, 0.6, -0.35, 0.09, 5, 0.3); for (const s of [-1, 1]) leaf(m, s > 0 ? 1.8 : -2.95, 0.5, s > 0 ? 2.95 : -1.8, 5.05, 0.22); m.at(1.15).slab(-2.1, 0, -0.35, 2.1, 0.35, 0.7).slab(-2.2, 5.2, -0.35, 2.2, 5.45, 0.6).at(1.05).plate([[-1.8, 5.45], [1.8, 5.45], [0.9, 5.75], [0, 6], [-0.9, 5.75]], 0, 0.3); },
    plain: (m) => { m.at(0.98).slab(-2.95, 0.4, -0.35, 2.95, 5.1, 0.2).at(0.26); pane(m, -1.5, 0.6, 1.5, 5, 0.3); m.at(1.12).slab(-2.1, 0, -0.35, 2.1, 0.4, 0.6).slab(-2.1, 5.15, -0.35, 2.1, 5.75, 0.5); },
  },
  /** A window large enough to walk through. */
  'window-door': {
    size: [5.6, 8.6, 0.75], stretch: 1.4,
    fine: (m) => { for (const [a, b] of [[-1.9, -0.1], [0.1, 1.9]]) { glass(m, a, 1.6, b, 6.3, 2, 4); glass(m, a, 6.65, b, 7.7, 2, 1); m.at(0.95); pane(m, a, 0, b, 1.6, 0.2); m.at(1.2).plate([[(a + b) / 2 + 0.65, 0.8], [(a + b) / 2, 1.3], [(a + b) / 2 - 0.65, 0.8], [(a + b) / 2, 0.3]], 0.2, 0.3); } m.at(1.08); frame(m, -2.3, 0, 2.3, 8, 0.4, 0.4); m.slab(-0.1, 0, 0, 0.1, 7.7, 0.34).slab(-1.9, 6.3, 0, 1.9, 6.65, 0.36).at(1.16).slab(-2.7, 7.95, 0, 2.7, 8.25, 0.72).at(1.04).plate([[-2.2, 8.25], [2.2, 8.25], [0, 8.6]], 0, 0.4); },
    plain: (m) => { m.at(1.04).slab(-2.3, 0, 0, 2.3, 8, 0.3).at(0.27); pane(m, -1.9, 1.6, 1.9, 7.7, 0.36); m.at(1.14).slab(-2.6, 7.95, 0, 2.6, 8.45, 0.6); },
  },
  /** A carved door under a light. */
  door: {
    size: [5.4, 8.8, 0.9], stretch: 1.35,
    fine: (m) => { leaf(m, -1.85, 0, -0.03, 3, 0.2); leaf(m, -1.85, 3.05, -0.03, 6.8, 0.2); leaf(m, 0.03, 0, 1.85, 3, 0.2); leaf(m, 0.03, 3.05, 1.85, 6.8, 0.2); glass(m, -1.85, 7.1, 1.85, 8, 5, 1); m.at(1.1); frame(m, -2.3, -0.4, 2.3, 8.3, 0.42, 0.45); m.slab(-1.9, 6.8, 0, 1.9, 7.1, 0.42).at(1.16).slab(-2.7, 8.3, 0, 2.7, 8.75, 0.9).at(0.35).lathe([[0, 3.25], [0.12, 3.35], [0.12, 3.5], [0, 3.6]], 6, undefined, 0.3, 0.35); },
    plain: (m) => { m.at(1.05).slab(-2.3, -0.2, -0.4, 2.3, 8.3, 0.3).at(0.85); pane(m, -1.9, 0, 1.9, 6.9, 0.36); m.at(0.28); pane(m, -1.9, 7.1, 1.9, 8, 0.36); m.at(1.15).slab(-2.6, 8.3, 0, 2.6, 8.75, 0.8); },
  },
  balcony: { size: [11.8, 6, 4.3], stretch: [1.6, 1.25, 1.3], fine: balcony(true), plain: balcony(false) },
  /** A bay of boardwalk before a house, with its back to the wall. */
  'walk-boards': {
    size: [10, 1.1, 7], stretch: [1.5, 1.4, 1.4],
    fine: (m) => { m.at(0.5).box(-5, -1, 0, 5, 0.75, 6.6); for (let i = 0; i < 12; i++) { const x = -5 + (i * 10) / 12; m.at(1 + 0.2 * (chance(i, 33) - 0.5)).box(x + 0.04, 0.78, 0, x + 0.8, 1.05 + 0.04 * chance(i, 34), 6.9 + 0.1 * chance(i, 35), 'kb'); } for (const x of [-3.3, 0, 3.3]) m.at(0.85).box(x - 0.3, -1, 6.1, x + 0.3, 0.75, 6.8, 'kb'); },
    plain: (m) => m.at(0.6).box(-5, -1, 0, 5, 0.8, 6.8, 't').at(0.98).box(-5, 0.8, 0, 5, 1.08, 6.95),
  },
  /** A turned wooden pillar. */
  pillar: {
    size: [2.4, 14, 2.4], stretch: [1.6, 1.8, 1.6],
    fine: (m) => { m.at(1).box(-1.15, -0.5, -1.15, 1.15, 0.9, 1.15, 'b').lathe([[1, 0.9], [1.02, 1.4], [0.72, 1.7], [0.82, 4.2], [0.9, 4.5], [0.9, 4.8], [0.78, 5.1], [0.68, 11.6], [0.9, 11.9], [0.9, 12.2], [0.72, 12.4], [1.05, 13.1]], 12, [1.05, 0.85, 1, 0.9, 1.1, 0.85, 1, 0.85, 1.1, 0.8, 1]).at(1.08).box(-1.2, 13.1, -1.2, 1.2, 14, 1.2); },
    plain: (m) => m.at(1).box(-1.1, -0.5, -1.1, 1.1, 1.2, 1.1, 'b').lathe([[0.82, 1.2], [0.72, 13.1]], 6).at(1.06).box(-1.15, 13.1, -1.15, 1.15, 14, 1.15),
  },
  /** The dark ground of an inlaid wall, in panels. */
  inlay: { size: [10, 9, 0.3], stretch: 1.5, plain: 'bare', fine: (m) => { m.at(0.96).slab(-5, 0, 0, 5, 9, 0.16).at(1.15); frame(m, -5, 0, 5, 9, 0.35, 0.3); m.at(0.8); for (const y of [2.2, 6.9]) m.slab(-4.65, y, 0, 4.65, y + 0.2, 0.24); } },
  /** What is let into it: stars over a row of waves. */
  'inlay-pale': {
    size: [10, 9, 0.3], stretch: 1.5, plain: 'bare', keep: 1.2,
    fine: (m) => { for (const x of [-2.5, 2.5]) star(m, x, 4.65, 1.9, 0.2); star(m, 0, 4.65, 0.75, 0.2, 0.39); for (const x of [-4.2, 4.2]) star(m, x, 3, 0.35, 0.2); for (let i = 0; i < 8; i++) { const x = -4.06 + i * 1.16; m.at(0.95).tri([x - 0.55, 0.6, 0.2], [x + 0.55, 0.6, 0.2], [x + 0.42, 1.85, 0.2]).at(1.05).tri([x - 0.5, 7.3, 0.2], [x, 7.25, 0.2], [x, 8.45, 0.2]).at(0.88).tri([x, 7.25, 0.2], [x + 0.5, 7.3, 0.2], [x, 8.45, 0.2]); } },
  },
  /** A bay of roof over a porch, its high edge on the wall. */
  'porch-roof': {
    size: [12, 4.5, 11], stretch: 1.5,
    fine: (m) => { const k = 7, z = (t: number) => 11 * t, y = (t: number) => 4.5 - 4.1 * t; for (let j = 0; j < k; j++) for (let i = 0; i < 10; i++) { const x = -6 + i * 1.2 + (j % 2 ? 0.2 : 0), a = j / k, b = (j + 1) / k; m.at(0.98 + 0.2 * (chance(i, j + 41) - 0.5)).quad([x, y(b) + 0.22, z(b)], [Math.min(6, x + 1.17), y(b) + 0.22, z(b)], [Math.min(6, x + 1.17), y(a), z(a)], [x, y(a), z(a)]).at(0.5).quad([x, y(b), z(b)], [Math.min(6, x + 1.17), y(b), z(b)], [Math.min(6, x + 1.17), y(b) + 0.22, z(b)], [x, y(b) + 0.22, z(b)]); } m.at(0.5).quad([-6, 0.05, 11], [-6, 4.1, 0], [6, 4.1, 0], [6, 0.05, 11]); for (const x of [-4, 0, 4]) m.at(0.75).beam([x, 3.9, 0], [x, 0, 10.6], 0.4, 0.4); },
    plain: (m) => m.at(0.96).quad([-6, 0.5, 11], [6, 0.5, 11], [6, 4.5, 0], [-6, 4.5, 0]).at(0.5).quad([-6, 0.05, 11], [-6, 4.1, 0], [6, 4.1, 0], [6, 0.05, 11]),
  },
  /** A peeled log that holds up a porch, with the stubs of its branches for braces. */
  'log-post': { size: [1.3, 9, 1.3], stretch: 1.6, fine: (m) => { m.at(1).lathe([[0.6, -0.5], [0.52, 2], [0.5, 9]], 8, [0.95, 1.05]); for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.at(0.95).beam([s * 0.3, 6.6, t * 0.3], [s * 0.62, 7.3, t * 0.62], 0.24, 0.24); }, plain: (m) => m.at(1).lathe([[0.58, -0.5], [0.5, 9]], 5) },
  /** Rails of peeled poles between two posts. */
  'log-rail': { size: [10, 3.4, 0.5], stretch: [1.5, 1.2, 1.2], fine: (m) => { rod(m.at(1.05), [-5, 3.1, 0], [5, 3.1, 0], 0.22, 6); rod(m.at(0.95), [-5, 0.6, 0], [5, 0.6, 0], 0.18, 6); for (let i = 0; i < 5; i++) { const x = -5 + i * 2; m.at(0.96).beam([x, 0.6, 0], [x + 2, 3.1, 0], 0.2, 0.2, false).beam([x, 3.1, 0], [x + 2, 0.6, 0], 0.2, 0.2, false); } }, plain: (m) => { m.at(1).beam([-5, 3.1, 0], [5, 3.1, 0], 0.4).beam([-5, 0.6, 0], [5, 0.6, 0], 0.34); for (let i = 0; i < 3; i++) m.at(0.96).beam([-5 + i * 3.33, 0.6, 0], [-1.67 + i * 3.33, 3.1, 0], 0.22, 0.22, false); } },
  /** A round pale tower with narrow lights. Its foot goes down into what it stands on. */
  turret: {
    size: [15, 20, 15], stretch: [1.4, 2, 1.4],
    fine: (m) => { m.lathe([[7, -1], [7, 1], [6.5, 1.4], [6.4, 16.6], [6.8, 17], [6.8, 17.5], [7.4, 18.3], [7.4, 19.2], [6.6, 19.6], [0, 20]], 24, [0.92, 1.1, 1, 0.9, 1.05, 0.85, 1.1, 1.05, 0.95]); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28319, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, r = 6.5): V => [r * c + u * s, y, r * s - u * c]; m.at(1.12).quad(at(-1, 5, 6.55), at(1, 5, 6.55), at(1, 13, 6.55), at(-1, 13, 6.55)).tri(at(-1, 13, 6.55), at(1, 13, 6.55), at(0, 14.8, 6.55)).at(0.24).quad(at(-0.65, 5.4, 6.62), at(0.65, 5.4, 6.62), at(0.65, 12.9, 6.62), at(-0.65, 12.9, 6.62)).tri(at(-0.65, 12.9, 6.62), at(0.65, 12.9, 6.62), at(0, 14.1, 6.62)); } },
    plain: (m) => m.lathe([[6.8, -1], [6.45, 17], [7.4, 18.5], [7.4, 19.3], [0, 20]], 8, [0.96, 0.95, 1.08, 0.97]),
  },
  /** A slender dome like a cone of sugar: eight rows of scallops, each set between those below it, and a ball on the point. */
  'dome-slender': {
    size: [15, 30, 15], stretch: 1.6,
    fine: (m) => {
      const n = 36, wide = [7.1, 7, 6.6, 5.9, 5, 3.9, 2.8, 1.7, 0.7], rise = 3.15;
      for (let t = 0; t < 8; t++) turned(m.at(1), [[wide[t] - 0.25, t * rise], [wide[t] + 0.35, t * rise + 0.5], [wide[t] + 0.1, t * rise + 1.9], [wide[t + 1] * 0.84, (t + 1) * rise + 0.1]], { sides: n, swell: (k, i) => (k === 3 ? 1 : [1.03, 1, 0.9][Math.min((i + (t % 2) * 2) % 4, 4 - ((i + (t % 2) * 2) % 4))]), tone: (k, i) => [0.72, 1.06, 0.92][k] * (i % 4 < 2 ? 1.02 : 0.98) });
      m.at(1).lathe([[0.45, 25], [0.35, 26.6], [1, 27.2], [1, 27.8], [0.3, 28.4], [0, 30]], 10, [0.9, 1.05, 0.8, 1.1, 1.1]);
    },
    plain: (m) => m.lathe([[6.9, 0], [7.1, 4], [5.9, 11.5], [2.8, 20], [0.6, 25.4], [0, 30]], 8, [0.95, 0.97, 0.96, 0.97, 1]),
  },
  /** A window of upright slats, set on edge to let the air through and keep the sun out. */
  slats: {
    size: [9, 7, 0.8], stretch: [1.7, 1.9, 1.3], keep: 1,
    fine: (m) => { m.at(0.18); pane(m, -4.2, 0.3, 4.2, 6.7, 0.06); m.at(1.15); frame(m, -4.5, 0, 4.5, 7, 0.45, 0.6); for (let i = 0; i < 15; i++) { const x = -3.78 + i * 0.54; m.at(0.96 + 0.1 * (i % 2)).slab(x - 0.12, 0.45, 0, x + 0.12, 6.55, 0.42); } m.at(0.9).slab(-4.05, 3.3, 0, 4.05, 3.65, 0.5).at(1.2).slab(-4.9, -0.35, 0, 4.9, 0, 0.8); },
    plain: (m) => { m.at(0.56); pane(m, -4.1, 0.4, 4.1, 6.6, 0.3); m.at(1.12); frame(m, -4.5, 0, 4.5, 7, 0.45, 0.6); m.at(1.2).slab(-4.9, -0.35, 0, 4.9, 0, 0.8); },
  },
  /** Two tall leaves, carved all over in squares. */
  'door-carved': {
    size: [12, 17, 1.4], stretch: [1.4, 1.65, 1.4], keep: 0.5,
    fine: (m) => { m.at(1.1); frame(m, -6, 0, 6, 17, 0.9, 1.4); for (const s of [-1, 1]) { const x0 = s < 0 ? -5.1 : 0.06, x1 = s < 0 ? -0.06 : 5.1; m.at(0.8).slab(x0, 0, 0, x1, 16.1, 0.5); for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { const a = x0 + 0.25 + i * 2.4, y = 0.4 + j * 2.6, cx = a + 1.05, cy = y + 1.15; m.at(1.02).slab(a, y, 0, a + 2.1, y + 2.3, 0.64); m.at(1.25).plate(Array.from({ length: 8 }, (_, k): [number, number] => { const t = (k / 8) * 6.2832, r = k % 2 ? 0.42 : 0.92; return [cx + r * Math.cos(t + j), cy + r * Math.sin(t + j)]; }), 0.64, 0.8); } } },
    plain: (m) => { m.at(1.1); frame(m, -6, 0, 6, 17, 0.9, 1.4); m.at(0.98).slab(-5.1, 0, 0, 5.1, 16.1, 0.6); },
  },
  /** A bay of a platform laid up of blocks from older buildings, no two alike. */
  'old-stones': {
    size: [24, 5, 0.9], stretch: [1.8, 1.7, 1.4], keep: 0.5,
    fine: (m) => { let y = 0; for (let j = 0; j < 3; j++) { const h = [1.9, 1.6, 1.5][j]; let x = -12; for (let i = 0; x < 11.9; i++) { const w = Math.min(12 - x, 1.6 + 3.4 * chance(i, j + 60)), e = 12 - x - w < 1.2 ? 12 : x + w; m.at(0.8 + 0.4 * chance(i, j + 70)).slab(x + 0.05, y, 0, e - 0.05, y + h - 0.06, 0.4 + 0.4 * chance(i, j + 80) + (j ? 0 : 0.1)); x = e; } y += h; } },
    plain: (m) => m.at(0.98).slab(-12, 0, 0, 12, 4.95, 0.6),
  },
  /** A heavy ring to pull a door by. */
  'door-ring': { size: [1.4, 1.6, 0.4], stretch: 1.5, fine: (m) => { const n = 10, r = (i: number, q: number): [number, number] => { const a = (i / n) * 6.2832; return [q * Math.cos(a), 0.6 + q * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const [a, b, c, d] = [r(i, 0.42), r(i, 0.66), r(i + 1, 0.66), r(i + 1, 0.42)]; m.at(1).quad([...a, 0.3], [...b, 0.3], [...c, 0.3], [...d, 0.3]).at(0.7).quad([...b, 0], [...c, 0], [...c, 0.3], [...b, 0.3]); } m.at(1.1).slab(-0.25, 1, 0, 0.25, 1.5, 0.4); }, plain: (m) => m.at(1).slab(-0.5, 0.1, 0, 0.5, 1.5, 0.25) },
  /** One leaf of a gate of wood bound with brass, hung at its left: the wood, and the metal on both its faces. */
  'great-leaf': { size: [11, 18, 1], stretch: 1.3, fine: (m) => { for (let i = 0; i < 8; i++) m.at(0.94 + 0.16 * chance(i, 5)).box(-5.5 + i * 1.375, 0.3, -0.35, -5.5 + (i + 1) * 1.375 - 0.06, 16 + 2 * ((i + 0.5) / 8) ** 2, 0.35, 'b'); }, plain: (m) => m.at(1).box(-5.5, 0.3, -0.35, 5.5, 17, 0.35, 'b') },
  'great-leaf-brass': {
    size: [11, 18, 1], stretch: 1.3, keep: 0.8,
    fine: (m) => { for (const s of [1, -1]) { const f = s * 0.5, q = (a: number, c: number, d: number, e: number) => { if (s > 0) m.quad([a, c, f], [d, c, f], [d, e, f], [a, e, f]); else m.quad([d, c, f], [a, c, f], [a, e, f], [d, e, f]); }; for (const y of [1.2, 6, 10.8, 15.2]) { m.at(1); q(-5.5, y, 5.3, y + 0.7); for (let i = 0; i < 6; i++) { m.at(1.2); q(-4.9 + i * 1.9, y + 0.15, -4.5 + i * 1.9, y + 0.55); } } for (let k = 0; k < 3; k++) { const y = 2.4 + k * 4.8; for (const [x, w] of [[-3.6, 1.1], [0, 1.5], [3.6, 1.1]]) { m.at(0.95); q(x - 0.14, y, x + 0.14, y + 3); q(x - w, y + 1.35, x + w, y + 1.63); } } } },
    plain: (m) => { for (const s of [1, -1]) for (const y of [1.2, 6, 10.8, 15.2]) { const f = s * 0.5; m.at(1.02); if (s > 0) m.quad([-5.5, y, f], [5.3, y, f], [5.3, y + 0.8, f], [-5.5, y + 0.8, f]); else m.quad([5.3, y, f], [-5.5, y, f], [-5.5, y + 0.8, f], [5.3, y + 0.8, f]); } },
  },
  ...ships, ...harbour,
};
