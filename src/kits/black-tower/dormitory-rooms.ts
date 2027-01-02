// Where the captive sisters sleep: one long hall, and a room of canvas for each of them on either side of it. See docs/ROOMS.md.
import { IRON, LINEN } from '../furniture/setting';
import type { Finish, Inside } from '../rooms';
import { book, CANVAS, DEAL } from './stuffs';

const boards: Finish = { mat: 'wood', lay: 'boards', shade: 1 }, raw: Finish = { mat: DEAL, lay: 'boards', across: true, shade: 0.72 };
/** Feet: a room's share of the hall's length, the half breadth of the way between, the height of the canvas, and where the outer walls are. */
const WIDE = 8.2, WAY = 3.6, HIGH = 7, BACK = 14.6, N = 26, END = (N * WIDE) / 2, Q = Math.PI / 2;
const DYES = [`leaf|10`, 'sail|navy', `sail|11`, 'sail|red', `road|10`] as const;

export const dormitory: Inside = {
  says: [
    { what: 'A long hall runs down the middle, with rooms of canvas along it. Each has a flap for a door.', basis: 'book', src: book('WH', 'prologue') },
    { what: 'A sister has a cheap washstand, with a mirror full of bubbles.', basis: 'book', src: book('WH', 'prologue') },
    { what: 'The beds, the lamps on the posts, and how large the rooms are.', basis: 'guess', why: 'There are fifty-one sisters, so fifty-one rooms are drawn.' },
  ],
  build(r) {
    r.room({ id: 'hall', name: 'The sisters’ dormitory', x: [-END - 0.4, END + 0.4], z: [-BACK, BACK], y: [1, 12], floor: boards, walls: raw, ceiling: { ...raw, shade: 0.55 }, spot: [0, BACK - 3, Math.PI] });
    r.door({ at: [0, BACK], turn: 0, w: 4.1, h: 7, y: 1, out: 1.62, mat: 'wood', trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.5, size: [4.1, 7], shade: 1.05 } });
    for (const s of [-1, 1]) r.window({ at: [s * (END + 0.4), 0], turn: -s * Q, w: 2.2, h: 2.2, y: 4.8, out: 2, mat: 'wood', trim: 'wood' });
    const b = r.on('hall');
    for (const s of [-1, 1]) {
      const middle = (i: number) => (i - (N - 1) / 2) * WIDE, door = (i: number) => s > 0 && i === N / 2; // one of them is the way in
      for (let i = 0; i <= N; i++) { const x = (i - N / 2) * WIDE, in2 = s > 0 && i === N / 2; if (i && i < N) b.put('box', CANVAS, in2 ? x - 3.2 : s > 0 && i === N / 2 + 1 ? x : x, 0, s * (WAY + BACK) / 2, { size: [0.08, HIGH, BACK - WAY], shade: 0.86 }); b.put('box', 'wood', in2 ? x - 3.2 : x, 0, s * WAY, { size: [0.3, HIGH + 0.2, 0.3], shade: 0.9 }); }
      for (let i = 0; i < N; i++) {
        if (door(i)) continue;
        const x = middle(i), o = b.from(x, 0, s * BACK, s > 0 ? Math.PI : 0), k = i * 2 + (s > 0 ? 1 : 0), side = k % 3 ? 1 : -1, dye = DYES[(k * 3) % DYES.length];
        // The front of canvas, with its flap hanging to one side.
        o.put('box', CANVAS, -side * 1.35, 0, BACK - WAY, { size: [WIDE - 3.1, HIGH, 0.1], shade: 0.92 }).put('curtains', CANVAS, side * 3.1, 0.2, BACK - WAY - 0.1, { size: [1.7, HIGH - 0.4, undefined], shade: 0.8 });
        o.put('box', 'wood', -side * 2.3, 0.9, 3.5, { size: [3, 0.35, 6.4], shade: 0.9 }).put('box', 'wood', -side * 2.3, 0, 0.5, { size: [3, 2.6, 0.25] }).put('box', 'wood', -side * 2.3, 0, 6.6, { size: [3, 1.5, 0.25] });
        o.put('box', LINEN, -side * 2.3, 1.25, 3.5, { size: [2.8, 0.45, 6], shade: 0.95 }).put('box', LINEN, -side * 2.3, 1.7, 1.3, { size: [2.2, 0.3, 1.2] }).put('box', dye, -side * 2.3, 1.45, 4.4, { size: [3, 0.36, 4.3], shade: 0.8 });
        o.put('washstand', 'wood', side * 2.3, 0, 0.95, { shade: 0.95 }).put('pitcher-and-basin', 'whitestone', side * 2.3, 2.45, 0.9).put('box', IRON, side * 2.3, 3.9, 0.08, { size: [1.1, 1.4, 0.06], shade: 1.6 });
        if (k % 4 === 0) o.put('chest', 'wood', side * 2.4, 0, 5.2, { turn: side * Q }); else if (k % 4 === 2) o.put('stool', 'wood', side * 2.2, 0, 4.2); else o.put('hung-cloth', dye, side * 3.7, 1.6, 5, { turn: -side * Q, shade: 0.8 });
      }
    }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 3 * WIDE - WIDE / 2, s = i % 2 ? 1 : -1; b.from(x, 0, s * WAY, s > 0 ? Math.PI : 0).put('box', IRON, 0, 6.6, 0.3, { size: [0.14, 0.14, 0.6] }).put('oil-lamp', 'metal', 0, 5.6, 0.55, { shade: 0.8 }).put('lamp-glass', 'glow', 0, 6.2, 0.55); r.light(x, 8.2, s * (WAY - 1.6), 1.5); }
    // Hardly any of them will look at another. They leave before the day is far along.
    r.who('hall', 'black-tower/captive', 'listen', -30, 1.9, Math.PI, { hours: 'day' }).who('hall', 'black-tower/captive', 'stand', -27.2, 2.1, 2.6, { hours: 'day' }).who('hall', 'black-tower/captive', 'stand', 41, -2.1, 0.4).who('hall', 'black-tower/captive', 'listen', 74, 2.1, 2.9);
    r.goes('hall', 'black-tower/captive', 'walk', [[92, 0.2, 9], [56, 0.2], [12, 0.2, 6]]);
  },
};
