// Where the tower itself was to stand. Nobody in the books ever sees it higher than this.
import type { Building } from '../format';
import { BRICK, CANVAS, book, DULL, EARTH, GRASS, GRAY, GROUND, INK, BLACK, MUD, OAK, SOOT } from './stuffs';
import { hall } from './village';

const CELL = 26, N = 7, HALF = (CELL * N) / 2;
export const foundations: Building = {
  id: 'black-tower-foundations', name: 'The foundations of the tower', place: 'black-tower', ground: [300, 300], sign: null,
  says: [
    { what: 'The ground for the tower had been dug, and its foundations were being laid.', basis: 'book', src: book('ToM', 46) },
    { what: 'A maze of stone walls shows the rooms and halls to come, with brickwork and trenches between, and no roof over any of it.', basis: 'book', src: book('AMoL', 4) },
    { what: 'Under boards with barrels of pitch on them lies a pit. It goes down to secret tunnels and cells that Taim had dug.', basis: 'book', src: book('AMoL', 4) },
    { what: 'Guards kept watch here at night, and had a shack beside the diggings.', basis: 'book', src: book('AMoL', 4, ['AMoL', 14]) },
    { what: 'One man in the village pictured what was to come as a tower of black stone, raised with the Power, with blocky square buildings round its foot and battlements on their tops.', basis: 'book', src: book('ToM', 46) },
    { what: 'The gray of the stone, the plan of the rooms, the bank of earth round them, and every size.', basis: 'guess', why: 'The book tells how it feels to creep through it at night, and gives no plan. The bank is the earth that was dug out.' },
  ],
  build(b) {
    b.put('strip', MUD, 0, 0, 0, { size: [206, 0.12, 206], seen: 0, shade: 0.9 });
    const side = b.walls(HALF * 2 + 26, HALF * 2 + 26); for (const k of ['front', 'back', 'left', 'right'] as const) for (let i = 0; i < 7; i++) { if (k === 'front' && i === 3) continue; side[k].put('terrace-bank', EARTH, (i - 3) * 30, 0, 0, { size: [30, b.between(5.4, 7.4), 14], seen: 0, shade: b.between(0.72, 0.85) }); }
    // Rooms round a great hall in the middle, most of them with a doorway on two sides.
    const wall = (x: number, z: number, turn: number, outer: boolean) => {
      const open = !outer && b.rng() < 0.34, brick = !outer && b.rng() < 0.22, h = outer ? b.between(6.6, 8.6) : b.between(5, 8), at = b.from(x, 0, z, turn), mat = brick ? BRICK : GRAY, shade = brick ? 0.9 : DULL * b.between(0.94, 1.06);
      if (open) for (const s of [-1, 1]) at.put('begun-wall', mat, s * (CELL / 2 - 4.35), 0, 0, { size: [8.7, h, 2], seen: 0, shade }); else for (const s of [-1, 1]) at.put('begun-wall', mat, (s * CELL) / 4, 0, 0, { size: [CELL / 2, h * b.between(0.9, 1.05), outer ? 2.8 : 2], seen: 0, shade });
    };
    const hallAt = (i: number, j: number) => Math.abs(i - 3) <= 1 && Math.abs(j - 3) <= 1;
    for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) { const c = (i + 0.5) * CELL - HALF, e = j * CELL - HALF, outer = j === 0 || j === N; if (!outer && hallAt(i, j) && hallAt(i, j - 1)) continue; if (!(j === N && i === 3)) wall(c, e, 0, outer); if (!outer && hallAt(j, i) && hallAt(j - 1, i)) continue; wall(e, c, Math.PI / 2, outer); }
    for (const [x, z, w, d] of [[-52, 13, 40, 3], [39, -52, 3, 44], [65, 40, 4, 40]] as const) b.put('strip', SOOT, x, 0, z, { size: [w, 0.2, d], seen: 4, shade: 0.35 }); // trenches
    // The pit, and what hides it.
    const pit = b.from(-39, 0, -39); pit.put('strip', SOOT, 0, 0, 0, { size: [13, 0.3, 12], seen: 3, shade: 0.12 }); for (let i = 0; i < 8; i++) pit.put('box', 'wood', (i - 4) * 1.6, 0.4, 0, { size: [1.45, 0.25, 15], seen: 2, shade: b.between(0.75, 1) }); for (const [x, z] of [[-4, -3], [-1.6, -3.6], [-3.4, 0], [-0.8, -0.8], [-4.2, 3]] as const) pit.put('barrel', SOOT, x, 0.65, z, { shade: 0.7 });
    for (const [x, z, t, m] of [[10, 12, 0.5, 0], [-16, -14, 2, 0], [22, -18, 1, 1], [-20, 24, 0, 1]]) b.put('block-heap', m ? BRICK : GRAY, x, 0, z, { turn: t, seen: 0, shade: m ? 0.9 : DULL }); b.put('block-heap', BLACK, 118, 0, 128, { size: [20, 9, 14], seen: 0, shade: INK }).put('scaffold', 'wood', 39, 0, 27, { seen: 0 }).put('crane', 'wood', 0, 0, 0, { seen: 0 });
    const shack = b.from(-62, 0, 128), s = hall(shack, { w: 20, d: 14, h: 9, rise: 10, mat: 'wood', face: 'boards', shade: 0.9 }); s.front.put('door', OAK, -3, 0.9, 0.3).put('window-small', OAK, 5, 4, 0.3).put('lantern', 'metal', 0.6, 5.6, 0.2, { shade: 0.5 }).put('lamplight', 'glow', 0.6, 5.8, 1.2, { seen: 1 }); s.right.put('bench', 'wood', 0, 0, 1.6);
    b.put('tent-walled', CANVAS, 62, 0, 132, { seen: 0, shade: 0.85 }).put('yard', GROUND, 0, 0, 132, { size: [200, 0.14, 34], seen: 0 }).put('yard-cart', 'wood', 24, 0, 134, { turn: 2.4 }); for (let i = 0; i < 8; i++) b.put('weeds', GRASS, (i % 2 ? 1 : -1) * b.between(128, 140), 0, b.between(-130, 130), { seen: 3 });
  },
};
