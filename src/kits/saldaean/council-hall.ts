// The Council Hall of Maradon, which was lost in the siege before anyone described it.
import type { Building } from '../format';
import { lamp, streetLamp } from '../borderland/build';
import { book, DARKSTONE, horse, horsePost, SIDES, spot } from './build';
import { domed, lights, mass, spired } from './cordamora';
import { fishBanner, fishFlag } from './maradon-wall';
import { COPPER, DIM, PALE, PAVING, SILVER, STONE, TRIM } from './stuffs';

const W = 96, D = 84, H = 40;
export const council: Building = {
  id: 'maradon-council-hall', name: 'The Council Hall', place: 'maradon', ground: [230, 180], sign: null,
  says: [
    { what: 'Maradon had a Council Hall, near enough to the north wall to be lost when the Shadow’s channelers blew that wall open.', basis: 'book', src: book('ToM', 32) },
    { what: 'It is slate and stone, with little wood.', basis: 'inferred', src: book('ToM', 24, ['ToM', 28]), why: 'The law limits wood in all the city’s buildings, and its roofs are slate. The hall itself is not described.' },
    { what: 'It has pointed domes and a pair of spires.', basis: 'inferred', src: book('KoD', 'epilogue'), why: 'They are called the style of Saldaea. We give them to its great buildings.' },
    { ...DARKSTONE, what: 'The stone is dark below, as in the rest of the city, and paler above.', basis: 'inferred', why: 'The dark stone is the book’s. The paler stone is ours, as in the palace.' },
    { what: 'One high room under a dome for the council, and a lower wing on each side for its clerks.', basis: 'guess', why: 'Nothing is told of the building but its name, its end, and that it was near the north wall.' },
    { what: 'There are Silver Fish on the front, and posts for the councillors’ horses.', basis: 'guess', why: 'The fish is the sign of Saldaea. Its lords ride everywhere.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0.05, 0, { size: [226, 0.1, 176], seen: 0 });
    const at = b.from(0, 0, -22), w = mass(at, W, D, H), f = w.front;
    // A skirt of the city's dark stone, and steps up to the door.
    for (const k of SIDES) { const long = k === 'front' || k === 'back' ? W : D; for (const s of k === 'front' ? [-1, 1] : [0]) { const c = w[k].from(s * (long / 4 + 6), 0, 0), wide = s ? long / 2 - 12 : long; c.put('block', STONE, 0, 0, 0.5, { size: [wide, 9, 2], seen: 0, shade: DIM }); c.from(0, 0, 1.5).bays('batter', STONE, wide, 0, { size: [undefined, 9, undefined], seen: 0, shade: DIM * 1.05 }); } w[k].bays('band', STONE, long + 0.6, 22, { shade: PALE * 1.15, size: [undefined, 1.2] }); }
    for (let i = 0; i < 4; i++) f.put('block', STONE, 0, 0, 7 + i * 1.6, { size: [30 - i * 0.4, 3.2 - i * 0.8, i ? 1.6 : 14], seen: 0, shade: PALE * 1.1 });
    f.put('gatehood', STONE, 0, 3.2, 0.3, { size: [15, 22, undefined], shade: PALE * 1.12, seen: 6 }).put('gateleaves', 'wood', 0, 3.2, 0.35, { size: [10.6, 17, undefined], shade: 1.1, seen: 5 });
    lights(f, W, 7, 11, [2, 3, 4], 10.4); lights(f, W, 7, 26.5, [3], 10.4); f.put('ring', STONE, 0, 27, 0.3, { shade: PALE * 1.15, seen: 4 }); for (const k of ['left', 'right'] as const) lights(w[k], D, 6, 26.5, [], 10.4); lights(w.back, W, 7, 11, [], 10.4); lights(w.back, W, 7, 26.5, [], 10.4);
    for (const s of [-1, 1]) { fishBanner(f, s * spot(W, 7, 5) * 0.5, 11, 0.7, 0.95); lamp(f, s * 9.6, 12, 0.4); }
    // The dome over the chamber, on a square of its own, with a little one at each corner.
    at.put('block', STONE, 0, H, 0, { size: [62, 8, 62], seen: 0, shade: PALE }); domed(at, 0, H + 8, 0, 56, 17);
    for (const x of [-1, 1]) for (const z of [-1, 1]) domed(at, x * (W / 2 - 9), H, z * (D / 2 - 9), 15, 6);
    // Two wings of one tall floor and one low one, and a spire at the outer end of each.
    for (const s of [-1, 1]) {
      const v = at.from(s * (W / 2 + 24), 0, -6), q = mass(v, 48, 56, 27), outer = s > 0 ? q.right : q.left;
      for (const [wall, wide, n] of [[q.front, 48, 4], [q.back, 48, 4], [outer, 56, 4]] as const) { lights(wall, wide, n, 14, [], 9.4); for (let i = 0; i < n; i++) wall.put('arrowslit', STONE, spot(wide, n, i), 4, 0.2, { shade: TRIM }); }
      spired(at, s * (W / 2 + 49), 20, 20, 48, 40);
      v.put('block', STONE, 0, 27, 0, { size: [22, 5, 22], seen: 0, shade: PALE }).put('pointed-dome', COPPER, 0, 32, 0, { size: [20, 24, 20], seen: 0 }).put('finial', SILVER, 0, 55.4, 0, { size: [1.3, 6, 1.3], seen: 3 });
      fishFlag(at, s * (W / 2 - 22), H, D / 2 - 6, 0.4);
    }
    for (const s of [-1, 1]) { for (const z of [44, 74]) streetLamp(b, s * 24, z); for (let i = 0; i < 4; i++) horsePost(b, s * (44 + i * 15), 62, 1); }
    horse(b, 44, 57, 0.2, 1); horse(b, 74, 58, -0.3, 4); horse(b, -59, 57, 0.15, 0); horse(b, -89, 57, 0.4, 2); b.put('trough', STONE, 98, 0, 50, { shade: TRIM }).put('trough', STONE, -98, 0, 50, { shade: TRIM });
  },
};
