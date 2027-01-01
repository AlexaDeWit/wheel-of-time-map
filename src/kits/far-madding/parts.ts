// Far Madding's own parts for houses. From the books: gray stone, slate, deep eaves, bolted shutters, bubbled panes, a
// trapdoor with metal round it in a roof, sedan chairs, watchstands. The shapes of windows follow old Edinburgh: see SAYS.
import type { Form, Forms } from '../format';
import { SAG } from '../format';
import { parts as andor } from '../andor/parts';
import { parts as ghealdan } from '../ghealdanin/parts';
import { chance, type Model, type V } from '../model';
import { SLATES, pitched, pitchedSize } from '../roofs';
import { civic } from './civic-parts';
import { emblems } from './emblems';

const from = (kit: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => [n, kit[n]]));
const slate = pitched(SLATES, pitchedSize(9, 30, 16)), wide: Form['stretch'] = [1.5, 2.2, 2.2];
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

const ED = 6, EH = 3.3, LIP = 0.75;
/** Slates that reach on past the wall at an easier slope, closed in below. z = 0 is the wall, and y = 0 the underside. */
const eaves = (m: Model, rich: boolean) => {
  const y = (z: number) => EH - ((EH - LIP) * (z - 0.4)) / (ED - 0.4), e = 5;
  m.at(0.5).quad([-e, 0, 0], [e, 0, 0], [e, 0, ED - 0.3], [-e, 0, ED - 0.3]).at(0.72).quad([-e, 0, ED - 0.3], [e, 0, ED - 0.3], [e, LIP, ED], [-e, LIP, ED]);
  for (const s of [-1, 1]) { const p: V[] = [[s * e, 0, 0], [s * e, 0, ED - 0.3], [s * e, LIP, ED], [s * e, EH, 0.4]]; m.at(0.6); if (s > 0) m.quad(p[1], p[0], p[3], p[2]); else m.quad(p[0], p[1], p[2], p[3]); }
  if (!rich) { m.at(0.94).quad([-e, y(ED), ED], [e, y(ED), ED], [e, EH, 0.4], [-e, EH, 0.4]); return; }
  const n = 4, each = 7;
  for (let j = 0; j < n; j++) { const a = 0.4 + ((ED - 0.4) * j) / n, b = 0.4 + ((ED - 0.4) * (j + 1)) / n; for (let i = -1; i < each; i++) {
    const w = 10 / each, x0 = Math.max(-e, -e + (i + (j % 2 ? 0.5 : 0)) * w), x1 = Math.min(e, -e + (i + 1 + (j % 2 ? 0.5 : 0)) * w), l = 0.16 + 0.07 * chance(i, j + 12);
    if (x1 - x0 < 0.05) continue;
    m.at(0.95 + 0.18 * (chance(i, j + 9) - 0.5)).quad([x0, y(b) + l, b + 0.06], [x1, y(b) + l, b + 0.06], [x1, y(a) + 0.02, a], [x0, y(a) + 0.02, a]).at(0.5).quad([x0, y(b), b], [x1, y(b), b], [x1, y(b) + l, b + 0.06], [x0, y(b) + l, b + 0.06]);
  } }
};
/** The timbers that carry them: a beam and a brace every few feet. y = 0 is the foot of a brace. */
const brackets = (m: Model, rich: boolean) => { for (const x of [-3.33, 0, 3.33]) {
  m.at(1).box(x - 0.28, 1, 0, x + 0.28, 1.5, 5, rich ? 'kt' : 'ktb');
  if (rich) { m.at(0.9).beam([x, 0.1, 0.1], [x, 1.05, 2.9], 0.34, 0.4, false).at(0.85).slab(x - 0.3, -0.3, 0, x + 0.3, 1, 0.22).at(1.1).slab(x - 0.34, 0.95, 4.7, x + 0.34, 1.5, 5.06); } else m.at(0.9).quad([x - 0.2, 0, 0.25], [x + 0.2, 0, 0.25], [x + 0.2, 0.95, 3], [x - 0.2, 0.95, 3]);
} };

const GW = 30, GH = 16, rake = (x: number) => GH - (((1 + SAG) * GH) / (0.6 * GW)) * Math.abs(x);
/** A coping of flat stones up both edges of a gable, over the ends of the slates. */
const skew = (m: Model, rich: boolean) => {
  const X = GW * 0.52, n = rich ? 8 : 1, z0 = -1, z1 = 0.55;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const a = (X * i) / n, b = (X * (i + 1)) / n, g = rich ? 0.05 : 0, q = (x: number, d: number, z: number): V => [s * x, rake(x) + d, z], face = (c: V, d: V, e: V, f: V) => (s > 0 ? m.quad(c, d, e, f) : m.quad(f, e, d, c)), k = rich ? 0.95 + 0.12 * chance(i, s + 5) : 1;
    m.at(k); face(q(a + g, -0.55, z1), q(b - g, -0.55, z1), q(b - g, 0.5, z1), q(a + g, 0.5, z1));
    m.at(k * 1.08); face(q(a + g, 0.5, z1), q(b - g, 0.5, z1), q(b - g, 0.5, z0), q(a + g, 0.5, z0));
    m.at(k * 0.8); face(q(b - g, 0, z0), q(a + g, 0, z0), q(a + g, 0.5, z0), q(b - g, 0.5, z0)); m.at(0.55); face(q(a, -0.55, 0), q(b, -0.55, 0), q(b, -0.55, z1), q(a, -0.55, z1));
    if (i === n - 1) { m.at(0.85); face(q(b, -0.55, z1), q(b, -0.55, z0), q(b, 0.5, z0), q(b, 0.5, z1)); }
  }
};
/** A gable that goes up in steps, each with a flat stone on it. */
const stepped = (m: Model, rich: boolean) => {
  const n = 7, one = (GW / 2) / n;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = i * one, b = a + one, top = rake(a) + 0.7, x0 = s > 0 ? a : -b, x1 = s > 0 ? b : -a, low = rake(b) - 0.9;
    m.at(1).box(x0, low, -1.1, x1, top, 0.5, rich ? 'b' : s > 0 ? 'bkl' : 'bkr'); if (rich) m.at(1.12).box(x0 - (s < 0 ? 0.15 : 0), top, -1.25, x1 + (s > 0 ? 0.15 : 0), top + 0.35, 0.7, 'b'); }
};

/** Flat margins of stone round `n` lights. */
const frame = (n: number): Form => { const w = n * 3.5 + 1.1, e = w / 2, H = 6.2, draw = (m: Model, rich: boolean) => {
  m.at(1.04).slab(-e - 0.15, 0, 0, e + 0.15, 0.5, 0.62).at(1.02).slab(-e, H - 0.75, 0, e, H, 0.36);
  for (let i = 0; i <= n; i++) { const c = -e + 0.55 + i * 3.5, a = i === 0 ? -e : c - 0.3, b = i === n ? e : c + 0.3, k = rich ? 4 : 1; for (let j = 0; j < k; j++) { const y0 = 0.5 + ((H - 1.25) * j) / k, y1 = 0.5 + ((H - 1.25) * (j + 1)) / k; m.at(rich ? 0.97 + 0.07 * chance(j, i + 2) : 1).slab(a, y0 + (rich ? 0.03 : 0), 0, b, y1, i % n ? 0.28 : 0.36); } }
  if (rich) m.at(0.7).slab(-e, H - 0.8, 0, e, H - 0.75, 0.3);
}; return { size: [w + 0.3, H, 0.62], stretch: 1.4, fine: (m) => draw(m, true), plain: (m) => draw(m, false) }; };
/** Small panes in lead above, fixed, and two wooden shutters below, shut or folded back. Fits `frame`, 0.5 up. */
const sash = (ajar: boolean): Form => { const draw = (m: Model, rich: boolean) => {
  const e = 1.5, H = 5, mid = 2.5; m.at(0.2); pane(m, -e, 0, e, H, 0.04);
  if (rich) { m.at(0.62); for (let i = 1; i < 6; i++) { const x = -e + i * 0.5; pane(m, x - 0.03, mid, x + 0.03, H, 0.08); } for (let j = 1; j < 5; j++) { const y = mid + j * 0.5; pane(m, -e, y - 0.03, e, y + 0.03, 0.08); } for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) if (chance(i, j + 70) < 0.3) { m.at(0.34); pane(m, -e + i * 0.5 + 0.05, mid + j * 0.5 + 0.05, -e + i * 0.5 + 0.45, mid + j * 0.5 + 0.45, 0.06); } }
  m.at(0.9).slab(-e, mid - 0.12, 0, e, mid + 0.14, 0.25).slab(-e, 0, 0, e, 0.16, 0.25).slab(-e, H - 0.14, 0, e, H, 0.2);
  for (const s of [-1, 1]) m.slab(s < 0 ? -e : e - 0.13, 0.16, 0, s < 0 ? -e + 0.13 : e, H - 0.14, 0.2);
  for (const s of [-1, 1]) if (ajar) m.at(1).box(s < 0 ? -e : e - 0.12, 0.2, 0.1, s < 0 ? -e + 0.12 : e, mid - 0.15, 1.35); else {
    const a = s < 0 ? -1.36 : 0.02, b = a + 1.34; if (!rich) { m.at(1).slab(a, 0.16, 0, b, mid - 0.12, 0.14); continue; }
    for (let i = 0; i < 3; i++) m.at(0.95 + 0.14 * chance(i, s + 20)).slab(a + i * 0.447 + 0.01, 0.18, 0, a + (i + 1) * 0.447 - 0.01, mid - 0.14, 0.12); for (const y of [0.45, 1.8]) m.at(0.8).slab(a + 0.04, y, 0.12, b - 0.04, y + 0.22, 0.19);
  }
}; return { size: [3, 5, ajar ? 1.35 : 0.25], stretch: 1.5, fine: (m) => draw(m, true), plain: (m) => draw(m, false) }; };

/** A shop's little window: a box of small panes, each with the boss that blown glass keeps in its middle. */
const shopWindow = (m: Model, rich: boolean) => {
  const e = 3.4, z = 1.1, y0 = 2.6, y1 = 6.8, nx = 7, ny = 5;
  m.at(0.85).slab(-e - 0.3, 2, 0, e + 0.3, y0, z + 0.25).at(0.92).slab(-e - 0.25, y1, 0, e + 0.25, y1 + 0.55, z + 0.2).at(0.75).quad([-e - 0.4, y1 + 0.55, z + 0.5], [e + 0.4, y1 + 0.55, z + 0.5], [e + 0.4, y1 + 1.3, 0], [-e - 0.4, y1 + 1.3, 0]);
  for (const s of [-1, 1]) { const u = s * (e + 0.4), p: V[] = [[u, y1 + 0.55, 0], [u, y1 + 0.55, z + 0.5], [u, y1 + 1.3, 0]]; if (s > 0) m.tri(p[1], p[0], p[2]); else m.tri(p[0], p[1], p[2]); m.at(0.22); if (s > 0) m.quad([e, y0, z], [e, y0, 0], [e, y1, 0], [e, y1, z]); else m.quad([-e, y0, 0], [-e, y0, z], [-e, y1, z], [-e, y1, 0]); m.at(0.95).box(s * e - 0.15, y0, z - 0.1, s * e + 0.15, y1, z + 0.12, 'tb'); }
  m.at(0.24); pane(m, -e, y0, e, y1, z); for (const x of [-e + 0.3, e - 0.3]) m.at(0.8).beam([x, 0.9, 0], [x, 2, z], 0.3, 0.35);
  const w = (2 * e) / nx, h = (y1 - y0) / ny; m.at(0.9);
  for (let i = 1; i < nx; i += rich ? 1 : 2) pane(m, -e + i * w - 0.05, y0, -e + i * w + 0.05, y1, z + 0.05); for (let j = 1; j < ny; j += rich ? 1 : 2) pane(m, -e, y0 + j * h - 0.05, e, y0 + j * h + 0.05, z + 0.05);
  if (rich) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = -e + (i + 0.5) * w, y = y0 + (j + 0.5) * h; m.at(0.46 + 0.16 * chance(i, j)).stone(x, y, 0.24, 0.22, 0, 6); for (let k = m.pos.length - 6 * 27; k < m.pos.length; k += 3) m.pos[k + 2] += z + 0.03; }
};
/** Flat jambs and a hood on two brackets. Wide enough for a door of 3.8. */
const doorway = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) { const a = s < 0 ? -2.9 : 1.9; const k = rich ? 5 : 1; for (let j = 0; j < k; j++) m.at(rich ? 0.97 + 0.07 * chance(j, s + 4) : 1).slab(a, -0.6 + (8.1 * j) / k + (rich && j ? 0.04 : 0), 0, a + 1, -0.6 + (8.1 * (j + 1)) / k, 0.42); m.at(0.95).slab(a + 0.1, 7.5, 0, a + 0.9, 8.5, 1.1); }
  m.at(1).slab(-1.9, 7.4, 0, 1.9, 8.5, 0.34).at(1.1).slab(-3.2, 8.5, 0, 3.2, 8.85, 1.5); if (rich) m.at(1.02).slab(-3, 8.85, 0, 3, 9.2, 1.1); else m.at(1.02).slab(-3, 8.85, 0, 3, 9.2, 1.1);
  if (rich) m.at(0.8).slab(-0.9, 7.7, 0.34, 0.9, 8.25, 0.42);
};
const door = (m: Model, rich: boolean) => {
  m.at(rich ? 0.86 : 0.95).slab(-1.9, 0, 0, 1.9, 7.4, 0.14); m.at(0.4).slab(1.35, 3.3, 0.14, 1.55, 3.7, 0.34); if (!rich) return;
  for (const [y0, y1] of [[0.4, 2.3], [2.7, 5], [5.4, 7]]) for (const s of [-1, 1]) { const a = s < 0 ? -1.6 : 0.2; m.at(0.66).slab(a, y0, 0.14, a + 1.4, y1, 0.17).at(1.08).slab(a + 0.18, y0 + 0.2, 0.17, a + 1.22, y1 - 0.2, 0.25); }
};
/** A broad stack with a cornice and a row of pots. Its foot goes down inside the roof. */
const chimney = (m: Model, rich: boolean) => {
  const n = 7, H = 12; if (rich) for (let k = 0; k < n; k++) m.at(0.93 + 0.1 * chance(k, 61)).box(-2.8, (k * 10) / n + 0.03, -1.2, 2.8, ((k + 1) * 10) / n - 0.03, 1.2, 'tb').at(0.7).box(-2.74, ((k + 1) * 10) / n - 0.05, -1.14, 2.74, ((k + 1) * 10) / n + 0.05, 1.14, 'tb'); else m.at(0.95).box(-2.8, 0, -1.2, 2.8, 10, 1.2, 'tb');
  m.at(1.05).box(-3, 10, -1.5, 3, 10.7, 1.5); if (rich) m.at(0.85).box(-2.9, 9.5, -1.32, 2.9, 10, 1.32, 't');
  for (let i = 0; i < 4; i++) if (!rich) m.at(0.72).lathe([[0.48, 10.7], [0.46, H], [0, H - 0.1]], 4, [0.88, 0.3], -2.1 + i * 1.4, 0); else m.at(0.85).lathe([[0.48, 10.7], [0.4, H - 0.2], [0.5, H], [0.3, H], [0.3, H - 0.5], [0, H - 0.5]], 8, [0.9, 0.8, 0.5, 0.3, 0.2], -2.1 + i * 1.4, 0);
};
/** A trapdoor in the slates with metal flashing. It lies on a slope that rises `h` over `d`, towards -z. */
const roofTrap = (m: Model, rich: boolean) => {
  const q = (x: number, t: number, o: number): V => [x, 3 * t + o * 0.7, 1.5 - 3 * t + o * 0.7], top = (x: number, t0: number, t1: number, w: number, o: number) => m.quad(q(x - w, t0, o), q(x + w, t0, o), q(x + w, t1, o), q(x - w, t1, o));
  m.at(1); top(0, 0, 1, 1.5, 0.22); m.at(0.6).quad(q(-1.5, 0, 0), q(1.5, 0, 0), q(1.5, 0, 0.22), q(-1.5, 0, 0.22)).quad(q(1.5, 0, 0), q(1.5, 1, 0), q(1.5, 1, 0.22), q(1.5, 0, 0.22)).quad(q(-1.5, 1, 0), q(-1.5, 0, 0), q(-1.5, 0, 0.22), q(-1.5, 1, 0.22));
  m.at(0.8); top(0, 0.14, 0.86, 1.1, 0.45); m.at(0.5).quad(q(-1.1, 0.14, 0.2), q(1.1, 0.14, 0.2), q(1.1, 0.14, 0.45), q(-1.1, 0.14, 0.45)).quad(q(1.1, 0.14, 0.2), q(1.1, 0.86, 0.2), q(1.1, 0.86, 0.45), q(1.1, 0.14, 0.45)).quad(q(-1.1, 0.86, 0.2), q(-1.1, 0.14, 0.2), q(-1.1, 0.14, 0.45), q(-1.1, 0.86, 0.45));
  if (rich) for (const x of [-0.6, 0.6]) { m.at(1.25); top(x, 0.16, 0.84, 0.12, 0.5); }
};
/** A closed chair on two poles, for two bearers. It faces +x. */
const sedan = (m: Model, rich: boolean) => {
  m.at(1).box(-1.5, 0.5, -1.2, 1.5, 4.9, 1.2).at(0.7).box(-1.3, 0, -1, 1.3, 0.5, 1, 't').at(0.8).lathe([[2.1, 4.9], [2.1, 5.1], [0.9, 5.7], [0, 5.8]], 4, undefined); m.at(0.75); for (const s of [-1, 1]) m.beam([-5, 2.2, s * 1.35], [5, 2.2, s * 1.35], 0.2, 0.2);
  for (const s of [-1, 1]) { const f = (x0: number, y0: number, x1: number, y1: number, z: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]) : m.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z])); m.at(0.25); f(-0.8, 2.9, 0.8, 4.4, 1.23); if (!rich) continue; m.at(1.3); for (const [a, b, c, d] of [[-1.5, 0.5, -1.35, 4.9], [1.35, 0.5, 1.5, 4.9], [-1.35, 2.45, 1.35, 2.6], [-1.35, 0.5, 1.35, 0.65]]) f(a, b, c, d, 1.24); m.at(0.85); f(-0.8, 2.9, -0.35, 4.4, 1.25); f(0.35, 2.9, 0.8, 4.4, 1.25); }
};
/** A street peddler's barrow with baskets on it. */
const barrow = (m: Model, rich: boolean) => {
  m.at(1).box(-2.2, 1.7, -1.2, 2.2, 2, 1.2).at(0.8).lathe([[0, -0.11], [1.15, -0.11], [1.15, 0.11], [0, 0.11]], rich ? 12 : 5, undefined, 0, 0); // turned upright below
  for (let k = m.pos.length - (rich ? 12 : 5) * 4 * 9; k < m.pos.length; k += 3) { const y = m.pos[k + 1], z = m.pos[k + 2]; m.pos[k] += 1.3; m.pos[k + 1] = 1.15 - z; m.pos[k + 2] = y; }
  for (const s of [-1, 1]) m.at(0.85).beam([-4, 2.3, s * 0.9], [1.6, 1.7, s * 0.9], 0.2, 0.2, rich); for (const s of [-1, 1]) if (rich) m.beam([-1.9, 1.7, s * 0.9], [-1.9, 0, s * 0.9], 0.2, 0.2, false); else m.tri([-2.1, 1.7, s * 0.9], [-1.9, 0, s * 0.9], [-1.7, 1.7, s * 0.9]).tri([-1.7, 1.7, s * 0.9], [-1.9, 0, s * 0.9], [-2.1, 1.7, s * 0.9]);
  for (const [x, z] of [[-1.3, -0.3], [0, 0.3], [1.2, -0.2]]) if (rich) m.at(1.15).lathe([[0.45, 2], [0.68, 2.9], [0.55, 2.9], [0.5, 2.6], [0, 2.7]], 9, [1, 1.1, 0.7, 1.3], x, z); else m.at(1.1).lathe([[0.45, 2], [0.66, 2.9], [0, 2.75]], 4, undefined, x, z);
};
/** A stone stand for one Street Guard, with steps up its back and a wall to his waist. */
const watchstand = (m: Model, rich: boolean) => {
  const W = 3, Y = 8, T = 11.4; m.at(0.96).box(-W, -1, -W, W, Y, W, 'bt').at(1.05).quad([-W, Y, W], [W, Y, W], [W, Y, -W], [-W, Y, -W]);
  for (const s of [-1, 1]) m.at(1).box(s < 0 ? -W - 0.25 : W - 0.6, Y - 0.4, -W, s < 0 ? -W + 0.6 : W + 0.25, T, W + 0.25).at(1.08).box(s < 0 ? -W - 0.45 : W - 0.8, T, -W - 0.15, s < 0 ? -W + 0.8 : W + 0.45, T + 0.35, W + 0.45, 'b');
  m.at(1).box(-W + 0.6, Y - 0.4, W - 0.6, W - 0.6, T, W + 0.25, 'lr').at(1.08).box(-W + 0.8, T, W - 0.8, W - 0.8, T + 0.35, W + 0.45, 'blr');
  const n = rich ? 11 : 1; if (rich) for (let i = 0; i < n; i++) { const y = Y - (i * Y) / n, z = -W - i * 0.85; m.at(1.04).quad([-1.5, y, z], [1.5, y, z], [1.5, y, z - 0.85], [-1.5, y, z - 0.85]).at(0.75).quad([1.5, y - Y / n, z - 0.85], [-1.5, y - Y / n, z - 0.85], [-1.5, y, z - 0.85], [1.5, y, z - 0.85]); }
  else m.at(0.95).quad([-1.5, Y, -W], [1.5, Y, -W], [1.5, 0, -W - 9.35], [-1.5, 0, -W - 9.35]);
  for (const s of [-1, 1]) { const a: V = [s * 1.5, 0, -W - 9.35], c: V = [s * 1.5, 0, -W], d: V = [s * 1.5, Y, -W]; m.at(0.9); if (s > 0) m.tri(c, a, d); else m.tri(a, c, d); }
  if (!rich) return;
  for (let j = 0; j < 6; j++) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) for (let i = 0; i < 3; i++) { if (chance(i + j * 3, dx * 5 + dz + 40) < 0.4) continue; const a = -W + i * 2 + 0.06, b = a + 1.88, y0 = j * 1.25 + 0.05, y1 = y0 + 1.15, r = W + 0.13, p = (u: number, y: number, o: number): V => (dz ? [u, y, o] : [dx * o, y, -dx * u]); m.at(0.98 + 0.1 * chance(i, j)).quad(p(a, y0, r), p(b, y0, r), p(b, y1, r), p(a, y1, r)).at(1.1).quad(p(a, y1, r), p(b, y1, r), p(b, y1, W), p(a, y1, W)).at(0.7).quad(p(a, y0, W), p(b, y0, W), p(b, y0, r), p(a, y0, r)); }
};
const two = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });

export const parts: Forms = {
  ...from(andor, 'ashlar ashlar-high band cornice coach-arch coach-doors hoist barn-door'), ...from(ghealdan, 'footing ashlar-gable crates trade-knife trade-cloth trade-scales trade-pot trade-lamp trade-boot'),
  ...emblems, ...civic,
  slates: { ...slate.bay, stretch: wide }, 'slates-end': { ...slate.end, stretch: wide },
  eaves: { size: [10, EH, ED], stretch: 1.6, ...two(eaves) },
  'eave-brackets': { size: [10, 1.8, 5.06], stretch: 1.5, keep: 0.5, ...two(brackets) },
  skew: { size: [GW, GH, 1.6], stretch: [2.2, 2.2, 1.5], ...two(skew) },
  'steps-gable': { size: [GW, GH, 1.9], stretch: [2, 2, 1.5], ...two(stepped) },
  frame: frame(1), 'frame-pair': frame(2), sash: sash(false), 'sash-open': sash(true),
  'shop-window': { size: [7.6, 8.1, 1.6], stretch: [1.5, 1.25, 1.3], ...two(shopWindow) },
  doorway: { size: [6.4, 9.2, 1.5], stretch: 1.35, ...two(doorway) },
  door: { size: [3.8, 7.4, 0.35], stretch: 1.35, ...two(door) },
  chimney: { size: [6, 12, 3], stretch: [1.6, 2.4, 1.5], ...two(chimney) },
  'roof-trap': { size: [3, 3, 3], stretch: [1.5, 3, 1.5], ...two(roofTrap) },
  'sedan-chair': { size: [10, 5.8, 3], stretch: 1.3, keep: 1, ...two(sedan) },
  barrow: { size: [6.2, 3, 2.4], stretch: 1.3, ...two(barrow) },
  watchstand: { size: [6.9, 11.8, 15.8], stretch: 1.25, ...two(watchstand) },
};
