// A bridge in Ebou Dar with shops along both sides, where Mat lost ground to a white-plumed hat.
// The canal's bed is at y = 0, and the streets on both sides are raised. On the map the canal is dug: see `moat` in format.ts.
import type { Building } from '../format';
import { DEEP, WET } from './bridges';
import { BRICK, PLASTER, TILE, WATER } from './stuffs';

/** Feet from its middle to the sides of the canal, half its length, and how far the streets go on in the gallery. */
const SHORE = 42, LONG = 50, LAND = 95;

export const bridge: Building = {
  id: 'ebou-dar-shop-bridge', name: 'A bridge of shops', place: 'ebou-dar', ground: [130, 190], sign: null, moat: { deep: DEEP, near: -SHORE, far: SHORE, wall: 0, water: WET },
  says: [
    { what: 'The city is cut up by canals, and barges crowd them. The largest bridges carry shops along both sides, which jut out above the water.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'LoC', ch: 47 }] },
    { what: 'The shops are of wood and open in front, each with one large shutter. Raised, it shows the shop’s sign, and lowered it closes the shop for the night.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'A golden scale and hammer marks a goldsmith’s stall.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Twin statues of pale marble stand at the end of the bridge: women, somewhat over life size, each with a hand raised to the sky.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'The canal is lined with stone.', basis: 'book', src: [{ book: 'LoC', ch: 13 }] },
    { what: 'Statues at both ends, and what the other stalls sell.', basis: 'guess', why: 'The book names two statues and the goldsmith. Another bridge has statues at either end.' },
    { what: 'The three arches, all sizes, and the beams that carry the shops.', basis: 'guess', why: 'Something has to carry what hangs over the water.' },
  ],
  build(b) {
    b.put('terrace', WATER, 0, 0, 0, { size: [128, WET + 0.2, SHORE * 2], seen: 0 });
    for (const s of [-1, 1]) { b.put('terrace', 'stone', 0, 0, s * (SHORE + LAND) / 2, { size: [130, DEEP, LAND - SHORE], seen: 0 }); b.put('terrace', PLASTER, 0, DEEP, s * (SHORE + LAND) / 2, { size: [129, 0.14, LAND - SHORE - 1], seen: 0, shade: 0.78 }); }
    const at0 = b.from(0, 0, 0, Math.PI / 2), up = b.from(0, DEEP + 0.15, 0, Math.PI / 2);
    at0.put('canal-bridge-three', PLASTER, 0, 0.15, 0, { size: [LONG * 2, undefined, 30], seen: 0, shade: 0.97 });
    for (const s of [-1, 1]) {
      up.put('canal-rail', PLASTER, 0, 0, s * 14.2, { size: [LONG * 2, undefined, undefined], seen: 0 });
      const side = up.from(0, 0, s * 15, s > 0 ? Math.PI : 0);
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 9.5, at = side.from(x, 0.3, -0.2), what = (i + (s > 0 ? 0 : 2)) % 3, mat = [BRICK, TILE, 'stone'][what] as typeof BRICK;
        at.put('stall', 'wood', 0, 0, 0, { seen: 0, shade: 1.15 + 0.12 * ((i * 2 + (s > 0 ? 1 : 0)) % 3) });
        // What juts out rests on beams let into the side of the bridge.
        at.put('box', 'wood', 0, -0.6, -1.6, { size: [9, 0.6, 7.8], seen: 0, shade: 0.9 });
        for (const u of [-3.4, 0, 3.4]) at.put('box', 'wood', u, -1.35, -2.4, { size: [0.7, 0.75, 7], seen: 2, shade: 0.75 });
        at.put(['emblem-scales', 'emblem-fish', 'emblem-knife'][what], what === 0 ? 'metal' : mat, 0, 6.65, 6.95, { size: [2.9, 1.65, 0.2], shade: what ? 1.2 : 1.6, seen: 2 });
      }
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) up.from(x * (LONG + 2.4), 0, z * 15, x > 0 ? Math.PI / 2 : -Math.PI / 2).put('pedestal', PLASTER, 0, 0, 0, { size: [4.4, 4.6, 4.4], seen: 0 }).put('statue', PLASTER, 0, 4.6, 0, { size: [3.6, 7.8, 3.6], seen: 0 });
    for (const [x, z, t] of [[42, -28, 0.03], [44, 26, -0.04], [-42, 8, 0.02]] as const) b.from(x, WET - 0.2, z, t).put('barge', 'wood', 0, 0, 0, { size: [36, undefined, 8.4], seen: 0, shade: b.between(0.95, 1.3) });
  },
};
