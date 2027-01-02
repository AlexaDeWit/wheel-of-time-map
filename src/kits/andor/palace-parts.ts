// What only the Royal Palace in Caemlyn is made of: white fronts under round arches, stone worked like lace, gilded
// domes, slender towers, gates of gold, and the Grand Hall with its coloured windows overhead.
import { band, lace, type P } from '../altaran/curves';
import type { Form, Forms } from '../format';
import { Model, chance, type V } from '../model';
import { PANTILE, pitched } from '../roofs';
import { LION } from '../heraldry/beasts';
import { flats, moved } from '../heraldry/draw';
import { hill, ramp, TOP } from './palace-hill';

const TAU = Math.PI * 2;
type Make = (m: Model, rich: boolean) => unknown;
export const both = (size: Form['size'], stretch: Form['stretch'], f: Make, keep?: number): Form => ({ size, stretch, keep, fine: (m) => void f(m, true), plain: (m) => void f(m, false) });
/** The outline of a round arch, anticlockwise from its right foot. */
const round = (w: number, spring: number, n: number, x = 0, y = 0): P[] => [[x + w / 2, y], ...Array.from({ length: n + 1 }, (_, i): P => [x + (w / 2) * Math.cos((i / n) * Math.PI), y + spring + (w / 2) * Math.sin((i / n) * Math.PI)]), [x - w / 2, y]];
/** Half the width of such an arch at a height over its foot. */
const halfAt = (w: number, spring: number) => (y: number) => (y <= spring ? w / 2 : Math.sqrt(Math.max(0, (w / 2) ** 2 - (y - spring) ** 2)));
/** A dark opening in a moulded frame. */
function light(m: Model, w: number, spring: number, rich: boolean, { x = 0, y = 0, edge = 0.5, out = 0.5, dark = 0.22 } = {}) {
  const n = rich ? 10 : 3;
  if (!rich) return m.at(dark + 0.06).plate(round(w, spring, n, x, y), 0.3, 0.3);
  band(m.at(dark).plate(round(w, spring, n, x, y), 0.08, 0.08).at(1.05), round(w, spring, n, x, y), round(w + edge * 2, spring, n, x, y), 0, out);
  return m.at(0.55).slab(x - 0.07, y, 0.08, x + 0.07, y + spring + w / 2, 0.2).slab(x - w / 2, y + spring * 0.55, 0.08, x + w / 2, y + spring * 0.55 + 0.14, 0.2);
}

const BW = 24, BH = 18;
/** What every floor of the palace has: two flat piers, and a cornice over a band of lace. */
function floor(m: Model, rich: boolean) {
  if (!rich) { m.at(1.03).slab(-12, 16.2, 0, 12, 18, 1.3).at(0.82).slab(-12, 14.6, 0, 12, 16.2, 0.4); return; }
  m.at(1.04).slab(-12, 16.9, 0, 12, 18, 1.5).at(0.9).slab(-12, 16.3, 0, 12, 16.9, 0.9).at(0.4).slab(-12, 14.5, 0, 12, 16.3, 0.12);
  lace(m.at(1.03), (u, v, o) => [u, v, 0.3 + o], [-12, 12], [14.5, 16.3], 1.5, undefined, 0.34);
  m.at(1).slab(-12, 14.1, 0, 12, 14.5, 0.6);
  for (const s of [-1, 1]) m.at(1.03).slab(s * 11.3 - 0.7, 0, 0, s * 11.3 + 0.7, 14.1, 0.7);
}
/** An upper floor: three lights under round arches. */
const upper: Make = (m, rich) => { floor(m, rich); for (const x of [-4.9, 0, 4.9]) light(m, 3.7, x ? 6.6 : 7.6, rich, { x, y: 2.8 }); m.at(1.05).slab(-8, 2.2, 0, 8, 2.8, 0.8); };
/** The ground floor: one wide arched window, its sill over a man's head. */
const ground: Make = (m, rich) => {
  floor(m, rich); light(m, 9, 2.4, rich, { y: 7, edge: 0.8, out: 0.7 }); m.at(1.05).slab(-5.6, 6.3, 0, 5.6, 7, 0.9);
  m.at(0.95).slab(-12, -0.5, 0, 12, 1.6, 0.9); if (!rich) return;
  for (const x of [-2.25, 2.25]) m.at(0.55).slab(x - 0.07, 7, 0.08, x + 0.07, 13, 0.2);
  for (const y of [3, 4.6]) m.at(0.76).quad([-10.6, y, 0.05], [10.6, y, 0.05], [10.6, y + 0.12, 0.05], [-10.6, y + 0.12, 0.05]);
};
/** An upper floor shut in by pierced stone, to see out of and not be seen. */
const screened: Make = (m, rich) => {
  floor(m, rich); m.at(1.05).slab(-8.6, 1.8, 0, 8.6, 2.4, 0.9);
  for (const x of [-4.1, 4.1]) {
    if (!rich) { m.at(0.62).plate(round(7, 7.4, 3, x, 2.4), 0.4, 0.4); continue; }
    const half = halfAt(7, 7.4); m.at(0.24).plate(round(7, 7.4, 10, x, 2.4), 0.08, 0.08);
    lace(m.at(1.02), (u, v, o) => [x + u, 2.4 + v, 0.35 + o], [-3.5, 3.5], [0, 10.9], 1.3, half, 0.32);
    band(m.at(1.05), round(7, 7.4, 10, x, 2.4), round(8, 7.4, 10, x, 2.4), 0, 0.75);
  }
};

const AW = 12, DEEP = 9;
/** A bay of a columned walk 9 ft deep: a slender fluted column, half an arch each way, a floor and a ceiling. */
function walk(m: Model, rich: boolean) {
  const spring = 11, r = 5.2, n = rich ? 6 : 2, zf = DEEP - 0.3, zb = DEEP - 1.7, H = 17.2, mid = DEEP - 1, pts: P[] = [[0.8, spring]];
  for (let i = 1; i <= n; i++) { const a = (i / n) * (Math.PI / 2); pts.push([6 - r * Math.cos(a), spring + r * Math.sin(a)]); }
  m.at(1).box(-6, -0.5, 0, 6, 0.5, DEEP).at(1.05).box(-6, H, 0, 6, 18, DEEP + 0.3).at(0.45).quad([-6, 0.5, 0.06], [6, 0.5, 0.06], [6, H, 0.06], [-6, H, 0.06]).at(0.9).quad([6, 0.5, 0], [-6, 0.5, 0], [-6, H, 0], [6, H, 0]).at(0.6).quad([-6, H, 0], [6, H, 0], [6, H, zb], [-6, H, zb]);
  for (const s of [-1, 1]) {
    const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(b, a, d, c));
    m.at(1); q([0, spring, zf], [s * 0.8, spring, zf], [s * 0.8, H, zf], [0, H, zf]); m.at(0.7); q([s * 0.8, spring, zb], [0, spring, zb], [0, H, zb], [s * 0.8, H, zb]);
    for (let i = 1; i < pts.length; i++) {
      const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
      m.at(1); q([s * ax, ay, zf], [s * bx, by, zf], [s * bx, H, zf], [s * ax, H, zf]); m.at(0.74); q([s * ax, ay, zb], [s * bx, by, zb], [s * bx, by, zf], [s * ax, ay, zf]);
      m.at(0.68); q([s * bx, by, zb], [s * ax, ay, zb], [s * ax, H, zb], [s * bx, H, zb]);
      if (rich) { m.at(1.07); q([s * ax, ay, zf + 0.15], [s * bx, by, zf + 0.15], [s * bx, by + 0.7, zf + 0.15], [s * ax, ay + 0.7, zf + 0.15]); }
    }
  }
  if (!rich) { m.at(1).box(-0.6, 0.5, mid - 0.6, 0.6, spring, mid + 0.6, 'tb'); return; }
  fluted(m, 0.66, 0.56, 1.6, 9.9, 16, mid);
  m.at(1.04).box(-0.95, 0.5, mid - 0.95, 0.95, 1, mid + 0.95, 'b').lathe([[0.9, 1], [0.9, 1.25], [0.68, 1.6]], 12, undefined, 0, mid).lathe([[0.58, 9.9], [0.72, 10.05], [0.62, 10.25], [1.05, 10.9]], 12, [1.05, 0.88, 1], 0, mid).box(-1, 10.9, mid - 1, 1, 11.1, mid + 1);
}
function fluted(m: Model, r0: number, r1: number, y0: number, y1: number, n: number, z = 0) {
  const at = (i: number, r: number, y: number): V => { const a = ((i % n) / n) * TAU, k = i % 2 ? r * 0.9 : r; return [k * Math.cos(a), y, z + k * Math.sin(a)]; };
  for (let i = 0; i < n; i++) m.at(i % 2 ? 1.03 : 0.91).quad(at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1));
}
/** A bowed balcony, its rail cut through like lace. y = 0 is the foot of its brackets, its floor is at 3. */
const balcony: Make = (m, rich) => {
  const n = rich ? 10 : 4, at = (t: number, o = 0): P => { const a = Math.PI * (0.5 - t); return [(7.2 + o) * Math.sin(-a) , (4.3 + o) * Math.cos(a) ** 0.7]; };
  const side = (y0: number, y1: number, o: number, tone: number) => { m.at(tone); for (let i = 0; i < n; i++) { const [a, b] = [at(i / n, o), at((i + 1) / n, o)]; m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); } };
  const lid = (y: number, o: number, up: boolean, tone: number) => { m.at(tone); for (let i = 0; i < n; i++) { const [a, b] = [at(i / n, o), at((i + 1) / n, o)]; if (up) m.tri([0, y, 0], [a[0], y, a[1]], [b[0], y, b[1]]); else m.tri([0, y, 0], [b[0], y, b[1]], [a[0], y, a[1]]); } };
  side(2.3, 3, 0.3, 1.06); lid(3, 0.3, true, 1); lid(2.3, 0.3, false, 0.6);
  for (const x of [-4, 0, 4]) m.at(0.92).slab(x - 0.4, 0, 0, x + 0.4, 1.2, 1.2).slab(x - 0.4, 1.2, 0, x + 0.4, 2.3, x ? 2.4 : 3.4);
  if (!rich) { side(3, 6.6, 0, 0.84); return; }
  const wrap = (o: number) => (u: number, v: number, k: number): V => { const [x, z] = at(u, o + k); return [x, v, z]; };
  m.at(1.02); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const u = (i + 0.5) / 12, v = 3.85 + j * 1.5, p = (k: number, q: number) => wrap(0)(Math.min(1, Math.max(0, u + 0.056 * q * Math.cos((k / 8) * TAU))), v + 1.02 * q * Math.sin((k / 8) * TAU), 0.05 * ((i + j) % 2)); for (let k = 0; k < 8; k++) m.quad(p(k, 1), p(k + 1, 1), p(k + 1, 0.68), p(k, 0.68)).quad(p(k + 1, 1), p(k, 1), p(k, 0.68), p(k + 1, 0.68)); }
  side(6.2, 6.7, 0.22, 1.06); // the hand rail, and then the back of the lace, which is dark from the front and pale from above
  for (let i = 0; i < n; i++) { const [a, b] = [at(i / n, -0.45), at((i + 1) / n, -0.45)]; const [c, d] = [at(i / n, 0.22), at((i + 1) / n, 0.22)]; m.at(0.34).quad([a[0], 3, a[1]], [b[0], 3, b[1]], [b[0], 6.2, b[1]], [a[0], 6.2, a[1]]).at(0.85).quad([b[0], 3, b[1]], [a[0], 3, a[1]], [a[0], 6.7, a[1]], [b[0], 6.7, b[1]]).at(1.04).quad([a[0], 6.7, a[1]], [c[0], 6.7, c[1]], [d[0], 6.7, d[1]], [b[0], 6.7, b[1]]); }
};

// ---------- The skyline ----------
/** The dome itself, as tall as it can be without a swell, and on its crown a lantern. The great dome of Florence taught us the outline. */
const DOME: P[] = [[29.6, 0], [29.6, 1.4], [28.8, 1.6], [28.4, 7], [27, 13], [24.7, 19], [21.4, 25], [17, 30.6], [11.8, 35.4], [6.2, 39]], DH = 56;
const LANTERN: P[] = [[6.6, 38.6], [6.6, 40], [4.2, 40.2], [4.2, 47], [5.6, 47.8], [5.6, 48.8], [3.8, 50.4], [1.6, 53], [0.6, 55.4], [0, DH]];
/** Gold leaf in eight broad fields, a bold rib between each pair, and a little house of light on top. */
const dome: Make = (m, rich) => {
  if (!rich) return m.at(0.98).lathe([[0, 0], ...[0, 3, 5, 7, 9].map((i) => DOME[i]), [5, 48.4], [0, DH]], 12, [0.6, 1, 1, 0.99, 1, 0.9, 1.03]);
  m.at(0.6).lathe([[0, 0], DOME[0]], 48).at(1).lathe(DOME, 48, DOME.slice(1).map((_, k) => 0.97 + 0.045 * (k % 2)));
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) / 8) * TAU, c = Math.cos(a), s = Math.sin(a), at = (i: number, u: number, o: number): V => { const [r, y] = DOME[i]; return [(r + o) * c + u * s, y + o * 0.4, (r + o) * s - u * c]; };
    for (let k = 3; k < DOME.length; k++) { const w = 1.5 - 0.1 * (k - 3), v = w - 0.1; m.at(1.14).quad(at(k - 1, -w, 1.1), at(k - 1, w, 1.1), at(k, v, 1.1), at(k, -v, 1.1)).at(0.72).quad(at(k - 1, w, 1.1), at(k - 1, w, -0.3), at(k, v, -0.3), at(k, v, 1.1)).quad(at(k - 1, -w, -0.3), at(k - 1, -w, 1.1), at(k, -v, 1.1), at(k, -v, -0.3)); }
    const p = (u: number, y: number): V => [4.25 * c + u * s, y, 4.25 * s - u * c]; m.at(0.26).quad(p(-0.8, 41), p(0.8, 41), p(0.8, 45), p(-0.8, 45)).tri(p(-0.8, 45), p(0.8, 45), p(0, 46.2));
  }
  return m.at(1).lathe(LANTERN, 24, [1.05, 1, 0.95, 0.85, 1.08, 1, 1.05, 1, 1.05]);
};
/** The wall under a dome: a light between each pair of half columns. */
const drum: Make = (m, rich) => {
  if (rich) m.lathe([[29, 0], [29, 1.4], [27, 1.8], [27, 13], [29, 14], [30, 14.6], [30, 16], [0, 16]], 32, [1, 1.05, 0.97, 0.9, 0.95, 1.06, 0.95]); else m.lathe([[27.8, 0], [27, 13], [30, 14.6], [30, 16], [0, 16]], 16, [0.97, 0.9, 1.06, 0.95]);
  for (let j = 0; j < 16; j++) {
    const a = ((j + 0.5) / 16) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(27 + o) * c + u * s, y, (27 + o) * s - u * c], p = round(5, 5.6, rich ? 6 : 1, 0, 2.8);
    for (let i = 1; i < p.length - 1; i++) m.at(0.26).tri(at(p[0][0], p[0][1], rich ? 0.2 : -0.2), at(p[i][0], p[i][1], rich ? 0.2 : -0.2), at(p[i + 1][0], p[i + 1][1], rich ? 0.2 : -0.2));
    if (rich) { const b = (j / 16) * TAU; m.at(1.05).lathe([[0.9, 1.8], [0.75, 2.4], [0.65, 11.6], [1.1, 13]], 7, undefined, 27.4 * Math.cos(b), 27.4 * Math.sin(b)); }
  }
};
const SHAFT: P[] = [[8.6, -2], [8.6, 3], [7.4, 5], [6.9, 40], [6.3, 88], [6.9, 90], [8.8, 95], [9, 95], [9, 96.4], [0, 96.4]];
/** Lays a screen round a tower. */
const wound = (r: number) => (u: number, v: number, o: number): V => [(r + o) * Math.cos(-u / r), v, (r + o) * Math.sin(-u / r)];
const shaftAt = (y: number) => 7.4 - ((y - 5) / 83) * 1.1;
/** A slender tower, in two bands of lace, as far as the floor of its open top. */
const tower: Make = (m, rich) => {
  m.at(1).lathe(SHAFT, rich ? 20 : 8, [1, 1.04, 0.99, 0.98, 1.05, 0.86, 1, 1.06, 0.95]);
  for (const y of [34, 64]) {
    const r = shaftAt(y + 4); if (!rich) { m.at(0.82).lathe([[r + 0.4, y], [r + 0.4, y + 8]], 8); continue; }
    m.at(0.42).lathe([[r + 0.2, y], [r + 0.2, y + 8]], 20).at(1.06).lathe([[r, y - 0.9], [r + 0.8, y - 0.5], [r + 0.8, y], [r, y + 0.1]], 20).lathe([[r, y + 7.9], [r + 0.8, y + 8], [r + 0.8, y + 8.5], [r, y + 8.9]], 20);
    lace(m.at(1.03), wound(r + 0.6), [0, TAU * r], [y, y + 8], 2.7, undefined, 0.3);
  }
  if (rich) for (let j = 0; j < 9; j++) { const y = 10 + j * 8.6, a = j * 1.1; if ((y > 30 && y < 43) || (y > 60 && y < 73)) continue; const c = Math.cos(a), s = Math.sin(a), r = shaftAt(y) + 0.08, at = (u: number, v: number): V => [r * c + u * s, v, r * s - u * c]; m.at(0.24).quad(at(-0.6, y), at(0.6, y), at(0.6, y + 4), at(-0.6, y + 4)).tri(at(-0.6, y + 4), at(0.6, y + 4), at(0, y + 5)); }
};
/** The open top of a tower: eight thin columns between a floor and a lid, with a pierced rail. */
const belvedere: Make = (m, rich) => {
  const n = rich ? 24 : 8, ring = (r: number, y0: number, y1: number, t: number, inside: boolean) => { for (let i = 0; i < n; i++) { const p = (j: number, y: number): V => [r * Math.cos((j / n) * TAU), y, r * Math.sin((j / n) * TAU)]; m.at(t); if (inside) m.quad(p(i, y0), p(i + 1, y0), p(i + 1, y1), p(i, y1)); else m.quad(p(i + 1, y0), p(i, y0), p(i, y1), p(i + 1, y1)); } };
  for (let j = 0; j < 8; j++) { const a = ((j + 0.5) / 8) * TAU, x = 6 * Math.cos(a), z = 6 * Math.sin(a); if (rich) m.at(1).lathe([[0.85, 0], [0.55, 0.8], [0.46, 10.6], [1, 12]], 8, [1.05, 0.98, 0.95], x, z); else m.at(1).box(x - 0.45, 0, z - 0.45, x + 0.45, 12, z + 0.45, 'tb'); }
  m.at(1).lathe([[0, 12], [7.4, 12], [7.4, 13], [8, 13.8], [8, 15], [0, 15]], n, [0.55, 0.95, 0.9, 1.05, 1]);
  if (rich) lace(m.at(1.03), wound(8.5), [0, TAU * 8.5], [0, 3], 1.6, undefined, 0.32); else ring(8.5, 0, 3, 0.84, false);
  ring(8.3, 0, 3.2, 0.75, true); ring(8.7, 3, 3.5, 1.06, false);
};

// ---------- The gates ----------
const GW = 56, GH = 48, GD = 30, WAY = 13, SPRING = 17;
/** The gatehouse, with the way in running through it. */
const gatehouse: Make = (m, rich) => {
  const n = rich ? 18 : 5, p = (k: number, r: number, z: number): V => { const a = (k / n) * Math.PI; return [-r * Math.cos(a), SPRING + r * Math.sin(a), z]; };
  for (const s of [1, -1]) {
    const z = (s * GD) / 2, q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d)); m.at(1);
    for (const [a, b] of [[-GW / 2, -WAY], [WAY, GW / 2]]) { q([a, -1, z], [b, -1, z], [b, SPRING, z], [a, SPRING, z]); q([a, SPRING, z], [b, SPRING, z], [b, GH, z], [a, GH, z]); }
    for (let i = 0; i < n; i++) { const a = p(i, WAY, z), b = p(i + 1, WAY, z); q(a, b, [b[0], GH, z], [a[0], GH, z]); }
    for (const [r, far, o] of rich ? [[WAY, WAY + 1.4, 1.3], [WAY + 1.4, WAY + 2.8, 0.8], [WAY + 2.8, WAY + 3.5, 1.2]] : [[WAY, WAY + 3.4, 0.9]]) {
      const k = z + s * o; for (let i = 0; i < n; i++) { m.at(1.05); q(p(i, r, k), p(i + 1, r, k), p(i + 1, far, k), p(i, far, k)); if (!rich) continue; m.at(0.72); q(p(i, r, z), p(i + 1, r, z), p(i + 1, r, k), p(i, r, k)); m.at(1.08); q(p(i + 1, far, z), p(i, far, z), p(i, far, k), p(i + 1, far, k)); }
      for (const e of [-1, 1]) { const [a, b] = e > 0 ? [r, far] : [-far, -r]; m.at(1.04).box(a, -1, Math.min(z, k), b, SPRING, Math.max(z, k), rich ? (s > 0 ? 'kbt' : 'fbt') : s > 0 ? 'kbtlr' : 'fbtlr'); }
    }
  }
  for (let i = 0; i < n; i++) m.at(0.66).quad(p(i + 1, WAY, GD / 2), p(i, WAY, GD / 2), p(i, WAY, -GD / 2), p(i + 1, WAY, -GD / 2));
  m.at(0.78).quad([-WAY, -1, GD / 2], [-WAY, -1, -GD / 2], [-WAY, SPRING, -GD / 2], [-WAY, SPRING, GD / 2]).quad([WAY, -1, -GD / 2], [WAY, -1, GD / 2], [WAY, SPRING, GD / 2], [WAY, SPRING, -GD / 2]);
  m.at(1).box(-GW / 2, -1, -GD / 2, GW / 2, GH, GD / 2, 'fkb');
};
/** One leaf of the gates, hung at its left: panels between broad bands, and a top that follows the arch. */
const leaf: Make = (m, rich) => {
  const n = rich ? 13 : 4, top = (x: number) => SPRING + Math.sqrt(Math.max(0, WAY * WAY - (WAY / 2 - x) ** 2)), X = (i: number) => -WAY / 2 + (i * WAY) / n;
  for (const s of [1, -1]) {
    const q = (x0: number, y0: number, x1: number, y1: number, y2: number, z: number) => (s > 0 ? m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y2, z]) : m.quad([x0, y2, -z], [x1, y1, -z], [x1, y0, -z], [x0, y0, -z]));
    for (let i = 0; i < n; i++) { m.at(rich ? 0.72 : 0.94); q(X(i), 0.3, X(i + 1), top(X(i + 1)), top(X(i)), 0.3); }
    if (!rich) continue;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { // raised panels
      const a = -WAY / 2 + 0.7 + i * 3.05, b = a + 2.45, y = 0.9 + j * 3.9, h = Math.min(y + 3.2, top(a) - 0.8, top(b) - 0.8); if (h - y < 0.7) continue;
      m.at(1 + 0.06 * ((i + j) % 2)); q(a, y, b, h, h, 0.55); const cx = (a + b) / 2, cy = (y + h) / 2, r = Math.min(0.85, (h - y) * 0.36);
      for (let k = 0; k < 8; k++) { const p = (v: number, e: number, z: number): V => [cx + s * r * e * Math.cos((v / 8) * TAU), cy + r * e * Math.sin((v / 8) * TAU), s * z]; m.at(1.2).quad(p(k, 1, 0.56), p(k + 1, 1, 0.56), p(k + 1, 0.55, 0.85), p(k, 0.55, 0.85)); }
    }
    m.at(1.15); for (const x of [-WAY / 2, WAY / 2 - 0.5]) q(x, 0.3, x + 0.5, top(x + 0.5), top(x), 0.7);
  }
  m.at(0.85).quad([WAY / 2, 0.3, 0.3], [WAY / 2, 0.3, -0.3], [WAY / 2, top(WAY / 2), -0.3], [WAY / 2, top(WAY / 2), 0.3]);
};
/** A bay of the palace's own wall, with a walk behind its parapet. It stands by itself; +z is outside. */
const rampart: Make = (m, rich) => {
  m.at(1).box(-10, -1, -2.4, 10, 21, 2.4, 'bt').at(0.95).box(-10, -1, -3.1, 10, 2, 3.1, 'b').at(1.04).box(-10, 21, -3.2, 10, 22.4, 3.4, 'lr').at(1).box(-10, 22.4, 2, 10, 24.6, 3, rich ? 'b' : 'blr');
  for (let i = 0; i < 4; i++) { const x = -7.5 + i * 5; if (!rich) { m.at(1.02).box(x - 1.5, 24.6, 2, x + 1.5, 27.4, 3, 'b'); continue; } m.at(1.02).box(x - 1.5, 24.6, 2, x + 1.5, 26.6, 3, 'bt'); const p = [[x - 1.5, 26.6], [x + 1.5, 26.6], [x + 0.9, 27.6], [x, 28], [x - 0.9, 27.6]]; for (let k = 1; k < 4; k++) m.tri([p[0][0], p[0][1], 3], [p[k][0], p[k][1], 3], [p[k + 1][0], p[k + 1][1], 3]).tri([p[0][0], p[0][1], 2], [p[k + 1][0], p[k + 1][1], 2], [p[k][0], p[k][1], 2]); for (let k = 1; k < 5; k++) { const a = p[k], b = p[(k + 1) % 5]; m.at(1.08).quad([a[0], a[1], 3], [a[0], a[1], 2], [b[0], b[1], 2], [b[0], b[1], 3]); } }
  if (rich) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x = -8 + i * 4, q = (u: number, y: number): V => [x + s * u, y, s * 2.44]; m.at(0.84).quad(q(-1.5, 15), q(1.5, 15), q(1.5, 15.2), q(-1.5, 15.2)).at(0.6); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI, b = ((k + 1) / 6) * Math.PI; m.tri(q(0, 16), q(1.4 * Math.cos(a), 16 + 3 * Math.sin(a)), q(1.4 * Math.cos(b), 16 + 3 * Math.sin(b))); } }
};

// ---------- The Grand Hall ----------
const VW = 112, VL = 26, VR = 28, FLAT = 13, SKIN = 2;
/** A bay of its ceiling, seen from above and from below. The middle is flat, for a window to lie in. */
const vault: Make = (m, rich) => {
  const n = rich ? 12 : 5, out = (i: number, k: number): P => { const a = (i / n) * (Math.PI / 2); return [FLAT + (VW / 2 - FLAT - k) * Math.cos(a), (VR - k) * Math.sin(a)]; };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [out(i, 0), out(i + 1, 0), out(i, SKIN), out(i + 1, SKIN)], q = (e: V, f: V, g: V, h: V) => (s > 0 ? m.quad(e, f, g, h) : m.quad(g, f, e, h)), L = VL / 2;
    m.at(0.92 + 0.07 * (i % 2)); q([s * a[0], a[1], L], [s * a[0], a[1], -L], [s * b[0], b[1], -L], [s * b[0], b[1], L]);
    m.at(0.8 + 0.06 * (i % 2)); q([s * d[0], d[1], L], [s * d[0], d[1], -L], [s * c[0], c[1], -L], [s * c[0], c[1], L]);
    if (rich) { m.at(1.06); const r = (o: number, w: number) => { const t = (p: P): P => [p[0] + (p[0] > FLAT ? o : 0), p[1] + o]; const [e, f] = o > 0 ? [t(a), t(b)] : [t(c), t(d)]; if (o > 0) q([s * e[0], e[1], L], [s * e[0], e[1], L - w], [s * f[0], f[1], L - w], [s * f[0], f[1], L]); else q([s * f[0], f[1], L], [s * f[0], f[1], L - w], [s * e[0], e[1], L - w], [s * e[0], e[1], L]);
      const [g, h] = o > 0 ? [a, b] : [c, d]; for (const z of [L, L - w]) m.at(0.9).lined((m) => m.quad([s * e[0], e[1], z], [s * f[0], f[1], z], [s * h[0], h[1], z], [s * g[0], g[1], z]), 1); m.at(1.06); }; r(0.5, 2.4); r(-0.5, 2.4); }
  }
  m.at(1.02).quad([-FLAT, VR, VL / 2], [FLAT, VR, VL / 2], [FLAT, VR, -VL / 2], [-FLAT, VR, -VL / 2]).at(0.86).quad([-FLAT, VR - SKIN, -VL / 2], [FLAT, VR - SKIN, -VL / 2], [FLAT, VR - SKIN, VL / 2], [-FLAT, VR - SKIN, VL / 2]);
};
/** One bay of its side wall: a tall window, its sill a span and a half over the floor inside, which is 7 over the ground. */
const tall: Make = (m, rich) => {
  const y = 16; light(m, 8, 32, rich, { y, edge: 1.1, out: 1 }); m.at(1.05).slab(-5.6, y - 1, 0, 5.6, y, 1.4);
  for (const s of [-1, 1]) m.at(1.02).slab(s > 0 ? 10.6 : -13, 0, 0, s > 0 ? 13 : -10.6, 58, 1.8); m.at(1.04).slab(-13, 62, 0, 13, 66, 2.6);
  if (!rich) return;
  m.at(0.4).slab(-13, 58.2, 0, 13, 61.8, 0.15); lace(m.at(1.03), (u, v, o) => [u, v, 0.45 + o], [-13, 13], [58.2, 61.8], 1.9, undefined, 0.34); m.at(1).slab(-13, 57.6, 0, 13, 58.2, 2);
  for (const x of [-2, 2]) m.at(0.55).slab(x - 0.1, y, 0.08, x + 0.1, y + 34, 0.25); for (let i = 1; i < 9; i++) m.at(0.5).slab(-4, y + i * 3.6, 0.08, 4, y + i * 3.6 + 0.14, 0.2);
};
const column: Make = (m, rich) => {
  m.at(1).box(-3, 0, -3, 3, 1.4, 3, 'b').box(-3, 58.4, -3, 3, 60, 3); if (!rich) { m.at(0.97).lathe([[2.3, 1.4], [2, 55], [2.9, 58.4]], 8); return; }
  m.lathe([[2.8, 1.4], [2.9, 2], [2.4, 2.8], [2.5, 3.2], [2.25, 3.8]], 20, [1, 1.06, 0.88, 1]); fluted(m, 2.25, 1.9, 3.8, 53, 32);
  m.lathe([[1.95, 53], [2.3, 53.4], [2, 54], [2.2, 55.4], [2.9, 57.6], [2.9, 58.4]], 20, [1.05, 0.9, 0.96, 1, 1.05]);
};
/** Lays a picture flat, to be seen from above and from below. */
const laid = (draw: Make, high: number): Make => (m, rich) => { const t = new Model(); draw(t, rich); for (let i = 0; i < t.pos.length; i += 9) { const p = [0, 3, 6].map((k): V => [t.pos[i + k], t.pos[i + k + 2], -(t.pos[i + k + 1] - high / 2)]), n = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]); if (Math.abs(n) < 1e-6) continue; m.at(t.shade[i / 3]); m.tri(p[0], n > 0 ? p[1] : p[2], n > 0 ? p[2] : p[1]); m.tri(...([p[0], n > 0 ? p[2] : p[1], n > 0 ? p[1] : p[2]].map(([x, y, z]): V => [x, -y, z]) as [V, V, V])); } };
const poly = (m: Model, tone: number, z: number, pts: P[]) => { m.at(tone); for (let i = 1; i < pts.length - 1; i++) m.tri([...pts[0], z], [...pts[i], z], [...pts[i + 1], z]); };
const oval = (x: number, y: number, rx: number, ry: number, n = 12): P[] => Array.from({ length: n }, (_, i): P => [x + rx * Math.cos((i / n) * TAU), y + ry * Math.sin((i / n) * TAU)]);
const rect = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const S = 20;
const glass = (draw: Make): Form => both([S, 1.4, S], 1.3, laid(draw, S));

const throne: Make = (m, rich) => {
  m.at(1).box(-2.6, 3, -1.9, 2.6, 3.8, 2.2).box(-2.7, 3.8, -2.4, 2.7, 10.6, -1.7, 'b'); for (const s of [-1, 1]) m.at(1.05).box(s * 2.4 - 0.4, 3.8, -1.7, s * 2.4 + 0.4, 5.9, 1.9, 'bk').box(s * 2.4 - 0.45, 10.6, -2.5, s * 2.4 + 0.45, 11.6, -1.6, 'b');
  for (const x of [-2.1, 2.1]) for (const z of [-1.7, 1.7]) { m.at(0.95); if (rich) m.lathe([[0.95, 0], [1, 0.5], [0.6, 1], [0.45, 1.8], [0.62, 3]], 8, undefined, x, z); else m.box(x - 0.55, 0, z - 0.55, x + 0.55, 3, z + 0.55, 'tb'); if (rich) for (let i = 0; i < 3; i++) m.at(1.15).lathe([[0, 0], [0.3, 0.1], [0.32, 0.4], [0, 0.6]], 6, undefined, x - 0.5 + i * 0.5, z + 0.8); }
  if (rich) for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; m.at(1.15).lathe([[0, 10.6], [0.4, 10.9], [0.3, 11.3 + 0.9 * Math.sin(a)], [0, 11.8 + 0.9 * Math.sin(a)]], 6, undefined, -1.8 + i * 0.6, -2.05); }
};

// ---------- The courts ----------
const RC = 44, COLS = 11;
/** Half a round court, cut three storeys high into the palace: the solid behind it and the curved wall, which faces +z. */
const cut: Make = (m, rich) => {
  const n = rich ? 24 : 8, H = 54, p = (i: number, r: number, y: number): V => { const a = Math.PI + (i / n) * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { m.at(0.97).lined((m) => m.quad(p(i, RC, -1), p(i + 1, RC, -1), p(i + 1, RC, H), p(i, RC, H)), 0.95); const a = p(i, RC, H), b = p(i + 1, RC, H); m.at(1).quad(a, b, [b[0], H, -48], [a[0], H, -48]); }
  for (let f = 0; f < 3; f++) {
    for (const [y0, y1, o, t] of [[16.4, 18, 1, 1.05], [f ? 1.8 : 0, f ? 2.4 : 1.6, 0.7, 1]]) for (let i = 0; i < n; i++) { const [a, b] = [f * 18 + y0, f * 18 + y1]; m.at(t).quad(p(i, RC - o, a), p(i + 1, RC - o, a), p(i + 1, RC - o, b), p(i, RC - o, b)); if (rich) m.at(1.08).quad(p(i, RC - o, b), p(i + 1, RC - o, b), p(i + 1, RC, b), p(i, RC, b)).at(0.6).quad(p(i, RC, a), p(i + 1, RC, a), p(i + 1, RC - o, a), p(i, RC - o, a)); }
    for (let j = 0; j < 8; j++) { // windows, and a door in the middle below
      const a = Math.PI + ((j + 0.5) / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(RC - 0.1 - o) * c - u * s, f * 18 + y, (RC - 0.1 - o) * s + u * c], w = 7, sp = 7, k = rich ? 8 : 2, o0 = round(w, sp, k, 0, 3), o1 = round(w + 1.3, sp, k, 0, 3);
      for (let i = 1; i < o0.length - 1; i++) m.at(0.26).tri(at(o0[0][0], o0[0][1], rich ? 0.3 : 0.5), at(o0[i][0], o0[i][1], rich ? 0.3 : 0.5), at(o0[i + 1][0], o0[i + 1][1], rich ? 0.3 : 0.5));
      if (rich) for (let i = 1; i < o0.length; i++) m.at(1.06).quad(at(...o1[i - 1], 0.6), at(...o1[i], 0.6), at(...o0[i], 0.6), at(...o0[i - 1], 0.6)).quad(at(...o1[i], 0.6), at(...o1[i - 1], 0.6), at(...o1[i - 1], -0.2), at(...o1[i], -0.2));
    }
  }
};
/** The other half: a stone half circle on pale columns five paces high. */
const halfRing: Make = (m, rich) => {
  const n = rich ? 24 : 9, lid = (r0: number, r1: number, y0: number, y1: number, t: number) => { for (let i = 0; i < n; i++) { const p = (j: number, r: number, y: number): V => { const a = (j / n) * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; }; m.at(t).quad(p(i + 1, r1, y0), p(i, r1, y0), p(i, r1, y1), p(i + 1, r1, y1)).quad(p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r0, y1), p(i, r0, y1)).at(1.06).quad(p(i + 1, r0, y1), p(i + 1, r1, y1), p(i, r1, y1), p(i, r0, y1)).at(0.6).quad(p(i, r0, y0), p(i, r1, y0), p(i + 1, r1, y0), p(i + 1, r0, y0)); } };
  lid(RC - 2.2, RC + 1.4, 15, 17, 0.98); lid(RC - 2.7, RC + 1.9, 17, 18, 1.04);
  for (let j = 0; j < COLS; j++) { const a = ((j + 0.5) / COLS) * Math.PI, x = (RC - 0.4) * Math.cos(a), z = (RC - 0.4) * Math.sin(a); if (rich) m.at(1).lathe([[1.7, 0], [1.7, 0.7], [1.2, 1.3], [1.02, 12.6], [1.2, 12.9], [1.05, 13.2], [1.8, 15]], 12, [1, 1.05, 0.97, 0.9, 1, 1.02], x, z); else m.at(0.98).box(x - 1, 0, z - 1, x + 1, 15, z + 1, 'tb'); }
};
const OX = 46, OZ = 34;
/** An oval ring of slender columns under one entablature, open to the sky. */
const ovalRing: Make = (m, rich) => {
  const n = rich ? 36 : 14, p = (j: number, k: number, y: number): V => { const a = (j / n) * TAU; return [(OX + k) * Math.cos(a), y, (OZ + k) * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { m.at(1).quad(p(i + 1, 1.4, 12), p(i, 1.4, 12), p(i, 1.4, 15), p(i + 1, 1.4, 15)).quad(p(i, -1.4, 12), p(i + 1, -1.4, 12), p(i + 1, -1.4, 15), p(i, -1.4, 15)).at(1.06).quad(p(i + 1, -1.4, 15), p(i + 1, 1.4, 15), p(i, 1.4, 15), p(i, -1.4, 15)).at(0.6).quad(p(i, -1.4, 12), p(i, 1.4, 12), p(i + 1, 1.4, 12), p(i + 1, -1.4, 12)); }
  for (let j = 0; j < 18; j++) { const a = (j / 18) * TAU, x = OX * Math.cos(a), z = OZ * Math.sin(a); if (rich) m.at(1).lathe([[1.1, 0], [1.1, 0.5], [0.72, 1], [0.6, 10.4], [1.2, 12]], 9, [1, 1.05, 0.97, 1], x, z); else m.at(0.98).quad([x - 0.7, 0, z], [x + 0.7, 0, z], [x + 0.7, 12, z], [x - 0.7, 12, z]).quad([x + 0.7, 0, z], [x - 0.7, 0, z], [x - 0.7, 12, z], [x + 0.7, 12, z]); }
};
/** Paving laid in rings, for the oval plaza and the round court. */
const rings = (n: number): Make => (m, rich) => { const k = rich ? 48 : 16, c = rich ? n : 2; for (let j = 0; j < c; j++) for (let i = 0; i < k; i++) { const p = (r: number, a: number): V => [0.5 * r * Math.cos((a / k) * TAU), 0, 0.5 * r * Math.sin((a / k) * TAU)], a = j / c, b = (j + 1) / c; m.at(rich ? (j % 3 === 2 ? 1.1 : 0.96 + 0.05 * ((i + j) % 2)) : 1); if (j) m.quad(p(a, i), p(a, i + 1), p(b, i + 1), p(b, i)); else m.tri(p(0, 0), p(b, i + 1), p(b, i)); } };

/** What is left of a tower when its top has come down. */
const stump: Make = (m, rich) => {
  const n = rich ? 20 : 8, h = (i: number) => 52 + 16 * Math.sin(((i % n) / n) * TAU) + (rich ? 9 * chance(i % n, 40) : 4), at = (i: number, r: number, y: number): V => [r * Math.cos(((i % n) / n) * TAU), y, r * Math.sin(((i % n) / n) * TAU)];
  m.lathe([[8.6, -2], [8.6, 3], [7.4, 5]], n); for (let i = 0; i < n; i++) m.at(0.98).quad(at(i + 1, 7.4, 5), at(i, 7.4, 5), at(i, 7, h(i)), at(i + 1, 7, h(i + 1))).at(0.6).quad(at(i, 5.4, 20), at(i + 1, 5.4, 20), at(i + 1, 5.4, h(i + 1)), at(i, 5.4, h(i))).at(1.08).quad(at(i + 1, 7, h(i + 1)), at(i, 7, h(i)), at(i, 5.4, h(i)), at(i + 1, 5.4, h(i + 1)));
};
const white = pitched(PANTILE, [24, 15, 60]);
export const palaceParts: Forms = {
  'terrace-hill': both([1200, TOP, 1200], 1.01, hill), 'terrace-ramp': both([62, TOP + 4, 150], [2.2, 1.05, 2.5], ramp),
  'bay-upper': both([BW, BH, 1.5], 1.45, upper, 0.8), 'bay-ground': both([BW, BH, 1.5], 1.45, ground, 0.8), 'bay-screen': both([BW, BH, 1.5], 1.45, screened, 0.8),
  'palace-walk': both([AW, BH, DEEP + 0.3], 1.35, walk, 0.5), 'lace-balcony': both([15, 6.7, 4.8], 1.35, balcony, 0.5),
  'white-tiles': white.bay, 'white-tiles-end': white.end,
  'dome-gold': both([60, DH, 60], 2.8, dome, 0.9), 'dome-drum': both([60, 16, 60], 2.8, drum, 0.8),
  'palace-tower': both([18, 98.4, 18], [1.8, 2, 1.8], tower, 0.8), belvedere: both([17.4, 15, 17.4], 1.9, belvedere, 0.5),
  /** What ends a tower: a long white point, or a small gilded dome. */
  needle: both([16, 46, 16], 1.9, (m, rich) => rich ? m.at(1).lathe([[7.6, 0], [7.8, 1.2], [6.4, 2.2], [4.4, 12], [2.4, 26], [1, 39], [1.3, 40], [0.5, 41.4], [0, 46]], 16, [1.05, 0.9, 0.97, 1, 1.02, 1.05, 1.05, 1.1]) : m.at(1).lathe([[7.7, 0], [6.4, 2.2], [4.4, 12], [2.4, 26], [0.9, 40], [0, 46]], 9)),
  finial: both([5, 15, 5], 2.2, (m, rich) => m.at(1).lathe(rich ? [[0, -1], [2.4, -1], [2.2, 0.6], [1, 1.4], [0.8, 2.6], [2, 3.8], [2.3, 5.2], [1.7, 6.6], [0.5, 7.6], [0.8, 8.4], [0.3, 9.2], [0, 15]] : [[0, -1], [2.3, -1], [0.9, 2], [2.2, 5], [0.4, 8], [0, 15]], rich ? 12 : 6)),
  /** The gong that tolls the hours, in its frame. */
  'great-gong': both([8, 10, 1.4], 1.6, (m, rich) => { const n = rich ? 24 : 6; for (const s of [1, -1]) for (const [r0, r1, z0, z1, t] of [[0, 1.1, 0.6, 0.45, 1.2], [1.1, 3, 0.3, 0.25, 0.95], [3, 3.5, 0.25, -0.1, 1.1]]) for (let i = 0; i < n; i++) { const p = (j: number, r: number, z: number): V => [s * r * Math.cos((j / n) * TAU), 5 + r * Math.sin((j / n) * TAU), s * z]; m.at(t); if (r0) m.quad(p(i, r0, z0), p(i, r1, z1), p(i + 1, r1, z1), p(i + 1, r0, z0)); else m.tri(p(0, 0, z0), p(i, r1, z1), p(i + 1, r1, z1)); } for (const s of [-1, 1]) m.at(0.8).box(s * 3.8 - 0.2, 0, -0.3, s * 3.8 + 0.2, 9.6, 0.3, 'b'); m.box(-4, 9.4, -0.3, 4, 10, 0.3, rich ? '' : 'b'); }),

  'palace-archway': both([GW, GH, GD + 2.6], 1.2, gatehouse), 'gilded-leaf': both([WAY, SPRING + WAY, 1.7], 1.2, leaf, 0.4),
  /** The small door in one of the gates, for those who come alone. */
  'sally-port': both([4.4, 7.6, 0.6], 1.3, (m, rich) => { m.at(0.5).plate(round(4, 5.2, rich ? 10 : 3, 0, 0), 0, 0.3).at(0.95).plate(round(3.2, 5, rich ? 10 : 3, 0, 0.2), 0.3, 0.45); if (rich) for (const y of [1.4, 4.4]) m.at(1.25).slab(-1.5, y, 0.45, 1.2, y + 0.35, 0.6); }),
  rampart: both([20, 28, 6.6], [1.4, 1.2, 1.3], rampart, 0.5),
  'vault-bay': both([VW, VR + 1, VL], 1.15, vault), 'hall-bay': both([26, 66, 2.6], 1.15, tall, 1), 'hall-column': both([6, 60, 6], 1.3, column, 0.5),
  /** Daylight in a tall window, as seen from within. */
  'hall-light': both([10, 39, 1], 1.2, (m, rich) => { const n = rich ? 12 : 4; m.at(1).plate(round(8, 32, n), 0.1, 0.1); band(m.at(0.45), round(8, 32, n), round(9.6, 32, n), 0, 0.8); for (const x of [-2, 2]) m.at(0.5).slab(x - 0.12, 0, 0.1, x + 0.12, 34.5, 0.3); if (rich) for (let i = 1; i < 10; i++) m.slab(-4, i * 3.4, 0.1, 4, i * 3.4 + 0.14, 0.25); }),
  // The windows in the ceiling: a frame, a field, and on it the Lion, a queen or a battle, each colour a part.
  'glass-frame': both([S, 1.4, S], 1.3, (m) => {
    for (const [a, b, c, d] of [[-10, -10, 10, -9], [-10, 9, 10, 10], [-10, -9, -9, 9], [9, -9, 10, 9]]) m.at(1).box(a, -0.7, b, c, 0.7, d);
    for (const k of [-3, 3]) m.at(0.9).box(k - 0.15, -0.62, -9, k + 0.15, 0.62, 9, 'kf').box(-9, -0.62, k - 0.15, 9, 0.62, k + 0.15, 'lr');
  }),
  'glass-field': glass((m) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) poly(m, 0.9 + 0.2 * chance(i, j), 0.2, rect(-9 + i * 6, 1 + j * 6, -3 + i * 6, 7 + j * 6)); }),
  'glass-lion': glass((m, rich) => { for (const f of flats(moved(LION, 1.75, -8.6, 1.4), rich ? 0.12 : 0.55, rich)) poly(m, f.tone, 0.3 + 0.008 * f.level, f.corners.map(([x, y]): P => [x, y])); }),
  'glass-queen': glass((m) => { poly(m, 1, 0.34, [[-5, 1.4], [5, 1.4], [2, 9], [2.6, 12.4], [-2.6, 12.4], [-2, 9]]); poly(m, 0.75, 0.4, [[-1, 1.4], [1, 1.4], [0.6, 11], [-0.6, 11]]); for (const s of [-1, 1]) poly(m, 1.15, 0.38, s > 0 ? [[2, 11], [5.4, 7.6], [6, 8.6], [2.6, 12.4]] : [[-2.6, 12.4], [-6, 8.6], [-5.4, 7.6], [-2, 11]]); }),
  'glass-gold': glass((m) => { poly(m, 0.95, 0.3, oval(0, 14.6, 2.6, 3)); poly(m, 1.2, 0.5, [[-2, 16.4], [2, 16.4], [2.4, 18.4], [1.1, 17.4], [0, 18.8], [-1.1, 17.4], [-2.4, 18.4]]); poly(m, 1.1, 0.5, rect(-1.9, 9.3, 1.9, 10)); }),
  'glass-pale': glass((m) => { poly(m, 1, 0.46, oval(0, 14.3, 1.5, 2)); for (const s of [-1, 1]) poly(m, 1, 0.46, oval(s * 5.8, 8, 0.7, 0.7, 8)); }),
  'glass-lances': glass((m, rich) => { for (let i = 0; i < 7; i++) { const x = -8 + i * 2.1; poly(m, 0.9 + 0.1 * (i % 2), 0.44, [[x, 5], [x + 0.35, 5], [x + 2.3, 17.5], [x + 2, 17.8]]); } for (let i = 0; i < 5; i++) poly(m, 1.1, 0.48, oval(-6.6 + i * 3.2, 9 + (i % 2), 0.9, 1, rich ? 10 : 5)); }),
  'glass-horses': glass((m, rich) => { for (let i = 0; i < 3; i++) { const x = -5.6 + i * 5.2, y = 2 + (i % 2); for (const p of [oval(x, y + 3.6, 2.6, 1.4, rich ? 12 : 6), [[x + 1.6, y + 4], [x + 2.6, y + 3.8], [x + 3.8, y + 6.4], [x + 2.8, y + 6.8]], oval(x + 3.9, y + 6.2, 1, 0.6, rich ? 8 : 4), rect(x - 2, y, x - 1.5, y + 3), rect(x + 1.9, y + 0.6, x + 2.4, y + 3.4), ...(rich ? [rect(x - 0.9, y, x - 0.4, y + 3), rect(x + 0.9, y, x + 1.4, y + 3)] : [])] as P[][]) poly(m, 0.9 + 0.12 * (i % 2), 0.4, p); } }),
  /** What closes an end of that ceiling, with a round window in it. */
  'vault-end': both([VW, VR, 3], 1.15, (m, rich) => {
    const n = rich ? 12 : 5, p: P[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * (Math.PI / 2); p.push([FLAT + (VW / 2 - FLAT - 1) * Math.cos(a), (VR - 1) * Math.sin(a)]); } const all: P[] = [...p, ...[...p].reverse().map(([x, y]): P => [-x, y])];
    m.at(0.98).plate(all, 0, 1.5).at(0.98); for (let i = 1; i < all.length - 1; i++) m.tri([...all[0], -1.5], [...all[i + 1], -1.5], [...all[i], -1.5]);
    for (const s of [1, -1]) { const c = oval(0, 13, 7, 7, rich ? 20 : 7), o = oval(0, 13, 8.4, 8.4, rich ? 20 : 7); for (let i = 0; i < c.length; i++) { const j = (i + 1) % c.length, z = s * 1.9, q = [[...o[i], z], [...o[j], z], [...c[j], z], [...c[i], z]] as unknown as [V, V, V, V], t = [[0, 13, s * 1.6], [...c[i], s * 1.6], [...c[j], s * 1.6]] as unknown as [V, V, V]; m.at(1.05); if (s > 0) m.quad(...q); else m.quad(q[2], q[1], q[0], q[3]); m.at(0.9); if (rich) m.lined((m) => m.quad([...o[i], s * 1.4], [...o[j], s * 1.4], [...o[j], z], [...o[i], z]), 1); else if (i % 3 === 0) m.quad([...o[i], s * 1.4], [...o[j], s * 1.4], [...o[j], z], [...o[i], z]); m.at(0.24); if (s > 0) m.tri(...t); else m.tri(t[2], t[1], t[0]); } }
  }),
  /** The Lion in moonstones on a field of rubies, over the head of whoever sits there. */
  'throne-rubies': both([4, 4.4, 0.3], 1.2, (m, rich) => m.at(1).plate(round(3.9, 2.2, rich ? 10 : 4), 0, 0.15)),
  'lion-throne': both([6.2, 13, 5.4], 1.2, throne),

  'round-court': both([88, 54, 48], 1.05, cut), 'half-ring': both([92, 18, 46], 1.05, halfRing), 'oval-ring': both([95, 15, 71], 1.1, ovalRing),
  /** A two-wheeled cart with its shafts on the ground. */
  'yard-cart': both([13, 5, 6], 1.3, (m, rich) => {
    const n = rich ? 14 : 6, b = (x0: number, x1: number, z: number, y: number, h: number) => { const t = (x: number) => 2.6 + x * 0.12; m.quad([x0, t(x0) + y, z], [x1, t(x1) + y, z], [x1, t(x1) + y + h, z], [x0, t(x0) + y + h, z]).quad([x1, t(x1) + y + h, z], [x1, t(x1) + y, z], [x0, t(x0) + y, z], [x0, t(x0) + y + h, z]); };
    m.at(0.95).quad([-4.5, 2.1, 1.9], [4, 3.1, 1.9], [4, 3.1, -1.9], [-4.5, 2.1, -1.9]).at(0.7).quad([4, 3.1, -1.9], [4, 3.1, 1.9], [-4.5, 2.1, 1.9], [-4.5, 2.1, -1.9]); for (const z of [-1.9, 1.9]) { m.at(1); b(-4.5, 4, z, 0, 1.7); m.at(0.85).beam([-4.4, 2.1, z * 0.7], [-6.5, 0.2, z * 0.7], 0.3, 0.3, false); }
    for (const z of [-2.5, 2.5]) for (let i = 0; i < n; i++) { const p = (k: number, r: number): V => [0.3 + r * Math.cos((k / n) * TAU), 2.2 + r * Math.sin((k / n) * TAU), z]; m.at(0.8).quad(p(i, 2.2), p(i + 1, 2.2), p(i + 1, 1.8), p(i, 1.8)).quad(p(i + 1, 1.8), p(i + 1, 2.2), p(i, 2.2), p(i, 1.8)); if (rich && i % 2) m.at(0.9).beam([0.3, 2.2, z], p(i, 1.9), 0.18, 0.18, false); }
  }),
  /** Two bowls, one over the other, for the middle of a basin, and the water that runs from each. */
  'fountain-bowls': both([14, 12, 14], 2, (m, rich) => m.at(1).lathe(rich ? [[2.4, 0], [2.2, 1], [1.2, 1.8], [1.1, 4], [3.6, 5], [6.6, 6], [7, 6.6], [6.5, 6.6], [3, 5.9], [0.9, 5.8], [0.7, 9], [2, 9.5], [3.4, 10.1], [3.1, 10.2], [0.6, 9.8], [0.4, 11.4], [0, 12]] : [[2.3, 0], [1.1, 4], [7, 6.5], [0.9, 5.8], [0.7, 9], [3.4, 10.1], [0, 12]], rich ? 16 : 7)),
  'fountain-falls': both([14, 12, 14], 2, (m, rich) => { const n = rich ? 16 : 8; for (const [r, y0, y1] of [[7.05, 1.4, 6.7], [3.45, 6.3, 10.25]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = rich ? 0.1 : 0.16, p = (b: number, k: number, y: number): V => [k * Math.cos(b), y, k * Math.sin(b)], q: [V, V, V, V] = [p(a + w, r + 0.5, y0), p(a - w, r + 0.5, y0), p(a - w * 0.8, r, y1), p(a + w * 0.8, r, y1)]; m.at(1).quad(...q).quad(q[2], q[1], q[0], q[3]); } m.at(0.95).lathe([[6.5, 6.35], [0, 6.35]], n).lathe([[3.1, 10.12], [0, 10.12]], n); }),
  'paving-rings': { ...both([1, 0.1, 1], Infinity, rings(9)) },
  // In a ruin these keep their shape as long as the wall behind them stands.
  'bay-upper-broken': both([BW, BH, 1.5], 1.45, upper, 0.8), 'bay-ground-broken': both([BW, BH, 1.5], 1.45, ground, 0.8), 'bay-screen-broken': both([BW, BH, 1.5], 1.45, screened, 0.8),
  'hall-bay-broken': both([26, 66, 2.6], 1.15, tall, 1), 'rampart-broken': both([20, 28, 6.6], [1.4, 1.2, 1.3], rampart, 0.5),
  'round-court-broken': both([88, 54, 48], 1.05, cut), 'half-ring-broken': both([92, 18, 46], 1.05, halfRing), 'oval-ring-broken': both([95, 15, 71], 1.1, ovalRing), 'palace-walk-broken': both([AW, BH, DEEP + 0.3], 1.35, walk, 0.5),
  'palace-tower-broken': both([18, 77, 18], [1.8, 2, 1.8], stump),
  'hall-column-broken': both([6, 34, 6], 1.3, (m, rich) => { m.at(1).box(-3, 0, -3, 3, 1.4, 3, 'b'); if (!rich) { m.at(0.97).lathe([[2.3, 1.4], [2, 30], [0, 32]], 8); return; } m.lathe([[2.8, 1.4], [2.9, 2], [2.4, 2.8], [2.5, 3.2], [2.25, 3.8]], 20, [1, 1.06, 0.88, 1]); fluted(m, 2.25, 2, 3.8, 29, 32); m.at(1.08).lathe([[2, 29], [1.6, 31], [0.6, 32], [0, 33]], 12); }),
};
