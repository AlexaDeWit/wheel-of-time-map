// Roofs of tile or slate for any culture, in any size: bays for a pitched roof and halves for a hip roof. Each kit says
// what its tiles are like and keeps the parts in its own folder. Feet. Raise.roof() and Raise.hip() put them up.
import { EAVE, SAG, type Form } from './format';
import { chance, type Model, type V } from './model';

/** What a roof is covered with. */
export interface Cover {
  /** How wide one tile is, and how much of its length shows. They are fitted to the roof, so these are about right, and a large roof gets larger ones. */
  wide: number; shows: number;
  /** How high a tile bulges. 0 is flat, like slate or shingle. */
  wave: number;
  /** How thick its lower edge is. */
  lip: number;
  /** Every second course starts half a tile along. */
  bond: boolean;
  /** How much neighbours differ in brightness. */
  mix: number;
}
export const PANTILE: Cover = { wide: 1.55, shows: 2, wave: 0.2, lip: 0.2, bond: false, mix: 0.05 };
export const SLATES: Cover = { wide: 1.45, shows: 1.6, wave: 0, lip: 0.15, bond: true, mix: 0.1 };

/** One slope, seen from outside: `down` runs from its top at `top` to its eaves, `across` is one foot to the right. At a
 *  share t of the way down it reaches from -half(t) to half(t). Returns the point t down, x across and `lift` out of it. */
function slope(m: Model, c: Cover, top: V, down: V, across: V, half: (t: number) => number, salt: number) {
  const run = Math.hypot(...down), n: V = [(across[2] * down[1] - across[1] * down[2]) / run, (across[0] * down[2] - across[2] * down[0]) / run, (across[1] * down[0] - across[0] * down[1]) / run];
  const on = (x: number, t: number, lift: number): V => [0, 1, 2].map((k) => top[k] + down[k] * t + across[k] * x + n[k] * lift) as unknown as V;
  m.at(0.5).quad(on(-half(1), 1, 0), on(half(1), 1, 0), on(half(0), 0, 0), on(-half(0), 0, 0)); // what shows between them
  const courses = Math.max(3, Math.round(run / c.shows)), all = Math.round((2 * half(1)) / c.wide), wide = (2 * half(1)) / all;
  for (let k = 0; k < courses; k++) {
    const a = k / courses, b = (k + 1) / courses, ha = half(a), hb = half(b), band = 1 + 0.06 * Math.sin(k * 0.9 + salt);
    const cut = (x: number, h: number) => Math.min(h, Math.max(-h, x));
    for (let i = c.bond && k % 2 ? -1 : 0; i < all; i++) {
      const x0 = -half(1) + (i + (c.bond && k % 2 ? 0.5 : 0)) * wide, x1 = x0 + wide;
      if (x1 <= -hb + 0.05 || x0 >= hb - 0.05) continue;
      const tone = band + c.mix * (chance(i + salt * 31, k) - 0.5) * 2, l = cut(x0, hb), r = cut(x1, hb), L = cut(x0, ha), R = cut(x1, ha);
      if (c.wave) {
        const mid = x0 + wide * 0.6, p = cut(mid, hb), P = cut(mid, ha), q = (x: number) => c.lip + (x === p && p === mid ? c.wave : 0), up = P === mid ? c.wave : 0;
        m.at(tone).quad(on(l, b, c.lip), on(p, b, q(p)), on(P, a, up), on(L, a, 0)).at(tone * 0.82).quad(on(p, b, q(p)), on(r, b, c.lip), on(R, a, 0), on(P, a, up));
        m.at(0.5).tri(on(l, b, c.lip), on(r, b, c.lip), on(p, b, q(p)));
      } else {
        const z = c.lip + 0.07 * chance(i, k + 60);
        m.at(tone).quad(on(l, b, z), on(r, b, z), on(R, a, 0.02), on(L, a, 0.02)).at(0.5).quad(on(l, b, 0), on(r, b, 0), on(r, b, z), on(l, b, z));
      }
    }
    if (c.wave) m.at(0.5).quad(on(-hb, b, 0), on(hb, b, 0), on(hb, b, c.lip), on(-hb, b, c.lip));
  }
  const e = half(1); // the board under the eaves
  m.at(0.48).quad(on(-e, 0.96, -0.45), on(e, 0.96, -0.45), on(e, 1, 0), on(-e, 1, 0));
}
/** Larger tiles, if a part this big would have too many: a part may hold only so many triangles. */
const fitted = (c: Cover, area: number): Cover => { const k = Math.sqrt(Math.max(1, ((area / (c.wide * c.shows)) * (c.wave ? 5 : 4)) / 1900)); return { ...c, wide: c.wide * k, shows: c.shows * k }; };
/** Ridge tiles from a to b, each lapping the one below. */
function cap(m: Model, a: V, b: V, r: number) {
  const n = Math.min(14, Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2.2))), at = (t: number, up: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) m.at(0.86 + 0.08 * (i % 2)).beam(at(i / n, 0.16), at((i + 1) / n, 0.04), r, r * 1.7, i === 0 || i === n - 1);
}
const under = (m: Model, x: number, y: number, z0: number, z1: number) => m.at(0.5).quad([-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1]);
/** Shuts both ends of a pitched roof where it reaches out past the walls, between its slope and what closes it from below.
 *  The gable itself is the building's: see `gable-wall`. */
export const shutEaves = (m: Model, w: number, h: number, d: number): Model => {
  const z = d / 2 / EAVE, y = h * (1 - 1 / EAVE);
  for (const x of [1, -1]) for (const s of [1, -1]) { const a: V = [(x * w) / 2, 0, (s * d) / 2], b: V = [(x * w) / 2, 0, s * z], c: V = [(x * w) / 2, y, s * z]; m.at(0.6); if (x * s > 0) m.tri(a, b, c); else m.tri(a, c, b); }
  return m;
};
const STRETCH = [1.45, 1.5, 1.5] as const;

/** The underside of two plain slopes, for an end that stands out beyond the gable. */
export const inside = (m: Model, w: number, h: number, d: number): Model => m.at(0.5).quad([w / 2, h, 0], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-w / 2, h, 0]).quad([-w / 2, h, 0], [-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, h, 0]);

/** A bay of pitched roof, and its end piece with a board down the gable's edge. Put them in a kit as `name` and
 *  `name-end`. `size` is the width of a bay, the height and the whole depth over both eaves. */
export function pitched(cover: Cover, [w, h, d]: readonly [number, number, number]): { bay: Form; end: Form } {
  cover = fitted(cover, 2 * w * Math.hypot(h, d / 2));
  const make = (end: boolean) => (m: Model) => {
    shutEaves(under(m, w / 2, 0.02, -d / 2, d / 2), w, h, d);
    for (const s of [1, -1]) {
      slope(m, cover, [0, h, 0], [0, -h, (s * d) / 2], [s, 0, 0], () => w / 2, s + 2);
      if (end) m.at(0.55).beam([w / 2 + 0.2, h + 0.05, 0], [w / 2 + 0.2, -0.15, s * (d / 2 + 0.05)], 0.9, 0.35);
    }
    cap(m, [-w / 2, h + 0.1, 0], [w / 2, h + 0.1, 0], 0.75);
  };
  const plain = (m: Model) => shutEaves(under(m.at(0.93).quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, 0], [-w / 2, h, 0]).quad([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, h, 0], [w / 2, h, 0]), w / 2, 0.02, -d / 2, d / 2), w, h, d);
  return { bay: { size: [w, h, d], stretch: STRETCH, fine: make(false), plain }, end: { size: [w, h, d], stretch: STRETCH, fine: make(true), plain: (m) => { plain(m); inside(m, w, h, d); } } };
}

/** The towns' plain hip roof as shares of its size: where its eaves are, how far they hang, and half its ridge. */
const HIP = { x: 0.56, z: 0.58, y: -0.05, ridge: 0.2 };
/** Half of a hip roof: the slope to the front and the one to the right. Raise.hip() puts two of them back to back, and then
 *  they cover exactly what the towns' plain `hip` covers. Half, because tiles enough for a whole roof are too many for one
 *  part. `size` is that of the whole roof. */
export function hipped(cover: Cover, [w, h, d]: readonly [number, number, number]): Form {
  const ex = HIP.x * w, ey = HIP.y * h, ez = HIP.z * d, rx = HIP.ridge * w;
  cover = fitted(cover, (ex + rx) * Math.hypot(h - ey, ez) + ez * Math.hypot(h - ey, ex - rx));
  return {
    size: [w, h, d], stretch: STRETCH,
    fine: (m) => {
      under(m, ex, ey + 0.02, 0, ez);
      slope(m, cover, [0, h, 0], [0, ey - h, ez], [1, 0, 0], (t) => rx + (ex - rx) * t, 1);
      slope(m, cover, [rx, h, 0], [ex - rx, ey - h, 0], [0, 0, -1], (t) => ez * t, 2);
      for (const s of [1, -1]) cap(m, [s * ex, ey + 0.15, ez], [s * rx, h + 0.15, 0], 0.7);
      cap(m, [0, h + 0.15, 0], [rx, h + 0.15, 0], 0.75);
    },
    plain: (m) => under(m.at(0.93).quad([-ex, ey, ez], [ex, ey, ez], [rx, h, 0], [-rx, h, 0]).tri([ex, ey, ez], [ex, ey, -ez], [rx, h, 0]), ex, ey + 0.02, 0, ez),
  };
}
/** The size to model a pitched roof at, for walls so deep and a roof that rises so much. */
export const pitchedSize = (bay: number, deep: number, rise: number): [number, number, number] => [bay, rise * (1 + SAG), deep * EAVE];
