// More of the houses that Tear would have. None is described in the books. They keep to what is told: wood or light stone under roofs whose sharp
// corners turn up, mud outside the wall, and a city that lives by fish, oil, grain, rope and horses.
// What a wet port puts up for that work, we take from Chatham's ropery and from the grain lofts and net lofts of the North Sea coast.
import { Biome } from '../../../contracts';
import { SLATE, TILE, type Mat } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { BOOK, GUESS, PALE, dress, entry, face, hipped, lamp, pitched, plinth, sheen, spread } from '../build';

const LIGHT = `stone|${Biome.Snow}` as const, HEMP: Mat = `wood|${Biome.City}`, NET: Mat = `sail|${Biome.Hills}`;
const MADE = (what: string, why: string): Say[] => [BOOK.roofs, BOOK.walls, { what, basis: 'guess', why }, GUESS.curve];
type Hole = (wall: Raise, k: 'front' | 'back' | 'left' | 'right', wide: number, floor: number) => void;

/** Walls and a roof, and what opens in each wall that stands free. */
function shell(b: Raise, p: Plot, { hip = false, rough = false }: { hip?: boolean; rough?: boolean }, holes: Hole) {
  const { w, deep, h, rise, storeys, body, roof, place } = p, t = { w, deep, rise, up: h }, sides = b.walls(w, deep);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 });
  if (hip) hipped(b, t, roof, { as: 'roof' }); else pitched(b, t, roof, body, { as: 'roof', place });
  for (const k of ['front', 'back', 'left', 'right'] as const) if (k === 'front' || k === 'back' || place === 'alone' || place === k) { const wide = k === 'front' || k === 'back' ? w : deep; dress(sides[k], body, wide, h, { rough, storeys }); holes(sides[k], k, wide, h / storeys); }
  return sides;
}
const smoke = (b: Raise, p: Plot, side: number) => b.put('chimney', 'stone', side * p.w * 0.3, p.h + p.rise * 0.55, -2.6, { size: [3.6, p.rise * 0.45 + 7.5, undefined], seen: 5, shade: 0.95 });

/** Boards on a high foot of stone, so that the river can come and go beneath the door. */
function footed(b: Raise, p: Plot) {
  const foot = Math.min(3.8, Math.max(2.9, p.h / p.storeys - 7)), many = Math.max(2, Math.floor(p.w / 9.5)), xs = spread(many, p.w * 0.94), door = Math.floor(b.rng() * many);
  const walls = shell(b, p, { hip: true }, (wall, k, wide, floor) => {
    const ends = k === 'left' || k === 'right', at = ends ? spread(2, wide) : xs, n = Math.ceil(wide / 17);
    for (let i = 0; i < n; i++) wall.put('rubble-foot', 'stone', ((i + 0.5) / n - 0.5) * wide, 0, 0.25, { size: [wide / n, foot, undefined], shade: 0.9 });
    for (let s = 0; s < p.storeys; s++) at.forEach((x, i) => { if (s || ends || i !== (k === 'front' ? door : many - 1 - door)) wall.put('window', PALE, x, s * floor + (s ? 2.8 : foot + 0.8), 0.3, { size: [Math.min(5.2, wide / at.length - 0.8), Math.min(4.8, floor - foot - 1.4), undefined], shade: 1 }); });
  }), high = Math.max(6.3, Math.min(7.4, p.h / p.storeys - foot - 0.4));
  for (const [wall, x] of [[walls.front, xs[door]], [walls.back, xs[many - 1 - door]]] as const) wall.put('door', PALE, x, foot, 0.4, { size: [4.4, high, undefined], shade: 1.1 }).put('high-steps', 'stone', x, 0, 0.5, { size: [5.6, foot, undefined], shade: 0.9 });
  walls.front.put('clogs', PALE, xs[door] + (door * 2 < many ? 4.8 : -4.8), 0.02, 2.2, { shade: 1.25 });
  smoke(b, p, door * 2 < many ? 1 : -1);
}
/** A low row under one roof, where the rope is made in front and the makers live behind. */
function ropemaker(b: Raise, p: Plot) {
  const side = b.rng() < 0.5 ? -1 : 1, walls = shell(b, p, {}, (wall, k, wide, floor) => { if (k === 'left' || k === 'right') wall.put('window-small', PALE, 0, 4, 0.3); else if (k === 'back') for (const x of spread(2, wide)) if (x * side < 0) wall.put('window', PALE, x, 2.8, 0.3, { size: [5, Math.min(4.6, floor - 4), undefined] }); });
  const floor = p.h / p.storeys;
  walls.front.put('barn-door', 'wood', -side * p.w * 0.2, 0, 0.3, { size: [9, Math.min(8.8, floor - 1), undefined], shade: 0.95 });
  entry(walls.front, side * p.w * 0.3, { wide: 4, high: Math.min(7.6, floor - 1), side });
  entry(walls.back, side * p.w * 0.25, { wide: 4.2, high: Math.min(7.6, floor - 1), clogs: 0 });
  for (let s = 1; s < p.storeys; s++) for (const x of spread(2, p.w * 0.9)) walls.front.put('window', PALE, x, s * floor + 2.6, 0.3, { size: [5, Math.min(4.8, floor - 4), undefined] });
  walls.front.put('rope-coil', HEMP, side * p.w * 0.06, 0, 4, { size: [4.4, undefined, 4.4], shade: 1.05 }).put('rope-coil', HEMP, side * p.w * 0.06, 2, 4, { size: [4, 1.8, 4], shade: 0.95, seen: 2.5 });
  smoke(b, p, side);
}
/** Nets below, nets above, and nets over the rail to dry. */
function netLoft(b: Raise, p: Plot) {
  const side = b.rng() < 0.5 ? -1 : 1, top = (p.storeys - 1) * (p.h / p.storeys), walls = shell(b, p, {}, (wall, k, _, floor) => { if (k !== 'front') for (const x of [-0.25, 0.25]) for (let s = 0; s < p.storeys; s++) wall.put('window-small', PALE, x * (k === 'back' ? p.w : p.deep), s * floor + 3.6, 0.3); });
  walls.front.put('barn-door', 'wood', side * p.w * 0.2, 0, 0.3, { size: [9, Math.min(8.8, p.h / p.storeys - 1), undefined], shade: 0.9 });
  walls.front.put('barn-door', 'wood', -side * p.w * 0.1, top + 0.4, 0.3, { size: [8, Math.max(7.8, Math.min(8.4, p.h - top - 1.4)), undefined], shade: 1 }).put('net-rail', NET, -side * p.w * 0.1, top - 7.4, 0.3, { size: [Math.min(13, p.w * 0.5), 8.4, undefined], shade: 1.1 });
}
/** Oil and grain: stone against fire and rats, few holes, and a beam over the topmost door. */
function store(b: Raise, p: Plot) {
  const walls = shell(b, p, { hip: p.w > 30, rough: true }, (wall, k, wide, floor) => {
    const n = Math.max(2, Math.round(wide / 13));
    for (let s = 0; s < p.storeys; s++) for (const x of spread(n, wide * 0.94)) if (Math.abs(x) > 7 || (k !== 'front' && s)) wall.put('window-small', PALE, x, s * floor + floor * 0.45, 0.3);
    if (k === 'back') wall.put('barn-door', 'wood', 0, 0, 0.35, { size: [9.6, Math.min(9, floor - 0.8), undefined], shade: 0.85 });
  }), floor = p.h / p.storeys, top = (p.storeys - 1) * floor;
  walls.front.put('barn-door', 'wood', 0, 0, 0.35, { size: [9.6, Math.min(9, floor - 0.8), undefined], shade: 0.9 }).put('hoist', 'wood', 0, top + 0.4, 0.3, { size: [6, Math.max(8.8, Math.min(11, p.h - top - 0.8)), undefined] });
  for (let i = 0; i < 3; i++) walls.front.put('barrel', 'wood', p.w * 0.5 - 2 - i * 2.4, 0, 2.4, { shade: b.between(0.85, 1.15) });
}
/** A High Lord's cousin lives here: a gate for the horses, and the good rooms over it. */
function horseCourt(b: Raise, p: Plot) {
  const side = b.rng() < 0.5 ? -1 : 1, at = side * (p.w / 2 - 10.5), n = Math.floor(p.w / 10.5), xs = spread(n, p.w * 0.95), walls = shell(b, p, { hip: true }, (wall, k, wide, floor) => {
    const ends = k === 'left' || k === 'right', way = k === 'back' ? -1 : 1;
    for (let s = 0; s < p.storeys; s++) for (const x of ends ? spread(2, wide) : xs) if (s || ends || (Math.abs(x - way * at) > 10 && Math.abs(x + way * at * 0.4) > 5)) wall.put('window', PALE, x, s * floor + 2.4, 0.3, { size: [5, Math.min(5.8, floor - 3.6), undefined], shade: 1.1 });
    if (k === 'front') wall.bays('pent', p.roof, wide, floor - 1, { z: 0.1, shade: sheen(p.roof) });
  }), floor = p.h / p.storeys;
  for (const [wall, x] of [[walls.front, at], [walls.back, -at]] as const) { wall.put('barn-door', 'wood', x, 0, 0.3, { size: [10.6, Math.max(7.8, Math.min(11, floor - 2)), undefined], shade: 0.95 }); entry(wall, -x * 0.4, { wide: 5.2, high: Math.min(8.2, floor - 2), clogs: 2, side: -side }); }
  for (const s of [-1, 1]) lamp(walls.front, -at * 0.4 + s * 4, 5.6);
  walls.front.put('trough', 'stone', at - side * 13, 0, 3).put('hitchrail', 'wood', at - side * 13, 0, 7);
  smoke(b, p, -side);
}
/** The plain's best horses, under a better roof than the people who feed them. */
function horses(b: Raise, p: Plot) {
  const { w, deep, h, rise, body, roof } = p, n = Math.floor(w / 12), sides = b.walls(w, deep);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 });
  hipped(b, { w, deep, rise, up: h }, roof, { as: 'roof' });
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : deep; face(sides[k], 'fieldstone', body, wide, h - 1.6, 1.6); plinth(sides[k], wide); }
  for (const x of spread(n, w * 0.96)) { sides.front.put('barn-door', 'wood', x, 0, 0.3, { size: [8, Math.min(8.4, h - 1.6), undefined], shade: b.between(0.9, 1.1) }); sides.back.put('window-small', PALE, x, 4.6, 0.3); }
  sides.front.put('trough', 'stone', -w * 0.2, 0, 7).put('hitchrail', 'wood', w * 0.22, 0, 8);
}

export const range: House[] = [
  { id: 'footed-house', name: 'House on a stone foot', weight: 4, quarter: ['outer'], shape: 'hip', bodies: ['wood'], roofs: [TILE, TILE, SLATE], w: [28, 40], deep: [26, 34], storeys: [1, 2], pitch: [0.5, 0.62], says: MADE('The boards begin above a foot of rough stone, and steps climb to the door.', 'The streets out here are deep mud, and the river is near.'), build: footed },
  { id: 'ropemakers-house', name: 'Ropemaker’s house in a row', weight: 2, quarter: ['outer'], bodies: ['wood', 'stone'], roofs: [TILE], w: [22, 28], deep: [26, 34], storeys: [1, 2], pitch: [0.5, 0.62], says: MADE('Wide doors in front, and coils of new rope beside them.', 'The harbour holds hundreds of ships, and each needs miles of rope.'), build: ropemaker },
  { id: 'net-loft', name: 'Net loft', weight: 1, quarter: ['outer'], bodies: ['wood'], roofs: [TILE, SLATE], w: [24, 32], deep: [24, 32], storeys: [2, 2], pitch: [0.5, 0.62], says: MADE('Nets are mended upstairs, and dry over the rail.', 'The fishing docks lie close by, and nets have to be kept out of the wet.'), build: netLoft },
  { id: 'oil-and-grain-store', name: 'Store for oil and grain', weight: 1.2, quarter: ['outer', 'city'], bodies: ['stone', LIGHT], roofs: [TILE, SLATE], w: [32, 44], deep: [28, 36], storeys: [2, 3], shape: 'hip', pitch: [0.5, 0.62], says: MADE('Thick walls, small windows, and a beam to lift sacks and casks.', 'Tear sells oil and grain to half the coast, and they wait somewhere for a ship.'), build: store },
  { id: 'horse-court-house', name: 'House with a court for horses', weight: 2.5, quarter: ['inner', 'city'], shape: 'hip', bodies: [LIGHT, 'stone'], roofs: [TILE, SLATE], w: [44, 54], deep: [32, 38], storeys: [2, 3], pitch: [0.5, 0.6], says: MADE('A gate wide enough for riders leads through to the stables behind.', 'The nobles of Tear are proud of their horses, and would not walk far to them.'), build: horseCourt },
  { id: 'horse-barn', name: 'Stable for fine horses', weight: 0.6, quarter: ['village'], shape: 'hip', bodies: ['stone'], roofs: [TILE, SLATE], w: [40, 52], deep: [24, 30], storeys: [1, 1], pitch: [0.5, 0.6], says: [{ what: 'One wide door for each pair of stalls, and a sound roof.', basis: 'guess', why: 'Tairen bloodstock is the best there is, and worth more than the farm around it.' }, GUESS.curve], build: horses },
];
