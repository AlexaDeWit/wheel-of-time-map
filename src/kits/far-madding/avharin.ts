// The Avharin Market with its statue, and the countinghouses on the Counsels' Plaza.
import type { Building, Form, Forms, Raise } from '../format';
import { Model, type V } from '../model';
import { backDoor, book, chimneys, GOLD, GRAY, hall, lamp, MARBLE, PAVING, rows, SAYS, STONE, wagonGate, yardWall, type Hall } from './build';

type P = [number, number];
const TAU = Math.PI * 2;
const both = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });

/** Einion Avharin, 36 feet high. She strides along +z and points there with her right arm; her left gathers her cloak. */
const einion = (m: Model, rich: boolean) => {
  const n = rich ? 26 : 6, line: P[] = [[6.2, 0], [6, 1.2], [5.2, 6], [4.3, 12], [3.4, 17.5], [3, 20.5], [3.5, 23.5], [4, 26.2], [3.6, 28], [1.8, 29.2], [1.1, 30], [1.05, 31.2]], keep = rich ? line : [0, 3, 5, 7, 9].map((i) => line[i]);
  const at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, [r, y] = keep[k], f = rich && y < 20 ? 1 + 0.08 * Math.sin((i % n) * 2.4 + y * 0.05) * (1 - y / 24) : 1; return [r * f * Math.cos(a), y, r * f * Math.sin(a) * 0.78 + 1.6 * Math.max(0, 1 - y / 14) * Math.sin(a) ** 2 * Math.sign(Math.sin(a))]; };
  for (let k = 1; k < keep.length; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.93 + 0.05 * ((i * 7) % 3) : 0.97).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1));
  m.at(1.02); const limb = (a: V, b: V, t: number) => m.beam(a, b, t, t, rich);
  limb([3.2, 27, 0.4], [4.4, 27.6, 6], 2.1); limb([4.4, 27.6, 6], [4.2, 28.2, 11.4], 1.5); limb([-3.2, 27, 0.3], [-5, 21.6, 1.4], 2.1); if (rich) limb([-5, 21.6, 1.4], [-2.4, 19.8, 3.8], 1.5);
  if (!rich) { m.at(1.03).lathe([[0, 30.2], [1.9, 33.4], [0, 36]], 5, undefined, 0, 0.3); return; }
  m.beam([4.2, 28.2, 11.4], [4.15, 28.4, 13.4], 0.5).at(1.03).lathe([[0, 30.2], [1.1, 30.9], [1.75, 32.9], [1.62, 34.5], [0.9, 35.6], [0, 35.7]], 16, undefined, 0, 0.3).at(0.9).lathe([[1.5, 31.2], [1.95, 32.6], [1.8, 34.6], [1, 35.8]], 14, undefined, 0, -0.25).at(0.72).beam([0.6, 33.2, 1.95], [0.95, 33.2, 1.85], 0.22).beam([-0.6, 33.2, 1.95], [-0.95, 33.2, 1.85], 0.22).beam([-0.45, 31.6, 1.85], [0.45, 31.6, 1.85], 0.18).at(1.04).beam([0, 33.1, 1.95], [0, 32.2, 2.15], 0.34);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, b = ((i + 1) / 16) * TAU, q = (t: number): V => [1.9 * Math.cos(t), 34.5, 0.15 + 1.85 * Math.sin(t)]; m.at(1.12).beam(q(a), q(b), 0.5, 0.5, false); } m.at(1.12).plate([[-0.7, 34.5], [0.7, 34.5], [0, 36]], 1.85, 2.2);
  // the cloak, off both shoulders and blown back
  const C = 12, R = 7, cloth = (i: number, j: number): V => { const a = -1 + (2 * i) / C, t = j / R; return [a * (3.9 + 4.4 * t), 28 - 27 * t, -1.9 - 7.2 * t ** 1.4 + 2.2 * a * a + 0.55 * Math.sin(i * 2.1 + t * 2)]; };
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) m.at(0.88 + 0.1 * (i % 2)).quad(cloth(i, j), cloth(i + 1, j), cloth(i + 1, j + 1), cloth(i, j + 1)).quad(cloth(i + 1, j + 1), cloth(i + 1, j), cloth(i, j), cloth(i, j + 1));
  for (let i = 0; i < 12; i++) { const a = -1 + i / 6, q = (t: number): V => [2.9 * t, 27.6 - 3.4 * (1 - t * t), 3 + 0.4 * (1 - t * t)]; m.at(i % 2 ? 1.14 : 0.95).beam(q(a), q(a + 1 / 6), 0.5, 0.4, false); } // her chain of office
  for (const x of [-1.4, 1.5]) m.at(1).lathe([[0.95, 0], [0.8, 0.9], [0, 1.2]], 8, undefined, x, 6.4);
};
const shins = (m: Model, rich: boolean) => { const n = rich ? 26 : 9, at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, r = [6.2, 5.4, 4.6, 0][k], y = [0, 5, 10, 8][k] + (k > 1 && rich ? 2 * Math.sin((i % n) * 1.9) : 0), f = rich ? 1 + 0.07 * Math.sin((i % n) * 2.4) : 1; return [r * f * Math.cos(a), y, r * f * Math.sin(a) * 0.85]; }; for (let k = 1; k < 4; k++) for (let i = 0; i < n; i++) m.at(0.95).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1)); };

/** A street tree in winter: a trunk and its bare limbs. */
const bare = (m: Model, rich: boolean) => {
  if (rich) m.at(1).lathe([[0.9, -0.5], [0.6, 2], [0.5, 9], [0.36, 13], [0, 13.2]], 9); else m.at(1).beam([0, 0, 0], [0, 13, 0], 1.1, 1.1, false);
  const n = 9; for (let i = 0; i < n; i++) { const a = i * 2.4, y = 7.5 + (5.5 * i) / n, r = 6.3 - (2.6 * i) / n, up = 5.4 + 2 * Math.sin(i * 1.7), b: V = [r * Math.cos(a), Math.min(20, y + up), r * Math.sin(a)], c: V = [0.55 * b[0], y + up * 0.42, 0.55 * b[2]]; if (!rich) { m.beam([0, y, 0], b, 0.45, 0.45, false); continue; } m.beam([0, y, 0], c, 0.42, 0.42).beam(c, b, 0.26, 0.26); for (const s of [-1, 1]) { const d = a + s * 0.7; m.beam(c, [c[0] + 2.7 * Math.cos(d), Math.min(20, c[1] + up * 0.6), c[2] + 2.7 * Math.sin(d)], 0.17, 0.17, false); for (const q of [0.4, 0.75]) { const e: V = [c[0] + (b[0] - c[0]) * q, c[1] + (b[1] - c[1]) * q, c[2] + (b[2] - c[2]) * q]; m.beam(e, [e[0] + 1.5 * Math.cos(d), Math.min(20, e[1] + 1.5), e[2] + 1.5 * Math.sin(d)], 0.12, 0.12, false); } } }
};
/** A four-sided shaft that narrows, with a carved band at its foot and a crown on its top. */
const shaft = (m: Model, rich: boolean) => {
  const q = Math.PI / 4, k = Math.SQRT2, ring = (list: P[], tones?: number[]) => { const t = new Model(); t.lathe(list.map(([r, y]) => [r * k, y] as P), 4, tones); for (let i = 0; i < t.pos.length; i += 3) { const [x, z] = [t.pos[i], t.pos[i + 2]]; t.pos[i] = x * Math.cos(q) - z * Math.sin(q); t.pos[i + 2] = x * Math.sin(q) + z * Math.cos(q); } for (let i = 0; i < t.pos.length; i += 9) m.at(t.shade[i / 3]).tri(t.pos.slice(i, i + 3) as unknown as V, t.pos.slice(i + 3, i + 6) as unknown as V, t.pos.slice(i + 6, i + 9) as unknown as V); };
  if (!rich) { ring([[9, 0], [9, 2], [5, 2.5], [4.6, 15], [3.4, 16], [2.2, 50], [2.8, 53], [0, 55]]); return; }
  for (let i = 0; i < 4; i++) ring([[9 - i, i * 0.9], [9 - i, (i + 1) * 0.9], [8 - i, (i + 1) * 0.9]], [0.9, 1.08]);
  ring([[5, 3.6], [5, 4.6], [4.5, 5.2], [4.5, 13], [5.2, 13.8], [5.2, 14.8], [3.5, 15.6], [2.3, 49], [2.9, 49.8], [2.9, 51], [2, 51.4], [0, 51.4]], [1, 1.1, 0.9, 0.86, 1.08, 1.02, 0.97, 1.06, 1.02, 1, 1]);
  for (let s = 0; s < 4; s++) { const a = s * (Math.PI / 2), w = (x: number, y: number, o: number): V => [x * Math.cos(a) + (4.5 + o) * Math.sin(a), y, -x * Math.sin(a) + (4.5 + o) * Math.cos(a)];
    for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.36; m.at(1.1).beam(w(x, 5.6, 0.1), w(x + 0.2, 10.4, 0.1), 0.85, 0.5).beam(w(x + 0.2, 10.5, 0.15), w(x + 0.22, 11.6, 0.15), 0.55, 0.55).at(1).beam(w(x, 9, 0.35), w(x + 0.7, 7.6, 0.35), 0.25, 0.25); } } // those who walk round its foot
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = ((i + 1) / 8) * TAU, p = (t: number, y: number, r = 2.1): V => [r * Math.cos(t), y, r * Math.sin(t)]; m.at(1.1).beam(p(a, 52), p(b, 52), 0.9, 0.5, false).beam(p(a, 52), p(a, 55, 2.3), 0.45, 0.45); }
};
const snapped = (m: Model, rich: boolean) => { m.at(0.95).box(-8, 0, -8, 8, 1.8, 8, 'b').box(-4.6, 1.8, -4.6, 4.6, 14, 4.6, 'b').at(0.9); if (rich) m.box(-3.4, 14, -3.4, 3.4, 21, 3.4, 'bt').at(1).quad([-3.4, 24, 3.4], [3.4, 20, 3.4], [3.4, 22, -3.4], [-3.4, 25, -3.4]).quad([-3.4, 21, 3.4], [3.4, 21, 3.4], [3.4, 20, 3.4], [-3.4, 24, 3.4]).quad([-3.4, 21, -3.4], [-3.4, 21, 3.4], [-3.4, 24, 3.4], [-3.4, 25, -3.4]).quad([3.4, 21, -3.4], [-3.4, 21, -3.4], [-3.4, 25, -3.4], [3.4, 22, -3.4]); else m.box(-3.4, 14, -3.4, 3.4, 23, 3.4, 'b'); };

export const avharinParts: Forms = {
  einion: { size: [17, 36, 24], stretch: 1.4, ...both(einion) }, 'einion-broken': { size: [13, 12, 11], stretch: 1.4, ...both(shins) },
  'terrace-plinth': { size: [26, 15, 26], stretch: 1.3, fine: (m) => m.lathe([[13, 0], [13, 1.4], [11.6, 2.2], [10.8, 2.8], [10.6, 12], [11.4, 12.8], [12.2, 13.2], [12.2, 15], [0, 15]], 40, [1, 1.08, 0.9, 0.97, 0.85, 0.95, 1.06, 1]), plain: (m) => m.at(0.98).lathe([[13, 0], [10.8, 2.6], [10.7, 12.2], [12.2, 15], [0, 15]], 12) },
  'winter-tree': { size: [13, 20, 13], stretch: 1.5, ...both(bare) },
  'maredo-stone': { size: [18, 55, 18], stretch: 1.3, ...both(shaft) }, 'maredo-stone-broken': { size: [16, 25, 16], stretch: 1.3, ...both(snapped) },
};

const avharin: Building = {
  id: 'einion-avharin-statue', name: 'The Avharin Market', place: 'far-madding', ground: [330, 420], sign: null,
  says: [
    { what: 'A huge statue of Einion Avharin towers over the middle of this large square and points at the Caemlyn Gate.', basis: 'book', src: book(23) },
    { what: 'A row of trees divides the street beyond the square. They are bare, since the book comes here in winter.', basis: 'book', src: book(23) },
    { what: 'Sedan chairs and coaches pass. It is one of the three markets where strangers may trade. Bankers’ tall stone houses, inns, warehouses without windows and wagon yards surround all three.', basis: 'book', src: book(22, 23) },
    { what: 'No goods are on show.', basis: 'inferred', src: book(22), why: 'So it is in the Amhara, where everything is settled by word of mouth.' },
    { what: 'She is thirty-six feet high, in a robe, a cloak, a chain of office and a diadem, on a round base of fifteen feet.', basis: 'guess', why: 'The book says only that she is huge. Savion’s statue in the Amhara, on its round pedestal, is the model.' },
    { what: 'Steps and stone benches round her, and low walls to the square with lamps.', basis: 'guess', why: 'People who trade standing up want somewhere to sit.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, -46, { size: [326, 0.12, 324], seen: 0 }).put('strip', PAVING, 0, 0, 162, { size: [84, 0.1, 92], seen: 0, shade: 0.94 });
    const at = b.from(0, 0, -46); for (let i = 0; i < 3; i++) at.put('terrace', STONE, 0, 0, 0, { size: [48 - i * 7, 0.9 * (i + 1), 48 - i * 7], seen: 0, shade: GRAY * (1.1 + 0.08 * i) });
    at.put('terrace-plinth', MARBLE, 0, 2.7, 0, { seen: 0, shade: 0.95 });
    at.put('einion', MARBLE, 0, 17.7, 0, { seen: 0, turn: Math.PI }); // towards the gate, with the trees and the rest of the city behind her
    for (const [x, z, t] of [[-34, 0, Math.PI / 2], [34, 0, -Math.PI / 2], [-16, 36, 0], [16, 36, 0], [-16, -36, 0], [16, -36, 0]] as const) at.put('bench', STONE, x, 0, z, { turn: t, size: [7, undefined, undefined], shade: GRAY * 1.1 });
    for (let i = 0; i < 9; i++) { const z = 122 + i * 10.4; b.put('winter-tree', 'trunk', 0, 0.2, z, { turn: i * 1.9, size: [b.between(10.5, 14), b.between(17, 23), 12], seen: 0 }); b.put('block', STONE, 0, 0, z, { size: [3.6, 0.9, 3.6], seen: 2, shade: GRAY }); }
    for (const s of [-1, 1]) { b.put('block', STONE, s * 103, 0, 114, { size: [114, 3, 1.8], seen: 0, shade: GRAY * 0.96 }); b.from(s * 103, 0, 114.9).bays('band', STONE, 114, 2.5, { shade: GRAY * 1.14 }); b.put('block', STONE, s * 44, 0, 114, { size: [3.4, 7, 3.4], seen: 0, shade: GRAY * 1.05 }); lamp(b.from(s * 44, 0, 115.7), 0, 5); }
    for (const [x, z, t, k] of [[-60, 20, 0.5, 1], [-38, 64, -0.7, 1.15], [70, -10, 1.8, 1], [88, 70, 0.2, 1.15], [-96, -90, 2.4, 1], [24, -130, 0.1, 1.15], [20, 150, 0, 1]] as const) b.put('sedan-chair', 'wood', x, 0, z, { turn: t, shade: k });
  },
};

/** One countinghouse: a front of stone with columns over its door, and no window low enough to climb in by. */
function house(b: Raise, w: number, storeys: number, n: number) {
  const o: Hall = { w, deep: 52, h: storeys * 12, storeys, rise: 24, stepped: true }, walls = hall(b, o), mid = (n - 1) / 2;
  rows(walls.front, o, n, { skip: (floor, bay) => floor === 0 || (floor === 1 && Math.abs(bay - mid) < 1.1) }); rows(walls.front, o, 2, { wide: w * 0.76, skip: (floor) => floor !== 0 });
  const H = 17, porch = walls.front; for (const x of [-10.5, -3.9, 3.9, 10.5]) porch.put('column', MARBLE, x, 1.2, 6, { size: [4, H, 4], seen: 0, shade: 0.95 });
  porch.put('block', STONE, 0, 0, 4, { size: [29, 1.2, 9], seen: 0, shade: GRAY * 1.1 }).put('entablature', MARBLE, 0, 1.2 + H, 6, { size: [27, 3.6, 4.4], seen: 0, shade: 0.97 }).put('block', STONE, 0, 1.2 + H, 2.2, { size: [26.4, 3.5, 4.6], seen: 0, shade: GRAY }).put('steps-broad', STONE, 0, 0, 8.5, { shade: GRAY * 1.15, seen: 0 });
  for (const s of [-1, 1]) porch.put('bronze-leaf', GOLD, s * 2.45, 1.2, 0.5, { size: [4.9, 13, undefined], shade: 0.5, seen: 0, turn: s > 0 ? Math.PI : 0 }); for (const s of [-1, 1]) lamp(porch, s * 7.2, 7);
  backDoor(walls.back, w * 0.3); chimneys(b, o, [-0.42, 0.42]);
}
const counting: Building = {
  id: 'far-madding-countinghouses', name: 'Countinghouses on the Counsels’ Plaza', place: 'far-madding', ground: [290, 250], sign: null,
  says: [
    { what: 'The richest women of the city keep their countinghouses on the plaza, among monuments put up more than five hundred years ago, when this was the capital of Maredo. The plaza is round and paved with white stone.', basis: 'book', src: book(22, 24) },
    { what: 'They keep no shop, so there is no sign. Names are on brass by the door.', basis: 'guess', why: 'The book mentions neither.' },
    { what: 'Three houses, with columns before their doors after the Hall across the plaza, and bronze on the doors.', basis: 'guess', why: 'The book does not describe them. Money likes to look like government.' },
    { what: 'The monument is a tall square stone with a crown on top. People walk in procession round its foot, and nobody has cut a name on it.', basis: 'guess', why: 'None of the monuments is described. Maredo had a crown, and the city now has none.' },
    SAYS.stone, SAYS.blind, SAYS.windows,
  ],
  build(b) {
    b.put('strip', MARBLE, 0, 0, 76, { size: [286, 0.12, 94], seen: 0, shade: 0.82 });
    for (const [x, w, s, n] of [[-88, 74, 3, 7], [0, 82, 4, 7], [89, 76, 3, 7]] as const) { const at = b.from(x, 0, 2); house(at, w, s, n); at.walls(w, 52).front.put('box', GOLD, 9.4, 5.2, 0.5, { size: [1.8, 1.2, 0.3], seen: 2, shade: 0.9 }); }
    for (const s of [-1, 1]) yardWall(b, [s * 125.5, -24], [s * 125.5, -70], 11); yardWall(b, [-125, -70], [34, -70], 11); yardWall(b, [52, -70], [125, -70], 11); wagonGate(b.from(43, 0, -70, Math.PI)); yardWall(b, [-51, 2], [-41, 2], 11); yardWall(b, [41, 2], [51, 2], 11);
    b.put('strip', PAVING, 0, 0, -47, { size: [250, 0.1, 46], seen: 0 });
    b.put('maredo-stone', STONE, 0, 0, 84, { seen: 0, shade: GRAY * 1.15 }); for (const s of [-1, 1]) b.put('bench', STONE, s * 17, 0, 84, { turn: Math.PI / 2, size: [7, undefined, undefined], shade: GRAY * 1.1 });
    for (const [x, z, t, k] of [[-70, 66, 0.1, 1], [-94, 60, -0.1, 1.15], [72, 70, 0.3, 1], [20, 54, 1.5, 1.15]] as const) b.put('sedan-chair', 'wood', x, 0, z, { turn: t, shade: k });
  },
};
export const onTheSquares = [avharin, counting];
