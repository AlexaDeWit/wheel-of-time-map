// The palaces on the Heights beside Aleis Barsalla's, one larger and one smaller. Winter's Heart says that there are such
// palaces in a row on either side of hers, and how each is walled. The houses themselves are ours: the city's gray stone and
// slate, with the white marble that its First Counsel builds in kept for columns.
import type { Building, Raise, Say } from '../format';
import { barn, book, chimneys, entry, GRAY, hall, lamp, MARBLE, PAVING, rows, SAYS, STONE, wagonGate, type Hall } from './build';

const ROW: Say[] = [
  { what: 'Palaces larger and smaller than the First Counsel’s run along the Heights on both sides of hers. Each has a high wall, except where the ground drops to the water in a sheer bluff.', basis: 'book', src: book(25) },
  SAYS.stone,
  { what: 'White marble for the columns alone.', basis: 'inferred', src: book(24, 25), why: 'The Hall and the Barsalla palace are white all over. A family of less weight would show as much of it as it could pay for.' },
];
/** A high garden wall of large stones, from a to b. It has a coping on top, and stones on its `faces`: 0 is the outer one. */
function high(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], faces: readonly number[]) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', STONE, 0, 0, 0, { size: [long, 14, 1.6], seen: 0, shade: GRAY * 0.96 }).put('box', STONE, 0, 14, 0, { size: [long, 0.8, 2.6], seen: 3, shade: GRAY * 1.1 });
  for (const turn of faces) at.from(0, 0, 0, turn).bays('ashlar-high', STONE, long, 0, { size: [undefined, 14, undefined], z: 0.8, shade: GRAY * 0.96 });
}
/** The wall on three sides with its gate for carriages, and a low parapet over the bluff. Front at `f`, the bluff at `-f`. */
function grounds(b: Raise, x: number, f: number, gate: number) {
  b.put('strip', PAVING, 0, 0, 0, { size: [2 * x, 0.1, 2 * f], seen: 0 });
  for (const s of [-1, 1]) high(b, [s * x, f], [s * x, -f], []); // plain: the next palace is only a few feet beyond
  high(b, [-x, f], [gate - 8.6, f], [0]); high(b, [gate + 8.6, f], [x, f], [0]); wagonGate(b.from(gate, 0, f));
  b.put('block', STONE, 0, 0, -f + 1, { size: [2 * x - 2, 2.6, 1.4], seen: 0, shade: GRAY }).put('box', STONE, 0, 2.6, -f + 1, { size: [2 * x - 2, 0.5, 2], seen: 3, shade: GRAY * 1.15 });
}
/** Columns along a front, with a beam over them. */
function walk(front: Raise, wide: number, n: number, high: number, out = 7) {
  front.put('block', STONE, 0, 0, out / 2, { size: [wide + 5, 1.2, out + 4], seen: 0, shade: GRAY * 1.15 });
  for (let i = 0; i < n; i++) front.put('column', MARBLE, (i / (n - 1) - 0.5) * wide, 1.2, out, { size: [4.4, high, 4.4], seen: 0, shade: 0.97 });
  front.bays('entablature', MARBLE, wide + 5, 1.2 + high, { z: out, size: [undefined, 3.6, 4.6], seen: 0, shade: 0.97 });
  front.put('block', STONE, 0, 1.2 + high, out / 2 - 1, { size: [wide + 4, 3.4, out], seen: 0, shade: GRAY });
}

const great: Building = {
  id: 'great-palace-far-madding', name: 'A great palace on the Heights', place: 'far-madding', ground: [300, 236], sign: null,
  says: [...ROW, { what: 'Two wings hold a court open to the city, with a walk of columns along the house between them. The stable keeps to a corner by the front wall.', basis: 'guess', why: 'Nobody in the book looks over its wall. The First Counsel’s stable has a corner like that.' }, SAYS.windows],
  build(b) {
    grounds(b, 142, 109, 0);
    const main: Hall = { w: 146, deep: 44, h: 48, storeys: 3, rise: 21 }, at = b.from(0, 0, -66), walls = hall(at, main);
    rows(walls.front, main, 9, { skip: (floor) => floor === 0, pairs: (floor) => floor === 1 }); rows(walls.back, main, 7, { skip: (floor) => floor === 0, pairs: (floor) => floor === 1 });
    for (let i = -3; i <= 3; i++) walls.back.put('glazed-doors', MARBLE, i * 20.6, 0, 0.1); // towards the water
    entry(walls.front, 0, { foot: 1.2, high: 1.25, tone: 1.2 }); walk(walls.front, 128, 11, 15.6); chimneys(at, main, [-0.4, -0.14, 0.14, 0.4], 1.15);
    for (const s of [-1, 1]) {
      const wing: Hall = { w: 62, deep: 36, h: 23.5, storeys: 2, rise: 17, stepped: true }, side = b.from(s * 92, 0, -12, s * -Math.PI / 2), own = hall(side, wing);
      rows(own.front, wing, 4, { skip: (floor, bay) => floor === 0 && (bay === 1 || bay === 2) }); entry(own.front, 0, { foot: 0.6 }); chimneys(side, wing, [-0.42, 0.42]);
      lamp(walls.front, s * 6.4, 7, 1);
      b.put('bench', STONE, s * 40, 0, 20, { turn: s * Math.PI / 2, size: [7, undefined, undefined], shade: GRAY * 1.1 });
    }
    const o = { w: 56, deep: 24, h: 11, rise: 11, doors: [-0.25, 0.25] }, st = b.from(-142 + 30, 0, 109 - 14, Math.PI); barn(st, o); chimneys(st, { ...o, storeys: 1 }, [0.4]);
    for (const [x, z, t, k] of [[22, 46, 0.3, 1], [-18, -24, 1.4, 1.15], [60, 88, 0, 1]] as const) b.put('sedan-chair', 'wood', x, 0, z, { turn: t, shade: k });
  },
};
const small: Building = {
  id: 'small-palace-far-madding', name: 'A small palace on the Heights', place: 'far-madding', ground: [190, 236], sign: null,
  says: [...ROW, { what: 'One square house of three floors behind a porch of six columns, with a winter-bare tree on each side of the court.', basis: 'guess', why: 'Small beside its neighbours and large anywhere else. The book gives no more than its size against theirs.' }, SAYS.windows],
  build(b) {
    grounds(b, 87, 109, 38);
    const o: Hall = { w: 104, deep: 46, h: 40, storeys: 3, rise: 20 }, at = b.from(0, 0, -54), walls = hall(at, o);
    rows(walls.front, o, 9, { skip: (floor, bay) => floor === 0 && Math.abs(bay - 4) < 1.1, pairs: (floor) => floor === 1 }); rows(walls.back, o, 7, { skip: (floor) => floor === 0, pairs: (floor) => floor === 1 }); for (const i of [-1, 0, 1]) walls.back.put('glazed-doors', MARBLE, i * 29.4, 0, 0.1);
    entry(walls.front, 0, { foot: 1.2, high: 1.2, tone: 1.2 });
    walk(walls.front, 50, 6, 24, 9); chimneys(at, o, [-0.42, 0.42], 1.15); for (const s of [-1, 1]) { lamp(walls.front, s * 6.4, 7, 1); b.put('winter-tree', 'trunk', s * 52, 0, 36, { turn: s, size: [14, 24, 13], seen: 0 }); }
    const shed = { w: 46, deep: 22, h: 10.5, rise: 10, doors: [-0.2, 0.25] }, st = b.from(-87 + 25, 0, 109 - 13, Math.PI); barn(st, shed); chimneys(st, { ...shed, storeys: 1 }, [0.4]);
    b.put('sedan-chair', 'wood', 20, 0, 14, { turn: 0.2 });
  },
};
export const palaces = [great, small];
