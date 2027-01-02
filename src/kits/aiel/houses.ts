// The ordinary roofs of a hold. What an outsider calls a house, the Aiel call a roof, and it belongs to a woman.
import type { Mat } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';
import { SAYS, face, shell, type Sides } from './build';
import { BLUE, BROWN, CLAY, EARTH, POT, ROCK, SCARLET, WOOD, tone } from './mats';

const jars = (b: Raise, wall: Raise, x: number, many: number) => { for (let i = 0; i < many; i++) wall.put('jar', POT, x + i * 2.5, 0, 1.7 + 0.4 * (i % 2), { size: [undefined, b.between(3.4, 4.8), undefined], shade: b.between(1.05, 1.35) }); };
export function hold(b: Raise, p: Plot): { s: Sides; door: number } {
  const s = shell(b, p, { body: p.body, place: p.place, plot: true }), door = face(b, s, p, p.body, { place: p.place });
  s.front.bays('flags', ROCK, Math.min(p.w, 30), 0, { z: 2.6, shade: tone(ROCK) * 1.15 });
  return { s, door };
}
/** A way up to the garden. */
export const up = (b: Raise, s: Sides, p: Plot, x: number) => { s.front.put('ladder', WOOD, x, 0, 0.2, { size: [undefined, p.h + 2.6, undefined], shade: 1.1 }); };
export const away = (p: Plot, door: number, by = 0.36) => (door > 0 ? -1 : 1) * p.w * by;
const CARPETS: readonly Mat[] = [SCARLET, BLUE, BROWN];

export const SHARED = { shape: 'flat', roofs: [EARTH], storeys: [1, 1], pitch: [0.3, 0.3] } as const;
export const SAID: Say[] = [SAYS.walls, SAYS.roof, SAYS.strange, SAYS.water, SAYS.windows, SAYS.cells, SAYS.back, SAYS.door, SAYS.ours];
export const LADDER: Say = { what: 'A ladder leads up to the garden.', basis: 'guess', why: 'People climb up among the rows, and the book doesn’t say how.' };
export const PLENTY = { w: [28, 46], deep: [22, 28] } as const;
export const houses: House[] = [
  { id: 'cold-rocks-house', name: 'A roof of yellow clay', weight: 5, ...SHARED, ...PLENTY, bodies: [CLAY], says: [...SAID, LADDER], build(b, p) { const { s, door } = hold(b, p), x = away(p, door); if (b.rng() < 0.6) up(b, s, p, x); else jars(b, s.front, x - 2, 2); } },
  { id: 'gray-stone-house', name: 'A roof of gray stone', weight: 4, ...SHARED, ...PLENTY, bodies: [ROCK], says: [...SAID, LADDER], build(b, p) { const { s, door } = hold(b, p), x = away(p, door); if (b.rng() < 0.5) up(b, s, p, x); else jars(b, s.front, x - 2, 1 + Math.floor(b.rng() * 3)); } },
  {
    id: 'weavers-roof', name: 'A weavers’ roof', weight: 1, ...SHARED, w: [36, 48], deep: [22, 28], bodies: [CLAY, ROCK],
    says: [...SAID, { what: 'Women work at looms in one of the buildings.', basis: 'book', src: [{ book: 'TSR', ch: 50 }] }, { what: 'A loom stands outside, and carpets hang on a line.', basis: 'guess', why: 'The book’s looms are indoors. These show what the house is for.' }],
    build(b, p) { const { s, door } = hold(b, p), x = away(p, door, 0.33), z = 5.6; s.front.put('loom', WOOD, x, 0, z).put('web', b.pick(CARPETS), x, 1.1, z + 0.1, { shade: 1.1 }); s.front.from(-Math.sign(x) * p.w * 0.27, 0, 9).put('carpet-line', WOOD, 0, 0, 0, { size: [13, undefined, undefined] }).put('carpet', b.pick(CARPETS), -2.9, 0, 0, { size: [5.2, undefined, undefined] }).put('carpet', b.pick(CARPETS), 2.9, 0, 0, { size: [5.2, undefined, undefined] }).put('carpet-stripes', b.pick([CLAY, ROCK]), 2.9, 0, 0, { size: [5.2, undefined, undefined], shade: 1.1 }); },
  },
  {
    id: 'potters-roof', name: 'A potter’s roof', weight: 1, ...SHARED, w: [34, 46], deep: [22, 28], bodies: [CLAY],
    says: [...SAID, { what: 'A man sits at a potter’s wheel, with hot brick kilns behind him.', basis: 'book', src: [{ book: 'TSR', ch: 50 }] }, { what: 'One kiln stands in front, shaped like a hive.', basis: 'guess', why: 'The book has several, behind the potter. One is set out here so that it can be seen, and its shape is ours.' }],
    build(b, p) { const { s, door } = hold(b, p), x = away(p, door, 0.34), way = Math.sign(x); s.front.put('kiln', CLAY, x, 0, 8, { shade: 0.9 }); jars(b, s.front, x - way * 8 - 2, 3); s.front.put('bench', WOOD, door + way * 1, 0, 9, { size: [5, undefined, undefined] }); },
  },
  {
    id: 'society-roof', name: 'A warrior society’s roof', weight: 1, ...SHARED, w: [46, 60], deep: [26, 32], bodies: [ROCK],
    says: [{ what: 'The Maidens’ roof at Cold Rocks is a rectangle of grayish stone with a garden on top, halfway up the east wall.', basis: 'book', src: [{ book: 'TSR', ch: 50 }] }, SAYS.roof, SAYS.water, SAYS.windows, SAYS.cells, SAYS.door, { what: 'Other societies’ roofs look the same.', basis: 'guess', why: 'Each has one in the hold. Only the Maidens’ is described.' }, SAYS.ours],
    build(b, p) { const { s, door } = hold(b, p); up(b, s, p, away(p, door, 0.4)); jars(b, s.front, door + 5, 2); },
  },
];
export { jars };
