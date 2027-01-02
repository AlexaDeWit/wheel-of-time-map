// Baerlon: the Stag and Lion, the Miners' Rest and two gates in the log wall, and the houses of its streets.
// Sizes are ours unless a line says otherwise. A span is 6 ft and a pace 3 ft.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, House, Plot, Raise, Say } from '../format';
import { book, chimneys, hang, house, SIZES, unsigned, type Main } from './inns';
import { BRICK, SLATE, SLATED, TILE } from './mats';
import { clad, lamp, line, SIDES, type Side, type Walls } from './shell';

const PLASTER: Mat = 'whitestone', COPPER: Mat = `wall|${Biome.Desert}`, /** Boards gone gray with age. */ OLD: Mat = `wood|${Biome.Ice}`, IRON = { mat: DARK, shade: 0.55 };
const spread = (n: number, wide: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * wide);

interface Hole { x: number; w: number; y: number; h: number }
/** A stone wall one can see through. Its outer face is at z = 0. */
function pierced(wall: Raise, long: number, high: number, holes: readonly Hole[], thick = 1.4) {
  let x = -long / 2;
  const box = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.05 && y1 - y0 > 0.05) wall.put('box', 'stone', (a + b) / 2, y0, -thick / 2, { size: [b - a, y1 - y0, thick], seen: 0, shade: 0.95 }); };
  for (const o of holes) { box(x, o.x - o.w / 2, 0, high); box(o.x - o.w / 2, o.x + o.w / 2, 0, o.y); box(o.x - o.w / 2, o.x + o.w / 2, o.y + o.h, high); x = o.x + o.w / 2; }
  box(x, long / 2, 0, high);
}

/** Stone below, timber and plaster above, under a tiled roof. Four floors. */
const F0 = 11, F = 10.6, HIGH = F0 + 3 * F;
function range(b: Raise, w: number, deep: number, skip: readonly Side[]): Walls {
  const m: Main = { w, deep, h: HIGH, storeys: 4, rise: deep * 0.52, body: PLASTER, roof: TILE, cover: 'tiles' }, s = house(b, m);
  b.put('box', 'stone', 0, 0, 0, { size: [w + 0.5, F0, deep + 0.5], seen: 0 });
  for (const k of SIDES) {
    if (skip.includes(k)) continue;
    const wide = k === 'front' || k === 'back' ? w : deep;
    s[k].bays('ashlar', 'stone', wide + 0.5, 0, { size: [undefined, F0, undefined], z: 0.25, seen: 0 }); s[k].bays('band', 'wood', wide + 1, F0 - 0.5, { z: 0.2, seen: 0, shade: 1.1 });
    for (let i = 0; i < 3; i++) s[k].bays('frame-wall', 'wood', wide, F0 + i * F, { size: [undefined, F, undefined], seen: 0 });
  }
  return s;
}

const stagAndLion: Building = {
  id: 'stag-and-lion', name: 'The Stag and Lion', place: 'baerlon', ground: [180, 244],
  sign: unsigned('A stag and a lion, both reared up, face to face.'),
  says: [
    { what: 'The inn is four storeys high and covers more than twice the ground of the Winespring Inn. At dusk most of its windows are lit.', basis: 'book', src: book('EotW', 13) },
    { what: 'Behind it is a stableyard with a huge stable, whose broad doors are arched. The kitchen has a way out to the yard, and open gates lead from the yard to a crowded street.', basis: 'book', src: book('EotW', 13, ['EotW', 15]) },
    { what: 'Lan brings the travellers in through the back fence, as high as a head. One length of it is a hidden gate, with its latch on the yard side. He lifts that with his dagger.', basis: 'book', src: book('EotW', 13) },
    { what: 'Rand sleeps at the back on the fourth floor, under the eaves, where one small window looks down on the yard.', basis: 'book', src: book('EotW', 14) },
    { what: 'The bath chamber has walls of stone and a tiled floor that falls to a drain. Twelve tall copper tubs make a ring, each with a stool. Iron cauldrons heat along one wall, and a fire burns across from them.', basis: 'book', src: book('EotW', 14) },
    { what: 'Much of the house is timber.', basis: 'inferred', src: book('EotW', 17, ['TGH', 24]), why: 'A wall in the hall is wooden, and the inn burns down on the night the travellers flee.' },
    { what: 'The ground floor is stone outside, with plaster between the timbers above it.', basis: 'guess', why: 'The outer walls are never described. Only the bath chamber is said to be stone.' },
    { what: 'The roof is tiled.', basis: 'inferred', src: book('EotW', 13), why: 'The whole town is roofed in slate and tile.' },
    { what: 'The bath chamber stands as a wing on the yard.', basis: 'guess', why: 'The book leads there through a hall, and does not say where it lies.' },
    { what: 'Its exact size, and where most of its doors, windows and chimneys stand.', basis: 'guess', why: 'The books place only a few of them.' },
  ],
  build(all) {
    const b = all.from(0, 0, 36), W = 108, D = 42, front = b.from(0, 0, 58), rear = b.from(0, 0, 58 - D), f = range(front, W, D, ['back']), r = range(rear, W, D, ['front']);
    const rows = (wall: Raise, n: number, wide: number, door: number, from = 0) => { for (let k = from; k < 4; k++) spread(n, wide).forEach((x, i) => { if (k || i !== door) wall.put('window', 'wood', x, (k ? F0 + (k - 1) * F : 0) + 3, k ? 0.35 : 0.55, { shade: b.between(0.95, 1.1) }); }); };
    rows(f.front, 9, 104, 4); for (const s of [f, r]) for (const k of ['left', 'right'] as const) rows(s[k], 3, 38, -1); rows(r.back, 9, 104, -1, 1);
    const door = f.front.from(0, 0, 0.3);
    door.put('portal', PLASTER, 0, 0.6, 0.1).put('door-arched', 'wood', 0, 0.6, 0.22).put('steps', 'stone', 0, -0.4, 0.3, { size: [6.6, 1.1, 2.9] }); for (const s of [-1, 1]) { lamp(door, s * 5, 6); for (const x of [24]) f.front.put('bench', 'wood', s * x, 0, 1.9); }
    hang(door, 8.8, 10.4, [['stag-rears', 'trunk', 1.2], ['stag-horns', 'sail', 1.1], ['lion-rears', 'metal', 1.1]], PLASTER);
    for (const [at, xs] of [[front, [-0.44, -0.15, 0.15, 0.44]], [rear, [-0.3, 0, 0.3]]] as const) chimneys(at, { w: W, deep: D, h: HIGH, storeys: 4, rise: D * 0.52, body: PLASTER, roof: TILE, cover: 'tiles' }, xs);
    rear.put('box', 'stone', 0, HIGH - 0.4, D / 2, { size: [W, 1, 2], seen: 0, shade: 0.7 }); // the gutter between the two roofs

    // The kitchen, low and hot, with its door on the yard.
    const KW = 40, KD = 30, kitchen = b.from(-33, 0, -20), km: Main = { w: KW, deep: KD, h: 12, storeys: 1, rise: 14, body: 'stone', skin: 'ashlar', roof: TILE, cover: 'tiles' }, k = house(kitchen, km);
    k.back.put('door', 'wood', 6, 0.3, 0.3).put('steps', 'stone', 6, -0.7, 0.4, { size: [5, 1, undefined] }); for (const x of [-5, -14, 14]) k.back.put('window', 'wood', x, 3.4, 0.3); for (const x of [-7, 7]) k.left.put('window', 'wood', x, 3.4, 0.3);
    chimneys(kitchen, km, [-0.25, 0.2]); k.back.put('firewood', 'wood', -13, 0, 0.6, { size: [9, 4, undefined] }); for (const [x, t] of [[12, 1], [14.6, 1.1], [17, 0.9]]) k.back.put('barrel', 'wood', x, 0, 2.2, { shade: t }); lamp(k.back, 2.4, 6);

    // The baths: real openings, and all that the book puts in the room.
    const BW = 38, BD = 32, BH = 12.5, bath = b.from(31, 0, -21), q = bath.walls(BW, BD);
    pierced(q.back, BW, BH, [{ x: -12, w: 5, y: 3.4, h: 6 }, { x: 0, w: 7, y: 0.3, h: 9.4 }, { x: 12, w: 5, y: 3.4, h: 6 }]); pierced(q.right, BD - 2.8, BH, [{ x: -8, w: 5, y: 3.4, h: 6 }, { x: 8, w: 5, y: 3.4, h: 6 }]); pierced(q.left, BD - 2.8, BH, [{ x: 0, w: 5, y: 3.4, h: 6 }]); pierced(q.front, BW, BH, []);
    for (const s of ['back', 'left', 'right'] as const) q[s].bays('cornice', 'stone', s === 'back' ? BW : BD, BH - 2, { seen: 0 });
    const roof = { w: BW, deep: BD, rise: 15, up: BH }; bath.roof('tiles', TILE, { ...roof, shade: 1.55 }).gables('stone', roof);
    bath.put('drain-floor', BRICK, 0, 0, 0, { size: [35.2, undefined, 29.2], seen: 0, shade: 1.1 });
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; bath.put('bath-tub', COPPER, 11.4 * Math.cos(a), 0.3, 1.5 + 8.6 * Math.sin(a), { size: [3.7, 3.7, 3.7], seen: 2, shade: 0.75 }).put('bath-stool', 'wood', 14.4 * Math.cos(a), 0.4, 1.5 + 11.4 * Math.sin(a), { seen: 2 }); }
    for (const z of [-9.5, -3, 3.5, 10]) bath.put('cauldron', DARK, 15.6, 0.5, z, { size: [3.4, undefined, 3.4], seen: 2, shade: 0.7 }).put('embers', 'glow', 15.6, 0.6, z, { size: [2.4, undefined, undefined], seen: 1 });
    bath.put('box', 'stone', -16.4, 0.4, 0, { size: [2, 6, 8], seen: 2, shade: 0.8 }).put('box', DARK, -15.3, 0.8, 0, { size: [0.3, 3.8, 5], seen: 2, shade: 0.3 }).put('embers', 'glow', -14.9, 0.7, 0, { size: [2.4, undefined, undefined], seen: 1 });
    chimneys(bath, { w: BW, deep: BD, h: BH, storeys: 1, rise: 15, body: 'stone', roof: TILE, cover: 'tiles' }, [-0.4, 0.38]);

    // The yard, its fence, and the length of it that is a gate, left a little open.
    b.put('yard', YARD, 0, 0, -68, { size: [172, 0.1, 76], seen: 0 }).put('yard', YARD, 0, 0, 82, { size: [150, 0.1, 8], seen: 0 }).put('yard', YARD, 71, 0, 20, { size: [30, 0.12, 120], seen: 0 });
    for (const [x, z, turn, n, long] of [[-77, -58, Math.PI / 2, 6, 72], [84, -64, -Math.PI / 2, 6, 60], [-65.5, -22, 0, 2, 23]]) b.from(x, 0, z, turn).bays('yard-fence', 'wood', long, 0, { seen: 0, size: [long / n, undefined, undefined] });
    b.from(84, 0, -28.5, -Math.PI / 2 - 0.55).put('yard-fence', 'wood', 0, 0, 0, { seen: 0, size: [10.5, undefined, undefined], shade: 1.05 }); b.from(84, 0, 7, -Math.PI / 2).bays('yard-fence', 'wood', 58, 0, { seen: 0 });
    // Coaches come round from the street.
    for (const x of [59.5, 83.5]) b.put('block', 'stone', x, 0, 64, { size: [2.4, 9, 2.4], seen: 0 }); b.put('box', 'wood', 71.5, 8.2, 64, { size: [22, 1, 1], seen: 0 });
    const sm: Main = { w: 132, deep: 40, h: 14, storeys: 1, rise: 21, body: 'wood', roof: TILE, cover: 'tiles' }, stable = b.from(-3, 0, -128), t = house(stable, sm);
    clad(t, sm, 'boards', 'wood', ['front', 'left', 'right']); stable.put('box', 'stone', 0, 0, 0, { size: [sm.w + 1, 2, sm.deep + 1], seen: 0, shade: 0.9 });
    for (const x of [-42, 0, 42]) { t.front.put('block', 'stone', x, 0, 0.2, { size: [15.5, 15.6, 1], seen: 0 }); t.front.from(x, 0, 0.7).put('coach-arch', 'stone', 0, 0, 0).put('coach-doors', 'wood', 0, 0, 0.1, { shade: 1.1 }); lamp(t.front, x + 9, 7); }
    for (const x of [-59, -25, -17, 17, 25, 59]) t.front.put('window-small', 'wood', x, 6.4, 0.3); for (const k2 of ['left', 'right'] as const) t[k2].put('barn-door', 'wood', 0, 14, 0.1, { size: [7.8, 7.5, undefined] });
    for (const x of [-21, 21]) t.front.put('trough', 'stone', x, 0, 6); t.front.put('haystack', 'roof|4', -58, 0, 10, { size: [12.4, 10.8, 12.4] }).put('hitchrail', 'wood', 62, 0, 9).put('yard-cart', 'wood', 56, 0, 30, { turn: 0.4 });
    b.put('well', 'stone', 4, 0, -70); k.back.put('laundry', 'sail', -24, 0, 22);
  },
};

/** A house of logs on a foot of stone. */
function logHouse(b: Raise, m: Main, sides: readonly Side[] = SIDES, low = 0): Walls {
  const s = house(b, m), rows = Math.max(1, Math.round((m.h - low) / 10)), one = (m.h - low) / rows;
  for (const k of sides) for (let r = 0; r < rows; r++) s[k].bays('log-wall', 'wood', k === 'front' || k === 'back' ? m.w : m.deep, low + r * one, { size: [undefined, one, undefined], seen: 0, shade: 1.35 });
  return s;
}
const minersRest: Building = {
  id: 'miners-rest', name: 'The Miners’ Rest', place: 'baerlon', ground: [84, 92],
  sign: unsigned('A pick and a hammer that lean on a full mug.'),
  says: [
    { what: 'A rough place in Baerlon. Min served at table there for a short while, until her aunts found out and put an end to it.', basis: 'book', src: book('LoC', 41) },
    { what: 'The roof is slate.', basis: 'inferred', src: book('EotW', 13), why: 'All the roofs of the town are slate and tile.' },
    { what: 'It is two floors of logs on stone, patched with boards, with one stout door.', basis: 'guess', why: 'Nothing of the house is told. The town has its wall of logs, and its miners are said to be rough.' },
    { what: 'An ore cart and a rack for picks by the door.', basis: 'guess', why: 'Those who drink here work the mines.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 8), m: Main = { w: 46, deep: 30, h: 20.4, storeys: 2, rise: 16, body: 'wood', roof: SLATE, cover: 'slates' }, s = logHouse(at, m);
    line(s, m, 'footing', 'stone', 0, SIDES, 2.4); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, 1]) at.put('log-ends', 'wood', x * 23, y * 10.2, z * 15, { size: [undefined, 10.2, undefined], seen: 4, shade: 1.1 });
    for (const x of [-16, 9, 18]) s.front.put('window', 'wood', x, 3.2, 0.78, { size: [5, undefined, undefined] }); for (const x of [-17, -5.5, 6, 17.5]) s.front.put('window', 'wood', x, 13, 0.78, { size: [5, 4.2, undefined] }); for (const x of [-14, 0, 14]) s.back.put('window', 'wood', x, 13, 0.78, { size: [5, 4.2, undefined] });
    for (const k of ['left', 'right'] as const) { s[k].put('window', 'wood', 4, 3.2, 0.78, { size: [5, undefined, undefined] }).put('window-small', 'wood', 0, 22, 0.1); }
    s.front.put('door', 'wood', -4, 0.8, 0.5, { size: [5, 7.6, undefined], shade: 0.9 }).put('steps', 'stone', -4, -0.3, 0.6, { size: [6, 1.1, undefined] }); s.back.put('door', 'wood', 8, 0.5, 0.5); lamp(s.front.from(0, 0, 0.35), -8.4, 6);
    hang(s.front.from(0, 0, 0.35), 1.6, 9.8, [['mug', 'trunk', 1.3], ['pick', 'wood', 1.5], ['pick-head', 'metal', 0.8]], 'sail'); chimneys(at, m, [-0.36, 0.3], false);
    b.put('yard', YARD, 0, 0, 30, { size: [66, 0.1, 18], seen: 0 }).put('yard', YARD, 0, 0, -24, { size: [60, 0.1, 30], seen: 0 });
    s.front.put('bench', 'wood', -14, 0, 2).put('barrel', 'wood', 12, 0, 2.2).put('barrel', 'wood', 14.6, 0, 2.5, { shade: 1.1 });
    const cart = b.from(28, 0, 30, 0.3); cart.put('box', 'wood', 0, 1.1, 0, { size: [6, 2.6, 3.8], shade: 0.9 }).put('rubble', 'stone', 0, 3.3, 0, { size: [5.6, 1.4, 3.6], shade: 0.8 }); for (const x of [-1.9, 1.9]) for (const z of [-2, 2]) cart.put('ore-wheel', 'wood', x, 0, z, { size: [3.4, 3.4, undefined] });
    
    for (const x of [-20.5, -19, -17.5]) s.front.from(x, 0, 1.4).put('box', 'wood', 0, 0, 0, { size: [0.25, 3.4, 0.25], seen: 1 }).put('box', IRON.mat, 0, 3.1, 0, { size: [0.3, 0.3, 2.2], seen: 1 });
    for (const [x, z, turn, long] of [[0, -40, 0, 64], [-32, -23, Math.PI / 2, 34], [32, -23, -Math.PI / 2, 34]]) b.from(x, 0, z, turn).bays('yard-fence', 'wood', long, 0, { seen: 0 }); b.put('firewood', 'wood', -16, 0, -10, { size: [9, 5, undefined], turn: Math.PI });
  },
};

const WALL: Say = { what: 'A wall of logs, almost twenty feet tall, runs round the town with wooden watchtowers along it.', basis: 'book', src: book('EotW', 13) };
/** The wall from x = a to b, its walk behind it towards -z, where the town is. */
function palisade(b: Raise, a: number, c: number, walk = true) { const at = b.from((a + c) / 2, 0, 0); at.bays('palisade', 'wood', c - a, 0, { seen: 0, shade: 1.45 }); if (walk) at.from(0, 0, 0, Math.PI).bays('wall-walk', 'wood', c - a, 0, { seen: 0 }); }
/** Two leaves in their frame, each opened outwards by an angle. */
function gates(b: Raise, [left, right]: readonly [number, number]) {
  b.put('log-gate', 'wood', 0, 0, 0, { seen: 0, shade: 1.05 });
  b.from(-8, 0, 0.5, left).put('log-leaf', 'wood', 0, 0, 0, { seen: 0, shade: 0.9 }).put('log-straps', IRON.mat, 0, 0, 0, { seen: 2, shade: IRON.shade });
  const r = b.from(8, 0, 0.5, Math.PI - right); r.put('log-leaf', 'wood', 0, 0, 0, { seen: 0, shade: 0.9 }); r.from(0, 0, 0).put('log-straps-back', IRON.mat, 0, 0, 0, { seen: 2, shade: IRON.shade });
}
const quietGate: Building = {
  id: 'baerlon-gate', name: 'The quiet gate of Baerlon', place: 'baerlon', ground: [150, 130],
  sign: null,
  says: [
    WALL,
    { what: 'The travellers come in by a gate that is hardly used. Its leaves are heavy timber with broad iron bands, and the right one creaks as it swings out.', basis: 'book', src: book('EotW', 13) },
    { what: 'A frayed rope hangs beside it and rings a bell inside. The gatekeeper looks down between the cut ends of two logs.', basis: 'book', src: book('EotW', 13) },
    { what: 'Behind it runs a narrow street between high board fences and tall warehouses without windows, their broad doors shut.', basis: 'book', src: book('EotW', 13) },
    { what: 'The walk behind the top of the wall, how wide the gate is, and where the towers stand.', basis: 'guess', why: 'The gatekeeper must stand on something to look over. The rest is not told.' },
    { what: 'The warehouses are of boards on a foot of stone.', basis: 'guess', why: 'Only their height and their blank walls are told.' },
  ],
  build(all) {
    const b = all.from(0, 0, 44); gates(b, [0, 0.5]);
    palisade(b, -74, -10); palisade(b, 10, 74); b.put('watchtower', 'wood', -48, 0, -9, { seen: 0 }).put('watchtower', 'wood', 58, 0, -9, { seen: 0 });
    b.put('bell-rope', 'sail', 11.6, 0, 0.6, { seen: 2 }).put('watch-bell', 'metal', 11.6, 12.2, -2, { shade: 0.8, seen: 2 }).put('box', 'wood', 11.6, 14.6, -1.6, { size: [0.4, 0.4, 2.6], seen: 2 });
    b.from(-17, 0, -6, 0).put('wall-stair', 'wood', 0, 0, 0, { seen: 2 });
    b.put('yard', YARD, 0, 0, 8, { size: [26, 0.1, 22], seen: 0 }).put('yard', YARD, 0, 0, -54, { size: [30, 0.1, 106], seen: 0 });
    for (const [x, z, w, d, side] of [[-42, -71, 52, 42, 1], [43, -57, 52, 42, -1]]) {
      const at = b.from(x, 0, z, (-side * Math.PI) / 2), m: Main = { w, deep: d, h: 24, storeys: 2, rise: 16, body: 'wood', skin: 'boards', roof: side > 0 ? SLATE : TILE, cover: side > 0 ? 'slates' : 'tiles' }, s = house(at, m);
      line(s, m, 'footing', 'stone', 0, SIDES, 2.6); s.front.put('barn-door', 'wood', 0, 0, 0.4, { size: [10.6, 9.6, undefined], shade: 0.85 }).put('hoist', 'wood', 0, 12.6, 0.2, { size: [5.4, undefined, undefined] });
      for (const e of [-17, 13]) s.front.put('barrel', 'wood', e, 0, 2.2); s.front.put('block', 'wood', 18, 0, 2.6, { size: [4, 3, 3], shade: 1.1 });
    }
    for (const [x, z, long] of [[-16, -28, 40], [17, -22, 26]]) for (const turn of [x < 0 ? -Math.PI / 2 : Math.PI / 2]) b.from(x, 0, z, turn).bays('yard-fence', 'wood', long, 0, { seen: 0, size: [undefined, 7.4, undefined] });
  },
};
const caemlynGate: Building = {
  id: 'baerlon-caemlyn-gate', name: 'The Caemlyn Gate of Baerlon', place: 'baerlon', ground: [150, 90],
  sign: null,
  says: [
    WALL,
    { what: 'A little square house of stone for the guard stands against the wall by the gate. Three sleepy Watchmen come out of it at night.', basis: 'book', src: book('EotW', 17) },
    { what: 'A big wheel lifts the thick bar from the gates, and a crank with a ratchet swings them outward without a sound.', basis: 'book', src: book('EotW', 17) },
    { what: 'The gates are shut from sunset to sunrise. Here they stand open.', basis: 'book', src: book('EotW', 13, ['EotW', 17]) },
    { what: 'It has the same leaves and straps as the quiet gate.', basis: 'inferred', src: book('EotW', 13), why: 'Only that gate is described.' },
    { what: 'How wide it is, its towers, and where the wheel and the crank stand.', basis: 'guess', why: 'The books give neither measures nor a plan.' },
  ],
  build(all) {
    const b = all.from(0, 0, 14); gates(b, [1.45, 1.45]);
    palisade(b, -74, -10); palisade(b, 10, 74); for (const x of [-19, 19]) b.put('watchtower', 'wood', x, 0, -9, { seen: 0 });
    const at = b.from(39, 0, -14), G = 17, g = at.walls(G, G), box = { w: G, deep: G, rise: 12, up: 11 }; at.put('body', 'stone', 0, 0, 0, { size: [G, 11, G], seen: 0 }).roof('slates-small', SLATE, { ...box, shade: SLATED }).gables('stone', box);
    for (const k of SIDES) { g[k].bays('ashlar', 'stone', G, 0, { size: [undefined, 11, undefined], seen: 0 }); if (k !== 'front') g[k].put('window-small', 'wood', k === 'back' ? 4.6 : 0, 4.6, 0.3); }
    g.back.put('door', 'wood', -2.6, 0.4, 0.3).put('steps', 'stone', -2.6, -0.6, 0.4, { size: [5, 1, undefined] }).put('bench', 'wood', 5, 0, 1.8, { size: [4.6, undefined, undefined] }); lamp(g.back, 1, 6); at.put('chimney-brick', 'stone', 5, 16, 0, { size: [undefined, 10, undefined] });
    for (let i = 0; i < 4; i++) g.left.put('box', 'wood', -6.5 + i * 0.6, 0, 0.8, { size: [0.16, 8, 0.16], seen: 1 }); // spears against the wall
    b.from(-11.6, 0, -4.2, Math.PI).put('bar-wheel', 'wood', 0, 0, 0, { seen: 2 }); b.from(12, 0, -4, Math.PI).put('winch', 'wood', 0, 0, 0, { seen: 2, shade: 0.95 });
    b.from(0, 0, -1.6).put('box', 'wood', -14.2, 6.4, 0, { size: [11, 1, 0.9], seen: 2, shade: 0.9 }); // the bar, drawn back
    b.put('yard', YARD, 0, 0, 12, { size: [40, 0.1, 34], seen: 0 }).put('yard', YARD, 12, 0, -30, { size: [96, 0.1, 56], seen: 0 });
    for (const x of [-52, -36]) b.put('barrel', 'wood', x, 0, -10); b.put('trough', 'stone', -46, 0, -28).put('hitchrail', 'wood', -34, 0, -28).put('strip', WATER, -46, 1.2, -28, { size: [4, 0.3, 1.4], seen: 1 });
  },
};
export const inBaerlon: Building[] = [stagAndLion, minersRest, quietGate, caemlynGate];

// Ordinary houses. No quarter has them, so only a town that names them gets them.
const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
function shell(b: Raise, p: Plot): Walls {
  const slate = p.roof === SLATE;
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).roof(slate ? 'slates' : 'tiles', p.roof, { ...p, up: p.h, as: 'roof', shade: slate ? SLATED : p.roof === TILE ? 1.55 : 1 }).gables(p.body, { ...p, up: p.h, as: 'roof' });
  return b.walls(p.w, p.deep);
}
/** Stone below and logs above, or stone all the way. A shop in front, or a door between windows. */
function townHouse(b: Raise, p: Plot) {
  const s = shell(b, p), free = open(p), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 10)), X = (i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.94, logs = p.body === 'wood', low = logs && p.storeys > 1 ? floor : 0;
  if (low) b.put('box', 'stone', 0, 0, 0, { size: [p.w, low, p.deep + 0.5] });
  for (const k of free) {
    const wide = k === 'front' || k === 'back' ? p.w : p.deep, out = low && (k === 'front' || k === 'back') ? 0.25 : 0;
    for (let f = 0; f < p.storeys; f++) { const stone = !logs || f * floor < low - 0.1; s[k].bays(stone ? 'ashlar' : 'log-wall', stone ? 'stone' : 'wood', wide, f * floor, { size: [undefined, floor, undefined], seen: 0, z: stone ? out : 0, shade: stone ? 1 : 1.35 }); }
    if (!low) s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 1.8, undefined], z: 0.1 });
  }
  const shop = p.storeys > 1 && b.rng() < 0.45, door = shop ? n - 1 : Math.floor(b.rng() * n), z = 0.5;
  if (shop) { const wide = Math.min(15, p.w - 9), x = -p.w / 2 + wide / 2 + 1.4; s.front.put('shopfront', 'wood', x, 0, z, { size: [wide, Math.min(8.8, floor - 0.6), undefined], shade: b.between(0.9, 1.2) }); if (b.rng() < 0.7) s.front.put('awning', 'sail', x, 0, z + 0.2, { size: [wide, Math.min(9.2, floor), undefined], shade: b.between(0.9, 1.1) }); }
  for (let f = 0; f < p.storeys; f++) for (let i = 0; i < n; i++) {
    const high = Math.min(4.8, floor - 4.6), y = f * floor + 3;
    if (!f && i === door) s.front.put('door', 'wood', shop ? p.w / 2 - 3.6 : X(i), 0.5, z, { size: [4.3, 7.2, undefined], shade: b.between(0.85, 1.25) });
    else if (f || !shop) s.front.put('window', 'wood', X(i), y, f && logs ? 0.78 : z, { size: [5.4, high, undefined] });
    if (i % 2 === f % 2) s.back.put('window', 'wood', X(i), y, f && logs ? 0.78 : z, { size: [5.2, high, undefined] });
  }
  s.back.put('door', 'wood', X(n - 1), 0.3, z, { size: [4, 7.2, undefined] });
  for (const k of free.slice(2)) s[k].put('window-small', 'wood', 0, p.h + p.rise * 0.2, 0.05);
  if (b.rng() < 0.4) s.front.put('barrel', 'wood', p.w / 2 - 7.4, 0, 2.2); if (b.rng() < 0.4) s.back.put('firewood', 'wood', 0, 0, 0.7, { size: [7, 4, undefined] });
  b.put('chimney-brick', 'stone', (b.rng() < 0.5 ? -0.34 : 0.34) * p.w, p.h + p.rise * 0.62, 0, { size: [undefined, p.rise * 0.38 + 5.5, undefined] });
}
/** Weathered boards, here and there with old whitewash on them, and shutters that no longer open. */
function drab(b: Raise, p: Plot) {
  const s = shell(b, p), free = open(p), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9)), X = (i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.94, door = Math.floor(b.rng() * n), pale = p.body === PLASTER;
  for (const k of free) { const wide = k === 'front' || k === 'back' ? p.w : p.deep; for (let f = 0; f < p.storeys; f++) s[k].bays('boards', p.body, wide, f * floor, { size: [undefined, floor, undefined], seen: 0, shade: pale ? 0.86 : 0.8 }); if (pale) s[k].put('peel', OLD, b.between(-0.2, 0.2) * wide, b.between(0, 2), 0.35, { shade: 0.9 }); }
  for (let f = 0; f < p.storeys; f++) for (let i = 0; i < n; i++) {
    const y = f * floor + Math.min(3, floor * 0.3), size = [4.4, Math.min(4.6, floor * 0.45), undefined] as const;
    if (!f && i === door) s.front.put('door', OLD, X(i), 0.3, 0.3, { size: [4, Math.min(7, floor - 1), undefined], shade: 0.75 }); else if (b.rng() < 0.9) s.front.put('shut-window', OLD, X(i), y, 0.3, { size, shade: b.between(0.65, 0.85) });
    if (i % 2 === 0) s.back.put('shut-window', OLD, X(i), y, 0.3, { size, shade: 0.75 });
  }
  s.back.put('door', OLD, X(n - 1), 0.3, 0.3, { size: [4, Math.min(7, floor - 1), undefined], shade: 0.7 });
  b.put('chimney-brick', BRICK, (door > n / 2 ? -0.34 : 0.34) * p.w, p.h + p.rise * 0.62, 0, { size: [undefined, p.rise * 0.38 + 5, undefined], shade: 0.8 });
  if (b.rng() < 0.4) s.back.put('barrel', 'wood', 0, 0, 2, { shade: 0.8 });
}
const TOWN: Say[] = [
  { what: 'Every roof is slate or tile. None is thatch.', basis: 'book', src: book('EotW', 13, ['EotW', 15]) },
  { what: 'There are shops in every street, with their goods on tables under awnings. Most of the broad streets are paved with flagstones. Others are mud after rain, and narrow lanes wind between them.', basis: 'book', src: book('EotW', 15) },
  { what: 'Windows have shutters that are closed at night, and hundreds of chimneys smoke. Few houses are much bigger than those of Emond’s Field.', basis: 'book', src: book('EotW', 13, ['EotW', 15], ['EotW', 17]) },
  { what: 'The houses are logs over a stone ground floor, or stone to the roof.', basis: 'guess', why: 'The walls are never told. The town is ringed with logs and lives by its mines, so it has both.' },
  { what: 'One to three storeys, and where the doors, windows and woodpiles are.', basis: 'guess', why: 'The book does not count the floors.' },
];
const DRAB: Say[] = [
  { what: 'The houses are dull and wooden, and packed close, with slim passages between them. Some were once whitewashed, but that has faded, and the boards are worn by the weather.', basis: 'book', src: book('EotW', 32) },
  { what: 'The shutters are heavy and have been closed for years. Rust has locked their hinges.', basis: 'book', src: book('EotW', 32) },
  { what: 'The roofs are slate and tile, over one storey or two.', basis: 'guess', why: 'The book does not say. Baerlon has such roofs, but villages on the same road are thatched.' },
];
export const northHouses: House[] = [
  { id: 'baerlon-house', name: 'House in Baerlon', weight: 4, quarter: [], bodies: ['wood', 'wood', 'stone'], roofs: [SLATE, TILE], w: [24, 40], deep: [24, 32], storeys: [2, 2], pitch: [0.5, 0.6], says: TOWN, build: townHouse },
  { id: 'baerlon-tall-house', name: 'Tall house in Baerlon', weight: 1, quarter: [], bodies: ['wood', 'wood', 'stone'], roofs: [SLATE, TILE], w: [24, 40], deep: [24, 32], storeys: [3, 3], pitch: [0.5, 0.6], says: TOWN, build: townHouse },
  { id: 'baerlon-cabin', name: 'Small house in Baerlon', weight: 4, quarter: [], bodies: ['wood'], roofs: [SLATE, TILE], w: [22, 34], deep: [20, 26], storeys: [1, 1], pitch: [0.52, 0.64], says: TOWN, build: townHouse },
  { id: 'four-kings-house', name: 'House in Four Kings', weight: 5, quarter: [], bodies: [OLD, OLD, PLASTER], roofs: [SLATE, TILE], w: [20, 32], deep: [20, 28], storeys: [1, 2], pitch: [0.5, 0.62], says: DRAB, build: drab },
];
