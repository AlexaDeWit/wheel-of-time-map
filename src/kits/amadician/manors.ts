// Lords' houses of carved wood on old stone, and the merchant's house in Amador that copies them.
import { PAVING } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { BLUE, DARK, GREEN, GREEN_TILE, RED, SLATE, TILE, YELLOW } from './mats';
import { balcony, book, CARVED, foundation, house, SIZES, stable, stoneFence, timber, YARD, type Main, type Paint, type Side } from './shell';

const LAW = { what: 'The king’s law asks lords to build in wood, so that no rebel can hold a house against the king. Once it was all stone.', basis: 'book', src: book('TFoH', 13) } as const;
const CARVING = { what: 'What the carving looks like.', basis: 'guess', why: 'The books say that columns and balconies are ornate, and not what is carved there.' } as const;
const PLAIN: Paint = { body: 'wood', trim: 'wood', rail: 'wood', roof: TILE, light: CARVED };

const merchant: Building = {
  id: 'amadician-merchant-house', name: 'Jorin Arene’s house', place: 'amador', ground: [180, 210], sign: null,
  says: [
    { what: 'The large wooden house has elaborate balconies, red tiles and a colonnade of carved columns. It copies a lord’s manor, but the stone base under it is at most ten feet high.', basis: 'book', src: book('TFoH', 18) },
    { what: 'A ramp slants along the base up to front doors carved with vines, because lords have ramps.', basis: 'book', src: book('TFoH', 18) },
    { what: 'Elaborate iron gates stand in a fence of gray stone. Behind it the bushes are clipped into cubes and balls, and a single one into a leaping horse.', basis: 'book', src: book('TFoH', 18) },
    { what: 'It has an upper floor, with a withdrawing room at the front.', basis: 'book', src: book('TFoH', 18) },
    { what: 'It has no more than two storeys, and a stable behind.', basis: 'guess', why: 'A groom takes the horses. Neither the stable nor the number of floors is told.' },
    CARVING, SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, -6), base = foundation(at, 92, 62, 10), up = at.from(0, 10, -4);
    const w = timber(up, { w: 74, deep: 40, h: 25, storeys: 2, rise: 22, paint: PLAIN, out: ['front', 'left', 'right'], columns: ['front', 'left', 'right'], skip: (k, f, x) => k === 'front' && !f && Math.abs(x) < 5 });
    w.front.put('door-vines', 'wood', 0, 0, 0.3, { seen: 0, shade: 1.2 }); w.back.put('door', 'wood', -13, 0, 0.3);
    for (const x of [-27, 27]) up.put('chimney-stack', 'stone', x, 25 + 13, 0, { size: [undefined, 16, undefined], turn: Math.PI / 2, seen: 0 });
    base.front.put('ramp', 'stone', -26, 0, 0.3, { size: [40, 10, undefined], seen: 0 }).put('block', 'stone', 0, 0, 4.2, { size: [12, 10, 8.4], seen: 0 }).put('block', 'stone', 0, 10, 7.8, { size: [12, 3.2, 1.1], seen: 0 }).put('block', 'stone', 5.5, 10, 4, { size: [1.1, 3.2, 8], seen: 0 });
    base.back.put('wall-stair', 'stone', 20, 0, 0.2, { size: [14, 10, undefined] });
    // The garden.
    const G = 84, S = -98, N = 98;
    stoneFence(b, [-G, N], [-9, N], 7); stoneFence(b, [9, N], [G, N], 7); stoneFence(b, [-G, S], [-G, N], 7); stoneFence(b, [G, S], [G, N], 7); stoneFence(b, [-G, S], [G, S], 7);
    for (const x of [-8.6, 8.6]) b.put('block', 'stone', x, 0, N, { size: [3, 11, 3], seen: 0, shade: 1.05 }).put('box', 'stone', x, 10.8, N, { size: [3.8, 1.1, 3.8], seen: 0, shade: 1.1 });
    b.put('iron-gates', DARK, 0, 0, N, { size: [14.2, undefined, undefined], seen: 0 });
    b.put('strip', YARD, 0, 0, 72, { size: [12, 0.12, 50], seen: 0 }).put('strip', YARD, -28, 0, 48, { size: [70, 0.12, 14], seen: 0 });
    for (const x of [-70, -52, -34, -17, 17, 34, 52, 70]) for (const z of [64, 83]) { const cube = (Math.round(x / 17) + z) % 2 === 0; if (x === 34 && z === 83) continue; b.put(cube ? 'clipped-cube' : 'clipped-ball', 'leaf', x, 0, z, { size: cube ? [5.6, 6, 5.6] : [6, 6.2, 6], seen: 0 }); }
    b.put('clipped-horse', 'leaf', 34, 0, 83, { size: [13, 12, undefined], turn: -0.3, seen: 0 });
    for (const s of [-1, 1]) for (const z of [40, 20, 0, -20, -40]) b.put(z % 40 ? 'clipped-ball' : 'clipped-cube', 'leaf', s * 72, 0, z, { seen: 0 });
    stable(b.from(8, 0, -80), 70, 26, { roof: SLATE, cover: 'slates' }); b.put('yard', YARD, 0, 0, -54, { size: [110, 0.1, 26], seen: 0 });
  },
};

/** What shows of a wing's inner side beside the hall: facing, windows, and balconies if there is room. */
function innerSide(wall: Raise, long: number, high: number, out = true) {
  const floor = high / 3; for (const y of [0, high / 2]) wall.bays('battens-high', 'wood', long, y, { size: [undefined, high / 2, undefined], seen: 0 });
  for (let f = 0; f < 3; f++) { for (const x of long > 20 ? [-4, 8] : [0]) wall.put('window-carved', 'wood', x, f * floor + (f ? 1.1 : 2), 0.25, { size: [undefined, 8.2, undefined], shade: CARVED }); if (f && out) balcony(wall, 0, f * floor, long - 8, 'wood', CARVED); }
}

const manor: Building = {
  id: 'amadician-manor', name: 'A lord’s manor in Amadicia', place: 'amadician-manor', ground: [270, 220], sign: null,
  says: [
    { what: 'On a hilltop some miles from the road a stone foundation rises fifty feet, and on top of it is an elaborate house of wood, with ornate balconies everywhere and roofs of red tile.', basis: 'book', src: book('TFoH', 13) },
    LAW,
    { what: 'A ramp leads up to the doors.', basis: 'inferred', src: book('TFoH', 18, ['TFoH', 13]), why: 'Lords’ fortress manors have ramps. This one is only seen from the road.' },
    { what: 'Carved columns line the front.', basis: 'inferred', src: book('TFoH', 18), why: 'The merchant’s house that copies a lord’s has them.' },
    { what: 'Arrowslits are left in the old wall.', basis: 'guess', why: 'It was a fortress. What is left to see of that is not told.' },
    { what: 'Three storeys, and two wings.', basis: 'guess', why: 'The books speak of several roofs, and of three floors at another manor.' },
    CARVING, SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, -14), W = 200, D = 124, H = 50, base = foundation(at, W, D, H), top = at.from(0, H, 0);
    for (const k of ['left', 'right', 'back'] as const) for (const y of [16, 33]) base[k].put('arrowslit-row', 'stone', 0, y, 0.5); base.front.put('arrowslit-row', 'stone', 52, 34, 0.5, { size: [70, undefined, undefined] });
    base.front.put('ramp-great', 'stone', -12, 0, 0.5, { size: [172, H, 24], seen: 0 }).put('block', 'stone', 86, 0, 12.4, { size: [25, H, 24.8], seen: 0 }).put('block', 'stone', 86, H, 24, { size: [25, 3.2, 1.4], seen: 0 }).put('block', 'stone', 97.8, H, 12, { size: [1.4, 3.2, 24], seen: 0 });
    for (const k of ['left', 'right', 'back'] as const) base[k].bays('battlement', 'stone', k === 'back' ? W : D, H, { size: [undefined, 6, undefined], z: -1.2, seen: 0 });
    const hall = top.from(0, 0, -14), w = timber(hall, { w: 96, deep: 48, h: 37, storeys: 3, rise: 27, paint: PLAIN, out: ['front'], columns: ['front'], blind: ['left', 'right'], broad: true, every: 11, skip: (k, f, x) => k === 'front' && !f && Math.abs(x) < 6 });
    w.front.put('door-vines', 'wood', 0, 0, 0.3, { size: [8, 11, undefined], seen: 0, shade: 1.2 });
    for (const s of [-1, 1]) {
      timber(top.from(s * 65, 0, -8, s * -Math.PI / 2), { w: 92, deep: 36, h: 37, storeys: 3, rise: 21, paint: PLAIN, out: ['front', s < 0 ? 'right' : 'left'], blind: ['back'], every: 11.5 });
      innerSide(top.from(s * 47, 0, 24, s * Math.PI / 2), 28, 37); innerSide(top.from(s * 47, 0, -46, s * Math.PI / 2), 16, 37, false);
      for (const z of [-26, 12]) top.put('chimney-stack', 'stone', s * 65, 49, z, { size: [undefined, 17, undefined], seen: 0 }); top.put('chimney-stack', 'stone', s * 24, 52, -14, { size: [undefined, 20, undefined], turn: Math.PI / 2, seen: 0 });
    }
    base.front.from(-14, 0, 0).bays('battlement', 'stone', 172, H, { size: [undefined, 6, undefined], z: -1.2, seen: 0 });
    top.put('well', 'stone', 30, 0, 40);
  },
};

/** Barns and sheds round a country house, painted in two colours. */
function shed(b: Raise, w: number, deep: number, walls: Paint) { stable(b, w, deep, { roof: walls.roof, cover: 'tiles' }, w > 60 ? [-0.3, 0.3] : [0], { body: walls.body, skin: 'battens', h: 14, rise: deep * 0.7, tone: walls.tone }); }

/** Small painted houses for servants and craftsfolk. */
function cottages(b: Raise, list: readonly (readonly [x: number, z: number, paint: Paint])[]) {
  for (const [x, z, p] of list) { const m: Main = { w: 30, deep: 22, h: 9.5, storeys: 1, rise: 13, body: p.body, skin: 'battens', roof: p.roof, cover: 'tiles', tone: p.tone }, s = house(b.from(x, 0, z), m); s.front.put('door', 'wood', -5, 0.2, 0.3).put('window', 'wood', 5, 3, 0.3); s.back.put('window', 'wood', 0, 3, 0.3); b.put('chimney', 'stone', x + 10, 17, z, { size: [undefined, 11, undefined] }); }
}

const lodge: Building = {
  id: 'amadician-royal-lodge', name: 'The king’s old lodge', place: 'amadician-royal-lodge', ground: [520, 430], sign: null,
  says: [
    { what: 'The kings of Amadicia once used it as a lodge, deep in the country: a huge wooden palace on a stone base like a low hill with steep sides.', basis: 'book', src: book('KoD', 'prologue') },
    { what: 'The roofs are blue and the balconies red, and a wooden spire rises at each corner.', basis: 'book', src: book('KoD', 'prologue') },
    { what: 'A stone ramp climbs to a broad courtyard in the middle, with balconies looking down on it.', basis: 'book', src: book('KoD', 'prologue') },
    { what: 'In the wide clearing round it are stables, barns, workshops and small houses, painted blue and red.', basis: 'book', src: book('KoD', 'prologue') },
    { what: 'The spires are painted like the roofs.', basis: 'guess', why: 'The book calls them wooden, and gives no colour.' },
    { what: 'Four ranges round the court, with a gap in front for the ramp, and three storeys.', basis: 'guess', why: 'Only the court, the corners and the great size are told. Another lord’s house has three floors.' },
    CARVING, SIZES,
  ],
  build(b) {
    const P: Paint = { body: 'wood', trim: 'wood', rail: RED, roof: BLUE, tone: 1.2, light: CARVED }, at = b.from(0, 0, -20), W = 196, D = 170, H = 22, base = foundation(at, W, D, H), top = at.from(0, H, 0), deep = 36, h = 37;
    base.front.put('ramp-long', 'stone', -49, 0, 0.5, { size: [76, H, undefined], seen: 0 }).put('block', 'stone', 0, 0, 8.4, { size: [22, H, 16], seen: 0 }).put('block', 'stone', 0, H, 15.6, { size: [22, 3.2, 1.3], seen: 0 }).put('block', 'stone', 10.4, H, 8, { size: [1.3, 3.2, 16], seen: 0 });
    const range = (x: number, z: number, turn: number, w: number, out: Side[], blind: Side[] = []) => timber(top.from(x, 0, z, turn), { w, deep, h, storeys: 3, rise: 21, paint: P, out, blind, every: 18, broad: true });
    const X = W / 2 - 26, Z = D / 2 - 26; // the middles of the ranges
    range(0, -Z, 0, 2 * X - deep, ['front', 'back'], ['left', 'right']).front.put('door-vines', 'wood', 0, 0, 0.5, { size: [8, 11, undefined], seen: 0, shade: 1.2 });
    for (const s of [-1, 1]) {
      range(s * X, 0, s * -Math.PI / 2, 2 * Z - deep, ['front', 'back'], ['left', 'right']);
      range(s * 36.5, Z, 0, 47, ['front', 'back'], [s < 0 ? 'left' : 'right']);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // the corner towers, each under its spire
      const t = top.from(sx * X, 0, sz * Z); t.put('body', 'wood', 0, 0, 0, { size: [34, 54, 34], seen: 0 }).put('spire', BLUE, 0, 53, 0, { size: [39, 46, 39], seen: 0, shade: 1.2 });
      for (const wall of Object.values(t.walls(34, 34))) { for (const y of [0, 27]) wall.bays('battens-high', 'wood', 34, y, { size: [undefined, 27, undefined], seen: 0 }); wall.put('window-carved', 'wood', 0, 42.5, 0.25, { size: [undefined, 8.2, undefined] }); wall.bays('frieze-long', RED, 34.8, 38.5, { z: 0.1, seen: 0 }); }
      for (const wall of [t.walls(34, 34)[sz > 0 ? 'front' : 'back'], t.walls(34, 34)[sx > 0 ? 'right' : 'left']]) for (const f of [0, 1, 2]) for (const x of [-9, 9]) wall.put('window-carved', 'wood', x, f * 12.3 + 2, 0.25);
    }
    for (const x of [-40, 40]) top.put('chimney-stack', 'stone', x, 50, -Z, { size: [undefined, 17, undefined], turn: Math.PI / 2, seen: 0 }); for (const s of [-1, 1]) top.put('chimney-stack', 'stone', s * X, 50, 0, { size: [undefined, 17, undefined], seen: 0 });
    top.put('yard', PAVING, 0, 0.1, 0, { size: [112, 0.1, 86], seen: 0 }).put('strip', PAVING, 0, 0.1, 64, { size: [26, 0.1, 42], seen: 0 });
    const blue: Paint = { ...P, body: BLUE, roof: TILE, tone: undefined }, red: Paint = { ...P, body: RED, tone: 1.2 };
    shed(b.from(-190, 0, -50, -Math.PI / 2), 84, 34, blue); shed(b.from(190, 0, -50, Math.PI / 2), 84, 34, red); shed(b.from(-70, 0, -172), 66, 28, red); shed(b.from(70, 0, -172), 66, 28, blue);
    cottages(b, [[-186, 78, red], [-140, 140, blue], [140, 140, red], [186, 78, blue]]);
    b.put('yard', YARD, 0, 0, 128, { size: [320, 0.1, 110], seen: 0 }).put('well', 'stone', 52, 0, 132);
  },
};

const jumai: Building = {
  id: 'jumai-estate', name: 'The estate Sevanna takes', place: 'jumai-estate', ground: [460, 350], sign: null,
  says: [
    { what: 'Under its dark green tiles this lord’s house is pale green with yellow trim, three floors high.', basis: 'book', src: book('TPoD', 11) },
    { what: 'It is on a broad stone hill made by men, ten paces high. A long ramp climbs to the door, and ornately carved balconies ring the house.', basis: 'book', src: book('TPoD', 11) },
    { what: 'A large forge, tall stables and barns, and low roofs for the servants gather round it like a village, painted red and blue.', basis: 'book', src: book('TPoD', 11) },
    { what: 'It is built as lords in Amadicia build.', basis: 'inferred', src: book('TPoD', 11, ['TFoH', 13]), why: 'Amador lies two days to the west, and a wooden house with balconies on a stone base is that country’s way. The book doesn’t name its lord’s nation.' },
    CARVING, SIZES,
  ],
  build(b) {
    const P: Paint = { body: GREEN, pale: 1.7, trim: YELLOW, rail: YELLOW, roof: GREEN_TILE }, at = b.from(0, 0, -24), base = foundation(at, 190, 110, 30), top = at.from(0, 30, 0);
    base.front.put('ramp-long', 'stone', -45, 0, 0.5, { size: [96, 30, undefined], seen: 0 }).put('block', 'stone', 12, 0, 8.4, { size: [18, 30, 16], seen: 0 }).put('block', 'stone', 12, 30, 15.6, { size: [18, 3.2, 1.3], seen: 0 }).put('block', 'stone', 20.4, 30, 8, { size: [1.3, 3.2, 16], seen: 0 });
    const w = timber(top, { w: 130, deep: 58, h: 37, storeys: 3, rise: 30, paint: P, out: ['front', 'back', 'left', 'right'], columns: ['front'], broad: true, every: 12, skip: (k, f, x) => k === 'front' && !f && Math.abs(x) < 6 });
    w.front.put('door-vines', YELLOW, 0, 0, 0.3, { size: [8, 11, undefined], seen: 0 });
    for (const x of [-44, -14, 14, 44]) top.put('chimney-stack', 'stone', x, 55, 0, { size: [undefined, 22, undefined], turn: Math.PI / 2, seen: 0 });
    const red: Paint = { ...P, body: BLUE, pale: undefined, roof: TILE }, blue: Paint = { ...P, body: RED, pale: undefined, roof: BLUE };
    shed(b.from(-160, 0, -40, -Math.PI / 2), 84, 34, red); shed(b.from(160, 0, -40, Math.PI / 2), 84, 34, blue); shed(b.from(-50, 0, -138), 64, 28, red); shed(b.from(50, 0, -138), 64, 28, blue); b.put('forge', 'stone', 50, 0, -123.7, { size: [16, 16, undefined], seen: 0 }).put('chimney', 'stone', 50, 15, -122.4, { size: [undefined, 16, undefined], seen: 0 });
    cottages(b, [[-150, 100, blue], [-106, 112, red], [110, 112, blue], [154, 100, red]]);
    b.put('yard', YARD, 0, 0, 86, { size: [260, 0.1, 130], seen: 0 }).put('well', 'stone', -40, 0, 100).put('trough', 'stone', 70, 0, 84);
  },
};
export const manors = [merchant, manor, lodge, jumai];
