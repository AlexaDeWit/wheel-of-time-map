// What hangs on Tarabon's walls and stands round its courts. From the books: double-pointed arches, fanciful iron
// grilles, balconies screened in stone lace, high blind walls, plaster chipped down to board or brick, locked shops.
// How each is put together is ours.
import type { Form, Forms } from '../format';
import { lace } from '../altaran/curves';
import { chance, type Model, type V } from '../model';
import { opening, over, scroll, strip } from './curves';

const both = (size: Form['size'], stretch: Form['stretch'], f: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => f(m, true), plain: (m) => f(m, false) });
const sill = (m: Model, w: number, out: number) => m.at(1.06).slab(-w / 2, 0, 0, w / 2, 0.45, out);

/** A basket of iron bars that bellies out over a sill, with scrolls between them. */
function grille(m: Model, rich: boolean) {
  const W = 3.9, H = 6.6, out = (y: number) => 0.42 + 0.72 * Math.sin(Math.min(1, Math.max(0, (H - y) / H)) ** 1.5 * Math.PI) ** 0.8, n = rich ? 7 : 4, k = rich ? 7 : 3;
  if (!rich) { for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * W; strip(m.at(1), [0, 2.2, 4.4, H].map((y) => [x, y, out(y)] as [number, number, number]), 0.3); } for (const y of [0.1, 2.5, 4.6, 6.5]) m.at(1.15).slab(-W / 2, y, out(y) - 0.1, W / 2, y + 0.16, out(y) + 0.04); return; }
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * W; for (let j = 0; j < k; j++) { const a = (j / k) * H, b = ((j + 1) / k) * H; m.at(1).beam([x, a, out(a)], [x, b, out(b)], 0.13, 0.13, false); } }
  for (const y of [0.1, 2.5, 4.6, 6.5]) { m.at(1.15).beam([-W / 2, y, out(y)], [W / 2, y, out(y)], 0.16, 0.16); for (const s of [-1, 1]) m.beam([s * W / 2, y, 0], [s * W / 2, y, out(y)], 0.16, 0.16, false); }
  const z = (y: number) => out(y) + 0.1;
  for (const s of [-1, 1]) { strip(m.at(1.25), scroll(s * 0.95, 3.55, 0.85, z, 1.5, s > 0 ? Math.PI : 0, s), 0.13); strip(m, scroll(s * 0.95, 1.3, 0.85, z, 1.5, s > 0 ? Math.PI : 0, -s), 0.13); strip(m, scroll(s * 0.6, 5.55, 0.6, z, 1.3, s > 0 ? Math.PI : 0, s, 9), 0.12); }
}
const grate = (m: Model, rich: boolean) => { // the grille over a shop: folded out flat, and locked
  const n = rich ? 11 : 5; for (let i = 0; i < n; i++) m.at(1).slab((i / (n - 1) - 0.5) * 7.8 - 0.08, 0, 0.1, (i / (n - 1) - 0.5) * 7.8 + 0.08, 8.2, 0.3);
  for (const y of [0.2, 2.9, 5.6, 8]) m.at(1.15).slab(-4, y, 0.05, 4, y + 0.22, 0.38);
  if (!rich) return;
  for (let i = 0; i < 5; i++) for (const y of [4.3, 7]) strip(m.at(1.25), scroll((i - 2) * 1.56, y, 0.72, () => 0.42, 1.4, 0, i % 2 ? 1 : -1, 9), 0.12);
  m.at(1.5).slab(-0.45, 2.7, 0.3, 0.45, 3.6, 0.62);
};
/** A balcony closed in by stone worked like lace. y = 0 is the foot of its corbels. */
const balcony = (tall: boolean): Form => {
  const W = 10, D = 3.8, F = 2, H = tall ? 11.6 : 5.6;
  return {
    size: [W, H, D + 0.3], stretch: [1.7, 1.3, 1.3], keep: 0.8,
    fine: (m) => {
      const a = F + 0.5, b = H - (tall ? 1 : 0.4);
      for (const x of [-3.9, -1.3, 1.3, 3.9]) m.at(0.92).slab(x - 0.3, 0, 0, x + 0.3, 0.8, 0.9).slab(x - 0.3, 0.8, 0, x + 0.3, 1.5, 1.9).slab(x - 0.3, 1.5, 0, x + 0.3, F, 3);
      m.at(1.05).box(-W / 2, F, 0, W / 2, a, D + 0.3, 'k').at(0.36).quad([-W / 2, a, 0.08], [W / 2, a, 0.08], [W / 2, b, 0.08], [-W / 2, b, 0.08]);
      for (let i = 0; i < 3; i++) lace(m.at(1.02), (u, v, o) => [u, v, D + o], [-W / 2 + (i * W) / 3 + 0.15, -W / 2 + ((i + 1) * W) / 3 - 0.15], [a, b], tall ? 1.5 : 1.02, undefined, 0.3);
      for (const s of [-1, 1]) lace(m.at(0.96), (u, v, o) => (s < 0 ? [-W / 2 - o, v, u] : [W / 2 + o, v, D - u]), [0, D], [a, b], 1.25, undefined, 0.3);
      for (const x of [-W / 2, -W / 6, W / 6, W / 2]) m.at(1.05).box(x - 0.15, a, D - 0.1, x + 0.15, b, D + 0.2, 'tb');
      if (tall) m.at(1.06).box(-W / 2 - 0.2, b, 0, W / 2 + 0.2, b + 0.5, D + 0.3, 'k').at(0.98).box(-W / 2 + 0.3, b + 0.5, 0, W / 2 - 0.3, H, D - 0.3, 'kb');
      else { m.at(1.06).box(-W / 2 - 0.1, b, D - 0.25, W / 2 + 0.1, H, D + 0.3); for (const s of [-1, 1]) m.box(s * (W / 2) - 0.15, b, 0, s * (W / 2) + 0.15, H, D, 'kf'); }
    },
    plain: (m) => { const a = F + 0.5, b = H - (tall ? 1 : 0.4); m.at(0.9).slab(-4.1, 0.4, 0, 4.1, F, 1.9).at(1.04).box(-W / 2, F, 0, W / 2, a, D + 0.3, 'k').at(0.74).box(-W / 2, a, 0, W / 2, b, D, tall ? 'kbt' : 'kb').at(1.05).box(-W / 2 - 0.1, b, tall ? 0 : D - 0.3, W / 2 + 0.1, H, D + 0.25, 'k'); },
  };
};
/** A patch where the plaster has come off down to the boards. */
const lath = (m: Model) => {
  const row = 0.85; for (let j = 0; j * row < 11; j++) {
    const y = j * row, t = (y + row / 2 - 5.6) / 5.8, h = 4.6 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.2)), a = -h + 1.1 * Math.sin(y * 1.1) + 0.8 * (chance(j, 3) - 0.5), b = h + 1.1 * Math.sin(y * 0.8 + 2) + 0.8 * (chance(j, 4) - 0.5);
    if (b - a < 0.6) continue;
    m.at(0.55).quad([a, y, 0.05], [b, y, 0.05], [b, y + row, 0.05], [a, y + row, 0.05]).at(0.94 + 0.2 * chance(j, 5)).quad([a, y + 0.07, 0.12], [b, y + 0.07, 0.12], [b, y + row - 0.03, 0.12], [a, y + row - 0.03, 0.12]);
  }
};
/** A crack that runs up a wall and forks. */
const crack = (m: Model) => {
  const run = (x: number, y: number, n: number, lean: number, salt: number) => { const pts: V[] = [[x, y, 0.06]]; for (let i = 0; i < n; i++) { x += lean + 1.3 * (chance(i, salt) - 0.5); y += 0.75 + 0.7 * chance(i, salt + 1); pts.push([Math.max(-2.9, Math.min(2.9, x)), Math.min(11.9, y), 0.06]); } for (let i = 1; i < pts.length; i++) strip(m.at(0.45), [pts[i - 1], pts[i]], 0.17 * (1 - (0.7 * i) / pts.length)); return pts; };
  const p = run(-0.4, 0, 10, 0.05, 11); run(p[3][0], p[3][1], 5, 0.4, 21); run(p[6][0], p[6][1], 4, -0.4, 31);
};

export const walls: Forms = {
  /** A tall window under two points, left open inside. Iron goes over it: see `grille`. */
  window: both([4.8, 8.2, 0.7], [1.4, 1.5, 1.3], (m, rich) => { opening(m, 3.4, 5, 2.1, 0.5, 0.45, rich, { y: 0.45 }); sill(m, 4.8, 0.7); if (rich) m.at(0.5).slab(-1.6, 3.4, 0.08, 1.6, 3.56, 0.2).slab(-0.07, 0.45, 0.08, 0.07, 6.2, 0.2); }, 0.35),
  'window-broken': both([4.8, 8.2, 0.7], [1.5, 1.6, 1.4], (m, rich) => { opening(m, 3.4, 5, 2.1, 0.5, 0.4, rich, { y: 0.45 }); sill(m, 4.8, 0.5); }),
  grille: both([4.3, 6.7, 1.3], [1.4, 1.5, 1.3], grille, 0.5),
  /** A small square hole high in a blind wall, for air. */
  vent: both([2.2, 2, 0.35], 1.5, (m, rich) => { m.at(0.96).slab(-1.1, 0, 0, 1.1, 2, 0.12).at(0.2).quad([-0.8, 0.3, 0.16], [0.8, 0.3, 0.16], [0.8, 1.7, 0.16], [-0.8, 1.7, 0.16]); if (rich) for (const x of [-0.4, 0, 0.4]) m.at(0.62).slab(x - 0.07, 0.3, 0.16, x + 0.07, 1.7, 0.3); }),
  /** Planks under two points, with nails and a ring. */
  door: {
    size: [5.6, 9.4, 0.8], stretch: 1.4,
    fine: (m) => { const w = 4, top = over(w, 6.2, 2.1); opening(m, w, 6.2, 2.1, 0.7, 0.6, true); for (let i = 0; i < 8; i++) { const a = -2 + i * 0.5 + 0.03, b = a + 0.44; m.at(0.86 + 0.18 * chance(i, 2)).quad([a, 0, 0.3], [b, 0, 0.3], [b, top(Math.min(1.99, Math.abs(b)) * Math.sign(b)) - 0.05, 0.3], [a, top(Math.max(-1.99, a)) - 0.05, 0.3]); } for (const y of [1, 3.4, 5.8]) { m.at(0.6).slab(-1.95, y, 0.3, 1.95, y + 0.3, 0.38); for (let i = 0; i < 8; i++) m.at(1.3).slab(-1.84 + i * 0.5, y + 0.07, 0.38, -1.68 + i * 0.5, y + 0.23, 0.47); } m.at(0.4).slab(1, 4.2, 0.3, 1.35, 4.9, 0.5); },
    plain: (m) => opening(m, 4, 6.2, 2.1, 0.7, 0.6, false, { dark: 0.78 }),
  },
  /** A wide opening for a shop or a stable, dark inside. */
  opening: both([9.6, 10.4, 0.8], [1.45, 1.35, 1.3], (m, rich) => opening(m, 8, 6.4, 2.8, 0.8, 0.65, rich), 0.5),
  'opening-broken': both([9.6, 10.4, 0.8], [1.5, 1.4, 1.4], (m, rich) => opening(m, 8, 6.4, 2.8, 0.8, 0.5, rich)),
  'shop-grate': both([8.2, 8.3, 0.7], 1.4, grate, 0.4),
  balcony: balcony(true), 'balcony-low': balcony(false),
  lath: { size: [11, 11.2, 0.3], stretch: [1.6, 1.6, 1.5], fine: lath, plain: 'bare', keep: 5 },
  crack: { size: [6, 12, 0.2], stretch: [1.8, 1.8, 1.5], fine: crack, plain: 'bare' },
  /** The low wall on the edge of a flat roof: solid, and rounded on top as plaster is. Its back is towards the roof. */
  parapet: both([12, 3, 1.2], [1.5, 1.6, 1.3], (m, rich) => { m.at(0.97).box(-6, 0, 0.1, 6, rich ? 2.5 : 2.6, 1, 'tb'); if (!rich) { m.at(1.05).box(-6, 2.6, 0.1, 6, 3, 1, 'b'); return; } m.at(1.04).quad([-6, 2.5, 1], [6, 2.5, 1], [6, 2.86, 0.84], [-6, 2.86, 0.84]).quad([-6, 2.86, 0.84], [6, 2.86, 0.84], [6, 3, 0.55], [-6, 3, 0.55]).quad([-6, 3, 0.55], [6, 3, 0.55], [6, 2.86, 0.26], [-6, 2.86, 0.26]).quad([-6, 2.86, 0.26], [6, 2.86, 0.26], [6, 2.5, 0.1], [-6, 2.5, 0.1]); const end = [[1, 0], [1, 2.5], [0.84, 2.86], [0.55, 3], [0.26, 2.86], [0.1, 2.5], [0.1, 0]]; for (const s of [-6, 6]) for (let i = 1; i < end.length - 1; i++) { const p = (k: number): V => [s, end[k][1], end[k][0]]; m.at(0.97); if (s < 0) m.tri(p(0), p(i), p(i + 1)); else m.tri(p(0), p(i + 1), p(i)); } m.at(0.5).slab(-0.35, 0.2, 1, 0.35, 0.75, 1.02).at(0.9).beam([0, 0.3, 0.9], [0, 0.15, 1.2], 0.16, 0.5); }),
  /** A plain raised line at a floor. */
  course: both([14, 0.8, 0.5], [1.5, 1.4, 1.5], (m, rich) => { m.at(1.02).slab(-7, rich ? 0.35 : 0, 0, 7, 0.8, 0.5); if (rich) m.at(0.84).slab(-7, 0, 0, 7, 0.35, 0.26); }),
  /** A kerb round a shaft that lets light down into the house. What lies below it is dark. */
  lightwell: both([11, 2.6, 10], [1.5, 1.3, 1.5], (m, rich) => {
    for (const s of [-1, 1]) { m.at(0.97).box(-5.5, 0, s > 0 ? 4.2 : -5, 5.5, 2.6, s > 0 ? 5 : -4.2, 'b').box(s > 0 ? 4.7 : -5.5, 0, -4.2, s > 0 ? 5.5 : -4.7, 2.6, 4.2, 'bfk'); }
    m.at(0.24).quad([-4.7, 0.3, 4.2], [4.7, 0.3, 4.2], [4.7, 0.3, -4.2], [-4.7, 0.3, -4.2]);
    if (rich) for (let i = 0; i < 4; i++) m.at(0.3 + 0.06 * (i % 2)).quad([-4.7 + i * 2.5, 0.34, 4], [-3 + i * 2.5, 0.34, 4], [-3 + i * 2.5, 0.34, -4], [-4.7 + i * 2.5, 0.34, -4]);
  }),

  /** One floor of a palace: three tall windows under double points between two flat piers, and a cornice. */
  facade: both([24, 18, 1.5], [1.4, 1.25, 1.3], (m, rich) => {
    for (const x of [-7, 0, 7]) opening(m, x ? 3.6 : 4.2, x ? 7.4 : 8.2, 2.6, 0.55, 0.6, rich, { x, y: 2.6, few: 1 });
    m.at(1.04).slab(-12, 16.4, 0, 12, 18, 1.4); if (!rich) { m.at(1).slab(-12, 1.9, 0, 12, 2.6, 0.7); for (const x of [-11.2, 11.2]) m.slab(x - 0.8, 0, 0, x + 0.8, 16.4, 0.8); return; }
    m.at(0.88).slab(-12, 15.7, 0, 12, 16.4, 0.9).at(1).slab(-12, 1.9, 0, 12, 2.6, 0.9); for (const x of [-11.3, 11.3]) m.at(1.03).slab(x - 0.7, 0, 0, x + 0.7, 14.8, 0.8).at(1.06).slab(x - 0.7, 14.8, 0, x + 0.7, 15.7, 1.1);
    for (const x of [-7, 0, 7]) m.at(0.5).slab(x - 0.07, 2.6, 0.08, x + 0.07, 11.3, 0.22).slab(x - 1.7, 7.2, 0.08, x + 1.7, 7.36, 0.22);
    for (let i = 0; i < 16; i++) m.at(0.96).slab(-11.6 + i * 1.5, 15.9, 0.9, -10.9 + i * 1.5, 16.4, 1.25);
  }, 0.8),
  /** A band of small carvings that go right through the wall under a ceiling, and let in light. */
  starlight: both([24, 8, 0.9], [1.4, 1.5, 1.3], (m, rich) => {
    m.at(1.05).slab(-12, 0, 0, 12, 0.7, 0.9).slab(-12, 7.3, 0, 12, 8, 0.9); if (!rich) { m.at(0.72).quad([-12, 0.7, 0.3], [12, 0.7, 0.3], [12, 7.3, 0.3], [-12, 7.3, 0.3]); return; }
    m.at(0.3).quad([-12, 0.7, 0.1], [12, 0.7, 0.1], [12, 7.3, 0.1], [-12, 7.3, 0.1]);
    for (let i = 0; i < 2; i++) lace(m.at(1.02), (u, v, o) => [u, v, 0.35 + o], [-12 + i * 12, i * 12], [0.7, 7.3], 1.65, undefined, 0.34);
    for (let i = 0; i < 4; i++) m.at(1.03).slab(-9 + i * 6 - 0.3, 0.7, 0, -9 + i * 6 + 0.3, 7.3, 0.6);
  }, 0.9),
  /** A ceiling of brass fretwork, seen from below. Its face is at y = 0. */
  fretwork: both([20, 0.4, 20], [1.6, 1.5, 1.6], (m, rich) => { m.at(0.5).quad([-10, 0.3, -10], [10, 0.3, -10], [10, 0.3, 10], [-10, 0.3, 10]); if (rich) lace(m.at(1.15), (u, v, o) => [u, 0.05 + o, v], [-10, 10], [-10, 10], 3.4, undefined, 0.3); else for (let i = 0; i < 5; i++) { const t = -9 + i * 4.5; m.at(1.1).quad([t - 0.5, 0.1, -10], [t + 0.5, 0.1, -10], [t + 0.5, 0.1, 10], [t - 0.5, 0.1, 10]).quad([-10, 0.1, t - 0.5], [10, 0.1, t - 0.5], [10, 0.1, t + 0.5], [-10, 0.1, t + 0.5]); } }, 0.9),

  /** A bay of a high wall round a court, smooth and blind. It stands by itself. */
  'court-wall': both([10, 13, 2], [1.5, 1.4, 1.3], (m, rich) => { m.at(0.97).box(-5, -1, -0.75, 5, 12.1, 0.75, 'bt'); if (!rich) { m.at(1.04).box(-5, 12.1, -0.95, 5, 13, 0.95, 'b'); return; } m.at(0.9).box(-5, -1, -0.95, 5, 1.6, 0.95, 'b').at(1.03).box(-5, 12.1, -1, 5, 12.5, 1).quad([-5, 12.5, 0.8], [5, 12.5, 0.8], [5, 13, 0], [-5, 13, 0]).quad([5, 12.5, -0.8], [-5, 12.5, -0.8], [-5, 13, 0], [5, 13, 0]); }),
  /** A way through that wall under two points. Nothing closes it: hang `gate-leaf` in it. */
  'court-arch': {
    size: [18, 17, 3], stretch: [1.35, 1.35, 1.4], keep: 0.6,
    fine: (m) => gate(m, 7), plain: (m) => gate(m, 2),
  },
  /** Stone fretwork between two rails, at the edge of a terrace. Its foot is at y = 0 and its middle at z = 0. */
  balustrade: both([9, 3.8, 0.9], [1.4, 1.2, 1.3], (m, rich) => {
    m.at(1.02).box(-4.5, 0, -0.35, 4.5, 0.5, 0.35, 'b').at(1.06).box(-4.5, 3.3, -0.42, 4.5, 3.8, 0.42).at(1).box(-4.5, 0, -0.42, -3.9, 3.8, 0.42, 'bt');
    if (!rich) { m.at(0.8).box(-3.9, 0.5, -0.12, 4.5, 3.3, 0.12, 'btlr'); return; }
    for (const s of [-1, 1]) lace(m.at(0.98), (u, v, o) => [s * u + 0.3, v, s * (0.14 + o)], [-4.2, 4.2], [0.5, 3.3], 1.4, undefined, 0.3);
    m.at(0.55).box(-3.9, 0.5, -0.03, 4.5, 0.9, 0.03, 'bt');
  }, 0.5),
  /** A walk behind slim fluted columns, with half an arch each way. It stands 8 ft out from its wall. */
  walk: both([11, 15, 8.6], [1.35, 1.3, 1.25], walk, 0.45),
  /** One slender fluted column. */
  column: both([2.8, 16, 2.8], [1.6, 1.6, 1.6], (m, rich) => {
    m.at(1).box(-1.4, 0, -1.4, 1.4, 0.7, 1.4, 'b'); if (!rich) { m.at(0.97).lathe([[0.85, 0.7], [0.72, 14], [1.3, 15.2]], 8).at(1.03).box(-1.4, 15.2, -1.4, 1.4, 16, 1.4); return; }
    m.lathe([[1.25, 0.7], [1.3, 1], [0.95, 1.5], [0.9, 1.7]], 14, [1, 1.05, 0.85]);
    const n = 20, at = (i: number, r: number, y: number): V => { const a = ((i % n) / n) * Math.PI * 2, k = i % 2 ? r * 0.9 : r; return [k * Math.cos(a), y, k * Math.sin(a)]; };
    for (let i = 0; i < n; i++) m.at(i % 2 ? 1.03 : 0.9).quad(at(i + 1, 0.86, 1.7), at(i, 0.86, 1.7), at(i, 0.72, 13.6), at(i + 1, 0.72, 13.6));
    m.lathe([[0.78, 13.6], [0.95, 13.8], [0.8, 14.05], [1.35, 15.2]], 14, [1.05, 0.88, 0.99]).at(1.05).box(-1.4, 15.2, -1.4, 1.4, 16, 1.4);
  }),
  /** Veins that wind about such a column, a little proud of it. */
  veins: {
    size: [2.8, 16, 2.8], stretch: [1.6, 1.6, 1.6], plain: 'bare', keep: 0.9,
    fine: (m) => { for (let k = 0; k < 5; k++) { const n = 9, p = (i: number, w: number): V => { const t = i / n, y = 1.9 + 11.5 * t, a = k * 1.35 + t * (1.5 + k * 0.35) + 0.25 * Math.sin(i * 2.1 + k) + w, r = 0.9 - 0.13 * t; return [r * Math.cos(a), y, r * Math.sin(a)]; }, w = 0.2 + 0.14 * chance(k, 8); for (let i = 0; i < n; i++) m.at(0.95 + 0.2 * chance(i, k)).quad(p(i, w), p(i, 0), p(i + 1, 0), p(i + 1, w)); } },
  },
  /** A silk curtain half let down between two columns. Its top is at y = 7. */
  curtain: both([9, 7, 0.8], [1.5, 1.6, 1.4], (m, rich) => { const n = rich ? 18 : 4, low = (i: number) => 1.1 * Math.cos((i / n - 0.5) * Math.PI) + (rich ? 0.12 * (i % 2) : 0), z = (i: number) => (rich ? 0.26 * Math.sin(i * 1.9) : 0); for (let i = 0; i < n; i++) { const a = -4.5 + (9 * i) / n, b = a + 9 / n, q: V[] = [[a, low(i), z(i)], [b, low(i + 1), z(i + 1)], [b, 7, z(i + 1) * 0.5], [a, 7, z(i) * 0.5]]; m.at(rich ? 0.9 + 0.2 * ((i * 7) % 3) / 2 : 1).quad(q[0], q[1], q[2], q[3]).quad(q[2], q[1], q[0], q[3]); } m.at(0.7).beam([-4.5, 6.95, 0], [4.5, 6.95, 0], 0.14); }),
};
function gate(m: Model, n: number) {
  const w = 10.6, spring = 9, rise = 3.6, W = 9, H = 16, rich = n > 2, half: [number, number][] = [], a = w / 4;
  for (let i = 0; i <= n; i++) { const t = i / n; half.push([a + a * (1 - t * t), spring + rise * t]); }
  for (let i = 1; i <= n; i++) { const t = 1 - i / n; half.push([a * t * t, spring + rise * (0.42 + 0.58 * t)]); }
  for (const s of [-1, 1]) {
    const q = (f: V, g: V, h: V, k: V) => (s > 0 ? m.quad(f, g, h, k) : m.quad(g, f, k, h));
    m.at(0.97);
    for (const z of [1.3, -1.3]) { const face = (f: V, g: V, h: V, k: V) => (z > 0 ? q(f, g, h, k) : q(g, f, k, h)); face([s * w / 2, -1, z], [s * W, -1, z], [s * W, spring, z], [s * w / 2, spring, z]); face([s * w / 2, spring, z], [s * W, spring, z], [s * W, H, z], [s * w / 2, H, z]); for (let i = 1; i < half.length; i++) face([s * half[i][0], half[i][1], z], [s * half[i - 1][0], half[i - 1][1], z], [s * half[i - 1][0], H, z], [s * half[i][0], H, z]); }
    m.at(0.72); q([s * w / 2, -1, -1.3], [s * w / 2, -1, 1.3], [s * w / 2, spring, 1.3], [s * w / 2, spring, -1.3]);
    for (let i = 1; i < half.length; i++) q([s * half[i - 1][0], half[i - 1][1], -1.3], [s * half[i - 1][0], half[i - 1][1], 1.3], [s * half[i][0], half[i][1], 1.3], [s * half[i][0], half[i][1], -1.3]);
    m.at(0.95); q([s * W, -1, 1.3], [s * W, -1, -1.3], [s * W, H, -1.3], [s * W, H, 1.3]);
    if (rich) for (const z of [1, -1]) for (let i = 1; i < half.length; i++) { // a moulding that follows the two points
      const grow = ([x, y]: [number, number]): [number, number] => [x === 0 ? 0 : x + (x > a ? 0.8 : -0.1), y + 0.85], [b, c, d, e] = [half[i - 1], half[i], grow(half[i]), grow(half[i - 1])], p = (v: [number, number]): V => [s * v[0], v[1], z * 1.5];
      m.at(1.07); if (s * z > 0) m.quad(p(e), p(d), p(c), p(b)); else m.quad(p(d), p(e), p(b), p(c));
    }
    if (rich) m.at(1.02).box(s > 0 ? 5.3 : -6.4, -1, -1.5, s > 0 ? 6.4 : -5.3, spring, 1.5, 'b');
  }
  m.at(1.05).box(-W, H, -1.5, W, 17, 1.5);
}
function walk(m: Model, rich: boolean) {
  const B = 5.5, H = 15, Z = 7.9, K = 6.5, spring = 9.2, rise = 3.2, n = rich ? 4 : 1, w = 2 * B - 1.1, a = w / 4, pts: [number, number][] = [[0.55, spring]]; // from the column to the cusp in the middle of the next arch
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push([B - (a + a * (1 - t * t)), spring + rise * t]); }
  for (let i = 1; i <= n; i++) { const t = 1 - i / n; pts.push([B - a * t * t, spring + rise * (0.42 + 0.58 * t)]); }
  m.at(1.02).box(-B, 0, 0, B, 0.7, Z + 0.4, 'lrk');
  for (const s of [-1, 1]) {
    const q = (f: V, g: V, h: V, k: V) => (s > 0 ? m.quad(f, g, h, k) : m.quad(g, f, k, h)), T = H - 0.9;
    for (let i = 1; i < pts.length; i++) { const [b, c] = [pts[i - 1], pts[i]]; m.at(0.98); q([s * b[0], b[1], Z], [s * c[0], c[1], Z], [s * c[0], T, Z], [s * b[0], T, Z]); m.at(0.7); q([s * b[0], b[1], K], [s * c[0], c[1], K], [s * c[0], c[1], Z], [s * b[0], b[1], Z]); if (rich) { m.at(0.66); q([s * c[0], c[1], K], [s * b[0], b[1], K], [s * b[0], T, K], [s * c[0], T, K]); } }
    m.at(0.98); q([0, spring, Z], [s * 0.55, spring, Z], [s * 0.55, T, Z], [0, T, Z]);
  }
  m.at(0.48).quad([-B, 0.7, 0.07], [B, 0.7, 0.07], [B, H - 0.9, 0.07], [-B, H - 0.9, 0.07]).at(0.44).quad([-B, H - 0.9, 0], [B, H - 0.9, 0], [B, H - 0.9, K], [-B, H - 0.9, K]).at(1.05).box(-B, H - 0.9, 0, B, H, Z + 0.7, 'lrk');
  const c = (Z + K) / 2;
  if (!rich) { m.at(0.98).box(-0.45, 0.7, c - 0.45, 0.45, spring, c + 0.45, 'tb'); return; }
  const f = 16, at = (i: number, y: number): V => { const g = ((i % f) / f) * Math.PI * 2, r = i % 2 ? 0.4 : 0.45; return [r * Math.cos(g), y, c + r * Math.sin(g)]; };
  m.at(1).lathe([[0.8, 0.7], [0.82, 1], [0.5, 1.5]], 10, [1.03, 0.88], 0, c); for (let i = 0; i < f; i++) m.at(i % 2 ? 1.03 : 0.88).quad(at(i + 1, 1.5), at(i, 1.5), at(i, 8), at(i + 1, 8)); m.at(1).lathe([[0.48, 8], [0.62, 8.15], [0.5, 8.35], [0.86, 9.2]], 10, [1.05, 0.88, 1], 0, c);
}
