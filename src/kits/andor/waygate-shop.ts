// The shop in Caemlyn whose cellar holds a Waygate, with the alley beside it and the doors down.
import type { Building } from '../format';
import { TONE } from './caemlyn';
import { book, chimneys, house, rows, SIZES, unsigned, YARD, type Main } from './inns';
import { BRICK, GREEN, TILE } from './mats';
import { dormer, lamp } from './shell';

export const waygateShop: Building = {
  id: 'caemlyn-waygate-cellar', name: 'The shop over the Waygate', place: 'caemlyn', ground: [112, 84],
  sign: unsigned('A plain green board. What the shop sells is never told.'),
  says: [
    { what: 'The shop’s owner sleeps above it. A sloping pair of doors in the alley beside it opens on a ramp to the cellar, wide enough to lead horses down.', basis: 'book', src: book('EotW', 44) },
    { what: 'The cellar is as large as the building. Brick columns flare up into arches, and in one wall, far older than the brick, stands the Waygate.', basis: 'book', src: book('EotW', 44) },
    { what: 'The Ogier grove stood here, and the New City has grown over it.', basis: 'book', src: book('EotW', 42, ['LoC', 20]) },
    { what: 'The shop is brick and red tile, with one floor above.', basis: 'guess', why: 'The building is not described. Most of the quarter is brick and tile.' },
    { what: 'It is in the northeast of the New City, near the wall of the Inner City.', basis: 'guess', why: 'No book says in which part of the New City it is.' },
    SIZES,
  ],
  build(b) {
    const m: Main = { w: 54, deep: 46, h: 22, storeys: 2, rise: 23, body: BRICK, skin: 'brick', trim: 'whitestone', roof: TILE, cover: 'tiles' }, at = b.from(-22, 0, 8), w = house(at, m);
    rows(w, m, 'front', 5, (k) => !k); rows(w, m, 'back', 4, (k, i) => !k && i === 1, 'plain'); rows(w, m, 'left', 3);
    for (const x of [-1, 0, 1]) w.right.put('window-tall', 'wood', x * 13, 13.6, 0.22); // over the alley, none below
    for (const s of [-1, 1]) w.front.put('shopfront', 'wood', s * 15, 0, 0.2, { size: [16, 9, undefined] }).put('awning', GREEN, s * 15, 0.4, 0.3, { size: [15, undefined, undefined] });
    w.front.put('door', 'wood', 0, 0.4, 0.25, { size: [5, 8, undefined], shade: 1.2 }).put('steps', 'stone', 0, -0.5, 0.3); w.back.put('door', 'wood', -6.5, 0.4, 0.25); lamp(w.front, 4, 6);
    for (const x of [-15, 0, 15]) dormer(at, x, 0.22, { ...m, up: m.h }, TILE, TONE);
    chimneys(at, m, [-0.4, 0.4]);
    // The alley, with the way down against the wall of the shop.
    w.right.put('cellar-doors', 'wood', 6, 0, 0.3).put('cellar-curb', BRICK, 6, 0, 0.25);
    b.put('yard', YARD, 12, 0, 4, { size: [13.6, 0.1, 74], seen: 0 }).put('barrel', 'wood', 16.5, 0, 24).put('barrel', 'wood', 16.2, 0, 20.6).put('box', 'wood', 16, 0, -17, { size: [3.6, 3, 3.6], seen: 3 });
    // The neighbour that makes it an alley.
    const n: Main = { w: 32, deep: 42, h: 33, storeys: 3, rise: 20, body: BRICK, skin: 'brick', trim: 'whitestone', roof: TILE, cover: 'tiles' }, next = b.from(35.5, 0, 10), v = house(next, n);
    rows(v, n, 'front', 3, (k, i) => !k && i === 1); rows(v, n, 'back', 3, () => false, 'plain'); rows(v, n, 'right', 3);
    v.front.put('door', 'wood', 0, 0.4, 0.25, { shade: 1.1 }).put('steps', 'stone', 0, -0.5, 0.3); chimneys(next, n, [-0.38]);
    b.put('yard', YARD, 0, 0, 36, { size: [108, 0.1, 12], seen: 0 });
  },
};
