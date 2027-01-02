// The north gate of Maradon: the moat with the river in it, the bridge, the wall, and the great court behind.
// The bed of the moat is at y = 0, and the ground on both sides is raised. On the map the moat is dug: see `moat` in format.ts.
import type { Building, Raise } from '../format';
import { curtain, gateway, parapet, roundTower, squareTower, steps } from '../shienar/forts';
import { lamp, streetLamp } from '../borderland/build';
import { book, grayed, horse, horsePost } from './build';
import { BLUE, DIM, GRASS, GROUND, PAVING, ROOF, SILVER, SLATE, STONE, TRIM, WATER } from './stuffs';

/** Half the width of it all; how deep the moat is and how high the water; the walk of the wall over the ground; where things lie
 *  along z: the wall's face, the moat's far lip, the inner wall's face, and both ends. */
const X = 215, DEEP = 26, WET = 19, WALK = 62, FACE = 40, MOAT = 96, LIP = FACE + MOAT, FLAT = 50, SLOPE = 34, INNER = -150, BACK = -200, THICK = 24;

/** The Silver Fish on dark blue, hung down a wall. `y` is the foot of the cloth. */
export function fishBanner(wall: Raise, x: number, y: number, z: number, big = 1) { wall.put('banner', BLUE, x, y, z, { size: [8 * big, 16 * big, undefined], seen: 8, shade: 0.8 }).put('fishes', SILVER, x, y + 4.6 * big, z + 0.55, { size: [5 * big, 6.6 * big, undefined], seen: 5, shade: 1.1 }); }
export function fishFlag(b: Raise, x: number, y: number, z: number, turn: number) { b.put('pole', 'wood', x, y, z, { size: [0.9, 28, 0.9], seen: 6 }); b.from(x, y + 22.4, z, turn).put('pennant', BLUE, 0, 0, 0, { seen: 6, shade: 0.8 }); }
/** A round tower with a watch room under slate, inside its battlements. */
function tower(b: Raise, x: number, z: number, thick: number, high: number) {
  roundTower(b, x, z, thick, high, { slits: 3 });
  const k = Math.max(1, thick / 36);
  b.put('drum', STONE, x, high - 2, z, { size: [20 * k, 20, 20 * k], seen: 0, shade: DIM * 1.05 }).put('cone-roof', SLATE, x, high + 17.8, z, { size: [25 * k, 34 * k, 25 * k], seen: 0, shade: ROOF });
}

export const wall: Building = {
  id: 'maradon-wall', name: 'The north gate of Maradon', place: 'maradon', ground: [430, 440], sign: null, moat: { deep: DEEP, near: FACE, far: LIP, wall: FACE - 3 - THICK / 2, water: WET },
  says: [
    { what: 'A moat runs round the whole city, filled by the River Arinelle. Trollocs crossed it on rafts.', basis: 'book', src: book('Companion', 'Maradon', ['ToM', 28]) },
    { what: 'Only two gates lead in, one in the north wall and one in the south.', basis: 'book', src: book('Companion', 'Maradon') },
    { what: 'The wall is of stone, with battlements wide enough for Asha’man to fight from.', basis: 'book', src: book('ToM', 21) },
    { what: 'Inside the gate lies a court so large that an army camped in it and horsemen could charge across it. Ituralde made it a trap.', basis: 'book', src: book('ToM', 24, ['ToM', 28]) },
    { what: 'A hill rises to the north, built up into a fort over the years. The Blight can be seen from the highest towers.', basis: 'book', src: book('ToM', 18, ['EotW', 20]) },
    { what: 'The towers of the outer wall are round, and a second wall with square towers divides the city inside. A bridge crosses the moat at each gate.', basis: 'book', src: [{ book: 'Map', note: 'city plan in Towers of Midnight' }] },
    { what: 'The channelers of the Shadow blew a wide gap in this wall. Kept as a ruin, it shows such gaps.', basis: 'book', src: book('ToM', 28) },
    { what: 'The bridge is of stone, and its last stretch is a drawbridge.', basis: 'guess', why: 'Nobody would leave a whole bridge standing so near the Blight.' },
    { what: 'The wall is 62 feet high and 24 thick, and the moat 96 feet wide.', basis: 'guess', why: 'No measure is given. Fal Dara’s wall is fifty feet, and Maradon is the greater city.' },
    { what: 'Slate on the towers, the Silver Fish on dark blue over the gate, the inner wall this close behind, and the walls at the sides that close the court.', basis: 'guess', why: 'The colours are those of the banner in the Companion. The plan gives no distances, and both walls have to fit on one plot.' },
  ],
  build(b) {
    const city = b.from(0, DEEP, 0), up = LIP + FLAT;
    b.put('strip', GROUND, 0, 0, FACE + MOAT / 2, { size: [X * 2 - 2, 0.15, MOAT], seen: 0, shade: 0.6 }).put('box', WATER, 0, 0.2, FACE + MOAT / 2, { size: [X * 2 - 1, WET, MOAT - 0.5], seen: 0, shade: 0.75 });
    b.put('terrace', STONE, 0, 0, (FACE + BACK) / 2, { size: [X * 2, DEEP, FACE - BACK], seen: 0, shade: DIM }).put('terrace', STONE, 0, 0, LIP + FLAT / 2, { size: [X * 2, DEEP, FLAT], seen: 0, shade: DIM });
    b.put('terrace-glacis', GRASS, 0, 0, up + SLOPE / 2, { size: [X * 2, DEEP, SLOPE], seen: 0 });
    city.put('strip', GRASS, 0, 0.02, LIP + FLAT / 2 + 1, { size: [X * 2, 0.12, FLAT - 1.4], seen: 0 }).put('strip', PAVING, 0, 0.02, (FACE + BACK) / 2, { size: [X * 2, 0.12, FACE - BACK], seen: 0, shade: 0.9 }).put('strip', PAVING, 0, 0.1, LIP + FLAT / 2, { size: [30, 0.12, FLAT], seen: 0 });
    b.put('terrace-glacis', PAVING, 0, 0.25, up + SLOPE / 2, { size: [30, DEEP, SLOPE], seen: 0 });
    for (const [z, turn] of [[FACE, 0], [LIP, Math.PI]] as const) b.from(0, 0, z, turn).bays('ashlar-great', STONE, X * 2, 0, { size: [undefined, DEEP - 0.5], seen: 10, shade: DIM * 0.9 });
    for (const s of [-1, 1]) b.from((s * (X + 18)) / 2, DEEP, LIP + 2.4).bays('moat-wall', STONE, X - 18, 0, { seen: 5, shade: DIM * 1.15 });

    // The bridge: an arch of stone from the far side, a pier, and timbers that can be drawn up.
    const span = 54, gap = MOAT - span - 10, pier = FACE + gap + 5, at = b.from(0, 0, LIP - span / 2, Math.PI / 2);
    at.put('moat-arch', STONE, 0, 0, 0, { size: [span, DEEP, 30], seen: 0, shade: DIM * 1.15 }); for (const s of [-1, 1]) at.put('bridge-wall', STONE, 0, DEEP, s * 14.1, { size: [span, undefined, undefined], seen: 0, shade: DIM * 1.25 });
    b.put('block', STONE, 0, 0, pier, { size: [38, DEEP - 0.1, 10], seen: 0, shade: DIM * 1.1 }); city.put('strip', PAVING, 0, 0.12, LIP - span / 2 - 5, { size: [26, 0.12, span + 10], seen: 0, shade: 0.95 });
    city.put('drawbridge', 'wood', 0, -2, FACE + gap / 2, { size: [18, undefined, gap + 3], seen: 0, shade: 1.1 });
    for (const s of [-1, 1]) { b.put('block', STONE, s * 15.5, 0, pier, { size: [7, DEEP + 7, 10], seen: 0, shade: DIM * 1.2 }); city.put('brazier', STONE, s * 15.5, 7, pier, { shade: 0.5 }).put('lamplight', 'glow', s * 15.5, 9.4, pier, { size: [0.63, 1.2, 0.63] }); streetLamp(city, s * 19, LIP + 14); }

    grayed(b, () => {
      // The wall, its gate and its towers.
      const w = city.from(0, 0, FACE - 3), g = gateway(w, 0, 40, 78, { k: 1.4 }); parapet(w, g.w, 78);
      for (const s of [-1, 1]) {
        const near = s * (g.w / 2 + 18), far = 168; tower(w, near, -12, 42, 100); w.put('block', 'stone', s * (g.w / 2 + 15), 0, -26, { size: [30, 78, 28], seen: 0 });
        curtain(w, s * (Math.abs(near) + 19 + far - 16) / 2, far - Math.abs(near) - 35, WALK, { thick: THICK }); curtain(w, s * (far + 16 + X) / 2, X - far - 16, WALK, { thick: THICK }); tower(w, s * far, -8, 36, 90);
        for (const x of [74, 104, 134]) w.put('arrowslit', 'stone', s * x, 30, 0.3); fishBanner(w, near, 40, 9.4, 1.35);
        lamp(w, s * (g.clear + 3.4), 10, 0.3); lamp(w.from(0, 0, -40, Math.PI), s * (g.clear + 3.4), 10, 0.3);
        // Galleries on the inner side, to shoot down into the court.
        for (const x of [92, 130]) w.from(0, 0, -THICK, Math.PI).put('archers-balcony', 'stone', s * x, 30, 0);
      }
      const inside = w.from(0, 0, -THICK, Math.PI); steps(inside, -150, 0, WALK); steps(inside, 62, 0, WALK);
      // The inner wall, with its square towers.
      const i = city.from(0, 0, INNER), h = gateway(i, 0, 20, 52, { k: 1.25 }); parapet(i, h.w, 52);
      for (const s of [-1, 1]) { squareTower(i.from(0, 0, 5), s * (h.w / 2 + 14), 28, 30, 72, { gallery: false }); curtain(i, s * (h.w / 2 + 28 + X) / 2, X - h.w / 2 - 28, 42, { thick: 14 }); squareTower(i.from(0, 0, 5), s * 150, 26, 26, 62, { gallery: false }); lamp(i, s * (h.clear + 3), 9, 0.3); const deep = FACE - 3 - THICK - INNER; curtain(city.from(s * (X - 1), 0, INNER + deep / 2, (-s * Math.PI) / 2), 0, deep, 42, { thick: 14 }); }
    }, DIM * 1.08);
    fishFlag(city, 30, 148, FACE - 15, 0.4); fishFlag(city, -30, 148, FACE - 15, 0.4);
    // The court: horses, water, fires for the guard.
    for (const s of [-1, 1]) { for (const x of [70, 110, 150]) { city.put('hitchrail', 'wood', s * x, 0, -66); horse(city, s * x - 2, -60, 0.2 * s, x / 10); } city.put('trough', STONE, s * 90, 0, -62, { shade: TRIM }).put('brazier', STONE, s * 26, 0, -36, { shade: 0.5 }).put('lamplight', 'glow', s * 26, 2.4, -36, { size: [0.63, 1.2, 0.63] }); streetLamp(city, s * 30, -100); streetLamp(city, s * 96, -112); horsePost(city, s * 44, -128); }
    horse(city, 52, -92, 2.2, 3); horse(city, 60, -86, 2.4, 1); horse(city, -46, -96, -1.2, 2);
  },
};
