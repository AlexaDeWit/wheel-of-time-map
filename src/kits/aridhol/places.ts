// The places in Shadar Logoth where something happens: where they slept, where Mordeth found them, the gate, the walled
// place with its benches, the Waygate, the street of the needle with and without Mashadar, and the hall of balconies.
import type { Building, Raise } from '../format';
import { ARENA, BAY, SAYS, STOREY, domed, fell, fountain, hall, range, rubbleHill, snag, spill, statue, street, tower, vines, walk, type Fate } from './build';
import { BRICK, DEAD, DULL, FLOOR, FOG, GEMS, GOLD, MARBLE, PALE, PAVING, SHINING, src } from './stuffs';
import { Biome } from '../../contracts';

const E19 = src(['EotW', 19]), E20 = src(['EotW', 20]), A41 = src(['ACoS', 41]), L21 = src(['LoC', 21]);

export const shelter: Building = {
  id: 'shadar-logoth-shelter', name: 'The white building where they slept', place: 'shadar-logoth', ground: [230, 190], sign: null,
  says: [
    { what: 'This white stone building may have been an inn. In its day it was double the size of Baerlon’s Stag and Lion.', basis: 'book', src: E19 },
    { what: 'Its upper floors are a hollow shell. The sky shows through empty window frames, but the ground floor is sound.', basis: 'book', src: E19 },
    { what: 'A doorway without a door, wide enough for two horses side by side, leads into one huge room with a dirty floor of tiles. Behind it is another as large, where the horses stood.', basis: 'book', src: E19 },
    { what: 'From the back room one way leads to an alley, and another into a dark place full of cobwebs.', basis: 'book', src: E19 }, SAYS.hollow, SAYS.weeds,
    { what: 'The broken dome at one end.', basis: 'inferred', src: E19, why: 'No building in the city seemed to be without a dome or more.' }, SAYS.plan,
  ],
  build(b) {
    street(b, 230, 190, { clear: (_, z) => z > 50 || z < -70 }); const c = b.from(0, 0, -8), up = fell(3 * STOREY, 0.72, 4), sound: Fate = (x, z) => Math.max(30, up(x, z)); hall(c, 6, 4, 3, sound, { doors: [2], roof: false, inner: false, within: false });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) c.put('box', MARBLE, (i - 2.5) * BAY, STOREY - 2, (j - 1.5) * BAY, { size: [BAY, 2, BAY], seen: 0, shade: DULL * 0.8 });
    c.put('strip', `roof|${Biome.Hills}`, 0, 0.3, 0, { size: [138, 0.1, 90], seen: 0, shade: 0.8 }); range(c, 6, 1, () => 200, { doors: [1, 4], spills: false, shade: DULL * 0.9 });
    domed(c, 46, STOREY + 0.5, -22, 'round', 42, '-half', { ring: false, turn: 4 }); spill(b.from(-52, 0, 46), 0, 0, 0.9); spill(c.from(-72, 0, -10, Math.PI / 2), 0, 0, 0.8);
    for (let i = 0; i < 5; i++) c.put('rubble', i % 2 ? BRICK : MARBLE, b.between(-55, 55), STOREY, b.between(-32, 32), { size: [14, 3.4, 11], turn: b.rng() * 6, seen: 0, shade: 0.7 });
    snag(b, 86, 66); statue(b, -88, 66, 'statue-legs', { k: 1.2 });
  },
};

const HALL_UP = 13;
export const columnHall: Building = {
  id: 'shadar-logoth-column-hall', name: 'The hall where Mordeth waited', place: 'shadar-logoth', ground: [270, 300], sign: null,
  says: [
    { what: 'Tall stone columns, one row behind another, rise before a tall building, and steps lead up to them. Here Rand, Mat and Perrin sat down to rest at sunset.', basis: 'book', src: E19 },
    { what: 'Mordeth came out between the columns, a sleek, bald man who said he was a treasure hunter.', basis: 'book', src: E19 },
    { what: 'Just inside, narrow steps wind down to a passage with torches, and to a room with tiled walls. Gold and jewels lie there in heaps as high as a man’s waist.', basis: 'book', src: E19 },
    { what: 'The treasure room can be seen through a breach in the side of the base.', basis: 'guess', why: 'In the book nothing shows outside, and the stair goes deep. We opened it so that a visitor can find it.' },
    SAYS.domes, SAYS.weeds, SAYS.gone, SAYS.plan,
  ],
  build(b) {
    street(b, 270, 300, { clear: (x, z) => z > 106 || Math.abs(x) > 92 }); const y = HALL_UP, c = b.from(0, y, -42);
    // The base. Its right half is hollow, for the room below.
    b.put('block', FLOOR, -34, 0, -12, { size: [108, y, 176], seen: 0, shade: 0.72 }).put('block', FLOOR, 54, 0, 26, { size: [68, y, 100], seen: 0, shade: 0.72 }).put('block', FLOOR, 54, 0, -87, { size: [68, y, 26], seen: 0, shade: 0.72 }); const cellar = b.from(54, 0, -49);
    cellar.put('box', FLOOR, 0, y - 2, 0, { size: [68, 2, 51], seen: 0, shade: 0.72 }).put('strip', `roof|${Biome.Shallows}`, 0, 0.3, 0, { size: [66, 0.1, 49], seen: 0, shade: 0.75 }); for (const z of [-22, -11, 14, 22]) cellar.put('post-torn', FLOOR, 31, 0, z, { size: [6, z % 11 ? 11.4 : 9, 6], seen: 0, shade: 0.72 });
    for (const [s, z] of [[1, 25.2], [-1, -25.2]] as const) for (let i = 0; i < 11; i++) cellar.from(-30 + i * 6, 0, z, s > 0 ? Math.PI : 0).put('box', i % 2 ? `roof|${Biome.Ocean}` : `roof|${Biome.Shallows}`, 0, 0, 0.3, { size: [5.7, y - 2.4, 0.5], seen: 0, shade: 0.9 });
    const torch = (x: number, z: number) => cellar.put('pole', 'metal', x, 0, z, { size: [0.5, 7, 0.5], shade: 0.6 }).put('flame', 'glow', x, 7, z, { seen: 2 });
    for (let i = 0; i < 13; i++) { const x = -25 + (i % 5) * 11 + b.between(-2, 2), z = -15 + Math.floor(i / 5) * 14 + b.between(-2, 2), k = b.between(0.8, 1.4); cellar.put('hoard', GOLD, x, 0.3, z, { size: [10 * k, 3.6 * b.between(0.9, 1.3), 10 * k], turn: i, seen: 0, shade: b.between(0.95, 1.2) }); for (let j = 0; j < 3; j++) cellar.put('box', GEMS[(i + j) % 3], x + b.between(-2, 2), 1.9, z + b.between(-2, 2), { size: [0.7, 0.7, 0.7], turn: j, seen: 1, shade: 1.5 }); } torch(-29, -20); torch(-29, 20); torch(4, -21); torch(4, 21);
    b.put('steps-vast', FLOOR, 0, 0, 86, { size: [180, y, 24], seen: 0, shade: 0.8 }); spill(cellar.from(36, 0, 2, -Math.PI / 2), 0, 2, 0.75);
    // Four rows of columns, most of them up, and the hall behind.
    const porch = b.from(0, y, 42); walk(porch, 13, 0.78, { rows: 4, across: 15, gap: 13.5, high: 42 });
    hall(c, 7, 3, 2, (x, z) => Math.max(z > 30 ? 200 : 30, fell(2 * STOREY, 0.9, 3)(x, z)), { doors: [2, 3, 4], roof: false, inner: false, open: [0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const)) });
    domed(c, 0, 2 * STOREY, 0, 'tall', 66, '-hacked', { turn: 2 }); for (const s of [-1, 1]) for (const i of [-1, 0, 1]) c.from(s * 36, 0, 0, (s * Math.PI) / -2).put('wall', MARBLE, i * (BAY - 1.5), STOREY, -1.8, { seen: 0, shade: DULL }).put(i ? 'wall' : 'wall-door', MARBLE, i * (BAY - 1.5), 0, -1.8, { seen: 0, shade: DULL });
    for (const s of [-1, 1]) statue(b, s * 106, 110, s < 0 ? 'statue-headless' : 'statue', { k: 1.6 }); snag(b, 112, -96);
  },
};

export const gate: Building = {
  id: 'shadar-logoth-gate', name: 'The gate of Shadar Logoth', place: 'shadar-logoth', ground: [380, 360], sign: null,
  says: [
    { what: 'An opening in a wall covered with vines, where a gate once was. Only its two towers are left, broken off on top.', basis: 'book', src: E20 },
    { what: 'Inside is an open square with a huge fountain: a big round basin with a cluster of broken statues in the middle.', basis: 'book', src: E20 },
    { what: 'To reach the gate across the square is nearly a hundred spans of open ground.', basis: 'book', src: E20 },
    { what: 'An army of Manetheren came here to avenge Prince Caar. It found the gates torn down and nothing alive inside the walls.', basis: 'book', src: src(['EotW', 19], ['Companion', 'Caar']) },
    { what: 'Forest comes close to the wall outside.', basis: 'book', src: E20 }, { what: 'The height of the wall and the stretches where it has come down.', basis: 'guess', why: 'No measure is given.' }, SAYS.weeds, SAYS.gone,
  ],
  build(b) {
    street(b, 380, 250, { weeds: 0.4, clear: (x, z) => Math.hypot(x, z - 40) > 62 && z > -90 }); const w = b.from(0, 0, -118);
    for (const s of [-1, 1]) {
      const t = w.from(s * 30, 0, 0); t.put('tower-shaft', MARBLE, 0, 0, 0, { size: [40, 50, 40], seen: 0, shade: 0.72 }).put('tower-snapped', MARBLE, 0, 50, 0, { size: [37, s > 0 ? 40 : 25, 37], turn: s > 0 ? 1 : 4, seen: 0, shade: 0.72 });
      for (let i = 0; i < 4; i++) { const x = s * (64 + i * 30), torn = i === (s > 0 ? 2 : 3); w.put(torn ? 'rampart-torn' : 'rampart', MARBLE, x, 0, 0, { seen: 0, shade: 0.7 }); if (torn) { spill(w, x, 5, 0.9); spill(w.from(0, 0, 0, Math.PI), -x, 5, 0.9); } }
      for (const a of [0, Math.PI]) vines(w.from(s * 108, 0, a ? -5.6 : 5.6, a), 116, 12, 16); for (let i = 0; i < 9; i++) { const a = i * 0.7; w.from(s * 30 - 20 * Math.sin(a), 0, 20 * Math.cos(a), a).put('creeper', i % 3 ? DEAD : 'leaf', 0, 0, -0.3, { size: [10, 15.5, undefined], seen: 0, shade: 0.8 }); }
    }
    for (let i = 0; i < 11; i++) b.tree(-175 + i * 34 + (Math.abs(i - 5) < 1 ? 40 : 0), -152 - (i % 2) * 14, b.between(38, 62), { shade: b.between(0.8, 1) });
    // The fountain of broken statues.
    const f = b.from(0, 0, 40); f.put('basin', MARBLE, 0, 0, 0, { size: [112, 9, 112], seen: 0, shade: DULL }); f.put('box', MARBLE, 0, 1, 0, { size: [34, 5, 34], turn: 0.4, seen: 0, shade: DULL });
    for (const [x, z, s, k, t] of [[0, 0, 'statue-headless', 2.6, 0.3], [20, 9, 'statue-legs', 2.2, 1.5], [-20, 11, 'statue', 1.9, -0.9], [7, -21, 'statue-legs', 2.5, 3], [-18, -14, 'statue-headless', 1.9, 4]] as const) { const [w0, h0, d0] = b.sizeOf(s); f.put(s, MARBLE, x, x ? 1 : 8.8, z, { size: [w0 * k, h0 * k, d0 * k], turn: t, seen: 0, shade: PALE }); } f.put('statue-fallen', MARBLE, 30, 1.5, 24, { size: [13, 9, 24], turn: 1, seen: 0, shade: PALE }).put('statue-fallen', MARBLE, -26, 1.5, 26, { size: [11, 7, 20], turn: 2.6, seen: 0, shade: PALE });
    for (const s of [-1, 1]) { const h = b.from(s * 142, 0, 76, s * -1.5708); hall(h, 5, 3, 2, fell(2 * STOREY, s > 0 ? 0.72 : 0.5, 6 + s), { doors: [2], inner: false }); if (s > 0) domed(h, 0, 2, 0, 'round', 54, '-shard', { ring: false }); } snag(b, -60, 128); snag(b, 74, -40);
  },
};

export const arena: Building = {
  id: 'shadar-logoth-benches', name: 'The walled place with the benches', place: 'shadar-logoth', ground: [680, 680], sign: null,
  says: [
    { what: 'All of Emond’s Field would fit within its walls, under the open sky. Rows upon rows of stone benches go round it.', basis: 'book', src: E19 },
    { what: 'To Rand it is almost as if he can make out an audience in the shadows, staring at three boys who disturb their rest.', basis: 'book', src: E19 },
    { what: 'Nobody in the story knows what it was for.', basis: 'book', src: E19 },
    { what: 'A round floor of nearly four hundred feet, twenty rows, and a wall of arches outside.', basis: 'history', why: 'The measures fit a village green with houses round it. Real places of this kind carry their benches on arches, which let a crowd in and out.', read: [{ work: 'Roman Amphitheatres: From Their Origins to the Colosseum', author: 'Katherine E. Welch', note: 'Seats in rings on vaults, and many ways in through the arches below.' }] },
    { what: 'The sand, the trees and the fallen stretch.', basis: 'guess', why: 'Nothing is told of what it looks like up close.' }, SAYS.gone,
  ],
  build(b) {
    b.put('terrace-disc', PAVING, 0, -2.9, 0, { size: [676, 3, 676], seen: 0, shade: 0.66 }).put('terrace-disc', `road|${Biome.Steppe}`, 0, -2.6, 0, { size: [378, 3, 378], seen: 0, shade: 0.8 });
    const { n, r, out } = ARENA, one = (2 * Math.PI * (out + 2)) / n;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI, at = b.from(Math.sin(a) * r, 0, -Math.cos(a) * r, a), way = i % 12 === 0, hurt = i > 14 && i < 21 ? 1 : b.rng();
      if (!way) at.put(hurt > 0.66 ? 'benches-broken' : 'benches', MARBLE, 0, 0, 0, { seen: 0, shade: b.between(0.76, 0.86) });
      const w = b.from(Math.sin(a) * (out + 2), 0, -Math.cos(a) * (out + 2), a + Math.PI), high = i > 14 && i < 21 ? 30 - 16 * Math.sin(((i - 14) / 7) * Math.PI) : 58 + 30 * Math.sin(i * 0.9) * Math.sin(i * 0.37);
      const mid = w.from(0, 0, 0); for (const s of [-1, 1]) range(mid.from((s * one) / 4, 0, 0), 1, 3, (x) => high + x * s * 0.2, { doors: [0], wide: one / 2, spills: false });
      if (way) for (const s of [-1, 1]) at.from(s * 11.5, 0, -50, Math.PI / 2).put('block', MARBLE, 0, 0, 0, { size: [100, 24, 3], seen: 0, shade: 0.72 }); else if (high < 24) spill(w, 0, 2, 1.1);
    }
    for (let i = 0; i < 40; i++) { const a = b.rng() * 6.28, q = b.between(20, 184); b.put('weeds', DEAD, q * Math.sin(a), 0.3, q * Math.cos(a), { shade: b.between(0.7, 1) }); } for (let i = 0; i < 6; i++) { const a = 1 + i * 1.03, q = b.between(90, 170); snag(b, q * Math.sin(a), q * Math.cos(a)); }
    for (let i = 0; i < 12; i++) { const a = b.between(1.9, 2.8), q = b.between(150, 186), k = b.between(0.7, 1.4); b.put('rubble', MARBLE, q * Math.sin(a), 0, -q * Math.cos(a), { size: [14 * k, 4 * k, 12 * k], turn: a, seen: 0, shade: 0.72 }); }
  },
};

export const waygateSquare: Building = {
  id: 'shadar-logoth-waygate', name: 'The square of the Waygate', place: 'shadar-logoth', ground: [800, 760], sign: null,
  says: [
    { what: 'One of the great squares of Aridhol, with palaces and what is left of palaces all round it. A weathered mound of rubble fills one end.', basis: 'book', src: src(['LoC', 21], ['ACoS', 41]) },
    { what: 'In the middle, where a fountain might be, is a Waygate, a tall slab carved with vines and leaves so fine that they seem about to stir.', basis: 'book', src: L21 },
    { what: 'Round it ran a filigree fence of bright metal, as high as an Ogier and without a spot of rust. It fell to pieces at Rand’s touch, and he wove it back together. Later its panels lie toppled in the night.', basis: 'book', src: src(['LoC', 21], ['ACoS', 41]) },
    { what: 'An Ogier grove grew here. The people cut it down within thirty years of the Ogier’s leaving, to make room for the city.', basis: 'book', src: src(['LoC', 21], ['ACoS', 41]) },
    { what: 'From a tower a little way off, whole and more than fifty paces high, with a winding stair, Rand watched this square at night for Sammael.', basis: 'book', src: A41 },
    { what: 'A palace whose front leans towards the street, its columns broken.', basis: 'book', src: L21 }, SAYS.shells, SAYS.hollow, SAYS.gone,
    { what: 'The width of the square, which palaces stand round it, and how close the tower is.', basis: 'guess', why: 'It is called huge. Rand stops well short of it when he climbs the tower.' },
  ],
  build(b) {
    street(b, 800, 760, { weeds: 0.35, clear: (x, z) => Math.abs(x) < 190 && z > -140 && z < 230 || z > 330 });
    const g = b.from(0, 0, 30); g.put('terrace-disc', FLOOR, 0, -1.6, 0, { size: [74, 3, 74], seen: 0, shade: 0.9 }); g.put('waygate', `stone|${Biome.Ice}`, 0, 1.4, 0, { size: [13, 14.5, 2.6], seen: 0, shade: 0.56 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.28319, r = 31.6, up = [3, 4, 5, 11, 12].includes(i); g.from(-Math.sin(a) * r, 1.4, Math.cos(a) * r, a).put(up ? 'fence-panel' : 'fence-fallen', SHINING, 0, 0, up ? 0 : b.between(4, 9), { turn: up ? 0 : b.between(-0.4, 0.4), seen: 2, shade: 1.15 }); }
    // The mound, at the far end.
    for (const [x, z, w, h, d, t] of [[-20, -240, 250, 62, 200, 0], [-120, -224, 200, 44, 170, 0.5], [88, -232, 200, 48, 180, -0.4]] as const) rubbleHill(b.from(x, 0, z, t), w, h, d, 4); spill(b.from(60, 0, -120), 0, 0, 1.4);
    // Palaces.
    const west = b.from(-268, 0, 60, Math.PI / -2), fw = fell(3 * STOREY, 0.78, 8); hall(west, 10, 5, 3, fw, { doors: [3, 4, 5, 6], open: [[0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3], [7, 1], [8, 1], [9, 1], [7, 2], [8, 2], [9, 2], [7, 3], [8, 3], [9, 3]] });
    for (const [x, t, st] of [[-84, 'tall', '-hacked'], [84, 'onion', '-half']] as const) { const c = west.from(x, 0, 0); for (const [dx, dz, turn] of [[0, 36, 0], [0, -36, Math.PI], [-36, 0, Math.PI / 2], [36, 0, -Math.PI / 2]] as const) for (const i of [-1, 0, 1]) for (const y of [0, 1, 2]) c.from(dx, 0, dz, turn).put(y || i ? 'wall' : 'wall-door', MARBLE, i * BAY, y * STOREY, -1.8, { seen: 0, shade: DULL }); domed(c, 0, 3 * STOREY, 0, t, 66, st, { turn: 1.3 }); }
    walk(b.from(-176, 0, 60, Math.PI / -2), 20, 0.5, { across: 18 });
    const east = b.from(272, 0, 40, Math.PI / 2); hall(east, 8, 4, 2, fell(2 * STOREY, 0.66, 11), { doors: [3, 4], open: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]] }); const e = east.from(-60, 0, 10); for (const [dx, dz, turn] of [[0, 36, 0], [0, -36, Math.PI], [-36, 0, Math.PI / 2], [36, 0, -Math.PI / 2]] as const) for (const i of [-1, 0, 1]) for (const y of [0, 1]) e.from(dx, 0, dz, turn).put(y || i ? 'wall' : 'wall-door', MARBLE, i * BAY, y * STOREY, -1.8, { seen: 0, shade: DULL }); domed(e, 0, 2 * STOREY, 0, 'round', 66, '', { shade: PALE }); east.from(52, 0, 0, 2).put('dome-melon-half', MARBLE, 0, -4, 0, { size: [66, 29, 66], seen: 0, shade: PALE });
    // South: the leaning front, a small palace, and the tower that Rand climbs.
    const s = b.from(-90, 0, 292, Math.PI); hall(s, 7, 3, 2, fell(2 * STOREY, 0.7, 14), { doors: [3] }); walk(s.from(0, 0, 50), 12, 0.3, { rows: 1 }); const s2 = b.from(120, 0, 292, Math.PI); hall(s2, 5, 3, 1, fell(STOREY, 1, 3), { doors: [2], roof: false, inner: false, open: [0, 1, 2, 3, 4].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const)) }); domed(s2, 0, STOREY, 0, 'onion', 62, '-hacked', { turn: 3 });
    tower(b, 236, 262, 3, 34, true, { lantern: false }); tower(b, 232, -190, 6, 44, false); tower(b, -262, -210, 3, 40, false, { left: 0.8 });
    for (const [x, z, st] of [[-120, 190, 'statue-headless'], [130, 180, 'statue-legs'], [-130, -90, 'statue'], [136, -96, 'statue-fallen']] as const) statue(b, x, z, st, { k: 2, turn: b.rng() * 6 }); for (const [x, z] of [[-60, 150], [92, 96], [150, 20], [-148, 20], [40, 350]] as const) snag(b, x, z);
  },
};

/** A street with the needle, from one crossing to the next. By night Mashadar is abroad in it. */
function needleStreet(b: Raise) {
  street(b, 460, 320, { clear: (x, z) => Math.abs(z) < 42 || Math.abs(x) < 46, weeds: 0.6 });
  b.put('needle', MARBLE, 0, 0, 0, { seen: 0, shade: PALE });
  const nw = b.from(-130, 0, -94), ne = b.from(132, 0, -94), sw = b.from(-130, 0, 94, Math.PI), se = b.from(132, 0, 94, Math.PI);
  hall(nw, 6, 4, 3, fell(3 * STOREY, 0.82, 21), { doors: [2, 3], inner: false }); hall(ne, 6, 4, 2, fell(2 * STOREY, 0.78, 23), { doors: [3], open: [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [i + 2, j] as const)) }); hall(sw, 6, 4, 2, (x, z) => (x > 20 && z > 0 ? 12 : fell(2 * STOREY, 0.9, 25)(x, z)), { doors: [1], inner: false }); hall(se, 6, 4, 2, fell(2 * STOREY, 0.6, 27), { doors: [4], inner: false });
  domed(nw.from(0, 0, 0), -36, 1, 0, 'round', 60, '-shard', { ring: false, turn: 1 }); domed(se, 30, 2, -6, 'melon', 62, '-half', { ring: false, turn: 2 }); walk(ne.from(0, 0, 58), 11, 0.35, { rows: 1 });
  for (const [x, z] of [[-36, 0], [40, 2], [-160, 0], [170, 0]] as const) if (Math.abs(x) > 100) fountain(b, x, z, 44); else statue(b, x, z, x < 0 ? 'statue-legs' : 'statue-headless', { k: 1.3, turn: x < 0 ? 1.57 : -1.57 }); snag(b, 30, -128); snag(b, -24, 128); spill(b.from(-70, 0, 42, Math.PI), 0, 0, 1.3); spill(b.from(-50, 0, 46, Math.PI), 0, 0, 1);
}
const NEEDLE = { what: 'A thick needle of stone rises at a crossing, covered with flowing script. By some miracle it is still straight.', basis: 'book', src: A41 } as const;
export const street1: Building = {
  id: 'shadar-logoth-street', name: 'The street of the needle', place: 'shadar-logoth', ground: [460, 320], sign: null,
  says: [NEEDLE, { what: 'Every crossing has its ornament: a bronze fountain, a spire, a statue raised on a base. The fountains are dry, and most of the rest has fallen.', basis: 'book', src: src(['EotW', 19], ['ACoS', 41]) }, { what: 'Towards the middle of the road is the safest place to walk. Any wall may fall at any time.', basis: 'book', src: A41 }, SAYS.brick, SAYS.hollow, SAYS.weeds, SAYS.gone, SAYS.plan],
  build: needleStreet,
};
export const night: Building = {
  id: 'shadar-logoth-mashadar', name: 'The same street after sunset, with Mashadar', place: 'shadar-logoth', ground: [460, 320], sign: null,
  says: [
    { what: 'After dark a silver-gray fog, glowing like a full moon, comes out of the ground and the windows. Its arms grow thick as horses, and feel the air for what they want.', basis: 'book', src: src(['EotW', 20], ['ACoS', 41]) },
    { what: 'It is Mashadar, made from the hate and suspicion that killed the city. To touch it is death, for Trollocs and Halfmen too.', basis: 'book', src: src(['EotW', 19], ['EotW', 20]) },
    { what: 'It doesn’t come out everywhere at once. Other streets stay clear.', basis: 'book', src: E20 }, NEEDLE, SAYS.hollow, SAYS.plan,
  ],
  build(b) {
    needleStreet(b);
    for (const [x, z, t, k, y] of [[-96, -14, 0.25, 1.5, 0], [-44, 22, -0.4, 1.2, 1], [-140, 20, 0.1, 1.3, 2], [78, 30, 2.7, 0.9, 0], [104, 24, 0.6, 1.1, 3], [16, 52, 1.5, 0.8, 0], [-70, -34, 1.2, 1, 6]] as const) b.put('mashadar-arm', FOG, x, y, z, { size: [44 * k, 11 * k, 10 * k], turn: t, seen: 0, shade: 1.6 });
    for (const [x, z, t] of [[-130, -94, 0], [132, 94, Math.PI]] as const) { const w = b.from(x, 0, z, t).walls(6 * BAY, 4 * BAY).front; for (const i of [-2, -1, 1, 2]) w.put('mashadar-window', FOG, (i - 0.5) * BAY, 2.6, -2.4, { size: [9, 15, b.between(3.6, 7)], seen: 0, shade: 1.6 }); }
  },
};

export const balconies: Building = {
  id: 'shadar-logoth-balconies', name: 'The hall of balconies', place: 'shadar-logoth', ground: [290, 260], sign: null,
  says: [
    { what: 'Blocks are strewn over a vast stone floor, some as big as a man, and there are dark holes where it has given way. High walls close it in all round.', basis: 'book', src: A41 },
    { what: 'Deep balconies run all the way round, one above another. Of a great roof only a piece at one corner is left.', basis: 'book', src: A41 },
    { what: 'Rand falls through the floor here, and a man he doesn’t know pulls him out. Mashadar pours from a balcony, and their two streams of balefire meet.', basis: 'book', src: A41 },
    { what: 'A row of open arches leads out on one side, to a broad room with trembling arches and an alley behind.', basis: 'book', src: A41 }, SAYS.gone,
    { what: 'Three tiers, and how large the hall is.', basis: 'guess', why: 'Neither is told.' },
  ],
  build(b) {
    street(b, 290, 260, { clear: (x, z) => z > 96 || Math.abs(x) > 124 }); const nx = 9, nz = 7, w = nx * BAY, d = nz * BAY, c = b.from(0, 0, -16), fate: Fate = (x, z) => (x < -40 && z < -20 ? 200 : 62 + 26 * Math.sin(x * 0.03 + 2) * Math.cos(z * 0.04)), any = [...Array(nx).keys()].flatMap((i) => [...Array(nz).keys()].map((j) => [i, j] as const));
    hall(c, nx, nz, 4, fate, { doors: [2, 3, 4, 5, 6], roof: false, inner: false, open: any, within: false });
    for (const [dx, dz, t, n] of [[0, d / 2 - 3.6, Math.PI, nx], [0, -d / 2 + 3.6, 0, nx], [-w / 2 + 3.6, 0, -Math.PI / 2, nz], [w / 2 - 3.6, 0, Math.PI / 2, nz]] as const) for (let f = 1; f < 4; f++) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * BAY, x = dx + u * Math.cos(t), z = dz + u * Math.sin(t); if (fate(x, z) < f * STOREY + 8 || b.rng() < 0.12) continue; c.from(dx, 0, dz, t).put('gallery', MARBLE, u, f * STOREY - 4, 0, { size: [BAY, undefined, undefined], seen: 0, shade: DULL }); }
    for (const [i, j] of [[0, 0], [1, 0], [0, 1]] as const) c.put(i + j ? 'slab-torn' : 'box', MARBLE, (i - 4) * BAY, 4 * STOREY - 2, (j - 3) * BAY, { size: [BAY, 2, BAY], turn: j ? Math.PI / 2 : 0, seen: 0, shade: DULL * 0.9 });
    for (let i = 0; i < 26; i++) { const x = b.between(-86, 92), z = b.between(-62, 64), k = b.between(2, 6.5); c.put('stone-block', MARBLE, x, 0, z, { size: [k * 1.3, k, k], turn: b.rng() * 6, seen: 0, shade: b.between(0.66, 0.84) }); } for (let i = 0; i < 12; i++) c.put('rubble', i % 2 ? MARBLE : BRICK, b.between(-90, 90), 0, b.between(-66, 66), { size: [14, 3.6, 12], turn: i, seen: 0, shade: 0.7 });
    for (const [x, z, k] of [[18, 6, 1.5], [-34, 30, 1], [60, -26, 1.1], [44, 38, 0.8]] as const) c.put('hole', `stone|${Biome.BlastedLands}`, x, 0.26, z, { size: [13 * k, 0.5, 11 * k], turn: x, seen: 0, shade: 0.25 });
  },
};
