// The three walls of Chachin, where the Bridge of Sunrise comes in. +z is outside. Lan rides in here behind the merchants' wagons.
// The bottom of the moat is at y = 0, and the ground on both sides is raised. On the map the moat is dug, and the first wall with its
// bridge and fortress stands at each of the two dozen gates: see `moat` in format.ts.
import { GRASS } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { curtain, gateway, parapet, steps } from '../shienar/forts';
import { lamp } from '../borderland/build';
import { book, grayed, house, rows, strongDoor, wagon, type Main } from './build';
import { houses } from './houses';
import { flag, tower } from './gate';
import { BLUE, GOLD, GRAY, GREEN, GROUND, PAVING, RED, SCARLET, STONE } from './stuffs';

/** Half the width of it all, and how deep the moat is. */
const X = 232, DEEP = 36, MOAT = 300, APART = 318;
/** Each wall: where its face is, its walk, how thick it is, and its gate and towers. */
const WALLS = [
  { z: 300, walk: 48, thick: 20, gate: 62, tower: 78, wide: 36, roof: GREEN },
  { z: 300 - APART, walk: 64, thick: 24, gate: 80, tower: 98, wide: 40, roof: BLUE },
  { z: 300 - 2 * APART, walk: 82, thick: 30, gate: 100, tower: 120, wide: 46, roof: RED },
] as const;
const FACE = WALLS[0].z, LIP = FACE + MOAT, FORT = 130, END = LIP + FORT, SLOPE = 60, BACK = WALLS[2].z - 110, MIDDLE = (END + BACK) / 2;
const N = book('NS', 22);

/** A wall with its gate in the middle, a tower on each side of that, and one more near each end. */
function ring(b: Raise, { z, walk, thick, gate, tower: high, wide, roof }: (typeof WALLS)[number]) {
  const w = b.from(0, 0, z), g = gateway(w, 0, thick + 12, gate, { k: 1.45 }), near = g.w / 2 + wide / 2 - 2, far = 176;
  parapet(w, g.w, gate);
  for (const s of [-1, 1]) {
    tower(w, s * near, -10, wide, high, 0, roof); tower(w, s * far, -6, wide - 4, high - 6, 0, roof);
    w.put('block', 'stone', s * (near - 2), 0, -thick / 2 - 10, { size: [wide * 0.7, gate - 4, thick], seen: 0 });
    const a = near + wide / 2 - 4, c = far - wide / 2 + 5, d = far + wide / 2 - 5;
    curtain(w, (s * (a + c)) / 2, c - a, walk, { thick }); if (X - d > 6) curtain(w, (s * (d + X)) / 2, X - d, walk, { thick });
    for (const x of [a + 12, (a + c) / 2, c - 12]) w.put('arrowslit', 'stone', s * x, walk * 0.5, 0.3);
    w.put('banner', SCARLET, s * near, gate * 0.42, wide * 0.37, { size: [9, 19, undefined], seen: 8, shade: 1.2 });
    lamp(w, s * (g.clear + 3.6), 10, 0.3); lamp(w.from(0, 0, -thick - 12, Math.PI), s * (g.clear + 3.6), 10, 0.3);
  }
  const inside = w.from(0, 0, -thick, Math.PI); steps(inside, -150, 0, walk); steps(inside, 62, 0, walk);
}

export const ringwalls: Building = {
  id: 'chachin-ringwalls', name: 'The three walls of Chachin', place: 'chachin', ground: [466, 1300], sign: null, moat: { deep: DEEP, near: FACE - MIDDLE, far: LIP - MIDDLE, wall: FACE - WALLS[0].thick / 2 - MIDDLE, back: FACE - MIDDLE - 100 },
  says: [
    { what: 'Three walls with towers ring the city, each higher than the one outside it.', basis: 'book', src: N },
    { what: 'A deep dry moat, a hundred paces wide, lies round them. Two dozen bridges cross it, each with a fortress at its mouth.', basis: 'book', src: N },
    { what: 'This is the Bridge of Sunrise. Its guards wear the Red Horse, and are less strict than those of Canluum because the Blight is farther off.', basis: 'book', src: N },
    { what: 'More than a hundred paces lie between one wall and the next. By the letter of the law, Chachin begins only inside the third.', basis: 'book', src: N },
    { what: 'No enemy has ever got past the second wall.', basis: 'book', src: N },
    { what: 'The fortress stands at the outer end of the bridge, square, with the road running through its court.', basis: 'inferred', src: N, why: 'A bridge’s mouth is where one comes onto it. What the fortress looks like is not told.' },
    { what: 'Inside the first wall are narrow streets of shabby stone houses under bright tiles. Moiraine finds poor shops and an inn there.', basis: 'book', src: book('NS', 23) },
    { what: 'The three gates stand in one line. Nobody lives between the second wall and the third.', basis: 'guess', why: 'Nothing is told of the ground there. Left bare, it gives archers on the last wall a clear view.' },
    { what: 'The walls are 48, 64 and 82 feet high, and the moat 36 deep.', basis: 'guess', why: 'The books give only their order. Fal Dara’s wall is fifty feet, and Canluum’s moat thirty.' },
    { what: 'Gray stone, and tiles of green, blue and red on the towers, one colour for each wall.', basis: 'guess', why: 'The roofs and palaces of the city are bright with glazed tile. Its walls are not described.' },
    { what: 'Six arches carry the bridge.', basis: 'guess', why: 'It has to cross three hundred feet.' },
  ],
  build(whole) {
    const b = whole.from(0, 0, -MIDDLE), city = b.from(0, DEEP, 0);
    b.put('strip', GROUND, 0, 0, FACE + MOAT / 2, { size: [X * 2 - 2, 0.15, MOAT], seen: 0, shade: 0.72 });
    // Ground on both sides, and the slopes at the ends.
    for (const [z0, z1] of [[BACK, FACE], [LIP, END]] as const) b.put('terrace', STONE, 0, 0, (z0 + z1) / 2, { size: [X * 2, DEEP, z1 - z0], seen: 0, shade: GRAY });
    for (const [z, turn, mat] of [[END, 0, GRASS], [BACK, Math.PI, GROUND]] as const) { const at = b.from(0, 0, z, turn); at.put('terrace-glacis', mat, 0, 0, SLOPE / 2, { size: [X * 2, DEEP, SLOPE], seen: 0 }).put('terrace-glacis', PAVING, 0, 0.25, SLOPE / 2, { size: [32, DEEP, SLOPE], seen: 0 }); }
    city.put('strip', GRASS, 0, 0.02, (LIP + END) / 2 + 1, { size: [X * 2, 0.12, FORT - 1.4], seen: 0 }).put('strip', GROUND, 0, 0.02, (BACK + FACE) / 2, { size: [X * 2, 0.12, FACE - BACK], seen: 0 });
    city.put('strip', PAVING, 0, 0.1, (LIP + END) / 2, { size: [32, 0.12, FORT], seen: 0 }).put('strip', PAVING, 0, 0.1, (BACK + FACE) / 2, { size: [32, 0.12, FACE - BACK], seen: 0 });
    for (const [z, turn] of [[FACE, 0], [LIP, Math.PI]] as const) b.from(0, 0, z, turn).bays('ashlar-great', STONE, X * 2, 0, { size: [undefined, DEEP - 0.5], seen: 10, shade: GRAY * 0.92 });
    for (const s of [-1, 1]) b.from((s * (X + 76)) / 2, DEEP, LIP + 2.4).bays('moat-wall', STONE, X - 76, 0, { seen: 5, shade: GRAY * 1.1 });

    // The bridge.
    for (let i = 0; i < 6; i++) { const at = b.from(0, 0, FACE + 25 + i * 50, Math.PI / 2); at.put('moat-arch', STONE, 0, 0, 0, { size: [50, DEEP, undefined], seen: 0, shade: GRAY * 1.08 }); for (const s of [-1, 1]) at.put('bridge-wall', STONE, 0, DEEP, s * 15.1, { seen: 0, shade: GRAY * 1.12 }); }
    for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const z = FACE + i * 50; b.put('block', STONE, s * 18, 0, z, { size: [6.5, DEEP + 2.6, 8], seen: 0, shade: GRAY * 1.05 }); city.put('lamp-post', 'wood', s * 17.4, 2.6, z, { seen: 5, shade: 0.8 }).put('lamplight', 'glow', s * 17.4, 12.9, z, { size: [0.55, 1, 0.55], seen: 1.5 }); }
    city.put('strip', PAVING, 0, 0.12, FACE + MOAT / 2, { size: [28.4, 0.12, MOAT], seen: 0, shade: 0.95 });

    grayed(b, () => {
      for (const w of WALLS) ring(city, w);
      // The fortress: four walls round a court, a round tower on each corner, and the road straight through.
      const wide = 148, out = city.from(0, 0, END - 16), back = city.from(0, 0, LIP + 8, Math.PI), deep = FORT - 24;
      for (const [f, k] of [[out, 1.45], [back, 1.3]] as const) { const g = gateway(f, 0, 18, 56, { k }); parapet(f, g.w, 56); parapet(f.from(0, 0, -18, Math.PI), g.w, 56); for (const s of [-1, 1]) { const a = g.w / 2; curtain(f, (s * (a + wide / 2)) / 2, wide / 2 - a, 46, { thick: 14 }); f.put('arrowslit', 'stone', s * (a + 12), 20, 0.3); lamp(f, s * (g.clear + 3.4), 10, 0.3); } }
      for (const s of [-1, 1]) { const side = city.from((s * wide) / 2, 0, (LIP + END) / 2 - 4, (-s * Math.PI) / 2); curtain(side, 0, deep - 26, 46, { thick: 14 }); for (const x of [-24, 0, 24]) side.put('arrowslit', 'stone', x, 20, 0.3); }
      for (const s of [-1, 1]) for (const z of [END - 24, LIP + 16]) tower(city, s * (wide / 2 - 2), z, 36, 72, z > LIP + 40 ? 0 : Math.PI);
      for (const s of [-1, 1]) out.put('banner', SCARLET, s * 52, 18, 0.6, { size: [9, 19, undefined], seen: 8, shade: 1.2 });
    });
    for (const s of [-1, 1]) for (const [i, w] of WALLS.entries()) flag(city, s * 30 * 0.9, w.gate + 1, w.z - 14, 0.4 + i * 0.05);
    for (const s of [-1, 1]) flag(city, s * (148 / 2 - 2), 72 + 46, END - 24, 0.4);

    // Between the walls: a guardhouse by each gate, lamps along the road, and the wagons that wait to go in.
    for (const [i, { z, thick }] of WALLS.slice(0, 2).entries()) {
      const s = i ? -1 : 1, at = city.from(s * 62, 0, z - thick - 62), m: Main = { w: 54, deep: 28, h: 21, storeys: 2, rise: 21, body: STONE, shade: GRAY * 1.08, roof: i ? BLUE : GREEN }, walls = house(at, m);
      rows(walls, m, 'front', 5, 'wood', 1.1, { slits: true }); rows(walls, m, 'back', 5, 'wood', 1.1, { slits: true }); for (const k of ['left', 'right'] as const) rows(walls, m, k, 2, 'wood', 1.1, { slits: true, skip: (f, j) => !f && j === 0 && k === (s > 0 ? 'left' : 'right') });
      const side = s > 0 ? walls.left : walls.right, x = s > 0 ? -6.6 : -6.6; strongDoor(side, x); lamp(side, x + 4.8, 7, 0.3); at.put('chimney-stack', STONE, 18, 33, 0, { size: [6, 15, undefined], turn: Math.PI / 2, shade: GRAY, seen: 0 });
      for (const t of [-1, 1]) for (const d of [60, 150, 240]) city.put('lamp-post', 'wood', t * 20, 0, z - thick - d, { seen: 5, shade: 0.8 }).put('lamplight', 'glow', t * 20, 10.3, z - thick - d, { size: [0.55, 1, 0.55], seen: 1.5 });
      for (let k = 0; k < 4; k++) wagon(city, -s * (36 + (k % 2) * 16), z - thick - 70 - k * 26, 0.12 * (k - 1), k !== 2);
      city.put('trough', STONE, -s * 84, 0, z - thick - 110, { shade: GRAY * 1.2 }).put('hitchrail', 'wood', -s * 84, 0, z - thick - 100).put('brazier', 'stone', 24, 0, z - thick - 30, { shade: 0.5 });
    }
    // Inside the first wall: narrow streets of poor houses, on both sides of the road.
    const poor = houses.find((h) => h.id === 'poor-house')!, roofs = [RED, GREEN, BLUE, GOLD, GREEN];
    for (const [s, x0, z0] of [[-1, 86, 232], [-1, 86, 130], [1, 104, 132]] as const) {
      city.put('strip', PAVING, (s * (X + 34)) / 2, 0.1, z0, { size: [X - 36, 0.1, 13], seen: 0, shade: 0.9 });
      for (const side of [0, 1]) for (let i = 0, x = x0 + side * 5; i < 5; i++) {
        const w = 22 + Math.floor(b.rng() * 8), deep = 24, storeys = b.rng() < 0.6 ? 2 : 3; if (x + w > X - 4) break;
        poor.build(city.from(s * (x + w / 2), 0, z0 + (side ? 1 : -1) * (8 + deep / 2), side ? Math.PI : 0), { w, deep, h: storeys * 10.4, rise: deep * 0.8, storeys, place: 'alone', body: 'stone', roof: roofs[(i + side * 2 + (s > 0 ? 1 : 0)) % 5] }); x += w + 2.5;
      }
    }
    wagon(city, -6, FACE + 190, Math.PI, true); wagon(city, 7, FACE + 120, 0, true); wagon(city, -6, FACE + 240, Math.PI, true); wagon(city, 6, END - 60, 0, false);
  },
};
