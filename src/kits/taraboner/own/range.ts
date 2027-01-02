// More of the houses that Tarabon would have. None is described in the books. They keep to what is told: chipped white plaster, flat roofs,
// walls without windows to the street, openings with a double point, and as many pointed domes as towers. What lies behind such walls, and
// the ovens and dye vats in the lanes, we take from Tunis, Fez and Aleppo.
import type { House, Plot, Raise, Say } from '../../format';
import { TWIN, WHITE, domed, free, lamp, line, OURS, rug, spread, window, worn } from '../build';
import { aloft, behind, CITY, CLOTHS, entry, FLAT, shell, village } from '../houses';
import { BRICK, CRIMSON, INDIGO, PLASTER, SILK } from '../stuffs';

const MADE = (what: string, why: string): Say[] => [WHITE, FLAT, TWIN, { what, basis: 'guess', why }, OURS];

/** A gate one can ride through, and nothing else on the ground floor. All the rest looks at the court. */
function courtHouse(b: Raise, p: Plot) {
  const s = shell(b, p, 3), one = p.h / p.storeys, x = b.pick([-0.22, 0.22]) * p.w, n = Math.max(3, Math.floor(p.w / 11));
  s.front.put('opening', PLASTER, x, 0, 0.1, { size: [11.6, Math.max(7.8, Math.min(13, one - 0.4)), undefined] });
  for (const e of [-1, 1]) s.front.put('box', 'wood', x + e * 2.3, 0.1, 0.3, { size: [4.3, Math.min(7.6, one * 0.66), 0.4], shade: 0.9 });
  lamp(s.front, x + 7.4, 5.6);
  for (let k = 1; k < p.storeys; k++) { for (const t of spread(n, p.w)) window(s.front, t, k * one + 1.2, { h: Math.min(7.6, one * 0.72) }); line(s.front, 'course', p.body, p.w, k * one - 0.6, { seen: 1.5 }); }
  behind(p, s);
  for (const [side, wide, k] of free(p, s)) if (k !== 'back') worn(b, side, wide, k === 'front' ? one : p.h, 0.5);
  b.put('lightwell', p.body, 0, p.h + 0.2, -p.deep * 0.06, { size: [15, undefined, Math.min(13, p.deep * 0.36)], seen: 3 }).put('hatch', 'wood', p.w * 0.38, p.h + 0.2, p.deep * 0.3);
}
/** Two or three small domes, each over a room, none the size of the next. */
function domes(b: Raise, p: Plot) {
  const s = shell(b, p), one = p.h / p.storeys, e = b.rng() < 0.5 ? -1 : 1, x = e * p.w * 0.26, n = Math.max(2, Math.floor(p.w / 10));
  entry(s.front, x, one, b.between(0.85, 1.2)); behind(p, s);
  for (let k = 1; k < p.storeys; k++) for (const t of spread(n, p.w)) window(s.front, t, k * one + 1.2, { h: Math.min(7.6, one * 0.72) });
  for (const [side, wide, k] of free(p, s)) if (k !== 'back') worn(b, side, wide, k === 'front' ? one : p.h, 0.7);
  const big = Math.min(p.deep * 0.56, p.w * 0.5, 19);
  domed(b, -e * (p.w / 2 - big / 2 - 1.6), p.h, p.deep * 0.06, Math.max(15, big), { gold: false, drum: false });
  if (p.w > 33) domed(b, e * (p.w / 2 - 8.6), p.h, -p.deep * 0.14, 14.6, { gold: false, drum: false });
}
/** Rugs on the walls, rugs over the parapet, and the best ones inside. */
function rugs(b: Raise, p: Plot) {
  const s = shell(b, p), one = p.h / p.storeys, e = b.rng() < 0.5 ? -1 : 1, x = -e * p.w * 0.16, wide = Math.min(13, p.w * 0.42);
  s.front.put('opening', PLASTER, x, 0, 0.1, { size: [wide, Math.max(7.8, Math.min(one - 0.5, 10.4)), undefined] }).put('awning', b.pick([CRIMSON, INDIGO, SILK]), x, one * 0.95 - 9.4, 0.3, { size: [wide + 1, undefined, undefined] });
  entry(s.front, e * p.w * 0.36, one); behind(p, s);
  const [first, next, last] = CLOTHS;
  spread(Math.floor(p.w / 7), p.w).forEach((t, i) => { const [cloth, figure] = [first, next, last][i % 3]; if (p.h > 15) rug(s.front, t, p.h - 7.6, cloth, figure, 0.16, 0.95); });
  rug(s.front, e * p.w * 0.13, 1.2, ...first, 0.16, 0.9);
  for (const [side, w, k] of free(p, s)) if (k === 'left' || k === 'right') worn(b, side, w, p.h, 0.8);
  aloft(b, p, s, false);
}
/** The bread of the whole lane is baked here, since few houses have an oven. */
function baker(b: Raise, p: Plot) {
  const s = shell(b, p, 2), one = p.h / p.storeys, e = b.rng() < 0.5 ? -1 : 1, x = -e * p.w * 0.2;
  s.front.put('opening', PLASTER, x, 0, 0.1, { size: [10, Math.max(7.8, Math.min(one - 0.5, 10.4)), undefined] }).put('oven', BRICK, e * (p.w / 2 - 5), 0, 4.4, { shade: 1.1 });
  entry(s.front, e * p.w * 0.1, one); behind(p, s);
  for (let k = 1; k < p.storeys; k++) for (const t of spread(Math.floor(p.w / 10), p.w)) window(s.front, t, k * one + 1.3, { h: Math.min(7.4, one * 0.72) });
  s.back.put('firewood', 'wood', e * p.w * 0.22, 0, 0.9, { size: [6.5, 4, undefined] });
  for (const [side, w, k] of free(p, s)) if (k === 'left' || k === 'right') worn(b, side, w, p.h, 1);
  aloft(b, p, s, true);
}
/** Vats in front, and cloth and wool drying over the whole roof. */
function dyer(b: Raise, p: Plot) {
  const s = shell(b, p, 2), one = p.h / p.storeys, e = b.rng() < 0.5 ? -1 : 1, dye = b.pick([CRIMSON, INDIGO, SILK]);
  s.front.put('opening', PLASTER, -e * p.w * 0.2, 0, 0.1, { size: [11, Math.max(7.8, Math.min(one - 0.5, 10.4)), undefined] }).put('vats', dye, e * (p.w * 0.34 - 8.4), 0, 5, { size: [10.8, undefined, undefined], shade: 1.05 });
  entry(s.front, e * p.w * 0.34, one); behind(p, s);
  for (let k = 1; k < p.storeys; k++) for (const t of spread(Math.floor(p.w / 11), p.w)) window(s.front, t, k * one + 1.3, { h: Math.min(7.4, one * 0.72), iron: false });
  for (const [side, w, k] of free(p, s)) if (k !== 'back') worn(b, side, w, k === 'front' ? one : p.h, 1);
  b.put('cloth-lines', dye, 0, p.h + 0.2, p.deep * 0.12, { size: [Math.min(22, p.w - 7), undefined, undefined] }).put('hatch', 'wood', p.w * 0.3, p.h + 0.2, -p.deep * 0.32);
}

const plain = village('serana-loom-house', 'House with looms under a cloth', 2, { w: [28, 40], deep: [20, 28], storeys: [1, 2] });
/** The looms stand out of doors, under a cloth on posts, where there is light to knot by. */
function looms(b: Raise, p: Plot) {
  plain.build(b, p);
  const s = b.walls(p.w, p.deep), x = b.pick([-0.2, 0.2]) * p.w, [first, next] = CLOTHS;
  s.front.put('shade', b.pick([CRIMSON, INDIGO, SILK]), x, 0, 6.6, { size: [Math.min(18, p.w * 0.5), 7.6, 8] });
  [first, next].forEach(([cloth, figure], i) => { const f = s.front.from(x + (i ? 3.6 : -3.6), 0, 6.6); f.put('box', 'wood', 0, 6.6, 0, { size: [6, 0.3, 0.3], seen: 4 }); for (const e of [-1, 1]) f.put('box', 'wood', e * 2.9, 0, 0, { size: [0.3, 6.8, 0.3], seen: 4 }); rug(f, 0, 0.8, cloth, figure, 0.2, 0.72); });
}

const both = ['outer', 'city'] as const;
export const range: House[] = [
  { ...plain, build: looms, says: [...plain.says, { what: 'Looms stand under a cloth before the door.', basis: 'guess', why: 'Knotting a rug takes months and good light.' }] },
  { id: 'tanchico-court-house', name: 'House round a court', weight: 1.6, quarter: ['city', 'inner'], ...CITY, w: [38, 54], deep: [32, 44], storeys: [1, 3], build: courtHouse, says: MADE('A gate to ride through is all that the street gets to see. The rooms look at a tiled court.', 'People who shut their walls to the street open them inwards. All round the southern Mediterranean they did.') },
  { id: 'tanchico-domed-house', name: 'House with small domes', weight: 1.6, quarter: ['city', 'outer'], ...CITY, w: [28, 44], deep: [28, 36], storeys: [1, 2], build: domes, says: MADE('Small domes of several sizes sit over the rooms, without gold.', 'Almost as many domes as towers rise over the city. They can’t all be palaces.') },
  { id: 'tanchico-rug-house', name: 'Rug merchant’s', weight: 0.9, quarter: both, ...CITY, w: [28, 40], deep: [26, 34], storeys: [2, 2], build: rugs, says: MADE('Rugs hang out over the front, and the best are kept inside.', 'The world buys its rugs from Tarabon.') },
  { id: 'tanchico-baker', name: 'Baker’s with an oven on the street', weight: 0.7, quarter: both, ...CITY, w: [28, 38], deep: [26, 34], storeys: [1, 2], build: baker, says: MADE('A clay oven stands by the door, where the lane brings its dough.', 'Where wood is dear, neighbours share one oven.') },
  { id: 'tanchico-dyer', name: 'Dyer’s', weight: 0.6, quarter: ['outer'], ...CITY, w: [30, 42], deep: [26, 34], storeys: [1, 2], build: dyer, says: MADE('Vats stand before the door, and wool and cloth dry on the roof.', 'Rugs need dyed wool, and dyers work at the edge of a town because of the smell.') },
];
