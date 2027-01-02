// More houses for the streets that people built behind what the Ogier built, and for the brick towns at the bridges. That even the plain ones
// are carved is told. What is sold or made in each is ours.
import type { House, Plot, Raise, Say } from '../../format';
import { BOOK, GUESS, frieze } from '../build';
import { bridgeTown, COUNTRY, hamlet, harbor, HARBOR } from '../houses';
import { BLUE, BRICK, BROWN, SLATE, THATCH, TILE, WHITE } from '../mats';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });

/** Writers for hire sit under an awning at sloping desks. */
function scribes(b: Raise, p: Plot) {
  const { walls: { front }, beside, wide, floor } = harbor(b, p, { bare: true });
  front.put('awning', 'wood', beside, 0, 0.3, { size: [Math.min(15, wide - 0.5), Math.max(8.1, Math.min(9.4, floor - 1.6)), undefined], shade: 1.1 }).put('writing-desks', 'wood', beside, 0, 3.4, { size: [Math.min(11, wide - 2), undefined, undefined] });
}
/** An arch wide enough for a horse, and a rail to tie it to. */
function saddler(b: Raise, p: Plot) {
  const { walls: { front }, beside, floor } = harbor(b, p, { bare: true }), high = Math.min(11.9, floor - 0.4);
  front.put('barn-door', 'wood', beside, 0, 0.2, { size: [9, Math.min(9.4, high), undefined], shade: 1.15 }).put('hitchrail', 'wood', beside, 0, 8).put('trough', 'stone', beside, 0, 5.5);
}
/** Bread for a Tower full of people: sacks at the door, and ovens that never go out. */
function bakehouse(b: Raise, p: Plot) {
  const { walls: { front }, beside, side, wide } = harbor(b, p, { bare: true });
  front.put('barn-door', 'wood', beside, 0, 0.2, { size: [9, 9, undefined], shade: 1.1 }).put('sacks', 'wood', beside - side * Math.min(3, wide / 2 - 5), 0, 3.6, { shade: 1.4 });
  for (const x of [-0.27, 0.27]) b.put('chimney-stack', BRICK, x * p.w, p.h + p.rise * 0.62, 0, { size: [undefined, p.rise * 0.38 + 9, undefined], turn: Math.PI / 2 });
}
/** Waves run round it, and steam goes up from it. */
function baths(b: Raise, p: Plot) {
  const { walls, beside, wide } = harbor(b, p, { bare: true, loft: true });
  frieze(walls, p, 'waves', 9.2, ['front'], 2); frieze(walls, p, 'cable', 2.2, ['front'], 1);
  for (let i = 0, n = Math.max(1, Math.floor(wide / 7)); i < n; i++) walls.front.put('window-small', 'wood', beside + ((i + 0.5) / n - 0.5) * (wide - 2), 5.4, 0.1);
}

function bricks(b: Raise, p: Plot) { const { walls: { front }, beside, wide } = bridgeTown(b, p, true, true); front.put('brick-stacks', BRICK, beside, 0, 5, { size: [Math.min(14, wide - 1), undefined, undefined] }); }
function carter(b: Raise, p: Plot) {
  const { walls: { front }, beside, floor, wide } = bridgeTown(b, p, true, true);
  front.put('barn-door', 'wood', beside, 0, 0.3, { size: [Math.min(11, wide - 2), Math.min(9.6, floor - 0.6), undefined] }).put('hitchrail', 'wood', beside, 0, 8);
  front.from(beside, 0, 4.4, Math.PI / 2).put('grain-cart', 'wood', 0, 0, 0, { shade: 1.05 });
}
function cheese(b: Raise, p: Plot) {
  const { walls: { front }, beside, floor, wide } = bridgeTown(b, p, true, true);
  front.put('awning', 'wood', beside, 0, 0.3, { size: [Math.min(15, wide - 1), Math.min(9.2, floor - 1), undefined], shade: 1.1 }).put('cheese-shelf', 'wood', beside, 0, 1.58, { size: [8.7, 5.6, 2] }).put('cheeses', 'wood', beside, 0, 1.6, { shade: 1.5 }).put('window', 'wood', beside, 5.8, 0.22, { size: [undefined, 4, undefined] });
}
/** Hay by the gable, for the beasts of the farm. */
function byre(b: Raise, p: Plot) {
  hamlet(b, p); const at = b.walls(p.w, p.deep).back;
  at.put('haystack', THATCH, 6.2 - p.w / 2, 0, 8.6, { size: [12, 11, 12] }); // the back door is in the middle or right of it
}

const city = { quarter: ['city'] as const, bodies: [WHITE, WHITE, BRICK], roofs: [TILE, TILE, SLATE], deep: [28, 36] as const, pitch: [0.32, 0.4] as const };
const town = { quarter: ['outer'] as const, bodies: [BRICK, BRICK, BROWN], roofs: [BLUE, TILE, SLATE], deep: [24, 30] as const, pitch: [0.5, 0.6] as const };
const PLAIN: Say[] = [BOOK.inns, BOOK.roofs, GUESS.white, GUESS.shells];
const BRIDGES: Say = { what: 'Two of the places at the ends of the bridges are described. Both are built of brick, and one of them is nearly a town, with shops and markets of its own.', basis: 'book', src: [{ book: 'TDR', ch: 11 }, { book: 'NS', ch: 4 }] };
export const range: readonly House[] = [
  { ...city, id: 'tar-valon-loft-house', name: 'House with a room over the roof', weight: 2, w: [26, 40], storeys: [3, 4], build: (b, p) => { harbor(b, p, { loft: true }); }, says: [...HARBOR, MADE('A small room with windows all round stands over the ridge.', 'Bridges cross the streets of this quarter high up, so people here are used to being near the roofs.')] },
  { ...city, id: 'tar-valon-scribes', name: 'Scribes’ house', weight: 1.1, w: [30, 42], storeys: [2, 4], build: scribes, says: [...PLAIN, MADE('Writers for hire sit at sloping desks under an awning.', 'Everyone who wants something of the White Tower must ask for it, and many can’t write.')] },
  { ...city, id: 'tar-valon-saddler', name: 'Saddler’s', weight: 1, w: [30, 42], storeys: [2, 3], build: saddler, says: [...PLAIN, MADE('A broad door, a rail for horses and a trough stand on the street.', 'A city that people ride to from every land needs its saddles mended.')] },
  { ...city, id: 'tar-valon-bakehouse', name: 'Bakehouse', weight: 0.6, w: [32, 42], storeys: [2, 3], build: bakehouse, says: [...PLAIN, MADE('Two more chimneys stand over its ovens, and sacks of flour by the door.', 'Somebody must bake for so many people.')] },
  { ...city, id: 'tar-valon-baths', name: 'Bath house', weight: 0.4, w: [34, 42], storeys: [2, 3], build: baths, says: [...PLAIN, MADE('The windows are small and high, and steam leaves by the room over the roof.', 'A city this old and this full would have more than one.')] },
  { ...town, id: 'bridge-town-brick-maker', name: 'Brick maker’s', weight: 1.2, w: [28, 38], storeys: [1, 2], build: bricks, says: [BRIDGES, MADE('New bricks dry in stacks before the door.', 'Towns that have burned so often need bricks.')] },
  { ...town, id: 'bridge-town-carter', name: 'Carter’s', weight: 1.4, w: [30, 40], storeys: [1, 2], build: carter, says: [BRIDGES, MADE('A cart stands before a broad door.', 'Whatever the city eats crosses a bridge.')] },
  { ...town, id: 'bridge-town-cheese-shop', name: 'Cheese shop', weight: 0.8, w: [26, 36], storeys: [1, 3], build: cheese, says: [BRIDGES, MADE('Cheeses lie out under an awning.', 'A road full of travellers makes good trade.')] },
  { id: 'hamlet-hay-house', name: 'Farmhouse with a haystack', weight: 2, quarter: ['village'], bodies: ['stone'], roofs: [THATCH, SLATE], w: [34, 50], deep: [22, 27], storeys: [1, 2], pitch: [0.62, 0.72], build: byre, says: [...COUNTRY, MADE('Hay is stacked behind it.', 'These are farms.')] },
];
