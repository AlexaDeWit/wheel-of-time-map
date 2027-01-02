// The rooms of Caemlyn's inns: The Queen's Blessing, The Crown of Roses and Culain's Hound. All three are laid out alike, as their
// houses are: the common room along the street, and behind it the stairs and the kitchen. Each then gets what the books say of it.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import { bedroom, beams, bookWall, candle, casks, fire, foot, head, hung, IRON, kitchenWall, lamp, LINEN, longTable, PEWTER, Q, shut, smallTable, stairwell, TO, worktable } from '../furniture/setting';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { book } from './inns';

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
const street = (r: Rooms, x: number, z: number, tall: number) => { const h = 7.25 * (tall / 11.2) - 0.15; r.door({ at: [x, z], turn: 0, w: 4.2, h, y: 0.7, out: 0.3, mat: 'whitestone', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.1, size: [4.2, h], shade: 1.1 } }); };
/** The plain door to the yard. */
const yard = (r: Rooms, x: number, z: number, turn = Math.PI) => r.door({ at: [x, z], turn, w: 4.2, h: 7.3, y: 0.7, out: 0.34, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.1, size: [4.2, 7.3] } });
/** A row of pegs with somebody's cloaks on them. */
const cloaks = (r: Rooms, id: string, x: number, z: number, turn: number) => { r.on(id).from(x, 0, z, turn).put('pegs', 'wood', 0, 5.6, 0).put('hung-cloth', `leaf|${Biome.Forest}`, 0.8, 1.9, 0.15, { shade: 0.9 }).put('hung-cloth', `road|${Biome.Hills}`, -0.9, 1.9, 0.15, { shade: 0.7 }); };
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
    { what: 'The common room is large, panelled in dark wood and warmed by two hearths. Its tables stay clean however thin the custom.', basis: 'book', src: book('EotW', 35) },
    { what: 'A hall beside the common room goes to the library. Three or four hundred books crowd its shelves and spill onto the tables, more than Rand ever saw in one place before.', basis: 'book', src: book('EotW', 36, ['TDR', 45]) },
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
    glaze(r, Q_HOUSE, [...rowsOf(Q_HOUSE, 'front', 9, open), ...rowsOf(Q_HOUSE, 'left', 3), ...rowsOf(Q_HOUSE, 'right', 3), ...[-32, -20, 4, 16, 27].map((u): Pane => ({ side: 'back', u, y: 3.2, h: 5.2, w: 3.1 }))]);
    r.window({ at: [-16, oz + 16.6], turn: 0, w: 3.1, h: 3.1, y: 39.55, out: 0.78, mat: 'whitestone', trim: 'wood', panes: [4, 4] });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (s < 0 || i !== 2) r.window({ at: [-48 + s * 12, 15 - s * (-17 + i * 8.5)], turn: s > 0 ? -Q : Q, w: 3.5, h: 7, y: 2.4, out: 0.4, mat: 'whitestone', trim: 'wood', panes: [3, 6] });

    // The common room. Few sit there so early in the day.
    const b = r.on('common'), y = low[0], tall = low[1] - y;
    for (const s of [-1, 1]) { fire(r, b, 'small-hearth', s * 43, oz + 6.4, s > 0 ? TO.east : TO.west, y, 3, [8.4, 9.8, 2.6]); b.from(s * 43, 0, oz + 6.4, s > 0 ? TO.east : TO.west).put('candlestick', 'metal', -2.6, 4.6, 1.2).put('candlestick', 'metal', 2.6, 4.6, 1.2).put('fire-irons', IRON, 4.9, 0, 1.2, { shade: 1.3 }); }
    for (const [i, [x, z]] of ([[-31, 1], [-31, 12.6], [-18.5, 12.6], [17, 12.6], [29, 1.6], [31, 12.6]] as const).entries()) longTable(r, b, x, oz + z, Q, y, { seed: i, light: i % 2 === 0 });
    smallTable(r, b, -12, oz + 2, y, { seed: 1 }); smallTable(r, b, 9.5, oz + 14.5, y, { seed: 2, light: false }); smallTable(r, b, 15, oz + 1.4, y, { seed: 4 });
    for (const x of [-25, 0, 25]) hung(r, b, x, oz + 7, y, tall, 2.6, 2.4);
    const wall = b.from(0, 0, oz - 6, TO.back); wall.put('dresser', 'wood', 6, 0, 0, { shade: 0.95 }); for (let j = 0; j < 4; j++) wall.put('plate', PEWTER, 4.2 + j * 1.2, 4.5, 0.45).put('mug', PEWTER, 4.2 + j * 1.2, 5.9, 0.45);
    for (const x of [37, 39]) wall.put('candlestick', 'metal', x, 2.5, 1.9); wall.put('round-table', 'wood', 38, 0, 1.9); cloaks(r, 'common', 6.5, front, TO.front);
    const h = r.on('hall'); hung(r, h, -36, oz - 12.6, y, tall, 2.4, 1.6); shut(h, -43, oz - 15.5, TO.west); h.from(-32, 0, part, TO.front).put('long-bench', 'wood', 0, 0, 0.8);

    // The kitchen, which Coline rules.
    const k = r.on('kitchen'); kitchenWall(r, k, 22, part, TO.front, y, ['dresser', 'hearth', 'stove', 'stove', 'hearth', 'pots'], 6.6); fire(r, k, 'small-hearth', 43, oz - 13, TO.east, y, 2, [7, 9.4, 2.5]);
    worktable(k, 20, oz - 15, 0, 11); k.from(0, 0, back, TO.back).put('barrel', 'wood', 1.5, 0, 1.6).put('barrel', 'wood', 35.5, 0, 1.6, { shade: 1.1 }).put('pot-rail', 'metal', 26, 4.9, 0, { size: [4.4], shade: 0.9 });
    k.put('stool', 'wood', 31, 0, oz - 15); for (const x of [14, 24]) hung(r, k, x, oz - 14.6, y, tall, 2.4, 1.6); for (const x of [16, 18, 27.5]) k.put('hung-herbs', `leaf|${Biome.Steppe}`, x, tall - 1.9, oz - 13.4, { shade: 0.9 });

    // The library.
    const l = r.on('library'), [x0, x1] = LIBRARY.x, [z0, z1] = LIBRARY.z;
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) l.from(s ? x1 : x0, 0, 15 - 12.75 + i * 8.5, s ? TO.east : TO.west).from(0, 0, 0).put('shelves', 'wood', 0, 0, 0, { size: [4.5, 7.4], shade: 0.95 });
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) stacks(l, s ? x1 : x0, 15 - 12.75 + i * 8.5, s ? TO.east : TO.west);
    bookWall(l, -51.3, z1, TO.front, 3); bookWall(l, -56.2, z0, TO.back, 1); bookWall(l, -39.8, z0, TO.back, 1);
    fire(r, l, 'small-hearth', -48, z0, TO.back, y, 2.6, [6.4, 9.6, 2.3]); l.put('mantel-clock', 'wood', -48, 4.5, z0 + 1, { shade: 1.1 }).put('rug', 'sail|red', -48, 0, 4, { size: [11, undefined, 8], shade: 0.7 });
    for (const [x, z, turn, size] of [[-52.5, 1.5, -2.4, 1], [-43.5, 1.5, 2.4, 1], [-44, 7.4, Math.PI - 0.5, 1.95]] as const) l.put('high-chair', 'wood', x, 0, z, { turn: turn + Math.PI, size: size > 1 ? [4.6, 6, 3.4] : undefined, shade: 1.05 }); // the last is Loial's
    for (const z of [14.5, 25]) { l.put('trestle-table', 'wood', -48, 0, z, { size: [6.5, undefined, 3.4], shade: 1.05 }); lamp(r, l, z > 20 ? -50.2 : -45.6, 2.55, z, y, 1.6); for (const s of [-1, 1]) l.put('high-chair', 'wood', -48, 0, z + s * 3, { turn: s > 0 ? Math.PI : 0, shade: 1.1 }); }
    l.put('stones-board', 'wood', -48, 2.55, 14.5, { shade: 1.4 }).put('stones-laid', 'whitestone', -48, 2.7, 14.5, { shade: 1.05 }).put('stones-laid', DARK, -48, 2.7, 14.5, { turn: Q, shade: 0.7 }).put('sleeping-cat', `wood|${Biome.Desert}`, -50.2, 2.55, 14.6, { shade: 1.15 }).put('mug', 'wood', -46.7, 2.55, 15.4, { shade: 0.9 });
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
    a.put('round-table', 'wood', -16, 0, oz + 7.6, { size: [2.4, 2.4, 2.4] }); candle(r, a, -16, 2.4, oz + 7.6, attic[0], 1.4); cloaks(r, 'attic', -17.5, oz - 0.4, TO.back); hung(r, r.on('attic-way'), -15, oz - 3.5, attic[0], 8, 1.6, 1.2);
  },
};
/** Three rows of books on shelves between two windows. */
function stacks(b: ReturnType<Rooms['on']>, x: number, z: number, turn: number) { const at = b.from(x, 0, z, turn), dyes: Mat[] = ['sail|red', 'sail|navy', `leaf|${Biome.Steppe}`, 'sail|green', DARK]; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at.put('books', dyes[(i * 2 + s + Math.round(Math.abs(z)) + 1) % 5], s * 1.02, 0.25 + i * 1.78, 0.25, { size: [1.95, 1.15], shade: 0.8 }); }
