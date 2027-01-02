// The house in Samara that a merchant gave to the Prophet.
import type { Building } from '../format';
import { chimneys, entry, frieze, hall, lamp, PAVING, rows, SAYS, scrolled, SIDES, TILE, yardWall, type Hall } from './build';

const SRC = [{ book: 'TFoH', ch: 39 }];
export const prophetsHouse: Building = {
  id: 'prophets-house-samara', name: 'The Prophet’s house in Samara', place: 'samara', ground: [110, 110], sign: null,
  says: [
    { what: 'Its three broad storeys of pale gray stone are among the finest in the town.', basis: 'book', src: SRC },
    { what: 'It has wide windows, scrollwork on the eaves and gables, and a roof of dark red tile.', basis: 'book', src: SRC },
    { what: 'Behind it a stone wall with a narrow wooden gate shuts off a small cobbled yard, where weeds come up between the stones. Visitors enter there from a narrow alley, and go through the kitchen.', basis: 'book', src: SRC },
    { what: 'The kitchen has several wide fireplaces.', basis: 'book', src: SRC },
    { what: 'People crowd the street in front for a glimpse of the Prophet at a window.', basis: 'book', src: SRC },
    { what: 'A merchant gave it to him.', basis: 'book', src: SRC },
    { what: 'The shapes of the scrolls, the front door and the lamps.', basis: 'guess', why: 'The house is seen from the back, and its carving is not described.' }, SAYS.sizes,
  ],
  build(b) {
    const at = b.from(0, 0, 20), o: Hall = { w: 68, deep: 38, h: 38.4, storeys: 3, rise: 24, roof: TILE, rough: false, shade: 1.25 }, w = hall(at, o);
    scrolled(w, o);
    rows(w.front, o, 66, 5, () => 'mullion-great', (k, i) => !k && i === 2, frieze(o)); rows(w.back, o, 66, 5, (k) => (k ? 'mullion-great' : 'mullion'), (k, i) => !k && i === 1, frieze(o));
    for (const k of ['left', 'right'] as const) { rows(w[k], o, 37, 3, () => 'mullion-great'); }
    for (const k of SIDES) for (const y of [12.5, 25.3]) w[k].bays('band', 'stone', (k === 'front' || k === 'back' ? o.w : o.deep) + 0.4, y, { z: 0.14, shade: 1.4 });
    entry(w.front, 0, { foot: 1, high: 1.15, tone: 1.1 }); for (const s of [-1, 1]) lamp(w.front, s * 5.4, 6.4);
    entry(w.back, -13.2, { foot: 0.4, high: 0.9 });
    chimneys(at, o, [-0.44, 0.44], 1.35); chimneys(at, o, [-0.14], 1.35);
    // The yard: a wall with one narrow gate.
    const z = -36;
    for (const s of [-1, 1]) yardWall(b, [s * 33.2, 1], [s * 33.2, z], 10);
    yardWall(b, [-34, z], [5.6, z], 10); yardWall(b, [10.4, z], [34, z], 10);
    for (const turn of [0, Math.PI]) b.from(8, 0, z, turn).put('doorway', 'stone', 0, 0, 0.5, { size: [6.2, 8.4, undefined], shade: 1.1 }).put('door', 'wood', 0, 0, 0.1, { size: [3.6, 6.9, undefined] });
    b.put('block', 'stone', 8, 8, z, { size: [5.2, 2, 1.6], seen: 0 });
    b.put('yard', PAVING, 0, 0, -17, { size: [66, 0.1, 37], seen: 0 });
    for (let i = 0; i < 16; i++) b.put('mound', 'leaf', b.between(-30, 30), -0.1, b.between(-33, -3), { size: [b.between(1, 2.4), b.between(0.5, 1.3), b.between(0.8, 1.6)], shade: b.between(0.8, 1.1), seen: 1.4 });
    w.back.put('firewood', 'wood', 14, 0, 0.6, { size: [9, 3.5, undefined] }).put('barrel', 'wood', -25, 0, 2); b.put('well', 'stone', 22, 0, -24);
  },
};
