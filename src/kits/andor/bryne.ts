// Gareth Bryne's manor by Kore Springs: a farmhouse that every generation of his house has added to.
import { LANE, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { book, chimneys, house, rows, SIZES, stable, YARD, type Main } from './inns';
import { BRICK, SLATE, SLATED } from './mats';
import { along, dormer, entrance, lamp, SIDES, type Side, vines } from './shell';

const PAVED: Mat = SLATE;
/** One of the house's many parts. Its ridge runs along x. */
function wing(b: Raise, w: number, deep: number, h: number, storeys: number, stone: boolean, [front, back, side]: readonly [number, number, number], door = -1, tone = 1, seen: readonly Side[] = SIDES) {
  const m: Main = { w, deep, h, storeys, rise: deep * 0.52, body: stone ? 'stone' : BRICK, trim: 'stone', roof: SLATE, cover: 'slates', tone: SLATED * tone }, walls = house(b, m);
  for (const k of seen) walls[k].bays(stone ? 'ashlar-high' : 'brick-high', m.body, along(k, m), 0, { size: [undefined, h, undefined], seen: 0, shade: stone ? 0.93 : 1 });
  if (front) rows(walls, m, 'front', front, (k, i) => !k && i === door); if (back) rows(walls, m, 'back', back, undefined, 'plain'); if (side) { rows(walls, m, 'left', side); rows(walls, m, 'right', side); }
  return { m, walls };
}
export const manor: Building = {
  id: 'bryne-manor', name: 'Gareth Bryne’s manor', place: 'kore-springs', ground: [290, 330], sign: null,
  says: [
    { what: 'The manor is a farmhouse that never stopped growing. Each generation of House Bryne built on a piece, in brick or in stone, two storeys high with a slate roof.', basis: 'book', src: book('TFoH', 1) },
    { what: 'The yard in front is paved with stone. Twenty of his old soldiers wait there with their horses.', basis: 'book', src: book('TFoH', 1) },
    { what: 'The family has held this land for a thousand years, as long as there has been an Andor.', basis: 'book', src: book('TFoH', 1) },
    { what: 'A lane between oaks leads down to the road.', basis: 'book', src: book('TFoH', 1) },
    { what: 'The oldest part is the low stone house in the middle. A hall of brick stands before it, and wings went on at both ends, each with a floor and a ridge at a height of its own.', basis: 'guess', why: 'The book says only that it grew. A house built in pieces shows where they meet.' },
    { what: 'Stables, a barn and a kitchen garden behind, and vines on the older walls.', basis: 'guess', why: 'An estate with fields and twenty men needs the first two. None of it is described.' },
    SIZES,
  ],
  build(b) {
    const Z = -18;
    const hall = b.from(0, 0, Z), H = wing(hall, 78, 32, 23, 2, false, [7, 0, 0], 3, 1, ['front']);
    entrance(H.walls.front, 0, 'stone', 11, 1.1); for (const s of [-1, 1]) lamp(H.walls.front, s * 5, 5.8);
    for (const x of [-24, 24]) dormer(hall, x, 0.22, { ...H.m, up: H.m.h }, SLATE, SLATED); chimneys(hall, H.m, [-0.42, 0.14, 0.42]);
    // The west wing stands across the end of the hall, of stone, and a little lower.
    const west = b.from(-52, 0, Z + 4, Math.PI / 2), W = wing(west, 58, 27, 20.5, 2, true, [5, 0, 0], -1, 1.08);
    for (const [k, xs] of [['right', [-7, 7]], ['left', [-7, 7]], ['back', [20]]] as const) for (const x of xs) for (const y of [2, 11.8]) W.walls[k].put('surround', 'stone', x, y, 0.15, { size: [5.2, 7.8, undefined], shade: 1.05 }).put('casement', 'wood', x, y + 0.62, 0.22, { size: [3.4, 5.8, undefined] });
    W.walls.right.put('window-tall', 'wood', 0, 24.5, 0.2); chimneys(west, W.m, [-0.4, 0.28]); vines(b, W.walls.right, 27, 16, 0.9); vines(b, W.walls.front, 58, 15, 0.7);
    // East: stone again, and then the kitchen on one floor.
    const east = b.from(58, 0, Z - 5), E = wing(east, 40, 26, 19, 2, true, [4, 3, 0], -1, 0.92, ['front', 'back', 'right']); chimneys(east, E.m, [0.4], false);
    const kitchen = b.from(88, 0, Z + 2, Math.PI / 2), K = wing(kitchen, 42, 22, 11, 1, true, [0, 0, 0], -1, 1.1);
    for (const x of [-13, 0, 13]) K.walls.front.put('window', 'wood', x, 3.4, 0.22); K.walls.right.put('window', 'wood', 0, 3.4, 0.22); K.walls.back.put('door', 'wood', -4, 0.5, 0.25).put('firewood', 'wood', 11, 0, 0.5, { size: [11, 5.5, undefined] }).put('window', 'wood', -14, 3.4, 0.22); chimneys(kitchen, K.m, [0.1]);
    // Behind the hall, the old house itself.
    const old = b.from(-8, 0, Z - 33), O = wing(old, 54, 38, 18, 2, true, [0, 5, 0], -1, 1.12); O.walls.back.put('door', 'wood', 0, 0.5, 0.4, { size: [5, 8, undefined], shade: 0.9 }); chimneys(old, O.m, [-0.44, 0.44]); vines(b, O.walls.back, 54, 15, 0.45); vines(b, O.walls.left, 38, 15, 0.9);
    for (const k of ['left', 'right'] as const) for (const x of [-10, 3]) for (const y of [3, 11.6]) O.walls[k].put('window', 'wood', x, y, 0.22, { size: [undefined, 4.3, undefined] });
    // The paved yard, a low wall round it, and the lane to the road.
    b.put('box', PAVED, 4, 0, 40, { size: [150, 0.14, 74], seen: 0, shade: 0.48 });
    for (let i = 0; i < 7; i++) b.put('box', PAVED, 4, 0.1, 9 + i * 10.4, { size: [149, 0.1, 0.35], seen: 2, shade: 0.34 });
    for (let i = 0; i < 9; i++) b.put('box', PAVED, -61 + i * 16.2, 0.1, 40, { size: [0.35, 0.1, 73], seen: 2, shade: 0.34 });
    for (const [ax, az, bx, bz] of [[-71, 16, -71, 77], [79, 26, 79, 77], [-71, 77, -10, 77], [18, 77, 79, 77]]) b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).put('block', 'stone', 0, 0, 0, { size: [Math.hypot(bx - ax, bz - az), 4.2, 1.8], seen: 0 }).put('box', 'stone', 0, 4.2, 0, { size: [Math.hypot(bx - ax, bz - az) + 0.3, 0.5, 2.3], seen: 2, shade: 1.12 });
    for (const x of [-9, 17]) b.put('block', 'stone', x, 0, 77, { size: [3.4, 8.4, 3.4], seen: 0, shade: 1.03 }).put('box', 'stone', x, 8.4, 77, { size: [4.2, 0.9, 4.2], seen: 2, shade: 1.1 });
    b.put('box', LANE, 4, 0, 121, { size: [17, 0.12, 88], seen: 0 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const t = b.between(38, 50), x = 4 + s * b.between(19, 22), z = 92 + i * 21 + b.between(-2, 2); b.put('trunk', 'trunk', x, 0, z, { size: [3.6, t * 0.5, 3.6], seen: 0 }).put('leafy-crown', 'leaf', x, t * 0.3, z, { size: [t * 0.72, t * 0.7, t * 0.72], turn: b.rng() * 6, seen: 0, shade: b.between(0.88, 1.08) }); }
    for (const x of [-46, 50]) b.put('hitchrail', 'wood', x, 0, 66); b.put('well', 'stone', 62, 0, 26).put('trough', 'stone', 52, 0, 27);
    H.walls.front.put('bench', 'wood', 19, 0, 1.8);
    // Behind: horses, hay, and what the kitchen grows.
    stable(b.from(-76, 0, -112), 96, 30, 'ashlar', 'stone', false, [-0.3, 0, 0.3]); stable(b.from(66, 0, -124), 72, 32, 'ashlar', 'stone', false, [0]);
    b.put('yard', YARD, -12, 0, -88, { size: [200, 0.1, 42], seen: 0 });
    for (let i = 0; i < 8; i++) b.put('mound', 'leaf', 112 + (i % 2) * 13, 0, -62 + Math.floor(i / 2) * 12, { size: [11, 1.6, 7], seen: 3, shade: b.between(0.85, 1.25) });
    for (const x of [104, 134]) b.from(x, 0, -38, Math.PI / 2).bays('hedge', 'leaf', 66, 0, { seen: 0 });
  },
};
