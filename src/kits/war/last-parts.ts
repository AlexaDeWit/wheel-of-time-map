// What the armies bring to the Field of Merrilor: dragons on their carts, the pavilion where the rulers meet, and the house
// that the Seanchan command from. From A Memory of Light, prologue, 1, 5, 7 and 37. How each is made is ours.
import type { Form, Forms } from '../format';
import { Model, chance, type V } from '../model';
import { tube } from '../ogier/stone';
import { TAU, ball, cloth } from '../travelers/shapes';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

// ---------- A dragon: a tube of bronze on a cart of its own, drawn by two horses. It points to +x.
const MOUTH: V = [4.1, 4.7, 0], BREECH: V = [-2.9, 3.75, 0];
const on = (t: number): V => [0, 1, 2].map((k) => BREECH[k] + (MOUTH[k] - BREECH[k]) * t) as unknown as V;
const bronze = (m: Model, rich: boolean) => {
  const sides = rich ? 14 : 6, line = rich ? [0, 0.02, 0.1, 0.11, 0.15, 0.16, 0.5, 0.51, 0.55, 0.56, 0.9, 0.92, 0.97, 1] : [0, 0.5, 1], band = (t: number) => (rich && ((t > 0.105 && t < 0.155) || (t > 0.505 && t < 0.555) || (t > 0.91 && t < 0.98)) ? 0.09 : 0);
  tube(m, line.map(on), (t) => (t === 0 && rich ? 0.3 : 0.78 - 0.26 * line[Math.round(t * (line.length - 1))] + band(line[Math.round(t * (line.length - 1))])), sides, 1);
  const end = (at: V, r: number, x: number, tone: number, flip: boolean) => { m.at(tone); for (let i = 0; i < sides; i++) { const a = (i / sides) * TAU, b = ((i + 1) / sides) * TAU, p = (c: number): V => [at[0] + x, at[1] + r * Math.cos(c), at[2] + r * Math.sin(c)]; if (flip) m.tri([at[0] + x, at[1], at[2]], p(b), p(a)); else m.tri([at[0] + x, at[1], at[2]], p(a), p(b)); } };
  end(MOUTH, 0.56, 0, 0.9, false); end(MOUTH, 0.36, 0.03, 0.06, false); end(BREECH, 0.74, 0, 0.9, true);
  if (rich) m.at(1.05).beam([-3.5, 3.67, 0], [-2.8, 3.76, 0], 0.5, 0.5);
};
const cart = (m: Model, rich: boolean) => {
  for (const s of [-1, 1]) {
    m.at(1).beam([-9.2, 0.35, s * 0.55], [1.9, 3.5, s * 1.05], 0.75, 0.4); // the two long timbers that it rests on, down to the ground behind
    const n = 16, z = s * 2.35, r = 2.35, y = 2.3;
    if (!rich) { // a flat round
      const p = (i: number, d: number): V => { const a = (i / 7) * TAU; return [r * Math.cos(a), y + r * Math.sin(a), z + d]; };
      for (let i = 0; i < 7; i++) m.at(0.9).tri([0, y, z + 0.2], p(i, 0.2), p(i + 1, 0.2)).tri([0, y, z - 0.2], p(i + 1, -0.2), p(i, -0.2)).quad(p(i, 0.2), p(i, -0.2), p(i + 1, -0.2), p(i + 1, 0.2));
      continue;
    }
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; m.at(0.85 + 0.1 * (i % 2)).beam([r * Math.cos(a), y + r * Math.sin(a), z], [r * Math.cos(b), y + r * Math.sin(b), z], 0.34, 0.4, false); }
    for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * TAU; m.at(1.05).beam([0, y, z], [r * Math.cos(a), y + r * Math.sin(a), z], 0.2, 0.22, false); }
    m.at(0.7).beam([0, y, z - 0.4], [0, y, z + 0.4], 0.75, 0.75);
  }
  m.at(0.8).beam([0, 2.3, -2.3], [0, 2.3, 2.3], 0.45, 0.45, false);
  for (const [x, y] of rich ? [[-7.8, 0.8], [-4.6, 1.7], [1.2, 3.35]] : [[-5, 1.6]]) m.at(0.92).beam([x, y, -0.9], [x, y, 0.9], 0.4, 0.5);
  if (rich) for (const s of [-1, 1]) m.at(0.6).beam([-9, 1.6, s * 0.9], [-8.4, -0.6, s * 0.9], 0.3, 0.3); // the stakes that hold it when it kicks
};

// ---------- The great pavilion. Three peaks along x, and sides that part, or roll up.
export const HALL = { w: 150, d: 92, eave: 15, peak: 40 } as const;
const PEAKS = [-44, 0, 44];
/** A large sheet over a grid of points, lit from above. Its two sides have the same folds, as `cloth` gives each side its own. */
const sheet = (m: Model, nu: number, nv: number, at: (u: number, v: number) => V, tone: (u: number, v: number) => number) => m.lined((o) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) o.at(tone((i + 0.5) / nu, (j + 0.5) / nv)).quad(at(i / nu, (j + 1) / nv), at((i + 1) / nu, (j + 1) / nv), at((i + 1) / nu, j / nv), at(i / nu, j / nv)); }, 0.6);
/** The cloth over a point of the floor. */
const over = (x: number, z: number) => {
  const u = Math.abs(x) / (HALL.w / 2), v = Math.abs(z) / (HALL.d / 2); let high = 0;
  for (const p of PEAKS) { const d = Math.hypot((x - p) / 40, z / (HALL.d / 2)); high = Math.max(high, (1 - Math.min(1, d)) ** 1.35); }
  const ridge = Math.max(0, 1 - v) ** 1.25 * Math.min(1, (1 - u) * 2.6) * 0.62;
  return HALL.eave + (HALL.peak - HALL.eave) * Math.max(high, ridge);
};
const big = (m: Model, rich: boolean) => {
  const nu = rich ? 40 : 12, nv = rich ? 16 : 4, seam = (u: number) => (rich && Math.floor(u * 30) % 2 ? 0.95 : 1);
  sheet(m, nu, nv, (u, v) => { const x = (u - 0.5) * HALL.w, z = (v - 0.5) * HALL.d; return [x, over(x, z), z]; }, (u) => seam(u) * 0.98);
};
/** Its edge, which hangs over the sides in scallops. */
const hem = (m: Model, rich: boolean) => {
  const side = (a: V, b: V, n: number) => { for (let i = 0; i < n; i++) { const p = (t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t], l = i / n, r = (i + 1) / n, q: V[] = [p(l, HALL.eave - 1.5), p(r, HALL.eave - 1.5), p(r, HALL.eave + 0.1), p(l, HALL.eave + 0.1)], tip = p((l + r) / 2, HALL.eave - 3); m.at(1).quad(q[0], q[1], q[2], q[3]).tri(q[0], tip, q[1]).at(0.8).quad(q[3], q[2], q[1], q[0]).tri(q[1], tip, q[0]); } };
  const w = HALL.w / 2 + 0.25, d = HALL.d / 2 + 0.25, n = rich ? 34 : 6, k = rich ? 21 : 4;
  side([-w, 0, d], [w, 0, d], n); side([w, 0, -d], [-w, 0, -d], n); side([w, 0, d], [w, 0, -d], k); side([-w, 0, -d], [-w, 0, d], k);
};
const sides = (open: boolean) => (m: Model, rich: boolean) => {
  const w = HALL.w / 2, d = HALL.d / 2, wall = (a: P2, b: P2, n: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t: number, y: number, o: number): V => [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / long) * o, y, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / long) * o];
    if (open) { if (!rich) n = 2; for (let i = 0; i < n; i++) { const l = (i + 0.06) / n, r = (i + 0.94) / n; m.at(0.94).beam(at(l, HALL.eave - 1.2, 0.3), at(r, HALL.eave - 1.2, 0.3), 1.7, 1.5); } return; } // rolled up and tied
    cloth(m, n * (rich ? 5 : 1), rich ? 3 : 1, (u, v) => at(u, HALL.eave * v, rich ? 0.45 * Math.sin(u * n * 5 * 1.9) * (1 - 0.6 * v) : 0), (u, v) => (rich ? 0.9 + 0.1 * Math.sin(u * n * 5 * 1.9) : 0.94) - (v === 0 ? 0.08 : 0));
  };
  const gap = open ? 0 : 7; // the way in, on the south
  if (gap) { wall([-w, d], [-gap, d], 5); wall([gap, d], [w, d], 5); } else wall([-w, d], [w, d], 10);
  wall([w, -d], [-w, -d], 10); wall([w, d], [w, -d], 6); wall([-w, -d], [-w, d], 6);
};
type P2 = readonly [number, number];
const poles = (m: Model, rich: boolean) => {
  for (const x of PEAKS) m.at(1).lathe([[0.75, -0.5], [0.6, HALL.peak - 1], [0.3, HALL.peak + 2.5], [0, HALL.peak + 2.5]], rich ? 9 : 4, undefined, x, 0);
  const post = (x: number, z: number) => m.at(0.95).lathe([[0.42, -0.5], [0.34, HALL.eave], [0, HALL.eave + 0.6]], rich ? 6 : 3, undefined, x, z), w = HALL.w / 2 - 0.6, d = HALL.d / 2 - 0.6;
  for (let i = 0; i <= (rich ? 10 : 4); i++) for (const s of [-1, 1]) post(-w + (2 * w * i) / (rich ? 10 : 4), s * d);
  if (rich) for (let i = 1; i < 6; i++) for (const s of [-1, 1]) post(s * w, -d + (2 * d * i) / 6);
  // Ropes out to the pegs
  if (rich) for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) { const x = -w + (2 * w * i) / 10; m.at(1.25).beam([x, HALL.eave, s * d], [x * 1.05, 0.1, s * (d + 14)], 0.12, 0.12, false).at(0.7).beam([x * 1.05, 1.2, s * (d + 14.6)], [x * 1.05, -0.4, s * (d + 13.8)], 0.3, 0.3); }
};

// ---------- The house in the cleft: one floor, with walls as thin as paper between its posts.
const HOUSE = { w: 46, d: 28, h: 10.5 } as const;
/** How high the paper house's roof hangs over a point. */
const LID = (x: number, z: number) => { const s = Math.min(1, Math.abs(x) / (HOUSE.w / 2 + 4)), t = Math.min(1, Math.abs(z) / (HOUSE.d / 2 + 4)); return HOUSE.h + 0.2 + 7.6 * Math.min((1 - t) ** 1.2, 0.35 + 0.65 * Math.min(1, (1 - s) * 2.6)) * (s === 1 ? 0.25 : 1) + 1.3 * s ** 6 * t ** 3; };
const walls = (m: Model, rich: boolean) => { // the door is in the middle of the front
  const w = HOUSE.w / 2 - 0.3, d = HOUSE.d / 2 - 0.3, up = HOUSE.h + (rich ? 1.35 : 0.7), pane = (x0: number, z0: number, x1: number, z1: number, top: number = up) => m.at(1 + (rich ? 0.05 * (chance(x0 + 90, z0 + 90) - 0.5) : 0)).box(Math.min(x0, x1) - 0.06, 0.6, Math.min(z0, z1) - 0.06, Math.max(x0, x1) + 0.06, top, Math.max(z0, z1) + 0.06);
  // The ends reach up under the roof, as high as it bends there.
  for (const s of [-1, 1]) if (!rich) pane(s * w, -d, s * w, d); else for (let i = 0; i < 14; i++) { const mid = -d + (d * (2 * i + 1)) / 14; pane(s * w, mid - d / 14, s * w, mid + d / 14, LID(s * (w + 0.1), Math.abs(mid) + d / 14) - 0.05); }
  pane(-w, -d, w, -d); pane(-w, d, -4, d); pane(4, d, w, d); m.at(0.12).box(-4, 0.6, d - 0.25, 4, 8.6, d - 0.15, 'b'); m.at(1).box(-4, 8.6, d - 0.06, 4, up, d + 0.06);
};
const frame = (m: Model, rich: boolean) => {
  const w = HOUSE.w / 2, d = HOUSE.d / 2; m.at(0.85).box(-w - 1.6, -1.5, -d - 1.6, w + 1.6, 0.6, d + 3.4);
  for (const s of [-1, 1]) for (let i = 0; i <= 6; i += rich ? 1 : 2) { const x = -w + (HOUSE.w * i) / 6; m.at(1).box(x - 0.35, 0.6, s * d - 0.35, x + 0.35, HOUSE.h, s * d + 0.35); }
  for (const s of [-1, 1]) for (let i = rich ? 1 : 2; i < 4; i += rich ? 1 : 2) { const z = -d + (HOUSE.d * i) / 4; m.at(1).box(s * w - 0.35, 0.6, z - 0.35, s * w + 0.35, HOUSE.h, z + 0.35); }
  if (!rich) return;
  for (const y of [3.4, 6.2, 9]) { for (const s of [-1, 1]) { if (s < 0) m.at(0.95).box(-w, y, -d - 0.14, w, y + 0.2, -d + 0.14); else { m.at(0.95).box(-w, y, d - 0.14, -4, y + 0.2, d + 0.14).box(4, y, d - 0.14, w, y + 0.2, d + 0.14); } m.at(0.95).box(s * w - 0.14, y, -d, s * w + 0.14, y + 0.2, d); } }
  for (let i = 0; i < 24; i++) { const x = -w + (HOUSE.w * (i + 0.5)) / 24; if (Math.abs(x) > 4) m.at(0.95).box(x - 0.1, 0.6, d - 0.12, x + 0.1, HOUSE.h, d + 0.12); m.box(x - 0.1, 0.6, -d - 0.12, x + 0.1, HOUSE.h, -d + 0.12); }
};
const lid = (m: Model, rich: boolean) => { // low, with eaves that turn up a little at their ends
  const w = HOUSE.w / 2 + 4, d = HOUSE.d / 2 + 4, nu = rich ? 16 : 4, nv = rich ? 10 : 4;
  const at = (u: number, v: number): V => { const x = (u * 2 - 1) * w, z = (v * 2 - 1) * d; return [x, LID(x, z), z]; };
  sheet(m, nu, nv, at, (u, v) => (rich ? 0.92 + 0.1 * chance(Math.round(u * 16), Math.round(v * 10)) : 1));
};

export const last: Forms = {
  /** A light that hangs in the air by itself. */
  'light-globe': both([1.3, 1.3, 1.3], (m, rich) => void ball(m, [0, 0.65, 0], [0.65, 0.65, 0.65], rich ? 12 : 5, rich ? 8 : 3)),
  /** `dragon-tube` lies on `dragon-cart`; both at the same point. */
  'dragon-tube': both([8, 2, 1.6], bronze, { stretch: 1.4 }), 'dragon-cart': both([11.4, 4.8, 5.2], cart, { keep: 0.6 }),
  'hall-roof': both([HALL.w, HALL.peak, HALL.d], big), 'hall-hem': both([HALL.w + 0.5, HALL.eave, HALL.d + 0.5], hem, { keep: 1 }),
  'hall-sides': both([HALL.w, HALL.eave, HALL.d], sides(false)), 'hall-sides-up': both([HALL.w, HALL.eave, HALL.d], sides(true)), 'hall-poles': both([HALL.w + 15, HALL.peak + 2.5, HALL.d + 29], poles),
  'paper-walls': both([HOUSE.w, HOUSE.h, HOUSE.d], walls), 'paper-frame': both([HOUSE.w + 3.2, HOUSE.h, HOUSE.d + 5], frame), 'paper-roof': both([HOUSE.w + 8, 18.5, HOUSE.d + 8], lid),
};
