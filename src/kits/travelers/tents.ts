// Canvas: tents from a soldier's to a general's, and the cloth wall round a showground. A tent's ridge runs along z and
// its door looks along +z. The ropes belong to the cloth, which is why it reaches beyond its size.
import type { Form, Forms } from '../format';
import { Model, chance, type V } from '../model';
import { cloth, type P } from './shapes';

export interface Cut {
  w: number; h: number; d: number;
  /** Height of its side walls, and how far they lean out. */
  wall: number; flare: number;
  /** Poles under the ridge make this many bays. Cloth sags between them. */
  bays: number; sag: number;
  /** Panels along it: seams in the rich form, and its stripes. */
  panels: number;
  /** A scalloped edge that hangs from the eaves. */
  edge?: number;
  /** Hoods along the ridge that let out smoke. */
  vents?: boolean;
  /** Half the width of the door, and its height. */
  door: P; ropes?: number;
}
const side = (c: Cut, s: number, off = 0) => (u: number, v: number): V => {
  const a = c.w / 2, z = -c.d / 2 + c.d * u, dip = Math.abs(Math.sin(u * c.bays * Math.PI)), top = c.h - c.sag * dip, low = c.wall - c.sag * 0.35 * dip, k = Math.min(1, v / 0.7);
  if (v <= 0.7) return [s * (a * k + off * 0.8), top + (low - top) * k - c.sag * 0.5 * Math.sin(k * Math.PI) + off * 0.7, z];
  const t = (v - 0.7) / 0.3;
  return [s * (a + c.flare * t + off), low * (1 - t), z];
};
/** Panels differ a little, and each has a seam. */
const panelTone = (c: Cut) => (u: number, v: number) => { const i = Math.floor(u * c.panels); return (v > 0.7 ? 0.9 : 1) + 0.05 * Math.sin(i * 2.4) - (Math.abs(u * c.panels - i - 0.5) > 0.36 ? 0.05 : 0); };
export function tent(m: Model, c: Cut, rich: boolean) {
  const nu = rich ? c.panels * 3 : c.bays * 2, rows = rich ? 5 : 2, grid = (v: number) => (rich ? v * (v > 0.99 ? 1 : 0.875) : v < 0.9 ? v * 1.4 : 1);
  for (const s of [1, -1]) { const at = side(c, s); cloth(m, nu, rows, (u, v) => at(s > 0 ? u : 1 - u, grid(v)), (u, v) => (rich ? panelTone(c)(u, grid(v)) : v > 0.6 ? 0.9 : 1), false); }
  for (const s of [1, -1]) { // its ends
    const a = c.w / 2, [dw, dh] = c.door, xs = s > 0 ? [-a - c.flare, -a, -a / 2, -dw, 0, dw, a / 2, a, a + c.flare] : [-a - c.flare, -a, 0, a, a + c.flare], z = (s * c.d) / 2;
    const up = (x: number) => (Math.abs(x) >= a ? (Math.abs(x) > a ? 0 : c.wall) : c.wall + (c.h - c.wall) * (1 - Math.abs(x) / a));
    for (let i = 1; i < xs.length; i++) {
      const x0 = xs[i - 1], x1 = xs[i], q: V[] = [[x0, 0, z], [x1, 0, z], [x1, up(x1), z], [x0, up(x0), z]];
      m.at(rich ? 0.9 + 0.05 * (i % 2) : 0.92); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]);
    }
    if (s < 0) continue;
    m.at(0.13).tri([-dw, 0, z + 0.06], [dw, 0, z + 0.06], [0, dh, z + 0.06]);
    if (rich) for (const e of [-1, 1]) { const p: V[] = [[e * dw, 0, z + 0.1], [e * (dw + Math.min(a * 0.35, dw * 0.9)), 0.1, z + 0.35], [e * dw * 0.9, dh * 0.45, z + 0.4], [0, dh, z + 0.1]]; m.at(1.06); if (e > 0) m.quad(p[0], p[1], p[2], p[3]); else m.quad(p[2], p[1], p[0], p[3]); }
  }
  if (c.edge) hem(m, c, rich, () => true, 0.12);
  if (c.vents) for (let i = 0; i < c.bays * 2; i++) { // a hood over each opening
    const z = -c.d / 2 + ((i + 0.5) / (c.bays * 2)) * c.d, y = c.h - c.sag * 0.9, r = 1.1, g = c.d / c.bays / 5;
    m.at(0.15).box(-0.6, y, z - g, 0.6, y + 0.9, z + g, 'b').at(1.05).quad([0, y + 1.9, z + g + 0.3], [0, y + 1.9, z - g - 0.3], [-r, y + 0.75, z - g - 0.3], [-r, y + 0.75, z + g + 0.3]).quad([0, y + 1.9, z - g - 0.3], [0, y + 1.9, z + g + 0.3], [r, y + 0.75, z + g + 0.3], [r, y + 0.75, z - g - 0.3]);
  }
  if (rich) for (const s of [1, -1]) for (let i = 0; i <= (c.ropes ?? 3); i++) { const z = -c.d / 2 + (c.d * i) / (c.ropes ?? 3), a: V = [s * c.w / 2, c.wall, z], b: V = [s * (c.w / 2 + Math.max(2, c.wall * 0.55)), 0.1, z]; m.at(0.7).beam(a, b, 0.07, 0.07, false).at(0.45).beam([b[0], 0.5, z], [b[0] + s * 0.12, -0.1, z], 0.16, 0.16, false); }
}
/** The edge that hangs from the eaves, on panels that `on` picks. */
function hem(m: Model, c: Cut, rich: boolean, on: (i: number) => boolean, off: number) {
  const n = rich ? c.panels * 2 : c.bays, e = c.edge!;
  for (const s of [1, -1]) { const at = side(c, s, off); for (let i = 0; i < n; i++) { if (!on(Math.floor((i * c.panels) / n))) continue; const a = at(i / n, 0.7), b = at((i + 1) / n, 0.7), q: V[] = [[a[0] + s * 0.15, a[1] - e, a[2]], [b[0] + s * 0.15, b[1] - e, b[2]], b, a]; m.at(1.06); if (s > 0) m.quad(q[2], q[1], q[0], q[3]); else m.quad(q[0], q[1], q[2], q[3]); if (rich) { const d: V = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2 - e * 0.5, (a[2] + b[2]) / 2]; if (s > 0) m.tri(q[1], d, q[0]); else m.tri(q[0], d, q[1]); } } }
}
/** Every other panel again, to lie over the first in another dye. */
function stripes(m: Model, c: Cut, rich: boolean) {
  for (const s of [1, -1]) { const at = side(c, s, 0.1); for (let i = 1; i < c.panels; i += 2) cloth(m, rich ? 3 : 1, rich ? 4 : 2, (u, v) => { const k = (i + (s > 0 ? u : 1 - u)) / c.panels, w = rich ? (v > 0.74 ? 1 : v * 0.9333) : v > 0.6 ? 1 : v * 1.4; return at(k, w); }, (_, v) => (v > 0.7 ? 0.92 : 1), false); }
  if (c.edge && rich) hem(m, c, rich, (i) => i % 2 === 1, 0.24);
}
/** Patches of another canvas, for a tent that has seen many years. They lie over its slopes and its side walls. */
export const mended = (c: Cut, many: number): Form => {
  const draw = (m: Model, rich: boolean) => { for (const s of [1, -1]) { const at = side(c, s, 0.12); for (let i = 0; i < many; i++) {
    const w = 0.07 + 0.09 * chance(i, 21 + s), low = i % 4 === 3, h = low ? 0.14 : 0.1 + 0.16 * chance(i, 25 + s), u0 = Math.min(0.98 - w, 0.02 + (i + 0.7 * chance(i, 23 + s)) / many), v0 = low ? 0.76 : 0.06 + (0.56 - h) * chance(i, 27 + s);
    cloth(m, rich ? 2 : 1, rich ? 3 : 1, (u, v) => at(u0 + w * (s > 0 ? u : 1 - u), v0 + h * v), () => (low ? 0.9 : 1) * (0.88 + 0.24 * chance(i, 29 + s)), false);
  } } };
  return { size: [c.w, c.h, c.d], stretch: 1.5, keep: 0.8, fine: (m) => draw(m, true), plain: (m) => draw(m, false) };
};
const pitch = (c: Cut, stretch: Form['stretch'] = 1.3): Form => ({ size: [c.w, c.h, c.d], stretch, fine: (m) => tent(m, c, true), plain: (m) => tent(m, c, false) });
export const striped = (c: Cut): Form => ({ size: [c.w, c.h, c.d], stretch: 1.3, keep: 1, fine: (m) => stripes(m, c, true), plain: (m) => stripes(m, c, false) });

export const SMALL: Cut = { w: 8, h: 6.8, d: 11, wall: 0.9, flare: 0.1, bays: 1, sag: 0.35, panels: 4, door: [1.5, 5.4], ropes: 3 };
export const WALLED: Cut = { w: 15, h: 12, d: 19, wall: 6.2, flare: 0.3, bays: 1, sag: 0.5, panels: 8, edge: 0.7, door: [2.2, 8.4], ropes: 5 };
export const STORE: Cut = { w: 32, h: 21, d: 60, wall: 9, flare: 0.6, bays: 3, sag: 1.9, panels: 15, door: [5, 13], ropes: 9 };
export const COMMAND: Cut = { w: 42, h: 27, d: 62, wall: 11, flare: 0.5, bays: 3, sag: 1.5, panels: 15, edge: 1.3, vents: true, door: [4, 13], ropes: 9 };

// ---------- Open at the sides ----------
const PAV = { w: 40, h: 19, d: 30, eave: 10, panels: 20 };
const round = (k: number, v: number): V => { const a = k * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.55; return [(PAV.w / 2) * Math.sign(c) * Math.abs(c) ** e * v, PAV.eave + (PAV.h - PAV.eave) * (1 - v) ** 1.35, (PAV.d / 2) * Math.sign(s) * Math.abs(s) ** e * v]; };
const canopy = (odd: number) => (m: Model, rich: boolean) => {
  for (let i = odd; i < PAV.panels; i += 2) {
    const k = (u: number) => (i + 1 - u) / PAV.panels, n = rich ? 2 : 1;
    cloth(m, n, rich ? 6 : 1, (u, v) => round(k(u), v), (_, v) => 0.95 + 0.1 * (1 - v));
    for (let j = 0; j < n; j++) { const a = round(k(j / n), 1), b = round(k((j + 1) / n), 1), y = PAV.eave - 1.3, o = 1.01; m.at(1.04); const q: V[] = [[a[0] * o, y, a[2] * o], [b[0] * o, y, b[2] * o], b, a]; m.quad(q[0], q[1], q[2], q[3]); m.at(0.8).quad(q[2], q[1], q[0], q[3]); if (rich) { const d: V = [(q[0][0] + q[1][0]) / 2, y - 0.8, (q[0][2] + q[1][2]) / 2]; m.at(1.04).tri(q[0], d, q[1]).tri(q[1], d, q[0]); } }
  }
};
const pavilion = (draw: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size: [PAV.w, PAV.h, PAV.d], stretch: 1.3, keep, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
const poles = (m: Model, rich: boolean) => {
  const n = PAV.panels / 2;
  for (let i = 0; i < n; i++) { const [x, , z] = round((i + 0.5) / n, 0.97); m.at(0.95); if (rich) m.lathe([[0.3, 0], [0.22, 0.5], [0.2, PAV.eave + 0.2]], 6, undefined, x, z); else m.lathe([[0.26, 0], [0.22, PAV.eave]], 3, undefined, x, z); }
  for (const x of [-7, 7]) m.lathe([[0.35, 0], [0.3, 15]], rich ? 8 : 3, undefined, x, 0);
};

// ---------- The wall round a show ----------
const WIDE = 24, HIGH = 10;
/** A bay of canvas between two posts, pegged tight at its foot and a little slack at its top. */
const sheet = (m: Model, nu: number, nv: number) => cloth(m, nu, nv, (u, v) => { const dip = Math.sin(u * Math.PI), y = (HIGH - 0.55 * dip) * v; return [-WIDE / 2 + WIDE * u, y, 0.22 * dip * Math.sin(v * Math.PI)]; }, (u, v) => 1 + 0.05 * Math.sin(u * 19) - (v > 0.93 ? 0.12 : 0) - (v < 0.1 ? 0.08 : 0));
const stays = (m: Model, rich: boolean) => {
  m.at(0.8).box(-WIDE / 2 - 0.25, -1, -0.25, -WIDE / 2 + 0.25, HIGH + 0.7, 0.25, 'b');
  for (const z of [-5.5, 5.5]) m.at(1).beam([-WIDE / 2, HIGH, 0], [-WIDE / 2, 0.1, z], 0.1, 0.1, false).at(0.7).beam([-WIDE / 2, 0.8, z * 1.02], [-WIDE / 2, -0.2, z * 0.98], 0.25, 0.25, false);
};

export const tents: Forms = {
  /** A soldier's tent: peaked, for a few men. */
  'tent-small': pitch(SMALL),
  /** One with side walls, as big as a small house. */
  'tent-walled': pitch(WALLED, 1.5), 'tent-walled-stripes': { ...striped(WALLED), stretch: 1.5 },
  /** For stores, as big as a large house. */
  'tent-store': pitch(STORE),
  /** A general's, with hooded vents along its peak. */
  'tent-command': pitch(COMMAND),
  /** A canopy on poles. Lay both halves of its panels over the poles, each in its own dye. */
  pavilion: pavilion(canopy(0), 1), 'pavilion-stripes': pavilion(canopy(1), 1), 'pavilion-poles': pavilion(poles),
  /** A bay of a showground's wall, and the post and ropes at its left end. */
  'canvas-side': { size: [WIDE, HIGH, 1.6], stretch: 1.35, fine: (m) => sheet(m, 14, 5), plain: (m) => sheet(m, 4, 2) },
  'canvas-stays': { size: [WIDE, HIGH, 11], stretch: 1.35, keep: 0.5, fine: (m) => stays(m, true), plain: (m) => stays(m, false) },
};
