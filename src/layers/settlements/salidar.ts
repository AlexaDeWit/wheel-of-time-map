// Salidar, laid out by hand, at each of its dates. Feet from the middle of its street, x east and z south.
//
// From The Fires of Heaven 26, 27, 49 and 50 and Lord of Chaos (prologue, 7, 8, 12 to 15, 29, 30, 38, 39 and 44): a large village of
// thatched houses on low hills, built of stones that a river rounded, which one comes on so suddenly out of the forest that the trees are fifty paces from
// the walls. Three old inns are cubes of stone. Thickets still stand among the houses and press against some of them, stumps are left
// before others, and the earth of the streets is newly turned. A tiny stream crosses the edge of the village behind some houses, on a strip
// with the last old trees, and goes on to the Eldar. Behind the largest inn are its yard, its stable, an alley, and a yard
// with a broken wall. Two doors from it a fenced plot of weeds leads to an alley, which ends at Nynaeve and Elayne's window. Logain is kept in a small house
// at the edge. On one corner a fallen house has been cleared away. The old road is a ribbon of ferns, straight as an arrow.
// Before the sisters came, trees stood in the street and inside the walls. How that looked is inferred. Where everything stands is ours.
import kit from '../../kits/altaran-inland';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import { ruin } from '../../kits/ruin';
import { Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import { START } from '../../story/when';
import { choose, houseOf, raised, standing } from './dress';
import { inOrder, seat, way } from './cottages';
import type { Found } from './lone';
import { homeOf, Use, walk, type Builder, type P2 } from './plan';
import { curve } from './stream';

const TAU = Math.PI * 2, Q = Math.PI / 2, DRESS = { kit: 'altaran-inland', quarter: 'village', houses: ['salidar-house'] } as const;
/** The street, from the forest in the east to the last houses in the west. */
export const STREET: P2[] = [[1000, -345], [760, -252], [480, -120], [220, -34], [0, 0], [-240, 12], [-480, 62], [-720, 146], [-880, 232]];
/** The old road goes on from there, in one straight line. */
const ROAD: P2 = [0.925, -0.38];
export const LANES: P2[][] = [
  [[196, -30], [214, -190], [176, -340], [236, -520]], [[-322, 24], [-342, -150], [-300, -322], [-372, -500]], [[214, -236], [60, -318], [-130, -322], [-318, -268]],
  [[-300, 18], [-322, 170], [-306, 300], [-372, 480]], [[402, -88], [434, 60], [416, 196], [478, 380]], [[560, -158], [600, -300], [560, -440]], [[-560, 84], [-610, -60], [-560, -210]], [[420, 130], [590, 90], [742, 130]],
  [[-604, -60], [-470, -120], [-346, -130]], [[-318, 230], [-470, 210], [-600, 260]], [[208, -210], [400, -330], [590, -330]], [[700, -230], [740, -90], [700, 60]], [[52, 4], [66, 112], [190, 128], [300, 96], [416, 104]],
];
/** The stream, along the southern edge. In the drought most of its bed is mud. */
export const STREAM: P2[] = [[1230, 300], [980, 262], [820, 196], [600, 236], [320, 200], [60, 246], [-200, 226], [-430, 300], [-660, 346], [-900, 452], [-1180, 540]];
/** Named buildings: where each stands, which way it looks, and the ground it takes. */
export const TOWER: P2 = [-60, -97];
const NAMED: readonly (readonly [id: string, x: number, z: number, turn: number, w: number, d: number])[] = [
  ['little-tower', ...TOWER, 0, 126, 156], ['salidar-wash-yard', -58, -222, 0.04, 84, 70], ['salidar-old-inn', 322, -4, Math.PI - 0.34, 70, 74], ['salidar-old-inn', -466, 2, 0.19, 70, 74],
  ['salidar-kitchens', -190, 122, Math.PI, 86, 68], ['nynaeves-house-salidar', 96, -192, -Q, 46, 56], ['logains-house-salidar', -806, -28, -0.75, 52, 44],
  ['salidar-stable', 470, -228, 0.44, 66, 80], ['salidar-stable', -712, 62, 0.4, 66, 80],
];
/** Where a fallen house has been cleared away, and novices have their lessons. */
const CLEARED: P2 = [268, -196];

/** A building as the forest had it. Its roof went long ago, and here and there a rafter is left. */
function forsaken(parts: readonly Placed[], seed: number): Placed[] {
  const b = Raise.from(kit.id, kit.parts, common, seed), body = parts.find((p) => p.shape === 'body')!, out: Placed[] = [];
  for (const p of parts) {
    const name = p.shape.slice(p.shape.indexOf(':') + 1);
    if (p.rooms || /^(hitch-post|bench|barrel|firewood|sign|sign-arm|trough|stump|steps)$/.test(name)) continue;
    if (name.startsWith('thatch')) { if (b.rng() < 0.55) out.push({ ...p, shape: p.shape.replace(':thatch', ':bare-roof') as Placed['shape'], mat: 'wood', shade: 0.5 }); continue; }
    if (name.startsWith('door') && b.rng() < 0.5) continue;
    out.push({ ...p, shade: p.shade * 0.72 });
  }
  const top = b.from(body.x, body.up, body.z, body.turn);
  top.put('box', 'wood', 0, body.h, 0, { size: [body.w - 3, 0.3, body.d - 3], seen: 0, shade: 0.2 });
  for (const [k, side] of Object.entries(top.walls(body.w, body.d))) { const long = k === 'front' || k === 'back' ? body.w : body.d; for (let x = 7 - long / 2; x < long / 2 - 4; x += 12) if (b.rng() < 0.6) side.put('creeper', 'leaf', x, 0, 0.4, { size: [12, Math.min(body.h, b.between(12, 30)), undefined], seen: 0, shade: 0.9 }); for (let i = 0; i < 2; i++) side.tree(b.between(-long / 2, long / 2), b.between(5, 11), b.between(24, 44)); }
  return [...out, ...b.parts];
}

/** Ground worn bare, with an edge that nobody drew. */
function trodden(b: Builder, x: number, z: number, turn: number, w: number, d: number): void {
  const c = Math.cos(turn), s = Math.sin(turn), rows = Math.max(3, Math.round(d / 17)), wide = d / rows, at = (u: number, v: number): P2 => [x + u * c - v * s, z + u * s + v * c];
  for (let i = 0; i < rows; i++) { const v = (i + 0.5) * wide - d / 2, end = (): number => w / 2 - wide / 2 + b.between(-9, 4); b.lane([at(-end(), v), at(end(), v)], wide * 1.35, Way.Trodden); }
}

export function* salidar(b: Builder): Generator<void, Found> {
  const { now } = b.set, is = stateOf('salidar', now), wild = is === 'as-drawn', mending = is === 'mending', clear: NonNullable<Found['clear']> = [];
  const line = curve(STREET, 45), away = (r: number): P2 => [STREET[0][0] + r * ROAD[0], STREET[0][1] + r * ROAD[1]], heading = Math.atan2(ROAD[1], ROAD[0]);
  const lay = (pts: P2[], width: number) => { if (!wild) way(b, pts, width); else for (const [x, z, turn] of walk(curve(pts, 45), () => 20)) b.ground.take(x, z, 26, width + 6, turn); };
  lay(STREET, 34);
  for (const l of LANES) lay(l, 15);
  // The stream, with bare mud on both sides.
  if (!wild) b.lane(curve(STREAM, 30), 12, Way.Trodden);
  b.lane(curve(STREAM, 30), wild ? 8 : 6, Way.Water);
  for (const [x, z, turn] of walk(curve(STREAM, 30), () => 20)) b.ground.take(x, z, 26, 26, turn);
  yield;

  for (const [nth, [id, x, z, turn, w, d]] of NAMED.entries()) {
    if (wild) {
      b.ground.take(x, z, w, d, turn);
      if (id === 'salidar-kitchens') continue;
      b.build(id === 'salidar-wash-yard' ? ruin(kit, standing(id, START), 'fallen', nth) : forsaken(standing(id, START), nth + 1), x, z, turn);
      clear.push({ x: x + (id === 'little-tower' ? -34 * Math.sin(turn) : 0), z: z + (id === 'little-tower' ? 34 * Math.cos(turn) : 0), r: id === 'little-tower' ? 42 : 30 });
    } else { seat(b, id, x, z, turn, w, d); trodden(b, x, z, turn, w, d); }
    yield;
  }
  b.ground.take(...CLEARED, 46, 46, 0.1);
  if (!wild) { trodden(b, ...CLEARED, 0.1, 44, 44); const r = Raise.from(kit.id, kit.parts, common, 5); r.put('rubble', 'stone', 15, 0, 15, { size: [14, 3, 10], turn: 0.5 }).put('broken-wall', 'stone', -14, 0, 18, { size: [10, 4.5, undefined] }).put('stone-wall', 'stone', -4, 0, 18, { size: [8, 2.6, undefined] }); b.build(r.parts, ...CLEARED, 0.1); }

  // Houses along the street and its lanes. Between them stand thickets, and the walls of some touch the trees.
  const from = b.parts.length, thickets: P2[] = [], rows: [P2[], number, readonly [number, number], number][] = [[line, 34, [7, 26], 0.1], ...LANES.map((l): [P2[], number, readonly [number, number], number] => [curve(l, 45), 15, [8, 32], 0.14])];
  let built = 0;
  for (const [pts, width, gap, skip] of rows) for (const side of [-1, 1]) {
    yield;
    let w = 0;
    for (const [x0, z0, turn] of walk(pts, () => { w = b.between(28, 43); return w + b.between(...gap); })) {
      const d = b.between(21, 27), off: P2 = [-side * Math.sin(turn), side * Math.cos(turn)], out = width / 2 + d / 2 + b.between(5, 15), x = x0 + off[0] * out, z = z0 + off[1] * out, lot = d + 10;
      const spare = b.rng() < skip, free = !b.set.blocked(x, z) && b.ground.free(x, z, w + 6, lot, turn);
      if (!free) continue;
      b.ground.take(x, z, w + 6, lot, turn);
      if (spare) { thickets.push([x, z]); continue; }
      const storeys = b.rng() < 0.3 ? 2 : 1, tilt = turn + b.between(-0.07, 0.07), front = off[1] * Math.cos(turn) - off[0] * Math.sin(turn) > 0 ? tilt + Math.PI : tilt, had = b.parts.length, late = ++built % 9 === 4 && width < 30;
      homeOf(b, DRESS, choose(b.rng, DRESS, { storeys, w, deep: d }), x, z, front, w, d, storeys, 1);
      const close = b.rng(), seed = Math.floor(b.rng() * 1e9);
      if (wild || (late && mending)) {
        const h = b.homes.pop()!;
        b.parts.length = had;
        if (late && mending) { const r = Raise.from(kit.id, kit.parts, common, seed); r.put('house-frame', 'wood', 0, 0.4, 0, { size: [w, undefined, d], seen: 0, shade: 1.5 }).put('firewood', 'wood', 4, 0, d / 2 + 7); b.build(r.parts, x, z, front); }
        else if (!late) { b.build(ruin(kit, raised(DRESS, houseOf(DRESS, h.house!), { w, deep: h.deep, h: h.h, rise: h.rise, storeys: h.storeys, place: 'alone', body: h.body, roof: h.roof }, seed), close < 0.6 ? 'fallen' : 'buried', seed).map((p) => ({ ...p, shade: p.shade * 0.85 })), x, z, front); clear.push({ x, z, r: w * 0.45 }); }
      }
      if (close < 0.3) thickets.push([x + off[0] * (d / 2 + 9), z + off[1] * (d / 2 + 9)]); // right against the back wall
    }
  }
  yield;
  for (const [x, z] of thickets) for (let i = 0, n = 2 + Math.floor(b.rng() * 3); i < n; i++) b.tree(Use.Field, x + b.between(-13, 13), z + b.between(-7, 7), b.between(13, 22));
  // The last old trees of the village, on a strip by the water too narrow for a house.
  for (const [x, z, turn] of walk(curve(STREAM.slice(3, 8), 30), () => b.between(20, 34))) for (const side of [-1, 1]) if (b.rng() < (side < 0 ? 0.9 : 0.35)) b.tree(Use.Mark, x - side * Math.sin(turn) * 18, z + side * Math.cos(turn) * 18, b.between(26, 40));
  inOrder(b, from, 0.3);
  yield;

  // The old road: ferns in a straight ribbon, and trees no older than it. Before the sisters it ran on as the street.
  const r = Raise.from(kit.id, kit.parts, common, 11), LONG = 2600, ferns = (x: number, z: number, turn: number) => r.apart(x, z, turn).put('fern-bed', 'leaf', 0, 0, 0, { size: [15, r.between(1.7, 2.5), undefined], shade: r.between(1.15, 1.4), seen: 4 });
  for (let d = 20; d < LONG; d += 13.4) { const [x, z] = away(d), side = r.between(-2.2, 2.2); ferns(x - ROAD[1] * side, z + ROAD[0] * side, heading + (r.rng() < 0.5 ? Math.PI : 0)); if (r.rng() < 0.3) { const s = r.pick([-1, 1]) * r.between(9, 16); r.apart(x - ROAD[1] * s, z + ROAD[0] * s).tree(0, 0, r.between(12, 24)); } }
  if (wild) for (const [x, z, turn] of walk(line, () => 16)) { if (r.rng() < 0.75) ferns(x, z, turn); else r.apart(x, z).tree(0, 0, r.between(14, 30)); }
  for (let d = 0; d < LONG; d += 24) { const [x, z] = away(d); clear.push({ x, z, r: 17, grassy: true }); }
  b.build(r.parts, 0, 0, 0);
  if (!wild) {
    for (const s of [-3.2, 3.2]) b.lane([0, 600, 1300, LONG].map((d): P2 => { const [x, z] = away(d); return [x - ROAD[1] * s, z + ROAD[0] * s]; }), 2.2, Way.Trodden); // where horses go now
    // The forest stops fifty paces from the houses, and there is grass up to it.
    const spots: P2[] = [...b.homes.map((h): P2 => [h.x, h.z]), ...NAMED.map(([, x, z]): P2 => [x, z]), ...line, ...LANES.flat()], kept: P2[] = [];
    for (const p of spots) if (kept.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 70)) kept.push(p);
    for (const [x, z] of kept) clear.push({ x, z, r: 165, grassy: true });
    for (const h of b.homes) clear.push({ x: h.x, z: h.z, r: 17 });
    // Nothing grows where people walk.
    for (const [pts, r] of [[line, 18], ...LANES.map((l) => [curve(l, 45), 9])] as [P2[], number][]) for (const [x, z] of walk(pts, () => r)) clear.push({ x, z, r });
    for (const [x, z, turn, w, d] of [...NAMED.map(([, ...at]) => at), [...CLEARED, 0.1, 44, 44] as const]) for (let u = 11 - w / 2; u < w / 2; u += 16) for (let v = 11 - d / 2; v < d / 2; v += 16) clear.push({ x: x + u * Math.cos(turn) - v * Math.sin(turn), z: z + u * Math.sin(turn) + v * Math.cos(turn), r: 12 });
    for (let i = 0; i < 70; i++) { const [x, z] = b.pick(kept), a = b.between(0, TAU), q: P2 = [x + 120 * Math.cos(a), z + 120 * Math.sin(a)]; if (b.ground.free(...q, 10, 10, 0) && !b.set.blocked(...q)) { b.ground.take(...q, 10, 10, 0); const s = Raise.from(kit.id, kit.parts, common, i); s.put('stump', 'wood', 0, 0, 0, { size: [b.between(3.5, 6.5), b.between(1.2, 2.2), b.between(3.5, 6.5)], shade: 1.25 }); b.build(s.parts, ...q, a); } }
  }
  return { stand: wild ? [150, -14] : [26, 8], clear };
}
