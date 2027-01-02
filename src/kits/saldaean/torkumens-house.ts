// The plain house in Maradon where its lord was held, and from which the Dragon's last stand before the walls was watched.
import type { Building } from '../format';
import { book, DARKSTONE, horsePost, keep, KEEPLIKE, lamps, line, openings, SIZES, SLATED, spot, stacks, turret, wayIn, yardWall } from './build';
import { GROUND, OCHRE, PAVING, SLATE, STONE, TRIM } from './stuffs';

export const torkumens: Building = {
  id: 'torkumens-house', name: 'Lord Torkumen’s house', place: 'maradon', ground: [92, 104], sign: null,
  says: [
    { what: 'The building is like any other on its street. No stranger could tell that the lord who holds the city for the queen lives in it.', basis: 'book', src: book('ToM', 24) },
    { what: 'A narrow staircase climbs three flights to the top floor, where the windows are narrow and a large door is inlaid with gold.', basis: 'book', src: book('ToM', 24) },
    { what: 'It is tall and built on a rise, so its top floor looks over the city wall to the north.', basis: 'book', src: book('ToM', 32) },
    { what: 'The room where Torkumen was held looks another way. His wife fell from its window.', basis: 'book', src: book('ToM', 32) },
    { what: 'It stood close to the north wall, but far enough from the breach to survive. Davram Bashere led the fight for the city from here.', basis: 'book', src: book('ToM', 32) },
    KEEPLIKE, DARKSTONE, SLATED,
    { what: 'The back faces north here, and the one wide window of the top floor is in it. The room of Torkumen is at the side.', basis: 'guess', why: 'Somewhere up there an officer stood with a looking glass.' },
    { what: 'A small yard behind a wall, and a turret at two corners.', basis: 'guess', why: 'As on its neighbours.' }, SIZES,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 40, { size: [90, 0.1, 22], seen: 0 }).put('strip', GROUND, 0, 0.01, -12, { size: [80, 0.08, 76], seen: 0 });
    const at = b.from(0, 0, 9), floor = 11, { walls: w, m } = keep(at, { w: 46, deep: 36, h: floor * 4, storeys: 4, rise: 25 }, undefined, undefined, { front: [[spot(46, 4, 1), 4]], back: [[spot(46, 4, 0), 3.4]] });
    line(w, m, 'band', STONE, floor - 0.1); line(w, m, 'cornice', STONE, m.h - 2, ['front', 'back']); for (const p of at.parts) if (/band|cornice/.test(p.shape)) p.shade = TRIM;
    openings(w, m, 'front', 4, { skip: (k, i) => (k < 2 && i === 1) || k === 3 }); openings(w, m, 'back', 4, { skip: (k, i) => (!k && !i) || k === 3 }); openings(w, m, 'left', 3, { skip: (k, i) => k === 3 && i === 1 }); openings(w, m, 'right', 3, { skip: (k) => k === 3 });
    // The top floor: slits along the passage, and the window that saw it all.
    for (let i = 0; i < 6; i++) w.front.put('arrowslit', STONE, spot(m.w, 6, i), floor * 3 + 2.6, 0.15, { size: [undefined, 5.6, undefined], shade: TRIM }); for (let i = 0; i < 4; i++) w.right.put('arrowslit', STONE, spot(m.deep, 4, i), floor * 3 + 2.6, 0.15, { size: [undefined, 5.6, undefined], shade: TRIM });
    for (const x of [-15, -5, 5, 15]) w.back.put('window-pointed', STONE, x, floor * 3 + 0.9, 0.2, { size: [4.6, 8, undefined], shade: TRIM }); w.left.put('window-pointed', STONE, 0, floor * 3 + 0.9, 0.2, { size: [5, 8, undefined], shade: TRIM });
    const x = spot(m.w, 4, 1); wayIn(w.front, x, { high: 8 }); w.back.put('door-strapped', 'wood', spot(m.w, 4, 0), 0.3, 0.25, { shade: 0.9 }); lamps(w.front, [x - 4.6, x + 4.6, 11.5], 7.4); lamps(w.back, [spot(m.w, 4, 0) + 4], 7);
    turret(at, -m.w / 2 + 0.5, m.deep / 2 - 0.5, m.h + 5); turret(at, m.w / 2 - 0.5, -m.deep / 2 + 0.5, m.h + 5); stacks(at, m, [-0.3, 0.3]);
    // The guards on the door, or at least where they sit.
    w.front.put('bench', 'wood', x + 11, 0, 2).put('banner', OCHRE, x, 11.6, 0.4, { size: [5.6, 11, undefined], shade: 0.95 }); horsePost(at, -4, 28); horsePost(at, 4, 28);
    yardWall(b, [23, -8], [38, -8], 10); yardWall(b, [38, -8], [38, -48], 10); yardWall(b, [38, -48], [-38, -48], 10, false); yardWall(b, [-38, -48], [-38, -8], 10); yardWall(b, [-38, -8], [-23, -8], 10);
    const shed = b.from(20, 0, -38); shed.put('block', STONE, 0, 0, 0, { size: [30, 9, 14], seen: 0, shade: 0.5 }).roof('tiles-low', SLATE, { w: 30, deep: 14, rise: 8, up: 9, shade: 0.3 }).gables(STONE, { w: 30, deep: 14, rise: 8, up: 9, shade: 0.5 }); shed.walls(30, 14).front.put('barn-door', 'wood', 0, 0, 0.1, { size: [8, 7.8, undefined], shade: 1 });
    b.put('well', STONE, -16, 0, -32, { shade: TRIM }).put('firewood', 'wood', -30, 0, -44, { size: [9, 5, undefined] });
  },
};
