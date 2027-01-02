// Houses with a name: the city's inns, the Nine Rings at Tremonsien and a merchant's house in Eianrod.
import { Biome } from '../../contracts';
import { DARK, GROUND, PAVING, SLATE, type Mat } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';
import { SIDES, beds, mansion, raised, say } from './masonry';

const BLUE: Mat = `roof|${Biome.Ocean}`, GREEN: Mat = `roof|${Biome.Forest}`, RED: Mat = `roof|${Biome.Rock}`, EARTH: Mat = `wood|${Biome.Hills}`, PALE: Mat = `wall|${Biome.Beach}`;
const lamps = (wall: Raise, x: number, y: number, apart = 6) => { for (const s of [-1, 1]) wall.put('lantern', 'metal', x + s * apart, y, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x + s * apart, y + 0.2, 1.3, { seen: 1 }); };
const MAKE = { what: 'Its measures, its mouldings and where its doors and chimneys are.', basis: 'guess', why: 'The book gives none of them.' } as const;

/** A cube of stone four storeys high. The Dragonwall's defender and the Great Tree could be twins. */
function cube(b: Raise) {
  const walls = mansion(b, { w: 54, deep: 54, storeys: 4, floor: 12.5, rise: 11, along: 5, side: 4, chimneys: [[-16, -12], [16, -12], [0, 15]] });
  b.put('strip', PAVING, 0, 0.1, 0, { size: [76, 0.1, 78], seen: 0 });
  lamps(walls.front, 0, 6.5, 5.6);
  return walls;
}
export const defender: Building = {
  id: 'defender-of-the-dragonwall', name: 'The Defender of the Dragonwall', place: 'cairhien-city', ground: [84, 92],
  sign: say('A crowned man with a foot on the chest of a red-haired man and a sword at his throat.', 'TGH', 25),
  says: [
    say('A tall cube of stone.', 'TGH', 31),
    say('A slate roof, on a street where the hill is cut into stone terraces.', 'TGH', 30),
    { what: 'The inn has three storeys at least.', basis: 'inferred', src: [{ book: 'TGH', ch: 25 }], why: 'Its guests look down on the street from two floors up.' },
    { what: 'It has a fourth storey.', basis: 'guess', why: 'It is a cube and called tall, and four storeys make one of a building this wide.' },
    { what: 'The crowned man is King Laman, in an Aiel War that ends as the city would like.', basis: 'inferred', src: [{ book: 'TGH', ch: 25 }], why: 'The name is the Aiel War’s, and red hair is an Aielman’s. The book does not name the two.' },
    say('It is set on fire on the day the Horn is stolen from Rand’s rooms, and the flames come out through the slates.', 'TGH', 30),
    MAKE,
  ],
  build(b) {
    const walls = cube(b);
    signs(walls.front, -9.5, 11.6, [['emblem-king', BLUE], ['emblem-crown', 'metal'], ['emblem-fallen', EARTH], ['emblem-hair', RED]]);
  },
};
export const greatTree: Building = {
  id: 'great-tree', name: 'The Great Tree', place: 'cairhien-city', ground: [84, 92],
  sign: { what: 'People no taller than its roots stand about a huge tree.', basis: 'guess', why: 'Only the name is told. The size is from the Great Trees of the Ogier.' },
  says: [
    say('It could be the twin of the Defender of the Dragonwall: the same tall cube of stone, the same dark panels and silver within.', 'TGH', 31),
    { what: 'The roof is slate.', basis: 'inferred', src: [{ book: 'TGH', ch: 30 }, { book: 'TGH', ch: 31 }], why: 'Its near twin has one.' },
    { what: 'It has four storeys.', basis: 'guess', why: 'As we made its twin.' },
    MAKE,
  ],
  build(b) { const walls = cube(b); signs(walls.front, -9.5, 11.6, [['emblem-tree', GREEN, 1.15], ['emblem-stem', 'wood']]); },
};
export const longMan: Building = {
  id: 'the-long-man', name: 'The Long Man', place: 'cairhien-city', ground: [66, 80],
  sign: { what: 'The man on the sign is drawn out to twice his height.', basis: 'guess', why: 'Only the name is told.' },
  says: [
    say('An inn in the city with private dining rooms, panelled in dark wood. Egwene and Gawyn meet there.', 'LoC', 25),
    { what: 'Its stone front is square, like its neighbours’.', basis: 'inferred', src: [{ book: 'ACoS', ch: 4 }], why: 'All the city, from shops to palaces, is stark squares and rectangles.' },
    { what: 'The inn is narrow and five storeys high, with a flat roof.', basis: 'guess', why: 'A joke on its name.' },
  ],
  build(b) {
    const walls = mansion(b, { w: 34, deep: 44, storeys: 5, floor: 11.5, body: DARK, along: 3, side: 3, door: 1, balconies: [[2, 1]], chimneys: [[-10, 8], [10, -12]] });
    b.put('strip', PAVING, 0, 0.1, 0, { size: [56, 0.1, 70], seen: 0 });
    lamps(walls.front, 0, 6.3, 5.3);
    signs(walls.front, 11.4, 12.2, [['emblem-long-man', BLUE]]);
  },
};

export const nineRings: Building = {
  id: 'nine-rings', name: 'The Nine Rings', place: 'tremonsien-village', ground: [130, 160],
  sign: { what: 'Nine rings are painted on the board over its doors.', basis: 'inferred', src: [{ book: 'TGH', ch: 20 }], why: 'The book gives a painted sign over the doors, and the name. What was painted there is not told.' },
  says: [
    say('The inn of Tremonsien crowns the village’s hill. It is of stone, with its painted sign above the entrance and posts in front to tie horses to.', 'TGH', 20),
    { what: 'It has two storeys, under slate.', basis: 'inferred', src: [{ book: 'TGH', ch: 21 }, { book: 'TFoH', ch: 31 }], why: 'Guests sleep upstairs, and slate is what this country’s towns are roofed with.' },
    say('The village is cut into the hill in terraces, its streets as straight as the slope allows. Each house has an exact garden.', 'TGH', 20),
    { what: 'The low terrace and its ramp, the stable and the trough.', basis: 'guess', why: 'Travellers come here with horses. The book does not show the yard.' },
  ],
  build(b) {
    const up = raised(b, 120, 4, 112), inn = up.from(-8, 0, 12), walls = mansion(inn, { w: 62, deep: 42, storeys: 2, floor: 11.5, rise: 9.6, doorway: 12.1, blind: [[1, 3]], along: 7, side: 3, chimneys: [[-20, -6], [20, 6]] });
    walls.front.put('name-board', PALE, 0, 12.9, 0.5, { size: [11, 7.4, undefined], seen: 0 }).put('emblem-rings', BLUE, 0, 13.5, 0.95, { size: [6, 6, undefined], seen: 3, shade: 0.9 });
    b.put('terrace-slope', 'stone', -8, 0, 69, { seen: 0 });
    lamps(walls.front, 0, 7, 7);
    for (const x of [-21, 21]) walls.front.put('hitchrail', 'wood', x, 0, 12);
    walls.front.put('bench', 'wood', -13, 0, 1.7).put('bench', 'wood', 13, 0, 1.7).put('trough', 'stone', 34, 0, 12);
    const stable = up.from(44, 0, -18, Math.PI / 2), s = { w: 48, deep: 24, h: 10 }, w = stable.walls(s.w, s.deep); // its doors face the inn
    stable.put('block', 'stone', 0, 0, 0, { size: [s.w, s.h, s.deep], seen: 0 }).hip('slate-hip', SLATE, { w: 43, deep: 25.5, rise: 5.6, up: s.h });
    for (const k of SIDES) w[k].bays('ashlar', 'stone', k === 'front' || k === 'back' ? s.w : s.deep, 0, { size: [undefined, s.h], seen: 0 });
    for (const x of [-12, 12]) w.front.put('plank-door', 'wood', x, 0, 0.3, { size: [8.2, 8, undefined], seen: 0 });
    up.from(-8, 0, -30).put('firewood', 'wood', -18, 0, 20);
    beds(up.from(-14, 0, -33), 3, 1, 15, 4, false);
  },
};

export const eianrod: Building = {
  id: 'eianrod-merchant-house', name: 'A merchant’s house in Eianrod', place: 'eianrod-town', ground: [120, 150],
  sign: null,
  says: [
    say('Gray marble, three storeys, as square as a box. Its balconies are heavy, and its broad steps climb between massive stone rails with sharp corners.', 'TFoH', 31),
    say('It looks out on the larger of the town’s two squares and a silent fountain with a round basin.', 'TFoH', 31),
    say('Rand sleeps here on the way to Cairhien. Most other houses of its kind in the town are burned out.', 'TFoH', 31),
    say('The town’s roofs are slate.', 'TFoH', 31),
    { what: 'Its measures, its seven balconies and the plain pillar in the fountain.', basis: 'guess', why: 'The book gives none of them.' },
  ],
  build(b) {
    const house = b.from(0, 0, -30);
    mansion(house, { w: 74, deep: 58, storeys: 3, floor: 14, rise: 12, along: 5, side: 4, stoop: 5, balconies: [[1, 0], [1, 1], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3]], chimneys: [[-24, -10], [24, -10], [-24, 14], [24, 14]] });
    b.put('strip', GROUND, 0, 0.05, 0, { size: [112, 0.1, 140], seen: 0 });
    const f = b.from(0, 0, 50);
    f.put('basin', 'stone', 0, 0, 0, { seen: 0 }).put('pier', 'stone', 0, 1, 0, { size: [3, 9, 3], seen: 0 }).put('box', 'stone', 0, 10, 0, { size: [5, 1, 5], seen: 0, shade: 1.05 });
  },
};
