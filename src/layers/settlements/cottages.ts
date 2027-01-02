// Cottages along a lane, for the villages of the Two Rivers that are laid out by hand: each stands at the front of its own hedged
// or walled plot, with a garden and perhaps a shed behind. emonds-field.ts tells what that was learned from.
import { standing, choose, type Dress } from './dress';
import { EARTH, GRASS, REEDS, THATCH, type Mat } from './kits';
import { armOf, homeOf, Use, walk, type Builder, type P2 } from './plan';
import { curve } from './stream';
import { Way } from '../../core/ways';

const Q = Math.PI / 2, KITCHEN: readonly Mat[] = [GRASS, EARTH, REEDS];

/** Details come in order: crops first, then trees, then the things in the yards. */
export function inOrder(b: Builder, from: number, order: number): void {
  for (let i = from, last = 0; i < b.parts.length; i++) {
    const p = b.parts[i], q = b.parts[i - 1];
    if (p.use !== Use.Field || p.order) continue;
    p.order = last = last && q && q.x === p.x && q.z === p.z ? last : order + 0.1 * b.rng();
  }
}
/** A hedge, a low stone wall or a paling between two points. */
export function hedge(b: Builder, [ax, az]: P2, [bx, bz]: P2, mat: Mat): void {
  b.add('block', mat, Use.Field, (ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), Math.hypot(bx - ax, bz - az), mat === 'leaf' ? 5.5 : 3.6, mat === 'leaf' ? 4 : 1.4, 0, 0.9);
}
/** A lane along a smooth line, and the ground it takes. */
export function way(b: Builder, pts: P2[], width: number): void {
  const line = curve(pts, 45);
  b.lane(line, width);
  for (const [x, z, turn] of walk(line, () => 20)) b.ground.take(x, z, 26, width + 6, turn);
}
/** A pond along a line, `wide` feet across, with a bare bank round it. */
export function pond(b: Builder, pts: P2[], wide: number, bank: number): void { for (const [width, way] of [[wide + bank * 2, Way.Trodden], [wide, Way.Water]] as const) b.lanes.push({ pts, width, way }); }
/** The road that leaves nearest to a heading, from `from` to `to` feet out, as the map draws it. */
export function road(b: Builder, want: number, from: number, to: number): P2[] {
  const a = b.set.roads.filter((r) => Math.cos(r - want) > 0.5).sort((p, q) => Math.cos(q - want) - Math.cos(p - want))[0] ?? want, arm = armOf(b.set, a);
  const all: P2[] = arm ? arm.flatMap((q, i): P2[] => { const p = arm[i - 1]; if (!p) return [q]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 40); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n]); }) : Array.from({ length: 80 }, (_, i) => [i * 40 * Math.cos(a), i * 40 * Math.sin(a)]);
  return all.filter(([x, z]) => { const r = Math.hypot(x, z); return r >= from && r <= to; });
}

export interface Row { /** Least and most feet between two houses. */ gap: readonly [number, number]; /** The share of places left empty. */ skip?: number; /** How wide the lane is. */ width?: number; /** Feet of garden, as deep as there is room for. */ deep?: readonly number[]; /** How often a house has an upper floor. */ tall?: number; /** Where no house may stand. */ not?(x: number, z: number): boolean }
/** Houses on one side of a lane (-1, 1) or both, their fronts to it. */
export function cottages(b: Builder, dress: Dress, pts: P2[], sides: readonly number[], { gap, skip = 0.1, width = 14, deep = [90, 66, 44, 26], tall = 0.4, not }: Row): void {
  const { ground } = b, use = Use.Field, from = b.parts.length;
  for (const side of sides) {
    let w = 0;
    for (const [x0, z0, turn] of walk(curve(pts, 60), () => { w = b.between(28, 46); return w + b.between(...gap); })) {
      const d = b.between(20, 25), away: P2 = [-side * Math.sin(turn), side * Math.cos(turn)], out = width / 2 + d / 2 + b.between(7, 18), x = x0 + away[0] * out, z = z0 + away[1] * out;
      if (b.rng() < skip || b.set.blocked(x, z) || not?.(x, z) || !ground.free(x, z, w + 6, d + 6, turn)) continue;
      ground.take(x, z, w + 6, d + 6, turn);
      const storeys = b.rng() < tall ? 2 : 1, tilt = turn + b.between(-0.06, 0.06);
      homeOf(b, dress, choose(b.rng, dress, { storeys, w, deep: d }), x, z, away[1] * Math.cos(turn) - away[0] * Math.sin(turn) > 0 ? tilt + Math.PI : tilt, w, d, storeys, 1);
      const far = deep.find((v) => ground.free(x + away[0] * (d / 2 + 5 + v / 2), z + away[1] * (d / 2 + 5 + v / 2), w + 8, v, turn));
      if (!far) continue;
      const m = d / 2 + 5 + far / 2, px = x + away[0] * m, pz = z + away[1] * m, half = (w + 10) / 2, c = Math.cos(turn), s = Math.sin(turn);
      const at = (u: number, v: number): P2 => [px + u * c + v * away[0], pz + u * s + v * away[1]];
      ground.take(px, pz, w + 12, far + 4, turn);
      const bed = Math.min(w * 0.7, far * 0.6), [bx, bz] = at(b.between(-4, 4), far * 0.06);
      b.add('field', b.pick(KITCHEN), use, bx, bz, b.rng() < 0.5 ? turn : turn + Q, bed, 1.6, bed, 0.4, b.between(0.85, 1.1));
      const fence: Mat = b.rng() < 0.45 ? 'leaf' : b.rng() < 0.65 ? 'stone' : 'wood';
      hedge(b, at(-half, -far / 2 - 5), at(-half, far / 2), fence); hedge(b, at(half, -far / 2 - 5), at(half, far / 2), fence); hedge(b, at(-half, far / 2), at(half, far / 2), fence);
      const shed = far > 40 && b.rng() < 0.45;
      if (shed) { const [ex, ez] = at(half * 0.4, far / 2 - 9); b.add('body', 'wood', Use.House, ex, ez, turn, 17, 8, 12, 0, 0.85); b.add('gable', THATCH, Use.House, ex, ez, turn, 18, 8, 13, 8); }
      if (far > 30 && b.rng() < 0.7) { const [ex, ez] = at(b.between(-half + 6, shed ? -3 : half - 6), far / 2 - b.between(7, Math.min(24, far / 2))); b.tree(use, ex, ez, b.between(14, 22), 'fruit'); }
      if (b.rng() < 0.3) { const [ex, ez] = at(half * 0.7, -far / 2 + 3); b.add('block', 'wood', use, ex, ez, turn, 8, 4, 3, 0, 0.75); } // firewood
    }
  }
  inOrder(b, from, 0.55);
}
/** Houses with a yard behind in place of a garden, for the smith and the others who need one. trades.ts says who takes which. */
export function workshops(b: Builder, dress: Dress, pts: P2[], side: number, many: number, width = 24): void {
  const YARD = 26;
  let left = many, skip = 0;
  for (const [x0, z0, turn] of walk(curve(pts, 60), () => 20)) {
    if (!left) break;
    if (skip-- > 0) continue;
    const w = b.between(32, 40), house = choose(b.rng, dress, { storeys: 1, w, deep: 24 }), d = Math.min(house.deep[1], 32) + YARD, // homeOf makes the house as deep as its kind goes on a plot like this
       out = width / 2 + d / 2 + 8, x = x0 - side * Math.sin(turn) * out, z = z0 + side * Math.cos(turn) * out;
    if (b.set.blocked(x, z) || !b.ground.free(x, z, w + 10, d + 8, turn)) continue;
    b.ground.take(x, z, w + 10, d + 8, turn);
    homeOf(b, dress, house, x, z, side > 0 ? turn + Math.PI : turn, w, d, 1, 1);
    left--; skip = 5;
  }
}
/** Trees here and there where there is room. */
export function scattered(b: Builder, many: number, spot: () => P2, size: readonly [number, number]): void {
  const from = b.parts.length;
  for (let i = 0; i < many; i++) { const [x, z] = spot(); if (b.set.blocked(x, z) || !b.ground.free(x, z, 24, 24, 0)) continue; b.ground.take(x, z, 24, 24, 0); b.tree(Use.Field, x, z, b.between(...size)); }
  inOrder(b, from, 0.3);
}
/** A named building on its own ground. */
export function seat(b: Builder, id: string, x: number, z: number, turn: number, w: number, d: number): void { b.build(standing(id, b.set.now), x, z, turn); b.ground.take(x, z, w, d, turn); }
