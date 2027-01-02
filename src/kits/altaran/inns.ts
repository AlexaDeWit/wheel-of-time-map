// The inns and taverns that Mat, Nalesean and the Kin's watchers knew in Ebou Dar, and two on the road there.
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import { signs, type Building, type Raise, type Say } from '../format';
import { paved } from './houses';
import { domed, wing } from './palaces';
import { BLUE, BRICK, GREEN, PLASTER, TEAL, TILE, WATER } from './stuffs';
import { FLAT, PLASTERED, SIZES, white, type White } from './white';

const RED: Mat = 'roof', GOLD: Mat = 'metal', YELLOW: Mat = `roof|${Biome.Farmland}`, PLUM: Mat = `roof|${Biome.BlastedLands}`, TIN: Mat = `stone|${Biome.Ice}`;
type Shows = Parameters<typeof signs>[3];
const ours = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const street = (b: Raise, w: number, z: number, wide: number) => paved(b, PLASTER, w, wide, 0, 0.78, 0, z);
/** A house next door. Nobody says what it looks like. */
const next = (b: Raise, x: number, z: number, it: White, turn = 0) => white(b.from(x, 0, z, turn), { courses: false, ...it });
/** A bench by the wall, and a barrel or a jar. */
const about = (b: Raise, at: Raise, xs: readonly number[]) => xs.forEach((x, i) => (i % 2 ? at.put('jar', BRICK, x, 0, 1.7, { shade: b.between(0.95, 1.3) }) : at.put('barrel', 'wood', x, 0, 1.9, { shade: b.between(0.85, 1.15) })));

interface Plain { id: string; name: string; sign: Say; shows: Shows; board?: Mat; it: White; says: readonly Say[]; more?(b: Raise, s: ReturnType<typeof white>): void }
/** An inn on a street of white houses, with a house close by on each side. */
const plain = ({ id, name, sign, shows, board, it, says, more }: Plain): Building => ({
  id, name, place: 'ebou-dar', ground: [it.w + 66, it.d + 62], sign, says: [...says, PLASTERED, FLAT, SIZES],
  build(b) {
    street(b, it.w + 62, it.d / 2 + 13, 26);
    b.put('yard', YARD, 0, 0, -it.d / 2 - 11, { size: [it.w + 50, 0.1, 30], seen: 0 });
    const s = white(b, it), door = it.door ?? 0;
    signs(s.front, door + (door > 0 ? -1 : 1) * 5.2, (it.low ?? 12) - 2.2, shows, board ?? 'wood');
    s.front.put('lantern', 'metal', door + (door > 0 ? 1 : -1) * 3.6, 6.8, 0.2, { shade: 0.5 }).put('lamplight', 'glow', door + (door > 0 ? 1 : -1) * 3.6, 6.95, 1.2, { seen: 1 });
    for (const e of [-1, 1]) next(b, e * (it.w / 2 + 15.4), b.between(-3, 1), { w: 26, d: Math.min(34, it.d), floors: e > 0 ? 3 : 2, door: -e * 6, joined: [e > 0 ? 'left' : 'right'] });
    more?.(b, s);
  },
});

const pallets = (b: Raise, x: number, y: number, z: number) => { b.put('bench', 'wood', x, y + 0.2, z).put('table', 'wood', x, y + 0.2, z + 3); };

const brawl: Building = {
  id: 'yearly-brawl', name: 'The Yearly Brawl', place: 'ebou-dar', ground: [110, 126],
  sign: { what: 'The name is in letters of copper, over a picture of people clapping their hands.', basis: 'book', src: [{ book: 'AMoL', ch: 11 }] },
  says: [
    { what: 'The sign hangs on a wall in an alley.', basis: 'book', src: [{ book: 'AMoL', ch: 11 }] },
    { what: 'The common room is dim but friendly, with stools along the bar and a game of dice going.', basis: 'book', src: [{ book: 'AMoL', ch: 11 }] },
    { what: 'A Seanchan named Jame minds the door from just inside, with a sword at his belt.', basis: 'book', src: [{ book: 'AMoL', ch: 11 }] },
    { what: 'Its walls are worn and sturdy, and not too clean.', basis: 'inferred', src: [{ book: 'AMoL', ch: 11 }], why: 'Mat looks for a tavern like that, and stays at this one.' },
    FLAT, ours('Two storeys, the houses round it, the casks, and all sizes.', 'The books tell of nothing outside but the alley and the sign.'),
  ],
  build(b) {
    paved(b, PLASTER, 104, 11, 0, 0.62, 0, 21.5);
    const s = white(b, { w: 42, d: 32, floors: 2, low: 11.5, door: 4, dull: 0.94, peels: 4, tiles: 0.8 });
    signs(s.front, -1.2, 8.4, [['emblem-clappers', TEAL, 1.1], ['emblem-clap-skin', BRICK, 1.25], ['emblem-letters', 'metal', 0.95]]);
    s.front.put('lantern', 'metal', 8, 6.6, 0.2, { shade: 0.5 }).put('lamplight', 'glow', 8, 6.75, 1.2, { seen: 1 }).put('barrel', 'wood', 9.4, 0, 1.9, { size: [1.8, 2.4, 1.8] });
    about(b, s.front, [-17.5, -15, 18.4]);
    // The alley's other side, and its two ends.
    const over = next(b, 0, 44, { w: 52, d: 34, floors: 3, joined: ['left', 'right'], dull: 0.97 }, Math.PI);
    over.front.put('laundry', 'sail', -14, 17, 0.3);
    next(b, -37.5, 0, { w: 31, d: 32, floors: 3, joined: ['right'], dull: 0.96 }); next(b, 37.5, 0, { w: 31, d: 32, floors: 2, joined: ['left'] });
    next(b, 41, 44, { w: 24, d: 34, floors: 2, joined: ['right'] }, Math.PI); next(b, -41, 44, { w: 24, d: 34, floors: 4, joined: ['left'] }, Math.PI);
  },
};

/** A palace so small that it stands among houses: one dome ringed in green, and no spire. Feet from its middle, its front to +z. */
function tinyPalace(b: Raise) {
  const s = wing(b, 44, 38, 2), h = 31;
  s.front.put('portal', PLASTER, 0, 0, 0.1, { size: [16.5, 18, undefined], seen: 0 }).put('door', 'wood', 0, 0, 0.35, { size: [6.6, 11.6, 0.75], shade: 1.35 }).put('steps', PLASTER, 0, -0.5, 1.2, { size: [6.6, undefined, 2.8] });
  for (const x of [-15, 15]) s.front.put('screen', PLASTER, x, 2.2, 0.1, { size: [8, 11, undefined] });
  for (const x of [-14, 0, 14]) { s.front.put('triple', PLASTER, x, 17.4, 0.1, { size: [10.5, 10.4, undefined] }); }
  s.front.put('balcony', PLASTER, 0, 13.9, 0.05, { size: [13, 11, undefined] });
  for (const k of ['left', 'right', 'back'] as const) for (const x of [-11, 0, 11]) { s[k].put('window', PLASTER, x, 17.6, 0.1, { size: [4.8, 9.4, undefined] }).put('window', PLASTER, x, 3, 0.1, { size: [4.4, 8, undefined] }); }
  domed(b, 0, h, 0, 30, GREEN);
}
const DOME: Say = { what: 'A tiny palace has a single dome, banded in green, and no spire.', basis: 'book', src: [{ book: 'ACoS', ch: 28 }] };
const palace: Building = {
  id: 'ebou-dar-palace', name: 'A tiny palace near the river', place: 'ebou-dar', ground: [140, 96], sign: null,
  says: [DOME,
    { what: 'Palaces here rub shoulders with the shops and houses of the same street.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Two storeys, screened windows, and a balcony nobody can see into.', basis: 'inferred', src: [{ book: 'ACoS', ch: 14 }, { book: 'LoC', ch: 13 }], why: 'As at the city’s other palaces.' }, SIZES],
  build(b) {
    street(b, 134, 32, 26); b.put('yard', YARD, 0, 0, -28, { size: [128, 0.1, 24], seen: 0 });
    tinyPalace(b);
    next(b, -42, 2, { w: 38, d: 32, floors: 3, front: 'opening', joined: ['right'], balconies: [[1, 0]] }); next(b, 41, 1, { w: 36, d: 34, floors: 2, joined: ['left'] });
  },
};

const rose: Building = {
  id: 'rose-of-the-eldar', name: 'The Rose of the Eldar', place: 'ebou-dar', ground: [170, 160],
  sign: ours('A red rose afloat on water.', 'The books never describe this sign. The picture comes from the name.'),
  says: [
    { what: 'A cheap tavern near the river. Dented tin cups are chained to the bench in front, the only one in sight where one may sit and drink outside.', basis: 'book', src: [{ book: 'ACoS', ch: 28 }] },
    { what: 'Across the way stand a dyer’s shop with an alley beside it, a run-down house that Mat was set to watch, and a noisy weaver’s.', basis: 'book', src: [{ book: 'ACoS', ch: 28 }, { book: 'ACoS', ch: 29 }] },
    { what: 'The street is too narrow for carriages. Its houses are small and white, and some are run down.', basis: 'book', src: [{ book: 'ACoS', ch: 28 }] },
    { ...DOME, what: 'From the bench one sees a merchant’s tall house on a corner to the right, and to the left a tiny palace with one green-banded dome.' },
    PLASTERED, ours('Two storeys, the vats and the cloth at the dyer’s, the houses between, and all sizes.', 'The books say only what Mat saw from the bench.'),
  ],
  build(b) {
    const Z = -24, street1 = 17; // the street runs along x at the middle
    paved(b, PLASTER, 164, street1, 0, 0.7); b.put('yard', YARD, 0, 0, -58, { size: [160, 0.1, 36], seen: 0 }).put('yard', YARD, 0, 0, 62, { size: [160, 0.1, 30], seen: 0 });
    const s = white(b.from(0, 0, Z), { w: 34, d: 28, floors: 2, low: 11, door: -5, dull: 0.93, peels: 4, tiles: 0.75 });
    signs(s.front, -0.4, 8, [['emblem-rose', RED, 1.15], ['emblem-road', BLUE, 1]], 'wood');
    s.front.put('bench', 'wood', 8.5, 0, 1.4, { size: [7.4, undefined, undefined], shade: 0.8 }).put('cups', TIN, 8.5, 0.4, 1.2, { shade: 0.6 });
    // The dyer across the way, his alley, and a few more small houses.
    const dyer = next(b, 4, 25, { w: 32, d: 30, floors: 2, low: 11.5, front: 'opening', door: -11, dull: 0.97, peels: 1 }, Math.PI);
    for (const [x, m] of [[-13, RED], [-2, YELLOW], [9, BLUE]] as const) dyer.front.put('dyed-cloth', m, x, 8.5, 0.3, { size: [5, 13.5, undefined], shade: 1.15 });
    for (const [x, m] of [[1.5, PLUM], [6.6, BLUE], [11.6, RED]] as const) dyer.front.put('vat', 'wood', x, 0, 4.3, { size: [3.6, 2.9, 3.6], shade: 0.95 }).put('dye', m, x, 2.4, 4.3, { size: [3.3, undefined, 3.3], shade: 0.9 });
    next(b, -28, 25, { w: 24, d: 28, floors: 2, dull: 0.86, peels: 7, tiles: 0.6, joined: ['left', 'right'] }, Math.PI); next(b, -56, 25, { w: 30, d: 30, floors: 2, front: 'opening', joined: ['left'] }, Math.PI); // the house he watched, and the weaver's
    next(b, -33, Z, { w: 30, d: 28, floors: 2, peels: 2, joined: ['right'] }); next(b, 32, Z, { w: 28, d: 28, floors: 1, dull: 0.95, peels: 3, joined: ['left'] });
    next(b, -64.5, Z - 2, { w: 34, d: 34, floors: 4, low: 13, joined: ['right'], balconies: [[1, -5], [2, 5]] }); // the merchant's
    tinyPalace(b.from(60, 0, 30, Math.PI));
    next(b, 64, Z, { w: 30, d: 30, floors: 2, front: 'screen' });
  },
};

const oarsman: Building = {
  id: 'oarsmans-pride', name: 'The Oarsman’s Pride', place: 'ebou-dar', ground: [190, 220],
  sign: ours('A rower who lifts a golden oar.', 'The books never describe this sign. The picture comes from the name.'),
  says: [
    { what: 'It overlooks the docks. Stairs without a rail lead up from the common room to a flat roof of dirty white tiles, with a low wall round it, and pigeons.', basis: 'book', src: [{ book: 'ACoS', ch: 30 }] },
    { what: 'A long dock of stone runs along the river, with landings for the boats for hire.', basis: 'book', src: [{ book: 'ACoS', ch: 30 }] },
    { what: 'The boats have small cabins. Some roofs are plain, and others red, yellow or blue.', basis: 'book', src: [{ book: 'ACoS', ch: 30 }] },
    PLASTERED, ours('Three storeys, its neighbours, how far it stands from the water, and all sizes.', 'One can see the boats well from its roof, so it stands near.'),
  ],
  build(b) {
    const Z = -50, Q = 22; // the inn, and the edge of the quay
    b.put('yard', YARD, 0, 0, -84, { size: [182, 0.1, 42], seen: 0 }); paved(b, PLASTER, 184, 56, 0, 0.68, 0, -5.5);
    b.put('terrace', 'stone', 0, 0, Q - 3, { size: [186, 1.5, 9], seen: 0, shade: 0.72 }).put('strip', WATER, 0, 0, 66, { size: [186, 0.3, 84], seen: 0 });
    for (let i = 0; i < 16; i++) b.put('quay', 'stone', -87 + i * 11.6, 0.1, Q + 2.2, { size: [11.6, undefined, undefined], seen: 0, shade: 0.8 });
    const s = white(b.from(0, 0, Z), { w: 48, d: 36, floors: 3, front: 'screen', door: -7, tiles: 0.66, balconies: [[1, 14]] });
    signs(s.front, -1.4, 9.8, [['emblem-boat', BLUE, 1], ['emblem-rower', BRICK, 1.1], ['emblem-oar', GOLD, 1.3]]);
    const top = b.from(0, s.h + 0.25, Z); top.put('beast-pigeons', TIN, -9, 0, 9, { shade: 0.55 }).put('beast-pigeons', TIN, 6, 0, -8, { shade: 0.6, turn: 1.4 }).put('beast-pigeons', TIN, -3, 2.9, 17.2, { size: [7, 1, 4], shade: 0.58 });
    next(b, -44, Z + 1, { w: 34, d: 34, floors: 2, front: 'opening', joined: ['right'], peels: 2 }); next(b, 42, Z, { w: 30, d: 36, floors: 3, joined: ['left'], peels: 1 }); next(b, 73.5, Z - 1, { w: 30, d: 34, floors: 2, joined: ['left'], peels: 3 }); next(b, -77, Z, { w: 28, d: 36, floors: 3, joined: ['right'] });
    for (const x of [-60, 0, 60]) b.put('landing', 'stone', x, -0.8, Q + 7.4, { size: [11, undefined, 9], shade: 0.8 });
    for (const [i, [x, z, t]] of ([[-66, 39, 0.04], [-36, 37, -0.05], [10, 40, 0.03], [40, 37, 0], [68, 41, -0.06], [-6, 74, 0.5], [54, 86, -0.4]] as const).entries()) b.from(x, 0.3, z, t + (i % 2 ? Math.PI : 0)).put('ferry', 'wood', 0, 0, 0, { seen: 0, shade: b.between(0.95, 1.25) }).put('ferry-roof', ['wood', RED, YELLOW, BLUE][i % 4] as Mat, 0, 0, 0, { seen: 0, shade: i % 4 ? 1.1 : 1 });
    for (const [x, z] of [[-30, 14], [-27.4, 15], [-28.6, 12.4], [30, 13], [74, 12], [76.5, 13]]) b.put('barrel', 'wood', x, 0.2, z, { shade: b.between(0.9, 1.2) });
    b.put('sacks', 'sail', 24, 0.2, 13, { shade: 0.8 }); about(b, s.front, [-17, 16]);
  },
};

const taverns: Plain[] = [
  {
    id: 'stranded-goose', name: 'The Stranded Goose', shows: [['emblem-goose', PLASTER, 1], ['emblem-goose-feet', GOLD, 1]], board: BLUE,
    sign: ours('A white goose left on a sandbank.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 74, d: 40, floors: 3, low: 13, front: 'screen', balconies: [[1, -23], [1, 23]] },
    says: [{ what: 'It is a broad house of three storeys, on the way from the Mol Hara to the river.', basis: 'book', src: [{ book: 'ACoS', ch: 23 }] }],
    more: (b, s) => about(b, s.front, [-33, -30, 34]),
  },
  {
    id: 'queens-glory', name: 'The Queen’s Glory in Radiance', shows: [['emblem-queen', GREEN, 1.1], ['emblem-rays', GOLD, 1.2]],
    sign: ours('A queen with light about her head.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 40, d: 30, floors: 1, low: 11, door: 8, dull: 0.84, peels: 6, tiles: 0.62 },
    says: [{ what: 'The grimiest tavern Mat had found in the city. It smells of old fish.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] }, ours('One storey.', 'It suits the poorest of them.')],
    more: (b, s) => { about(b, s.front, [-17, -14.6, -12]); s.front.put('bench', 'wood', -4, 0, 1.4, { shade: 0.7 }); s.back.put('barrel', 'wood', -10, 0, 2, { shade: 0.7 }); },
  },
  {
    id: 'golden-ducks', name: 'The Golden Ducks', shows: [['emblem-ducks', GOLD, 1.2]], board: GREEN,
    sign: ours('Three golden ducks.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 50, d: 36, floors: 2, front: 'screen', door: -6 },
    says: [{ what: 'There are pallets in the attic. Noal slept on one until an oil merchant, turned out of his own room, took it.', basis: 'book', src: [{ book: 'WH', ch: 16 }] }, ours('A low attic storey set back on the roof.', 'The books name an attic, and a flat roof has no room for one.')],
    more: (b, s) => { b.put('block', PLASTER, -6, s.h, -4, { size: [30, 7.4, 20], seen: 0 }); paved(b, PLASTER, 31.5, 21.5, s.h + 7.4, 0.9, -6, -4); const a = b.from(-6, s.h, -4).walls(30, 20); for (const x of [-10, 0, 10]) a.front.put('window', 'wood', x, 1.5, 0.1, { size: [3.6, 4.4, undefined], shade: 1.3 }); pallets(b, 17, s.h, 8); },
  },
  {
    id: 'old-sheep', name: 'The Old Sheep', shows: [['emblem-ram', PLASTER, 1], ['emblem-horns', BRICK, 0.9]], board: GREEN,
    sign: ours('A shaggy old ram.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 38, d: 32, floors: 2, door: 5 },
    says: [{ what: 'A serving maid stands outside it to draw custom in.', basis: 'book', src: [{ book: 'ACoS', ch: 39 }] }],
    more: (b, s) => { s.front.put('awning', 'sail', 5, 1.4, 0.3, { size: [12, undefined, undefined] }); s.front.put('table', 'wood', -11, 0, 5).put('bench', 'wood', -11, 0, 7.4).put('bench', 'wood', -11, 0, 2.4); about(b, s.front, [16]); },
  },
  {
    id: 'winter-blossom', name: 'The Winter Blossom', shows: [['emblem-flower', PLASTER, 1], ['emblem-flower-heart', GOLD, 1.1]], board: BLUE,
    sign: ours('A white flower in the snow.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 58, d: 38, floors: 3, front: 'screen', balconies: [[1, 0], [2, 0]] },
    says: [{ what: 'Deathwatch Guards fill its common room when Mat looks in.', basis: 'book', src: [{ book: 'AMoL', ch: 11 }] }, ours('One of the better inns, in three storeys with balconies.', 'The Empress’s own guards drink there.')],
  },
  {
    id: 'three-stars', name: 'The Three Stars', shows: [['emblem-stars', GOLD, 1.3]], board: BLUE,
    sign: ours('Three golden stars.', 'The books never describe this sign. The picture comes from the name.'),
    it: { w: 46, d: 34, floors: 3, door: -9, balconies: [[2, 9]] },
    says: [{ what: 'Beslan meets his friends in its basement, to plot against the Seanchan.', basis: 'book', src: [{ book: 'TGS', ch: 19 }] }],
    more: (b, s) => about(b, s.front, [20, 17.6]),
  },
];

const swans: Building = {
  id: 'golden-swans-inn', name: 'The Golden Swans of Heaven', place: 'ebou-dar', ground: [130, 110],
  sign: ours('Two golden swans among clouds.', 'The books never describe this sign. The picture comes from the name.'),
  says: [
    { what: 'A tiny inn is squeezed in between a public stable on one side and a lacquerware shop on the other. Inside, stairs without a rail climb one wall of the common room.', basis: 'book', src: [{ book: 'WH', ch: 20 }] },
    PLASTERED, FLAT, ours('Three narrow storeys, and all sizes.', 'A place so tight can only grow upwards.'),
  ],
  build(b) {
    street(b, 124, 30, 26); b.put('yard', YARD, -33, 0, 12, { size: [56, 0.14, 24], seen: 0 }).put('yard', YARD, 0, 0, -27, { size: [120, 0.1, 30], seen: 0 });
    const s = white(b, { w: 19, d: 34, floors: 3, low: 11, door: -3, joined: ['left', 'right'], pace: 8.5 });
    signs(s.front, 1.6, 9.2, [['emblem-clouds', PLASTER, 1], ['emblem-swans', GOLD, 1.3]], BLUE);
    // The public stable: wide doors standing open on a yard of earth.
    const at = b.from(-36, 0, -4), t = at.walls(52, 26);
    at.put('block', PLASTER, 0, 0, 0, { size: [52, 15, 26], seen: 0, shade: 0.94 }); paved(at, TILE, 51, 25, 15, 1.5);
    for (const k of ['front', 'back', 'left'] as const) t[k].bays('parapet', PLASTER, k === 'left' ? 26 : 52, 15, { z: -1.1, size: [undefined, 2.4, undefined], seen: 0, shade: 0.94 });
    for (const x of [-16, 0, 16]) { t.front.put('opening', PLASTER, x, 0, 0.1, { size: [11.4, 11.6, undefined] }); for (const e of [-1, 1]) t.front.put('box', 'wood', x + e * 6, 0.2, 2.9, { size: [0.35, 8.6, 5], shade: 1.1 }); }
    t.front.put('hitchrail', 'wood', -12, 0, 13).put('trough', 'stone', 6, 0, 13); for (const [x, k] of [[-14, 0.1], [-10, -0.15]]) t.front.from(x, 0, 16.5, Math.PI / 2 + k).put('beast-horse', 'wood', 0, 0, 0, { shade: b.between(0.7, 1.2) });
    t.back.put('firewood', 'wood', 8, 0, 0.5, { size: [8, 4.6, undefined] });
    // The lacquerware shop, with its wares on show under an awning.
    const shop = next(b, 26.6, -1, { w: 34, d: 32, floors: 2, front: 'opening', door: -11, joined: ['left'], courses: true });
    shop.front.put('awning', RED, 4, 1.2, 0.3, { size: [14, undefined, undefined] }).put('table', 'wood', 4, 0, 3.4, { size: [9, undefined, undefined] });
    for (const [x, m] of [[1, RED], [3, PLUM], [5, BLUE], [7.2, RED]] as const) shop.front.put('box', m, x, 2.5, 3.4, { size: [1.3, 0.9, 1.3], shade: 1.2, seen: 1.5 });
  },
};

const knife: Building = {
  id: 'marriage-knife', name: 'The Marriage Knife', place: 'marriage-knife', ground: [150, 130],
  sign: ours('A curved knife in a white sheath, its hilt down.', 'The books never describe this sign. Such knives are what wives wear in Ebou Dar, on a chain at the throat.'),
  says: [
    { what: 'A little place, the first inn on the road south from Salidar, with rooms upstairs and a stable roofed in tile. Two merchants’ trains have stopped there.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] },
    { what: 'The roof is flat, of pale reddish tile.', basis: 'inferred', src: [{ book: 'LoC', ch: 47 }], why: 'The first village seen that day has such roofs.' },
    { what: 'White plaster covers the brick.', basis: 'inferred', src: [{ book: 'LoC', ch: 47 }], why: 'Told of the first village seen that day, and of the next inn down the road.' },
    ours('The yard, and all sizes.', 'The books give no measures.'),
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [144, 0.1, 124], seen: 0 });
    const s = white(b.from(-22, 0, -18), { w: 46, d: 30, floors: 2, low: 10.5, up: 9.6, door: 4, roof: TILE, tiles: 1.5, courses: false });
    signs(s.front, 9.4, 7.8, [['emblem-sheath', PLASTER, 1], ['emblem-hilt', GOLD, 1]], BLUE);
    const at = b.from(42, 0, -14, -Math.PI / 2), t = at.walls(50, 24); // the stable, its doors on the yard
    at.put('block', PLASTER, 0, 0, 0, { size: [50, 13, 24], seen: 0, shade: 0.96 }); paved(at, TILE, 50, 24, 13, 1.45);
    for (const x of [-15, 0, 15]) t.back.put('opening', PLASTER, x, 0, 0.1, { size: [10, 10.4, undefined] });
    for (const x of [-16, 0, 16]) t.front.put('window', 'wood', x, 4, 0.1, { size: [3.6, 5.4, undefined], shade: 1.3 });
    for (const [x, z, k, full] of [[-36, 34, 0.05, 1], [-2, 42, -0.1, 1], [34, 36, 0.3, 0]] as const) { const w = b.from(x, 0, z, k); w.put('wagon', 'wood', 0, 0, 0, { seen: 6, shade: b.between(0.9, 1.1) }); if (full) w.put('wagon-canvas', 'sail', 0, 7, 0, { seen: 6, shade: 0.9 }); }
    b.put('trough', 'stone', 16, 0, 6).put('hitchrail', 'wood', 12, 0, 16); s.front.put('bench', 'wood', -12, 0, 1.5); about(b, s.front, [-20, 20]);
  },
};
const hoop: Building = {
  id: 'southern-hoop', name: 'The Southern Hoop', place: 'so-tehar', ground: [110, 100],
  sign: ours('A barrel hoop round a sun.', 'The books never describe this sign. The picture comes from the name.'),
  says: [
    { what: 'Two scruffy storeys of brick under white plaster do for an inn in the shabby village of So Tehar.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] },
    { what: 'The roof is flat, and its tile reddish.', basis: 'inferred', src: [{ book: 'LoC', ch: 47 }], why: 'Told of the villages on this road.' },
    ours('Where the stable stands, the yard, where the plaster has come off, and all sizes.', 'The book tells of a stable, and not where it is.'),
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [104, 0.1, 94], seen: 0, shade: 0.92 });
    const s = white(b.from(-8, 0, 2), { w: 48, d: 30, floors: 2, low: 10.5, up: 9.4, door: -8, roof: TILE, tiles: 1.25, courses: false, dull: 0.9, peels: 8 });
    signs(s.front, -2.6, 7.6, [['emblem-hoop', 'wood', 0.75], ['emblem-sun', GOLD, 1.3]], TIN);
    s.right.put('stair', PLASTER, 0, 0, 0, { size: [22, s.h * 0.75, undefined], seen: 0, shade: 0.88 }); // stops at a landing
    s.front.put('bench', 'wood', 10, 0, 1.5, { shade: 0.75 }); about(b, s.front, [-20, -17.5, 21]);
    const at = b.from(22, 0, -32), t = at.walls(44, 20); at.put('block', PLASTER, 0, 0, 0, { size: [44, 12, 20], seen: 0, shade: 0.86 }); paved(at, TILE, 44, 20, 12, 1.2); for (const x of [-12, 8]) t.front.put('opening', PLASTER, x, 0, 0.1, { size: [10, 10, undefined] }); t.front.put('peel', BRICK, 15, 0, 0.03, { size: [10, 9, undefined] });
    b.put('trough', 'stone', 34, 0, -6).put('hitchrail', 'wood', 34, 0, 8).put('firewood', 'wood', -34, 0, -24, { size: [8, 4.5, undefined] });
  },
};

export const inns: Building[] = [brawl, rose, oarsman, palace, swans, ...taverns.map(plain), knife, hoop];
