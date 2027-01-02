// More of what would stand in a town of Shienar. None is described in the books. They keep to what is told: steep roofs that come down almost
// to the ground, tall angled chimneys, and towns that are ready to be shut for a siege. The granary on its high sill, and the bath house with its
// own woodpile, we take from Norway and Finland.
import { SLATE } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { chimney, free, lamp, lowEaves, porch, slope, stones } from '../../borderland/build';
import { CLOTH, fits, house, SAYS } from '../houses';

const MADE = (what: string, why: string): Say[] => [...SAYS.slice(0, 3), { what, basis: 'guess', why }, { what: 'Sizes, and which wall is stone and which is boards.', basis: 'guess', why: 'The walls of houses are never described.' }];

/** One great room under the roof, with a door for wagons and a hatch over it. No one lives here, so nothing smokes. */
function granary(b: Raise, p: Plot) {
  const { w, deep, h, rise, body, roof } = p, R = { w, deep, h, rise }, shade = roof === 'wood' ? 1.15 : 1, sides = b.walls(w, deep), open = free(p);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 }).roof('shingles', roof, { w, deep, rise, up: h, as: 'roof', place: p.place, shade }).gables(body, { w, deep, rise, up: h, as: 'roof' });
  const edge = lowEaves(sides, R, roof, 3.2, { shade });
  for (const x of w > 44 ? [-0.24, 0.24] : [0]) { const z = porch(sides.front, R, x * w, body, roof, { door: 'door-wagon', wide: 10, high: 9.6, shade }); sides.front.put('steps', 'stone', x * w, -0.7, z, { size: [6.2, 1.1, 2], shade: 0.95 }); }
  lamp(sides.front, (w > 44 ? 0 : 0.3) * w, 5.4, slope(R).out(5.4) + 0.2);
  for (const k of ['left', 'right'] as const) if (open[k]) { if (body === 'stone') stones(sides[k], body, deep - 1.6, h); sides[k].put('door-wagon', 'wood', 0, h + rise * 0.3, 0.05, { size: [7.4, 7.4, 0.6] }).put('ladder-up', 'wood', 5.6, 0, 0.4); for (const x of [-0.28, 0.28]) sides[k].put('window-shuttered', 'wood', x * deep, h * 0.4, 0.1, { size: [4.6, 3.6, undefined] }); }
  for (const x of [-1, 1]) sides.front.put('barrel', 'wood', x * (w / 2 - 3), 0, edge + 1.8, { shade: 1.1 });
}
/** The forge stands under an awning by the street, for whoever has cast a shoe. */
function farrier(b: Raise, p: Plot) {
  const { sides, spare, edge, many } = house(b, p, { bare: true }), z = edge + 1.9, room = Math.min(11, p.w / many - 0.5);
  sides.front.put('awning', b.pick(CLOTH), spare, 4.6, slope(p).out(8) + 0.4, { size: [room, 4, 6], shade: 0.75 }).put('brazier', 'stone', spare - 2.6, 0, z, { seen: 3 }).put('anvil', 'wood', spare + 1.6, 0, z + 0.4);
  if (p.w > 35) sides.front.put('trough', 'stone', spare * 0.62, 0, z + 0.6, { size: [6, undefined, undefined] });
}
/** Steam, two chimneys, and more firewood than three houses burn. */
function baths(b: Raise, p: Plot) {
  const { sides, spare, edge } = house(b, p, { bare: true }), R = { w: p.w, deep: p.deep, h: p.h, rise: p.rise };
  for (const x of [-0.4, 0.4]) chimney(b, R, x * p.w, 0.6, 9, 'stone', 4.4);
  sides.front.put('firewood', 'wood', spare, 0, edge + 0.4, { size: [8.4, 4.4, undefined] });
  if (p.w > 45) sides.front.put('barrel', 'wood', spare * 0.3, 0, edge + 2.2, { size: [2.7, 3.5, 2.7] }).put('barrel', 'wood', spare * 0.3 + 3.4, 0, edge + 2.4, { size: [2.7, 3.5, 2.7], shade: 0.9 });
}

export const range: House[] = [
  { id: 'shienar-granary', name: 'Granary', weight: 0.8, ...fits, bodies: ['stone', 'wood'], w: [34, 56], storeys: [1, 1], build: granary, says: MADE('Doors wide enough for a wagon, a hatch high in the gable, and no chimney.', 'A walled town so near the Blight has to outlast a siege on what it has stored.') },
  { id: 'shienar-farrier', name: 'Farrier’s', weight: 0.8, ...fits, bodies: ['stone', 'wood'], w: [30, 48], build: farrier, says: MADE('A forge and an anvil stand under an awning by the street.', 'Shienar fights on horseback, and a horse needs new shoes every few weeks.') },
  { id: 'shienar-bath-house', name: 'Bath house', weight: 0.5, ...fits, bodies: ['stone'], roofs: ['wood', SLATE], w: [38, 56], build: baths, says: [...SAYS.slice(0, 3), { what: 'Three chimneys and a great stack of firewood stand by it.', basis: 'guess', why: 'Shienarans bathe together, men and women alike, as Rand finds out in the keep. A town would have such baths as well.' }] },
];
