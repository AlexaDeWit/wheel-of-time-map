// The top of the Stone, over the Heart: the block that holds the hall with its dome, the round tower of the kings' anteroom, and
// Rand's rooms looking down on the river. Its y = 0 is the terrace before the great door, which faces the city. The halls within are in
// heart.ts and kings-rooms.ts. What the whole Stone looks like is src/landmarks/stone-of-tear.
import type { Building, Raise } from '../format';
import { GUESTS, guestRooms, LIGHTS, NORTH } from './guest-rooms';
import { heart, HALL } from './heart';
import { household } from './household';
import { KINGS, kings } from './kings-rooms';
import { greyed, greyRooms, STONE } from './stuffs';

/** A block of the Stone with battlements on the sides named: f(ront), k (back), l(eft), r(ight). */
function keep(b: Raise, x0: number, x1: number, z0: number, z1: number, top: number, sides: string, shade = 1) {
  const w = x1 - x0, d = z1 - z0, at = b.from((x0 + x1) / 2, 0, (z0 + z1) / 2), walls = at.walls(w, d);
  at.put('box', STONE, 0, -12, 0, { size: [w, top + 12, d], seen: 0, shade });
  for (const [k, side, wide] of [['f', walls.front, w], ['k', walls.back, w], ['l', walls.left, d], ['r', walls.right, d]] as const) if (sides.includes(k)) {
    side.put('box', STONE, 0, top - 2.2, 0.6, { size: [wide + 2.4, 2.2, 1.2], seen: 0, shade: shade * 1.05 });
    side.bays('merlons', STONE, wide, top, { z: -1.4, size: [undefined, 7.5, 2.6], shade, seen: 0 });
  }
  return walls;
}

export const citadel: Building = {
  id: 'heart-of-the-stone', name: 'The Heart of the Stone', place: 'tear-city', ground: [860, 440], sign: null,
  says: [
    { what: 'The Stone is a single gray mass without a joint in it, made with the One Power.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TDR', ch: 54 }] },
    { what: 'The Heart of the Stone lies under a great dome.', basis: 'book', src: [{ book: 'TDR', ch: 55 }] },
    { what: 'The dome shows over the roofs, and there is a terrace with a great door before it.', basis: 'guess', why: 'In the books one climbs to the Heart from the gates below, by more halls and stairs than are ever counted. Somebody who flies can come in at the top.' },
  ],
  build(b) {
    const main = keep(b, -HALL.half - 16, HALL.half + 16, -HALL.half - 16, HALL.half + 20, 46, 'fklr');
    b.put('keep-dome', STONE, 0, 46, 0, { seen: 0, shade: 1.03 });
    for (const x of [-96, -64, 64, 96]) main.back.put('arrowslit', STONE, x, 20, 0, { seen: 2 });
    for (const x of [-80, 0, 80]) { main.left.put('arrowslit', STONE, x, 22, 0, { seen: 2 }); main.left.put('spout', STONE, x + 40, 27, 0, { seen: 2 }); }
    const gate = keep(b, -36, 36, HALL.half + 14, 208, 40, 'flr', 1.02);
    gate.front.put('door-frame', STONE, 0, 0, 0, { size: [16.1, 21.5, 2.6], seen: 0 }).put('great-door-to-rooms', 'wood', 0, 0, 0, { size: [9, 15, 0.1], seen: 0, shade: 1.1 });
    for (const x of [-24, 24]) gate.front.put('arrowslit', STONE, x, 14, 0, { seen: 2 });
    for (const x of [-13, 13]) gate.front.put('spout', STONE, x, 21, 0, { seen: 2, size: [undefined, 12] });
    // The corridor that leads round to the kings' rooms, on the side away from the sea.
    const east = keep(b, 30, 156, 178, 208, 30, 'fr'); for (const x of [-35, 5, 45]) east.front.put('arrowslit', STONE, x, 8, 0, { seen: 2 });
    const along = keep(b, 126, 156, -136, 184, 30, 'r', 0.99); for (const x of [-140, -100, -60]) along.right.put('arrowslit', STONE, x, 8, 0, { seen: 2 });
    keep(b, 150, 206, 150, 208, 30, 'fr', 1.01);
    // Far below on the same side, the guest rooms stand out of the rock, with their windows to the north.
    const { x: out, z: [n0, n1], from, foot, top } = NORTH, side = b.from((from + out) / 2, 0, (n0 + n1) / 2).walls(out - from, n1 - n0);
    b.put('box', STONE, (from + out) / 2, foot, (n0 + n1) / 2, { size: [out - from, top - foot, n1 - n0], seen: 0, shade: 0.99 });
    for (const [edge, wide] of [[side.right, n1 - n0], [side.front, out - from], [side.back, out - from]] as const) { edge.put('box', STONE, 0, top - 2.2, 0.6, { size: [wide + 2.4, 2.2, 1.2], seen: 0, shade: 1.04 }); edge.bays('merlons', STONE, wide, top, { z: -1.4, size: [undefined, 7.5, 2.6], seen: 0 }); }
    for (const w of LIGHTS) side.right.put('window-frame', STONE, (n0 + n1) / 2 - w, GUESTS + 1.6, 0, { seen: 2 });
    const { x, z } = KINGS, round = b.from(x, 0, z);
    round.put('keep-drum', STONE, 0, -4, 0, { seen: 0 });
    for (let i = 0; i < 44; i++) { const a = (i / 44) * 2 * Math.PI; round.from(-87.6 * Math.sin(a), 50, 87.6 * Math.cos(a), a).put('merlons', STONE, 0, 0, 0, { size: [12.5, 7.5, 2.4], seen: 0 }); }
    const own = keep(b, x - 36, x + 36, -200, -124, 36, 'klr', 1.01);
    for (const u of [-20, -10, 0, 10, 20]) own.back.put('window-frame', STONE, u, 2.6, 0, { seen: 2 });
    greyed(b);
  },
  inside: { says: [...heart.says, ...kings.says, ...guestRooms.says, ...household.says], build(r, now) { heart.build(r, now); kings.build(r, now); guestRooms.build(r, now); household.build(r, now); greyRooms(r); } },
};
