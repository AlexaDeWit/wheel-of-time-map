// What the books tell of that stands by itself, on the map's own ground: ruins, statues and stones, and houses with no village
// round them. Which and where is in lone-places.ts. What of it comes or goes with the story is in story/changes.ts.
import kit from '../../kits/old-stones';
import { Raise, type Placed } from '../../kits/format';
import { common } from '../../kits/common';
import { allKits } from '../../kits/found';
import { burnt, isStony, SOOT, SOOTY } from '../../kits/burnt';
import { ruin, type Decay } from '../../kits/ruin';
import { BARE, STONE, TURF } from '../../kits/old-stones/stuffs';
import { Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import { alcairDal } from './alcair-dal';
import { digPit } from './dig';
import { floorsOf, onFloor, standing } from './dress';
import { dumaisWells } from './fields-of-battle';
import { greenMansGarden } from './green-mans-garden';
import { LONE } from './lone-places';
import { PERRINS, perrinsCamp } from './perrins-camps';
import { maldenCamp, maldenWater } from './malden';
import { merrilor } from './merrilor';
import { PITCHES, lucasShow } from './show';
import { sistersCamp } from './sisters-camps';
import type { Builder, P2, Street } from './plan';
import { hashText } from './random';
import { hasFallen } from './signal-places';
import { isWaygate, waygate } from './waygates';

const HILL = /:(wild-hill|wild-rim|wild-slope|wild-cliff|terrace-)/;
/** What lies loose follows the ground where it lies. Walls, and all that stands on a hill of their own, keep one foot. */
export function settled(parts: readonly Placed[]): Placed[] {
  const hills = parts.filter((p) => HILL.test(p.shape) && p.w > 40);
  return parts.map((p) => {
    const tree = p.shape.startsWith('tree-'), loose = tree || (Math.max(p.w, p.d) <= 48 && /:(cracked|weeds|wild-(snag|grass|bramble|melt|bent|giant)|statue|pedestal|rubble|stone-block|scrub|barrel|column-(broken|fallen))/.test(p.shape));
    if (p.foot || !loose || p.up > 0.9 || hills.some((h) => Math.hypot((p.x - h.x) / h.w, (p.z - h.z) / h.d) < 0.52)) return p;
    return { ...p, foot: { x: p.x, z: p.z } };
  });
}
/** What a scene has for the gallery only: a river, where the map has one, and the door of a tower that has none until somebody draws it (ToM 53). */
const only = (p: Placed) => p.shape !== 'strip' && !/:wild-door/.test(p.shape);

const ruins = new Set(kit.buildings.map((b) => b.id));
/** Lays the yards, lanes and ditches of a home into the land. As flat sheets, as the gallery has them, they would part from a slope. */
function floors(b: Builder, id: string, x: number, z: number, turn: number, road: boolean) {
  for (const p of floorsOf(id)) {
    if (p.mat.startsWith('leaf') || p.mat.startsWith('stone|') || road && p.shape === 'strip' && p.w > 200) continue; // grass and moss grow anyway, and the road is there
    const long = p.w >= p.d, far = (long ? p.w : p.d) / 2, wide = long ? p.d : p.w, a = p.turn + (long ? 0 : Math.PI / 2), run = Math.max(1, far - wide / 2);
    const to = (k: number): P2 => { const u = p.x + k * run * Math.cos(a), v = p.z + k * run * Math.sin(a), c = Math.cos(turn), s = Math.sin(turn); return [x + u * c - v * s, z + u * s + v * c]; };
    b.lane([to(-1), to(1)], wide, p.mat.startsWith('metal') ? Way.Water : p.mat.startsWith('stone') || p.mat.startsWith('whitestone') ? Way.Paved : wide < 30 ? Way.Dirt : Way.Trodden);
  }
}
/** The point of the nearest road, if one passes. */
function roadBy(b: Builder): P2 | undefined {
  let best: P2 | undefined, least = Infinity;
  for (const { pts } of b.set.arms ?? []) for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, -(ax * dx + az * dz) / (dx * dx + dz * dz || 1))), p: P2 = [ax + t * dx, az + t * dz], d = Math.hypot(...p);
    if (d < least) { least = d; best = p; }
    // Right on the road, the way to its side is square to it.
    if (d < 1) best = [dz / Math.hypot(dx, dz), -dx / Math.hypot(dx, dz)];
  }
  return best;
}
/** At the bottom of a pit, where no tree grows yet. */
const sunk = (parts: readonly Placed[], deep: number) => parts.filter((p) => !p.shape.startsWith('tree-')).map((p) => ({ ...p, up: p.up - deep }));

/** Where somebody lands, and the ground that the wood keeps clear of, if not all of it. */
export interface Found { stand: P2; clear?: { x: number; z: number; r: number; /** Trees keep off it, but not grass and flowers. */ grassy?: boolean }[]; /** Where people walk. */ streets?: Street[]; /** Who has a place of their own there: see Walk in spot.ts. */ posts?: Float32Array<ArrayBuffer> }

/** Trees and low green things don't wait to be near: they are what a clearing looks like from above. */
export function* lone(b: Builder, place: string): Generator<void, Found> {
  const { stands, radius, open, road, left, dig } = LONE[place], clear: Found['clear'] = [], dug = dig && (!dig.after || stateOf(dig.after, b.set.now) === 'gone');
  if (place === 'river-kings') return yield* kings(b);
  if (place === 'dumais-wells') return yield* dumaisWells(b);
  if (place === 'alcair-dal') return yield* alcairDal(b);
  if ((PERRINS as readonly string[]).includes(place)) return yield* perrinsCamp(b, place);
  if (place.startsWith('rebel-') || place === 'salidar-camp') return yield* sistersCamp(b, place);
  if (place === 'malden-camp') return yield* maldenCamp(b);
  if (place === 'malden-windmills') return yield* maldenWater(b);
  if (place === 'field-of-merrilor') return yield* merrilor(b);
  if (place === 'eye-of-the-world') return yield* greenMansGarden(b);
  if (place in PITCHES) return yield* lucasShow(b, place, roadBy(b));
  for (const [k, [id, ...spot]] of stands.entries()) {
    yield;
    let [x, z, turn] = spot;
    const by = road && roadBy(b);
    if (by) { const d = Math.hypot(...by), [u, v] = [by[0] / d, by[1] / d]; x = by[0] - u * road; z = by[1] - v * road; turn = Math.atan2(-u, v); }
    if (open !== undefined && !ruins.has(id)) { // somebody's home
      floors(b, id, x, z, turn, !!road);
      const whole = standing(id, b.set.now).filter((p) => !onFloor(p));
      b.build(settled(hasFallen(place, b.set.now) ? sacked(whole, hashText(place)) : whole), x, z, turn);
      clear.push({ x, z, r: open });
      continue;
    }
    const again = k > 0 && id === stands[0][0];
    if (b.set.blocked(x, z) || again && b.set.roads.some((a) => Math.abs(x * Math.sin(a) - z * Math.cos(a)) < 190 && x * Math.cos(a) + z * Math.sin(a) > 0)) continue; // copies keep off the road
    const parts = settled(left ? wrecked(id, left, hashText(place)) : standing(id, b.set.now).filter(only));
    // One sword. The rest of the ground is like it, without one. Manetheren's Waygate is a place of its own.
    const mine = parts.filter((p) => !(again && p.shape.endsWith(':wild-stone-sword')) && !(place === 'manetheren-city' && p.shape.endsWith(':waygate')));
    b.build(dug && !dig.after ? sunk(mine, dig.deep) : mine, x, z, turn);
    clear.push({ x, z, r: 190 });
  }
  if (isWaygate(place)) { const found = yield* waygate(b, place); return { stand: found.stand, clear: found.clear }; }
  if (dug) {
    yield* digPit(b, dig);
    clear.push({ x: 0, z: 0, r: dig.radius + 90 });
    return { stand: [0, -dig.radius - 40], clear };
  }
  if (open) { const { x, z, r } = clear[0]; return { stand: [x, z + r], clear }; }
  return { stand: [0, Math.min(radius * 0.8, 320)], ...(stands.length > 1 && { clear }) }; // the wood goes on between them
}

/** A building that its kit shows whole, as it is after many years with nobody in it. */
export function wrecked(id: string, left: Decay, seed: number): Placed[] {
  const of = allKits.find((k) => k.buildings.some((b) => b.id === id))!;
  return ruin(of, standing(id).filter(only), left, seed).map((p) => ({ ...p, shade: p.shade * 0.72 })); // and darker, for the rain of all those years
}

/** A signal tower that the Trollocs have taken: its houses are burned, and the shaft stands black and empty, without its mirror. */
function sacked(parts: readonly Placed[], seed: number): Placed[] {
  const shaft = (p: Placed) => Math.hypot(p.x, p.z) < 23, holes = /door|arrowslit/, loose = /mirror|kettle|lamp|lantern|stair/;
  return [...burnt(parts.filter((p) => !shaft(p)), seed, 0.45), ...parts.filter((p) => shaft(p) && !loose.test(p.shape) && (isStony(p.mat) || holes.test(p.shape))).map((p) => (/door/.test(p.shape) ? { ...p, mat: SOOT, shade: 0.05 } : { ...p, shade: p.shade * SOOTY }))];
}

/** The carved rulers, side by side along both banks, all looking over the water. Those upriver are the older and the more worn. */
function* kings(b: Builder): Generator<void, Found> {
  const wet = (x: number, z: number) => b.set.blocked(x, z), FAR = 1600;
  /** Feet from a point in the river to the land, in one direction. */
  const bank = (x: number, z: number, a: number) => { let d = 0; while (d < FAR && wet(x + d * Math.cos(a), z + d * Math.sin(a))) d += 12; return d; };
  let mid: P2 = [0, 0];
  for (let i = 0; i < 900 && !wet(...mid); i++) mid = [5 * i * Math.cos(i * 0.5) * 0.4, 5 * i * Math.sin(i * 0.5) * 0.4];
  // Straight across is where it is narrowest.
  let across = 0, least = Infinity;
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI, w = bank(...mid, a) + bank(...mid, a + Math.PI); if (w < least) { least = w; across = a; } }
  let down = across + Math.PI / 2;
  if (Math.sin(down) < 0) down += Math.PI; // the river runs to the south
  const pace = 78, n = Math.round(3000 / pace / 2), seen: P2[] = [], clear: Found['clear'] = [];
  for (const way of [1, -1]) {
    let [x, z] = mid, a = down;
    for (let i = way > 0 ? 0 : 1; i <= n; i++) {
      yield;
      if (i) { x += way * pace * Math.cos(a); z += way * pace * Math.sin(a); }
      const l = bank(x, z, a - Math.PI / 2), r = bank(x, z, a + Math.PI / 2), off = (r - l) / 2, to: P2 = [x - off * Math.sin(a), z + off * Math.cos(a)];
      if (l >= FAR || r >= FAR || l + r < 24) continue;
      if (i) { const now = Math.atan2(way * (to[1] - (z - way * pace * Math.sin(a))), way * (to[0] - (x - way * pace * Math.cos(a)))); a += Math.max(-0.12, Math.min(0.12, Math.atan2(Math.sin(now - a), Math.cos(now - a)) * 0.3)); }
      const half = (l + r) / 2 + 26, age = (way * i + n) / (2 * n);
      [x, z] = to;
      for (const side of [-1, 1]) { const px = x - side * half * Math.sin(a), pz = z + side * half * Math.cos(a); ruler(b, px, pz, a + (side > 0 ? Math.PI : 0), age, i * 2 + (side > 0 ? 1 : 0)); if (i % 2 === 0) clear.push({ x: x - side * (half + 170) * Math.sin(a), z: z + side * (half + 170) * Math.cos(a), r: 220 }); }
      seen.push([x, z]);
    }
  }
  return { stand: seen[0] ?? [0, 0], clear };
}
/** One of them, in its piece of the bluff, with its back to the land. */
function ruler(b: Builder, x: number, z: number, turn: number, age: number, k: number) {
  const r = Raise.from(kit.id, kit.parts, common, k * 31 + Math.round(age * 1000)), worn = age < 0.34 ? 'worn' : age < 0.6 && r.rng() < 0.6 ? 'b' : '', shade = r.between(0.6, 0.68), [w, h, d] = r.sizeOf('wild-head-king');
  r.put('wild-cliff', BARE, 0, -14, -19, { size: [98, 138, 46], seen: 0, shade: 0.86 }).put('box', BARE, 0, -12, 0, { size: [44, 15, 30], seen: 0, shade: 0.8 }).put(worn ? `wild-robe-${worn}` : 'wild-robe', STONE, 0, 3, 0, { seen: 0, shade });
  r.put(worn === 'worn' ? 'wild-head-worn' : r.rng() < 0.5 ? 'wild-head-queen-river' : 'wild-head-king', STONE, 0, 86.5, 1, { size: [w * 1.35, h * 1.35, d * 1.35], seen: 0, shade });
  // The bluff falls away to the land behind it.
  r.put('wild-slope', TURF, 0, -14, -28 - 150, { size: [88, 130, r.between(270, 330)], seen: 0, shade: 1.2 });
  for (const u of [-22, 20]) r.tree(u, -30 - r.between(0, 8), r.between(24, 42), { y: 122 });
  b.build(r.parts, x, z, turn);
}
