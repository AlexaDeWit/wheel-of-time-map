// Two great houses at the top of Falme that the Seanchan take for themselves, as they stand in those months.
import type { Building, Raise, Say } from '../format';
import { KEYS, SAYS, WALL, entry, lamp, pane, paved, shell, spread, wallTo, type Box, type Sides } from './build';
import { BLUE, CUT, EVERGREEN, PALE, SLATE, SLATED, SOIL, STONE, WOOD, DRIFT } from './mats';
import { fly } from '../heraldry/banner';

const SIZE: Say = { what: 'How many windows, the exact sizes, and how the garden is laid out.', basis: 'guess', why: 'The book tells what is there and not how much of it.' };

/** A great house with its stoop, five bays or more to the street. `lean` is for one of several: blind ends, and a plainer back. */
function great(b: Raise, box: Box, bays: number, lean = false): Sides {
  const s = shell(b, box, { fine: true }), floor = box.h / box.storeys, y = (k: number) => k * floor + (k ? 2.8 : 4);
  for (const [wall, n, stone] of [[s.front, bays, true], [s.back, lean ? 3 : bays, !lean]] as const) {
    const mid = (n - 1) / 2, room = box.w / bays - 0.6;
    for (let k = 0; k < box.storeys; k++) spread(n, box.w * 0.95).forEach((x, i) => { if (k || i !== mid) pane(wall, x, y(k), room, BLUE, { stone }); });
  }
  if (!lean) for (let k = 0; k < box.storeys; k++) for (const side of [s.left, s.right]) for (const x of [-box.deep * 0.24, box.deep * 0.24]) pane(side, x, y(k), 8, BLUE, { stone: false });
  entry(s.front, 0, WOOD, { foot: 3, high: 8, wide: 5.6 }); entry(s.back, 0, WOOD, { foot: 0.6, high: 8, wide: 5 });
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
    b.tree(tx, tz, t);
  }
  for (const s of [-1, 1]) b.from(s * 6, 0, -d * 0.05 - 7, -s * Math.PI / 2).put('bench', DRIFT, 0, 0, 0);
}

export const turak: Building = {
  id: 'turaks-house', name: 'High Lord Turak’s house', place: 'falme', ground: [92, 168], sign: null,
  says: [
    { what: 'The largest house at the top of Falme, in streets where houses have three and four storeys.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
    { what: 'Above it flies a banner edged in blue, with a golden hawk that holds lightning in its claws.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 45 }] },
    { what: 'The field of the banner is white.', basis: 'inferred', src: [{ book: 'KoD', ch: 34 }], why: 'So it is on the Imperial Banner in a later book. Here only the edge and the hawk are told.' },
    { what: 'Behind it lies a garden in a high stone wall that is easy to climb, with flagstone walks, flower beds, a few evergreen shrubs and trees. An alley runs along its back.', basis: 'book', src: [{ book: 'TGH', ch: 45 }] },
    SAYS.stone, SAYS.stoops, SAYS.gables, SIZE,
  ],
  build(b) {
    const box = { w: 66, deep: 38, h: 42, rise: 22, storeys: 4 }, at = b.from(0, 0, 50), s = great(at, box, 7);
    // The banner on its pole, over the middle of the roof.
    const top = at.from(0, box.h + box.rise - 1, 0);
    top.put('pole', WOOD, 0, 0, 0, { size: [undefined, 25, undefined], seen: 0 });
    const before = b.parts.length;
    fly(top, 'seanchan', 0.3, 13.8, 0, 10.5);
    for (const p of b.parts.slice(before)) p.when = 'falme-held';
    paved(b, 86, 10, 0, 78);
    wallTo(b, [-42, 31], [-42, -79]); wallTo(b, [42, 31], [42, -79]); wallTo(b, [-42, -79], [42, -79]); wallTo(b, [-42, 31], [-33, 31]); wallTo(b, [33, 31], [42, 31]);
    garden(b.from(0, 0, -25), 80, 104);
    s.back.put('firewood', WOOD, 24, 0, 0.6);
  },
};

/** Five houses round one garden. Two face the High Lord's street with a wall between them, three face the next. */
export const damane: Building = {
  id: 'damane-house-falme', name: 'The houses of the damane', place: 'falme', ground: [196, 196], sign: null,
  says: [
    { what: 'Few houses in the town are as large as these five, all tall and of stone. They fill a block between the High Lord’s street and the next one. Gray steps lead up to the doors, and nothing outside marks them.', basis: 'book', src: [{ book: 'TGH', ch: 42 }, { book: 'TGH', ch: 45 }, { book: 'TGH', ch: 46 }] },
    { what: 'The walls between their gardens have been torn down to make one, where women walk in pairs and sit on benches. From the High Lord’s house one looks into it over a wall.', basis: 'book', src: [{ book: 'TGH', ch: 42 }, { book: 'TGH', ch: 45 }] },
    { what: 'The one where Egwene is held has four floors. Up under the eaves rough wooden walls cut the rooms into cells, along a narrow passage to a window.', basis: 'book', src: [{ book: 'TGH', ch: 42 }, { book: 'TGH', ch: 46 }] },
    { what: 'That fourth floor is the one in the roof, behind the dormers.', basis: 'inferred', src: [{ book: 'TGH', ch: 42 }, { book: 'TGH', ch: 46 }], why: 'One chapter climbs to a fourth floor with low ceilings, and the other puts the cell under the eaves.' },
    { what: 'The other four are as tall.', basis: 'inferred', src: [{ book: 'TGH', ch: 42 }, { book: 'TGH', ch: 45 }], why: 'All five are called tall, in streets of three and four storeys.' },
    { what: 'Two of them face the High Lord’s street and three the next.', basis: 'guess', why: 'The book shows doors on both streets and does not say how many on each.' },
    SAYS.stone, SAYS.gables, SIZE,
  ],
  build(b) {
    const box = { w: 54, deep: 36, h: 32, rise: 21, storeys: 3 }, X = 62, Z = 62;
    for (const s of [-1, 1]) great(b.from(s * X, 0, Z), box, 5, true);
    for (const x of [-X, 0, X]) great(b.from(x, 0, -Z, Math.PI), box, 5, true);
    for (const s of [-1, 1]) paved(b, 188, 9, 0, s * 91);
    const side = X + box.w / 2, back = Z - box.deep / 2, gap = X - box.w / 2;
    wallTo(b, [-gap, Z + 10], [gap, Z + 10]);
    for (const s of [-1, 1]) { wallTo(b, [s * side, back], [s * side, -back]); wallTo(b, [s * (box.w / 2), -Z], [s * gap, -Z]); }
    for (const s of [-1, 1]) garden(b.from(s * 45, 0, 0), 84, 84);
    // The wall between them, and what is left of it once it is torn down.
    const own = b.parts.length, when = 'falme-changed';
    wallTo(b, [0, -back], [0, back]);
    for (const p of b.parts.slice(own)) p.when = `!${when}`;
    const torn = b.parts.length;
    wallTo(b, [0, -back], [0, -back + 9]);
    b.put('broken-wall', STONE, 0, 0, -back + 14, { size: [9, 4.6, undefined], turn: Math.PI / 2, seen: 0, shade: WALL * 1.1 }).put('broken-wall', STONE, 0, 0, back - 8, { size: [9, 3.4, undefined], turn: Math.PI / 2, seen: 0, shade: WALL * 1.1 });
    for (const z of [-back + 23, back - 17]) b.put('rubble', STONE, 2, 0, z, { size: [8, 1.6, 7], seen: 2, shade: WALL * 1.1 });
    for (const p of b.parts.slice(torn)) p.when = when;
  },
};
