// Ways to put the parts of a hold together. See parts.ts.
import type { HistorySource } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Plot, Raise, Say } from '../format';
import { CLAY, DEEP, EARTH, GOLD, GREEN, LINEN, PALE, SCARLET, WOOD, tone } from './mats';

const WAFFLE: HistorySource = { work: 'The resurgence of waffle gardens is helping indigenous farmers grow food with less water, Western Landowners Alliance, 2021', author: 'Zach Altman', url: 'https://westernlandowners.org/news_item/the-resurgence-of-waffle-gardens-is-helping-indigenous-farmers-grow-food-with-less-water', note: 'Read for what a waffle garden is: sunken beds inside walls of heavy clay, in a high desert.' };
const CLIFFS: HistorySource = { work: 'Cliff Dwellings, Mesa Verde National Park, National Park Service', url: 'https://www.nps.gov/meve/learn/historyculture/cliff_dwellings_home.htm', note: 'Read for how people built on sloping rock: a flat foundation made first, then the walls.' };
const at = (ch: number, book = 'TSR') => [{ book, ch }];
export const SAYS = {
  walls: { what: 'The houses are small and flat-roofed, and built of yellow clay or gray stone.', basis: 'book', src: at(49) },
  roof: { what: 'Every roof is a garden of beans, squash, peppers and melons, and of plants a Two Rivers farmer could not name.', basis: 'book', src: at(49) },
  strange: { what: 'Low bushes bear shiny red fruit, and tall stalks carry yellow tassels.', basis: 'book', src: at(49) },
  water: { what: 'Gai’shain and children water the plants one by one from clay pitchers, and water is carried in tall clay jars.', basis: 'book', src: [...at(49), ...at(50)] },
  windows: { what: 'The windows are narrow and have no glass in them, only plain white curtains.', basis: 'inferred', src: at(49), why: 'Told of the clan chief’s house, which is said to look much like the rest.' },
  cells: { what: 'The gardens are laid in small sunk cells with rims of clay.', basis: 'history', read: [WAFFLE], why: 'Gardeners of the high desert in our own world keep hand-poured water where it is needed in this way. The book names the plants and the pouring, not the beds.' },
  back: { what: 'Nothing opens at the back.', basis: 'inferred', src: at(49), why: 'The houses are stacked against the canyon wall, and the clan chief’s goes on into rooms cut in the rock.' },
  door: { what: 'The doors are pieced together from short planks.', basis: 'inferred', src: [...at(37), ...at(49)], why: 'Told of a herders’ stand. There is little wood even in the clan chief’s house.' },
  ours: { what: 'Sizes, what grows where, and what stands by the door.', basis: 'guess', why: 'So that neighbours differ.' },
  ledges: { what: 'Each level of houses stands on a ledge that was cut flat for it.', basis: 'history', read: [CLIFFS], why: 'The builders of the cliff dwellings of Mesa Verde often had to make a flat footing first. The book says only that the houses are stacked up the walls, among terraces.' },
} satisfies Record<string, Say>;

export type Sides = ReturnType<Raise['walls']>;
/** A house's box. */
export interface Box { w: number; deep: number; h: number }
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);

/** Beds over w by d, each with its crop, standing at y. */
export function garden(b: Raise, w: number, d: number, y = 0, x = 0, z = 0, tall = true) {
  const nx = Math.max(1, Math.round(w / 13)), nz = Math.max(1, Math.round(d / 11)), one = w / nx, deep = d / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const px = x + ((i + 0.5) / nx - 0.5) * w, pz = z + ((j + 0.5) / nz - 0.5) * d, size = [one - 0.5, undefined, deep - 0.5] as const, r = b.rng(), low = Math.max(0.64, Math.min(1, one / 10)), crop = (part: string, mat: Mat, full: number, shade = 1) => b.put(part, mat, px, y + 0.25, pz, { size: [size[0], full * low, size[2]], shade });
    b.put('bed-cells', EARTH, px, y, pz, { size, shade: b.between(0.95, 1.1) });
    if (r < 0.28) { crop('crop-squash', DEEP, 1.5, b.between(1, 1.25)); if (b.rng() < 0.6) crop('fruit-large', GOLD, 1.4); }
    else if (r < 0.5) { crop('crop-bushes', PALE, 2.5, 1.2); crop('fruit-small', SCARLET, 2, 1.25); }
    else if (r < 0.72 || !tall) crop('crop-beans', GREEN, 6.5, b.between(0.95, 1.15));
    else if (r < 0.94) { crop('crop-zemai', GREEN, 6.6, 1.15); crop('zemai-ears', GOLD, 7.3); }
  }
}
/** A window with no glass, and its curtain. `y` is the underside of its sill. */
export function gap(wall: Raise, x: number, y: number, mat: Mat, high = 1) {
  wall.put('window-gap', mat, x, y, 0.1, { size: [undefined, 6.4 * high, undefined], shade: tone(mat) }).put('curtain', LINEN, x + 0.15 * (wall.rng() - 0.5), y + 0.8 * high, 0.24, { size: [undefined, 4.6 * high, undefined], seen: 5 });
}
export function entry(wall: Raise, x: number, mat: Mat, high = 7) {
  wall.put('pieced-door', WOOD, x, 0.1, 0.1, { size: [undefined, high, undefined], shade: wall.between(0.9, 1.2) }).put('door-jambs', mat, x, 0.1, 0.1, { size: [undefined, high * 1.16, undefined], shade: tone(mat) * 1.05 });
}
interface How { body: Mat; roof?: Mat; place?: Plot['place']; plot?: boolean; /** Leave the back bare, where rock or the next house covers it. */ hidden?: boolean; /** So close to its neighbours that its sides hardly show. */ tight?: boolean }
/** The box, its bricks or stones, and the garden on its lid. */
export function shell(b: Raise, { w, deep, h }: Box, { body, place = 'alone', plot = false, hidden = false, tight = false }: How): Sides {
  const s = b.walls(w, deep), shade = tone(body), skin = body === CLAY ? 'claybrick' : 'rubblework';
  b.put('block', body, 0, 0, 0, { size: [w, h, deep], as: plot ? 'walls' : undefined, seen: 0, shade }).put('box', EARTH, 0, h, 0, { size: [w - 1.5, 0.5, deep - 1.5], seen: 0, shade: 0.8 });
  for (const [k, wide] of [['front', w], ['back', w], ['left', deep], ['right', deep]] as const) {
    if ((k === 'left' || k === 'right') && place !== 'alone' && place !== k) continue;
    if (!(hidden && k === 'back') && !(tight && k !== 'front' && k !== 'back')) s[k].bays(skin, body, wide, 0, { size: [undefined, h], shade: shade * 1.06 });
    s[k].bays('rim', body, wide, h, { seen: 0, shade: shade * 1.04 });
  }
  garden(b, w - 3.4, deep - 3.4, h + 0.5);
  return s;
}
/** A small room on a roof, set back among the beds. `b` stands on the middle of that roof, and `way` says to which side. */
export function onTop(b: Raise, { w, deep }: Pick<Box, 'w' | 'deep'>, body: Mat, way: number) {
  const box = { w: w * 0.4, deep: deep * 0.5, h: 9 }, room = b.from(way * (w - box.w) * 0.42, 0, -(deep - box.deep) * 0.38), s = shell(room, box, { body, hidden: true });
  entry(s.front, -way * box.w * 0.2, body, 6.4); gap(s.front, way * box.w * 0.24, 2.6, body, 0.8);
}
/** The front: a door, and narrow windows on both sides of it. */
export function face(b: Raise, s: Sides, { w, deep, h }: Box, body: Mat, { side = true, place = 'alone' as Plot['place'] } = {}): number {
  const many = Math.max(3, Math.floor(w / 7)), xs = spread(many, w * 0.95), door = 1 + Math.floor(b.rng() * (many - 2)), high = Math.min(1.05, (h - 3.8) / 6.4);
  entry(s.front, xs[door], body, Math.min(7.2, h - 2.4));
  xs.forEach((x, i) => { if (i !== door && (many < 5 || Math.abs(i - door) > 1 || b.rng() < 0.6)) gap(s.front, x, 2.6, body, high); });
  if (side) for (const k of ['left', 'right'] as const) if ((place === 'alone' || place === k) && b.rng() < 0.6) gap(s[k], deep * b.between(-0.1, 0.25), 2.6, body, high);
  return xs[door];
}
