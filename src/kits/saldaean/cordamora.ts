// The Cordamora: the royal palace of Saldaea, just inside the north gate of Maradon.
import type { HistorySource } from '../../contracts';
import type { Building, Raise } from '../format';
import { lamp, streetLamp } from '../borderland/build';
import { along, book, DARKSTONE, horse, horsePost, SIDES, spot, type Side, type Walls } from './build';
import { fishBanner, fishFlag } from './maradon-wall';
import { COPPER, DIM, GRASS, PALE, PAVING, ROOF, SILVER, SLATE, STONE, TRIM } from './stuffs';

/** How high its hill stands, the floors, and half the ground inside the wall. */
const HILL = 18, FLOOR = 18, IN = 168, OUT = 46;

/** A block of pale stone with its walls dressed and a low parapet round a flat roof. */
export function mass(b: Raise, w: number, deep: number, h: number, sides: readonly Side[] = SIDES): Walls {
  const s = b.walls(w, deep), m = { w, deep };
  b.put('block', STONE, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: PALE });
  for (const k of sides) { const n = Math.ceil(h / 30); for (let i = 0; i < n; i++) s[k].bays('ashlar-broad', STONE, along(k, m), (i * h) / n, { size: [undefined, h / n], seen: 0, shade: PALE }); }
  for (const k of SIDES) s[k].put('box', STONE, 0, h, -0.9, { size: [along(k, m), 3, 1.8], seen: 0, shade: PALE * 1.08 }).put('box', STONE, 0, h - 1.4, 0.3, { size: [along(k, m) + 1.2, 1.6, 1.6], seen: 4, shade: PALE * 1.15 });
  return s;
}
/** Pointed windows in a row on one floor, but not at the bays in `skip`. */
export function lights(wall: Raise, wide: number, n: number, y: number, skip: readonly number[] = [], high = 11.6) { for (let i = 0; i < n; i++) if (!skip.includes(i)) wall.put('window-pointed', STONE, spot(wide, n, i), y, 0.25, { size: [undefined, high, undefined], shade: PALE * 1.14 }); }
/** A pointed dome on its drum, tipped with silver. */
export function domed(b: Raise, x: number, y: number, z: number, wide: number, drum = wide * 0.3) {
  b.put('dome-collar', STONE, x, y, z, { size: [wide * 0.965, drum, wide * 0.965], seen: 0, shade: PALE }).put('pointed-dome', COPPER, x, y + drum, z, { size: [wide, wide * 1.2, wide], seen: 0 });
  b.put('finial', SILVER, x, y + drum + wide * 1.17, z, { size: [wide * 0.07, wide * 0.3, wide * 0.07].map((v, i) => Math.max([1.1, 5, 1.1][i], v)) as [number, number, number], seen: 3 });
}
/** A round tower under a spire. */
export function spired(b: Raise, x: number, z: number, wide: number, high: number, spire = 54) {
  b.put('drum', STONE, x, 0, z, { size: [wide, high, wide], seen: 0, shade: PALE * 0.97 });
  const top = wide * 0.89;
  b.put('dome-collar', STONE, x, high, z, { size: [top * 1.1, 8, top * 1.1], seen: 0, shade: PALE * 1.05 }).put('needle', COPPER, x, high + 8, z, { size: [Math.min(22, top * 0.95), spire, Math.min(22, top * 0.95)], seen: 0 }).put('finial', SILVER, x, high + 7.4 + spire, z, { size: [1.3, 6, 1.3], seen: 3 });
  for (let k = 0; k < 3; k++) { const a = 0.4 + k * 2, r = wide * 0.445; b.from(x + r * Math.sin(a), 0, z + r * Math.cos(a), -a).put('arrowslit', STONE, 0, high * (0.35 + k * 0.2), 0, { shade: PALE * 1.1 }); }
}

const ARMENIA: HistorySource = { work: 'Armenian church architecture, Wikipedia', url: 'https://en.wikipedia.org/wiki/Armenian_church_architecture', note: 'Read for the steep pointed domes in segments and the many-sided drums that carry them.' };
export const cordamora: Building = {
  id: 'cordamora-palace', name: 'The Cordamora Palace', place: 'maradon', ground: [440, 440], sign: null,
  says: [
    { what: 'The Cordamora is the royal palace of Saldaea. Its name means Heart of the People in the Old Tongue.', basis: 'book', src: book('ToM', 'glossary') },
    { what: 'It is just inside the north gate, near enough for its own wall to be damaged when the city wall was blown open.', basis: 'book', src: book('ToM', 28) },
    { what: 'It is walled. On its third floor, the top one, a balcony looks over the gate and the ground beyond, and Ituralde led the defence from there.', basis: 'book', src: book('ToM', 28) },
    { what: 'The hill under it is round.', basis: 'book', src: [{ book: 'Map', note: 'city plan in Towers of Midnight' }] },
    { what: 'It has pointed domes and spires.', basis: 'inferred', src: book('KoD', 'epilogue'), why: 'They are called the style of Saldaea. The palace of its queens ought to have them, though no book says so.' },
    { what: 'In the end Ituralde filled it with oil and had it set on fire, with hundreds of Trollocs inside. Little was left.', basis: 'book', src: book('ToM', 32) },
    { what: 'Each dome is folded like a half-closed umbrella and narrows all the way up.', basis: 'history', read: [ARMENIA], why: 'No book gives the shape beyond the point. The stone churches of Armenia, in another cold country of horses and hills, have steep domes in segments that shed the snow.' },
    { what: 'The stone is pale, under green copper and silver, in a city of dark stone and slate.', basis: 'guess', why: 'No colour is told. Copper keeps the law against what burns, and Saldaea mines silver.' },
    { ...DARKSTONE, what: 'The wall round it is of the dark stone of the city.', basis: 'inferred', why: 'The stone of Maradon is called dark. The palace wall is not described.' },
    { what: 'The plan: one great block, two wings, four spires and a forecourt, with stables for the household’s horses.', basis: 'guess', why: 'The book shows a balcony, a stair and a wall. All else is ours.' },
  ],
  build(b) {
    // The hill, the wall on its edge, and the ground inside. North, where the gate and the city wall are, is in front.
    const K = b.from(0, HILL, 0);
    b.put('terrace', STONE, 0, 0, 0, { size: [IN * 2, HILL, IN * 2], seen: 0, shade: DIM });
    const hill = b.walls(IN * 2, IN * 2), ring = K.walls(IN * 2 - 6, IN * 2 - 6), long = IN * 2 - 6, mid = 15;
    for (const k of SIDES) hill[k].put('terrace-glacis', GRASS, 0, 0, OUT / 2, { size: [IN * 2, HILL, OUT], seen: 0 });
    for (const x of [-IN, IN]) for (const z of [-IN, IN]) b.put('hill-corner', GRASS, x, 0, z, { size: [OUT * 2, HILL, OUT * 2], seen: 0 });
    hill.front.put('terrace-glacis', PAVING, 0, 0.3, OUT / 2, { size: [26, HILL, OUT], seen: 0 });
    K.put('strip', PAVING, 0, 0.03, 0, { size: [long, 0.1, long], seen: 0, shade: 0.95 });
    for (const k of SIDES) for (const [x0, x1] of k === 'front' ? [[-long / 2, -mid], [mid, long / 2]] : [[-long / 2, long / 2]]) {
      const at = ring[k].from((x0 + x1) / 2, 0, 0);
      at.put('block', STONE, 0, 0, -2.5, { size: [x1 - x0, 22, 5], seen: 0, shade: DIM }); at.bays('ashlar-great', STONE, x1 - x0, 0, { size: [undefined, 22], seen: 0, shade: DIM }); at.bays('battlement', STONE, x1 - x0, 22, { z: -1.2, shade: DIM * 1.1, seen: 6 });
      at.bays('batter', STONE, x1 - x0, 0, { shade: DIM * 1.05, seen: 6 });
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const [u, v] = [x * (long / 2 - 2), z * (long / 2 - 2)]; K.put('drum', STONE, u, 0, v, { size: [26, 34, 26], seen: 0, shade: DIM }).put('dome-collar', STONE, u, 34, v, { size: [25, 7, 25], seen: 0, shade: DIM * 1.15 }).put('cone-roof', SLATE, u, 41, v, { size: [26, 27, 26], seen: 0, shade: ROOF }); }
    // Its gate: two square posts under small domes.
    for (const s of [-1, 1]) { ring.front.put('block', STONE, s * 17, 0, -5, { size: [15, 32, 15], seen: 0, shade: DIM * 1.15 }); ring.front.put('pointed-dome', COPPER, s * 17, 32, -5, { size: [14.5, 19, 14.5], seen: 0 }).put('finial', SILVER, s * 17, 50, -5, { size: [1.1, 5, 1.1], seen: 2 }); fishBanner(ring.front, s * 17, 9, 2.9, 1.05); lamp(ring.front, s * 11, 8, 2.8); ring.front.from(s * 9.2, 0.1, -9, -Math.PI / 2).put('gateleaves', 'wood', 0, 0, 0, { size: [9, 16, undefined], shade: 0.9, seen: 6 }); }

    // The palace: three floors, and the great dome.
    const at = K.from(0, 0, -30), W = 150, D = 92, H = FLOOR * 3, w = mass(at, W, D, H), f = w.front;
    for (const k of SIDES) { w[k].bays('band', STONE, along(k, { w: W, deep: D }) + 0.6, FLOOR - 0.5, { shade: PALE * 1.15, size: [undefined, 1.2] }); w[k].bays('band', STONE, along(k, { w: W, deep: D }) + 0.6, FLOOR * 2 - 0.5, { shade: PALE * 1.15, size: [undefined, 1.2] }); }
    for (let i = 0; i < 9; i++) if (i < 3 || i > 5) f.put('arrowslit', STONE, spot(W, 9, i), 5.4, 0.2, { shade: PALE * 1.12 });
    lights(f, W, 9, FLOOR + 2.6, [4]); lights(f, W, 9, FLOOR * 2 + 2.6, [3, 4, 5]); for (let k = 0; k < 3; k++) lights(w.back, W, 9, k * FLOOR + 3, k ? [] : [4]);
    for (const s of [-1, 1]) f.from(s * 49, 0, 0).bays('batter', STONE, 52, 0, { size: [undefined, 6, 2.6], shade: PALE * 0.95, seen: 6 });
    w.back.put('door-strapped', 'wood', 0, 0.4, 0.3, { size: [6, 9.4, undefined] });
    // The door, and far over it the balcony that Ituralde watched from.
    f.put('block', STONE, 0, 0, 6, { size: [44, 2.4, 12], seen: 0, shade: PALE * 1.05 }); for (let i = 0; i < 3; i++) f.put('block', STONE, 0, 0, 12 + i * 1.5, { size: [44 - i * 0.5, 1.8 - i * 0.6, 1.5], seen: 3, shade: PALE * 1.12 });
    f.put('gatehood', STONE, 0, 2.4, 0.2, { size: [16, 23, undefined], shade: PALE * 1.12, seen: 6 }).put('gateleaves', 'wood', 0, 2.4, 0.25, { size: [11.4, 17.7, undefined], shade: 1.15, seen: 5 });
    f.put('window-pointed', STONE, 0, FLOOR + 8.4, 0.25, { size: [4.6, 8, undefined], shade: PALE * 1.14 });
    const y = FLOOR * 2 + 0.2; for (const x of [-15, 0, 15]) { f.put('bowmens-balcony', STONE, x, y - 3.1, 0.2, { size: [15, 8.2, 6], shade: PALE * 1.12, seen: 6 }); f.put('window-pointed', STONE, x, y + 0.6, 0.25, { size: [6.4, 13.4, undefined], shade: PALE * 1.14 }); }
    for (const s of [-1, 1]) { fishBanner(f, s * 26, FLOOR + 8, 0.6, 1.3); lamp(f, s * 11.5, 11, 0.4); }
    at.put('block', STONE, 0, H, 0, { size: [78, 9, 78], seen: 0, shade: PALE }); domed(at, 0, H + 9, 0, 72, 20);
    for (const x of [-1, 1]) for (const z of [-1, 1]) domed(at, x * (W / 2 - 14), H, z * (D / 2 - 14), 23);
    for (const s of [-1, 1]) { spired(at, s * (W / 2 + 2), D / 2 - 4, 30, 82, 72); }
    spired(at, -48, -D / 2 - 2, 24, 74); spired(at, 48, -D / 2 - 2, 24, 74);
    // Two wings, one floor lower, reaching forward on both sides of the court.
    for (const s of [-1, 1]) {
      const v = K.from(s * 112, 0, 4), q = mass(v, 54, 124, FLOOR * 2), inner = s > 0 ? q.left : q.right, outer = s > 0 ? q.right : q.left;
      for (let k = 0; k < 2; k++) { lights(inner, 124, 8, k * FLOOR + 3, k ? [] : [3, 4]); lights(outer, 124, 8, k * FLOOR + 3); lights(q.front, 54, 3, k * FLOOR + 3); lights(q.back, 54, 3, k * FLOOR + 3); }
      inner.put('door-strapped', 'wood', 0, 0.4, 0.3, { size: [6, 9.4, undefined] }); lamp(inner, 6, 8, 0.3); lamp(inner, -6, 8, 0.3);
      domed(v, 0, FLOOR * 2, 38, 34); domed(v, 0, FLOOR * 2, -38, 34); v.put('block', STONE, 0, FLOOR * 2, 0, { size: [30, 7, 30], seen: 0, shade: PALE }); v.put('spire', SLATE, 0, FLOOR * 2 + 7, 0, { size: [33, 20, 33], seen: 0, shade: ROOF });
    }
    // The forecourt, and the stables behind.
    for (const s of [-1, 1]) { for (const z of [60, 100, 138]) streetLamp(K, s * 20, z); for (const x of [40, 62]) horsePost(K, s * x, 88, 1); K.put('box', GRASS, s * 52, 0, 120, { size: [44, 0.5, 40], seen: 0 }).put('box', STONE, s * 52, 0, 99.6, { size: [45, 1.1, 1], seen: 3, shade: TRIM }).put('box', STONE, s * 52, 0, 140.4, { size: [45, 1.1, 1], seen: 3, shade: TRIM }); }
    horse(K, 44, 84, 0.5, 1); horse(K, -60, 84, -0.3, 3); horse(K, -38, 85, 0.2, 0);
    const st = K.from(0, 0, -136), sq = st.walls(150, 34); st.put('block', STONE, 0, 0, 0, { size: [150, 15, 34], seen: 0, shade: DIM * 1.1 }).roof('slates', SLATE, { w: 152, deep: 34, rise: 24, up: 15, shade: ROOF }).gables(STONE, { w: 150, deep: 34, rise: 24, up: 15, shade: DIM * 1.1 }); sq.front.bays('ashlar-high', STONE, 150, 0, { size: [undefined, 15], seen: 0, shade: DIM * 1.1 });
    for (const x of [-54, -18, 18, 54]) { sq.front.put('barn-door', 'wood', x, 0, 0.35, { size: [10, 10.4, undefined], shade: 1.05 }); lamp(sq.front, x + 8, 8, 0.3); } for (const x of [-36, 0, 36]) sq.front.put('window-pointed', STONE, x, 3.4, 0.25, { size: [4.6, 8, undefined], shade: TRIM });
    K.put('trough', STONE, -36, 0, -108, { shade: TRIM }).put('trough', STONE, 36, 0, -108, { shade: TRIM }).put('well', STONE, 62, 0, -104, { shade: TRIM }); horse(K, 20, -106, 1.2, 2); horse(K, -62, -107, 2, 4);
    fishFlag(at, -W / 2 + 32, H, D / 2 - 5, 0.4); fishFlag(at, W / 2 - 32, H, D / 2 - 5, 0.4);
  },
};
