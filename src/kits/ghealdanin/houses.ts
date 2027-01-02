// The ordinary houses of Ghealdan: a hill village, a farm, the crowded town and its shops, the huts before its walls, and
// the tall houses of merchants.
import type { House, Plot, Raise, Say } from '../format';
import { along, chimneys, DARK, entry, frieze, hall, hang, lamp, open, rows, SAYS, scrolled, SLATE, THATCH, TILE, type Hall } from './build';

const book = (b: string, ch: number) => [{ book: b, ch }];
const from = (p: Plot, more: Partial<Hall> = {}): Hall => ({ ...p, as: true, ...more });
const bays = (p: Plot, each: number) => Math.max(2, Math.floor(p.w / each));
const middle = (p: Plot, n: number, i: number) => ((i + 0.5) / n - 0.5) * p.w;

/** Low and broad, its door a little off the middle and the bigger windows where the hearth is. */
/** Says where its back door is. */
export function village(b: Raise, p: Plot) {
  const o = from(p), walls = hall(b, o), n = bays(p, 9.2), door = n > 2 ? 1 + Math.floor(b.rng() * (n - 2)) : Math.floor(b.rng() * 2), floor = p.h / p.storeys;
  rows(walls.front, o, p.w, n, (k) => (k ? 'slit' : 'mullion'), (k, i) => !k && i === door);
  rows(walls.back, o, p.w, n, () => 'slit', (k, i) => (!k && i === n - 1 - door) || (i + k) % 2 === 1);
  entry(walls.front, middle(p, n, door), { foot: 0.6, high: Math.min(1, (floor - 0.8) / 9.1), tone: b.between(0.9, 1.25) });
  walls.back.put('door', 'wood', middle(p, n, n - 1 - door), 0.3, 0.3, { size: [3.6, 6.8, undefined], shade: 0.9 });
  for (const k of open(o).slice(2)) { walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.18, 0.2); if (b.rng() < 0.4) walls[k].put('firewood', 'wood', along(k, o) * 0.12, 0, 0.5, { size: [9, 4.4, undefined], shade: b.between(0.85, 1) }); }
  if (b.rng() < 0.45) walls.front.put('bench', 'wood', middle(p, n, door ? 0 : 1), 0, 1.5, { size: [4.6, undefined, undefined] });
  if (b.rng() < 0.3) walls.front.put('barrel', 'wood', middle(p, n, door) + 4.6, 0, 1.8);
  chimneys(b, o, p.w > 34 && p.place === 'alone' ? [-0.43, 0.43] : [b.pick([-0.42, 0.42])]);
  return middle(p, n, n - 1 - door);
}
/** A town house of two or three floors. A shop has its counter on the street and its trade on a board. */
export function town(b: Raise, p: Plot, shop: boolean, bare = false, /** Where a stair leads to a door on the first floor. */ above?: (beside: number) => number) {
  const o = from(p, { shade: b.between(0.9, 1.1) }), walls = hall(b, o), { front, back } = walls, floor = p.h / p.storeys, n = bays(p, 8.8), s = b.pick([-1, 1]), door = s < 0 ? 0 : n - 1, at = middle(p, n, door), tone = b.between(0.85, 1.3);
  // Room on the street floor beside the door: how wide, and its middle.
  const room = p.w / 2 + Math.abs(at) - 4.6, beside = -s * (p.w / 2 - 0.5 - room / 2), wide = Math.min(16, p.w - 10.5), sx = -s * (p.w / 2 - wide / 2 - 1.4);
  entry(front, shop ? s * (p.w / 2 - 4.2) : at, { foot: 0.5, high: Math.min(0.96, (floor - 0.7) / 9.1), tone });
  if (shop) front.put('shopfront', 'wood', sx, 0, 0.3, { size: [wide, Math.min(8.8, floor - 0.5), undefined], shade: tone });
  rows(front, o, p.w, n, (k) => (k < 2 ? 'mullion' : 'slit'), (k, i) => (k === 1 && above !== undefined && Math.abs(middle(p, n, i) - above(beside)) < 6) || (!k && (shop || bare || i === door)));
  rows(back, o, p.w, Math.max(2, n - 1), () => 'slit', (k, i) => !k && i === 0);
  back.put('door', 'wood', middle(p, Math.max(2, n - 1), 0), 0.3, 0.3, { size: [3.6, 6.8, undefined], shade: 0.9 });
  for (let k = 1; k < p.storeys; k++) front.bays('band', 'stone', p.w, k * floor - 0.1, { z: 0.12, shade: 1.1 });
  for (const k of open(o).slice(2)) walls[k].put('slit', 'stone', 0, p.h + 0.6, 0.15, { size: [2.8, 3.7, undefined], shade: 1.05 });
  if (shop) {
    const [board, mat, tone] = b.pick([['trade-knife', 'metal', 0.9], ['trade-cloth', 'sail', 0.95], ['trade-scales', 'metal', 1], ['trade-razor', 'metal', 0.95], ['trade-pot', DARK, 1], ['trade-lamp', 'metal', 1], ['trade-boot', 'wood', 0.75]] as const);
    hang(front, s * (p.w / 2 - 8.6), floor + 0.6, [[board, mat, tone]], b.pick(['whitestone', 'wood']));
  } else if (!bare && b.rng() < 0.4) front.put('barrel', 'wood', at - s * 4.8, 0, 1.8);
  chimneys(b, o, [p.place === 'left' ? -0.42 : 0.42]);
  return { walls, floor, s, beside, room };
}
/** A tall house with scrollwork, standing by itself. */
function mansion(b: Raise, p: Plot) {
  const o = from(p, { rough: false, shade: 1.12, corners: ['front'] }), walls = hall(b, o), floor = p.h / p.storeys, n = Math.max(3, 2 * Math.floor(p.w / 22) + 1), mid = (n - 1) / 2;
  scrolled(walls, o, ['front', 'left', 'right']);
  rows(walls.front, o, p.w * 0.97, n, (k) => (k === p.storeys - 1 ? 'mullion' : 'mullion-great'), (k, i) => !k && i === mid, frieze(o)); rows(walls.back, o, p.w, 3, () => 'mullion', (k, i) => k !== 1 && i === 1, frieze(o));
  for (const k of open(o).slice(2)) rows(walls[k], o, p.deep, 2, () => 'mullion', (f, i) => f === 2 && i === 1);
  entry(walls.front, 0, { foot: 0.8, high: Math.min(1.1, (floor - 1) / 9.1), tone: 1.15 }); walls.back.put('door', 'wood', 0, 0.3, 0.3);
  lamp(walls.front, 4.8, 5.6);
  for (let k = 1; k < p.storeys; k++) walls.front.bays('band', 'stone', p.w + 0.4, k * floor - 0.2, { z: 0.12, shade: 1.2 });
  chimneys(b, o, [-0.44, 0.44], 1.2);
}
/** Whatever could be had: split trunks, brush for a roof, a blanket for a door. */
function hut(b: Raise, p: Plot) {
  const o = from(p, { body: p.body }), walls = hall(b, o);
  for (const k of open(o)) { const wide = along(k, o); if (wide > 8) walls[k].bays('planks', 'wood', wide, 0, { size: [undefined, Math.min(p.h, 14), undefined], shade: b.between(0.8, 1.1) }); }
  walls.front.put('patch', 'sail', -p.w * 0.2, 0.2, 0.3, { size: [4.6, 6.6, undefined], shade: b.between(0.6, 0.85) });
  for (const k of open(o).slice(1)) if (b.rng() < 0.7) walls[k].put('patch', 'sail', b.between(-1.5, 1.5), b.between(0.6, 3), 0.3, { size: [b.between(4.6, 9), b.between(4.5, 6.5), undefined], shade: b.between(0.55, 0.95) });
  if (b.rng() < 0.75) walls.front.put('crates', 'wood', p.w * 0.27, 0, 0.5, { size: [b.between(3.6, 6), b.between(4, 7), undefined], shade: b.between(0.8, 1.15) });
  if (b.rng() < 0.4) walls.front.put('firewood', 'wood', p.w * 0.25, 0, 4.4, { size: [5.2, 3.4, undefined], turn: 0.3 });
}
/** Bulky, with few openings: a wide door below and a hatch over it. */
export function store(b: Raise, p: Plot) {
  const o = from(p), walls = hall(b, o), n = Math.round(p.w / 11), x = b.pick([-0.18, 0, 0.18]) * p.w;
  walls.front.put('barn-door', 'wood', x, 0, 0.3, { size: [10, 9, undefined], shade: 0.95 });
  if (p.storeys > 1) walls.front.put('hoist', 'wood', x, p.h / 2 - 0.5, 0.2, { size: [5.6, 10, undefined] });
  for (const k of ['front', 'back'] as const) for (let i = 0; i < n; i++) { const u = middle(p, n, i); if (k === 'back' || Math.abs(u - x) > 8) walls[k].put('slit', 'stone', u, p.h - 5.4, 0.2, { size: [2.6, 3.4, undefined] }); }
  for (let i = 0; i < 3; i++) if (b.rng() < 0.6) walls.front.put('barrel', 'wood', x + 8 + i * 2.4, 0, 2, { shade: b.between(0.85, 1.1) });
  if (b.rng() < 0.6) walls.front.put('crates', 'wood', x - 9, 0, 0.8);
  return { walls, x };
}

export const JARRA: Say[] = [
  { what: 'Gray stone houses under slate crowd together on a few narrow, muddy streets that cling to a hillside.', basis: 'book', src: book('TDR', 8) },
  SAYS.upland,
  { what: 'One floor or two, and where the doors, hearths and benches are.', basis: 'guess', why: 'Only the stone, the slate and the crowding are told.' },
];
export const SAMARA: Say[] = [
  { what: 'Gray shops, houses and taverns line narrow streets paved with rough, rounded stones.', basis: 'book', src: [...book('TFoH', 39), ...book('TFoH', 40)] },
  { what: 'Taverns have slate roofs and stables thatch. Some of the taller buildings have thatch or tile.', basis: 'book', src: [...book('TFoH', 37), ...book('TFoH', 39)] },
  { what: 'Two or three storeys, no more, yet the streets are so narrow that they lie in shadow.', basis: 'book', src: book('TFoH', 39) },
  SAYS.upland,
];
export const houses: House[] = [
  { id: 'jarra-house', name: 'House in Jarra', weight: 5, quarter: ['village'], bodies: ['stone'], roofs: [SLATE], w: [26, 42], deep: [20, 26], storeys: [1, 2], pitch: [0.62, 0.76], says: JARRA, build: village },
  {
    id: 'ghealdan-farmhouse', name: 'Farmhouse', weight: 2, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [30, 44], deep: [19, 24], storeys: [1, 1], pitch: [0.78, 0.9], build: village,
    says: [{ what: 'The farmhouses are scattered, and thatched.', basis: 'book', src: book('TPoD', 7) }, { what: 'The walls are rough stone.', basis: 'inferred', src: book('TPoD', 7), why: 'One farm that burned had them, house and barn alike.' }, { what: 'Higher in the hills they are of gray stone too, on ridges and hilltops.', basis: 'book', src: book('TDR', 7) }, SAYS.upland, SAYS.sizes],
  },
  { id: 'samara-house', name: 'House in Samara', weight: 5, quarter: ['city'], bodies: ['stone'], roofs: [SLATE, SLATE, TILE, THATCH], w: [24, 38], deep: [24, 32], storeys: [2, 3], pitch: [0.6, 0.72], says: SAMARA, build: (b, p) => { town(b, p, false); } },
  {
    id: 'samara-shop', name: 'Shop in Samara', weight: 4, quarter: ['city'], bodies: ['stone'], roofs: [SLATE, SLATE, TILE], w: [26, 36], deep: [24, 32], storeys: [2, 3], pitch: [0.6, 0.72], build: (b, p) => { town(b, p, true); },
    says: [{ what: 'Its sign has no words, only what it sells: a knife and scissors, a bolt of cloth, a goldsmith’s scales, a razor, a pot, a lamp or a boot.', basis: 'book', src: book('TFoH', 39) }, ...SAMARA, { what: 'The counter that lets down onto the street.', basis: 'guess', why: 'The books describe the signs and not the shopfronts.' }],
  },
  {
    id: 'samara-hut', name: 'Hut outside Samara', weight: 6, quarter: ['outer'], bodies: ['wood'], roofs: [THATCH], w: [14, 20], deep: [13, 17], storeys: [1, 1], pitch: [0.7, 0.9], build: hut,
    says: [{ what: 'Villages of huts and rough shanties have sprung up on every side of the town wall, full of the Prophet’s followers. For miles around every tree was cut to build them or to burn.', basis: 'book', src: book('TFoH', 37) }, { what: 'Split trunks, blankets and packing cases went into the shelters, and brush into their roofs.', basis: 'guess', why: 'That they used the trees is told, and little more.' }],
  },
  {
    id: 'samara-warehouse', name: 'Warehouse by the docks', weight: 1, quarter: ['outer'], bodies: ['stone'], roofs: [SLATE], w: [38, 52], deep: [26, 32], storeys: [1, 2], pitch: [0.56, 0.66], build: (b, p) => { store(b, p); },
    says: [{ what: 'Samara has three stone docks, and behind them a few small warehouses, also of stone, with slate roofs.', basis: 'book', src: book('TFoH', 48) }, { what: 'Wide doors, high narrow windows and a hoist.', basis: 'guess', why: 'Goods need a way in, and thieves should not have one.' }],
  },
  {
    id: 'bethal-mansion', name: 'Merchant’s house in Bethal', weight: 3, quarter: ['inner'], bodies: ['stone'], roofs: [SLATE], w: [48, 60], deep: [30, 38], storeys: [3, 3], pitch: [0.58, 0.68], build: mansion,
    says: [{ what: 'Half a dozen tall stone buildings rise over the slate roofs of Bethal. From a ridge far off Perrin takes them for small palaces or the homes of rich merchants.', basis: 'book', src: book('TPoD', 7) }, { what: 'Scrollwork runs along the eaves and gables.', basis: 'inferred', src: book('TFoH', 39), why: 'A merchant’s fine house in Samara has it.' }, { what: 'The houses have three storeys and wide windows. The largest has towers, which are not built yet.', basis: 'guess', why: 'Seen only from a ridge far off. This follows the fine house in Samara.' }],
  },
];
