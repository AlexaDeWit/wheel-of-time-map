// More of the houses that Murandy would have. None is described in the books. They keep to what is told: gray stone under bright
// tile in a city that is half fallen down and full of wagons, and deep gray houses in the hills with one great chimney.
// How a poor town mends a stone house, and where a wheelwright works, we take from the market towns of Ireland and Wales.
import type { House, Plot, Raise, Say } from '../../format';
import { beside, hearth, open, openings, shell, stack } from '../houses';
import { book, SIZES, spot } from '../build';
import { BLUE, DEEP, GRAY, GREEN, LEAFY, PURPLE, RED, STONE, TAN, YELLOW } from '../stuffs';

const CITY: Say = { what: 'Gray stone, under tiles of blue, red, purple or green.', basis: 'inferred', src: book('TFoH', 11), why: 'So the city’s houses are told.' };
const HILLS: Say = { what: 'Deep gray stone under tan tile, with one great chimney.', basis: 'inferred', src: book('TGS', 27), why: 'So the houses of Hinderstap are told.' };
const MADE = (first: Say, what: string, why: string): Say[] => [first, { what, basis: 'guess', why }, SIZES];
const PAINTS = [BLUE, RED, LEAFY, YELLOW, 'wood'] as const;

/** Where the stone fell it was made good in boards, and never put right. */
function patched(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY * 0.95, 'tiles'), floor = p.h / p.storeys, top = (p.storeys - 1) * floor, side = b.rng() < 0.5 ? -1 : 1, wide = Math.max(12.4, p.w * b.between(0.36, 0.5));
  for (const i of [0, 1]) walls.front.put('boards', 'wood', side * (p.w / 2 - (i + 0.5) * (wide / 2)), top, 0.25, { size: [wide / 2, floor, undefined], seen: 0, shade: 0.8 });
  openings(b, p, walls, { paint: b.pick(PAINTS), shade: b.between(0.8, 1.05), each: 10.5 });
  walls.back.put('ladder', 'wood', side * p.w * 0.3, 0, 0.4, { size: [undefined, Math.min(21, Math.max(8, p.h - 2)), undefined] });
  walls.front.put('barrel', 'wood', side * (p.w / 2 - 2), 0, 1.9);
  stack(b, p);
}
/** A wagon stands half made before the doors, and wheels lean on the wall. */
function wagonBuilder(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY, 'tiles'), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, x = -side * p.w * 0.22;
  const door = openings(b, p, walls, { paint: b.pick(PAINTS), shade: 1.05, each: 11, skip: (at) => Math.abs(at - x) < 9 }, side * (p.w / 2 - 5));
  walls.front.put('barn-door', 'wood', x, 0, 0.35, { size: [10.5, Math.min(9.4, floor - 0.6), undefined], shade: 1 }).put('wheels', 'wood', door - side * 9.5, 0, 0.5, { size: [9, undefined, undefined] }).put('wagon', 'wood', x, 0, 5, { shade: 1.05 });
  stack(b, p);
}
/** One house cut up for many families, since half the city can't be lived in. */
function shared(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY * 1.05, 'tiles'), floor = p.h / p.storeys, far = p.w * 0.31;
  openings(b, p, walls, { paint: b.pick(PAINTS), shade: b.between(0.9, 1.15), each: 8.6, skip: (at) => Math.abs(at - far) < 4.6 }, -far);
  walls.front.put('door', b.pick(PAINTS), far, 0.7, 0.33, { size: [4.5, Math.min(7.6, floor - 1), undefined], shade: 1 }).put('steps', STONE, far, -0.4, 0.3, { size: [5, 1.2, undefined], shade: GRAY * 1.1 });
  for (const e of [-1, 1]) b.put('chimney', STONE, e * p.w * 0.4, p.h + p.rise * 0.58, 0, { size: [4, p.rise * 0.42 + 5.5, 3.6], shade: GRAY });
}
/** The cattle stand below all winter and keep the floor above them warm. */
function overByre(b: Raise, p: Plot) {
  const walls = shell(b, p, DEEP, 'tiles-steep'), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, x = side * p.w * 0.22, door = openings(b, p, walls, { shade: 1.1, each: 11, skip: (at) => Math.abs(at - x) < 9 }, -side * p.w * 0.24);
  walls.front.put('barn-door', 'wood', x, 0, 0.35, { size: [8.6, Math.max(7.4, Math.min(8.8, floor - 0.5)), undefined], shade: 0.9 }).put('barrel', 'wood', beside(p, door, 4.3), 0, 1.9);
  if (open(p).length > 2) walls.back.put('firewood', 'wood', spot(p.w, 2, 0), 0, 0.6, { size: [5.2, 3.4, undefined] });
  hearth(b, p);
}

const four = { bodies: [STONE], roofs: [BLUE, RED, PURPLE, GREEN], pitch: [0.52, 0.62] } as const;
export const range: House[] = [
  { id: 'lugard-patched', name: 'Patched house in Lugard', weight: 2, quarter: ['outer', 'city'], ...four, w: [24, 38], deep: [22, 30], storeys: [1, 3], build: patched, says: MADE(CITY, 'Part of the front fell out and was made good in boards.', 'The books call much of the city half ruined. People mend what they can afford to.') },
  { id: 'lugard-wagon-builder', name: 'Wagon builder’s', weight: 1, quarter: ['city', 'outer'], ...four, w: [38, 50], deep: [24, 32], storeys: [2, 2], build: wagonBuilder, says: MADE(CITY, 'A wagon stands half made before the doors, and wheels lean on the wall.', 'Every merchants’ train in the city breaks an axle sooner or later.') },
  { id: 'lugard-shared-house', name: 'House for many families', weight: 1.2, quarter: ['city'], ...four, w: [32, 46], deep: [24, 32], storeys: [3, 3], build: shared, says: MADE(CITY, 'Two doors and two stairs serve one house, with a family or more to a floor.', 'Where much of a city lies empty, people crowd into what stands.') },
  { id: 'murandian-byre-house', name: 'House over a byre', weight: 2, quarter: ['village'], bodies: [STONE], roofs: [TAN], pitch: [0.78, 0.92], w: [32, 44], deep: [20, 27], storeys: [2, 2], build: overByre, says: MADE(HILLS, 'The cattle stand below, and the family lives in the warmth above them.', 'Hill farms with long winters and bold neighbours kept their beasts under the same roof.') },
];
