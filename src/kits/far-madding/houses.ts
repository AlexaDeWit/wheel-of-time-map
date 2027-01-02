// The ordinary houses of Far Madding: the crooked back streets, the banks and stores round the Strangers' Markets, and the
// village at the far end of a bridge.
import type { House, Plot, Raise, Say } from '../format';
import { backDoor, book, chimneys, DARK, entry, GRAY, hall, hang, lamp, rows, SAYS, SLATE, STONE, trap, type Hall, type Walls } from './build';

type Trade = Parameters<typeof hang>[3][number];
export const TRADES: readonly Trade[] = [['trade-knife', 'metal', 0.9], ['trade-cloth', 'sail', 0.95], ['trade-scales', 'metal', 1], ['trade-pot', DARK, 1], ['trade-lamp', 'metal', 1]];
type Lot = Omit<Plot, 'body' | 'roof'>;
const middle = (p: Lot, n: number, i: number) => ((i + 0.5) / n - 0.5) * (p.w - 1.5);
/** On which floors, and how, a dwelling differs. */
interface Ways { as?: boolean; /** A shop on the ground floor, with what its sign shows. */ trade?: Trade; /** Where its door is: -1 or 1. */ side?: number; deepEaves?: boolean; chimney?: readonly number[]; hatch?: boolean; /** Gables that go up in steps. */ stepped?: boolean; /** No window on the street floor: something else stands beside the door. */ bare?: boolean }

/** A house or shop on a narrow street. Only its front has windows. */
export function dwelling(b: Raise, p: Lot, { as = false, trade, side = b.pick([-1, 1]), deepEaves = p.storeys < 3, chimney, hatch = b.rng() < 0.5, stepped = false, bare = false }: Ways = {}): Walls {
  const o: Hall = { ...p, as, eaves: deepEaves, stepped, shade: GRAY * b.between(0.93, 1.08) }, walls = hall(b, o), { front, back } = walls, floor = p.h / p.storeys, n = Math.max(2, Math.floor(p.w / 8)), at = side * (p.w / 2 - 4.4), tone = b.between(0.85, 1.35);
  entry(front, at, { foot: 0.5, high: Math.min(1, (floor - (p.storeys === 1 ? 2 : 0.9)) / 9.2), tone });
  if (trade) {
    const room = p.w - 9.4, wide = Math.min(11, room), many = room > 17 ? 2 : 1; for (let i = 0; i < many; i++) front.put('shop-window', 'wood', -side * (p.w / 2 - 0.9 - (room * (i + 0.5)) / many), 0, 0.2, { size: [Math.min(wide, room / many - 0.5), Math.min(8.1, floor - 1), undefined], shade: tone });
    hang(front, at - side * 4.1, Math.min(floor + 0.4, p.h - 4.9), [trade], 'wood');
  }
  const skip = (k: number, i: number) => !k && (!!trade || bare || Math.abs(middle(p, n, i) - at) < 6);
  rows(front, o, n, { skip, pairs: (k) => p.storeys < 3 && !trade && k === 0 && p.w / n > 9.4 });
  for (let k = 1; k < p.storeys; k++) front.bays('band', STONE, p.w, k * floor - 0.4, { z: 0.14, shade: GRAY * 1.1, seen: 3 });
  backDoor(back, side * p.w * 0.25);
  if (hatch) trap(back, o, side * p.w * 0.2);
  chimneys(b, o, chimney ?? [p.place === 'left' ? -0.44 : 0.44]);
  return walls;
}
const house = (b: Raise, p: Plot) => { const w = dwelling(b, p, { as: true }); if (b.rng() < 0.3) w.front.put('bench', 'wood', 0, 0, 1.6, { size: [4, undefined, undefined] }); };
const shop = (b: Raise, p: Plot) => { dwelling(b, p, { as: true, trade: b.pick(TRADES) }); };
const flats = (b: Raise, p: Plot) => { dwelling(b, p, { as: true, trade: b.rng() < 0.6 ? b.pick(TRADES) : undefined, chimney: p.place === 'alone' ? [-0.42, 0.42] : [0.42] }); };
/** Of one or two floors, standing by itself, with a lean wall of firewood. */
const village = (b: Raise, p: Plot) => { const w = dwelling(b, p, { as: true, hatch: false }); if (b.rng() < 0.5) w.right.put('firewood', 'wood', 0, 0, 0.5, { size: [9, 4.4, undefined] }); if (b.rng() < 0.5) w.front.put('barrel', 'wood', 0, 0, 1.8); };
/** A banker's: tall, even, with double windows and stepped gables. */
function bank(b: Raise, p: Plot) {
  const o: Hall = { ...p, as: true, stepped: true, shade: GRAY * 1.06 }, walls = hall(b, o), n = 2 * Math.floor(p.w / 20) + 1, mid = (n - 1) / 2, floor = p.h / p.storeys;
  rows(walls.front, o, n, { skip: (k, i) => !k && i === mid, pairs: (k, i) => k === 1 && i !== mid });
  entry(walls.front, 0, { foot: 0.9, high: Math.min(1.15, (floor - 1) / 9.2), tone: 1.2 }); lamp(walls.front, 4.8, 5.6);
  for (let k = 1; k < p.storeys; k++) walls.front.put('box', STONE, 0, k * floor - 0.4, 0.3, { size: [p.w, 0.8, 0.7], shade: GRAY * 1.16, seen: 3 });
  backDoor(walls.back, 6); chimneys(b, o, [-0.43, 0.43], 1.15);
}
/** Blocky, and not one window to the street: a great door, and a hatch with its hoist. */
function store(b: Raise, p: Plot) {
  const o: Hall = { ...p, as: true, shade: GRAY * 0.96 }, walls = hall(b, o), x = b.pick([-0.2, 0, 0.2]) * p.w, floor = p.h / p.storeys;
  walls.front.put('coach-arch', STONE, x, 0, 0.2, { size: [12.4, 12.4, undefined], shade: GRAY * 1.1 }).put('coach-doors', 'wood', x, 0, 0.25, { size: [8.9, 11.1, undefined], shade: 0.95 });
  if (p.storeys > 2) walls.front.put('hoist', 'wood', x, p.h - 11.5, 0.2, { size: [5.4, 9.4, undefined] }); else if (floor > 9) walls.front.put('box', STONE, x, 13, 0.3, { size: [7, 0.8, 0.8], shade: GRAY * 1.1, seen: 2 });
  for (let i = 0; i < 3; i++) if (b.rng() < 0.6) walls.front.put('barrel', 'wood', x + 9 + i * 2.5, 0, 2, { shade: b.between(0.85, 1.1) });
  if (b.rng() < 0.6) walls.front.put('crates', 'wood', x - 10, 0, 0.8); trap(walls.back, o, 0);
}

export const CROWDED: Say = { what: 'Shops and houses, mostly of two storeys, line narrow, twisting streets. Some are hard against each other and some leave a little alley.', basis: 'book', src: book(33) };
export const EAVES: Say = { what: 'The roofs of low houses reach far out, and people shelter from the rain below them.', basis: 'book', src: book(32, 33) };
const HATCH: Say = { what: 'The trapdoor in the slates is for whoever mends them.', basis: 'inferred', src: book(33), why: 'Zeram’s roof has one, with metal round it to keep the water out, and Rand expected it.' };
export const YARD: Say = { what: 'Round the three markets where foreigners may trade are tall houses of bankers, slate-roofed inns, warehouses, stables and wagon yards, all mixed together and all of stone.', basis: 'book', src: book(22) };
export const both = { bodies: [STONE], roofs: [SLATE], pitch: [0.5, 0.58] as const };
export const houses: House[] = [
  { ...both, id: 'far-madding-house', name: 'House in Far Madding', weight: 5, quarter: ['city'], w: [22, 32], deep: [26, 32], storeys: [1, 2], says: [SAYS.stone, CROWDED, EAVES, SAYS.blind, HATCH, SAYS.windows, SAYS.sizes], build: house },
  {
    ...both, id: 'far-madding-shop', name: 'Shop in Far Madding', weight: 5, quarter: ['city'], w: [22, 32], deep: [26, 32], storeys: [1, 2], build: shop,
    says: [SAYS.stone, CROWDED, EAVES, { what: 'The shop window is small, with bubbled panes. A cutler shows scissors and knives in it, fixed to a board.', basis: 'book', src: book(33) }, { what: 'In the back streets are butchers, candlemakers, barbers, tinsmiths, potters and coopers.', basis: 'book', src: book(22) }, SAYS.blind, { what: 'The boards that show a trade.', basis: 'guess', why: 'The books speak of inn signs here and not of shop signs.' }, SAYS.windows, SAYS.sizes],
  },
  {
    ...both, id: 'far-madding-apartments', name: 'Apartments over the shops', weight: 2, quarter: ['city'], w: [26, 34], deep: [28, 34], storeys: [3, 4], build: flats,
    says: [{ what: 'Narrow apartment houses of stone, three and four storeys high, tower over the shops on the crooked back streets.', basis: 'book', src: book(22) }, SAYS.blind, SAYS.windows, { what: 'Most have a shop on the ground floor.', basis: 'inferred', src: book(33), why: 'Zeram lets the floor above his shop, and the seamstress works on the ground floor of her building.' }, SAYS.sizes],
  },
  {
    ...both, id: 'far-madding-bank', name: 'Banker’s house by a market', weight: 4, quarter: ['inner'], w: [42, 58], deep: [32, 38], storeys: [3, 4], build: bank,
    says: [YARD, { what: 'Banking and trade are for women only.', basis: 'book', src: book(32) }, SAYS.blind, { what: 'Stepped gables, double windows and an even front.', basis: 'history', read: SAYS.windows.read, why: 'The novel calls them tall and no more. A merchant’s house in old Edinburgh had such gables and paired windows.' }, SAYS.sizes],
  },
  {
    ...both, id: 'far-madding-warehouse', name: 'Warehouse by a market', weight: 3, quarter: ['inner'], w: [42, 58], deep: [32, 38], storeys: [2, 3], build: store,
    says: [YARD, { what: 'The warehouses are blocky and have no windows.', basis: 'book', src: book(22) }, { what: 'The great door, the hoist and the hatch under the eaves.', basis: 'guess', why: 'Goods must get in somehow.' }, SAYS.sizes],
  },
  {
    ...both, id: 'far-madding-village-house', name: 'House in the village by the bridge', weight: 1, quarter: ['village'], w: [26, 38], deep: [22, 28], storeys: [1, 2], pitch: [0.56, 0.7], build: village,
    says: [{ what: 'At the end of the spit, between the road and the water, lies a village of gray stone houses under darker slate.', basis: 'book', src: book(23) }, { what: 'Deep eaves, and no windows but in front.', basis: 'inferred', src: book(32, 33), why: 'Houses in the city are like that.' }, SAYS.windows, SAYS.sizes],
  },
];
