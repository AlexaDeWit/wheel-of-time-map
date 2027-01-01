// What the inns left out: the Shilene Gate in the broken outer wall of Lugard, and the mayor's house in Hinderstap.
import { lamp } from '../andor/shell';
import type { Building, Forms, Raise } from '../format';
import { arched, type Arch } from '../andor/arch';
import { book, chimneys, house, rows, SIZES, spot, stable, wagon, yardWall, type Main } from './build';
import { DEEP, GRAY, GROUND, LANE, LEAFY, STONE, TAN } from './stuffs';

const GATE: Arch = { W: 46, H: 46, D: 20, R: 11, RISE: 11, SPRING: 12, ring: 3, deep: 0.55 };
export const gateParts: Forms = { 'lugard-arch': { size: [46, 46, 22], stretch: 1.2, fine: (m) => arched(m, 13, true, GATE), plain: (m) => arched(m, 6, false, GATE) } };

const WALL = 42, THICK = 11;
/** A stretch of the wall that still stands, with teeth missing from its battlements. */
function sound(b: Raise, a: number, c: number) {
  const long = c - a, at = b.from((a + c) / 2, 0, 0), w = at.walls(long, THICK);
  at.put('block', STONE, 0, 0, 0, { size: [long, WALL, THICK], seen: 0, shade: GRAY * 0.95 });
  for (const f of [w.front, w.back]) { f.bays('ashlar-great', STONE, long, 0, { size: [undefined, WALL, undefined], seen: 0, shade: GRAY }); const n = Math.round(long / 24); for (let i = 0; i < n; i++) if (b.rng() < 0.45) f.put('creeper', 'leaf', ((i + b.rng()) / n - 0.5) * long * 0.94, 0, 0.3, { size: [b.between(7, 12), b.between(8, 16), undefined], shade: 0.85 }); }
  const n = Math.max(1, Math.round(long / 25)), one = long / n;
  for (let i = 0; i < n; i++) if (b.rng() < 0.68) at.put('battlement', STONE, (i + 0.5) * one - long / 2, WALL, THICK / 2 - 1.3, { size: [one, undefined, undefined], seen: 0, shade: GRAY }); else at.put('rubble', STONE, (i + 0.5) * one - long / 2, 0, THICK / 2 + 5, { size: [b.between(8, 13), b.between(1.5, 2.6), 7], turn: b.between(0, 6), seen: 3, shade: GRAY * 0.95 });
}
/** Where it has come down: ragged steps to a heap no higher than a fence, and up again. Each step is ten feet. */
function breach(b: Raise, a: number, highs: readonly number[]) {
  highs.forEach((h, i) => {
    const at = b.from(a + 5 + i * 10, 0, 0);
    if (h > 9) for (const s of [-1, 1]) at.from(0, 0, s * 2.9, s > 0 ? 0 : Math.PI).put('feud-wall', STONE, 0, 0, 0, { size: [10, h * b.between(0.9, 1.04), 6.2], seen: 0, shade: GRAY * 0.95 });
    else at.put('rubble', STONE, 0, 0, 0, { size: [13, h, 15], turn: b.between(0, 3), seen: 0, shade: GRAY * 0.95 });
    if (h < 30) for (const s of [-1, 1]) at.put('rubble', STONE, b.between(-2, 2), 0, s * b.between(8, 13), { size: [b.between(9, 15), b.between(1.8, 4.4), b.between(8, 12)], turn: b.between(0, 6), seen: 0, shade: GRAY * b.between(0.8, 1.05) });
    if (h < 9) at.put('creeper', 'leaf', 0, -2, 8, { size: [10, 6, undefined], shade: 0.9, seen: 3 });
  });
}
const shilene: Building = {
  id: 'shilene-gate', name: 'The Shilene Gate', place: 'lugard', ground: [400, 150], sign: null,
  says: [
    { what: 'One of the gates in the tall gray outer walls of Lugard. Siuan, Leane, Min and Logain ride in by it.', basis: 'book', src: book('TFoH', 11) },
    { what: 'The walls are in poor repair. In two places near the gate so much stone has come down that the wall is hardly higher than a good fence.', basis: 'book', src: book('TFoH', 11) },
    { what: 'Long trains of merchants’ wagons come and go under clouds of dust.', basis: 'book', src: book('TFoH', 11) },
    { what: 'The gate has no doors left, and the tower on one side has lost its top.', basis: 'guess', why: 'A city that leaves its wall open in two places has no use for gates, and its lords spend their stone on walls against each other. The book does not describe the gate itself.' },
    { what: 'The wall is forty-two feet high. The arch is twenty-two feet wide and as high.', basis: 'guess', why: 'The book says only that the walls are tall. Two wagons can pass each other in the gate.' },
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 0, { size: [30, 0.1, 148], seen: 0 }).put('yard', GROUND, 0, 0, 46, { size: [150, 0.08, 52], seen: 0 }).put('yard', GROUND, 0, 0, -48, { size: [120, 0.08, 46], seen: 0 });
    b.put('lugard-arch', STONE, 0, 0, 0, { seen: 0, shade: GRAY }).from(0, 46, GATE.D / 2 - 1.3).bays('battlement', STONE, 30, 0, { seen: 0, shade: GRAY });
    b.put('drum', STONE, -31, 0, 1, { size: [30, 60, 30], seen: 0, shade: GRAY }).put('drum-top', STONE, -31, 56, 1, { size: [35, undefined, 35], seen: 0, shade: GRAY });
    b.put('drum', STONE, 31, 0, 1, { size: [30, 34, 30], seen: 0, shade: GRAY }).put('broken-drum', STONE, 31, 31, 1, { size: [30, 17, 30], turn: 2.2, seen: 0, shade: GRAY }); // it has come down to here
    for (const [a, y] of [[1.2, 18], [1.9, 32], [1.5, 46]]) b.from(-31 + 13.4 * Math.cos(a), 0, 1 + 13.4 * Math.sin(a), a - Math.PI / 2).put('arrowslit', STONE, 0, y, 0.15, { shade: GRAY });
    for (const [x, z] of [[43, 22], [30, 24], [50, 12]]) b.put('rubble', STONE, x, 0, z, { size: [13, 4, 10], turn: x, seen: 0, shade: GRAY * 0.95 });
    sound(b, -198, -140); breach(b, -140, [34, 25, 12, 6, 7, 16, 30]); sound(b, -70, -40); sound(b, 40, 88); breach(b, 88, [28, 14, 6.5, 5.5, 7, 21, 33]); sound(b, 158, 198);
    for (const s of [-1, 1]) lamp(b.from(0, 0, GATE.D / 2 + 0.9), s * 15, 8);
    wagon(b, -6, 34, -Math.PI / 2, true); wagon(b, -6, 64, -Math.PI / 2 + 0.05, true); wagon(b, 6.4, -34, Math.PI / 2, true); wagon(b, -46, 48, 0.3, false);
  },
};

const mayor: Building = {
  id: 'barldens-manor', name: 'Mayor Barlden’s manor', place: 'hinderstap', ground: [130, 130], sign: null,
  says: [
    { what: 'The mayor’s home. The book calls it a manor, though its sitting room is neat and simple, with a carpet and curtains of soft pale green and panels of light tan wood.', basis: 'book', src: book('TGS', 28) },
    { what: 'The sitting room has a door to the street on one side, and a window in the eastern wall across from it. So the house faces west.', basis: 'inferred', src: book('TGS', 28), why: 'Mat leans on the wall by the street door, and the mayor stands at that window opposite him.' },
    { what: 'The mayor’s wife brings tea and honey from a kitchen close by.', basis: 'book', src: book('TGS', 28) },
    { what: 'Walls of deep gray stone, a peaked tan roof and a large chimney.', basis: 'inferred', src: book('TGS', 27), why: 'So are the houses of Hinderstap. Nothing is said of the outside of this one.' },
    { what: 'Two storeys, a lower wing for the kitchen, shutters of pale green, and a walled garden.', basis: 'guess', why: 'More than a house and less than a lord’s seat. The green follows the curtains.' },
    { what: 'A goat shed, with cheeses to sell.', basis: 'inferred', src: book('TGS', 27), why: 'The town lives by its goats’ cheese and its mutton.' },
    SIZES,
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 53, { size: [128, 0.1, 22], seen: 0 }).put('yard', GROUND, 12, 0, -24, { size: [84, 0.1, 52], seen: 0 });
    const at = b.from(-8, 0, 16), m: Main = { w: 56, deep: 30, h: 20, storeys: 2, rise: 23, roof: TAN, body: STONE, gray: DEEP, steep: true }, w = house(at, m), pale = { shade: 1.45 };
    rows(w, m, 'front', 5, LEAFY, pale.shade, [2]); rows(w, m, 'back', 5, LEAFY, pale.shade, [3]); for (const k of ['left', 'right'] as const) w[k].put('window', LEAFY, 0, 13.2, 0.3, { size: [5.6, 4.7, undefined], ...pale }).put('window-small', 'wood', 0, 27, 0.3);
    for (const k of ['front', 'back'] as const) w[k].bays('band', STONE, m.w + 0.6, 9.7, { shade: DEEP * 1.25 });
    w.front.put('door', LEAFY, 0, 0.9, 0.4, { size: [5.2, 8.2, undefined], shade: 1.3 }).put('steps', STONE, 0, -0.2, 0.3, { size: [6.5, 1.2, undefined], shade: DEEP * 1.3 }); lamp(w.front, 4.4, 5.8);
    w.back.put('door', 'wood', spot(m.w, 5, 3), 0.4, 0.4); for (const s of [-1, 1]) w.front.put('bench', 'wood', s * 14, 0, 1.9);
    at.put('chimney-great', STONE, -16, m.h + 12, 0, { size: [6.4, 19, 4.6], turn: Math.PI / 2, shade: DEEP * 1.08, seen: 0 }); chimneys(at, m, [0.38]);
    // The kitchen: a wing on one floor, with its own hearth.
    const wing = b.from(33, 0, 11), M: Main = { w: 28, deep: 23, h: 10, storeys: 1, rise: 17.5, roof: TAN, body: STONE, gray: DEEP * 1.06, steep: true }, k = house(wing, M);
    for (const x of [-7.5, 6]) k.front.put('window', LEAFY, x, 3, 0.3, { size: [5.4, 4.6, undefined], ...pale }); k.back.put('door', 'wood', 4, 0.4, 0.4).put('firewood', 'wood', -7, 0, 0.7, { size: [8, 4.4, undefined] }); k.right.put('window', LEAFY, 0, 3, 0.3, { size: [5.4, 4.6, undefined], ...pale }); chimneys(wing, M, [0.34]);
    // The garden before it, and the yard behind.
    yardWall(b, [-60, 40], [-14, 40], 4.3 + 2.4); yardWall(b, [-2, 40], [60, 40], 6.7); yardWall(b, [-60, 40], [-60, -58], 6.7); yardWall(b, [60, 40], [60, -58], 6.7); yardWall(b, [-60, -58], [60, -58], 6.7);
    for (const x of [-13.4, -2.6]) b.put('block', STONE, x, 0, 40, { size: [2.4, 8.4, 2.4], seen: 0, shade: DEEP * 1.2 });
    b.put('strip', GROUND, -8, 0, 36, { size: [5, 0.14, 9], seen: 0 }); for (const [x, t] of [[-44, 15], [44, 13], [-50, 12]]) b.put('trunk', 'trunk', x, 0, 32 - t * 0.2, { size: [1.1, t * 0.5, 1.1], seen: 4 }).put('crown', 'leaf', x, t * 0.28, 32 - t * 0.2, { size: [t * 0.9, t * 0.8, t * 0.9], seen: 0 });
    stable(b.from(-14, 0, -44), { w: 60, deep: 20, rise: 15.4, roof: TAN, body: STONE, gray: DEEP, steep: true }, [0]);
    b.put('well', STONE, 30, 0, -18, { shade: DEEP * 1.3 }).put('trough', STONE, -14, 0, -26, { shade: DEEP * 1.3 }).put('table', 'wood', 34, 0, -42); for (let i = 0; i < 5; i++) b.from(20 + i * 8, 0, -32).put('fence', 'wood', 0, 0, 0);
    for (const x of [20, 22.6, 24.4]) b.put('barrel', 'wood', x, 0, -50);
  },
};
export const moreOfMurandy = [shilene, mayor];
