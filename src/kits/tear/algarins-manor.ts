// The manor of Algarin Pendaloan, a poor lord, among his fields below the Spine of the World. It grew one wing at a time.
import { Biome } from '../../contracts';
import { SLATE, THATCH, TILE, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { BLUE, BOOK, GREEN, GUESS, PALE, RED, YELLOW, dress, entry, face, hipped, plinth, sheen, spread, type Side } from './build';

interface Wing { w: number; deep: number; up: number; rise: number; walls: Mat; roof: Mat; trim: Mat; /** In undressed stone, but for the side on the court. */ rough?: boolean; /** In large squared stone. */ great?: boolean; /** How many windows each open side has, or none. */ sides: Partial<Record<Side, number>> }
/** One stretch of the house, two storeys high. Its front is the side that looks outwards. */
function wing(b: Raise, x: number, z: number, turn: number, o: Wing) {
  const here = b.from(x, 0, z, turn), s = here.walls(o.w, o.deep), floor = o.up / 2;
  here.put('body', o.walls, 0, 0, 0, { size: [o.w, o.up, o.deep], seen: 0 });
  hipped(here, o, o.roof);
  for (const [k, many] of Object.entries(o.sides) as [Side, number][]) {
    const wide = k === 'front' || k === 'back' ? o.w : o.deep;
    dress(s[k], o.walls, wide, o.up, { rough: o.rough && k !== 'back', great: o.great, storeys: 2 });
    if (wide === o.w) s[k].bays('cornice', o.trim, wide, o.up - 1.7, { shade: 1.3 });
    for (const x of spread(many, wide * 0.96)) for (const y of [2.8, floor + 2.2]) s[k].put('window', YELLOW, x, y, 0.32, { shade: 1.15 });
  }
  return s;
}
/** A barn or a stable: boards under thatch. */
function barn(b: Raise, x: number, z: number, turn: number, w: number, deep: number, doors: number) {
  const here = b.from(x, 0, z, turn), s = here.walls(w, deep), up = 13, t = { w, deep, rise: deep * 0.72, up };
  here.put('body', 'wood', 0, 0, 0, { size: [w, up, deep], seen: 0 }).roof('thatch', THATCH, t).gables('wood', t);
  for (const k of ['front', 'left', 'right'] as const) dress(s[k], 'wood', k === 'front' ? w : deep, up, { foot: 0 });
  for (const x of spread(doors, w)) s.front.put('barn-door', 'wood', x, 0, 0.35, { shade: 1.1 });
  for (const x of spread(doors + 1, w * 1.12)) s.front.put('window-small', PALE, x * 0.84, 6, 0.35);
  s.right.put('barn-door', 'wood', 0, up + 1, 0.05, { size: [7.8, 7.6, undefined] });
}

export const manor: Building = {
  id: 'algarins-manor', name: 'Algarin’s manor', place: 'algarins-manor', ground: [340, 330], sign: null,
  says: [
    { what: 'The house grew like a rambling farmhouse, a piece at a time, so that its wings differ in height and width and some meet askew.', basis: 'book', src: [{ book: 'CoT', ch: 23 }, { book: 'KoD', ch: 19 }] },
    { what: 'Windows that once looked on fields now look on bare courtyards with a few benches, and the greatest is paved with stone. One bench is painted red and another green.', basis: 'book', src: [{ book: 'CoT', ch: 23 }] },
    { what: 'A roofed walk with fat green columns runs above one court, and is the only way between two parts of the house.', basis: 'book', src: [{ book: 'CoT', ch: 23 }] },
    { what: 'Cornices inside are carved and painted red, blue or yellow. One large room has six casements painted yellow.', basis: 'book', src: [{ book: 'CoT', ch: 23 }, { book: 'KoD', ch: 18 }] },
    { what: 'Large, sturdy barns and stables are near it, with board walls under thatch.', basis: 'book', src: [{ book: 'KoD', ch: 19 }] },
    { what: 'Ploughed fields come close to the house on every side, and no tree grows within half a mile.', basis: 'book', src: [{ book: 'CoT', ch: 23 }, { book: 'KoD', ch: 18 }] },
    { what: 'The same paint on the cornices outside, one colour to a wing.', basis: 'guess', why: 'The book tells of it indoors. A family that painted every beam would hardly stop at the door.' },
    { what: 'The wings, their order and their walls: rough stone first, then squared stone, then wood.', basis: 'guess', why: 'No plan or material is told. Each generation here built as it could pay.' },
    { what: 'The corner room is under a pointed roof.', basis: 'guess', why: 'Some roofs in the city rise to a point. One fits a house with a square library.' },
    BOOK.roofs, GUESS.curve, GUESS.openings,
  ],
  build(b) {
    const m = b.from(-24, 0, 46);
    b.put('yard', `road|${Biome.City}`, 8, 0, 0, { size: [290, 0.1, 290], seen: 0 });
    // The oldest part: a stone farmhouse, low and thick, now the left side of the great court.
    const old = wing(m, -62, -4, Math.PI / 2, { w: 78, deep: 30, up: 18, rise: 16, walls: 'stone', roof: SLATE, trim: BLUE, rough: true, sides: { front: 5, back: 4, left: 2, right: 2 } });
    old.front.put('chimney', 'stone', -18, 12, -4, { size: [5.4, 23, 4.8], seen: 0 }).put('chimney', 'stone', 20, 12, -4, { size: [5, 23, 4.4], seen: 0 });
    // The front, with the long room of the yellow casements, built when the family was largest.
    const hall = wing(m, -4, 44, 0, { w: 92, deep: 36, up: 23, rise: 20, walls: 'stone', roof: TILE, trim: RED, great: true, sides: { front: 0, back: 7, left: 3, right: 3 } });
    for (const x of spread(6, 82)) if (Math.abs(x) > 1) hall.front.put('window-wide', YELLOW, x * 1.06, 3, 0.32, { shade: 1.15, size: [8.6, 6.2, undefined] });
    for (const x of spread(9, 88)) hall.front.put('window', YELLOW, x, 13.8, 0.32, { shade: 1.15 });
    entry(hall.front, 0, { wide: 5.4, high: 8.6, clogs: 2 }); entry(hall.back, 7.2, { clogs: 1 });
    for (const x of [-31, 0, 32]) m.put('chimney', 'stone', -4 + x, 33, 44 - 4, { size: [4.8, 19, undefined], seen: 0 });
    // A wing in wood that meets the front askew.
    wing(m, 51, -2, -Math.PI / 2 - 0.09, { w: 76, deep: 28, up: 20, rise: 16, walls: 'wood', roof: TILE, trim: GREEN, sides: { front: 6, back: 5, left: 2, right: 2 } });
    m.put('chimney', 'stone', 49, 29, 4, { size: [4.4, 15, undefined], seen: 0 });
    // The back range, the tallest and the last but one.
    const back = wing(m, 1, -56, Math.PI, { w: 100, deep: 32, up: 25, rise: 18, walls: 'stone', roof: TILE, trim: YELLOW, great: true, sides: { front: 8, back: 7, left: 2, right: 2 } });
    for (const x of [-34, 36]) m.put('chimney', 'stone', 1 + x, 34, -60, { size: [4.6, 17.5, undefined], seen: 0 });
    entry(back.front, -6.2, { clogs: 2 });
    // The square room at the corner, under a point.
    const lib = m.from(-64, 0, 50), L = 28, ls = lib.walls(L, L);
    lib.put('body', 'stone', 0, 0, 0, { size: [L, 27, L], seen: 0 }).put('peak', TILE, 0, 27, 0, { size: [L * 1.16, 23, L * 1.16], seen: 0, shade: sheen(TILE) });
    for (const k of ['front', 'left', 'back'] as const) { face(ls[k], 'ashlar', 'stone', L, 25.4, 1.6); plinth(ls[k], L); ls[k].bays('cornice', BLUE, L, 25.2, { shade: 1.3 }); for (const x of [-7.5, 7.5]) for (const y of [3, 15.5]) ls[k].put('window', YELLOW, x, y, 0.32, { shade: 1.15, size: [undefined, 6, undefined] }); }

    // The great court, and the walk above it that cuts off a smaller one.
    m.put('yard', 'stone', -4, 0.06, -7, { size: [106, 0.1, 80], seen: 0, shade: 0.85 });
    const walk = m.from(14, 0, -7), len = 65, sw = walk.from(0, 0, 0, Math.PI / 2);
    sw.put('body', 'stone', 0, 0, 0, { size: [len, 11.4, 11], seen: 0 });
    const ws = sw.walls(len, 11);
    for (const k of ['front', 'back'] as const) {
      face(ws[k], 'ashlar', 'stone', len, 11.2, 0);
      sw.from(0, 11.4, 0, k === 'front' ? 0 : Math.PI).from(0, 0, 4.4).bays('colonnade', GREEN, len, 0, { seen: 0, shade: 1.15 });
      for (const x of spread(3, len)) ws[k].put('window-small', YELLOW, x, 5.4, 0.35);
    }
    entry(ws.front, 12, { clogs: 0 });
    sw.roof('low', TILE, { w: len, deep: 12.5, rise: 4.6, up: 20.5, shade: sheen(TILE) });
    for (const [x, z, t] of [[-36, -12, Math.PI / 2], [-6, 22, Math.PI], [-20, -34, 0]] as const) m.put('bench', t ? RED : GREEN, x, 0.1, z, { turn: t, shade: 1.2, seen: 2 });
    for (const [x, z] of [[27, 12], [27, -24]]) m.put('bench', 'wood', x, 0.1, z, { turn: Math.PI / 2 });

    // Barns and stables, drawn up round a yard of their own.
    barn(b, 124, -62, -Math.PI / 2, 84, 32, 3);
    barn(b, 70, -124, 0, 72, 30, 2);
    barn(b, 132, 46, -Math.PI / 2 + 0.05, 62, 28, 2);
    b.put('well', 'stone', 82, 0, -76).put('trough', 'stone', 96, 0, -34, { turn: Math.PI / 2 }).put('hitchrail', 'wood', 100, 0, 24, { turn: Math.PI / 2 });
    b.put('firewood', 'wood', -40, 0, -32, { size: [12, 5.6, undefined], turn: Math.PI });
  },
};
