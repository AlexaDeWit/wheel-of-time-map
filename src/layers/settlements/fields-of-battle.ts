// Dumai's Wells. Feet from the middle of the copse, x east and z south.
//
// From Lord of Chaos 55 and A Crown of Swords 1 to 3: three wells in a small copse just off the road, in a plain of long low
// ridges. In the battle the wagons stand in a ring round the trees, and rings of earth and fire have rolled outward from them. The
// next day the wagons that can still roll are on a hilltop, with the wells less than a mile to the north. Nineteen from the Two
// Rivers lie on a low, broad hill on the east side, Mayeners and Cairhienin on the next slope, and about a thousand Aiel in the face of the
// ridge to the west, upright. The hills are in world/hills.json. Every distance that the books leave out is ours.
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { place } from '../../kits/beasts/herd';
import { lay } from '../../kits/travelers/build';
import { ASH } from '../../kits/travelers/stuffs';
import war from '../../kits/war';
import { DRY, LOAM } from '../../kits/war/parts';
import { camp, copse, dropped, laager, RING } from '../../kits/war/scenes';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { off, type Builder } from './plan';

const TAU = Math.PI * 2;
/** Feet out to where the earth was torn: a little over two hundred paces from the wagons. The book has one ring more
 *  beyond that, and is silent on how far, so it is left out. */
export const TORN = RING + 620;
/** Hilltops, as in world/hills.json, which counts from the road: 700 feet west and 560 south of here. */
export const CAMP: P2 = [-200, 4200], EAST: P2 = [1250, 4000], NEXT: P2 = [3300, 4300], WEST: readonly P2[] = [[-2300, 3300], [-2450, 4200], [-2300, 5100]];

const raise = (seed: number) => Raise.from(war.id, war.parts, common, seed);

export function* dumaisWells(b: Builder): Generator<void, Found> {
  const is = stateOf('dumais-wells', b.set.now), fought = is !== 'as-drawn', after = is === 'graves' || is === 'left', put = (r: Raise) => b.build(r.parts, 0, 0, 0);
  const wells = raise(11);
  copse(wells, fought);
  if (fought) laager(wells, after ? 'after' : 'battle');
  put(wells);
  clumps(b);
  yield;
  if (fought) { torn(b, after); yield; }
  if (after) { yield* graves(b); }
  if (is === 'graves') { const up = raise(5); camp(up); b.build(up.parts, ...CAMP, 0); b.lane([[CAMP[0] - 20, CAMP[1]], [CAMP[0] + 20, CAMP[1]]], 120, Way.Trodden); yield; }
  if (after) ravens(b);
  // The same on every day: the plain is open here, and the wood keeps to the land round about.
  const clear = [{ x: 0, z: 0, r: TORN + 30 }, { x: CAMP[0], z: CAMP[1], r: 260 }, { x: EAST[0], z: EAST[1], r: 120 }, { x: NEXT[0] - 200, z: NEXT[1], r: 260 }, ...WEST.map(([x, z]) => ({ x: x + 330, z, r: 300 }))];
  return { stand: [0, 46], clear };
}

/** Trees in clumps here and there over the plain, clear of everything that happens on it at any date. */
function clumps(b: Builder) {
  const r = raise(3), busy: readonly (readonly [number, number, number])[] = [[0, 0, TORN + 260], [...CAMP, 420], [...EAST, 330], [NEXT[0] - 220, NEXT[1], 480], ...WEST.map(([x, z]) => [x + 330, z, 480] as const)];
  for (let left = 30, tries = 0; left > 0 && tries < 400; tries++) {
    const a = r.between(0, TAU), d = 5600 * Math.sqrt(r.rng()), x = d * Math.cos(a), z = d * Math.sin(a);
    if (busy.some(([u, v, room]) => Math.hypot(x - u, z - v) < room) || onRoad(b, x, z, 170)) continue;
    left--;
    for (let i = Math.round(r.between(3, 11)); i > 0; i--) { const t = r.between(0, TAU), q = r.between(12, 95); r.apart(x + q * Math.cos(t), z + q * Math.sin(t)).tree(0, 0, r.between(24, 44)); }
  }
  b.build(r.parts, 0, 0, 0);
}

/** Nothing lies on the road, which carts go on using. */
const onRoad = (b: Builder, x: number, z: number, room: number) => (b.set.arms ?? []).some(({ pts }) => pts.some((p, i) => i > 0 && off(x, z, pts[i - 1], p) < room));

/** The ground between the wagons and the farthest ring: bare earth, and banks of it where each ring broke. */
function torn(b: Builder, dry: boolean) {
  const r = raise(23), earth = dry ? DRY : LOAM;
  for (const [far, many] of [[RING + 150, 90], [RING + 300, 130], [RING + 450, 150], [RING + 600, 130], [RING + 340, 170]] as const) for (let i = 0; i < many; i++) { // small patches, thickest where a ring broke
    const spread = far === RING + 340 ? 300 : 52, a = r.between(0, TAU), d = far + r.between(-spread, spread), lie = a + Math.PI / 2 + r.between(-0.7, 0.7), half = r.between(3, 26), x = d * Math.cos(a), z = d * Math.sin(a);
    b.lane([[x - half * Math.cos(lie), z - half * Math.sin(lie)], [x + half * Math.cos(lie), z + half * Math.sin(lie)]], r.between(9, 46), Way.Trodden);
  }
  for (const [far, many] of [[RING + 150, 26], [RING + 300, 40], [RING + 450, 50], [RING + 600, 48]] as const) for (let i = 0; i < many; i++) {
    if (r.rng() < 0.16) continue;
    const a = ((i + r.between(-0.3, 0.3)) / many) * TAU, d = far + r.between(-26, 26), k = r.between(0.8, 1.55);
    if (onRoad(b, d * Math.cos(a), d * Math.sin(a), 38)) continue;
    lay(r.apart(d * Math.cos(a), d * Math.sin(a), a - Math.PI / 2 + r.between(-0.25, 0.25)), 'earth-bank', earth, 0, 0, 0, { size: [24 * k, 3.2 * r.between(0.8, 1.7), 9 * r.between(0.85, 1.3)], shade: r.between(0.85, 1.15), seen: 0 });
  }
  for (let i = 0; i < 110; i++) { const a = r.between(0, TAU), d = r.between(RING + 30, TORN); if (!onRoad(b, d * Math.cos(a), d * Math.sin(a), 24)) lay(r.apart(d * Math.cos(a), d * Math.sin(a), a), 'earth-clods', earth, 0, 0, 0, { shade: r.between(0.85, 1.2), seen: 2 }); }
  for (let i = 0; i < 46; i++) { const a = r.between(0, TAU), d = RING + 24 + 560 * r.rng() ** 1.6; lay(r.apart(d * Math.cos(a), d * Math.sin(a), r.between(-0.2, 0.2)), 'arrows-shot', ASH, 0, 0, 0, { seen: 1 }); }
  if (dry) for (let i = 0; i < 70; i++) { const a = r.between(0, TAU), d = r.between(RING + 60, TORN + 500); if (!onRoad(b, d * Math.cos(a), d * Math.sin(a), 22)) dropped(r.apart(d * Math.cos(a), d * Math.sin(a)), 0, 0); }
  b.build(r.parts, 0, 0, 0);
}

/** `many` graves in rows, feet to the east, round a point. */
function rows(r: Raise, x: number, z: number, many: number, along: number) { for (let i = 0; i < many; i++) lay(r.apart(x + Math.floor(i / along) * 12, z + ((i % along) - (along - 1) / 2) * 7, r.between(-0.06, 0.06)), 'earth-grave', LOAM, 0, 0, 0, { shade: r.between(0.9, 1.15), seen: 0 }); }
function* graves(b: Builder): Generator<void> {
  const r = raise(31);
  rows(r, 36, -4, 3, 3); rows(r, 50, -2, 6, 6); // three sisters and six Warders, in the clearing by the wells
  rows(r, EAST[0] - 6, EAST[1], 19, 10);
  rows(r, NEXT[0] - 330, NEXT[1] - 70, 96, 12); rows(r, NEXT[0] - 330, NEXT[1] + 60, 144, 16);
  b.build(r.parts, 0, 0, 0);
  for (const [x, z] of [[NEXT[0] - 285, NEXT[1] - 70], [NEXT[0] - 280, NEXT[1] + 60], [EAST[0], EAST[1]]] as const) b.lane([[x, z - 24], [x, z + 24]], 90, Way.Dirt);
  yield;
  for (const [k, [x, z]] of WEST.entries()) { // on the side that looks east
    const up = raise(41 + k);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 24; j++) lay(up.apart(x + 225 + i * 15 + up.between(-3, 3), z + (j - 11.5) * 15 + up.between(-3, 3)), 'earth-shaft', LOAM, 0, 0, 0, { shade: up.between(0.88, 1.2), seen: 0 });
    b.build(up.parts, 0, 0, 0);
    b.lane([[x + 325, z - 110], [x + 325, z + 110]], 216, Way.Trodden);
    yield;
  }
}

/** Ravens and vultures, which came in tens of thousands for the Shaido whom nobody could bury. Here are some of the birds, and nothing of what
 *  they came for. That they stay when everyone has left is inferred. */
function ravens(b: Builder) {
  const r = raise(53);
  for (let i = 0; i < 380; i++) {
    const a = r.between(0, TAU), d = r.between(RING + 20, TORN + 700), flies = i % 9 === 0, at = r.apart(d * Math.cos(a), d * Math.sin(a));
    place(at, i % 12 === 5 ? 'vulture' : 'raven', 0, 0, { pose: flies ? r.pick(['fly', 'glide']) : r.rng() < 0.6 ? 'peck' : '', y: flies ? r.between(14, 90) : 0, turn: r.between(0, TAU) });
  }
  b.build(r.parts, 0, 0, 0);
}
