// The ordinary houses of Malkier. No book describes one: these take what the other Borderlands share, and set it by the water.
import type { House, Plot, Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { chimneys, house, lamps, rows, spot, strongDoor, type Main, type Side } from '../kandori/build';
import { book, craneBanner } from './build';
import { DEEP, GOLD, PALE, SLATE, STONE, TEAL, TRIM } from './stuffs';
import { carve } from '../heraldry/banner';

const PAINTS: readonly Mat[] = [TEAL, TEAL, DEEP, 'wood', 'wood'];
const free = (p: Plot): Side[] => [...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
const main = (p: Plot): Main => ({ w: p.w, deep: p.deep, h: p.h, storeys: p.storeys, rise: p.rise, body: p.body, roof: p.roof, shade: PALE, as: true });

/** Stone below, a door in the middle of a bay, and a boarded gallery along the upper floor if it looks on the water. */
function home(b: Raise, p: Plot, lake: boolean) {
  const m = main(p), n = Math.max(2, Math.round(p.w / 10)), i0 = Math.floor(b.rng() * n), x = spot(p.w, n, i0), floor = p.h / p.storeys, paint = b.pick(PAINTS), walls = house(b, m, ['front', 'back', ...free(p)], p.place);
  rows(walls, m, 'front', n, paint, 1, { skip: (k, i) => !k && i === i0 }); rows(walls, m, 'back', n, paint, 1, { slits: true }); for (const k of free(p)) rows(walls, m, k, 2, paint, 1, { slits: true });
  strongDoor(walls.front, x, { high: Math.min(8, floor - 1.5), stone: STONE, bright: TRIM }); lamps(walls.front, [x + (x > 0 ? -4.4 : 4.4)], Math.min(7.6, floor - 1.8));
  walls.front.bays('band', STONE, p.w, floor + 0.1, { shade: TRIM });
  if (lake && p.storeys > 1) { const y = floor + 0.4, out = 5; walls.front.put('box', 'wood', 0, y, out / 2, { size: [p.w - 1, 0.5, out], seen: 4 }).put('box', 'wood', 0, y + 3.3, out - 0.3, { size: [p.w - 1, 0.35, 0.4], seen: 3, shade: 1.1 }); const posts = Math.round(p.w / 7); for (let i = 0; i <= posts; i++) walls.front.put('box', 'wood', (i / posts - 0.5) * (p.w - 1.6), 0, out - 0.3, { size: [0.55, y + 3.3, 0.55], seen: 4 }); }
  // A crane on the gable, as on the flag.
  for (const k of free(p)) carve(walls[k], 'malkier', GOLD, 0, p.h + p.rise * 0.3, 0.1, 4.6, { seen: 3 });
  if (!lake && b.rng() < 0.3) craneBanner(walls.front, spot(p.w, n, (i0 + 1) % n) + p.w / n / 2, floor * 0.9, 0.5, 0.68);
  chimneys(b, m, [p.place === 'left' ? -0.28 : 0.28]);
}
const UNKNOWN: Say = { what: 'The whole house: its stone, its slate and its shape.', basis: 'guess', why: 'No book describes a house in Malkier. We took what the other Borderlands have in common: thick walls, narrow slits below, a steep roof and strong doors.' };
const CRANE: Say = { what: 'There is a golden crane on the gable.', basis: 'guess', why: 'The Golden Crane is the sign of Malkier. That people put it on their houses is ours.' };
const common = { bodies: [STONE], roofs: [SLATE], deep: [26, 31], pitch: [0.7, 0.8] } as const;
export const houses: readonly House[] = [
  { ...common, id: 'town-house', name: 'A house in Malkier', weight: 4, w: [28, 40], storeys: [2, 3], says: [UNKNOWN, CRANE, { what: 'Doors and shutters are in the blue and green of the lakes.', basis: 'guess', why: 'No colours are told.' }], build: (b, p) => home(b, p, false) },
  { ...common, id: 'lake-house', name: 'A house by the lakes', weight: 3, w: [34, 46], storeys: [2, 2], says: [{ what: 'The Thousand Lakes ran right through the city of Malkier.', basis: 'book', src: book('TGH', 23) }, UNKNOWN, CRANE, { what: 'A wooden gallery looks out on the water.', basis: 'guess', why: 'So many lakes would make people want to sit beside them.' }], build: (b, p) => home(b, p, true) },
];
