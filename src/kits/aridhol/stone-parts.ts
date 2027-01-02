// What stands in the streets of Shadar Logoth besides its buildings: columns, towers, statues, fountains, needles covered
// with script (ACoS 41), rows of benches (EotW 19) and a great deal of rubble.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ONION, TAU, TORN, dome } from './shell';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.6, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const bare = (size: Form['size'], fine: (m: Model) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.6, fine, plain: 'bare', ...more });
/** A round branch or limb through points. */
export function limb(m: Model, pts: readonly V[], r: (t: number) => number, sides: number, tone = 1, cap = true) {
  const n = pts.length - 1, rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, flat = Math.hypot(d[0], d[2]);
    const s = flat < 1e-3 ? [1, 0, 0] : [-d[2] / flat, 0, d[0] / flat], u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v) => v / l), w = r(i / n);
    return Array.from({ length: sides }, (_, j): V => { const t = (j / sides) * TAU, c = Math.cos(t) * w, e = Math.sin(t) * w; return [p[0] + s[0] * c + u[0] * e, p[1] + s[1] * c + u[1] * e, p[2] + s[2] * c + u[2] * e]; });
  });
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; m.at(tone * (0.95 + 0.1 * ((i + j) % 2))).quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]); }
  if (cap) for (let j = 1; j < sides - 1; j++) m.at(tone * 0.8).tri(rings[n][0], rings[n][j + 1], rings[n][j]).tri(rings[0][0], rings[0][j], rings[0][j + 1]);
}

// ---------- Columns ----------
/** A fluted column with a head of leaves, or what is left of one that broke at `to`. */
function column(m: Model, rich: boolean, to = 30) {
  const whole = to >= 30, R = (y: number) => 2.1 - 0.012 * y, n = rich ? 28 : 7, rows = rich ? 4 : 1, top = Math.min(to, 26);
  m.at(1.05).box(-2.9, -1, -2.9, 2.9, 1, 2.9, 'b'); if (rich) m.at(1).lathe([[2.75, 1], [2.85, 1.5], [2.3, 2], [2.5, 2.4], [2.1, 2.8]], 16);
  const p = (i: number, y: number): V => { const a = ((i % n) / n) * TAU, r = R(y) * (rich && i % 2 ? 0.9 : 1), e = !whole && y >= top ? 1.6 * Math.sin(a * 2 + 1) + 0.8 * chance(i % n, 3) : 0; return [r * Math.cos(a), y + e, -r * Math.sin(a)]; }, y0 = rich ? 2.8 : 1;
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = y0 + ((top - y0) * k) / rows, b = y0 + ((top - y0) * (k + 1)) / rows; m.at(rich ? (i % 2 ? 0.8 : 1.04) * (0.96 + 0.08 * chance(k, 7)) : 0.93).quad(p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)); }
  if (!whole) { for (let i = 0; i < n; i++) m.at(1.05).tri([0, top + 0.4, 0], p(i, top), p(i + 1, top)); return; }
  m.at(0.95).lathe([[1.8, 25.8], [2.2, 26.6], [2, 27], [2.9, 29.1]], rich ? 16 : 7); m.at(1.08).box(-3, 29, -3, 3, 30, 3, rich ? '' : 'b');
  if (rich) for (const [y, h, o, k] of [[26.4, 1.9, 0.5, 12], [27.4, 2, 0.9, 12]] as const) for (let i = 0; i < k; i++) { const a = ((i + (y > 27 ? 0.5 : 0)) / k) * TAU, q = (u: number, v: number, w: number): V => [(1.9 + w) * Math.cos(a) - u * Math.sin(a), y + v, -((1.9 + w) * Math.sin(a) + u * Math.cos(a))]; m.at(1.14).tri(q(-0.5, 0, 0.3), q(0.5, 0, 0.3), q(0, h, o + 0.5)).at(1.05).tri(q(0.5, 0, 0.3), q(-0.5, 0, 0.3), q(0, h, o + 0.3)); }
}
/** One that fell: its drums still lie in a row, along x. */
const fallen = (m: Model, rich: boolean) => {
  for (let k = 0; k < 5; k++) {
    const x0 = -14 + k * 5.9, l = 5.2, n = rich ? 20 : 4, r = 2 - 0.02 * k, turn = chance(k, 2) * 0.5 - 0.25, z = 1.5 * (chance(k, 5) - 0.5) * k * 0.5, c = Math.cos(turn), s = Math.sin(turn);
    const p = (i: number, x: number): V => { const a = ((i % n) / n) * TAU, q = r * (rich && i % 2 ? 0.9 : 1), u = x - l / 2, w = q * Math.cos(a); return [x0 + l / 2 + u * c - w * s, 1.5 + q * Math.sin(a), z + u * s + w * c]; };
    for (let i = 0; i < n; i++) { m.at(rich && i % 2 ? 0.8 : 1).quad(p(i, 0), p(i, l), p(i + 1, l), p(i + 1, 0)); m.at(0.9).tri(p(n / 2, l), p(i + 1, l), p(i, l)).tri(p(n / 2, 0), p(i, 0), p(i + 1, 0)); }
  }
};
/** What two columns carry, 12 ft of it. */
const beam = (m: Model, rich: boolean) => { m.at(0.98).box(-6, 0, -2.4, 6, 2.6, 2.4).at(1.02).box(-6, 2.6, -2.2, 6, 4.2, 2.2, 'bt').at(1.1).box(-6, 4.2, -3.1, 6, 5.4, 3.1); if (rich) for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const x = -5.25 + i * 1.5; m.at(0.86).box(x - 0.4, 3.5, s > 0 ? 2.2 : -2.9, x + 0.4, 4.2, s > 0 ? 2.9 : -2.2, s > 0 ? 'k' : 'f'); } };

// ---------- Towers ----------
const TR = 15, TH = 50, SIDES = 16;
/** A point on a tower's wall: u along it and o out from it. */
const on = (r: number, a: number) => (u: number, y: number, o: number): V => [(r + o) * Math.cos(a) - u * Math.sin(a), y, -((r + o) * Math.sin(a) + u * Math.cos(a))];
const shaft = (m: Model, rich: boolean) => {
  const flat = Math.cos(Math.PI / SIDES); m.at(1).lathe(rich ? [[TR, -1], [TR, 2], [TR - 0.3, 2], [TR - 0.9, TH - 4], [TR - 0.2, TH - 3], [TR + 0.9, TH - 1.4], [TR + 0.9, TH], [0, TH]] : [[TR, -1], [TR - 0.8, TH - 3], [TR + 0.9, TH], [0, TH]], rich ? SIDES * 2 : SIDES / 2, rich ? [1.04, 1, 0.97, 0.88, 0.94, 1.1, 1] : [0.96, 1.02, 1]);
  for (let i = 0; i < SIDES; i++) {
    const a = ((i + 0.5) / SIDES) * TAU, f = on(TR * flat * (rich ? 1 : 0.93), a);
    if (i % 2) { if (rich) for (let k = 0; k < 3; k++) { const y = 8 + k * 13 + (i % 4 === 1 ? 4 : 0); m.at(0.2).quad(f(-0.8, y, 0.1), f(0.8, y, 0.1), f(0.8, y + 5, 0.05), f(-0.8, y + 5, 0.05)).tri(f(-0.8, y + 5, 0.05), f(0.8, y + 5, 0.05), f(0, y + 6.3, 0.05)).at(1.12).quad(f(-1.5, y - 0.9, 0.5), f(1.5, y - 0.9, 0.5), f(1.5, y, 0.5), f(-1.5, y, 0.5)).lined((n) => n.quad(f(-1.5, y, 0.5), f(1.5, y, 0.5), f(1.5, y, -1), f(-1.5, y, -1)), 0.7); } continue; }
    if (!rich) continue;
    m.at(1.08).quad(f(-1.1, 2, 0.7), f(1.1, 2, 0.7), f(1.1, TH - 3.4, 0.3), f(-1.1, TH - 3.4, 0.3)).at(0.84).quad(f(1.1, 2, 0.7), f(1.1, 2, -0.6), f(1.1, TH - 3.4, -1), f(1.1, TH - 3.4, 0.3)).quad(f(-1.1, 2, -0.6), f(-1.1, 2, 0.7), f(-1.1, TH - 3.4, 0.3), f(-1.1, TH - 3.4, -1));
  }
  if (rich) for (let j = 0; j < 13; j++) for (let i = 0; i < SIDES * 2; i++) if (chance(i, j + 12) < 0.22) { const f = on(TR * Math.cos(Math.PI / SIDES / 2) - 0.3 - 0.013 * j * 3.5, ((i + 0.5) / SIDES / 2) * TAU), y = 3 + j * 3.3; m.at(0.9 + 0.2 * chance(j, i)).quad(f(-1.3, y, 0.09), f(1.3, y, 0.09), f(1.3, y + 2.9, 0.07), f(-1.3, y + 2.9, 0.07)); }
};
/** The last storey of a tower that ends, abrupt and jagged, like a broken stick. */
const snapped = (m: Model, rich: boolean) => {
  const n = rich ? 48 : 14, rows = rich ? 8 : 1, top = (i: number) => { const t = (i % n) / n; return 25 + 15 * Math.sin(t * TAU + 0.6) + 6 * Math.sin(t * TAU * 3 + 1) + (rich ? 6 * (chance(i % n, 8) - 0.5) : 0); }, p = (i: number, y: number, r: number): V => { const a = ((i % n) / n) * TAU; return [r * Math.cos(a), y, -r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const a = top(i), b = top(i + 1);
    for (let k = 0; k < rows; k++) { const u = k / rows, v = (k + 1) / rows; m.at(rich ? 0.9 + 0.17 * chance(i, k) : 0.98).quad(p(i, a * u, TR), p(i + 1, b * u, TR), p(i + 1, b * v, TR - 0.4), p(i, a * v, TR - 0.4)); if (k % 2 === 0) { const w = (Math.min(rows, k + 2)) / rows; m.at(rich ? 0.62 + 0.1 * chance(i, k + 9) : 0.68).quad(p(i + 1, b * u, TR - 3.4), p(i, a * u, TR - 3.4), p(i, a * w, TR - 3), p(i + 1, b * w, TR - 3)); } }
    m.at(1.08).quad(p(i, a, TR - 0.4), p(i + 1, b, TR - 0.4), p(i + 1, b, TR - 3), p(i, a, TR - 3));
  }
  m.at(0.5).lathe([[TR - 3, 4], [0, 9]], rich ? 12 : 5); // what fell inside
};
/** A walk round the top, with a smooth parapet. */
const crown = (m: Model, rich: boolean) => { const n = rich ? 32 : 8; m.at(1).lathe([[TR - 1, 0], [TR + 0.4, 3], [TR + 3.4, 6], [TR + 3.4, 11], [TR + 2, 11], [TR + 2, 7], [0, 7]], n, [0.9, 0.7, 1, 1.1, 0.8, 0.9]); if (rich) for (let i = 0; i < 32; i++) { const f = on(TR - 0.4, ((i + 0.5) / 32) * TAU); m.at(0.95).quad(f(-0.5, 1, 0.6), f(0.5, 1, 0.6), f(0.5, 6, 3.6), f(-0.5, 6, 3.6)).at(0.7).quad(f(0.5, 1, 0.6), f(0.5, 1, 0), f(0.5, 6, 0), f(0.5, 6, 3.6)).quad(f(-0.5, 1, 0), f(-0.5, 1, 0.6), f(-0.5, 6, 3.6), f(-0.5, 6, 0)); } };
/** The open lantern over that: eight thin columns and a little bulb of a dome. */
const lantern = (m: Model, rich: boolean) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.at(1).lathe(rich ? [[1, 0], [0.75, 1], [0.7, 11], [1.1, 12]] : [[0.8, 0], [0.8, 12]], rich ? 8 : 3, undefined, 8 * Math.cos(a), 8 * Math.sin(a)); } m.at(1.05).lathe([[9.6, 12], [9.6, 14], [8, 14]], rich ? 24 : 8, [1.05, 1]).at(0.5).lathe([[0, 12], [9.6, 12]], rich ? 12 : 6); const from = m.pos.length; dome(m, rich, { r: 7.6, curve: ONION, lobes: 12, fold: 0.07 }); for (let i = from + 1; i < m.pos.length; i += 3) m.pos[i] += 14; };

// ---------- Statues ----------
/** A robed figure twelve feet high on nobody knows whose account: whole, without its head and an arm, or cut off at the hips. */
const figure = (kind: 'whole' | 'headless' | 'legs', seed = 1) => (m: Model, rich: boolean) => {
  const n = rich ? 30 : 6, cuts: readonly (readonly [y: number, rx: number, rz: number, z: number, fold: number])[] = [[0, 2.5, 2.1, 0, 0.14], [1.4, 2.2, 1.85, 0, 0.13], [3.4, 1.85, 1.5, 0.1, 0.11], [5.6, 1.62, 1.3, 0.12, 0.08], [6.6, 1.66, 1.22, 0.06, 0.05], [7.6, 1.5, 1.08, 0, 0.04], [8.6, 1.66, 1.12, 0, 0.03], [9.5, 1.8, 1.05, -0.05, 0.02], [10, 1.5, 0.9, -0.05, 0.01], [10.25, 0.62, 0.6, 0, 0], [10.9, 0.5, 0.52, 0.05, 0]];
  const upTo = kind === 'whole' ? cuts.length : kind === 'headless' ? 10 : 5, use = cuts.slice(0, upTo).filter((_, i) => rich || i % 2 === 0 || i === upTo - 1);
  const p = (k: number, i: number): V => { const [y, rx, rz, z, f] = use[k], a = ((i % n) / n) * TAU, w = 1 + (rich ? f * Math.sin(a * 9 + seed + y * 0.25) : 0), last = kind !== 'whole' && k === use.length - 1 ? 0.5 * Math.sin(a * 2 + seed) + 0.2 * Math.sin(a * 5) : 0; return [rx * w * Math.cos(a), y + last, z - rz * w * Math.sin(a)]; };
  for (let k = 1; k < use.length; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, deep = rich ? Math.sin(a * 9 + seed + use[k][0] * 0.25) : 0; m.at(0.97 + 0.13 * deep).quad(p(k - 1, i), p(k - 1, i + 1), p(k, i + 1), p(k, i)); }
  const top = use[use.length - 1]; for (let i = 0; i < n; i++) m.at(1).tri([0, top[0] + (kind === 'whole' ? 0 : 0.15), top[3]], p(use.length - 1, i), p(use.length - 1, i + 1));
  if (kind === 'legs') return;
  // One arm holds the robe's fold. The other is raised, or gone at the shoulder.
  const s = seed % 2 ? 1 : -1, k = rich ? 8 : 3;
  limb(m, rich ? [[-s * 1.6, 9.5, 0], [-s * 2.15, 8.3, 0.1], [-s * 2.1, 7.1, 0.5], [-s * 1.2, 6.9, 1.35], [-s * 0.5, 7.1, 1.5]] : [[-s * 1.6, 9.5, 0], [-s * 2.1, 7.1, 0.5], [-s * 0.5, 7, 1.5]], (t) => 0.56 - 0.24 * t, k);
  if (kind === 'headless') { limb(m, rich ? [[s * 1.5, 9.5, 0], [s * 2.1, 9.1, 0.2], [s * 2.5, 8.6, 0.4]] : [[s * 1.5, 9.5, 0], [s * 2.5, 8.6, 0.4]], (t) => 0.58 - 0.1 * t, k); return; }
  limb(m, rich ? [[s * 1.6, 9.5, 0], [s * 2.4, 9.1, 0.5], [s * 2.9, 10, 1.1], [s * 3, 11.2, 1.4], [s * 3, 11.8, 1.5]] : [[s * 1.6, 9.5, 0], [s * 2.6, 9.3, 0.7], [s * 3, 11.8, 1.5]], (t) => 0.54 - 0.26 * t, k);
  const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, tone: number, a = rich ? 14 : 6, b = rich ? 8 : 3) => { const q = (i: number, j: number): V => { const e = (j / b) * Math.PI - Math.PI / 2, c = Math.cos(e), t = ((i % a) / a) * TAU; return [x + rx * c * Math.cos(t), y + ry * Math.sin(e), z - rz * c * Math.sin(t)]; }; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { m.at(tone); if (j > 0) m.tri(q(i, j), q(i + 1, j), q(i + 1, j + 1)); if (j < b - 1) m.tri(q(i, j), q(i + 1, j + 1), q(i, j + 1)); } };
  ball(0, 11.7, 0.12, 0.66, 0.95, 0.78, 1.02); if (rich) { ball(0, 11.95, -0.15, 0.8, 0.85, 0.85, 0.82); m.at(1.1).tri([-0.12, 11.5, 0.86], [0.12, 11.5, 0.86], [0, 12, 0.84]).at(0.6).quad([-0.38, 11.85, 0.8], [-0.14, 11.85, 0.86], [-0.14, 11.97, 0.85], [-0.38, 11.97, 0.78]).quad([0.14, 11.85, 0.86], [0.38, 11.85, 0.8], [0.38, 11.97, 0.78], [0.14, 11.97, 0.85]); }
};
/** A figure that lies on its back, with no head and no legs. */
const toppled = (m: Model, rich: boolean) => { const from = m.pos.length; figure('headless', 2)(m, rich); const n = rich ? 30 : 6; for (let i = 0; i < n; i++) { const p = (k: number): V => { const a = (k / n) * TAU; return [2.5 * Math.cos(a), 0, -2.1 * Math.sin(a)]; }; m.at(0.8).tri([0, 0, 0], p(i + 1), p(i)); } for (let i = from; i < m.pos.length; i += 3) { const [x, y, z] = m.pos.slice(i, i + 3), c = Math.cos(1.42), s = Math.sin(1.42), v = y - 5; m.pos[i] = x; m.pos[i + 1] = v * c + z * s + 1.5; m.pos[i + 2] = -v * s + z * c; } };
const plinth = (m: Model, rich: boolean) => { m.at(1).box(-3.4, 1.2, -3.4, 3.4, 6, 3.4, 'bt').at(1.06).box(-4.1, -1, -4.1, 4.1, 1.2, 4.1, 'b').box(-3.9, 6, -3.9, 3.9, 7, 3.9, rich ? '' : 'b'); if (rich) for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const t = (k * TAU) / 4, c = Math.cos(t), s = Math.sin(t), q = (x: number, y: number): V => [x * c + 3.46 * s, y, -x * s + 3.46 * c]; const w = 1.5 + 1.1 * chance(j, k); m.at(0.62).quad(q(-w, 2.1 + j * 0.85), q(w, 2.1 + j * 0.85), q(w, 2.3 + j * 0.85), q(-w, 2.3 + j * 0.85)); } };

// ---------- Needles ----------
const NH = 64, nr = (y: number) => 5.2 * (1 - 0.72 * (y / NH) ** 1.15);
/** A thick needle of stone with lines of flowing script all the way up, whole, or broken off at `to`. */
const needle = (to: number) => (m: Model, rich: boolean) => {
  const n = 8, whole = to >= NH, rows = rich ? 8 : 2, top = (i: number) => (whole ? NH : to + 3 * Math.sin((i % n) * 1.7)), p = (i: number, t: number): V => { const a = ((i % n) / n) * TAU, y = 5 + (top(i) - 5) * t, r = nr(y); return [r * Math.cos(a), y, -r * Math.sin(a)]; };
  m.at(1.05).lathe([[9, -1], [9, 1.6], [7.6, 1.6], [7.6, 3.2], [6.4, 3.2], [6, 5], [0, 5]], rich ? 8 : 4, [1, 1.1, 0.98, 1.1, 0.96, 1.05]);
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.94 + 0.1 * chance(i, k) : 0.95).quad(p(i, k / rows), p(i + 1, k / rows), p(i + 1, (k + 1) / rows), p(i, (k + 1) / rows));
  for (let i = 0; i < n; i++) m.at(1.05).tri([0, whole ? NH + 5 : to, 0], p(i, 1), p(i + 1, 1));
  if (!rich) return;
  for (let i = 0; i < n; i++) for (let j = 0; j < 26; j++) { // running strokes, each a little wave with a tail
    const y = 7 + j * 2.1, f = (u: number, v: number): V => { const r = nr(y + v) * Math.cos(Math.PI / n) + 0.07, a = ((i + 0.5) / n) * TAU; return [r * Math.cos(a) - u * Math.sin(a), y + v, -(r * Math.sin(a) + u * Math.cos(a))]; }, half = nr(y) * 0.33; if (y > Math.min(top(i), top(i + 1)) - 2) break;
    const pts = Array.from({ length: 6 }, (_, k): [number, number] => [half * ((k / 5) * 2 - 1), 0.42 * Math.sin(k * 2.1 + i + j * 1.7) + 0.35 * (chance(i * 9 + k, j) - 0.5)]);
    m.at(0.5); for (let k = 1; k < 6; k++) { const [a, b] = pts[k - 1], [c, d] = pts[k], l = Math.hypot(c - a, d - b) || 1, ox = (-(d - b) / l) * 0.13, oy = ((c - a) / l) * 0.13; m.quad(f(a - ox, b - oy), f(c - ox, d - oy), f(c + ox, d + oy), f(a + ox, b + oy)); }
  }
};
/** Its upper half, in three pieces along x. */
const needleDown = (m: Model, rich: boolean) => { for (const [x0, x1, z, t] of [[-21, -7, 0, 0.08], [-5.6, 7, 1.5, -0.14], [8.4, 23, 0.4, 0.2]] as const) { const r = (x: number) => 3.5 - 0.068 * (x + 21), n = rich ? 8 : 6, p = (i: number, x: number): V => { const a = ((i % n) / n) * TAU + 0.3, q = r(x), u = x - x0; return [x, 0.6 + 0.8 * q + q * Math.sin(a), z + u * t + q * Math.cos(a)]; }; for (let i = 0; i < n; i++) m.at(0.9 + 0.14 * chance(i, x0 + 30)).quad(p(i, x0), p(i, x1), p(i + 1, x1), p(i + 1, x0)).at(0.8).tri(p(0, x0), p(i, x0), p(i + 1, x0)).tri(p(0, x1), p(i + 1, x1), p(i, x1)); } };

// ---------- Water that is gone ----------
const basin = (m: Model, rich: boolean) => m.at(1).lathe([[42, -1], [42, 1], [40.5, 1], [40.5, 3.6], [41.2, 4.2], [41.2, 5], [37.6, 5], [37.6, 1.3], [12, 0.9], [11, 4], [8, 4.2], [8, 8], [0, 8]], rich ? 56 : 7, [0.95, 1.05, 0.96, 1.04, 1.08, 1.1, 0.74, 0.8, 1, 1.05, 0.96, 1.05]);
/** Three bowls of bronze over each other, with lips like petals. */
const bowls = (m: Model, rich: boolean) => {
  const n = rich ? 32 : 6; m.at(1).lathe([[1.4, 0], [0.9, 2], [0.9, 14], [0.5, 17], [0, 18]], rich ? 10 : 5);
  for (const [y, r, d] of [[4, 6.4, 1.9], [9, 4.4, 1.5], [13.4, 2.6, 1.1]] as const) { const p = (i: number, q: number, h: number): V => { const a = ((i % n) / n) * TAU, e = rich && q > 0.9 ? 1 + 0.06 * Math.cos(a * 8) : 1; return [r * q * e * Math.cos(a), y + d * h + (rich && q > 0.9 ? 0.2 * Math.cos(a * 8) : 0), -r * q * e * Math.sin(a)]; }; for (let i = 0; i < n; i++) { for (const [a, b, c, e] of rich ? [[0.14, 0, 0.6, 0.3], [0.6, 0.3, 1, 1]] : [[0.14, 0, 1, 1]]) m.at(0.9).quad(p(i, a, b), p(i + 1, a, b), p(i + 1, c, e), p(i, c, e)); m.at(0.62).tri([0, y + 0.3 * d, 0], p(i, 0.98, 0.96), p(i + 1, 0.98, 0.96)); } }
};

// ---------- Benches ----------
const SR = 190, ROWS = 20, RUN = 5, RISE = 2.3, WEDGE = TAU / 48;
/** A slice of the benches that go all round the walled place: row on row on row. Its foot is at z = 0 and it climbs towards -z. */
const benches = (gone: number) => (m: Model, rich: boolean) => {
  const at = (s: number, y: number, k: number): V => { const r = SR + k * RUN, a = (s * WEDGE) / 2; return [r * Math.sin(a), y, SR - r * Math.cos(a)]; }, cols = rich ? 3 : 1;
  const high = (k: number, c: number) => (k + 1) * RISE - (gone && rich && chance(k * 3 + c, gone) < 0.3 ? RISE * (0.4 + 0.6 * chance(c, k)) : 0) - (gone ? 9 * Math.max(0, Math.sin((k / ROWS) * Math.PI)) * (0.6 + 0.4 * chance(c, 5)) : 0);
  if (!rich) { const e = gone ? 0.72 : 1; for (const a of [0, 0.25, 0.5, 0.75]) { const b = a + 0.25, y = (t: number) => Math.max(0, t * ROWS * RISE - (gone ? 8 * Math.sin(t * Math.PI) : 0)) + 0.5, n = ROWS; m.at(0.85).quad(at(1, -1, a * n), at(1, -1, b * n), at(1, y(b), b * n), at(1, y(a), a * n)).quad(at(-1, -1, b * n), at(-1, -1, a * n), at(-1, y(a), a * n), at(-1, y(b), b * n)); if (a === 0) m.quad(at(-1, -1, 0), at(1, -1, 0), at(1, y(0), 0), at(-1, y(0), 0)); if (b === 1) for (const s of [0, 1]) m.quad(at(s, -1, n), at(s - 1, -1, n), at(s - 1, y(1), n), at(s, y(1), n)); m.at(0.93 * (e < 1 ? 0.98 : 1)); for (const s of [-1, 0]) m.quad(at(s, y(a), a * n), at(s + 1, y(a), a * n), at(s + 1, y(b), b * n), at(s, y(b), b * n)); } return; }
  for (let k = 0; k < ROWS; k++) for (let c = 0; c < cols; c++) { const u = -1 + (2 * c) / cols, v = -1 + (2 * (c + 1)) / cols, y = high(k, c), y0 = Math.min(y, k ? high(k - 1, c) : -1); m.at(0.8).quad(at(u, y0 - 0.5, k), at(v, y0 - 0.5, k), at(v, y, k), at(u, y, k)).at(1.02 + 0.08 * chance(k, c)).quad(at(u, y, k), at(v, y, k), at(v, y, k + 1), at(u, y, k + 1)); for (const [s, w] of [[v, 1], [u, -1]] as const) { m.at(0.84); if (w > 0) m.quad(at(s, -1, k), at(s, -1, k + 1), at(s, y, k + 1), at(s, y, k)); else m.quad(at(s, -1, k + 1), at(s, -1, k), at(s, y, k), at(s, y, k + 1)); } }
  m.at(0.85).quad(at(1, -1, ROWS), at(-1, -1, ROWS), at(-1, high(ROWS - 1, 0), ROWS), at(1, high(ROWS - 1, cols - 1), ROWS));
};
export const ARENA = { r: SR, out: SR + ROWS * RUN, high: ROWS * RISE, wedge: WEDGE, n: 48 } as const;

// ---------- Rubble and weeds ----------
/** A hill that was a palace, or a whole block: soil and broken brick, with worked stone sticking out of it. */
const hill = (m: Model, rich: boolean) => {
  const n = rich ? 40 : 11, rows = rich ? 11 : 3, p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rows, e = 0.5 * (1 - t) * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7)), y = 30 * (1 - (1 - t) ** 1.7) * (1 + 0.16 * Math.sin(a * 2 + t * 5)) * 0.86 + (rich && k ? 1.3 * (chance(i % n, k) - 0.5) : 0); return [98 * e * Math.cos(a), k === 0 ? -1 : y, -78 * e * Math.sin(a)]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { m.at(rich ? 0.9 + 0.2 * chance(i, k + 20) : 1); if (k === rows - 1) m.tri(p(i, k), p(i + 1, k), p(0, rows)); else m.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); }
};
const lumps = (seed: number, many: number, big: number) => (m: Model) => { for (let i = 0; i < many; i++) { const a = chance(i, seed) * TAU, q = 0.94 * Math.sqrt(chance(i, seed + 1)), t = 1 - q, y = 30 * (1 - (1 - t) ** 1.7) * 0.86 * (1 + 0.16 * Math.sin(a * 2 + t * 5)) - 1.1, e = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7), x = 49 * q * e * Math.cos(a), z = -39 * q * e * Math.sin(a), k = big * (0.5 + chance(i, seed + 2) ** 2), b = chance(i, seed + 3) * 3; m.at(0.85 + 0.3 * chance(i, seed + 4)).beam([x - k * Math.cos(b), y + k * 0.1, z - k * Math.sin(b)], [x + k * Math.cos(b), y + k * (0.2 + chance(i, seed + 5)), z + k * Math.sin(b)], k * 0.7, k * 0.95); } };
/** Brick and stone that fanned out across the street when a front came down. It lies against z = 0. */
const spill = (seed: number, stones: number) => (m: Model, rich: boolean) => {
  const n = rich ? 14 : 5, rows = rich ? 5 : 2, p = (i: number, k: number): V => { const u = (i / n) * 2 - 1, t = k / rows, e = Math.sqrt(Math.max(0, 1 - u * u)); return [16 * u, k === rows ? -0.3 : 8.5 * e * (1 - t) ** 1.5 + (rich && k && i && i < n ? 0.7 * (chance(i, k + seed) - 0.5) : 0), 21 * t * (0.3 + 0.7 * e)]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.82 + 0.2 * chance(i, k + seed) : 0.95).quad(p(i + 1, k + 1), p(i + 1, k), p(i, k), p(i, k + 1));
  for (let i = 0; i < n; i++) { const a = p(i, 0), b = p(i + 1, 0), c = p(i, rows), d = p(i + 1, rows); m.at(0.8).quad([b[0], -0.3, 0], [a[0], -0.3, 0], a, b).at(0.6).quad([a[0], -0.3, 0], [b[0], -0.3, 0], d, c); } // its back, for where the wall is gone, and its underside, for where it hangs on an upper floor
  if (rich) for (let i = 0; i < stones; i++) { const u = (chance(i, seed + 1) * 2 - 1) * 0.92, t = chance(i, seed + 2), e = Math.sqrt(1 - u * u), x = 16 * u, y = 8.5 * e * (1 - t) ** 1.5, z = 21 * t * (0.3 + 0.7 * e), k = 0.5 + 1.3 * chance(i, seed + 3) ** 2, b = chance(i, seed + 4) * 3; m.at(0.9 + 0.28 * chance(i, seed + 5)).beam([x - k * Math.cos(b), y + 0.2, z - k * Math.sin(b)], [x + k * Math.cos(b), y + k * (0.3 + 0.8 * chance(i, seed + 6)), z + k * Math.sin(b)], k * 0.9, k * 1.1); }
};
/** Paving whose stones have cracked, tipped and sunk. */
const cracked = (m: Model) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (chance(i, j + 3) < 0.1) continue; const x = -15 + i * 5, z = -15 + j * 5, g = 0.14, y = (a: number) => 0.16 + 0.34 * chance(i * 7 + a, j), a: V = [x + g, y(0), z + g], b: V = [x + 5 - g, y(1), z + g], c: V = [x + 5 - g, y(2), z + 5 - g], d: V = [x + g, y(3), z + 5 - g], tone = 0.88 + 0.22 * chance(j, i); if (chance(i, j + 9) < 0.35) { const q: V = [x + 1 + 3 * chance(i, j), 0.1, z + 1 + 3 * chance(j, i)]; m.at(tone).tri(d, c, q).tri(c, b, q).at(tone * 0.9).tri(b, a, q).tri(a, d, q); } else m.at(tone).quad(c, b, a, d); } };
const weeds = (m: Model) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 3.4 * Math.sqrt(chance(i, 2)), x = r * Math.cos(a), z = r * Math.sin(a), h = 0.9 + 2.1 * chance(i, 3), l = 0.8 * (chance(i, 4) - 0.5), k = 0.8 * (chance(i, 5) - 0.5), w = 0.1, p: V = [x + l, h, z + k]; m.at(0.8 + 0.4 * chance(i, 6)).tri([x - w, -0.1, z], [x + w, -0.1, z + w], p).tri([x + w, -0.1, z + w], [x - w, -0.1, z], p); if (h > 2) m.at(1.2).tri(p, [p[0] + 0.3, p[1] + 0.5, p[2]], [p[0] - 0.2, p[1] + 0.6, p[2] + 0.2]).tri([p[0] + 0.3, p[1] + 0.5, p[2]], p, [p[0] - 0.2, p[1] + 0.6, p[2] + 0.2]); } };
/** A stunted tree, twisted like the fingers of a broken hand. */
const snag = (m: Model, rich: boolean) => {
  const k = rich ? 7 : 4, grow = (from: V, dir: V, l: number, r: number, depth: number, id: number): void => { const n = 5, pts: V[] = [from]; let [x, y, z] = from, [a, b, c] = dir; for (let i = 1; i <= n; i++) { x += (a * l) / n; y += (b * l) / n; z += (c * l) / n; if (rich || i === n) pts.push([x, y, z]); { a += 1.1 * (chance(i + id * 7, 3) - 0.5); b += 0.9 * (chance(i + id * 5, 4) - 0.42); c += 1.1 * (chance(i + id * 3, 5) - 0.5); const q = Math.hypot(a, b, c); a /= q; b /= q; c /= q; } } limb(m, pts, (t) => r * (1 - 0.55 * t), depth ? k : Math.max(3, k - 2), 0.95, rich); if (!depth) return; const many = depth > 1 ? 3 : 2; for (let j = 0; j < many; j++) { const t = (j / many) * TAU + id, e = 0.85; grow(pts[pts.length - 1], [e * Math.cos(t), 0.35 + 0.5 * chance(j, id), e * Math.sin(t)], l * 0.66, r * 0.42, depth - 1, id * 3 + j + 1); } };
  grow([0, -0.5, 0], [0.15, 1, 0.05], 8, 0.85, 2, 1);
};

// ---------- Metal ----------
/** One panel of the fence round the Waygate: thin bright bars that wind like vines. `flat` has it on the ground. */
const filigree = (flat: boolean) => (m: Model) => { const put = (a: readonly [number, number], b: readonly [number, number], r: number) => { const q = ([x, y]: readonly [number, number]): V => (flat ? [x, 0.35 + 0.05 * Math.sin(x), 5.5 - y] : [x, y, 0]); m.beam(q(a), q(b), r, r, false); }; m.at(1); for (const y of [0.3, 10.7]) put([-5, y], [5, y], 0.34); for (const x of [-4.9, 4.9]) put([x, 0], [x, 11.4], 0.38); for (let k = 0; k < 4; k++) { const f = (t: number, s: number): [number, number] => [-3.75 + k * 2.5 + s * 1.15 * Math.sin(t * Math.PI * 3), 0.4 + t * 10.2]; for (const s of [1, -1]) for (let i = 0; i < 18; i++) put(f(i / 18, s), f((i + 1) / 18, s), 0.16); for (let i = 0; i < 6; i++) { const [x, y] = f((i + 0.5) / 6, 1), e = i % 2 ? 1 : -1; put([x, y], [x - e * 0.5, y + 0.55], 0.13); put([x - e * 0.5, y + 0.55], [x - e * 0.2, y + 0.9], 0.13); } } };
/** Coins, plates and goblets in a careless heap as high as a man's waist. */
const hoard = (m: Model, rich: boolean) => { m.at(0.8).lathe([[5, -0.2], [3.6, 1], [1.8, 2.2], [0, 2.8]], rich ? 14 : 6); if (!rich) return; for (let i = 0; i < 130; i++) { const q = Math.sqrt(chance(i, 1)) * 4.9, a = chance(i, 2) * TAU, y = 2.75 * (1 - q / 5) ** 0.9 - 0.05, x = q * Math.cos(a), z = q * Math.sin(a), r = 0.12 + 0.2 * chance(i, 3), t = chance(i, 4) * 3; m.at(0.9 + 0.6 * chance(i, 5)).beam([x, y, z], [x + 0.06 * Math.cos(t), y + 0.16, z + 0.06 * Math.sin(t)], r, r); } for (let i = 0; i < 7; i++) { const a = i * 2.3, q = 1.2 + 2.4 * chance(i, 9); m.at(1.25).lathe([[0.3, 0], [0.08, 0.15], [0.08, 0.6], [0.35, 0.8], [0.4, 1.3], [0.33, 1.3], [0, 0.9]].map(([r, y]) => [r, y + 2.5 * (1 - q / 5)]), 8, undefined, q * Math.cos(a), q * Math.sin(a)); } };

// ---------- Mashadar ----------
/** An arm of fog as thick as a horse, feeling its way along x. */
const tendril = (m: Model, rich: boolean) => limb(m, Array.from({ length: rich ? 22 : 7 }, (_, i): V => { const t = i / (rich ? 21 : 6); return [-22 + 44 * t, 4 + 1.5 * Math.sin(t * 7) + 1.2 * Math.sin(t * 15), 3.4 * Math.sin(t * 5.4) + 1.1 * Math.sin(t * 13)]; }), (t) => 2.7 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.8 * t)) ** 0.7 * (1 + 0.14 * Math.sin(t * 24)), rich ? 12 : 4, 1);
/** What bulges from a window. */
const bulge = (m: Model, rich: boolean) => { const n = rich ? 22 : 8, rows = rich ? 7 : 3, p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rows, r = Math.cos((t * Math.PI) / 2), w = 1 + 0.12 * Math.sin(a * 3 + t * 4); return [4.5 * r * w * Math.cos(a), 7 + 7 * r * w * Math.sin(a), 5 * Math.sin((t * Math.PI) / 2) * (1 + 0.15 * Math.sin(a * 2))]; }; for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) m.at(0.94 + 0.1 * ((i + k) % 2)).quad(p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), p(i, k)); for (let i = 0; i < n; i++) m.at(0.8).tri([0, 7, 0], p(i + 1, 0), p(i, 0)); };

export const stones: Forms = {
  column: both([6, 30, 6], (m, r) => column(m, r), { stretch: 2 }), 'column-broken': both([6, 13, 6], (m, r) => column(m, r, 12), { stretch: 2.4 }),
  'column-fallen': both([30, 4, 7], fallen), entablature: both([12, 5.4, 6.2], beam, { stretch: [3, 2, 2] }),
  'tower-shaft': both([32, TH, 32], shaft, { stretch: 2.4 }), 'tower-snapped': both([30, 46, 30], snapped, { stretch: 2.4 }), 'tower-walk': both([37, 11, 37], crown, { stretch: 2.4 }), 'tower-lantern': both([20, 25.5, 20], lantern, { stretch: 2.4 }),
  statue: both([6, 12.7, 5], figure('whole'), { stretch: 2.6 }), 'statue-headless': both([6, 10.2, 5], figure('headless', 2), { stretch: 2.6 }), 'statue-legs': both([5, 6.8, 4.4], figure('legs', 3), { stretch: 2.6 }), 'statue-fallen': both([6, 4, 11], toppled, { stretch: 2.6 }),
  pedestal: both([8.2, 7, 8.2], plinth, { stretch: 2 }), needle: both([18, NH + 5, 18], needle(NH), { stretch: 1.5 }), 'needle-stump': both([18, 22, 18], needle(20), { stretch: 1.5 }), 'needle-fallen': both([44, 7, 12], needleDown),
  basin: both([84, 8, 84], basin, { stretch: 3.6 }), 'bronze-bowls': both([13, 18, 13], bowls, { stretch: 1.8 }),
  benches: both([38.5, ROWS * RISE, 104], benches(0), { stretch: 1.3 }), 'benches-broken': both([38.5, ROWS * RISE, 104], benches(2), { stretch: 1.3 }),
  'terrace-rubble': both([98, 30, 78], hill, { stretch: 3 }), 'hill-bricks': bare([98, 30, 78], lumps(11, 215, 1.3), { stretch: 3 }), 'hill-stones': bare([98, 30, 78], lumps(31, 130, 2.4), { stretch: 3 }), 'hill-stones-dull': bare([98, 30, 78], lumps(51, 130, 2.2), { stretch: 3 }),
  'spill-stone': both([32, 8.5, 21], spill(3, 70), { stretch: 2.4 }), 'spill-brick': both([32, 8.5, 21], spill(17, 120), { stretch: 2.4 }),
  cracked: bare([30, 0.5, 30], cracked, { stretch: 1.5 }), weeds: bare([7, 3.5, 7], weeds, { stretch: 1.8 }), 'wild-snag': both([17, 19, 17], snag, { stretch: 1.8, keep: 0.5 }),
  'fence-panel': bare([10, 11.4, 0.5], filigree(false), { stretch: 1.3 }), 'fence-fallen': bare([10, 0.5, 11.4], filigree(true), { stretch: 1.3 }), hoard: both([10, 3.6, 10], hoard, { stretch: 1.8 }),
  'mashadar-arm': both([44, 11, 10], tendril, { stretch: 2.5 }), 'mashadar-window': both([10, 15, 5.5], bulge, { stretch: 1.8 }),
};
export { TORN };
