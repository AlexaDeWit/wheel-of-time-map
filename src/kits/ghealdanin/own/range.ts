// More houses for Ghealdan's hills and towns. Gray stone under slate, goats and sheep, and crowded streets are told. The trades are ours.
import { dormer } from '../../andor/shell';
import type { House, Plot, Raise, Say } from '../../format';
import { chimneys, SAYS, SLATE, THATCH, TILE } from '../build';
import { JARRA, SAMARA, store, town, village } from '../houses';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const GOATS: Say = { what: 'Farms here keep goats, behind high walls of stone.', basis: 'book', src: [{ book: 'TPoD', ch: 7 }] };

/** A stair of stone outside leads to a home of its own on the floor above. */
function stairs(b: Raise, p: Plot) {
  const { walls: { front }, floor, s, beside } = town(b, p, false, true, (x) => x + 5.2);
  front.from(beside, 0, 0.3).put('stair', 'stone', 0, 0, 0, { size: [Math.min(17, 1.5 * floor), floor, undefined], turn: 0 });
  front.put('doorway', 'stone', beside + 5.2, floor, 0.2, { size: [5.6, 7.6, undefined] }).put('door', 'wood', beside + 5.2, floor, 0.26, { size: [3.3, 6.2, undefined] });
  if (s > 0) front.put('barrel', 'wood', -p.w / 2 + 2, 0, 1.8);
}
/** Wool comes in by the barn door and goes up by the hoist. */
function wool(b: Raise, p: Plot) { const { walls, x } = store(b, p); walls.front.put('wool-sacks', 'sail', x > 0 ? x - 13 : x + 13, 0, 3); chimneys(b, { ...p }, [p.place === 'left' ? -0.42 : 0.42]); }
/** Dormers make rooms of the loft. */
function lofts(b: Raise, p: Plot) { town(b, p, false); for (const x of p.w > 30 ? [-0.22, 0.2] : [0]) dormer(b, x * p.w, 0.25, { ...p, up: p.h }, p.roof, p.roof === SLATE ? 0.62 : 1, 1, 0.9); }
/** A pen of stone stands against the house. */
function goats(b: Raise, p: Plot) {
  const door = village(b, p), { back } = b.walls(p.w, p.deep), x = door > 0 ? door - 8.4 : door + 8.4;
  back.from(x, 0, 12, 0).put('stone-wall', 'stone', 0, 0, 0, { size: [10.6, undefined, undefined] });
  for (const s of [-1, 1]) back.from(x + s * 5.3, 0, 6.4, Math.PI / 2).put('stone-wall', 'stone', 0, 0, 0, { size: [10.6, undefined, undefined] });
  back.put('goat', 'whitestone', x - 1.5, 0, 5, { turn: 0.5 }).put('goat', 'wood', x + 2, 0, 8, { turn: 2, });
}

const city = { quarter: ['city'] as const, bodies: ['stone'] as const, roofs: [SLATE, SLATE, TILE], pitch: [0.6, 0.72] as const, deep: [24, 32] as const };
export const range: readonly House[] = [
  { ...city, id: 'samara-stair-house', name: 'House with a stair outside', weight: 1.8, w: [34, 42], storeys: [2, 3], build: stairs, says: [...SAMARA, MADE('A stone stair leads up the front to a second home.', 'In a town this full of people, a house would be split between two families.')] },
  { ...city, id: 'samara-loft-house', name: 'House with rooms in the roof', weight: 2.2, roofs: [SLATE, TILE], w: [24, 38], storeys: [2, 3], build: lofts, says: [...SAMARA, MADE('Dormers light the rooms under the slates.', 'No house has more than three storeys here, and a loft is not counted as one.')] },
  { ...city, id: 'ghealdan-wool-store', name: 'Wool merchant’s', weight: 0.9, w: [38, 46], deep: [26, 32], roofs: [SLATE], pitch: [0.58, 0.66], storeys: [2, 2], build: wool, says: [...SAMARA.slice(0, 2), MADE('Sacks of wool lie by a broad door, and a hoist lifts them to the loft.', 'In hills like these there are flocks, and their wool must be sold.')] },
  { id: 'ghealdan-goat-house', name: 'House with a goat pen', weight: 2, quarter: ['village'], bodies: ['stone'], roofs: [SLATE, THATCH], w: [28, 42], deep: [20, 24], storeys: [1, 2], pitch: [0.74, 0.8], build: goats, says: [...JARRA, GOATS, SAYS.sizes] },
];
