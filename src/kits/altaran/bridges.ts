// Bridges over the canals of Ebou Dar on the west bank, where the streets lie well above the water. Their decks are level with the street,
// so that carts and people go straight over. The Rahad's old humped ones are in canal.ts.
import type { Forms } from '../format';
import { chance, type Model } from '../model';

/** Feet from a canal's bed to the street, and how much of that is water. The same as in layers/settlements/canals.ts. */
export const DEEP = 12, WET = 4;
/** Where an arch starts, a little above the water, and how high the underside of its crown is. */
const SPRING = 4.7, CROWN = 10.5;

/** One arch or more over the water, along x. Each is where its middle is and half as wide as it is open. A pointed arch, and a low one. */
function arches(m: Model, half: number, deep: number, open: readonly (readonly [at: number, half: number])[], n: number, rich: boolean) {
  const D = deep / 2, X = (i: number) => -half + (2 * half * i) / n;
  const under = (x: number): number => { const a = open.find(([at, r]) => Math.abs(x - at) < r); if (!a) return 0; const t = Math.abs(x - a[0]) / a[1]; return SPRING + (CROWN - SPRING) * (0.84 * Math.sqrt(1 - t * t) + 0.16 * (1 - t)); };
  // Every pier's side is a cut of its own, so that it stands upright.
  const cuts = [...new Set([...Array.from({ length: n + 1 }, (_, i) => X(i)), ...open.flatMap(([at, r]) => [at - r, at, at + r])].map((x) => Math.round(x * 100) / 100))].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], mid = (a + b) / 2, dry = under(mid) === 0, ya = dry ? 0 : Math.max(SPRING, under(a)), yb = dry ? 0 : Math.max(SPRING, under(b));
    for (const s of [1, -1]) {
      const [l, r, yl, yr] = s > 0 ? [a, b, ya, yb] : [b, a, yb, ya];
      m.at(rich ? 0.92 + 0.08 * chance(i, s + 3) : 0.95).quad([l, yl, s * D], [r, yr, s * D], [r, DEEP, s * D], [l, DEEP, s * D]);
      if (rich && !dry) { const o = s * (D + 0.25), up = (y: number) => Math.min(DEEP - 0.5, y + 1.3); m.at(1.06).quad([l, yl, o], [r, yr, o], [r, up(yr), o], [l, up(yl), o]).at(1.1).quad([l, up(yl), o], [r, up(yr), o], [r, up(yr), s * D], [l, up(yl), s * D]); }
    }
    if (!dry) m.at(0.5).quad([b, yb, D], [a, ya, D], [a, ya, -D], [b, yb, -D]);
  }
  for (const [at, r] of open) for (const s of [1, -1]) { const x = at + s * r, [p, q] = s > 0 ? [D, -D] : [-D, D]; m.at(0.62).quad([x, 0, p], [x, 0, q], [x, SPRING, q], [x, SPRING, p]); }
  // Piers part the water with a sharp nose.
  for (let k = 1; k < open.length; k++) { const a = open[k - 1][0] + open[k - 1][1], b = open[k][0] - open[k][1], x = (a + b) / 2, top = 7.6; for (const s of [1, -1]) { const [l, r] = s > 0 ? [a, b] : [b, a], z = s * D, tip = s * (D + 2.6); m.at(0.86).quad([l, 0, z], [x, 0, tip], [x, top - 1.4, tip], [l, top, z]).at(0.98).quad([x, 0, tip], [r, 0, z], [r, top, z], [x, top - 1.4, tip]).at(1.05).tri([l, top, z], [x, top - 1.4, tip], [r, top, z]); } }
  for (const s of [1, -1]) { const [p, q] = s > 0 ? [D, -D] : [-D, D]; m.at(0.8).quad([s * half, 0, p], [s * half, 0, q], [s * half, DEEP, q], [s * half, DEEP, p]); }
  // The deck: slabs across it, worn paler in the middle.
  const rows = rich ? Math.round(half / 1.6) : 1, files = rich ? 4 : 1;
  for (let i = 0; i < rows; i++) for (let j = 0; j < files; j++) { const a = -half + (2 * half * i) / rows, b = a + (2 * half) / rows, p = -D + (deep * j) / files, q = p + deep / files; m.at(rich ? 0.9 + 0.1 * chance(i, j + 20) + (j % 3 ? 0.04 : 0) : 0.97).quad([a, DEEP, q], [b, DEEP, q], [b, DEEP, p], [a, DEEP, p]); }
}
const ONE = [[0, 18]] as const, THREE = [[-28, 11.5], [0, 13], [28, 11.5]] as const;

/** A low wall of stone along x with pointed holes in it, and a post with a turnip on top at each end. */
function rail(m: Model, rich: boolean) {
  const H = 3.3, L = 24;
  m.at(1.06).box(-L, H - 0.4, -0.62, L, H, 0.62);
  if (!rich) m.at(0.96).box(-L, -0.4, -0.45, L, H - 0.4, 0.45, 'bt');
  else {
    m.at(0.97).box(-L, -0.4, -0.45, L, 0.7, 0.45, 'b');
    const n = 16, one = (2 * L) / n;
    for (let i = 0; i <= n; i++) { const x = -L + i * one, a = Math.max(-L, x - 0.62), b = Math.min(L, x + 0.62); m.at(0.94 + 0.06 * (i % 2)).box(a, 0.7, -0.4, b, H - 0.4, 0.4, 'bt'); }
    for (let i = 0; i < n; i++) { const a = -L + i * one + 0.62, b = -L + (i + 1) * one - 0.62, c = (a + b) / 2; for (const s of [1, -1]) { const t = (p: [number, number], q: [number, number], r: [number, number]) => (s > 0 ? m.tri([...p, 0.4], [...q, 0.4], [...r, 0.4]) : m.tri([...r, -0.4], [...q, -0.4], [...p, -0.4])); m.at(0.95); t([a, H - 0.4], [a, 1.7], [c, H - 0.4]); t([b, H - 0.4], [c, H - 0.4], [b, 1.7]); } m.at(0.7).quad([a, 1.7, 0.4], [a, 1.7, -0.4], [c, H - 0.4, -0.4], [c, H - 0.4, 0.4]).quad([c, H - 0.4, 0.4], [c, H - 0.4, -0.4], [b, 1.7, -0.4], [b, 1.7, 0.4]); }
  }
}
export const bridges: Forms = {
  /** One low arch over a lesser canal, along x. It stands on the canal's bed, and its deck is level with the street. */
  'canal-bridge': { size: [48, DEEP, 20], stretch: [1.5, 1.1, 3.4], fine: (m) => arches(m, 24, 20, ONE, 24, true), plain: (m) => arches(m, 24, 20, ONE, 8, false) },
  /** Three over a great one. */
  'canal-bridge-three': { size: [96, DEEP, 24], stretch: [1.5, 1.1, 3], fine: (m) => arches(m, 48, 24, THREE, 48, true), plain: (m) => arches(m, 48, 24, THREE, 2, false) },
  'canal-rail': { size: [48, 3.3, 1.25], stretch: [2.5, 1.3, 1.5], fine: (m) => rail(m, true), plain: (m) => rail(m, false) },
  'canal-post': {
    size: [2.2, 6.2, 2.2], stretch: [1.4, 1.4, 1.4],
    fine: (m) => m.at(0.98).box(-0.9, -0.5, -0.9, 0.9, 3.7, 0.9, 'bt').at(1.06).box(-1.1, 3.7, -1.1, 1.1, 4.1, 1.1).at(1).lathe([[0.4, 4.1], [0.45, 4.3], [0.85, 4.8], [0.8, 5.2], [0.4, 5.6], [0.12, 5.9], [0, 6.2]], 10),
    plain: (m) => m.at(0.98).box(-0.95, -0.5, -0.95, 0.95, 4.1, 0.95, 'b').lathe([[0.4, 4.1], [0.85, 4.9], [0, 6.2]], 5),
  },
  /** Steps in the side of a canal, from the street down to the water at their foot. They run along x, and the water is towards +z. */
  'canal-steps': {
    size: [20, DEEP, 5], stretch: [1.3, 1.1, 1.3],
    fine: (m) => { const n = 12; for (let i = 0; i < n; i++) { const a = -10 + (i * 16) / n, y = DEEP - 0.2 - ((i + 1) * (DEEP - 0.2 - 4.6)) / (n + 1); const c = a + 16 / n, next = i < n - 1 ? y - (DEEP - 4.8) / (n + 1) : 4.6; m.at(0.9 + 0.1 * chance(i, 40)).box(a, 0, -2.5, c, y, 2.5, i ? 'bklr' : 'bkr').at(0.75).quad([c, next, 2.5], [c, next, -2.5], [c, y, -2.5], [c, y, 2.5]); } m.at(0.95).box(6, 0, -2.5, 10, 4.6, 2.5, 'bkl'); },
    plain: (m) => { const top = DEEP - 0.3; m.at(0.95).quad([-10, top, 2.5], [6, 4.8, 2.5], [6, 4.8, -2.5], [-10, top, -2.5]).quad([-10, 0, 2.5], [6, 0, 2.5], [6, 4.8, 2.5], [-10, top, 2.5]).box(6, 0, -2.5, 10, 4.7, 2.5, 'bkl').at(0.9).quad([-10, 0, -2.5], [-10, 0, 2.5], [-10, top, 2.5], [-10, top, -2.5]); },
  },
  /** A striped pole in the water to tie a boat to. */
  'mooring-pole': { size: [0.9, 13, 0.9], stretch: [1.5, 1.4, 1.5], fine: (m) => m.at(0.95).lathe([[0.36, 0], [0.34, 5], [0.34, 6.2], [0.33, 7.4], [0.32, 8.6], [0.31, 9.8], [0.3, 11.8], [0.45, 12], [0.4, 12.7], [0, 13]], 8, [0.7, 1.5, 0.75, 1.5, 0.75, 1.1, 1.2, 1.3, 1.3]), plain: (m) => m.at(0.95).lathe([[0.36, 0], [0.32, 12.2], [0, 13]], 5) },
};
