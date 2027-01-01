// Two great houses at the top of Falme that the Seanchan take for themselves, as they stand in those months.
import type { Building, Raise, Say } from '../format';
import { KEYS, SAYS, WALL, entry, lamp, pane, paved, shell, spread, wallTo, type Box, type Sides } from './build';
import { BLUE, CUT, EVERGREEN, GOLD, PALE, SEA, SLATE, SLATED, SOIL, STONE, WHITE, WOOD, DRIFT } from './mats';

const SIZE: Say = { what: 'How many windows, the exact sizes, and how the garden is laid out.', basis: 'guess', why: 'The book tells what is there and not how much of it.' };

/** A great house with its stoop, five bays or more to the street. */
function great(b: Raise, box: Box, bays: number, steps: boolean): Sides {
  const s = shell(b, box, { fine: true }), floor = box.h / box.storeys, xs = spread(bays, box.w * 0.95), mid = (bays - 1) / 2, room = box.w / bays - 0.6, y = (k: number) => k * floor + (k ? 2.8 : 4);
  for (let k = 0; k < box.storeys; k++) {
    xs.forEach((x, i) => { if (k || i !== mid) pane(s.front, x, y(k), room, BLUE); if (k || i !== mid) pane(s.back, x, y(k), room, BLUE); });
    for (const side of [s.left, s.right]) for (const x of [-box.deep * 0.24, box.deep * 0.24]) pane(side, x, y(k), 8, BLUE, { stone: false });
  }
  entry(s.front, 0, WOOD, { foot: steps ? 3 : 0.6, high: 8, wide: 5.6 }); entry(s.back, 0, WOOD, { foot: 0.6, high: 8, wide: 5 });
  for (const k of [-1, 1]) lamp(s.front, k * 5.4, 8.6);
  for (const x of spread(3, box.w * 0.7)) for (const k of KEYS.slice(0, 2)) { const t = 0.28, z = (box.deep / 2) * (1 - t); s[k].put('dormer', BLUE, x, box.h + box.rise * t - 0.4, z - 2.4 - box.deep / 2).put('dormer-roof', SLATE, x, box.h + box.rise * t + 3.9, z - 2.2 - box.deep / 2, { shade: SLATED }); }
  return s;
}
/** Walks of flagstone, beds with little in them, evergreens, trees and benches. */
function garden(b: Raise, w: number, d: number) {
  paved(b, 7, d - 8); paved(b, w - 10, 7, 0, -d * 0.05);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 4 + 1), z = sz * (d / 4) - d * 0.05 + sz * 1.5, long = Math.min(34, w / 2 - 12);
    b.put('bed', PALE, x, 0, z, { size: [long, undefined, undefined], shade: CUT }).put('soil', SOIL, x, 0, z, { size: [long - 0.8, undefined, undefined], shade: 0.8 });
    for (const k of [-0.36, 0.1, 0.4]) if (b.rng() < 0.75) b.put('shrub', EVERGREEN, x + k * long, 0.3, z + b.between(-0.8, 0.8), { size: [4.6 * b.between(0.7, 1.15), 4 * b.between(0.8, 1.3), 4.6], shade: b.between(0.85, 1.1) });
    const t = b.between(15, 20), tx = sx * (w / 2 - 7), tz = sz * (d / 2 - 8);
    b.put('trunk', 'trunk', tx, 0, tz, { size: [1.2, t * 0.6, 1.2], seen: 0 }).put('crown', 'leaf', tx, t * 0.38, tz, { size: [t * 0.6, t * 0.62, t * 0.6], seen: 0, shade: 0.85 });
  }
  for (const s of [-1, 1]) b.from(s * 6, 0, -d * 0.05 - 7, -s * Math.PI / 2).put('bench', DRIFT, 0, 0, 0);
}

export const turak: Building = {
  id: 'turaks-house', name: 'High Lord Turak’s house', place: 'falme', ground: [92, 168], sign: null,
  says: [
    { what: 'The largest house at the top of Falme, in streets where houses have three and four storeys.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
    { what: 'Above it flies a banner edged in blue, with a golden hawk that holds lightning in its claws.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
    { what: 'The field of the banner is white.', basis: 'guess', why: 'The book gives its edge and its hawk, not the colour behind them.' },
    { what: 'Behind it lies a garden in a high stone wall that is easy to climb, with flagstone walks, flower beds, a few evergreen shrubs and trees. An alley runs along its back.', basis: 'book', src: [{ book: 'TGH', ch: 45 }] },
    SAYS.stone, SAYS.stoops, SAYS.gables, SIZE,
  ],
  build(b) {
    const box = { w: 66, deep: 38, h: 42, rise: 22, storeys: 4 }, at = b.from(0, 0, 50), s = great(at, box, 7, true);
    // The banner on its pole, over the middle of the roof.
    const top = at.from(0, box.h + box.rise - 1, 0);
    top.put('pole', WOOD, 0, 0, 0, { size: [undefined, 25, undefined], seen: 0 });
    for (const [part, mat] of [['flag-cloth', WHITE], ['flag-hem', SEA], ['flag-hawk', GOLD]] as const) top.put(part, mat, 0.3, 15.4, 0, { size: [13, 9, undefined], seen: 0 });
    paved(b, 86, 10, 0, 78);
    wallTo(b, [-42, 31], [-42, -79]); wallTo(b, [42, 31], [42, -79]); wallTo(b, [-42, -79], [42, -79]); wallTo(b, [-42, 31], [-33, 31]); wallTo(b, [33, 31], [42, 31]);
    garden(b.from(0, 0, -25), 80, 104);
    s.back.put('firewood', WOOD, 24, 0, 0.6);
  },
};

export const damane: Building = {
  id: 'damane-house-falme', name: 'The houses of the damane', place: 'falme', ground: [150, 156], sign: null,
  says: [
    { what: 'Tall stone houses across the street from the High Lord’s, with gray steps up to the door. Nothing outside marks them.', basis: 'book', src: [{ book: 'TGH', ch: 45 }, { book: 'TGH', ch: 46 }] },
    { what: 'The walls between their gardens have been torn down to make one, where women walk in pairs and sit on benches.', basis: 'book', src: [{ book: 'TGH', ch: 45 }] },
    { what: 'Inside, rough wooden walls cut the rooms into cells along a narrow passage to a window.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] },
    { what: 'Three storeys, and two houses of the row.', basis: 'guess', why: 'The book speaks of several houses and gives no count.' },
    SAYS.stone, SAYS.gables, SIZE,
  ],
  build(b) {
    for (const s of [-1, 1]) great(b.from(s * 34, 0, 46), { w: 54, deep: 36, h: 31.5, rise: 21, storeys: 3 }, 5, true);
    paved(b, 144, 10, 0, 72);
    wallTo(b, [-70, 28], [-70, -73]); wallTo(b, [70, 28], [70, -73]); wallTo(b, [-70, -73], [70, -73]); wallTo(b, [-70, 28], [-61, 28]); wallTo(b, [61, 28], [70, 28]); wallTo(b, [-7, 28], [7, 28]);
    for (const s of [-1, 1]) garden(b.from(s * 35, 0, -24), 66, 92);
    // What is left of the wall between them.
    wallTo(b, [0, 27], [0, 14]); wallTo(b, [0, -73], [0, -62]);
    for (const [z, h] of [[9, 4.6], [-57, 3.4]]) b.put('broken-wall', STONE, 0, 0, z, { size: [9, h, undefined], turn: Math.PI / 2, seen: 0, shade: WALL * 1.1 });
    for (const [x, z] of [[2, 2], [-2, -48]]) b.put('rubble', STONE, x, 0, z, { size: [8, 1.6, 7], seen: 2, shade: WALL * 1.1 });
  },
};
