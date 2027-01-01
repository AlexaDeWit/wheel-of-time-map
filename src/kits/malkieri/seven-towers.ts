// The Seven Towers of Malkier: one of them as it stood, and one as the Blight has left it.
import type { Building, Raise } from '../format';
import { lamp, streetLamp } from '../borderland/build';
import { book, craneBanner, craneFlag, heap, sickly, WHITE_CRANE } from './build';
import { FOUL, GRASS, PALE, PAVING, ROOF, SICK, SLATE, STAINED, STONE, TRIM, WATER } from './stuffs';

/** Its storeys from the ground up: across, and how high. Then the walk, a slimmer shaft, a second walk and the point. */
const STOREYS = [[118, 72], [108, 66], [100, 62], [92, 60], [85, 58], [78, 56], [72, 54]] as const, CROWN = 20;
const V = book('TGH', 23);

export function seamless(b: Raise) {
  let y = 0;
  for (const [i, [w, h]] of STOREYS.entries()) {
    b.put('tower-tier', STONE, 0, y, 0, { size: [w, h, w], seen: 0, shade: PALE }); y += h;
    if (i === 3) { b.put('tower-crown', STONE, 0, y - 9, 0, { size: [112, CROWN, 112], seen: 0, shade: TRIM }); y += 2; }
  }
  b.put('tower-crown', STONE, 0, y - 10, 0, { size: [96, CROWN + 3, 96], seen: 0, shade: TRIM }); const walk = y + 3.8;
  b.put('tower-tier', STONE, 0, walk, 0, { size: [44, 58, 44], seen: 0, shade: PALE }).put('tower-crown', STONE, 0, walk + 50, 0, { size: [56, 16, 56], seen: 0, shade: TRIM });
  b.put('cone-roof', SLATE, 0, walk + 59, 0, { size: [43, 50, 43], seen: 0, shade: ROOF });
  return { walk, top: walk + 107 };
}
export const tower: Building = {
  id: 'seven-towers', name: 'One of the Seven Towers', place: null, ground: [330, 330], sign: null,
  says: [
    { what: 'Seven towers stood in the city of Malkier, so high that they brushed the clouds. Banners with the Golden Crane flew at their tops.', basis: 'book', src: V },
    { what: 'They overtopped anything in Cairhien.', basis: 'book', src: book('KoD', 9) },
    { what: 'The Thousand Lakes ran through the city like a necklace, and it had a thousand gardens.', basis: 'book', src: V },
    WHITE_CRANE,
    { what: 'Kings of Malkier bore the title Lord of the Seven Towers.', basis: 'book', src: book('EotW', 47) },
    { what: 'About 615 feet high.', basis: 'inferred', src: book('KoD', 9), why: 'It has to be higher than the Topless Towers, which we build at 570 feet. No book gives a number.' },
    { what: 'Twelve sides, with a rib of stone up every corner, pointed windows, and two walks that stand out from the wall.', basis: 'guess', why: 'No book describes the shape of one. They were fortresses as well as landmarks.' },
    { what: 'Pale gray stone under dark slate.', basis: 'guess', why: 'No colour is told.' },
    { what: 'The garden round its foot and the landing on the lake.', basis: 'guess', why: 'The lakes and the gardens are the book’s. Where they lay is not told.' },
  ],
  build(b) {
    b.put('strip', GRASS, 0, 0.02, 0, { size: [322, 0.1, 322], seen: 0 });
    // The lake in front, and a quay along it. The tower stands back from the water.
    b.put('strip', WATER, 0, 0.1, 128, { size: [322, 0.1, 66], seen: 0 });
    b.from(0, 0, 94).put('block', STONE, 0, 0, 0, { size: [322, 3.2, 4], seen: 0, shade: TRIM }); for (const s of [-1, 1]) b.put('block', STONE, s * 12, 0, 106, { size: [5, 3.2, 24], seen: 0, shade: TRIM }); b.put('block', STONE, 0, 0, 108, { size: [20, 2.2, 28], seen: 0, shade: PALE });
    const t = b.from(0, 0, -36); t.put('strip', PAVING, 0, 0.1, 96, { size: [26, 0.1, 64], seen: 0 }).put('block', STONE, 0, 0, 74, { size: [26, 1.6, 6], seen: 0, shade: TRIM }).put('terrace-round', STONE, 0, 0, 0, { size: [150, 3, 150], seen: 0, shade: PALE * 0.95 });
    t.put('terrace', STONE, 0, 0, 0, { size: [90, 2.9, 90], seen: 0, shade: PALE }).put('terrace-stump', STONE, 0, 3, 0, { size: [100, 66, 100], seen: 0, shade: PALE * 0.9 }); // for when it is a ruin: nobody sees these before that
    const up = t.from(0, 3, 0), { top, walk } = seamless(up), face = up.from(0, 0, 57.5);
    // The door.
    face.put('block', STONE, 0, 0, 2, { size: [30, 34, 10], seen: 0, shade: PALE }); const d = face.from(0, 0, 7); d.put('gable-wall', STONE, 0, 34, 0.1, { size: [30, 15, 1], seen: 0, shade: PALE }).put('gable', SLATE, 0, 33.6, -5.4, { size: [30, 16, 13], seen: 0, shade: ROOF }); d.put('ring-arch', STONE, 0, 0, -0.9, { size: [16.4, 30, 5.6], seen: 0, shade: TRIM }); d.put('door-strapped', 'wood', 0, 0.2, -0.6, { size: [6.4, 10.4, undefined], shade: 0.9 }).put('box', 'wood', 0, 10.6, 0.2, { size: [11, 0.9, 0.9], seen: 4, shade: 0.8 }); d.put('crane', 'metal', 0, 35.6, 0.9, { size: [8, 6.8, undefined], seen: 4 });
    for (const s of [-1, 1]) { lamp(d, s * 10.4, 10, 0.4); craneBanner(d, s * 11.3, 15, 0.3, 0.8); }
    craneFlag(up, 0, top - 4, 0, { tall: 30, k: 1.5 }); for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.571; craneFlag(up, 43 * Math.sin(a), walk + 3, 43 * Math.cos(a), { tall: 26 }); }
    // The garden.
    for (const s of [-1, 1]) {
      t.put('strip', PAVING, s * 76, 0.1, 62, { size: [126, 0.1, 9], seen: 0 }); for (const z of [84, 112]) streetLamp(t, s * 17, z);
      for (const [x, z, h] of [[52, 106, 30], [88, 88, 36], [120, 110, 28], [140, 70, 34], [118, 22, 38], [146, -20, 30], [122, -66, 36], [84, -102, 32], [32, -112, 28]] as const) t.put('trunk', 'trunk', s * x, 0, z - 4, { size: [2, h * 0.5, 2], seen: 4 }).put('crown', 'leaf', s * x, h * 0.28, z - 4, { size: [h * 0.7, h * 0.72, h * 0.7], seen: 0, shade: 0.9 + 0.2 * b.rng() });
      for (const x of [40, 62, 84, 106]) { t.put('box', STONE, s * x, 0, 74, { size: [15, 1.3, 7], seen: 3, shade: TRIM }).put('box', 'leaf', s * x, 1.2, 74, { size: [13.6, 1.5, 5.6], seen: 3, shade: 1.1 }); }
      t.put('bench', 'wood', s * 73, 0, 69);
    }
    const f = t.from(-76, 0, 100); f.put('fountain', STONE, 0, 0, 0, { shade: TRIM }); t.from(76, 0, 100).put('fountain', STONE, 0, 0, 0, { shade: TRIM });
  },
};

const S = book('EotW', 48, ['EotW', 49]);
export const broken: Building = {
  id: 'seven-towers-broken', name: 'A broken tower of Malkier', place: null, ground: [460, 460], sign: null,
  says: [
    { what: 'Of the Seven Towers only stumps are left. In the evening Rand takes them for jagged hills, until the sun shows what they are.', basis: 'book', src: S },
    { what: 'They stand among lakes like beads on a necklace of many strings. In the morning the water is smooth and blue.', basis: 'book', src: S },
    { what: 'In the evening something huge rolls in the nearest lake, with tentacles all along it and a tail that ends in a sting. The tail rises thirty feet.', basis: 'book', src: book('EotW', 48) },
    { what: 'Sickly things grow round the hill from which Rand sees them.', basis: 'book', src: book('EotW', 49) },
    { what: 'In her test to become Aes Sedai, Nynaeve sees only rubble here, and lakes of thick oily water with dark shapes in them.', basis: 'book', src: book('ToM', 20) },
    { what: 'In a vision of a world without the Dark One, Rand sees them built strong again, as a monument. Whether that ever happened is not told.', basis: 'book', src: book('AMoL', 37) },
    { what: 'The stump is still a hundred feet high, and hollow, with its upper storeys lying round it.', basis: 'guess', why: 'From far away it can pass for a hill. How much stands is not told.' },
    { what: 'The black trees, the swellings like fungus, and their colours.', basis: 'guess', why: 'The Blight is full of such growth. What grows at this spot is not described.' },
  ],
  build(b) {
    b.put('terrace-shore', SICK, 0, -0.9, 0, { size: [450, 1, 450], seen: 0, shade: 0.7 });
    b.put('terrace-lake', FOUL, 96, -0.8, 122, { size: [270, 1, 200], seen: 0, shade: 0.62 }).put('terrace-lake', FOUL, -138, -0.8, 88, { size: [130, 1, 170], turn: 1, seen: 0, shade: 0.62 }).put('terrace-lake', FOUL, -60, -0.8, -168, { size: [190, 1, 100], turn: 0.3, seen: 0, shade: 0.62 });
    b.from(104, 0.1, 128, 0.35).put('beast-lake', 'blighted', 0, 0, 0, { seen: 0, shade: 0.85 });
    const t = b.from(-18, 0, -44, 0.5); t.put('terrace-stump', STONE, 0, 0, 0, { size: [122, 118, 122], seen: 0, shade: STAINED });
    // What came down: blocks of wall as big as houses, in the heaps they made.
    for (const [x, z, k, turn, y] of [[-84, 34, 1.5, 0.5, 0], [-96, -14, 1.2, 1.9, 0], [-70, 74, 1, -0.4, 0], [88, 8, 1.35, 2.6, 0], [74, -62, 1.1, 1, 0], [18, -92, 1.4, 3.3, 0], [-40, -88, 0.9, 0.2, 0], [22, 86, 1.1, 2.1, 0], [-126, 20, 0.8, 0.9, -2], [-108, 62, 0.7, 2.4, -1], [124, -40, 0.75, 0.3, -1], [64, 102, 0.7, 1.2, -4]] as const) t.from(x, y - 1.5, z, turn).put('terrace-fallen', STONE, 0, 0, 0, { size: [40 * k, 24 * k, 14 * k], seen: 0, shade: STAINED * b.between(0.9, 1.1) });
    for (let i = 0; i < 20; i++) { const a = i * 0.314 * 1.0 + 0.1, big = a > 3.4 && a < 5.4, r = big ? 74 : 65; t.from(r * Math.sin(a), 0, r * Math.cos(a), -a).put('rubble', STONE, 0, 0, 0, { size: [24, big ? 7.4 : 5, big ? 19 : 13], seen: 0, shade: STAINED * 0.95 }); }
    for (const [x, z] of [[-100, 50], [100, -18], [46, -96], [-70, -70]] as const) heap(t, x, z, 22, 6, 18, x);
    // The Blight.
    const lakes = [[96, 122, 125, 92], [-138, 88, 84, 84], [-60, -168, 92, 54]] as const, dry = (x: number, z: number) => Math.hypot(x, z) < 196 && Math.hypot(x + 18, z + 44) > 72 && lakes.every(([u, v, p, q]) => ((x - u) / p) ** 2 + ((z - v) / q) ** 2 > 1);
    sickly(b, 62, 60, 200, dry);
    for (const [a, y] of [[0.4, 0], [1.3, 0], [2.3, 0], [3.1, 0], [5.9, 0]] as const) t.from(61 * Math.sin(a), y, 61 * Math.cos(a), -a).put('creeper', 'blighted', 0, 0, 0, { size: [12.6, 16, undefined], seen: 0 }); 
  },
};
