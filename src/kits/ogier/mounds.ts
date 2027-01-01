// Houses under the grass: a mound with a cleft in its front, where steps go down to the door. Nobody can dig into
// the ground here, so the earth before the door is raised instead: a bank that one climbs, and then goes down behind.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ring, water } from './stone';

/** Feet, seen from the middle of the mound, with the door towards +z. */
export interface Mound {
  rx: number; rz: number; h: number;
  /** Half the width of the cleft, and where its rock face stands. */
  half: number; face: number;
  /** The steps go up from z = `foot` to z = `top`, and the bank ends at z = `out`. */
  foot: number; top: number; out: number; bank: number;
}
export const HOUSE: Mound = { rx: 46, rz: 42, h: 17.5, half: 7, face: 22, foot: 29, top: 36, out: 47, bank: 3 };
export const HALL: Mound = { rx: 125, rz: 112, h: 44, half: 15, face: 86, foot: 97, top: 110, out: 131, bank: 6 };
const clamp = (v: number) => Math.min(1, Math.max(0, v)), POW = 2.3;

const out = (g: Mound, x: number, z: number) => (Math.abs(x / g.rx) ** POW + Math.abs(z / g.rz) ** POW) ** (1 / POW);
const dome = (g: Mound, x: number, z: number) => { const t = out(g, x, z); return t >= 1 ? -0.4 : g.h * (1 - t ** 3.4) + (1 - t) * 0.07 * g.h * (Math.sin(x * 7 / g.rx + 1) + Math.sin(z * 6 / g.rz + x * 3 / g.rx)); };
/** The floor of the cleft. */
const cleft = (g: Mound, z: number) => (z < g.foot ? 0.06 : z < g.top ? 0.06 + (g.bank - 0.1) * clamp((z - g.foot) / (g.top - g.foot)) - 0.35 : z < g.top + 2 ? g.bank : g.bank * (1 - clamp((z - g.top - 2) / (g.out - g.top - 2))) - 0.05);
/** How high the grass is over a point. */
export function grassAt(g: Mound, x: number, z: number): number {
  if (z >= g.face && Math.abs(x) <= g.half + 0.05) return cleft(g, z);
  const side = clamp(1 - (Math.abs(x) - g.half) / (g.half * 1.1)), low = z > g.foot ? (z < g.top ? g.bank * clamp((z - g.foot) / (g.top - g.foot)) : cleft(g, z)) * side * side * (3 - 2 * side) : 0;
  return Math.max(dome(g, x, z), low);
}
/** Where, this way round from the middle, the grass is `up` feet high, and which way the slope faces there. */
export function onSlope(g: Mound, a: number, up: number): { x: number; z: number; turn: number } {
  let lo = 0, hi = Math.max(g.rx, g.rz);
  for (let i = 0; i < 24; i++) { const r = (lo + hi) / 2; if (dome(g, r * Math.sin(a), r * Math.cos(a)) > up) lo = r; else hi = r; }
  const x = lo * Math.sin(a), z = lo * Math.cos(a), e = 0.5, dx = out(g, x + e, z) - out(g, x - e, z), dz = out(g, x, z + e) - out(g, x, z - e);
  return { x, z, turn: Math.atan2(-dx, dz) };
}

function turf(m: Model, g: Mound, rows: number, side: number) {
  const zs = [...new Set([...Array.from({ length: rows + 1 }, (_, i) => -g.rz * Math.cos((i / rows) * Math.PI)).filter((z) => Math.abs(z - g.face) > g.rz * 0.05), g.face - 0.3, g.face, ...(rows > 12 ? [g.foot, g.top, g.top + 2, (g.top + g.out) / 2] : [g.top]), g.out])].sort((a, b) => a - b);
  const xs = (z: number) => {
    const half = Math.max(g.half * 2.1, Math.abs(z) < g.rz ? g.rx * (1 - Math.abs(z / g.rz) ** POW) ** (1 / POW) : 0), to = g.half + 0.6;
    const wing = Array.from({ length: side + 1 }, (_, i) => to + (half - to) * Math.sin(((i / side) * Math.PI) / 2));
    return [...wing.map((x) => -x).reverse(), -g.half, g.half, ...wing];
  };
  const at = (k: number): V[] => xs(zs[k]).map((x) => [x, grassAt(g, x, zs[k]), zs[k]]);
  for (let k = 1; k < zs.length; k++) {
    const a = at(k - 1), b = at(k);
    for (let i = 1; i < a.length; i++) m.at(rows > 12 ? 0.9 + 0.2 * chance(i, k) : 1).quad(b[i - 1], b[i], a[i], a[i - 1]);
  }
}
const open = (g: Mound, x: number, z: number) => z > g.face - 1 && Math.abs(x) < g.half + 1.2;
/** Tufts of long grass. */
function tufts(m: Model, g: Mound, n: number, high: number) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n) * 0.985, x = g.rx * r * Math.cos(a), z = g.rz * r * Math.sin(a), y = grassAt(g, x, z);
    if (y < 0 || open(g, x, z)) continue;
    const t = chance(i, 1) * 6.28, w = high * 0.34, h = high * (0.55 + 0.8 * chance(i, 2)), c = w * Math.cos(t), s = w * Math.sin(t), tip: V = [x + 0.5 * s + (x / g.rx) * 0.8, y + h, z - 0.5 * c + (z / g.rz) * 0.8];
    m.at(1.3 + 0.35 * chance(i, 3)).tri([x - c, y - 0.3, z - s], [x + c, y - 0.3, z + s], tip).tri([x + c, y - 0.3, z + s], [x - c, y - 0.3, z - s], tip);
  }
}
/** Wildflowers, which grow in drifts. Each `kind` has drifts of its own. */
function blooms(m: Model, g: Mound, kind: number, n: number, big: number) {
  const drifts = Math.round(n / 17);
  for (let i = 0; i < n; i++) {
    const d = i % drifts, a = chance(d, kind * 9 + 1) * 6.283, r = 0.95 * Math.sqrt(chance(d, kind * 9 + 2)), b = chance(i, kind + 40) * 6.283, s = (0.03 + 0.15 * chance(i, kind + 50)) * (0.6 + chance(d, kind + 60));
    const x = g.rx * (r * Math.cos(a) + s * Math.cos(b)), z = g.rz * (r * Math.sin(a) + s * Math.sin(b)), y = grassAt(g, x, z) + big * (1.5 + 1.4 * chance(i, kind + 70));
    if (out(g, x, z) > 0.985 || open(g, x, z)) continue;
    const q = big * (0.75 + 0.5 * chance(i, kind + 80)), lx = (x / g.rx) * 0.7, lz = (z / g.rz) * 0.7, p = (k: number): V => { const t = (k * 6.2832) / 5 + b, u = q * Math.cos(t), v = q * Math.sin(t); return [x + u, y - u * lx - v * lz, z + v]; };
    for (let k = 0; k < 5; k++) m.at(k % 2 ? 1.06 : 0.94).tri([x, y - q * 0.25, z], p(k + 1), p(k));
  }
}
/** The rock of the cleft, in layers, as if water had worn it. */
function mouth(m: Model, g: Mound, n: number, rows: number) {
  const bend = g.half * 0.45, e = g.half + 0.25, far = g.top + 1, line: [number, number][] = [];
  const legs = Math.round(n * 0.33), turn = Math.max(1, Math.round(n * 0.06)), back = n - 2 * legs - 2 * turn;
  for (let i = 0; i < legs; i++) line.push([-e, far + ((g.face + bend - far) * i) / legs]);
  for (let i = 0; i < turn; i++) { const a = ((i / turn) * Math.PI) / 2; line.push([-e + bend * (1 - Math.cos(a)), g.face + bend * (1 - Math.sin(a))]); }
  for (let i = 0; i < back; i++) line.push([-(e - bend) + (2 * (e - bend) * i) / back, g.face]);
  for (let i = 0; i < turn; i++) { const a = ((i / turn) * Math.PI) / 2; line.push([e - bend + bend * Math.sin(a), g.face + bend * (1 - Math.cos(a))]); }
  for (let i = 0; i <= legs; i++) line.push([e, g.face + bend + ((far - g.face - bend) * i) / legs]);
  const big = g.half / 7, at = (i: number, j: number): V => {
    const [x, z] = line[i], [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
    const top = Math.max(grassAt(g, x - nx * 2.2 * big, z - nz * 2.2 * big), cleft(g, z)) + 0.55 * big, back = j > rows, y = back ? top - 1.3 * big : -0.5 + ((top + 0.5) * j) / rows;
    const o = back ? -1.5 * big : rows > 4 ? big * (0.75 + water(i * 0.9, y / big) * (j === rows ? 0.3 : 1)) : 0.75 * big;
    return [x + nx * o, y, z + nz * o];
  };
  for (let j = 0; j <= rows; j++) for (let i = 1; i < line.length; i++) m.at(j === rows ? 1.12 : rows > 4 ? [0.84, 1.04, 1.1, 0.94][(j + Math.floor(i / 9)) % 4] : 0.99).quad(at(i - 1, j), at(i, j), at(i, j + 1), at(i - 1, j + 1));
}
/** Trodden earth over the bank, down to the head of the steps. */
function tread(m: Model, g: Mound, n: number) {
  const from = g.top - 0.6, e = (k: number, s: number): V => { const z = from + ((g.out + 1.5 - from) * k) / n; return [s * g.half * (0.72 + 0.12 * Math.sin(k * 1.9 + s)), Math.max(0, cleft(g, z)) + 0.14, z]; };
  for (let k = 0; k < n; k++) m.at(1).quad(e(k, -1), e(k + 1, -1), e(k + 1, 1), e(k, 1));
}
/** Broad steps, bowed and worn in the middle, going down towards -z. */
function stair(m: Model, wide: number, high: number, long: number, n: number, rich: boolean) {
  const k = rich ? 8 : 2;
  for (let s = 0; s < n; s++) {
    const y = (high * (s + 1)) / n, bow = (u: number) => (rich ? 0.55 * (1 - u * u) + 0.12 * chance(s, Math.round(u * 9)) : 0.35), z = (u: number, d: number) => -long / 2 + (long * (s + d)) / n + (d < 1 ? bow(u) : rich ? 0.6 : 0.35);
    for (let i = 0; i < k; i++) {
      const u = -1 + (2 * i) / k, v = -1 + (2 * (i + 1)) / k, a = (u * wide) / 2, b = (v * wide) / 2, lo = (high * s) / n - 0.3, dip = (q: number) => (rich ? 0.16 * (1 - q * q) : 0);
      m.at(0.82).quad([b, lo, z(v, 0)], [a, lo, z(u, 0)], [a, y - dip(u), z(u, 0)], [b, y - dip(v), z(v, 0)]).at(1.02 + (rich ? 0.1 * chance(i, s) : 0.05)).quad([b, y - dip(v), z(v, 0)], [a, y - dip(u), z(u, 0)], [a, y - dip(u), z(u, 1)], [b, y - dip(v), z(v, 1)]);
    }
  }
}
const size = (g: Mound): [number, number, number] => [g.rx * 2, g.h, g.out * 2];
const set = (name: string, g: Mound, big: number): Forms => ({
  [`earth-${name}`]: { size: size(g), stretch: 2.6, fine: (m) => turf(m, g, 27, 15), plain: (m) => turf(m, g, 7, 3) },
  [`grass-${name}`]: { size: size(g), stretch: 2.6, fine: (m) => tufts(m, g, 1280, 0.95 * big), plain: 'bare' } satisfies Form,
  ...Object.fromEntries([0, 1, 2].map((k) => [`flowers-${name}-${k}`, { size: size(g), stretch: 2.6, fine: (m: Model) => blooms(m, g, k, 440, 0.42 * big), plain: 'bare', keep: 5 * big } satisfies Form])),
  [`mouth-${name}`]: { size: size(g), stretch: 2.6, fine: (m) => mouth(m, g, 60, 13), plain: (m) => mouth(m, g, 16, 2) },
  /** What is left of it: the lower half, without its roof of grass. */
  [`mouth-${name}-broken`]: { size: size(g), stretch: 2.6, fine: (m) => mouth(m, { ...g, h: g.h * 0.55 }, 48, 9), plain: (m) => mouth(m, { ...g, h: g.h * 0.55 }, 16, 2) },
  [`tread-${name}`]: { size: size(g), stretch: 2.6, fine: (m) => tread(m, g, 9), plain: (m) => tread(m, g, 6) },
  [`steps-${name}`]: { size: [g.half * 2, g.bank, g.top - g.foot], stretch: 2.6, fine: (m) => stair(m, g.half * 2, g.bank, g.top - g.foot, name === 'hall' ? 8 : 4, true), plain: (m) => stair(m, g.half * 2, g.bank, g.top - g.foot, name === 'hall' ? 8 : 4, false) },
});
/** The swell of turf over a window: the slope comes forward round it. It reaches back from z = 0 into the mound. */
function brow(m: Model, n: number, deep: number) {
  const hill = (x: number, t: number) => -1 + (8.9 - 0.8 * t) * Math.exp(-((Math.abs(x) / (6.6 + 2 * t)) ** 3.2)), X = (i: number) => -12 + (24 * i) / n, Z = (x: number, t: number) => -12 * t - 1.1 * (1 - t) * (Math.abs(x) / 12) ** 2;
  const at = (i: number, k: number): V => { const x = X(i), t = k / deep; return [x, hill(x, t) + (n > 9 ? 0.12 * Math.sin(x * 2 + k * 3) * (k ? 1 : 0) : 0), Z(x, t)]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < deep; k++) m.at(n > 9 ? 0.92 + 0.18 * chance(i, k) : 1).quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1));
    const a = at(i, 0), b = at(i + 1, 0); m.at(0.84).quad([a[0], -1, a[2]], [b[0], -1, b[2]], b, a);
    if (n > 9) for (let k = 0; k < 7; k++) { const x = a[0] + ((k + 0.5) / 7) * (24 / n), y = hill(x, 0), w = 0.28, l = 0.5 + 0.7 * chance(i, k + 9); if (y > 0) m.at(1.2 + 0.3 * chance(k, i)).tri([x + w, y + 0.1, Z(x, 0)], [x - w, y + 0.1, Z(x, 0)], [x + 0.2, y + 0.1 - l * 0.7, Z(x, 0) + 0.45]).tri([x - w, y, Z(x, 0) + 0.02], [x + w, y, Z(x, 0) + 0.02], [x, y + l, Z(x, 0) + 0.2]); }
  }
}
export const mounds: Forms = {
  'turf-brow': { size: [24, 8.5, 13], stretch: 1.5, fine: (m) => brow(m, 22, 7), plain: (m) => brow(m, 8, 2) },
  ...set('house', HOUSE, 1), ...set('hall', HALL, 1.7),
  'frame-hall': ring({ half: 7.6, high: 17, thick: 3, z: 1.9, back: 5, arch: true }),
  'frame-hall-broken': ring({ half: 7.6, high: 17, thick: 3, z: 1.9, back: 5, arch: true, upTo: 0.34 }),
};
