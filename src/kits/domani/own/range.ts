// More of the houses that Bandar Eban would have. None is described in the books. They keep to what is told: square wooden boxes with
// ridges between the floors, balconies, boardwalks over the mud, and a banner for every owner. What a town of merchants adds to that, we
// take from the wooden trading towns of Norway and Japan: stores with a beam over the top door, and stairs outside under a roof.
import { Biome } from '../../../contracts';
import type { Mat } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { balcony, BANNERS, boardwalk, clear, open, OURS, shell, SQUARE, WALK, windows } from '../build';
import { aloft, CITY, cloth, FAMILIES, rest, sideBanner, TRIMS } from '../houses';
import { BLUE, GOLD, GREEN, ROSE, TEAL, THATCH, WASH, WOOD, YELLOW } from '../mats';

const MADE = (what: string, why: string): Say[] => [SQUARE, BANNERS, WALK, { what, basis: 'guess', why }, OURS];
const SPICES: readonly Mat[] = [`sail|${Biome.Desert}`, GOLD, `sail|${Biome.Rock}`, GREEN, `sail|${Biome.Hills}`];

/** Floors let one by one, each with a door of its own at the head of the stairs. */
function stairs(b: Raise, p: Plot) {
  const trim = b.pick(TRIMS), s = shell(b, p), c = cloth(b, FAMILIES), one = p.h / p.storeys, at = (i: number) => ((i + 0.5) / 3 - 0.5) * p.w * 0.96;
  // The flight takes two thirds of the front, so the two lower floors have doors and no windows. Above them the middle one gives on a balcony.
  windows(p, s.front, p.w, 3, trim, (k, i) => k < 2 || i === 1);
  s.front.put('roofed-stair', trim === YELLOW ? WOOD : trim, -p.w * 0.5 + 11.4, one - 9.9 * ((one + 8.6) / 18.5), 0.2, { size: [undefined, (one + 8.6) * (19 / 18.5), undefined], seen: 3, shade: 1.1 });
  s.front.put('window-door', trim, -p.w * 0.5 + 18.6, clear(p, 1).low - 0.05, 0.2, { size: [4.4, Math.min(clear(p, 1).high, 7.6), undefined] });
  s.front.put('door', WOOD, at(2), 1.05, 0.15, { size: [4.8, clear(p, 0).high - 0.1, undefined], shade: 1.3 });
  if (p.storeys > 2) balcony(p, s.front, at(1), 2, Math.min(12.5, p.w * 0.36), trim, trim);
  boardwalk(p, s); sideBanner(p, s, at(2), c, 6); rest(b, p, s, trim); aloft(b, p, c);
}
/** Everything that smells stands out on the boards, heaped up by its colour. */
function spice(b: Raise, p: Plot) {
  const trim = b.pick(TRIMS), s = shell(b, p), c = cloth(b, ['mark-goblet']), side = b.rng() < 0.5 ? -1 : 1, wide = Math.min(15.6, p.w * 0.52), x = -side * p.w * 0.14, at = (i: number) => ((i + 0.5) / 3 - 0.5) * p.w * 0.96, post = side > 0 ? 2 : 0;
  windows(p, s.front, p.w, 3, trim, (k, i) => !k || i === post);
  s.front.put('shopfront', trim, x, 1.05, 0.15, { size: [wide, clear(p, 0).high - 0.3, undefined] }).put('awning', b.pick([TEAL, GOLD, ROSE, BLUE]), x, 0.2, 1.3, { size: [wide + 1, 8.4, undefined], shade: 1.15 }).put('door', WOOD, side * p.w * 0.38, 1.05, 0.15, { size: [4.6, clear(p, 0).high - 0.1, undefined], shade: 1.3 });
  for (let i = 0, n = Math.floor(wide / 3.1); i < n; i++) s.front.put('heap', SPICES[(i + Math.floor(b.rng() * 2)) % 5], x + ((i + 0.5) / n - 0.5) * wide, 1.05, 5, { size: [undefined, b.between(3, 4), undefined], shade: b.between(1, 1.3) });
  sideBanner(p, s, at(post), c, 6.4); boardwalk(p, s, WOOD, 6); rest(b, p, s, trim); aloft(b, p, c);
}
/** Silk must lie dry and be watched. There are few ways in, and lengths of it hang to air on the roof. */
function silk(b: Raise, p: Plot) {
  const s = shell(b, p, { shade: 0.95 }), c = cloth(b, ['mark-carpet']), one = p.h / p.storeys, top = (p.storeys - 1) * one, n = 3, at = (i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.96;
  s.front.put('barn-door', WOOD, 0, 1.05, 0.15, { size: [9.4, Math.max(7.5, clear(p, 0).high - 0.1), undefined], shade: 1.25 }).put('hoist', WOOD, 0, top + 1.2, 0.2, { size: [6, Math.max(8.6, one - 1.6), undefined], shade: 1.2 });
  for (let k = 0; k < p.storeys; k++) for (const i of [0, 2]) s.front.put('window-small', WOOD, at(i), k * one + one * 0.45, 0.2, { shade: 1.2 });
  const o = open(p);
  for (const [wall, wide, there] of [[s.back, p.w, true], [s.left, p.deep, o.left], [s.right, p.deep, o.right]] as const) if (there) for (let k = 0; k < p.storeys; k++) for (const x of [-0.25, 0.25]) wall.put('window-small', WOOD, x * wide, k * one + one * 0.45, 0.2, { shade: 1.2 });
  sideBanner(p, s, at(0) * 0.62, c, 5.6); boardwalk(p, s);
  b.put('cloth-lines', b.pick([TEAL, GOLD, ROSE, BLUE, GREEN]), 0, p.h + 0.3, p.deep * 0.08, { size: [Math.min(22, p.w - 8), undefined, undefined], shade: 1.15 }).put('hut', p.body, p.w * 0.28, p.h + 0.2, -p.deep * 0.3, { seen: 5 });
}
/** Two rooms and a porch to sit on, since it rains more often than not. */
function porchHouse(b: Raise, p: Plot) {
  const s = b.walls(p.w, p.deep), side = b.rng() < 0.5 ? -1 : 1, one = p.h / p.storeys;
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).roof('thatch', p.roof, { ...p, up: p.h, as: 'roof' }).gables(p.body, { ...p, up: p.h, as: 'roof' });
  s.front.put('door', WOOD, -side * p.w * 0.1, 0.9, 0.15, { size: [4.4, Math.min(7.2, one - 1.6), undefined], shade: 1.4 });
  for (let k = 0; k < p.storeys; k++) for (const x of [-0.36, 0.14, 0.38]) { if (k || x !== 0.14) s.front.put('window', WOOD, side * x * p.w, k * one + 2.8, 0.15, { size: [5, Math.min(4.8, one - 4), undefined], shade: 1.4 }); s.back.put('window', WOOD, side * x * p.w, k * one + 2.8, 0.15, { size: [5, Math.min(4.8, one - 4), undefined], shade: 1.4 }); }
  s.front.bays('walk-boards', WOOD, p.w, 0, { seen: 3, shade: 1.3 });
  b.put('chimney', 'stone', side * p.w * 0.3, p.h + p.rise * 0.55, 0, { size: [undefined, p.rise * 0.45 + 5, undefined] });
  s.front.put('bench', WOOD, side * p.w * 0.36, 1.05, 1.5, { size: [4.6, undefined, undefined], shade: 1.3 });
}

export const range: House[] = [
  { id: 'bandar-eban-stairs', name: 'House with stairs outside', weight: 2, quarter: ['city', 'outer'], ...CITY, storeys: [2, 3], build: stairs, says: MADE('The upper floors are let, and have a door of their own at the head of a roofed stair.', 'In a port with more people than houses, stairs outside save a room on every floor.') },
  { id: 'bandar-eban-spice-shop', name: 'Spice shop', weight: 1.4, quarter: ['city'], ...CITY, storeys: [2, 3], build: spice, says: MADE('Baskets of ground spices stand out on the boardwalk, each heaped up in its own colour.', 'Domani merchants deal in whatever is small and dear. The books name no spice shop here.') },
  { id: 'bandar-eban-silk-store', name: 'Silk store', weight: 1, quarter: ['city', 'outer'], ...CITY, storeys: [3, 3], build: silk, says: MADE('Small windows, one wide door and a beam over the topmost one. Lengths of silk hang on the roof to air.', 'Domani gowns are famous for their cloth, and the bales must lie somewhere dry.') },
  { id: 'domani-porch-house', name: 'Cottage with a porch', weight: 2, quarter: ['village'], shape: 'gable', bodies: [YELLOW, WASH], roofs: [THATCH], w: [28, 42], deep: [20, 28], storeys: [1, 1], build: porchHouse, says: [{ what: 'Painted wood under thatch, with shutters.', basis: 'inferred', src: [{ book: 'TGS', ch: 37 }], why: 'The gatekeeper’s cottage at Lady Chadmar’s is built so. That villages have its like is our step.' }, { what: 'Boards run along the front to sit on out of the mud.', basis: 'guess', why: 'The city has its boardwalks, and the villages get the same rain.' }, OURS] },
];
