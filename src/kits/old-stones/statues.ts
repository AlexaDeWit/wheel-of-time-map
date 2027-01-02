// Statues of people nobody remembers, and what weather, farmers and diggers have left of them.
import type { Building } from '../format';
import { blocks, bramble, grass, hill, mound, src, wood } from './build';
import { BARE, CRYSTAL, EARTH, GRAY, LIGHT, MEADOW, RIVER, STONE, TURF, WOOD } from './stuffs';

const WHO = { what: 'The face.', basis: 'guess', why: 'No features are told beyond those above. It is nobody’s portrait.' } as const;
export const kings: Building = {
  id: 'river-kings', name: 'The kings and queens above the Arinelle', place: 'river-kings', ground: [560, 210], sign: null,
  says: [
    { what: 'For half a mile the bluffs on both sides of the Arinelle are carved into kings and queens, each a hundred feet high. All of them wear crowns, no two are alike, and the river laps at their feet.', basis: 'book', src: src(['EotW', 24]) },
    { what: 'Wind and rain have worn the oldest, at the north end, almost smooth. Further south the faces still show.', basis: 'book', src: src(['EotW', 24]) },
    { what: 'The robes, and the hands on a sword that stands on its point.', basis: 'guess', why: 'How they stand is not told. Rulers on tombs and seals often hold a sword like this.' },
    { what: 'That there are seven of them here.', basis: 'guess', why: 'This is a stretch of about five hundred feet. The row goes on for half a mile.' }, WHO,
  ],
  build(b) {
    for (let i = 0; i < 7; i++) b.put('wild-cliff', BARE, (i - 3) * 80, 0, -60, { seen: 0, shade: 0.86 }); b.put('strip', RIVER, 0, 0.3, 44, { size: [560, 0.1, 116], seen: 0, shade: 0.9 }); const old = ['worn', 'worn', 'b', '', 'b', '', ''];
    for (let i = 0; i < 7; i++) { const at = b.from((i - 3) * 78, 0, -41), w = old[i], shade = b.between(0.6, 0.68); at.put('box', BARE, 0, -3, 0, { size: [44, 6, 30], seen: 0, shade: 0.8 }); at.put(w ? `wild-robe-${w}` : 'wild-robe', STONE, 0, 3, 0, { seen: 0, shade }); const [hw, hh, hd] = b.sizeOf('wild-head-king'); at.put(w === 'worn' ? 'wild-head-worn' : i % 2 ? 'wild-head-queen-river' : 'wild-head-king', STONE, 0, 86.5, 1, { size: [hw * 1.35, hh * 1.35, hd * 1.35], seen: 0, shade }); }
    for (let i = 0; i < 30; i++) { const x = -270 + i * 18.6; b.tree(x, -88 - (i % 2) * 9, b.between(26, 44), { y: 117 }); } for (let i = 0; i < 26; i++) { const k = b.between(0.2, 0.5); b.put('wild-giant-b', BARE, b.between(-270, 270), -0.6, b.between(-20, -8), { size: [16 * (0.6 + k), 6.5 * (0.6 + k), 20 * (0.6 + k)], turn: i, seen: 0, shade: 0.72 }); }
  },
};
export const giant: Building = {
  id: 'tremonsien-statue', name: 'The stone giant at Tremonsien', place: 'tremonsien-statue', ground: [520, 470], sign: null,
  says: [
    { what: 'A man of stone as big as a hill lies buried near the village of Tremonsien. Diggers have laid bare his bearded face and the hand that holds a ball of crystal.', basis: 'book', src: src(['TGH', 20]) },
    { what: 'The ball is at least twenty paces across. To Rand, light seems to dance in it, and he wonders that nobody else notices.', basis: 'book', src: src(['TGH', 20]) },
    { what: 'King Galldrian has hundreds of men digging, with wagons, ropes and guards, to bring the giant to his capital.', basis: 'book', src: src(['TGH', 20]) },
    { what: 'It is a tool from the Age of Legends for drawing on the One Power, one of a pair. Its twin lies on Tremalking.', basis: 'book', src: src(['TSR', 58], ['WH', 35]) },
    { what: 'The face is about ninety feet long.', basis: 'inferred', src: src(['TGH', 20]), why: 'It goes with a hand that can hold a ball of sixty feet.' },
    { what: 'The ramps, the cranes and the heaps of earth.', basis: 'history', why: 'A dig of this size needs them.', read: [{ work: 'Building in Egypt: Pharaonic Stone Masonry', author: 'Dieter Arnold', note: 'Ramps of earth and timber sledges for moving statues of many hundred tons.' }] }, WHO,
  ],
  build(b) {
    b.put('yard', EARTH, 0, 0.1, 0, { size: [500, 0.1, 450], seen: 0, shade: 0.95 }); const k = 8.8;
    // The face, looking up and to the south out of the ground, and the ball beyond it in its hand.
    b.put('wild-head-giant', STONE, -95, -14, -20, { size: [8.6 * k, 10.4 * k, 11 * k], turn: 0.35, seen: 0, shade: LIGHT }); const h = b.from(95, -12, -30, -0.3); h.put('wild-cup', STONE, 0, 0, 0, { size: [84, 78, 84], seen: 0, shade: LIGHT }).put('wild-ball', CRYSTAL, 0, 15.6, 0, { size: [60, 60, 60], seen: 0, shade: 1.1, when: 'tremonsien-ball' }).put('wild-ball', CRYSTAL, 0, 15.8, 0, { size: [59.6, 59.6, 59.6], seen: 0, shade: 3.4, when: 'tremonsien-light' });
    for (const [x, z, w, t, d] of [[-95, -120, 250, 46, 110], [100, -130, 220, 40, 100], [-205, -10, 90, 34, 190], [212, -20, 84, 36, 190], [0, -70, 90, 30, 130]] as const) hill(b.from(x, 0, z), w, t, d, EARTH, b.between(0.8, 0.95)); for (let i = 0; i < 12; i++) { const a = b.between(-2.4, 2.4), r = b.between(150, 205); hill(b.from(r * Math.sin(a), 0, Math.abs(r * Math.cos(a)) * 0.95), 44, b.between(8, 16), 34, EARTH, 0.9); }
    // Cranes, planks and carts.
    for (const [x, z, t] of [[-38, 38, 0.5], [40, 34, -0.4], [160, 46, 0.9], [-165, 52, -0.8]] as const) b.from(x, 0, z, t).put('crane', WOOD, 0, 0, 0, { seen: 0, shade: 0.8 }); for (let i = 0; i < 5; i++) b.put('box', WOOD, -20 + i * 9, 0.2, 90 + i * 12, { size: [26, 0.5, 9], turn: 0.5, seen: 0, shade: 0.75 }); for (let i = 0; i < 18; i++) b.put('barrel', WOOD, b.between(-150, 150), 0, b.between(70, 130), { seen: 2, shade: 0.8 }); blocks(b, 380, 110, 30, { big: 4, mat: BARE, moss: 0, free: () => true });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28; b.tree(246 * Math.sin(a), 220 * Math.cos(a), b.between(28, 46)); }
  },
};
export const queen: Building = {
  id: 'shiotan-queen', name: 'The fallen queen of Shiota', place: 'shiotan-queen', ground: [200, 170], sign: null,
  says: [
    { what: 'Pieces of a huge statue lie among the boulders below a pass. A ringed hand grips a broken sword, and a cracked head wears a crown of daggers that stand on end.', basis: 'book', src: src(['TPoD', 22]) },
    { what: 'Nobody knows her name.', basis: 'book', src: src(['TPoD', 22]) },
    { what: 'She ruled Shiota, a nation that came after the Trolloc Wars and fell to Artur Hawkwing.', basis: 'inferred', src: src(['TPoD', 22], ['Companion', 'Shiota']), why: 'The pass lies in what was Shiota, and she is said to be a queen of it.' },
    { what: 'How big each piece is, and which way it lies.', basis: 'guess', why: 'The statue is only called huge.' }, WHO,
  ],
  build(b) {
    b.put('yard', EARTH, 0, 0.1, 0, { size: [190, 0.1, 160], seen: 0, shade: 0.85 }); hill(b.from(-10, 0, -66), 180, 26, 70, BARE, 0.72); const k = 2.5; b.put('wild-head-queen', STONE, -34, -3, 4, { size: [9.6 * k, 12.4 * k, 10.4 * k], turn: -0.3, seen: 0, shade: LIGHT }); b.put('wild-sword-broken', STONE, 42, -7, 10, { size: [26, 27, 14], turn: -0.15, seen: 0, shade: LIGHT });
    for (let i = 0; i < 46; i++) { const x = b.between(-90, 90), z = b.between(-76, 74), q = b.between(0.55, 0.95); if (Math.hypot(x + 34, z - 4) < 24 || Math.hypot(x - 42, z - 10) < 20 || (z > 14 && Math.abs(x) < 60 && i % 3)) continue; const n = b.pick(['wild-giant-a', 'wild-giant-b', 'wild-giant-c']), [w, h, d] = b.sizeOf(n); b.put(n, BARE, x, mound(x + 10, z + 66, 180, 26, 70) - 1.5, z, { size: [w * q * 0.92 + 1, h * q + 0.8, d * q + 1], turn: i, seen: 0, shade: b.between(0.62, 0.8) }); } blocks(b, 170, 120, 24, { big: 5, moss: 0.1, shade: LIGHT, free: (x, z) => Math.hypot(x + 34, z - 4) > 16 && Math.hypot(x - 42, z - 10) > 14 });
    grass(b, 180, 150, 40, () => true, MEADOW); for (const [x, z] of [[-84, -40], [80, -44], [88, 40], [-80, 56]] as const) b.tree(x, z, b.between(18, 30), { kind: 'pine' });
  },
};
export const columns: Building = {
  id: 'altara-column-forest', name: 'The forest of columns', place: 'altara-column-forest', ground: [300, 260], sign: null,
  says: [
    { what: 'A whole forest of thick fluted columns stood here among the trees. Farmers who needed stone have cut nearly all of them down to the ground.', basis: 'book', src: src(['TPoD', 3]) },
    { what: 'The boulders beside the track were once the toes of a warrior queen, whose statue was almost two hundred feet high.', basis: 'book', src: src(['TPoD', 3]) },
    { what: 'Shiota built it.', basis: 'inferred', src: src(['TPoD', 3], ['TPoD', 22]), why: 'Another giant queen of Shiota lies not far off.' },
    { what: 'The grid of the columns, and the three that still stand.', basis: 'history', why: 'Halls of very many columns stand in even rows.', read: [{ work: 'The Complete Temples of Ancient Egypt', author: 'Richard H. Wilkinson', note: 'Hypostyle halls: a close grid of thick columns, as at Karnak.' }] },
  ],
  build(b) {
    const spots: [number, number][] = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) { const x = (i - 6) * 20, z = (j - 4.2) * 20; spots.push([x, z]); const v = b.rng(); if (v < 0.03) b.put('column', STONE, x, -1, z, { size: [9, 42, 9], seen: 0, shade: GRAY }); else if (v < 0.9) b.put('column-broken', v < 0.3 ? MEADOW_STONE : STONE, x, -0.7, z, { size: [9.6, v < 0.12 ? b.between(9, 22) : b.between(2.7, 5), 9.6], turn: i + j, seen: 0, shade: GRAY * b.between(0.9, 1.1) }); if (v > 0.86) b.put('column-fallen', STONE, x + 6, -1.2, z + 9, { size: [40, 6.4, 11], turn: b.rng() * 3, seen: 0, shade: GRAY }); }
    b.put('wild-toes', STONE, -20, 0, 96, { size: [42, 9, 24], turn: 0.1, seen: 0, shade: LIGHT }); b.put('strip', EARTH, 0, 0.1, 118, { size: [300, 0.1, 12], seen: 0, shade: 0.95 });
    wood(b, 295, 210, 60, (x, z) => z < 78 && spots.every(([a, c]) => Math.hypot(x - a, z - c) > 8), { low: 40, high: 70 }); grass(b, 290, 250, 150, (_, z) => Math.abs(z - 118) > 8); for (let i = 0; i < 22; i++) bramble(b, b.between(-135, 135), b.between(-115, 70));
  },
};
const MEADOW_STONE = 'stone|5' as const;
export const head: Building = {
  id: 'altara-statue-head', name: 'The stone giant up to his shoulders', place: 'altara-statue-head', ground: [170, 150], sign: null,
  says: [
    { what: 'In forested hills somewhere between Caemlyn and Salidar the head and shoulders of an enormous figure come up out of the earth, with a grimace that weather has worn.', basis: 'book', src: src(['LoC', 34]) },
    { what: 'Whether the rest of him is still below, nobody in the story asks.', basis: 'inferred', src: src(['LoC', 34]), why: 'The scene passes it by in a line.' },
    { what: 'How big he is.', basis: 'guess', why: 'Enormous is all that is told. This head is sixteen feet high.' }, WHO,
  ],
  build(b) { hill(b.from(0, 0, -18), 130, 12, 110, TURF, 1.3); const at = b.from(0, 3, 4, 0.15), k = 1.9; at.put('wild-shoulders', STONE, 0, 0, 0, { size: [39 * 1.15, 19 * 1.1, 19.5 * 1.15], seen: 0, shade: GRAY }).put('wild-head-grim', STONE, 0, 15.4, 0.6, { size: [8.6 * k, 10.2 * k, 10 * k], seen: 0, shade: GRAY * 1.08 }); for (const [x, z] of [[-24, 8], [22, 10], [30, -6], [-32, -4], [6, 15]] as const) bramble(b, x, z, 4); at.from(-15, 0, 9.5).put('creeper', 'leaf', 0, 0, 0, { size: [9, 11, undefined], seen: 0, shade: 0.8 }); wood(b, 165, 145, 40, (x, z) => Math.hypot(x, z) > 42 && !(z > -10 && Math.abs(x) < 62), { low: 44, high: 72 }); grass(b, 160, 140, 70, (x, z) => Math.hypot(x, z) > 26, TURF, (x, z) => mound(x, z + 18, 130, 12, 110) - 0.2); blocks(b, 90, 80, 12, { big: 3.6, free: (x, z) => Math.hypot(x, z) > 28 }); },
};
export const arm: Building = {
  id: 'ghealdan-sword-arm', name: 'The arm with the sword', place: 'amahnrukane-hand', ground: [190, 150], sign: null,
  says: [
    { what: 'A huge statue lies on its side, nearly all of it under the ground. One arm stands up out of the earth and holds the hilt of a sword, and the blade runs into the ground.', basis: 'book', src: src(['ToM', 10]) },
    { what: 'A patch of trees is beside it, and open meadow in front.', basis: 'book', src: src(['ToM', 10]) },
    { what: 'The ridge in the turf is the shoulder and the side of the figure below.', basis: 'inferred', src: src(['ToM', 10]), why: 'The rest of it has to be somewhere.' },
    { what: 'How high the arm is.', basis: 'guess', why: 'No measure is given.' },
  ],
  build(b) { hill(b.from(-16, 0, -14, 0.2), 120, 8, 56, TURF, 1.35); b.put('wild-sword-arm', STONE, -6, 1.5, 0, { seen: 0, shade: LIGHT }); grass(b, 185, 145, 150, (x, z) => Math.hypot(x + 9, z) > 5, TURF, (x, z) => Math.max(0, mound(x + 16, z + 14, 120, 8, 56) - 0.6)); wood(b, 180, 140, 46, (x, z) => x > 34 && z < 10 || z < -48, { low: 36, high: 58 }); for (const [x, z] of [[-14, 6], [-2, -9], [34, 6]] as const) bramble(b, x, z, 3); blocks(b, 90, 40, 7, { big: 3, free: (x) => Math.abs(x) > 16 }); },
};
export const woman: Building = {
  id: 'maredo-stone-face', name: 'The stone face above the plain', place: 'maredo-stone-face', ground: [170, 150], sign: null,
  says: [
    { what: 'On a wooded hill a night’s ride from Illian lies a stone face two paces long, so worn that only the hair shows it to be a woman’s.', basis: 'book', src: src(['TDR', 44]) },
    { what: 'The stones on the hill have corners too square to be natural. Something stood here once.', basis: 'book', src: src(['TDR', 44]) },
    { what: 'That she looks up at the sky.', basis: 'guess', why: 'How the face lies is not told.' }, WHO,
  ],
  build(b) { const y = (x: number, z: number) => mound(x, z, 160, 20, 140), k = 0.66; hill(b, 160, 20, 140, TURF, 1.3); b.put('wild-head-woman', STONE, 0, y(0, 22) - 1.8, 22, { size: [9.6 * k, 9 * k, 12 * k], turn: 0.5, seen: 0, shade: LIGHT }); blocks(b, 130, 110, 70, { big: 4, y, free: (x, z) => Math.hypot(x, z - 22) > 7, moss: 0.4 }); grass(b, 150, 130, 110, (x, z) => Math.hypot(x, z - 22) > 7.5, TURF, (x, z) => y(x, z) - 0.2); wood(b, 165, 145, 46, (x, z) => Math.hypot(x, z - 22) > 20 && !(z > 0 && Math.abs(x) < 46), { low: 34, high: 58, lift: y }); },
};
