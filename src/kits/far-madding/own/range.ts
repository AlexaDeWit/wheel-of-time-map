// More houses for a city that can't grow past its island. Gray stone and slate are told. These are other ways of living in them.
import type { House, Plot, Raise, Say } from '../../format';
import { backDoor, book, chimneys, entry, GRAY, hall, rows, SAYS, STONE, trap, type Hall } from '../build';
import { both, CROWDED, dwelling, EAVES, YARD } from '../houses';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const CRAFTS: Say = { what: 'In the back streets are butchers, candlemakers, barbers, tinsmiths, potters and coopers.', basis: 'book', src: book(22) };

/** An alley under the house leads to a court that several families share. */
function court(b: Raise, p: Plot) {
  const side = b.pick([-1, 1]), { front } = dwelling(b, p, { as: true, side, bare: true, chimney: [-0.4, 0.4] });
  front.put('alley-mouth', STONE, -side * p.w * 0.08, 0, 0.2, { size: [undefined, Math.min(9, p.h / p.storeys - 0.6), undefined], shade: GRAY * 1.08 });
  front.put('bench', 'wood', -side * (p.w / 2 - 4.5), 0, 1.6);
}
/** One room wide, with its stepped gables. */
function thin(b: Raise, p: Plot) { dwelling(b, p, { as: true, stepped: true, deepEaves: false, chimney: [0.4], hatch: true }); }
/** Barrels old and new before the doors of a cooper. */
function cooper(b: Raise, p: Plot) {
  const side = b.pick([-1, 1]), { front } = dwelling(b, p, { as: true, side, bare: true }), x = -side * p.w * 0.2, floor = p.h / p.storeys;
  front.put('barn-door', 'wood', x, 0, 0.2, { size: [9, Math.min(9.2, floor - 1), undefined], shade: 0.95 });
  for (const [u, y] of [[-3.6, 0], [-1.2, 0], [1.2, 0], [-2.4, 2.9], [0, 2.9]]) front.put('barrel', 'wood', x - side * (3.4 + u * 0.95), y, 3.2, { shade: b.between(0.85, 1.25) });
}
/** Low and broad, with three chimneys, and its windows too high to look in at. */
function baths(b: Raise, p: Plot) {
  const o: Hall = { ...p, as: true, shade: GRAY * 1.03 }, walls = hall(b, o), n = Math.floor(p.w / 9);
  entry(walls.front, 0, { foot: 0.5, high: Math.min(1, (p.h - 2.4) / 9.2), tone: 1.2 });
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (p.w - 2); if (Math.abs(x) > 6) walls.front.put('frame', STONE, x, p.h - 7.4, 0.2, { size: [undefined, 4.6, undefined], shade: GRAY * 1.14 }).put('sash', 'wood', x, p.h - 7.1, 0.3, { size: [undefined, 3.5, undefined], shade: 1.1 }); }
  backDoor(walls.back, p.w * 0.25); walls.back.put('firewood', 'wood', -p.w * 0.2, 0, 0.5, { size: [11, 6, undefined] });
  chimneys(b, o, [-0.3, 0, 0.3], 1.1);
}
/** Two great doors for wagons and horses, and hay above. */
function stable(b: Raise, p: Plot) {
  const o: Hall = { ...p, as: true, shade: GRAY * 0.98 }, walls = hall(b, o), { front } = walls, n = 2 * Math.floor(p.w / 20) + 1, mid = (n - 1) / 2;
  for (const s of [-1, 1]) front.put('coach-arch', STONE, s * p.w * 0.25, 0, 0.2, { size: [12.4, 12.4, undefined], shade: GRAY * 1.1 }).put('coach-doors', 'wood', s * p.w * 0.25, 0, 0.25, { size: [8.9, 11.1, undefined], shade: 0.95 });
  entry(front, 0, { foot: 0.3, high: 0.95, tone: 1.1 });
  rows(front, o, n, { skip: (k, i) => k < 2 && i !== mid || !k });
  front.put('trough', STONE, p.w * 0.25 + 1, 0, 7.5, { shade: GRAY }).put('hitchrail', 'wood', -p.w * 0.25, 0, 7.5);
  backDoor(walls.back, 6); chimneys(b, o, [0.43]); trap(walls.back, o, 0);
}

const NARROW: Say = MADE('A house can be one room wide and go up.', 'An island has only so much ground.');
export const range: readonly House[] = [
  { ...both, id: 'far-madding-court-house', name: 'Houses round a court', weight: 1.8, quarter: ['city'], w: [30, 42], deep: [28, 34], storeys: [2, 3], build: court, says: [SAYS.stone, CROWDED, SAYS.blind, MADE('An alley under the house leads to a court that several families share.', 'Some houses leave a little alley between them. Where it goes, and that many lead to a court, is ours.'), SAYS.sizes] },
  { ...both, id: 'far-madding-thin-house', name: 'Narrow house', weight: 1.4, quarter: ['city'], w: [18, 23], deep: [26, 32], storeys: [2, 3], build: thin, says: [SAYS.stone, CROWDED, SAYS.blind, NARROW, SAYS.windows, SAYS.sizes] },
  { ...both, id: 'far-madding-cooper', name: 'Cooper’s', weight: 0.8, quarter: ['city'], w: [28, 34], deep: [26, 32], storeys: [1, 2], build: cooper, says: [SAYS.stone, CROWDED, EAVES, CRAFTS, MADE('Barrels stand piled before the workshop doors.', 'Nothing tells what a cooper’s shop looks like.'), SAYS.sizes] },
  { ...both, id: 'far-madding-baths', name: 'Bath house', weight: 0.25, quarter: ['city'], w: [38, 48], deep: [28, 34], storeys: [1, 1], build: baths, says: [SAYS.stone, MADE('Three chimneys heat the water, and the windows are too high to look in at.', 'Few houses in such crowded streets would have room for a bath.'), SAYS.sizes] },
  { ...both, id: 'far-madding-stable', name: 'Stable by a market', weight: 1.6, quarter: ['inner'], w: [42, 56], deep: [32, 38], storeys: [2, 3], build: stable, says: [YARD, MADE('Two great doors for wagons, grooms on the floor above, and hay under the slates.', 'Stables are told of by the markets, and not what they look like.'), SAYS.sizes] },
];
