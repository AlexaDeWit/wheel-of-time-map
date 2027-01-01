// What only the Aesdaishar Palace is made of: fronts of red and green tile in large bays, domes in the same colours,
// galleries of stone worked like lace, the Red Horse, a ceiling painted like the sky, and the rock that carries it all.
import { arch, band, lace, type P } from '../altaran/curves';
import { parts as andor } from '../andor/parts';
import { parts as altara } from '../altaran/parts';
import type { Form, Forms } from '../format';
import { beasts } from '../travelers/beasts';
import { chance, type Model, type V } from '../model';
import { PANTILE, pitched, pitchedSize } from '../roofs';
import { OUTLINE, TOP, crag, slopes, street } from './aesdaishar-hill';

const TAU = Math.PI * 2;
type Make = (m: Model, rich: boolean) => unknown;
const both = (size: Form['size'], stretch: Form['stretch'], f: Make, keep?: number): Form => ({ size, stretch, keep, fine: (m) => void f(m, true), plain: (m) => void f(m, false) });

// ---------- Fronts ----------
/** A storey, and the width of a bay: four windows. Two storeys go in one part. */
export const FL = 16.8, BAY = 48;
const LIGHTS = [-18, -6, 6, 18];
/** A four-sided piece of a pattern, laid in separate tiles that differ a little. Corners anticlockwise. */
function mosaic(m: Model, [a, b, c, d]: readonly [P, P, P, P], nu: number, nv: number, salt: number, at: (p: P) => V) {
  const on = (u: number, v: number): V => at([0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as unknown as P);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.at(0.99 + 0.16 * (chance(i + salt, j + 3) - 0.5)).quad(on(i / nu, j / nv), on((i + 1) / nu, j / nv), on((i + 1) / nu, (j + 1) / nv), on(i / nu, (j + 1) / nv));
}
const flat = ([x, y]: P): V => [x, y, 0.12];
const diamond = (x: number, y: number, rx: number, ry: number): [P, P, P, P] => [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]];
/** Halves of a lozenge at the edge of a bay, so that neighbours make whole ones. */
function lozenge(m: Model, x: number, y: number, rx: number, ry: number, rich: boolean, salt: number, at = flat) {
  const e = BAY / 2, n = rich ? 4 : 1;
  if (Math.abs(x) < e - 0.1) { mosaic(m, diamond(x, y, rx, ry), n, n, salt, at); return; }
  const s = -Math.sign(x); // the half that lies inside
  m.at(1); const a = at([x, y - ry]), b = at([x + s * rx, y]), c = at([x, y + ry]); if (s > 0) m.tri(a, b, c); else m.tri(a, c, b);
}
/** Great lozenges between the windows, with a small one over each window. */
const stars: Make = (m, rich) => { for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const x = -24 + i * 12, y = f * FL + 8.1; lozenge(m, x, y, 2.7, 6.6, rich, i + f * 9); if (i < 4) lozenge(m, x + 6, f * FL + FL - 0.9, 2.6, 1.5, rich && f > 2, i, flat); } };
/** Zigzags from edge to edge. */
const waves: Make = (m, rich) => {
  for (let f = 0; f < 2; f++) for (const [y, high] of [[0.4, 1.5], [12.1, 1.5]]) for (let i = 0; i < 8; i++) { const x = -24 + i * 6, up = i % 2 ? [2.4, 0] : [0, 2.4], g = f * FL + y; mosaic(m, [[x, g + up[0]], [x + 6, g + up[1]], [x + 6, g + up[1] + high], [x, g + up[0] + high]], rich ? 5 : 1, rich ? 2 : 1, i + f * 11, flat); }
  if (rich) for (let f = 0; f < 2; f++) for (const x of [-12, 0, 12]) lozenge(m, x, f * FL + 8.2, 1.5, 3, true, x + 40);
};
/** Steps, built up in squares between the windows, as on a rug. */
const stairs: Make = (m, rich) => {
  for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) {
    const x = -24 + i * 12, g = f * FL + 1.2;
    [3.3, 2.2, 1.1, 2.2, 3.3].forEach((r, k) => { const l = Math.max(-24, x - r), e = Math.min(24, x + r), y = g + k * 2.8; if (!rich && k === 2) return; mosaic(m, [[l, y], [e, y], [e, y + 2.8], [l, y + 2.8]], rich ? Math.max(1, Math.round((e - l) / 1.1)) : 1, rich ? 2 : 1, i * 7 + k, flat); });
  }
};
/** A dark window under a pointed arch, in a frame of pale stone. */
function light(m: Model, x: number, y: number, w: number, spring: number, rise: number, rich: boolean, edge = 0.65) {
  const move = (p: P[]): P[] => p.map(([a, b]) => [a + x, b + y]), n = rich ? 4 : 1;
  const inner = move(arch(w, spring, rise, n)), outer = move(arch(w + edge * 2, spring, rise + edge * 1.25, n));
  m.at(0.2).plate(inner, rich ? 0.22 : 0.62, rich ? 0.22 : 0.62);
  if (!rich) { const l = x - w / 2 - edge, r = x + w / 2 + edge, t = y + spring + rise * 0.55; m.at(1.04).quad([l, y - 0.6, 0.42], [r, y - 0.6, 0.42], [r, t, 0.42], [l, t, 0.42]); return; }
  band(m.at(1.04), inner, outer, 0.1, 0.75);
  m.at(1.06).slab(x - w / 2 - edge - 0.3, y - 0.7, 0, x + w / 2 + edge + 0.3, y, 1).at(0.62).slab(x - 0.1, y, 0.22, x + 0.1, y + spring + rise * 0.9, 0.4).slab(x - w / 2, y + spring * 0.6, 0.22, x + w / 2, y + spring * 0.6 + 0.18, 0.4);
}
/** A string course, and posts at the edges. */
function trim(m: Model, y: number, rich: boolean, out = 1) { m.at(1.05).slab(-BAY / 2, y - 1, 0, BAY / 2, y, out); if (rich) m.at(0.86).slab(-BAY / 2, y - 1.5, 0, BAY / 2, y - 1, out * 0.6); }
const upper = (floors: number): Make => (m, rich) => { for (let f = 0; f < floors; f++) { for (const x of LIGHTS) light(m, x, f * FL + 3.2, 4.4, 5.6, 2.6, rich); trim(m, (f + 1) * FL, rich, f === floors - 1 ? 1.5 : 0.8); } };
/** The ground floor: a plinth, and broader windows, their sills above a man's head. */
const low: Make = (m, rich) => { m.at(0.97).slab(-BAY / 2, -0.5, 0, BAY / 2, 2.2, 1); for (const x of [-12, 12]) light(m, x, 5, 9, 3.6, 4.6, rich, 0.9); trim(m, FL, rich); if (rich) for (const x of [-12, 12]) for (const o of [-2.2, 2.2]) m.at(0.62).slab(x + o - 0.1, 5, 0.22, x + o + 0.1, 10.4, 0.4); };

/** Ten bays of these would be a court's side: a floor on brackets, thin columns, and a rail and a head of stone lace. */
const GW = 24, GD = 7.5;
const gallery: Make = (m, rich) => {
  m.at(1).box(-GW / 2, -0.9, 0, GW / 2, 0, GD, 'klr').at(0.9); for (const x of [-8, 0, 8]) m.slab(x - 0.5, -3.4, 0, x + 0.5, -0.9, 3.4);
  m.at(1.04).box(-GW / 2, FL - 1.8, 0, GW / 2, FL - 0.9, GD + 0.5, 'klr'); m.at(0.5).quad([-GW / 2, FL - 1.8, 0], [GW / 2, FL - 1.8, 0], [GW / 2, FL - 1.8, GD], [-GW / 2, FL - 1.8, GD]);
  for (const x of [-10, -2, 6]) if (rich) m.at(1).lathe([[0.55, 0], [0.34, 0.8], [0.3, 10.4], [0.62, 11.4]], 7, [1.05, 1, 0.9], x + 2, GD - 0.5); else m.at(1).box(x + 1.65, 0, GD - 0.85, x + 2.35, 11.4, GD - 0.15, 'tbk');
  if (!rich) { m.at(0.84).quad([-GW / 2, 0, GD - 0.2], [GW / 2, 0, GD - 0.2], [GW / 2, 3.7, GD - 0.2], [-GW / 2, 3.7, GD - 0.2]).quad([-GW / 2, 12, GD - 0.3], [GW / 2, 12, GD - 0.3], [GW / 2, FL - 1.8, GD - 0.3], [-GW / 2, FL - 1.8, GD - 0.3]); return; }
  lace(m.at(1.03), (u, v, o) => [u, v, GD - 0.2 + o], [-GW / 2, GW / 2], [0, 3.5], 1.75, undefined, 0.3); m.at(1.06).slab(-GW / 2, 3.5, GD - 0.5, GW / 2, 3.9, GD);
  // The head is cut to a pointed arch between each pair of columns.
  lace(m.at(1.02), (u, v, o) => [u, Math.max(v, 15 - 4 * Math.abs(Math.abs(((u + 12 + 800) % 8) - 4) / 4) ** 1.6), GD - 0.4 + o], [-GW / 2, GW / 2], [11, 15], 1.33, undefined, 0.34);
};

// ---------- Domes ----------
const DOME: P[] = [[27, 0], [28.6, 3], [29.7, 7.5], [30, 12], [29.2, 17], [27, 22], [23.6, 27], [19, 31.6], [13.6, 35.4], [8, 38.6], [3.4, 41.4], [0, 44]];
const SIDES = 48, FEW = 12;
/** A point on the dome: u from 0 to 1 round it, v up it from 0 to 11. The plain dome has fewer sides, and the pattern follows it. */
const onDome = (u: number, v: number, o: number, rich: boolean): V => {
  const k = Math.min(10, Math.floor(v)), t = v - k, r = DOME[k][0] + (DOME[k + 1][0] - DOME[k][0]) * t + o, y = DOME[k][1] + (DOME[k + 1][1] - DOME[k][1]) * t + o * Math.min(1, v / 9), n = rich ? SIDES : FEW;
  const a = u * TAU, one = TAU / n, near = Math.abs(((a % one) + one) % one - one / 2), cut = r * (Math.cos(one / 2) / Math.cos(near)); return [cut * Math.cos(-a), y, cut * Math.sin(-a)];
};
const ROWS = [0, 2, 4, 7, 9, 11];
const dome: Make = (m, rich) => {
  const n = rich ? SIDES : FEW, ks = rich ? DOME.map((_, i) => i) : ROWS;
  for (let j = 1; j < ks.length; j++) for (let i = 0; i < n; i++) { const a = onDome(i / n, ks[j - 1], 0, rich), b = onDome((i + 1) / n, ks[j - 1], 0, rich), c = onDome((i + 1) / n, ks[j], 0, rich), d = onDome(i / n, ks[j], 0, rich); m.at(rich ? 0.98 + 0.06 * (chance(i, j) - 0.5) : 0.98); if (j < ks.length - 1) m.quad(a, b, c, d); else m.tri(a, b, d); }
};
/** A net of lozenges, smaller towards the top. */
const net: Make = (m, rich) => {
  const n = 12; for (const [j, v, r] of [[0, 1.5, 1.35], [1, 4.1, 1.45], [2, 6.6, 1.25], [3, 8.8, 0.95]] as const) for (let i = 0; i < n; i++) { const u = (i + (j % 2) / 2) / n, p = diamond(u, v, 0.39 / n, r); if (rich) mosaic(m, p, 4, 4, i + j * 13, ([a, b]) => onDome(a, b, 0.35, true)); else m.at(0.99).quad(...(p.map(([a, b]) => onDome(a, b, 1.3, false)) as [V, V, V, V])); }
};
/** Broad stripes that run up to the point, their edges in steps. */
const gores: Make = (m, rich) => {
  const n = 12, seams = rich ? 10 : 3; for (let i = 0; i < n; i++) for (let k = 0; k < seams; k++) { const v0 = (k / seams) * 10, v1 = ((k + 1) / seams) * 10, w = rich && k % 2 ? 0.31 : rich ? 0.2 : 0.25, u = (i + 0.5) / n, p: [P, P, P, P] = [[u - w / n, v0], [u + w / n, v0], [u + w / n, v1], [u - w / n, v1]]; if (rich) mosaic(m, p, 3, 2, i * 3 + k, ([a, b]) => onDome(a, b, 0.35, true)); else m.at(0.99).quad(...(p.map(([a, b]) => onDome(a, b, 1.2, false)) as [V, V, V, V])); }
};
/** The wall under a dome, and its windows. */
const DH = 15;
const drumDress: Make = (m, rich) => {
  const n = rich ? 24 : 12, ring = (r: number, y0: number, y1: number, t: number) => m.at(t).lathe(rich ? [[26, y0], [r, y0], [r, y1], [26, y1]] : [[r, y0], [r, y1], [26, y1]], n);
  ring(28.2, DH - 1.6, DH, 1.05); if (rich) { ring(27.8, 0, 1.4, 1); ring(27.5, DH - 2.4, DH - 1.6, 0.88); }
  for (let j = 0; j < 12; j++) { const a = ((j + 0.5) / 12) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(26.4 + o) * c + u * s, y, (26.4 + o) * s - u * c], p = arch(5, 5, 3, rich ? 3 : 1).map(([x, y]): P => [x, y + 2.8]), q = arch(6.6, 5, 3.9, rich ? 3 : 1).map(([x, y]): P => [x, y + 2.4]);
    for (let i = 1; i < p.length - 1; i++) m.at(0.22).tri(at(p[0][0], p[0][1], 0.5), at(p[i][0], p[i][1], 0.5), at(p[i + 1][0], p[i + 1][1], 0.5));
    if (rich) for (let i = 1; i < p.length; i++) m.at(1.05).quad(at(q[i - 1][0], q[i - 1][1], 0.8), at(q[i][0], q[i][1], 0.8), at(p[i][0], p[i][1], 0.8), at(p[i - 1][0], p[i - 1][1], 0.8)); }
};
const drum: Make = (m, rich) => m.at(1).lathe([[26.4, -0.5], [26.4, DH], [0, DH]], rich ? 24 : 12, [1, 0.9]);

// ---------- Roofs ----------
export const ROOF = pitchedSize(24, 54, 19);
const tiles = pitched(PANTILE, ROOF);
/** A great lozenge on each slope of a bay of roof, with a border of halves along the eaves. */
const roofFigure: Make = (m, rich) => {
  const [W, H, D] = ROOF, run = Math.hypot(H, D / 2), ny = D / 2 / run, nz = H / run;
  for (const s of [1, -1]) { const at = ([u, t]: P): V => { const lift = rich ? 0.75 : 1; return [s * u, H * (1 - t) + lift * ny, s * ((D / 2) * t + lift * nz)]; };
    mosaic(m, [[0, 0.8], [W * 0.36, 0.48], [0, 0.16], [-W * 0.36, 0.48]], rich ? 7 : 1, rich ? 7 : 1, s + 5, at);
    for (const e of [-1, 1]) { const x = e * W / 2, c: [V, V, V] = [at([x, 0.98]), at([x - e * W * 0.2, 0.98]), at([x, 0.7])]; m.at(0.98); if (e > 0) m.tri(c[1], c[0], c[2]); else m.tri(c[0], c[1], c[2]); } }
};

// ---------- Towers ----------
const SW = 24, SH = 78;
/** Steps of tile that climb round a tower. */
const spiral: Make = (m, rich) => { const n = rich ? 64 : 14, R = 12, k = rich ? 0.2 : 0.75; for (const o of [0, 0.5]) for (let i = 0; i < n; i++) { const a = (i / n) * 1.5 + o, b = ((i + 1) / n) * 1.5 + o, y0 = (i / n) * (SH - 12) + 1, y1 = ((i + 1) / n) * (SH - 12) + 1, p = (t: number, y: number): V => [(R + k) * Math.cos(-t * TAU), y, (R + k) * Math.sin(-t * TAU)], e = rich ? (y0 + y1) / 2 : 0; m.at(0.98 + 0.1 * (chance(i, 4) - 0.5)); if (rich) m.quad(p(a, e), p(b, e), p(b, e + 9), p(a, e + 9)); else m.quad(p(a, y0), p(b, y1), p(b, y1 + 9), p(a, y0 + 9)); } };
const towerDress: Make = (m, rich) => {
  const n = rich ? 24 : 8; for (const [y, r] of [[0, 12.9], [SH - 2, 13.2]]) m.at(1.04).lathe(rich ? [[11.8, y - 0.5], [r, y - 0.5], [r, y + 2], [11.8, y + 2]] : [[r, y - 0.5], [r, y + 2], [11.8, y + 2]], n);
  for (let j = 0; j < 8; j++) { const y = 11 + j * 8, a = j * 1.9, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number, o: number): V => [(12 + o) * c + u * s, v, (12 + o) * s - u * c]; m.at(0.2).quad(at(-1.1, y, 0.5), at(1.1, y, 0.5), at(1.1, y + 5, 0.5), at(-1.1, y + 5, 0.5)); if (rich) for (const e of [-1, 1]) m.at(1.05).quad(at(e * 1.5 - 0.4, y - 0.5, 0.7), at(e * 1.5 + 0.4, y - 0.5, 0.7), at(e * 1.5 + 0.4, y + 5.6, 0.7), at(e * 1.5 - 0.4, y + 5.6, 0.7)); }
};
/** A great mirror in its frame, with a lamp before it, as on the towers along the Blight. It looks along +z. */
const mirror: Make = (m, rich) => { const n = rich ? 20 : 8, p = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * TAU), 6 + r * Math.sin((i / n) * TAU), z]; for (let i = 0; i < n; i++) { m.at(1.25).tri([0, 6, -0.4], p(i, 4, 0.2), p(i + 1, 4, 0.2)).at(0.8).quad(p(i, 4, 0.5), p(i, 4.7, 0.5), p(i + 1, 4.7, 0.5), p(i + 1, 4, 0.5)).at(0.55).tri([0, 6, -0.7], p(i + 1, 4.7, 0), p(i, 4.7, 0)); } for (const s of [-1, 1]) m.at(0.7).beam([s * 4.9, 0, -0.5], [s * 4.9, 6.6, 0], 0.5); m.at(0.6).beam([-5, 0.3, -0.5], [5, 0.3, -0.5], 0.6).beam([0, 0, 4], [0, 5, 4], 0.35); };

// ---------- The Red Horse ----------
/** A horse on its hind legs, seen from its left, so that it goes towards -x. */
const horse: Make = (m, rich) => {
  const z = rich ? 0.45 : 0.4, piece = (...p: P[]) => { const a = p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0); m.plate(a > 0 ? p : [...p].reverse(), rich ? 0 : z, z); };
  const limb = (pts: P[], w: number[]) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, u = w[i - 1] / 2, v = w[i] / 2; piece([a[0] + nx * u, a[1] + ny * u], [a[0] - nx * u, a[1] - ny * u], [b[0] - nx * v, b[1] - ny * v], [b[0] + nx * v, b[1] + ny * v]); } };
  m.at(1); limb([[1.5, 2.9], [0.3, 4.4], [-1.1, 5.9]], [2.5, 2.05, 2.3]); // rump, barrel and chest
  limb([[-1, 5.9], [-1.75, 7.4], [-2.05, 8.3]], [2, 1.25, 0.95]); limb([[-1.8, 8.45], [-3.5, 7.5]], [1.15, 0.6]); piece([-2, 8.7], [-1.6, 8.7], [-1.75, 9.3]); // neck, head, ear
  limb([[1.3, 2.9], [2.1, 1.7], [1.5, 0.3]], [1.8, 0.75, 0.5]); limb([[0.9, 3], [0.5, 1.7], [-0.1, 0.3]], [1.6, 0.75, 0.5]); for (const x of [1.25, -0.35]) piece([x - 0.5, 0], [x + 0.4, 0], [x + 0.45, 0.45], [x - 0.15, 0.45]);
  limb([[-1.5, 5.5], [-3.1, 5.9], [-3.3, 4.6]], [1.1, 0.6, 0.42]); limb([[-1.2, 5], [-2.7, 4.5], [-2.7, 3.2]], [1.1, 0.6, 0.42]);
  limb([[2.3, 3.6], [3.5, 4.3], [4, 3.2], [3.7, 1.9]], [0.5, 1, 0.95, 0.2]); // tail
  if (rich) for (let i = 0; i < 5; i++) { const t = i / 5, x = -1.35 + 1.0 * (1 - t) - 0.1, y = 6.4 + 2 * t; piece([x - 0.3, y + 0.5], [x + 0.9 - 0.25 * t, y - 0.15], [x - 0.1, y - 0.3]); } // mane
};

// ---------- The hall with the painted dome ----------
const SKY = 60;
const skyAt = (u: number, e: number, o: number): V => { const a = u * TAU, r = (SKY - o) * Math.cos(e), y = (SKY - o) * Math.sin(e); return [r * Math.cos(a), y, r * Math.sin(a)]; };
/** Half a ball, seen from inside. */
const sky: Make = (m, rich) => { const n = rich ? 32 : 9, k = rich ? 10 : 4; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const e0 = (j / k) * 1.5708, e1 = ((j + 1) / k) * 1.5708; m.at(1.18 - 0.28 * ((j + 0.5) / k)); if (j < k - 1) m.quad(skyAt(i / n, e0, 0), skyAt((i + 1) / n, e0, 0), skyAt((i + 1) / n, e1, 0), skyAt(i / n, e1, 0)); else m.tri(skyAt(i / n, e0, 0), skyAt((i + 1) / n, e0, 0), skyAt(i / n, e1, 0)); } };
const clouds: Make = (m, rich) => { const n = 13; for (let i = 0; i < n; i++) { const u = i / n + 0.03 * chance(i, 1), e = 0.28 + 0.75 * chance(i, 2), big = 0.6 + 0.6 * chance(i, 3); for (const [du, de, w, h] of rich ? [[0, 0, 0.032, 0.07], [-0.028, -0.02, 0.026, 0.045], [0.03, -0.015, 0.03, 0.05], [0.012, 0.045, 0.02, 0.05]] : [[0, 0, 0.05, 0.07]]) { const k = rich ? 10 : 5, s = 1 / Math.cos(e), q = (j: number): V => skyAt(u + big * s * (du + w * Math.cos((j / k) * TAU)), e + big * (de + h * Math.sin((j / k) * TAU)), rich ? 1.2 + 0.2 * (du + 0.1) : 3); for (let j = 0; j < k; j++) m.at(1 + 0.06 * Math.sin((j / k) * TAU)).tri(skyAt(u + big * s * du, e + big * de, 1.2), q(j), q(j + 1)); } } };
/** The ceiling round the foot of it, 320 by 250, seen from below, and the ring that the columns carry. */
export const HALL = { w: 320, d: 250, r: SKY };
const ceiling: Make = (m, rich) => {
  // As many steps from corner to corner as from there to the middle of a side.
  const n = rich ? 48 : 8, turn = (i: number) => { const c = Math.atan2(HALL.d, HALL.w), at = [0, c, Math.PI / 2, Math.PI - c, Math.PI, Math.PI + c, Math.PI * 1.5, TAU - c, TAU], k = ((i % n) / n) * 8, j = Math.floor(k); return at[j] + (at[j + 1] - at[j]) * (k - j); };
  const rim = (i: number): P => { const a = turn(i), c = Math.cos(a), s = Math.sin(a), k = Math.min(HALL.w / 2 / Math.max(1e-6, Math.abs(c)), HALL.d / 2 / Math.max(1e-6, Math.abs(s))); return [c * k, s * k]; }, on = (i: number, r: number, y: number): V => [r * Math.cos(turn(i)), y, r * Math.sin(turn(i))];
  for (let i = 0; i < n; i++) { const a = rim(i), b = rim(i + 1); m.at(0.96).quad(on(i, SKY + 3, 0), [a[0], 0, a[1]], [b[0], 0, b[1]], on(i + 1, SKY + 3, 0)); m.at(1.05).quad(on(i, SKY + 3, -3), on(i + 1, SKY + 3, -3), on(i + 1, SKY - 3, -3), on(i, SKY - 3, -3)).quad(on(i, SKY - 3, -3), on(i + 1, SKY - 3, -3), on(i + 1, SKY - 3, 1), on(i, SKY - 3, 1)).at(0.9).quad(on(i + 1, SKY + 3, -3), on(i, SKY + 3, -3), on(i, SKY + 3, 0), on(i + 1, SKY + 3, 0)); }
};

// ---------- People in marble, and coaches ----------
/** A woman with her arms full of flowers. Her foot is at y = 0. */
const statue: Make = (m, rich) => {
  if (!rich) { m.at(0.97).lathe([[1.5, 0], [0.9, 3.6], [1.15, 4.9], [0.35, 5.6], [0.5, 6.2], [0, 6.9]], 7); return; }
  const n = 20, ring = [[1.55, 0], [1.3, 1.2], [1, 2.6], [0.78, 3.7], [0.95, 4.5], [0.98, 5], [0.34, 5.5]] as const, p = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, f = 1 + (k < 4 ? 0.09 * (4 - k) * 0.4 * (i % 2 ? -1 : 1) : 0); return [ring[k][0] * f * Math.cos(a), ring[k][1], ring[k][0] * f * 0.8 * Math.sin(a)]; };
  for (let k = 1; k < ring.length; k++) for (let i = 0; i < n; i++) m.at(i % 2 ? 1.04 : 0.9).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1));
  m.at(1.04).lathe([[0, 5.4], [0.3, 5.5], [0.46, 6], [0.42, 6.5], [0, 6.85]], 9).at(0.85).lathe([[0, 5.3], [0.45, 5.5], [0.5, 6.3], [0, 6.95]], 7, undefined, 0, -0.16);
  for (const s of [-1, 1]) m.at(1).beam([s * 0.95, 4.9, 0], [s * 1.05, 3.9, 0.55], 0.36).beam([s * 1.05, 3.9, 0.55], [-s * 0.2, 4, 1.15], 0.32);
  for (let i = 0; i < 9; i++) { const x = -0.85 + 0.21 * i, y = 4.25 + 0.5 * chance(i, 1); m.at(0.95 + 0.14 * chance(i, 2)).lathe([[0, y - 0.1], [0.27, y + 0.1], [0.2, y + 0.34], [0, y + 0.3]], 6, undefined, x, 1 + 0.25 * chance(i, 3)); }
};
/** A lacquered coach, its team towards -x. What it runs on is a part of its own. */
const coach: Make = (m, rich) => { const s: P[] = [[-3, 3.1], [3, 3.1], [3.9, 5.4], [3.6, 8.4], [-3.6, 8.4], [-3.9, 5.4]]; for (const e of [1, -1]) for (let i = 1; i < 5; i++) { const t = (p: P): V => [p[0], p[1], e * 2.3]; if (e > 0) m.at(1).tri(t(s[0]), t(s[i]), t(s[i + 1])); else m.at(1).tri(t(s[0]), t(s[i + 1]), t(s[i])); } for (let i = 0; i < 6; i++) { const a = s[i], b = s[(i + 1) % 6]; m.at(i === 3 ? 0.9 : 0.97).quad([a[0], a[1], 2.3], [a[0], a[1], -2.3], [b[0], b[1], -2.3], [b[0], b[1], 2.3]); } if (rich) for (const e of [1, -1]) for (const x of [-2.4, 0, 2.4]) m.at(x ? 0.25 : 0.3).box(x - 0.8, 5.6, e > 0 ? 2.3 : -2.36, x + 0.8, 7.6, e > 0 ? 2.36 : -2.3); m.at(1.1).box(-3.8, 8.4, -2.5, 3.8, 8.8, 2.5); };
const gear: Make = (m, rich) => {
  const n = rich ? 14 : 6; m.at(0.8).beam([-17, 3, 0], [4.4, 2.7, 0], 0.4).box(-6, 4.6, -1.6, -4.4, 5.2, 1.6);
  for (const [x, r] of [[-4, 1.7], [3.7, 2.2]]) for (const z of [-2.6, 2.6]) {
    const p = (i: number): V => [x + (r - 0.15) * Math.cos((i / n) * TAU), r + (r - 0.15) * Math.sin((i / n) * TAU), z]; m.at(0.85);
    if (!rich) { for (let i = 1; i < 5; i++) m.tri(p(0), p(i), p(i + 1)).tri(p(0), p(i + 1), p(i)); continue; }
    for (let i = 0; i < n; i++) { m.at(0.85).beam(p(i), p(i + 1), 0.3, 0.3, false); if (i % 2) m.at(1).beam([x, r, z], p(i), 0.16, 0.16, false); }
  }
  if (rich) m.at(0.8).beam([-4, 1.7, -2.6], [-4, 1.7, 2.6], 0.3).beam([3.7, 2.2, -2.6], [3.7, 2.2, 2.6], 0.3);
};
/** A post to hack at, with a crossbar and a shield, for a practice yard. */
const pell: Make = (m, rich) => { m.at(0.95).lathe([[0.45, 0], [0.4, 6], [0, 6.1]], rich ? 8 : 5).beam([-1.8, 4.4, 0], [1.8, 4.4, 0], 0.3); m.at(1.1).slab(-1.6, 3, 0.2, -0.4, 5, 0.5); };
/** A stand of practice swords, made of bound lath. */
const rack: Make = (m, rich) => { m.at(0.85).beam([-4, 3.4, 0], [4, 3.4, 0], 0.25);  if (rich) m.beam([-4, 1, 0], [4, 1, 0], 0.25); for (const s of [-4, 4]) m.beam([s, 0, 0], [s, 4, 0], 0.35); const n = rich ? 11 : 3; for (let i = 0; i < n; i++) m.at(1.1).beam([-3.4 + (6.8 * i) / (n - 1), 0.2, 0.5], [-3.4 + (6.8 * i) / (n - 1), 4.6, 0.1], rich ? 0.22 : 0.4); };

/** The mountaintop with its slopes, across. */
const ACROSS = Math.max(...OUTLINE.map((o) => Math.hypot(o.x, o.z))) * 2 + 900;
const mine = ['belvedere', 'palace-walk', 'palace-walk-broken', 'lace-balcony', 'balustrade', 'checks', 'flight', 'hall-column', 'hall-column-broken', 'palace-archway', 'gilded-leaf', 'finial', 'flagpole', 'basin', 'water', 'fountain-bowls', 'fountain-falls', 'lilies', 'lily-flowers', 'fish', 'pond-rim', 'pond-water', 'bed-leaves', 'bed-flowers', 'bush', 'bush-bloom', 'leafy-crown', 'crown-bloom', 'flag-walk', 'stone-bench', 'hedge', 'trellis', 'trellis-leaves', 'trellis-roses', 'jar'];
export const aesdaishar: Forms = {
  ...Object.fromEntries(mine.map((n) => [n, andor[n]])), 'beast-horse': beasts['beast-horse'], 'flag-great': { ...andor.banner, stretch: 2.4 }, flagpole: { ...andor.flagpole, stretch: 2.2 }, 'bed-leaves': { ...andor['bed-leaves'], stretch: 2.5 }, 'bed-flowers': { ...andor['bed-flowers'], stretch: 2.5 },
  'front-stars': both([BAY, 2 * FL, 0.2], [1.5, 2.1, 1.5], stars, 4), 'front-waves': both([BAY, 2 * FL, 0.2], [1.5, 2.1, 1.5], waves, 3), 'front-stairs': both([BAY, 2 * FL, 0.2], [1.5, 2.1, 1.5], stairs, 3),
  'lights-two': both([BAY, 2 * FL, 1.5], [1.5, 1.2, 1.5], upper(2), 2), 'lights-one': both([BAY, FL, 1.5], [1.5, 1.2, 1.5], upper(1), 2), 'lights-low': both([BAY, FL, 1], [1.5, 1.2, 1.5], low, 3),
  'lights-two-broken': both([BAY, 2 * FL, 1.5], [1.5, 1.2, 1.5], upper(2), 2), 'lights-one-broken': both([BAY, FL, 1.5], [1.5, 1.2, 1.5], upper(1), 2), 'stair-tower-broken': { ...andor['palace-tower-broken'], stretch: 4 },
  'lace-gallery': both([GW, FL, GD], 1.3, gallery),
  'dome-tiled': both([60, 44, 60], 4.6, dome, 3), 'dome-tiled-broken': { ...altara['dome-broken'], stretch: 5 }, 'figure-net': both([60, 44, 60], 4.6, net, 3), 'figure-gores': both([60, 44, 60], 4.6, gores, 3),
  'dome-foot': both([56, DH, 56], 4.6, drum, 3), 'dome-foot-lights': both([56, DH, 56], 4.6, drumDress, 3),
  'tiles-palace': tiles.bay, 'tiles-palace-end': tiles.end, 'roof-lozenge': both(ROOF, [1.5, 1.6, 1.6], roofFigure, 4),
  'stair-tower': both([SW, SH, SW], [1.8, 2.2, 1.8], (m, rich) => m.at(1).lathe([[12, -1], [12, SH], [0, SH]], rich ? 32 : 10), 3), 'stair-tower-figure': both([SW + 1, SH, SW + 1], [1.8, 2.2, 1.8], spiral, 4), 'stair-tower-lights': both([SW + 2, SH, SW + 2], [1.8, 2.2, 1.8], towerDress, 2),
  'signal-mirror': both([10, 11, 5], 1.3, mirror), 'red-horse': both([7.7, 9.3, 0.45], 4, horse, 0.5),
  'sky-dome': both([SKY * 2, SKY, SKY * 2], 1.05, sky, 4), 'sky-clouds': both([SKY * 2, SKY, SKY * 2], 1.05, clouds, 5), 'hall-ceiling': both([HALL.w, 4, HALL.d], 1.01, ceiling, 4),
  'hall-column': { ...andor['hall-column'], stretch: 1.6 }, 'hall-column-broken': { ...andor['hall-column-broken'], stretch: 1.6 }, 'glaze-star': both([8, 9, 0.2], 1.5, (m, rich) => lozenge(m, 0, 4.5, 4, 4.5, rich, 3)), statue: both([3, 7, 3], 1.6, statue), coach: both([7.8, 8.8, 5], 1.2, coach), 'coach-gear': both([22, 5.2, 5.5], 1.2, gear), pell: both([3.6, 6.1, 1], 1.2, pell), rack: both([8.3, 4.7, 1], 1.2, rack, 0.5),
  'terrace-crag': both([ACROSS, TOP, ACROSS], 1.001, crag, 12), 'terrace-slopes': both([ACROSS, TOP, ACROSS], 1.001, slopes, 12), 'terrace-street': both([ACROSS, TOP, ACROSS], 1.001, street, 12),
};
