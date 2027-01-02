// The inns and taverns of Maerone, which had nearly as many of them as houses while the trade between Cairhien and Tear ran.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import { chimneys, coachGate, hang, house, rows, SIZES, stable, unsigned, YARD, yardWall, type Main } from '../andor/inns';
import { BRICK, DARK, GREEN, RED, SLATE, THATCH, TILE, YELLOW } from '../andor/mats';
import { DEEP, GRAY, WATER } from '../andor/palace-build';
import { dormer, entrance, lamp, line, SIDES, type Walls } from '../andor/shell';
import type { Building, Raise, Say } from '../format';
import { coverOf, LOC, SHINGLE, skinOf, TOWN } from './build';

interface Inn { w: number; deep: number; storeys: number; body: Mat; roof: Mat; rise?: number; n: number; door: number; shows: Parameters<typeof hang>[3]; board: Mat; fine?: boolean; /** A door of its own kind is put there instead. */ own?: boolean; dormers?: readonly number[] }
/** An inn on a dirt street. Its yard and its stable are behind. */
function inn(b: Raise, o: Inn): { at: Raise; w: Walls; m: Main; x: number } {
  const [cover, tone] = coverOf(o.roof), at = b.from(0, 0, 30), m: Main = { w: o.w, deep: o.deep, h: o.storeys * 10.6, storeys: o.storeys, rise: o.rise ?? o.deep * 0.56, body: o.body, skin: skinOf(o.body), roof: o.roof, cover, tone, trim: o.fine ? 'whitestone' : 'stone' }, w = house(at, m), x = ((o.door + 0.5) / o.n - 0.5) * o.w * 0.96;
  line(w, m, 'footing', 'stone', 0, SIDES, 1.5);
  rows(w, m, 'front', o.n, (k, i) => !k && i === o.door, o.fine ? 'tall' : 'shutters'); rows(w, m, 'back', Math.ceil(o.n / 2), (k, i) => !k && i === 1, 'shutters'); for (const k of ['left', 'right'] as const) { rows(w, m, k, 2, undefined, 'shutters'); w[k].put('window-small', 'wood', 0, m.h + m.rise * 0.3, 0.1); }
  if (!o.own) { if (o.fine) entrance(w.front, x, 'whitestone', 10, 1.2); else w.front.put('door', 'wood', x, 0.8, 0.3, { size: [5, 8, undefined], shade: 1.25 }).put('steps', 'stone', x, -0.3, 0.4, { size: [6.2, undefined, undefined] }); }
  w.back.put('door', 'wood', (1.5 / Math.ceil(o.n / 2) - 0.5) * o.w * 0.96, 0.4, 0.28); if (!o.own) lamp(w.front, x - 4.6, 6);
  hang(w.front, x + (o.own ? 8.6 : 6.6), o.storeys > 1 ? 10.3 : 7, o.shows, o.board); chimneys(at, m, [-0.41, 0.41], o.fine); if (o.w > 60) chimneys(at, m, [0.08], false);
  for (const d of o.dormers ?? []) dormer(at, d * o.w, 0.24, { ...m, up: m.h }, o.roof, tone);
  b.put('yard', YARD, 0, 0, 30 + o.deep / 2 + 9, { size: [o.w + 12, 0.1, 20], seen: 0 }).put('yard', YARD, 0, 0, -14, { size: [o.w, 0.1, 54], seen: 0 });
  return { at, w, m, x };
}
const shed = (b: Raise, w: number, boards: boolean, thatched: boolean) => stable(b.from(0, 0, -50), w, 24, boards ? 'boards' : 'brick', boards ? 'wood' : BRICK, thatched, w > 60 ? [-0.3, 0.3] : [0]);
const STONE: Say = { what: 'It is of stone, as are all five of the taverns that Mat looks into first. All are full, and there are fights.', basis: 'book', src: LOC };
const ALIKE: Say = { what: 'After the first five inns Mat visits a dozen more, this one among them. They are much the same: soldiers drinking, dicing and wrestling.', basis: 'book', src: LOC };
const guessed = (walls: string): Say => ({ what: walls, basis: 'guess', why: 'The book does not say which of the town’s roofs this one has, or how high it is.' });
const BEHIND: Say = { what: 'There is a yard behind, and a stable.', basis: 'guess', why: 'The town lived from merchants and their wagons.' };
const one = (id: string, name: string, size: number, sign: Say, says: readonly Say[], build: (b: Raise) => void): Building => ({ id, name, place: 'maerone', ground: [size, 156], sign, says: [...says, TOWN, BEHIND, SIZES], build });

export const inns: Building[] = [
  one('golden-stag', 'The Golden Stag', 124, unsigned('A golden stag.'), [
    { what: 'Almost in the dead centre of Maerone is its second-best inn, where Mat lives with the lords and officers of the Band. Plaster covers the walls of the common room, and its windows swing outwards.', basis: 'book', src: LOC },
    { what: 'The common room is large, with a floor of white stone and tables whose legs are carved with roses. A broad band of blue and gold scrollwork runs round it under the beams.', basis: 'book', src: LOC },
    { what: 'Its fireplaces are of dressed stone. Over each a stag is carved, with a winecup held up in its antlers.', basis: 'book', src: LOC },
    { what: 'It has three storeys.', basis: 'inferred', src: LOC, why: 'Inns here have up to three, and this is one of the two best.' },
    { what: 'The house is brick, with white stone round the windows, under red tile.', basis: 'guess', why: 'The outside is not described.' },
  ], (b) => {
    const { at, w, m } = inn(b, { w: 84, deep: 36, storeys: 3, body: BRICK, roof: TILE, n: 9, door: 4, fine: true, dormers: [-0.33, -0.11, 0.11, 0.33], board: DEEP, shows: [['stag', 'metal', 1.1], ['antlers', 'metal', 1.3]] });
    for (const s of [-1, 1]) w.front.put('bench', 'wood', s * 18, 0, 1.8); chimneys(at, m, [-0.14]);
    coachGate(b, 51.4, 42, 'stone', 'ashlar', 'whitestone'); yardWall(b, [60, 42], [60, -38], 'stone', 'ashlar', 9); yardWall(b, [-60, 12], [-60, -38], 'stone', 'ashlar', 9); yardWall(b, [-60, 12], [-42, 12], 'stone', 'ashlar', 9);
    stable(b.from(0, 0, -56), 110, 28, 'boards', 'wood', false, [-0.36, -0.12, 0.12, 0.36]); b.put('well', 'stone', 30, 0, -12).put('hitchrail', 'wood', 26, 0, 60).put('hitchrail', 'wood', -26, 0, 60);
  }),
  one('river-gate', 'The River Gate', 128, unsigned('A water gate, with the river running through it.'), [
    { what: 'It was the best inn of Maerone, and is right across the town from the first taverns that Mat visits. Now heavy planks are nailed over its doors, which are carved with suns.', basis: 'book', src: LOC },
    { what: 'The Band shut it, to remind other innkeepers not to let soldiers get drunk.', basis: 'book', src: LOC },
    { what: 'It has three storeys.', basis: 'inferred', src: LOC, why: 'Inns here have up to three, and this was the best.' },
    { what: 'The stone is dressed and the roof slate. No lamp is lit, and no bench stands outside.', basis: 'guess', why: 'The doors alone are described.' },
  ], (b) => {
    const { w, m, x } = inn(b, { w: 92, deep: 36, storeys: 3, body: 'stone', roof: SLATE, n: 9, door: 4, fine: true, own: true, dormers: [-0.36, -0.18, 0, 0.18, 0.36], board: 'whitestone', shows: [['water-gate', DARK, 1.2], ['ripples', WATER, 1.3]] });
    w.front.put('sun-doors', 'wood', x, 0.8, 0.2, { seen: 6, shade: 1.25 }).put('sun-carvings', `roof|${Biome.Steppe}`, x, 0.8, 0.2, { seen: 4, shade: 1.25 }).put('nailed-planks', 'wood', x, 1, 1.05, { seen: 5, shade: 2 }).put('steps', 'stone', x, -0.4, 0.9, { size: [6.7, 1.2, 2.9] });
    for (const i of [0, 2, 6, 8]) w.front.put('nailed-planks', 'wood', ((i + 0.5) / 9 - 0.5) * m.w * 0.96, 1.6, 0.5, { size: [9.3, 7.2, undefined], shade: 1.7, seen: 4 });
    for (const s of [-1, 1]) { yardWall(b, [s * 62, 30], [s * 62, -38], 'stone', 'ashlar', 9); yardWall(b, [s * 46, 30], [s * 62, 30], 'stone', 'ashlar', 9); }
    stable(b.from(0, 0, -56), 108, 28, 'ashlar', 'stone', false, [-0.3, 0, 0.3]); b.put('well', 'stone', -32, 0, -12);
  }),
  one('fox-and-goose', 'The Fox and Goose', 88, unsigned('A fox that bows to a goose.'), [{ what: 'Mat looks into this tavern first. A stout gleeman juggles flaming batons here.', basis: 'book', src: LOC }, STONE, guessed('Thatch, and two storeys.')], (b) => {
    const { w } = inn(b, { w: 54, deep: 30, storeys: 2, body: 'stone', roof: THATCH, rise: 23, n: 5, door: 2, board: GREEN, shows: [['fox', RED, 1.7], ['small-goose', 'whitestone', 1.1]] }); for (const s of [-1, 1]) w.front.put('bench', 'wood', s * 15, 0, 1.7); w.front.put('hitchrail', 'wood', 14, 0, 12); shed(b, 52, true, true);
  }),
  one('wagoners-whip', 'The Wagoner’s Whip', 96, unsigned('A carter’s whip, coiled.'), [{ what: 'This is the fifth tavern that Mat looks into, and the last of the first five.', basis: 'book', src: LOC }, STONE, guessed('Wooden shingles, two storeys, and a wagon in the yard.')], (b) => {
    const { w } = inn(b, { w: 58, deep: 30, storeys: 2, body: 'stone', roof: SHINGLE, n: 5, door: 1, board: 'wall', shows: [['coiled-whip', DARK, 1.1]] }); w.front.put('barrel', 'wood', 24, 0, 2).put('barrel', 'wood', 21.4, 0, 2.3).put('hitchrail', 'wood', 12, 0, 12); shed(b, 64, true, true);
    b.from(4, 0, -12, 0.15).put('wagon', 'wood', 0, 0, 0, { seen: 0 }).put('wagon-canvas', 'sail', 0, 5.2, 0, { seen: 0 });
  }),
  one('silver-horn', 'The Silver Horn', 90, unsigned('A hunting horn of silver on a red cord.'), [{ what: 'A small pale-haired woman sings a bawdy song here, and her round innocent face makes it bawdier. Mat thinks the inn’s name is idiotic.', basis: 'book', src: LOC }, ALIKE, { what: 'It has two storeys of brick under slate.', basis: 'guess', why: 'The book does not describe it. The town has brick and stone, and every kind of roof.' }], (b) => {
    const { w } = inn(b, { w: 56, deep: 31, storeys: 2, body: BRICK, roof: SLATE, n: 5, door: 2, dormers: [-0.25, 0.25], board: YELLOW, shows: [['silver-horn', GRAY, 1.3], ['horn-cord', RED, 1.5]] }); w.front.put('bench', 'wood', -15, 0, 1.7); shed(b, 54, false, false);
  }),
  one('erinin-inn', 'The Erinin Inn', 92, unsigned('A boat under sail on the river.'), [{ what: 'A skinny gleeman who is going bald declaims part of the Great Hunt of the Horn here, to his harp.', basis: 'book', src: LOC }, STONE, guessed('Thatch, and two storeys.')], (b) => {
    const { w } = inn(b, { w: 58, deep: 31, storeys: 2, body: 'stone', roof: THATCH, rise: 24, n: 5, door: 3, board: 'whitestone', shows: [['boat', 'wood', 1], ['boat-sail', 'sail', 0.85], ['ripples', WATER, 1.2]] }); for (const s of [-20, -9]) w.front.put('bench', 'wood', s, 0, 1.7); w.front.put('barrel', 'wood', 26, 0, 2); shed(b, 56, true, true);
  }),
  one('three-towers', 'The Three Towers', 84, unsigned('Three towers, the middle one the highest.'), [{ what: 'In this tavern a pretty girl with long dark curls stands on a table and sings of true love, and the men laugh too loudly to listen.', basis: 'book', src: LOC }, STONE, guessed('Tile, and one storey only.')], (b) => {
    const { w } = inn(b, { w: 52, deep: 30, storeys: 1, body: 'stone', roof: TILE, rise: 17, n: 5, door: 2, dormers: [-0.25, 0.25], board: DEEP, shows: [['sign-towers', 'whitestone', 0.95]] }); w.front.put('bench', 'wood', 15, 0, 1.7).put('barrel', 'wood', -23, 0, 2); shed(b, 46, true, false);
  }),
];
