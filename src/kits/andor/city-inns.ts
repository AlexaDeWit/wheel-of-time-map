// More of Caemlyn's inns and taverns. The Silver Swan is the large one. Little is told of the others but what went on inside.
import { LANE } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { brick, TONE } from './caemlyn';
import { book, chimneys, coachGate, hang, house, rows, SIZES, stable, unsigned, yardWall, YARD, type Main } from './inns';
import { BRICK, DARK, GREEN, RED, TILE, YELLOW } from './mats';
import { DEEP, GRAY } from './palace-build';
import { dormer, entrance, lamp, vines } from './shell';

/** A bay that steps out of a front by `out` feet, from the ground to a gable of its own. */
function gabled(at: Raise, x: number, wide: number, out: number, m: Main) {
  const f = at.from(x, 0, m.deep / 2 + out / 2 - 0.5), d = out + 1, w = f.walls(wide, d), rise = wide * 0.5, back = m.deep * 0.5;
  f.put('body', m.body, 0, 0, 0, { size: [wide, m.h, d], seen: 0 });
  f.from(0, 0, -back / 2, Math.PI / 2).roof(m.cover, m.roof, { w: d + back, deep: wide, rise, up: m.h, shade: TONE }).gables(m.body, { w: d + back, deep: wide, rise, up: m.h });
  for (const r of [0, 1]) for (const k of ['front', 'left', 'right'] as const) w[k].bays(k === 'front' ? 'ashlar-high' : 'ashlar', m.body, k === 'front' ? wide : d, (r * m.h) / 2, { size: [undefined, m.h / 2, undefined], seen: 0, shade: 0.96 });
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) w.front.put('quoins', 'whitestone', s * (wide / 2 - 1.2), (r * m.h) / 3, 0.1, { size: [undefined, m.h / 3, undefined], seen: 3 });
  for (let k = 1; k < m.storeys; k++) w.front.bays('band', 'whitestone', wide + 0.6, (k * m.h) / m.storeys + 0.2); w.front.put('window-tall', 'wood', 0, m.h + 2.4, 0.2);
  return w.front;
}
const swan: Building = {
  id: 'silver-swan', name: 'The Silver Swan', place: 'caemlyn', ground: [176, 200],
  sign: unsigned('A swan in silver.'),
  says: [
    { what: 'For months there are always eight to ten Aes Sedai in this New City inn, some coming as others go, and most with their Warders.', basis: 'book', src: book('ACoS', 7, ['WH', 7], ['CoT', 12]) },
    { what: 'They keep to themselves. Many in the city take it as a sign that the White Tower backs Elayne, and she wishes she knew what they want.', basis: 'book', src: book('CoT', 12) },
    { what: 'The inn has three storeys of stone under red tile.', basis: 'inferred', src: book('LoC', 10), why: 'Other inns of the New City are, and an inn that holds so many sisters with their Warders for months is a large one.' },
    { what: 'Two gabled bays with balconies, and a yard behind with room to practise the sword.', basis: 'guess', why: 'No book describes it. Warders practise each day, and have to do it somewhere.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-14, 0, 50), m: Main = { w: 100, deep: 40, h: 35, storeys: 3, rise: 21, body: 'stone', skin: 'ashlar', trim: 'whitestone', roof: TILE, cover: 'tiles' }, w = house(at, m), F = m.h / 3;
    rows(w, m, 'front', 10, (k, i) => i < 3 || i > 6 || (!k && (i === 4 || i === 5))); rows(w, m, 'back', 8, (k, i) => !k && i === 3, 'plain'); for (const k of ['left', 'right'] as const) { rows(w, m, k, 3); w[k].put('window-tall', 'wood', 0, m.h + 3, 0.22); }
    entrance(w.front, 0, 'whitestone', 11.4, 1.25); for (const s of [-1, 1]) lamp(w.front, s * 5.2, 6);
    for (const s of [-1, 1]) {
      const f = gabled(at, s * 37, 26, 7, m);
      for (let k = 0; k < 3; k++) for (const x of [-6, 6]) f.put('surround', 'whitestone', x, k * F + (k ? 1.5 : 2), 0.15, { size: [5.2, 8.6, undefined] }).put('casement', 'wood', x, k * F + (k ? 2.2 : 2.7), 0.22, { size: [3.4, 6.4, undefined] });
      f.put('balcony', DARK, 0, F, 0.15, { size: [12.4, 3.9, 3.8] });
      w.front.put('bench', 'wood', s * 15, 0, 1.9);
    }
    for (const x of [-19, 0, 19]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE); for (const x of [-38, -19, 0, 19, 38]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE, -1);
    chimneys(at, m, [-0.24, -0.08, 0.1, 0.24]); hang(w.front, 8.6, 11.6, [['swan', GRAY, 1.35], ['swan-bill', 'metal', 1]], DEEP);
    w.back.put('door', 'wood', (3.5 / 8 - 0.5) * m.w * 0.96, 0.4, 0.25, { size: [5, 8, undefined], shade: 1.2 });
    // The yard: a gate beside the house, the stable across it, and a square of swept earth where men train.
    coachGate(b, 53, 62, 'stone', 'ashlar', 'whitestone'); yardWall(b, [36, 62], [44, 62], 'stone', 'ashlar'); yardWall(b, [62, 62], [72, 62], 'stone', 'ashlar'); yardWall(b, [72, 62], [72, -94], 'stone', 'ashlar'); yardWall(b, [-72, 42], [-72, -94], 'stone', 'ashlar'); yardWall(b, [-72, -94], [72, -94], 'stone', 'ashlar');
    b.put('yard', YARD, 0, 0, -18, { size: [138, 0.1, 96], seen: 0 }).put('box', LANE, -34, 0, -16, { size: [52, 0.16, 44], seen: 0, shade: 1.1 }).put('well', 'whitestone', 44, 0, -14);
    for (const [x, z, t] of [[-34, 8, 0], [-63, -16, Math.PI / 2]]) b.put('bench', 'wood', x, 0, z, { turn: t, size: [8, undefined, undefined] });
    stable(b.from(0, 0, -76), 116, 28, 'ashlar', 'stone', false, [-0.36, -0.12, 0.12, 0.36]); vines(b, w.back, 100, 15, 0.35);
    b.put('yard', YARD, 0, 0, 86, { size: [150, 0.1, 24], seen: 0 });
  },
};

const plain = (why = 'The outside is not described. Most of the quarter is brick and tile.') => ({ what: 'It is brick, with a tiled roof.', basis: 'guess' as const, why });
/** The same kind of house with more ground about it, and more on that. */
const wider = (inn: Building, [x, z]: readonly [number, number], back: number, add: (b: Raise) => void): Building => ({ ...inn, ground: [inn.ground[0] + x, inn.ground[1] + z], build(b) { inn.build(b.from(0, 0, back)); add(b); } });

const crownLion = brick('crown-and-lion', 'The Crown and Lion', { w: 56, deep: 34, storeys: 3, rise: 20 }, unsigned('A white lion in a golden crown.'), [['lion-white', 'whitestone', 1.05], ['lion-crown', 'metal', 1.1]],
  [{ what: 'The whole New City lies between it and the Queen’s Blessing. Rand says that he has a bed in its attic, which is not true, and so the Guards may look for him there.', basis: 'book', src: book('EotW', 40, ['EotW', 41]) }, { what: 'Three storeys and dormers.', basis: 'inferred', src: book('EotW', 40), why: 'The lie only works for an inn that could have beds in the attic.' }, plain()], RED);
const ballHoop = brick('ball-and-hoop', 'The Ball and Hoop', { w: 66, deep: 36, storeys: 3, rise: 21 }, unsigned('A ball that flies through a hoop.'), [['hoop', 'metal', 1], ['ball', RED, 1.5]],
  [{ what: 'The Wavemistress of Clan Catelar and her people take rooms here when they will not stay in the Palace, worn out by days on horseback.', basis: 'book', src: book('LoC', 26) }, { what: 'Three storeys.', basis: 'guess', why: 'It has rooms for a great lady’s whole party.' }, plain()], GREEN);
const pigeons = wider(brick('hoop-and-arrow', 'The Hoop and Arrow', { w: 48, deep: 32, storeys: 2, rise: 19 }, unsigned('An arrow that flies through a hoop.'), [['hoop', DARK, 1.4], ['arrow', 'wood', 1.2]],
  [{ what: 'Millis Fendry keeps it, for poorer people than the Silver Swan’s, and brews an ale people speak of. She keeps pigeons too, and every few days they carry news out of the Palace.', basis: 'book', src: book('CoT', 14) }, { what: 'The pigeon lofts stand in the yard behind.', basis: 'inferred', src: book('CoT', 14), why: 'She has pigeons. Where they live is not told.' }, plain()], 'wood'), [6, 40], 19, (b) => {
  for (const [x, z, t] of [[-15, -28, 0.2], [13, -33, -0.3]]) b.put('dovecote', 'wood', x, 0, z, { turn: t, shade: 1.2 });
  b.put('yard', YARD, 0, 0, -20, { size: [50, 0.1, 38], seen: 0 }).put('barrel', 'wood', 20, 0, -6).put('barrel', 'wood', 20.4, 0, -9);
  for (const s of [-1, 1]) yardWall(b, [s * 25, 2], [s * 25, -44], BRICK, 'brick', 8); yardWall(b, [-25, -44], [25, -44], BRICK, 'brick', 8);
});
const redBull = wider(brick('red-bull', 'The Red Bull', { w: 54, deep: 34, storeys: 2, rise: 20 }, unsigned('A red bull with its head down.'), [['bull', RED, 1.5], ['bull-horns', 'whitestone', 1]],
  [{ what: 'A rider can leave a horse in the stable of this New City inn, a mile’s walk from Lady Shiaine’s house.', basis: 'book', src: book('TPoD', 28) }, { what: 'The stable is across a yard, with a gate at the side.', basis: 'guess', why: 'Where it stands is not told.' }, plain()], YELLOW), [34, 74], 34, (b) => {
  stable(b.from(0, 0, -50), 74, 26, 'brick', BRICK, false, [-0.28, 0, 0.28]); coachGate(b, 39, 42, BRICK, 'brick', 'whitestone');
  yardWall(b, [48, 42], [48, -38], BRICK, 'brick'); yardWall(b, [-40, 20], [-40, -38], BRICK, 'brick'); yardWall(b, [-40, 20], [-27, 20], BRICK, 'brick'); b.put('yard', YARD, 4, 0, 0, { size: [84, 0.1, 72], seen: 0 }).put('trough', 'stone', -28, 0, 0);
});
const lass = brick('seven-striped-lass', 'The Seven-Striped Lass', { w: 58, deep: 38, storeys: 2, rise: 21 }, unsigned('A girl who spreads her skirt, which has seven stripes in four colours.'), [['lass-hair', DARK, 1.2], ['lass-skin', 'wall', 1], ['lass-red', RED, 1.6], ['lass-gold', 'metal', 1.1], ['lass-green', GREEN, 0.9], ['lass-blue', DEEP, 1.2]],
  [{ what: 'People on the western side of Caemlyn think well of Melli’s tavern. The ale is strong, people dice there, and the place is free of rats.', basis: 'book', src: book('ToM', 8) }, { what: 'Two storeys.', basis: 'guess', why: 'A tavern needs no more.' }, plain()]);
const breath = brick('dead-mans-breath', 'The Dead Man’s Breath', { w: 44, deep: 36, storeys: 2, rise: 18 }, unsigned('A skull that breathes out a curl of smoke.'), [['skull', 'whitestone', 0.95], ['skull-holes', DARK, 0.7], ['skull-breath', GRAY, 0.9]],
  [{ what: 'Bernherd keeps this tavern north of the Seven-Striped Lass, with an alley close by. Two toughs with cudgels stand at the door.', basis: 'book', src: book('ToM', 8) }, { what: 'It is in the west of the city.', basis: 'inferred', src: book('ToM', 8), why: 'Mat walks here from the other tavern, which is there.' }, { what: 'It is dark inside, a place for strong drink and low talk. The nails in the bar stand out far enough to jab an arm.', basis: 'book', src: book('ToM', 8) }, { what: 'Its glass is dull and dark.', basis: 'guess', why: 'It is darker inside than the Seven-Striped Lass. Dirty windows are one way to come by that.' }, plain()], DARK, true);
const hike = brick('grand-hike', 'The Grand Hike', { w: 60, deep: 36, storeys: 2, rise: 20 }, unsigned('A man with a staff, on the top of a hill.'), [['hilltop', GREEN, 0.9], ['hiker', 'wood', 1]],
  [{ what: 'Drinking booths, a man at the door to throw people out, and an innkeeper who is a friend of Birgitte’s. Rain fills it to the walls.', basis: 'book', src: book('ToM', 22) }, { what: 'Two storeys.', basis: 'guess', why: 'Nothing of the outside is told.' }, plain()], DEEP);
const hall = wider(brick('greeting-hall', 'The Greeting Hall', { w: 72, deep: 38, storeys: 3, rise: 22 }, unsigned('Two hands that clasp each other.'), [['clasp-left', 'wall', 1], ['clasp-right', 'wall', 0.82], ['clasp-cuffs', RED, 1.5]],
  [{ what: 'The Red sister Duhara lives here while she offers herself to Elayne as an adviser. The Palace has the inn watched.', basis: 'book', src: book('KoD', 31, ['ToM', 11]) }, { what: 'It is a large house of three storeys.', basis: 'inferred', src: book('ToM', 11), why: 'An Aes Sedai who wants to be a queen’s adviser would choose a good inn.' }, plain()], DEEP), [0, 14], 7, (b) => {
  const w = b.from(0, 0, 7).walls(72, 38).front; for (const s of [-1, 1]) for (const x of [14, 28]) w.put('balcony', DARK, s * x, 22, 0.15, { size: [7, 3.7, 2.7] }); // for its best rooms
});
export const cityInns = [swan, crownLion, ballHoop, pigeons, redBull, lass, breath, hike, hall];
