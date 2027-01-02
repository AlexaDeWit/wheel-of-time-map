// Where Shienar's farmers live. The books disagree on farms: see the first lines of `farm`.
import { CROPS, GROUND as YARD, THATCH, type Mat } from '../../layers/settlements/kits';
import type { Building, Plot, Raise } from '../format';
import { hoardings, lamp, lowEaves, stones } from '../borderland/build';
import { flag, IRON } from './forts';
import { house } from './houses';

const SHINGLE: Mat = 'wood';
const plot = (w: number, deep: number, rise: number, body: Mat = 'stone'): Plot => ({ w, deep, h: 9.5, rise, body, roof: SHINGLE, storeys: 1, place: 'alone' });

/** A barn like the houses, all roof, with a wagon door in each end. */
function barn(b: Raise, w: number, deep: number, rise: number) {
  const h = 11, shade = b.between(0.95, 1.1), sides = b.walls(w, deep), R = { w, deep, h, rise };
  b.put('block', 'wood', 0, 0, 0, { size: [w, h, deep], seen: 0 }).roof('shingles', SHINGLE, { w, deep, rise, up: h, shade }).gables('wood', { w, deep, rise, up: h });
  lowEaves(sides, R, SHINGLE, 4, { shade });
  for (const k of ['left', 'right'] as const) {
    sides[k].put('door-wagon', 'wood', 0, 0, 0.1, { size: [12, 12, undefined], shade: 1.15 }).put('door-wagon', 'wood', 0, h + rise * 0.32, 0.05, { size: [7.5, 7.5, 0.6], shade: 1.1 });
    for (const x of [-1, 1]) sides[k].put('window-shuttered', 'wood', x * deep * 0.34, 4, 0.05);
  }
}
/** A wall between two points on the ground, seen from outside with its first end on the left. Stone, twice a man's height, and
 *  stakes along its top. */
function between(b: Raise, [x0, z0]: At, [x1, z1]: At, high = 11) {
  const long = Math.hypot(x1 - x0, z1 - z0), wall = b.from((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z1 - z0, x1 - x0));
  wall.put('block', 'stone', 0, 0, -1.6, { size: [long + 1.5, high, 3.2], seen: 0 });
  stones(wall, 'stone', long, high);
  wall.bays('stakes', 'wood', long, high - 1, { z: -1.6, size: [undefined, 7.2, undefined], shade: 0.95, seen: 6 });
  return wall;
}
type At = readonly [x: number, z: number];

export const farm: Building = {
  id: 'shienar-farm', name: 'Farms behind a wall', place: 'shienar-farm', ground: [290, 270], sign: null,
  says: [
    { what: 'One book says that nobody in the Borderlands farms alone, for a lone farm does not last. Others show farms in Shienar apart from any village, one of them by the road near Fal Dara.', basis: 'book', src: [{ book: 'NS', ch: 21 }, { book: 'EotW', ch: 46 }, { book: 'TGH', ch: 10 }] },
    { what: 'A farmhouse is tall, with a sharp roof of big wooden shingles that comes down almost to the ground. Its barn has two doors, and there is a well in the yard.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'A few families farm together here, and share one yard, one well and one wall.', basis: 'guess', why: 'Our way to let both be true: a farm that stands apart from any village, but not one family alone. No book describes such a place.' },
    { what: 'The stone wall with stakes along its top, the gate under a wooden gallery, and the round tower to watch from.', basis: 'guess', why: 'The books tell of walls round towns only. Farmers near a raided border have built so elsewhere: a yard that can be shut, with a tower to hold until help comes.' },
    { what: 'The beds of roots and cabbage inside the wall, and where everything stands.', basis: 'guess', why: 'Food that can be reached while the gate is shut.' },
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 4, { size: [150, 0.1, 150], seen: 0 }).put('yard', YARD, 4, 0.01, 105, { size: [22, 0.1, 54], seen: 0 });
    // The wall follows the top of its knoll. The gate is in front, and the corner at the back left is the tower.
    const ring: At[] = [[-6, 100], [-72, 92], [-112, 48], [-116, -28], [-84, -84], [-12, -102], [64, -94], [110, -48], [114, 24], [82, 84], [14, 100]];
    ring.slice(1).forEach((p, i) => between(b, p, ring[i]));
    for (const [x, z] of ring.slice(1, -1)) if (x !== -84) b.put('block', 'stone', x, 0, z, { size: [5.5, 12.5, 5.5], turn: Math.atan2(-x, z), seen: 0, shade: 0.95 });
    gateHouse(b.from(4, 0, 104));
    const t = b.from(-84, 0, -84, 0.6);
    t.put('drum', 'stone', 0, 0, 0, { size: [25, 46, 25], seen: 0 }).put('drum-top', 'stone', 0, 46 - 2.9, 0, { size: [29, 8.2, 29], seen: 0 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) t.put('box', 'wood', x * 7.4, 46, z * 7.4, { size: [0.8, 9.3, 0.8], seen: 4 }); // posts carry its roof
    t.put('cone-roof', SHINGLE, 0, 54.4, 0, { size: [30, 25, 30], seen: 0, shade: 1.05 }).put('brazier', IRON, 0, 46.4, 0);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283, r = 11.3; t.from(r * Math.sin(a), 0, r * Math.cos(a), -a).put('arrowslit', 'stone', 0, i % 2 ? 30 : 20, 0); }
    t.from(0, 0, 0, -1.385).put('door-strapped', 'wood', 0, 9, 11.6, { shade: 0.9 }).put('ladder-up', 'wood', 0, 0, 12);

    house(b.from(-62, 0, 26, Math.PI / 2 - 0.2), plot(46, 28, 37), { part: true });
    house(b.from(-26, 0, -62, 0.1), plot(40, 26, 34), { part: true });
    house(b.from(70, 0, 16, -Math.PI / 2 + 0.12), plot(38, 27, 35, 'wood'), { part: true });
    barn(b.from(42, 0, -58, -0.28), 52, 34, 38);
    barn(b.from(-34, 0, 66, -0.14), 34, 24, 27);

    b.put('well', 'stone', 4, 0, 8).put('trough', 'stone', 15, 0, 6, { turn: 0.3 }).put('hitchrail', 'wood', 16, 0, 40, { turn: 1.3 });
    for (const [x, z, a] of [[-14, 42, 0.4], [20, -18, 2]] as const) b.from(x, 0, z, a).put('firewood', 'wood', 0, 0, 0);
    for (const [x, z] of [[20, -30], [22.6, -29.4], [21.2, -27]]) b.put('barrel', 'wood', x, 0, z);
    b.from(58, 0, 66, -0.72).put('hayrick', THATCH, 0, 0, 0).put('hayrick', THATCH, 15, 0, -3, { size: [11, 13, 11], turn: 1 });
    for (let i = 0; i < 4; i++) b.from(-88, 0, -32, 0.08).put('box', CROPS[i], 0, 0, i * 6 - 9, { size: [34, 1 + 0.4 * (i % 2), 3.6], seen: 3 });
  },
};

/** The way in: a low gate tower with a gallery over it. Its front is at z = 0. */
function gateHouse(b: Raise) {
  const w = 19, d = 14, high = 20, t = b.from(0, 0, -d / 2), s = t.walls(w, d);
  for (const k of ['front', 'back'] as const) s[k].from(0, 0, -2).put('archway', 'stone', 0, 0, 0, { size: [w, 20, undefined], seen: 0 });
  for (const x of [-1, 1]) t.put('box', 'stone', (x * (w + 11.4)) / 4, 0, 0, { size: [(w - 11.4) / 2, high, d - 4], seen: 0 });
  t.put('box', 'stone', 0, 14, 0, { size: [11.4, high - 14, d - 4], seen: 0, shade: 0.8 });
  for (const x of [-1, 1]) s.front.from(x * 5.2, 0.1, -7.5, -Math.PI / 2).put('gate-leaf', 'wood', 0, 0, 0, { size: [5.4, 12, undefined], shade: 0.9, seen: 5 });
  for (const k of ['left', 'right'] as const) stones(s[k], 'stone', d, high);
  hoardings(t, w, d, high, 21);
  flag(t, 0, high + 27.5, 0, { tall: 15 }); lamp(s.front, 7.6, 8, 0.2); lamp(s.back, 7.6, 8, 0.2);
}

export const village: Building = {
  id: 'shienar-hamlet', name: 'A hamlet on a hilltop', place: 'erinin-hamlet', ground: [300, 220], sign: null,
  says: [
    { what: 'Half a dozen small houses huddle on a hilltop above the river, along one street of dirt.', basis: 'book', src: [{ book: 'TGH', ch: 10 }] },
    { what: 'Their shingled roofs come down almost to the ground.', basis: 'book', src: [{ book: 'TGH', ch: 10 }] },
    { what: 'Villages keep to hilltops, a mile or more apart.', basis: 'book', src: [{ book: 'TGH', ch: 10 }] },
    { what: 'No wall is told of, so there is none: the hill is all the warning these people have, and the nearest town their refuge.', basis: 'inferred', src: [{ book: 'TGH', ch: 10 }], why: 'The book describes the place without naming a wall.' },
    { what: 'The bell to call the fields in, the shared barn, the sheep pen and the well at the middle of the street.', basis: 'guess', why: 'What a place this small would hold in common.' },
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [270, 0.1, 30], seen: 0 }).put('yard', YARD, 6, 0.01, 2, { size: [56, 0.1, 50], seen: 0 });
    house(b.from(-84, 0, -37, 0.06), plot(34, 24, 31), { part: true });
    house(b.from(-34, 0, -41, -0.05), plot(30, 24, 30, 'wood'), { part: true });
    house(b.from(70, 0, -38, 0.04), plot(38, 25, 33), { part: true });
    house(b.from(-66, 0, 36, Math.PI + 0.05), plot(32, 24, 30), { part: true });
    house(b.from(56, 0, 39, Math.PI - 0.08), plot(30, 24, 31), { part: true });
    house(b.from(104, 0, 34, Math.PI + 0.1), plot(34, 24, 32, 'wood'), { part: true });
    barn(b.from(-14, 0, 62, 0.05), 42, 28, 31);
    b.put('well', 'stone', 6, 0, 8).put('trough', 'stone', 15, 0, 9, { turn: -0.2 });
    const post = b.from(18, 0, -20); // the bell
    for (const x of [-3.9, 3.9]) post.put('box', 'wood', x, -1, 0, { size: [0.7, 12, 0.7], seen: 4 });
    post.put('box', 'wood', 0, 10.6, 0, { size: [9.4, 0.7, 0.8], seen: 4 }).put('little-roof', SHINGLE, 0, 11.2, 0, { size: [11, 6, 7] }).put('bell', 'metal', 0, 4.6, 0, { size: [5.4, 6, 5.4] });
    const pen = b.from(-116, 0, 48, 0.1), side = pen.walls(40, 32);
    for (const k of ['front', 'back', 'left'] as const) side[k].bays('stone-wall', 'stone', k === 'left' ? 32 : 40, 0, { seen: 0 });
    for (const x of [-11.5, 11.5]) side.right.bays('stone-wall', 'stone', 9, 0, { z: 0 }), side.right.put('fence', 'wood', x * 0.4, 0, 0);
    for (const z of [-16, 16]) for (const x of [-20, 20]) pen.put('wall-head', 'stone', x, 0, z, { seen: 0 });
    for (const z of [-7.4, 7.4]) pen.put('wall-head', 'stone', 20, 0, z, { seen: 0 });
    for (const [x, z, a] of [[30, 60, 1.6], [-34, -70, 0]] as const) b.from(x, 0, z, a).put('firewood', 'wood', 0, 0, 0);
    b.from(22, 0, 84).put('hayrick', THATCH, 0, 0, 0).put('hayrick', THATCH, -62, 0, 4, { size: [11, 12, 11] });
  },
};
