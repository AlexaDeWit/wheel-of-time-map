// The house in which Adeleas and Vandene gathered what is left of the past, and where Moiraine came to read it.
import type { Building } from '../format';
import { bed, book, BRICKS, bush, chimes, clad, doorBell, lamps, RINGING, roses, SIZES, spot, strongDoor, windows, yardWall } from './build';
import { BLUE, FIELD, GRASS, GROUND, LANE, PINE, ROSE, STONE, WHITE, YELLOW } from './stuffs';
import { THATCH } from '../../layers/settlements/kits';
import { dormer } from '../borderland/build';

export const cottage: Building = {
  id: 'vandene-adeleas-cottage', name: 'Adeleas and Vandene’s house', place: 'tifans-well', ground: [150, 130], sign: null,
  says: [
    { what: 'A snug little house near a farming village, deep in the plains of grass. The lights of the village can be seen from its window.', basis: 'book', src: book('TGH', 22) },
    { what: 'Two old sisters live here with one old Warder. Nobody in the village knows that they are Aes Sedai, retired to write a history of the world.', basis: 'book', src: book('TGH', 22) },
    { what: 'Books and papers fill the walls of the room inside, but for the doors, the windows and a fireplace of yellow brick. We do not draw the room.', basis: 'book', src: book('TGH', 22) },
    { what: 'The garden is as small as the house and very tidy, with sandy paths between beds of flowers. Here a Draghkar came for Moiraine.', basis: 'book', src: book('TGH', 22) },
    { what: 'Jaem the Warder practises with his sword in a barn.', basis: 'book', src: book('TGH', 22) },
    { ...BRICKS, what: 'The chimney of yellow brick.', why: 'The fireplace below it is yellow brick. Its chimney would be too.' },
    { what: 'Walls of field stone, a shingle roof with dormers, and the garden at the side under the windows of the big room.', basis: 'guess', why: 'The book tells what is inside. Of the outside it gives only the size, and light falling from the windows on the flowers.' }, RINGING, SIZES,
  ],
  build(b) {
    b.put('yard', GRASS, 0, 0, 0, { size: [148, 0.08, 128], seen: 0 }).put('strip', GROUND, -14, 0.02, 47, { size: [7, 0.1, 34], seen: 0 }).put('strip', GROUND, 0, 0.02, 60, { size: [148, 0.1, 8], seen: 0, shade: 0.9 }).put('strip', GROUND, -44, 0.02, 12, { size: [26, 0.1, 50], seen: 0, shade: 0.9 });
    const at = b.from(-8, 0, 18), m = { w: 42, deep: 25, h: 10, storeys: 1, rise: 24, body: STONE, roof: 'wood' as const, shade: FIELD }, w = at.walls(m.w, m.deep), R = { w: m.w, deep: m.deep, h: m.h, rise: m.rise };
    at.put('body', STONE, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0, shade: FIELD }).roof('shingles', 'wood', { ...m, up: m.h, shade: 1.15 }).gables(STONE, { ...m, up: m.h, shade: FIELD });
    for (const k of ['front', 'back', 'left', 'right'] as const) w[k].bays('fieldstone', STONE, k === 'front' || k === 'back' ? m.w : m.deep, 0, { size: [undefined, m.h], seen: 0, shade: FIELD });
    const door = spot(m.w, 4, 1); windows(w, m, 'front', 4, PINE, (_, i) => i === 1); windows(w, m, 'back', 4, PINE, (_, i) => i === 2); strongDoor(w.front, door, { wide: 4.6, high: 7.6, stone: STONE, bright: FIELD * 1.2 }); w.back.put('door-strapped', 'wood', spot(m.w, 4, 2), 0.3, 0.45, { size: [4.2, 7.2, undefined] });
    for (const x of [-5.4, 5.4]) w.right.put('window-shuttered', PINE, x, 3.2, 0.45, { size: [5.6, 5, undefined] }); w.right.put('window-shuttered', PINE, 0, 15, 0.1); w.left.put('window-shuttered', PINE, 0, 15, 0.1).put('window-shuttered', PINE, 5, 3.2, 0.45);
    for (const x of [-11, 11]) { dormer(w.front, R, x, 11.5, STONE, 'wood', { shade: 1.15 }); dormer(w.back, R, x, 11.5, STONE, 'wood', { shade: 1.15 }); }
    for (const x of [-12, 15]) at.put('chimney-stack', YELLOW, x, m.h + m.rise * 0.64, 0, { size: [6, m.rise * 0.36 + 7, undefined], turn: Math.PI / 2, seen: 0, shade: 0.95 });
    lamps(w.front, [door + 4], 6.4); lamps(w.right, [0], 6.4); doorBell(w.front, door - 3.7); chimes(w.front, spot(m.w, 4, 2), 9.2, 0.9, 7); roses(b, w.front, door + 6.4, 5.2, 9); roses(b, w.left, -5, 9, 9.6); w.back.put('bench', 'wood', 14, 0, 2).put('firewood', 'wood', -16, 0, 0.7, { size: [8, 4, undefined] }); bed(b, -3, 34, 9, 3, [YELLOW, WHITE]); bed(b, -25, 34, 9, 3, [BLUE, WHITE]);
    // The garden at the side: eight beds, two sandy paths that cross, and a clipped hedge.
    const g = b.from(41, 0, 18), W = 46, D = 40; g.put('strip', LANE, 0, 0.04, 0, { size: [W, 0.1, D], seen: 0, shade: 1.15 });
    const dyes = [[ROSE, WHITE], [BLUE, YELLOW], [YELLOW, WHITE], [WHITE, BLUE], [BLUE, WHITE], [ROSE, YELLOW], [WHITE, ROSE], [YELLOW, BLUE]] as const; let i = 0;
    for (const x of [-11.6, 11.6]) for (const z of [-14, -6, 6, 14]) bed(g, x, z, 14, 4.4, dyes[i++]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) bush(g, x * 20.6, z * 1.2 + z * 9, (x * z > 0) ? ROSE : WHITE, 0.72);
    bush(g, 0, 0, ROSE, 0.95); for (const s of [-1, 1]) g.from(s * 4.4, 0, s * 15, (s * Math.PI) / 2).put('bench', 'wood', 0, 0, 0, { size: [5, undefined, undefined] });
    const q = g.walls(W + 3, D + 3); q.back.bays('hedge', 'leaf', W + 3, 0, { size: [undefined, 3.9], shade: 0.8 }); q.right.bays('hedge', 'leaf', D + 3, 0, { size: [undefined, 3.9], shade: 0.8 }); for (const s of [-1, 1]) q.front.from(s * 14.5, 0, 0).bays('hedge', 'leaf', 21, 0, { size: [undefined, 3.9], shade: 0.8 });
    // The barn, where there is room to swing a sword.
    const f = b.from(-48, 0, -42), v = { w: 46, deep: 28, h: 13, rise: 26 }, z = f.walls(v.w, v.deep); f.put('body', 'wood', 0, 0, 0, { size: [v.w, v.h, v.deep], seen: 0, shade: 0.85 }).roof('shingles', 'wood', { ...v, up: v.h, shade: 1.05 }).gables('wood', { ...v, up: v.h, shade: 0.85 });
    clad(z, v, 'boards', 'wood', ['front', 'back', 'left', 'right'], 0.85); for (const s of [-1, 1]) z.front.put('barn-door', 'wood', s * 5, 0, 0.35, { size: [9.6, 10.4, undefined], shade: 1.1 }); lamps(z.front, [12], 7.4); z.right.put('barn-door', 'wood', 0, 13.2, 0.2, { size: [7.8, 7.6, undefined] }); f.put('hitchrail', 'wood', 16, 0, 19); f.put('trough', STONE, -15, 0, 18, { shade: FIELD });
    b.put('hayrick', THATCH, -14, 0, -42); b.put('well', STONE, 2, 0, -14, { shade: FIELD }); yardWall(b, [-73, 54], [-19, 54], 4, false); yardWall(b, [-9, 54], [73, 54], 4, false);
  },
};
