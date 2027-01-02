// The rooms of three of Caemlyn's inns and of Lady Shiaine's house. The inns are laid out alike, as their houses are: the common
// room along the street, and behind it the stairs and the kitchen. Each then gets what the books say of it.
import { crownsPeople, houndsPeople, queensPeople, shiainesPeople } from './inn-people';
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { bedroom, beams, bookWall, candle, casks, fire, foot, GILT, head, hung, IRON, kitchenWall, lamp, LINEN, longTable, PEWTER, Q, runner, shut, smallTable, stairwell, stand, tapestry, TO, worktable } from '../furniture/setting';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { book } from './inns';
import { BRICK } from './mats';

const plaster: Finish = { mat: 'whitestone', shade: 0.94 }, boards: Finish = { mat: 'wood', lay: 'boards', shade: 1.08 }, flags: Finish = { mat: 'stone', lay: 'slabs', shade: 0.88 };
const panels: Finish = { mat: 'wood', lay: 'boards', across: true, shade: 0.86, size: 1.6 }, GLAZED = 3.4 / 2;
/** The house as its recipe has it: where its middle is, its size over the walls, the height of a storey and how many there are. */
interface House { at: readonly [x: number, z: number]; w: number; deep: number; storey: number; storeys: number }
/** A window of the recipe: on which side, how far along it from the middle as one sees it from outside, and its glass. */
interface Pane { side: 'front' | 'back' | 'left' | 'right'; u: number; y: number; h: number; w?: number; out?: number }

/** Ground floor at the door's sill, and the others with the thickness of a floor between them. */
const floors = ({ storey, storeys }: House): Span[] => Array.from({ length: storeys }, (_, k): Span => [k ? k * storey + 0.5 : 0.7, (k + 1) * storey - 0.75]);
/** Cuts each window into the room behind it, if one room has all of it. Windows on a partition stay painted. */
function glaze(r: Rooms, { at: [ox, oz], w, deep }: House, panes: readonly Pane[], trim: Mat = 'wood') {
  for (const { side, u, y, h, w: wide = GLAZED * 2, out = 0.4 } of panes) {
    const turn = side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'left' ? Q : -Q, far = (side === 'front' || side === 'back' ? deep : w) / 2, x = ox + u * Math.cos(turn) - far * Math.sin(turn), z = oz + u * Math.sin(turn) + far * Math.cos(turn), flat = side === 'front' || side === 'back', need = wide / 2 + 0.25;
    const fits = r.rooms.some((q) => { if (!q.x || !q.z) return false; const [a, b] = flat ? [q.x, q.z] : [q.z, q.x], p = flat ? x : z, d = flat ? z : x; return a[0] <= p - need && a[1] >= p + need && Math.min(Math.abs(b[0] - d), Math.abs(b[1] - d)) < 2 && q.y[0] < y && q.y[1] > y + h + 0.1; });
    if (fits) r.window({ at: [x, z], turn, w: wide, h, y, out, mat: 'whitestone', trim, panes: [3, 5] });
  }
}
const bays = (n: number, wide: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * wide * 0.96);
/** The rows of `rows()` in inns.ts, as holes: tall ones in dressed stone, or plain ones. */
const rowsOf = ({ w, deep, storey, storeys }: House, side: Pane['side'], n: number, skip: (k: number, i: number) => boolean = () => false, plain = false): Pane[] => Array.from({ length: storeys }, (_, k) => bays(n, side === 'front' || side === 'back' ? w : deep).flatMap((u, i): Pane[] => {
  if (skip(k, i)) return [];
  if (plain) { const h = Math.min(6.2, storey - 4); return [{ side, u, y: k * storey + 2.6 + h * 0.06, h: h * 0.88, w: 3.1 }]; }
  const t = Math.min(k ? 7.9 : 8.4, storey - 2.5) / 8.2;
  return [{ side, u, y: k * storey + (k ? 1.5 : 2) + 0.66 * t, h: 6.1 * t }];
})).flat();
const between = (r: Rooms, x: number, z: number, turn: number, y: number, w = 3.8, h = 7.4) => r.door({ at: [x, z], turn, w, h, y, mat: 'wood', trim: 'wood' });
/** The way in from the street. The fan of glass over the door stays where it is as the door swings open under it. */
const street = (r: Rooms, x: number, z: number, tall: number) => { const h = 7.25 * (tall / 11.2) - 0.15; r.door({ at: [x, z], turn: 0, w: 4.2, h, y: 0.7, out: 0.34, mat: 'whitestone', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.1, size: [4.2, h], shade: 1.1 } }); };
/** The plain door to the yard. */
const yard = (r: Rooms, x: number, z: number, turn = Math.PI) => r.door({ at: [x, z], turn, w: 4.2, h: 7.3, y: 0.7, out: 0.34, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.1, size: [4.2, 7.3] } });
/** A row of pegs with somebody's cloaks on them. */
const cloaks = (r: Rooms, id: string, x: number, z: number, turn: number) => { r.on(id).from(x, 0, z, turn).put('common:pegs', 'wood', 0, 5.6, 0).put('hung-cloth', `leaf|${Biome.Forest}`, 0.8, 1.9, 0.15, { shade: 0.9 }).put('hung-cloth', `road|${Biome.Hills}`, -0.9, 1.9, 0.15, { shade: 0.7 }); };
/** Lamps along a corridor, and doors that stay shut. */
function corridor(r: Rooms, id: string, xs: readonly number[], [z0, z1]: Span, y: number, high: number, doors: readonly (readonly [x: number, side: 'back' | 'front'])[], runner: Mat, long: Span) {
  const b = r.on(id); for (const x of xs) hung(r, b, x, (z0 + z1) / 2, y, high, 1.8, 1.2);
  for (const [x, side] of doors) shut(b, x, side === 'back' ? z0 : z1, TO[side]);
  b.put('rug', runner, (long[0] + long[1]) / 2, 0, (z0 + z1) / 2, { size: [long[1] - long[0], undefined, 3], shade: 0.75 });
}

// ---------- The Queen's Blessing ----------
const Q_HOUSE: House = { at: [0, 58], w: 88, deep: 40, storey: 34 / 3, storeys: 3 };
/** The library in its wing: its middle, and its floor and ceiling ten feet over it. */
const LIBRARY = { x: [-59.2, -36.8] as Span, z: [-6, 36] as Span, y: [0.7, 10.7] as Span };
export const queensRooms: Inside = {
  says: [
    { what: 'Two hearths warm the large common room with its dark panels. Gill’s people keep the floor clean, however thin the custom.', basis: 'book', src: book('EotW', 35) },
    { what: 'One reaches the library by a side hall. Three or four hundred books crowd its shelves and spill onto the tables, more than Rand ever saw in one place before.', basis: 'book', src: book('EotW', 36, ['TDR', 45]) },
    { what: 'Basel Gill plays stones there, and seldom wins. A cat keeps the board company. Of the big chairs one could hold two people, and it just about holds Loial.', basis: 'book', src: book('EotW', 36, ['EotW', 41], ['TDR', 45]) },
    { what: 'Stoves and roasting spits keep the kitchen hot. It has a door to the stableyard, and a back stair.', basis: 'book', src: book('EotW', 41, ['TDR', 45]) },
    { what: 'Rand and Mat get a room in the attic, where a dormer window breaks the slope of the wall between two beds.', basis: 'book', src: book('EotW', 36) },
    { what: 'The guest rooms below the attic, the way the stairs turn, and where each table and shelf has its place.', basis: 'guess', why: 'The books follow people through this house for days and never say how its rooms join.' },
  ],
  build(r) {
    const [, oz] = Q_HOUSE.at, [low, mid, top] = floors(Q_HOUSE), attic: Span = [36.5, 44.5], back = oz - 19, part = oz - 6.6, front = oz + 19;
    r.room({ id: 'common', name: 'The common room', x: [-43, 43], z: [oz - 6, front], y: low, floor: boards, walls: panels, ceiling: { ...plaster, shade: 0.86 } });
    r.room({ id: 'hall', name: 'The hall beside the common room', x: [-43, -28.6], z: [back, part], y: low, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-3, 43], z: [back, part], y: low, floor: flags, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    r.room({ id: 'library', name: 'The library', ...LIBRARY, floor: boards, walls: plaster, ceiling: plaster });
    const stairs = { id: 'stairs', name: 'The back stairs', x: [-28, -3.6] as Span, z: [back, part] as Span, up: '-x', side: 'front', storeys: [low, mid, top, attic], floor: boards, walls: plaster, ceiling: plaster } as const;
    stairwell(r, stairs);
    for (const [k, y] of [[1, mid], [2, top]] as const) r.room({ id: `way-${k}`, name: k > 1 ? 'The upper hallway' : 'The guests’ hallway', x: [-43, 43], z: [oz - 6, oz - 0.4], y, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'guest', name: 'A guest room over the street', x: [-23.2, -4.9], z: [oz + 0.2, front], y: mid, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'guest-high', name: 'A guest room', x: [4.9, 23.2], z: [oz + 0.2, front], y: top, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'attic-way', name: 'Under the roof', x: [-28, -3.6], z: [oz - 6, oz - 1], y: attic, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'attic', name: 'The attic room', x: [-24.5, -7.5], z: [oz - 0.4, oz + 16], y: attic, floor: boards, walls: plaster, ceiling: plaster });

    street(r, 0, oz + 20, 11.2); yard(r, 8, oz - 20);
    r.door({ at: [-36, 15], turn: -Q, w: 4, h: 7.3, y: 0.7, out: 0.34, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.1, size: [4, 7.3] } });
    between(r, foot(stairs), oz - 6.3, 0, low[0]); between(r, -40.1, oz - 6.3, 0, low[0]); between(r, -3.3, oz - 15.4, Q, low[0]); between(r, -28.3, oz - 15.4, Q, low[0]); between(r, -40.1, 37.5, 0, 0.7, 4, 7.6);
    for (const y of [mid, top, attic]) between(r, head(stairs), oz - 6.3, 0, y[0], 3.6);
    between(r, -14, oz - 0.1, 0, mid[0], 3.5); between(r, 14, oz - 0.1, 0, top[0], 3.5); between(r, -11, oz - 0.7, 0, attic[0], 3.5);

    const open = (k: number, i: number) => (!k && i === 4) || (k === 1 && (i === 1 || i === 7));
    glaze(r, Q_HOUSE, [...rowsOf(Q_HOUSE, 'front', 9, open), ...rowsOf(Q_HOUSE, 'left', 3), ...rowsOf(Q_HOUSE, 'right', 3, (k, i) => !k && i === 2), ...[-32, -20, 4, 16, 27].map((u): Pane => ({ side: 'back', u, y: 3.2, h: 5.2, w: 3.1 }))]);
    r.window({ at: [-16, oz + 16.6], turn: 0, w: 3.1, h: 3.1, y: 39.55, out: 0.78, mat: 'whitestone', trim: 'wood', panes: [4, 4] });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (s < 0 || i !== 2) r.window({ at: [-48 + s * 12, 15 - s * (-17 + i * 8.5)], turn: s > 0 ? -Q : Q, w: 3.5, h: 7, y: 2.4, out: 0.4, mat: 'whitestone', trim: 'wood', panes: [3, 6] });

    // The common room. Few sit there so early in the day.
    const b = r.on('common'), y = low[0], tall = low[1] - y;
    for (const s of [-1, 1]) { fire(r, b, 'small-hearth', s * 43, oz + 6.4, s > 0 ? TO.east : TO.west, y, 3, [8.4, 9.8, 2.6]); b.from(s * 43, 0, oz + 6.4, s > 0 ? TO.east : TO.west).put('candlestick', 'metal', -2.6, 4.6, 1.2).put('candlestick', 'metal', 2.6, 4.6, 1.2).put('fire-irons', IRON, 4.9, 0, 1.2, { shade: 1.3 }); }
    for (const [i, [x, z]] of ([[-31, 1], [-31, 12.6], [-18.5, 12.6], [17, 12.6], [29, 1.6], [31, 12.6]] as const).entries()) longTable(r, b, x, oz + z, Q, y, { seed: i, light: i % 2 === 0 });
    smallTable(r, b, -12, oz + 2, y, { seed: 1 }); smallTable(r, b, 9.5, oz + 14.5, y, { seed: 2, light: false }); smallTable(r, b, 15, oz + 1.4, y, { seed: 4 });
    for (const x of [-25, 0, 25]) hung(r, b, x, oz + 7, y, tall, 2.6, 2.4);
    const wall = b.from(0, 0, oz - 6, TO.back); wall.put('dresser', 'wood', 6, 0, 0, { shade: 0.95 }); for (let j = 0; j < 4; j++) wall.put('plate', PEWTER, 4.2 + j * 1.2, 4.5, 0.45).put('common:mug', PEWTER, 4.2 + j * 1.2, 5.9, 0.45);
    casks(b, 29, oz - 6, TO.back, 3);
    for (const x of [37, 39]) wall.put('candlestick', 'metal', x, 2.5, 1.9); wall.put('common:round-table', 'wood', 38, 0, 1.9); cloaks(r, 'common', 6.5, front, TO.front);
    const h = r.on('hall'); hung(r, h, -36, oz - 12.6, y, tall, 2.4, 1.6); h.from(-32, 0, part, TO.front).put('long-bench', 'wood', 0, 0, 0.8);

    // The kitchen, which Coline rules.
    const k = r.on('kitchen'); kitchenWall(r, k, 22, part, TO.front, y, ['dresser', 'hearth', 'stove', 'stove', 'hearth', 'pots'], 6.6); fire(r, k, 'small-hearth', 43, oz - 13, TO.east, y, 2, [7, 9.4, 2.5]);
    worktable(k, 20, oz - 15, 0, 11); k.from(0, 0, back, TO.back).put('barrel', 'wood', 1.5, 0, 1.6).put('barrel', 'wood', 35.5, 0, 1.6, { shade: 1.1 }).put('pot-rail', 'metal', 26, 4.9, 0, { size: [4.4], shade: 0.9 });
    k.put('common:stool', 'wood', 31, 0, oz - 15); for (const x of [14, 24]) hung(r, k, x, oz - 14.6, y, tall, 2.4, 1.6); for (const x of [16, 18, 27.5]) k.put('hung-herbs', `leaf|${Biome.Steppe}`, x, tall - 1.9, oz - 13.4, { shade: 0.9 });

    // The library.
    const l = r.on('library'), [x0, x1] = LIBRARY.x, [z0, z1] = LIBRARY.z;
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) l.from(s ? x1 : x0, 0, 15 - 12.75 + i * 8.5, s ? TO.east : TO.west).from(0, 0, 0).put('shelves', 'wood', 0, 0, 0, { size: [4.5, 7.4], shade: 0.95 });
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) stacks(l, s ? x1 : x0, 15 - 12.75 + i * 8.5, s ? TO.east : TO.west);
    bookWall(l, -51.3, z1, TO.front, 3); bookWall(l, -56.2, z0, TO.back, 1); bookWall(l, -39.8, z0, TO.back, 1);
    fire(r, l, 'small-hearth', -48, z0, TO.back, y, 2.6, [6.4, 9.6, 2.3]); l.put('mantel-clock', 'wood', -48, 4.5, z0 + 1, { shade: 1.1 }).put('rug', 'sail|red', -48, 0, 4, { size: [11, undefined, 8], shade: 0.7 });
    for (const [x, z, turn, size] of [[-52.5, 1.5, -2.4, 1], [-43.5, 1.5, 2.4, 1], [-44, 7.4, Math.PI - 0.5, 1.95]] as const) l.put('high-chair', 'wood', x, 0, z, { turn: turn + Math.PI, size: size > 1 ? [4.6, 6, 3.4] : undefined, shade: 1.05 }); // the last is Loial's
    for (const z of [14.5, 25]) { l.put('trestle-table', 'wood', -48, 0, z, { size: [6.5, undefined, 3.4], shade: 1.05 }); lamp(r, l, z > 20 ? -50.2 : -45.6, 2.55, z, y, 1.6); for (const s of [-1, 1]) l.put('high-chair', 'wood', -48, 0, z + s * 3, { turn: s > 0 ? Math.PI : 0, shade: 1.1 }); }
    l.put('stones-board', 'wood', -48, 2.55, 14.5, { shade: 1.4 }).put('stones-laid', 'whitestone', -48, 2.7, 14.5, { shade: 1.05 }).put('stones-laid', DARK, -48, 2.7, 14.5, { turn: Q, shade: 0.7 }).put('sleeping-cat', `wood|${Biome.Desert}`, -50.2, 2.55, 14.6, { shade: 1.15 }).put('common:mug', 'wood', -46.7, 2.55, 15.4, { shade: 0.9 });
    l.put('open-book', LINEN, -47.6, 2.55, 24.4, { shade: 0.95 }); for (const [i, x] of [-46, -49.4].entries()) l.put('books', i ? 'sail|navy' : 'sail|red', x, 2.55, 25.6, { turn: 0.4 + i, size: [1.2, 0.9, 1], shade: 0.8 });
    hung(r, l, -48, 20, y, 10, 2, 1.6);

    // Upstairs, and the room under the roof.
    for (const [i, s] of ([low, mid, top, attic] as const).entries()) hung(r, r.on(`stairs-${i}`), -17, oz - 15.6, s[0], s[1] - s[0], 1.8, 1.2);
    corridor(r, 'way-1', [-34, -8, 20], [oz - 6, oz - 0.4], mid[0], mid[1] - mid[0], [[-38, 'front'], [-28, 'front'], [4, 'front'], [18, 'front'], [32, 'front'], [12, 'back'], [30, 'back']], 'sail|red', [-20, 36]);
    corridor(r, 'way-2', [-34, -4, 24], [oz - 6, oz - 0.4], top[0], top[1] - top[0], [[-36, 'front'], [-20, 'front'], [-4, 'front'], [32, 'front'], [14, 'back'], [30, 'back']], 'sail|green', [-20, 36]);
    bedroom(r, 'guest', { x: [-23.2, -4.9], z: [oz + 0.2, front], y: mid[0], bed: 'west', fire: 'east', dye: 'sail|blue' });
    bedroom(r, 'guest-high', { x: [4.9, 23.2], z: [oz + 0.2, front], y: top[0], bed: 'east', dye: 'sail|green' }).put('washstand', 'wood', 6.2, 0, oz + 9, { turn: -Q }).put('pitcher-and-basin', 'whitestone', 6.2, 2.56, oz + 9);
    const a = r.on('attic'), end = a.from(-16, 0, oz + 16, TO.front); for (const s of [-1, 1]) end.put('attic-slope', 'whitestone', s * 5.3, 0, 0, { size: [6.4, 8, 6], shade: 0.96 });
    for (const s of [-1, 1]) end.put('box', 'wood', s * 5.2, 0, 3.6, { size: [3.6, 1.2, 6.6], shade: 0.9 }).put('comforter', s > 0 ? 'sail|green' : 'sail|navy', s * 5.2, 0.5, 4.2, { size: [3.7, 1.3, 5], shade: 0.85 }).put('bedding', LINEN, s * 5.2, 0.7, 3.5, { size: [3.5, 1, 6.4] });
    a.put('common:round-table', 'wood', -16, 0, oz + 7.6, { size: [2.4, 2.4, 2.4] }); candle(r, a, -16, 2.4, oz + 7.6, attic[0], 1.4); cloaks(r, 'attic', -17.5, oz - 0.4, TO.back); hung(r, r.on('attic-way'), -15, oz - 3.5, attic[0], 8, 1.6, 1.2);
    queensPeople(r, oz);
  },
};
/** Three rows of books on shelves between two windows. */
function stacks(b: ReturnType<Rooms['on']>, x: number, z: number, turn: number) { const at = b.from(x, 0, z, turn), dyes: Mat[] = ['sail|red', 'sail|navy', `leaf|${Biome.Steppe}`, 'sail|green', DARK]; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at.put('books', dyes[(i * 2 + s + Math.round(Math.abs(z)) + 1) % 5], s * 1.02, 0.25 + i * 1.78, 0.25, { size: [1.95, 1.15], shade: 0.8 }); }

// ---------- The Crown of Roses ----------
const C_HOUSE: House = { at: [-16, 48], w: 104, deep: 42, storey: 12.5, storeys: 3 };
export const crownsRooms: Inside = {
  says: [
    { what: 'Dark panels polished till they gleam, tall fireplaces of white marble and a wide clock with a little gilding on one of the mantels make this a better inn than most.', basis: 'book', src: book('LoC', 43, ['LoC', 49]) },
    { what: 'No barrels stand about here. The wine has a room to itself.', basis: 'book', src: book('LoC', 49) },
    { what: 'Merana, who leads an embassy of Aes Sedai, receives people in a private sitting room upstairs.', basis: 'book', src: book('LoC', 43, ['LoC', 49]) },
    { what: 'Where the stairs, the kitchen and the bedrooms are, and that the sitting room has the windows over the door.', basis: 'guess', why: 'The books say what these rooms look like, never how one gets from one to the next.' },
  ],
  build(r) {
    const [low, mid, top] = floors(C_HOUSE), back = 28, part = 41, front = 68, y = low[0], tall = low[1] - y, polished: Finish = { mat: 'wood', lay: 'boards', across: true, shade: 0.72, size: 1.9 };
    r.room({ id: 'common', name: 'The common room', x: [-67, 4.6], z: [41.6, front], y: low, floor: boards, walls: polished, ceiling: plaster });
    r.room({ id: 'dining', name: 'A smaller room for dining', x: [5.2, 35], z: [41.6, front], y: low, floor: boards, walls: polished, ceiling: plaster });
    r.room({ id: 'porch', name: 'Inside the front door', x: [-29, -3], z: [68.6, 74], y: low, floor: flags, walls: polished, ceiling: plaster });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-67, -25], z: [back, part], y: low, floor: flags, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    r.room({ id: 'wine', name: 'The wine room', x: [8, 35], z: [back, part], y: low, floor: flags, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    const stairs = { id: 'stairs', name: 'The stairs', x: [-20.4, 4] as Span, z: [back, part - 0.4] as Span, up: '+x', side: 'front', storeys: [low, mid, top], floor: boards, walls: polished, ceiling: plaster } as const;
    stairwell(r, stairs);
    for (const [k, at] of [[1, mid], [2, top]] as const) r.room({ id: `way-${k}`, name: k > 1 ? 'The upper hallway' : 'The guests’ hallway', x: [-67, 35], z: [41.6, 47.2], y: at, floor: boards, walls: polished, ceiling: plaster });
    r.room({ id: 'sitting', name: 'A private sitting room', x: [-29, -3], z: [47.8, 74], y: mid, floor: boards, walls: polished, ceiling: plaster });
    r.room({ id: 'guest', name: 'A guest room', x: [6.8, 24.8], z: [47.8, front], y: top, floor: boards, walls: plaster, ceiling: plaster });

    street(r, -16, 75, 12); yard(r, -44.5, 27); r.door({ at: [-16, 68.3], turn: 0, w: 11, h: 9.2, arch: 2.4, y, mat: 'wood', trim: 'wood' });
    between(r, -38, 41.3, 0, y); between(r, foot(stairs), 41.1, 0, y); for (const at of [mid, top]) between(r, head(stairs), 41.1, 0, at[0], 3.6);
    between(r, -16, 47.5, 0, mid[0], 4.2); between(r, 15.7, 47.5, 0, top[0], 3.5); between(r, 30, 41.3, 0, y);
    glaze(r, C_HOUSE, [...rowsOf(C_HOUSE, 'front', 11, (_, i) => i > 3 && i < 7), ...rowsOf(C_HOUSE, 'back', 7, (k, i) => !k && i === 5, true), ...rowsOf(C_HOUSE, 'left', 3, (k, i) => !k && !i), ...rowsOf(C_HOUSE, 'right', 3)]);
    for (const x of [-25, -7]) r.window({ at: [x, 74.5], turn: 0, w: 3.4, h: 6.4, y: 3.1, out: 0.9, mat: 'whitestone', trim: 'wood', panes: [3, 5] });
    for (const x of [-25, -16, -7]) r.window({ at: [x, 74.5], turn: 0, w: 3.4, h: 6.7, y: 14.6, out: 0.9, mat: 'whitestone', trim: 'wood', panes: [3, 5] });

    const b = r.on('common'); for (const s of [-1, 1]) { const x = s < 0 ? -67 : 4.6; fire(r, b, 'small-hearth', x, 54.8, s > 0 ? TO.east : TO.west, y, 3, [8.6, 10.6, 2.6], 'whitestone', 1.05); }
    b.from(-67, 0, 54.8, TO.west).put('mantel-clock', 'wood', 0, 5.1, 1.2, { size: [2.8, 1.6], shade: 0.8 }).put('box', GILT, 0, 6.72, 1.2, { size: [2.2, 0.12, 0.7] }).put('candlestick', 'metal', -2.8, 5.1, 1.2).put('candlestick', 'metal', 2.8, 5.1, 1.2);
    b.from(4.6, 0, 54.8, TO.east).put('tall-vase', 'sail|blue', -2.6, 5.1, 1.2).put('candlestick', 'metal', 2.6, 5.1, 1.2);
    for (const [i, [x, z]] of ([[-55.5, 47.6], [-55.5, 61.5], [-42, 62.4], [-43, 51.5], [-30.5, 56.5], [-28, 47], [-1.5, 47.2], [-2, 63]] as const).entries()) if (i % 3 === 2) smallTable(r, b, x, z, y, { chairs: true, seats: 4, seed: i }); else longTable(r, b, x, z, i % 2 ? Q : 0, y, { long: 8, chairs: true, seed: i, light: i % 2 === 0 });
    for (const x of [-51, -32, -13]) hung(r, b, x, 55, y, tall, 2.6, 2);
    for (const x of [-47.5, -27.5]) { const d = b.from(x, 0, 41.6, TO.back).put('dresser', 'wood', 0, 0, 0, { size: [6.4], shade: 0.75 }); for (let j = 0; j < 5; j++) d.put('common:mug', PEWTER, -2.4 + j * 1.2, 4.5, 0.5).put('plate', PEWTER, -2.4 + j * 1.2, 5.9, 0.5); }
    between(r, 4.9, 45.2, -Q, y); const d = r.on('dining'); d.put('carved-table', 'wood', 21, 0, 54.8, { size: [15], shade: 0.9 }).put('rug', 'sail|red', 21, 0, 54.8, { size: [21, undefined, 12], shade: 0.7 });
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) d.put('chair', 'wood', 15.2 + i * 3.9, 0, 54.8 + s * 3, { turn: s > 0 ? Math.PI : 0 }).put('plate', PEWTER, 15.2 + i * 3.9, 2.55, 54.8 + s * 1.3).put('common:mug', PEWTER, 16.3 + i * 3.9, 2.55, 54.8 + s * 0.9); lamp(r, d, 21 + s * 4.5, 2.55, 54.8, y, 1.4); }
    hung(r, d, 21, 54.8, y, tall, 2.6, 2); fire(r, d, 'small-hearth', 35, 54.8, TO.east, y, 2.4, [7.4, 10.4, 2.4], 'whitestone', 1.05); d.from(21, 0, 41.6, TO.back).put('dresser', 'wood', 0, 0, 0, { size: [6.4], shade: 0.75 }); tapestry(d, 11, 41.6, TO.back, 'sail|red', GILT, 6, 7, 2.4);
    const c = r.on('wine'); casks(c, 17, part, TO.front, 5); casks(c, 8, 33.5, TO.west, 3); casks(c, 35, 33.5, TO.east, 2); hung(r, c, 21, 33, y, tall, 2.6, 1.5);
    cloaks(r, 'porch', -24.5, 68.6, TO.back); hung(r, r.on('porch'), -16, 71.5, y, tall, 2, 1.4);

    const k = r.on('kitchen'); kitchenWall(r, k, -57, part, TO.front, y, ['hearth', 'stove', 'dresser'], 6.4); kitchenWall(r, k, -25, 36.2, TO.east, y, ['shelves'], 6); fire(r, k, 'small-hearth', -67, 34.5, TO.west, y, 2, [7, 9.6, 2.5]);
    worktable(k, -54, 33, 0, 9); for (const x of [-56, -34]) hung(r, k, x, 34, y, tall, 2.6, 1.6); k.put('barrel', 'wood', -27.5, 0, 30, { shade: 1.1 }).put('pot-rail', 'metal', -32, 4.9, part, { turn: TO.front, shade: 0.9 });
    for (const [i, at] of [low, mid, top].entries()) hung(r, r.on(`stairs-${i}`), -8, 31.4, at[0], at[1] - at[0], 1.8, 1.3);
    corridor(r, 'way-1', [-50, -16, 20], [41.6, 47.2], mid[0], mid[1] - mid[0], [[-58, 'front'], [-44, 'front'], [2, 'front'], [16, 'front'], [29, 'front'], [-54, 'back'], [-34, 'back'], [20, 'back']], 'sail|red', [-60, 30]);
    corridor(r, 'way-2', [-50, -16, 24], [41.6, 47.2], top[0], top[1] - top[0], [[-58, 'front'], [-40, 'front'], [-22, 'front'], [-4, 'front'], [30, 'front'], [-54, 'back'], [-34, 'back'], [20, 'back']], 'sail|green', [-60, 30]);

    // The sitting room over the front door.
    const s = r.on('sitting'), up = mid[0]; fire(r, s, 'small-hearth', -29, 59, TO.west, up, 2.6, [7.4, 10.4, 2.4], 'whitestone', 1.05); s.put('rug', 'sail|red', -16, 0, 60.5, { size: [16, undefined, 13], shade: 0.75 });
    for (const [x, z, t] of [[-21.5, 55.5, 0.9], [-21.5, 62.5, 2.2], [-17, 65, 2.9], [-10.5, 63, -2.2]] as const) s.put('heavy-chair', 'wood', x, 0, z, { turn: -t, shade: 0.95 });
    s.put('carved-table', 'wood', -12.5, 0, 57.5, { shade: 0.9 }).put('teapot', 'metal', -13, 2.55, 57.4).put('bowl', 'whitestone', -11.4, 2.55, 58.2, { size: [0.6, 0.4, 0.6] }).put('bowl', 'whitestone', -14.4, 2.55, 58, { size: [0.6, 0.4, 0.6] }); lamp(r, s, -10, 2.55, 57, up, 1.2);
    stand(r, s, -27.5, 49.5, TO.back - 0.5, up, 1.5); stand(r, s, -4.4, 66.5, TO.east, up, 1.5); tapestry(s, -3, 57, TO.east, 'sail|green', LINEN, 7, 7.4, 2.4);
    bedroom(r, 'guest', { x: [6.8, 24.8], z: [47.8, front], y: top[0], bed: 'east', fire: 'west', dye: 'sail|blue', rich: true });
    crownsPeople(r);
  },
};

// ---------- Culain's Hound ----------
const H_HOUSE: House = { at: [-8, 8], w: 56, deep: 36, storey: 11, storeys: 3 };
export const houndsRooms: Inside = {
  says: [
    { what: 'Nobody has spent a coin on show here. Under the beams of its ceiling the common room has bare plaster, and two hearths of stone.', basis: 'book', src: book('LoC', 10) },
    { what: 'Barrels of ale and wine and casks of brandy line one wall. A cat with gray stripes sleeps on top of them.', basis: 'book', src: book('LoC', 10) },
    { what: 'The kitchen, the stairs and the guest room.', basis: 'guess', why: 'No scene goes past the common room. Every inn needs them.' },
  ],
  build(r) {
    const [low, mid, top] = floors(H_HOUSE), y = low[0], tall = low[1] - y;
    r.room({ id: 'common', name: 'The common room', x: [-35, 19], z: [3.6, 25], y: low, floor: boards, walls: plaster, ceiling: { ...plaster, shade: 0.88 } });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-10, 19], z: [-9, 3], y: low, floor: flags, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    const stairs = { id: 'stairs', name: 'The stairs', x: [-35, -10.6] as Span, z: [-9, 3] as Span, up: '-x', side: 'back', storeys: [low, mid, top], floor: boards, walls: plaster, ceiling: plaster } as const;
    stairwell(r, stairs);
    for (const [k, at] of [[1, mid], [2, top]] as const) r.room({ id: `way-${k}`, name: k > 1 ? 'The upper hallway' : 'The guests’ hallway', x: [-35, 19], z: [3.6, 8.6], y: at, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'guest', name: 'A guest room', x: [1, 19], z: [9.2, 25], y: mid, floor: boards, walls: plaster, ceiling: plaster });
    street(r, -21.44, 26, 10.8); yard(r, -1.3, -10); between(r, foot(stairs), 3.3, 0, y); between(r, 2.5, 3.3, 0, y); for (const at of [mid, top]) between(r, head(stairs), 3.3, 0, at[0], 3.6); between(r, 4.5, 8.9, 0, mid[0], 3.5);
    glaze(r, H_HOUSE, [...rowsOf(H_HOUSE, 'front', 6, (k, i) => (!k && i === 1) || (k === 1 && i === 3)), ...rowsOf(H_HOUSE, 'back', 4, (k, i) => !k && i === 1, true), ...rowsOf(H_HOUSE, 'right', 2, (k, i) => !k && i === 1)]);

    const b = r.on('common'); beams(b, [-28, -19, -10, -1, 8, 15], [3.6, 25], tall);
    fire(r, b, 'small-hearth', -35, 15, TO.west, y, 2.8, [7.4, tall, 2.4]); fire(r, b, 'small-hearth', 19, 9.4, TO.east, y, 2.8, [7.4, tall, 2.4]);
    casks(b, -25.6, 3.6, TO.back, 5).put('sleeping-cat', 'stone', 0.8, 5.25, 1.6, { shade: 0.72 }); // on top of them all
    for (const [i, [x, z, t]] of ([[-22.5, 15.4, 0], [-9.5, 20.4, 0], [-7.5, 11.5, 0], [4, 20.4, 0], [6, 11.8, 0]] as const).entries()) longTable(r, b, x, z, t, y, { seed: i, light: i % 2 === 0 });
    smallTable(r, b, 14.5, 20.3, y, { seed: 1 }); for (const x of [-14.5, 3.5]) hung(r, b, x, 15.5, y, tall, 2.3, 2.2); cloaks(r, 'common', -27.5, 25, TO.front);
    const k = r.on('kitchen'); kitchenWall(r, k, 12, 3, TO.front, y, ['dresser', 'stove'], 6); fire(r, k, 'small-hearth', 19, -3, TO.east, y, 2, [6.6, tall, 2.4]); worktable(k, 8, -3.6, 0, 7.5); k.put('barrel', 'wood', 16.5, 0, -7.2, { shade: 1.1 }).from(-10, 0, -5, TO.west).put('shelves', 'wood', 0, 0, 0); hung(r, k, 3, -2.5, y, tall, 2.2, 1.7);
    for (const [i, at] of [low, mid, top].entries()) hung(r, r.on(`stairs-${i}`), -22, 0, at[0], at[1] - at[0], 1.7, 1.2);
    corridor(r, 'way-1', [-22, 6], [3.6, 8.6], mid[0], mid[1] - mid[0], [[-28, 'front'], [-16, 'front'], [-6, 'front'], [2, 'back'], [12, 'back']], 'sail|green', [-28, 16]);
    corridor(r, 'way-2', [-22, 6], [3.6, 8.6], top[0], top[1] - top[0], [[-24, 'front'], [-10, 'front'], [4, 'front'], [14, 'front'], [2, 'back']], 'sail|green', [-28, 16]);
    bedroom(r, 'guest', { x: [1, 19], z: [9.2, 25], y: mid[0], bed: 'west', dye: 'sail|blue' }).put('washstand', 'wood', 17.7, 0, 21.6, { turn: TO.east }).put('pitcher-and-basin', 'whitestone', 17.7, 2.56, 21.6);
    houndsPeople(r);
  },
};

// ---------- Lady Shiaine's house ----------
const S_HOUSE: House = { at: [-12, 10], w: 48, deep: 34, storey: 10.75, storeys: 4 };
export const shiainesRooms: Inside = {
  says: [
    { what: 'The entry hall is a fine cold place with a tiled floor, rich hangings on polished panels, and stand-lamps that wouldn’t shame the Royal Palace.', basis: 'book', src: book('CoT', 15) },
    { what: 'Brick walls surround the kitchen, where a black stove and a long hearth share the cooking. People with reasons not to be seen come in by its back door.', basis: 'book', src: book('CoT', 15, ['KoD', 31]) },
    { what: 'In the sitting room, two flights up, a wide fireplace of blue-veined marble burns. Sea Folk porcelain fills the side tables with their gilt edges, and everything in sight was costly.', basis: 'book', src: book('CoT', 15, ['KoD', 31]) },
    { what: 'The cellar is rough stone with little in it but one heavy table and a few casks. Its gilded lamps look lost there.', basis: 'book', src: book('TPoD', 28) },
    { what: 'Which doors these rooms have, and what is behind the ones that stay shut.', basis: 'guess', why: 'Visitors are led straight to the kitchen, the sitting room or the cellar.' },
  ],
  build(r) {
    const [low, mid, high] = floors(S_HOUSE), deep: Span = [-9, -0.3], rough: Finish = { mat: 'stone', lay: 'blocks', shade: 0.72, size: 1.6 }, y = low[0], tall = low[1] - y;
    const stairs = { id: 'stairs', name: 'The hall and the stairs', x: [-35, -9.6] as Span, z: [14, 26] as Span, up: '-x', side: 'back', storeys: [deep, low, mid, high], floor: boards, walls: plaster, ceiling: plaster, but: { 1: { name: 'The entry hall', floor: { mat: 'whitestone', mats: ['whitestone', 'stone'], lay: 'tiles', size: 1.5 }, walls: { ...panels, shade: 0.95 } } } } as const;
    stairwell(r, stairs);
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-35, 11], z: [-6, 13.4], y: low, floor: flags, walls: { mat: BRICK, lay: 'blocks', size: 0.75 }, ceiling: { ...plaster, shade: 0.84 } });
    r.room({ id: 'cellar', name: 'The cellar', x: [-35, 11], z: [-6, 13.4], y: deep, floor: { mat: 'stone', lay: 'slabs', shade: 0.66 }, walls: rough, ceiling: { ...boards, shade: 0.7 } });
    r.room({ id: 'sitting', name: 'The sitting room', x: [-9, 11], z: [-6, 26], y: high, floor: boards, walls: { ...panels, shade: 0.95 }, ceiling: plaster });
    street(r, -12, 27, 10.6); yard(r, 5.3, -7); for (const at of [deep, low]) between(r, foot(stairs), 13.7, 0, at[0], 3.8); between(r, -9.3, 22.8, -Q, high[0], 3.8);
    glaze(r, S_HOUSE, [...rowsOf(S_HOUSE, 'front', 5, (k, i) => !k && i === 2), ...rowsOf(S_HOUSE, 'back', 4, (k, i) => !k && (i === 0 || i === 3), true), ...rowsOf(S_HOUSE, 'right', 2)]);

    const k = r.on('kitchen'); fire(r, k, 'great-hearth', -35, 3.7, TO.west, y, 2.8, [13, tall, 3.4]); k.from(-35, 0, 3.7, TO.west).put('common:kettle', IRON, 2.2, 2.6, 1.9, { shade: 1.2 });
    kitchenWall(r, k, 1, 13.4, TO.front, y, ['stove', 'dresser'], 7); k.from(11, 0, 9, TO.east).put('pot-rail', 'metal', 0, 4.9, 0, { shade: 0.9 }); worktable(k, -2, 3.4, 0, 8); longTable(r, k, -17, 3.4, 0, y, { long: 7, chairs: true }); for (const x of [-16, 0]) hung(r, k, x, 3.4, y, tall, 2.3, 1.8);
    const h = r.on('stairs-1'); stand(r, h, -16.6, 25, TO.front, y, 1.8); stand(r, h, -33.9, 25, TO.front, y, 1.6); tapestry(h, -25.8, 26, TO.front, 'sail|navy', GILT, 4.4, 6.4, 2); tapestry(h, -35, 22.6, TO.west, 'sail|red', GILT, 5, 6.4, 2); cloaks(r, 'stairs-1', -9.6, 20, TO.east); hung(r, r.on('stairs-0'), -14, 21, deep[0], deep[1] - deep[0], 1.6, 0.9);
    for (const [i, at] of [[2, mid], [3, high]] as const) { const o = r.on(`stairs-${i}`); hung(r, o, -20, 23, at[0], at[1] - at[0], 2, 1.3); if (i < 3) shut(o, -9.6, 22.8, TO.east); shut(o, -33, 14, TO.back); runner(o, -33, -12, 21, 24, 'sail|red', 'sail|navy'); }

    const s = r.on('sitting'), up = high[0]; fire(r, s, 'small-hearth', 11, 10, TO.east, up, 3, [8.4, high[1] - up, 2.6], `stone|${Biome.Ice}`, 1.15);
    for (const [x, z, t] of [[11, 2.2, TO.east], [-9, -3.4, TO.west]] as const) s.from(x, 0, z, t).put('box', 'wood', 0, 0, 1, { size: [3.4, 2.5, 1.6], shade: 0.8 }).put('box', GILT, 0, 2.5, 1, { size: [3.7, 0.16, 1.9] }).put('tall-vase', 'whitestone', -0.8, 2.66, 1, { shade: 1.1 }).put('tall-vase', 'sail|blue', 0.8, 2.66, 1, { size: [0.7, 1.5, 0.7], shade: 1.1 });
    for (const [z, mat] of [[2, 'sail|navy'], [15, 'sail|red']] as const) s.put('rug', mat, 0.5, 0, z, { size: [14, undefined, 10], shade: 0.8 });
    for (const [x, z, t] of [[-9, 2, TO.west], [-9, 15, TO.west], [11, 21.5, TO.east], [2, -6, TO.back]] as const) stand(r, s, x + (t === TO.west ? 1 : t === TO.east ? -1 : 0), z + (t ? 0 : 1), t, up, 1.4);
    for (const [x, z, t] of [[3.5, 6, -Q - 0.5], [3.5, 14, -Q + 0.5], [-3, 10, -Q]] as const) s.put('heavy-chair', 'wood', x, 0, z, { turn: t, shade: 1.05 });
    s.put('carved-table', 'wood', -1, 0, 20, { shade: 1 }).put('tall-vase', 'sail|blue', 0.6, 2.55, 20).put('common:mug', 'metal', -2.4, 2.55, 20.6).put('common:mug', 'metal', -1.4, 2.55, 19.2); tapestry(s, -9, 8.5, TO.west, 'sail|navy', GILT, 6.4, 7, 2);

    const c = r.on('cellar'), f = deep[0]; c.put('trestle-table', 'wood', -12, 0, 3, { size: [9, 2.7, 4], shade: 0.9 }); for (const [x, z, t] of [[-7, 12.4, TO.front], [-33.6, 0, TO.west], [9.6, 4, TO.east]] as const) stand(r, c, x, z, t, f, 1.8);
    casks(c, 6, -6, TO.back, 2); c.put('barrel', 'wood', -32.5, 0, 9, { shade: 0.9 });
    shiainesPeople(r);
  },
};
