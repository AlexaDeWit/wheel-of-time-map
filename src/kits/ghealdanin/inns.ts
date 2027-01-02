// The inns: Harilin's Leap in Jarra, the Blue Bull and the Dancing Goose in Samara, the one at Sidon before its fire, and
// Wayland's Forge in Remen, over the border on the Manetherendrelle.
import type { Building, Raise, Say } from '../format';
import { barn, BLUE, chimneys, DARK, entry, GREEN, hall, hang, lamp, PAVING, PURPLE, RED, rows, SAYS, SIDES, SLATE, THATCH, YARD, yardWall, type Hall, type Walls } from './build';

const book = (b: string, ...chs: number[]) => chs.map((ch) => ({ book: b, ch }));

const leap: Building = {
  id: 'harilins-leap', name: 'Harilin’s Leap', place: 'jarra', ground: [120, 130],
  sign: { what: 'The man on the sign balances on one foot with both his arms thrown up.', basis: 'book', src: book('TDR', 8) },
  says: [
    { what: 'The only inn of Jarra is a square building of stone, with steps to its door, on the sloping green.', basis: 'book', src: book('TDR', 8) },
    { what: 'Its stable, also of stone, stands beside it across a cramped alley. Outside stairs go down into the alley from a door at the end of the upper hall, next to a window.', basis: 'book', src: book('TDR', 8) },
    { what: 'Behind the stable is a small shed with a barred door. Its far end was shut off with rough slats, as a cage for a man who had become a wolf in his mind, until Perrin let him out.', basis: 'book', src: book('TDR', 8) },
    { what: 'Burn marks at the back, where Whitecloaks who had lost their wits tried to set fire to the village.', basis: 'book', src: book('TDR', 8) },
    { what: 'Bedrooms have narrow windows, two to a room, and a fireplace.', basis: 'book', src: book('TDR', 8, 9) },
    { what: 'There has been a run of weddings, and six arches or so, woven of green branches, make a ring on the green. They are not shown.', basis: 'book', src: book('TDR', 8) },
    { what: 'It has two storeys under slate.', basis: 'inferred', src: book('TDR', 8), why: 'Guests are taken to the second floor and no higher, and the houses round it have slate.' },
    { what: 'The porch has a gable.', basis: 'guess', why: 'Only its steps are told. Old stone farmhouses in hills like these often have one.' }, SAYS.upland, SAYS.sizes,
  ],
  build(b) {
    const at = b.from(-16, 0, 24), o: Hall = { w: 46, deep: 42, h: 21, storeys: 2, rise: 23, roof: SLATE }, w = hall(at, o), floor = 10.5;
    w.front.put('porch', 'stone', 0, 1, 0.1, { size: [10.4, 12, undefined] }).put('doorway', 'stone', 0, 1, 0.2, { size: [6, 8, undefined] }).put('door', 'wood', 0, 1, 0.26, { size: [3.6, 6.6, undefined], shade: 1.15 }).put('steps', 'stone', 0, -0.1, 6.2, { size: [6, 1.1, 2.6] });
    rows(w.front, o, 45, 5, (k) => (k ? 'slit' : 'mullion'), (_, i) => i === 2); w.front.put('slit', 'stone', 0, 14.6, 0.22);
    rows(w.back, o, 44, 5, () => 'slit', (k, i) => !k && i === 1); entry(w.back, -8.8, { foot: 0.4, high: 0.85 });
    rows(w.left, o, 40, 4, () => 'slit');
    // Towards the stable: the stairs, the door at their head and the window next to it.
    w.right.put('stair', 'stone', -4.4, 0, 0.3, { size: [17, floor, undefined] }).put('doorway', 'stone', 2.8, floor, 0.2, { size: [5.5, 7.6, undefined] }).put('door', 'wood', 2.8, floor, 0.26, { size: [3.2, 6.2, undefined] }).put('slit', 'stone', 9, floor + 3, 0.22);
    rows(w.right, { ...o, h: floor, storeys: 1 }, 40, 4, () => 'slit', (_, i) => i < 3);
    for (const k of ['left', 'right'] as const) w[k].put('slit', 'stone', 0, 23.4, 0.15);
    hang(w.front, 7.4, 10.4, [['leap-coat', GREEN, 1.1], ['leap-hose', 'wood', 0.9], ['leap-skin', 'wall', 0.62]]);
    lamp(w.front, -6.6, 6); chimneys(at, o, [-0.44, 0.44]); chimneys(at, o, [0.08], 1.3);
    for (const x of [-15, 16]) w.front.put('bench', 'wood', x, 0, 1.7);
    w.back.put('scorch', DARK, -19, 0, 0.36, { size: [8, 8, undefined], shade: 1.1 });
    w.back.put('firewood', 'wood', 9, 0, 0.5, { size: [10, 5, undefined] }); for (const x of [16.5, 19]) w.back.put('barrel', 'wood', x, 0, 2);
    // The stable, beside the inn. The stairs leave seven feet of the alley.
    const s = b.from(36, 0, 18, 0), sw = barn(s, { w: 36, deep: 30, h: 11.5, rise: 20, roof: SLATE, doors: [-0.02], loft: true });
    sw.front.put('trough', 'stone', 13, 0, 2.6).put('hitchrail', 'wood', -12, 0, 5);
    const shed = b.from(40, 0, -18, 0), h = hall(shed, { w: 15, deep: 13, h: 8.2, storeys: 1, rise: 8, roof: SLATE });
    h.front.put('door', 'wood', 0, 0, 0.3, { size: [3.6, 6.4, undefined] }).put('box', 'wood', 0, 3.3, 0.7, { size: [5, 0.5, 0.35], shade: 1.1, seen: 2 });
    b.put('yard', YARD, 2, 0, -22, { size: [104, 0.1, 42], seen: 0 }).put('yard', YARD, 0, 0, 53, { size: [84, 0.1, 18], seen: 0 }).put('well', 'stone', -36, 0, -18);
    yardWall(b, [-52, -46], [50, -46], 7.2); yardWall(b, [-52, -46], [-52, 4], 7.2);
  },
};

interface TownInn { w: number; deep: number; storeys: number; floor: number; rise: number; rough: boolean; shade: number; door: number; shows: Parameters<typeof hang>[3]; board: Parameters<typeof hang>[4] }
/** An inn on a street of Samara. A cart can pass beside it to the thatched stable behind. */
function townInn(b: Raise, { door, shows, board, ...i }: TownInn): Walls {
  const at = b.from(-9, 0, 38), o: Hall = { ...i, h: i.storeys * i.floor, roof: SLATE }, w = hall(at, o), n = 2 * Math.floor(o.w / 19) + 1, x = ((door + 0.5) / n - 0.5) * o.w * 0.98;
  rows(w.front, o, o.w * 0.98, n, (k) => (k > 1 ? 'slit' : 'mullion'), (k, j) => !k && j === door); rows(w.back, o, o.w, n - 1, () => 'slit', (k, j) => !k && j === 1);
  rows(w.left, o, o.deep, 3, () => 'slit', (_, j) => j === 1); rows(w.right, o, o.deep, 3, () => 'slit');
  entry(w.front, x, { foot: 0.8, tone: 1.2 }); entry(w.back, ((1.5 / (n - 1)) - 0.5) * o.w, { foot: 0.4, high: 0.88 });
  for (const s of [-1, 1]) lamp(w.front, x + s * 4.5, 6); hang(w.front, x + 8, i.floor + 0.7, shows, board);
  for (let k = 1; k < o.storeys; k++) w.front.bays('band', 'stone', o.w, k * i.floor - 0.1, { z: 0.14, shade: 1.12 });
  chimneys(at, o, [-0.44, 0.44]); chimneys(at, o, [0.1], 1.3);
  const side = o.w / 2 - 9, out = side + 17, back = -46;
  // The cart gate, the yard and the stable.
  const g = b.from(side + 8.7, 0, 38 + o.deep / 2 - 3); g.put('block', 'stone', 0, 0, 0, { size: [17.2, 16.6, 2.6], seen: 0, shade: 0.95 });
  for (const turn of [0, Math.PI]) g.from(0, 0, 0, turn).put('coach-arch', 'stone', 0, 0, 1.4, { shade: 1.1 }).put('coach-doors', 'wood', 0, 0, 1.45).bays('band', 'stone', 17, 15.9, { z: 1.2, shade: 1.1 });
  const S = { w: o.w + 12, deep: 24, h: 11, rise: 19, roof: THATCH }, stable = b.from(-1, 0, back + 12), sw = barn(stable, { ...S, doors: [-0.26, 0.26], loft: true });
  sw.front.put('trough', 'stone', 0, 0, 2.8).put('hitchrail', 'wood', 0, 0, 7);
  yardWall(b, [out, 38 + o.deep / 2 - 3], [out, back + 1], 9); yardWall(b, [-o.w / 2 - 8.2, 38 - o.deep / 2], [-o.w / 2 - 8.2, back + 1], 9);
  b.put('yard', PAVING, 2, 0, 2, { size: [o.w + 20, 0.1, 76], seen: 0 });
  for (const [u, v] of [[-3, 0], [-5.4, 0.2], [-4.2, 2.3]]) w.back.put('barrel', 'wood', o.w / 2 + u, 0, 2 + v, { shade: b.between(0.85, 1.1) });
  w.back.put('firewood', 'wood', -o.w * 0.36, 0, 0.5, { size: [9, 5, undefined] }); w.front.put('hitchrail', 'wood', x > 0 ? -o.w * 0.3 : o.w * 0.32, 0, 7);
  return w;
}
const CROWDED: Say[] = [
  { what: 'The inn is loud, and the street outside it is packed shoulder to shoulder.', basis: 'book', src: book('TFoH', 39) },
  { what: 'The house is under slate and its stable under thatch.', basis: 'inferred', src: book('TFoH', 39), why: 'The taverns on those streets have slate, and the stables thatch.' },
  { what: 'The stone is gray.', basis: 'inferred', src: book('TFoH', 40), why: 'The taverns and houses of those streets are gray.' },
  { what: 'The arch for carts and the yard behind it.', basis: 'guess', why: 'Nothing of the house is told but its noise and its painted sign. On a narrow street the horses need a way through.' }, SAYS.upland, SAYS.sizes,
];
const painted = (what: string): Say => ({ what, basis: 'guess', why: 'The book calls the signs of these inns simple and painted. The picture comes from the name.' });
const bull: Building = {
  id: 'blue-bull', name: 'The Blue Bull', place: 'samara', ground: [120, 130], sign: painted('A blue bull.'), says: CROWDED,
  build(b) { townInn(b, { w: 62, deep: 34, storeys: 2, floor: 10.8, rise: 22, rough: true, shade: 0.98, door: 3, shows: [['bull', BLUE, 1.25], ['bull-horns', 'wood', 1]], board: 'whitestone' }); },
};
const goose: Building = {
  id: 'dancing-goose', name: 'The Dancing Goose', place: 'samara', ground: [110, 130], sign: painted('A goose that dances on one foot with her wings out.'), says: CROWDED,
  build(b) { const w = townInn(b, { w: 46, deep: 32, storeys: 3, floor: 10.4, rise: 21, rough: false, shade: 1.06, door: 1, shows: [['goose-dancing', 'whitestone', 1.05], ['goose-feet', 'metal', 1]], board: GREEN }); w.front.put('bench', 'wood', 14, 0, 1.7); },
};

const sidon: Building = {
  id: 'sidon-inn', name: 'The inn at Sidon', place: 'sidon', ground: [100, 120],
  sign: { what: 'A bridge joins two cliffs.', basis: 'guess', why: 'Neither its name nor its sign is told. The road crosses the Boern there by a stone bridge, from one cliff to the other.' },
  says: [
    { what: 'When the town burned, its blazing timbers somehow came down as far off as the main well in the square.', basis: 'book', src: book('TDR', 33) },
    { what: 'It is on that square, at some distance from the well.', basis: 'inferred', src: book('TDR', 33), why: 'Its timbers could hardly have come from further off, and it was strange that they came so far.' },
    { what: 'The fire left little of the town but chimneys and a few walls of stone.', basis: 'book', src: book('TDR', 33) },
    { what: 'The walls are stone, and the inside is timber.', basis: 'inferred', src: book('TDR', 33), why: 'Stone walls stood after the fire, and the timbers of the inn burned.' },
    { what: 'It has two storeys under slate. It is shown as it was before the fire.', basis: 'guess', why: 'Only the ruins are seen. Jarra, which the same travellers passed on their way, has slate.' }, SAYS.upland, SAYS.sizes,
  ],
  build(b) {
    const at = b.from(0, 0, 14), o: Hall = { w: 52, deep: 28, h: 20, storeys: 2, rise: 19, roof: SLATE }, w = hall(at, o);
    rows(w.front, o, 51, 5, (k) => (k ? 'slit' : 'mullion'), (k, i) => !k && i === 2); rows(w.back, o, 50, 4, () => 'slit', (k, i) => !k && i === 2); for (const k of ['left', 'right'] as const) rows(w[k], o, 28, 2, () => 'slit');
    entry(w.front, 0, { tone: 1.1 }); entry(w.back, 6.3, { foot: 0.4, high: 0.88 }); lamp(w.front, -4.6, 6); hang(w.front, 7.6, 9.9, [['gorge-bridge', 'stone', 1.1], ['cliffs', 'wood', 0.8]]);
    chimneys(at, o, [-0.43, 0.43]); for (const x of [-15, 15]) w.front.put('bench', 'wood', x, 0, 1.7);
    barn(b.from(4, 0, -38), { w: 50, deep: 22, h: 10.5, rise: 16, roof: SLATE, doors: [-0.2, 0.22] });
    b.put('yard', YARD, 0, 0, -12, { size: [84, 0.1, 30], seen: 0 }).put('yard', PAVING, 0, 0, 43, { size: [90, 0.1, 28], seen: 0 }).put('well', 'stone', 32, 0, 54).put('trough', 'stone', 40, 0, 50);
  },
};

const forge: Building = {
  id: 'waylands-forge', name: 'Wayland’s Forge', place: 'remen', ground: [140, 150],
  sign: { what: 'The man on the sign wears a leather apron and has a hammer in his hand.', basis: 'book', src: book('TDR', 33) },
  says: [
    { what: 'It is a large inn of three storeys under a purple roof, and its gray stones were squared and then polished.', basis: 'book', src: book('TDR', 33) },
    { what: 'With its large windows, and doors carved with scrolls, it looks prosperous.', basis: 'book', src: book('TDR', 33) },
    { what: 'It lies between the square and the river. But for the sign, nothing about it is a smithy.', basis: 'book', src: book('TDR', 33) },
    { what: 'The roof is of tile.', basis: 'inferred', src: book('TDR', 33), why: 'The town is roofed in tiles of every colour, yellows and reds and purples among them.' },
    { what: 'The stable is large and of the same stone, but polished only around its big doors. A paved street runs behind it toward the river.', basis: 'book', src: book('TDR', 34) },
    { what: 'A narrow back stair comes down by the kitchen to a way out.', basis: 'book', src: book('TDR', 34) },
    { what: 'The stable is behind the house, under red tile.', basis: 'guess', why: 'Its place and its roof are not told.' },
    { what: 'Remen belongs to Altara, and lies near its border with Murandy.', basis: 'book', src: [...book('TDR', 33), { book: 'Companion' }] },
    { what: 'It is built with the parts of Ghealdan.', basis: 'guess', why: 'Its gray stone and carved scrolls are like what the books show in Jarra and Samara.' },
    SAYS.sizes,
  ],
  build(b) {
    const at = b.from(0, 0, 40), o: Hall = { w: 84, deep: 42, h: 36, storeys: 3, rise: 24, roof: PURPLE, rough: false, shade: 1.1 }, w = hall(at, o);
    rows(w.front, o, 82, 7, () => 'mullion-great', (k, i) => !k && i === 3); rows(w.back, o, 80, 6, () => 'mullion', (k, i) => !k && i === 2);
    for (const k of ['left', 'right'] as const) { rows(w[k], o, 40, 3, () => 'mullion-great'); w[k].put('mullion', 'stone', 0, 38, 0.2); }
    for (const k of SIDES) for (const y of [11.6, 23.6]) w[k].bays('band', 'stone', (k === 'front' || k === 'back' ? o.w : o.deep) + 0.4, y, { z: 0.14, shade: 1.25 });
    w.front.put('door-scrolled', 'wood', 0, 1.1, 0.25, { shade: 1.25 }).put('steps', 'stone', 0, 0, 0.4, { size: [6.6, 1.1, 2.9] });
    for (const s of [-1, 1]) { w.front.put('box', 'stone', s * 4.5, 0, 0.5, { size: [1.5, 10.6, 1.1], shade: 1.15, seen: 3 }); lamp(w.front, s * 6, 6.4); }
    w.front.put('box', 'stone', 0, 10.4, 0.6, { size: [11.4, 0.9, 1.5], shade: 1.25, seen: 3 });
    hang(w.front, 9, 12.6, [['smith', BLUE, 1.1], ['smith-apron', 'wood', 1], ['smith-skin', 'wall', 0.62], ['smith-hammer', DARK, 0.9]]);
    entry(w.back, -6.7, { foot: 0.5 }); chimneys(at, o, [-0.45, 0.45], 1.35); chimneys(at, o, [-0.16, 0.16], 1.2);
    const sw = barn(b.from(0, 0, -52), { w: 96, deep: 30, h: 13, rise: 19, roof: RED, doors: [-0.34, 0, 0.34], loft: true, fine: true });
    sw.front.put('trough', 'stone', -16, 0, 3).put('hitchrail', 'wood', 16, 0, 6);
    for (const s of [-1, 1]) yardWall(b, [s * 52, 24], [s * 52, -66], 9); yardWall(b, [-52, 24], [-42, 24], 9);
    b.put('yard', PAVING, 0, 0, -9, { size: [102, 0.1, 56], seen: 0 });
    w.back.put('firewood', 'wood', 14, 0, 0.6, { size: [12, 6, undefined] }); for (const x of [26, 28.5, 31]) w.back.put('barrel', 'wood', x, 0, 2.2, { shade: b.between(0.85, 1.1) });
    for (const x of [-27, 27]) w.front.put('hitchrail', 'wood', x, 0, 8);
  },
};
export const inns = [leap, bull, goose, forge, sidon];
