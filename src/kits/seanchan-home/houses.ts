// The ordinary houses of Seanchan: white walls in lacquered frames, under plates. Nobody in the books describes one.
import { THATCH } from '../../layers/settlements/kits';
import { signs, type House, type Plot, type Raise, type Say } from '../format';
import { BOOK, FILL, SIDES, along, bays, lay, plated, rowRoof, skirt, spread } from './build';
import { settle } from '../travelers/stuffs';
import { BLACK, GOLD, GRAY, GREEN, OAK, PALE, PAPER, RED, TEAL_ROOF, RED_ROOF, GREEN_ROOF, sheen, type Paint } from './stuffs';

interface Kind { row?: boolean; shop?: 'emblem-bowl' | 'emblem-cloth'; farm?: boolean; fine?: boolean; /** Work goes on before the door: no walk, and the rest of the front stays bare. */ work?: boolean; /** A garden takes the place of the walk. */ open?: boolean }
/** Each household keeps to one lacquer. */
const COATS: readonly Paint[] = [RED, RED, BLACK, GREEN];
export function house(b: Raise, p: Plot, { row = false, shop, farm = false, fine = false, work = false, open: garden = false }: Kind) {
  const { w, deep, h, rise, storeys, body, roof, place } = p, t = { w, deep, rise, up: h }, floor = h / storeys, sides = b.walls(w, deep), coat = farm ? OAK : b.pick(COATS);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 });
  if (row) rowRoof(b, t, roof, body, { as: 'roof', place }); else plated(b, t, roof, { as: 'roof' });
  const open = { front: true, back: true, left: place === 'alone' || place === 'left', right: place === 'alone' || place === 'right' }, many = Math.max(2, Math.round(w / 13)), xs = spread(many, w), at = work ? (b.rng() < 0.5 ? 0 : many - 1) : Math.floor(b.rng() * many), rear = many - 1 - at;
  for (const k of SIDES) if (open[k]) {
    const wall = sides[k], ends = k === 'left' || k === 'right', long = along(k, w, deep), here = ends ? spread(Math.round(deep / 17), deep) : xs, bay = long / here.length;
    bays(wall, 'plinth', GRAY, long, 0, { size: [undefined, 1.6, undefined], seen: 4 });
    for (let s = 0; s < storeys; s++) {
      here.forEach((x, i) => {
        if (!farm || !ends) lay(wall, 'frame', coat, x, s * floor, 0, { size: [bay, floor, undefined], seen: 5 });
        if (!s && !ends && i === (k === 'front' ? at : rear)) { lay(wall, 'door', coat, x, k === 'front' && !shop ? 1.1 : 0.5, 0.15, { size: [5.2, Math.min(7.4, floor - 2.3), undefined] }); return; }
        if (shop && !s && k === 'front') { lay(wall, 'shop', OAK, x, 0.3, 0.3, { size: [Math.min(12.5, bay - 1), floor - 1.6, undefined] }); lay(wall, 'wares', i % 2 ? RED : BLACK, x, 0.3, 0.3, { size: [Math.min(12.5, bay - 1), 7 * (floor - 1.6) / 8, undefined], shade: 1.1 }); return; }
        if (work && !s && k === 'front') return;
        if (farm && (ends || (i + s) % 2)) return;
        if ((ends || (k === 'back' && storeys > 1)) && (i + s) % 2) return;
        lay(wall, 'lattice', PAPER, x, s * floor + 2.4, 0.1, { size: [Math.min(8, bay - 3.4), Math.min(5.4, floor - 4.4), undefined], shade: 0.95 });
      });
    }
  }
  const { front } = sides;
  const eave = storeys > 1 ? floor - 1.35 : floor - 2;
  if (!shop && !work && !garden) front.bays('veranda', (farm ? OAK : PALE)[0], w, 0, { size: [undefined, eave + 0.15, 5.5], seen: 4, shade: farm ? 0.95 : 1.05 });
  if (fine && !row && storeys > 1) for (let s = 1; s < storeys; s++) skirt(b, w, deep, s * floor - 1.35, 6.6, 3, roof);
  else front.bays('skirt', roof, w, eave, { size: [undefined, 3, shop || work || garden ? 5.2 : 6.6], seen: 4, shade: sheen(roof) });
  const side = at * 2 < many ? 1 : -1;
  lay(front, 'tally', PALE, xs[at] - side * 3.9, 3.6, 0.12, { seen: 2 });
  if (shop) signs(front, xs[at] + side * 3.6, storeys > 1 ? floor + 2.4 : floor - 3.4, [[shop, shop === 'emblem-bowl' ? RED[0] : GOLD[0], 1.3]], 'whitestone');
  if (fine) for (const s of [-1, 1]) lay(front, 'lantern', BLACK, xs[at] + s * 3.3, 6, 0.5), front.put('lamplight', 'glow', xs[at] + s * 3.3, 6.15, 1.2, { seen: 1 });
  lay(b, 'vent', body === 'wood' ? OAK : ['whitestone', 0.95], (row ? 0.2 : 0.02) * w, h + rise - 1.9, 0, { size: [fine ? 9 : 7.2, undefined, undefined], seen: 4 });
  if (farm) { lay(sides.back, 'firewood', OAK, xs[rear] + side * 8, 0, 0.5, { size: [7, 4, undefined] }); lay(front, 'jar', RED, xs[at] + side * 4, 0, 7.4, { seen: 2 }); }
  settle(b.parts);
  // Room on the street floor beside the door: its middle, and how wide.
  const room = w / 2 + Math.abs(xs[at]) - 3.6;
  return { sides, floor, at: xs[at], side, coat, beside: side * (w / 2 - 0.5 - room / 2), room };
}
export const SAYS: Say[] = [BOOK.none, BOOK.lacquer, FILL.plates, FILL.lattice, FILL.vent,
  { what: 'A painted board by the door names the household and whoever owns it.', basis: 'guess', why: 'In Seanchan everyone has an exact place, many people are property, and the Seekers want to know it all.' },
  { what: 'A walk under deep eaves runs along the front.', basis: 'guess', why: 'Seandar lies about as far south as Ebou Dar on our map, and it was never cold in Bethamin’s home village (WH 20). Shade matters there.' },
];
const SHOP: Say[] = [{ what: 'Shops open their whole front over a counter, and a painted sign shows what they sell.', basis: 'guess', why: 'Furyk Karede’s parents were weavers, owned by a craftsman (CoT 4). Their shops are not described.' }];
export const fits = { w: [30, 50], deep: [26, 36], pitch: [0.54, 0.64], roofs: [TEAL_ROOF, RED_ROOF, GREEN_ROOF], bodies: ['whitestone', 'whitestone', 'wall'] } as const;
export const narrow = { ...fits, w: [22, 36] } as const;
const PLUME: Say = FILL.rank;

export const houses: House[] = [
  { id: 'farmhouse', name: 'Farmhouse', weight: 5, quarter: ['village'], shape: 'hip', ...fits, w: [32, 48], storeys: [1, 1], bodies: ['wood', 'wood', 'wall'], roofs: [GREEN_ROOF, THATCH],
    says: [BOOK.none, { what: 'Farmers build in wood, with a broad walk in front and little paint.', basis: 'guess', why: 'Settlers bring farm tools and plants of their own across the ocean (WH 1), but no farm at home is described.' }, FILL.vent, { what: 'In some villages it is a feast day when the sul’dam come to test the girls.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] }],
    build(b, p) { house(b, p, { farm: true }); } },
  { id: 'village-house', name: 'Village house', weight: 4, quarter: ['village', 'outer'], shape: 'hip', ...fits, storeys: [1, 2], says: SAYS, build(b, p) { house(b, p, {}); } },
  { id: 'row-house', name: 'House in a row', weight: 5, quarter: ['outer', 'city'], ...narrow, storeys: [2, 3], says: SAYS, build(b, p) { house(b, p, { row: true }); } },
  { id: 'town-house', name: 'Town house', weight: 5, quarter: ['city'], shape: 'hip', ...fits, storeys: [2, 4], says: [...SAYS, PLUME], build(b, p) { house(b, p, {}); } },
  { id: 'lacquer-shop', name: 'Lacquerer’s shop', weight: 2, quarter: ['outer', 'city'], ...narrow, storeys: [2, 3], says: [...SAYS, ...SHOP], build(b, p) { house(b, p, { row: true, shop: 'emblem-bowl' }); } },
  { id: 'weaver-shop', name: 'Weaver’s shop', weight: 2, quarter: ['village', 'outer', 'city'], ...narrow, storeys: [1, 3], says: [...SAYS, ...SHOP], build(b, p) { house(b, p, { row: true, shop: 'emblem-cloth' }); } },
  { id: 'eaved-house', name: 'House with an eave to each floor', weight: 5, quarter: ['inner'], shape: 'hip', ...fits, w: [38, 54], storeys: [2, 2], bodies: ['whitestone'], says: [...SAYS, PLUME, BOOK.screens], build(b, p) { house(b, p, { fine: true }); } },
  { id: 'officers-house', name: 'Officer’s house', weight: 2, quarter: ['inner'], shape: 'hip', ...fits, w: [40, 56], storeys: [1, 2], bodies: ['whitestone'], roofs: [TEAL_ROOF, GREEN_ROOF], says: [...SAYS, PLUME, { what: 'A common soldier can be raised to the Blood, though rarely.', basis: 'book', src: [{ book: 'TPoD', ch: 24 }, { book: 'World', ch: 17 }, { book: 'Companion' }] }], build(b, p) { house(b, p, { fine: true }); } },
];
