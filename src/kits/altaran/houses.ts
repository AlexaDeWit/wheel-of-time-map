// The ordinary houses of Ebou Dar, its Rahad, and the white villages of the coast.
import type { Mat } from '../../layers/settlements/kits';
import { BRICK, PLASTER, TEAL, TILE } from './stuffs';
import { signs, type House, type Plot, type Raise, type Say } from '../format';

type Sides = ReturnType<Raise['walls']>;
export const WHITE: Say = { what: 'White plaster covers the brick, as it does all over the city.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'WH', ch: 16 }] };
const FLAT: Say = { what: 'The flat roof behind its low wall is laid with tiles, and a trap door leads out to it.', basis: 'inferred', src: [{ book: 'ACoS', ch: 23 }, { book: 'ACoS', ch: 30 }], why: 'Told of one house and of one inn by the river.' };
export const ARCHED: Say = { what: 'Doors and windows open under large pointed arches, and the windows close with louvered shutters.', basis: 'book', src: [{ book: 'LoC', ch: 13 }, { book: 'LoC', ch: 47 }] };
const OURS: Say = { what: 'Sizes, the mouldings, and which house has what.', basis: 'guess', why: 'So that neighbours differ.' };

/** Which of its four walls stand free, and how long each is. */
export const free = (p: Plot, s: Sides) => ([[s.front, p.w, true], [s.back, p.w, true], [s.left, p.deep, p.place === 'alone' || p.place === 'left'], [s.right, p.deep, p.place === 'alone' || p.place === 'right']] as const).filter((x) => x[2]);

/** Tiles over a large flat roof, or a court, in squares of up to 40 ft. */
export function paved(b: Raise, mat: Mat, w: number, d: number, y: number, shade: number, x = 0, z = 0) {
  const n = Math.ceil(w / 40), m = Math.ceil(d / 40);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.put('rooftop', mat, x + ((i + 0.5) / n - 0.5) * w, y, z + ((j + 0.5) / m - 0.5) * d, { size: [w / n, undefined, d / m], seen: 0, shade });
}

/** One block with a lid, which is all that the plain house has, and the roof that people use on top of it. */
export function shell(b: Raise, p: Plot, { wall = 3.2, shade = 0.95, dull = 1 } = {}): Sides {
  const { w, deep, h } = p, s = b.walls(w, deep);
  b.put('block', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls', shade: dull });
  paved(b, p.roof, w - 0.6, deep - 0.6, h, shade);
  if (wall) for (const [side, wide] of free(p, s)) side.bays('parapet', p.body, wide, h, { z: -1.1, size: [undefined, wall], seen: 0, shade: dull });
  return s;
}
/** Goes over every place for a door or window: which floor, which from the left, where its middle is and how wide it may be. */
function each(p: Plot, wide: number, pace: number, put: (floor: number, i: number, x: number, room: number, many: number) => void) {
  const many = Math.max(2, Math.floor(wide / pace));
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < many; i++) put(k, i, ((i + 0.5) / many - 0.5) * wide * 0.96, wide / many - 1, many);
}
/** Shuttered windows on every free wall, with the front's ground floor and whatever `skip` names left to the caller. */
export function windows(b: Raise, p: Plot, s: Sides, skip: (floor: number, i: number, many: number) => boolean, big = 1) {
  const one = p.h / p.storeys, tall = Math.min(8.3, one * 0.72) * big, sill = one * (0.14 + (1 - big) * 0.6), mat = b.rng() < 0.65 ? PLASTER : 'wood', shade = mat === 'wood' ? 1.35 : 1;
  each(p, p.w, 8.5, (k, i, x, room, many) => { if (!skip(k, i, many)) s.front.put('window', mat, x, k * one + sill, 0.1, { size: [Math.min(4.6, room) * big, tall, undefined], shade }); });
  const back = Math.floor(b.rng() * 2);
  each(p, p.w, 11, (k, i, x, room) => { if (k || i !== back) s.back.put('window', mat, x, k * one + sill + one * 0.1, 0.1, { size: [Math.min(4.2, room), tall * 0.82, undefined], shade }); else s.back.put('door', 'wood', x, 0, 0.1, { size: [4.6, Math.min(8, one - 0.8), undefined] }); });
  for (const [side] of free(p, s).slice(2)) for (let k = 0; k < p.storeys; k++) side.put('window', mat, b.pick([-0.2, 0, 0.2]) * p.deep, k * one + sill + one * 0.1, 0.1, { size: [4.2, tall * 0.82, undefined], shade });
}
/** What stands on the roof. */
export function aloft(b: Raise, p: Plot) {
  b.put('hatch', 'wood', p.w * b.between(-0.25, 0.25), p.h + 0.2, -p.deep * 0.2);
  if (b.rng() < 0.45) b.put('jar', BRICK, p.w * 0.36, p.h + 0.2, p.deep * b.between(-0.3, 0.3), { shade: b.between(0.95, 1.25) });
  if (b.rng() < 0.35) b.put('bench', 'wood', p.w * b.between(-0.2, 0.2), p.h + 0.2, p.deep * 0.3, { size: [5, undefined, undefined] });
}
/** The front door, near the middle. */
export function entry(b: Raise, p: Plot, s: Sides): { at: number; x: number; many: number } {
  const many = Math.max(2, Math.floor(p.w / 8.5)), at = many > 2 ? 1 + Math.floor(b.rng() * (many - 2)) : b.rng() < 0.5 ? 0 : 1, x = ((at + 0.5) / many - 0.5) * p.w * 0.96;
  s.front.put('door', 'wood', x, 0.3, 0.1, { size: [undefined, Math.min(9, p.h / p.storeys - 0.9), undefined], shade: b.between(0.9, 1.25) }).put('steps', PLASTER, x, -0.8, 0.1, { size: [5.6, undefined, 2], shade: 0.92 });
  return { at, x, many };
}

export const CITY = { w: [22, 38], deep: [24, 34], shape: 'flat', bodies: [PLASTER], roofs: [PLASTER] } as const;
export const houses: House[] = [
  {
    id: 'ebou-dar-house', name: 'White house with a balcony', weight: 4, quarter: ['city'], ...CITY, storeys: [3, 4],
    says: [WHITE, ARCHED, FLAT, { what: 'A balcony caged in scrolled iron, painted white, so that nobody inside is seen.', basis: 'inferred', src: [{ book: 'LoC', ch: 13 }, { book: 'ACoS', ch: 14 }, { book: 'ACoS', ch: 23 }], why: 'Told of palaces and of the grander houses. A small house is noted for having none, so many must.' }, { what: 'Houses go up to four storeys.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] }, OURS],
    build(b, p) {
      const s = shell(b, p), one = p.h / p.storeys, d = entry(b, p, s), up = 1 + Math.floor(b.rng() * (p.storeys - 1)), both = b.rng() < 0.4 && p.storeys > 3, low = b.rng() < 0.3;
      windows(b, p, s, (k, i) => (k === 0 && i === d.at) || (k > 0 && (k === up || both) && i === d.at));
      for (let k = 1; k < p.storeys; k++) {
        if (k === up || both) { s.front.put('window', PLASTER, d.x, k * one + 0.1, 0.1, { size: [4.6, one * 0.86, undefined] }); s.front.put(low ? 'balcony-low' : 'balcony', PLASTER, d.x, k * one - 1.6, 0.05, { size: [Math.min(13, (p.w / d.many) * 1.35), low ? undefined : one * 0.98, undefined] }); }
        s.front.bays('course', p.body, p.w, k * one - 0.9, { seen: 1.2 });
      }
      aloft(b, p);
    },
  },
  {
    id: 'ebou-dar-shop', name: 'House over a shop', weight: 3, quarter: ['city'], ...CITY, storeys: [2, 4],
    says: [WHITE, ARCHED, FLAT, { what: 'Awnings go up over the shop fronts as the streets wake.', basis: 'book', src: [{ book: 'ACoS', ch: 23 }] }, { what: 'Painted signs show the trade: a knife and a pair of scissors for a cutler, fifty kinds of fish for a fishmonger.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] }, OURS],
    build(b, p) {
      const s = shell(b, p), one = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, x = -side * p.w * 0.17, wide = Math.min(13, p.w * 0.46);
      s.front.put('opening', PLASTER, x, 0, 0.1, { size: [wide, one - 0.6, undefined] }).put('awning', b.pick(['sail', TEAL, TILE]), x, one * 0.94 - 9.4, 0.3, { size: [wide + 1.5, undefined, undefined] });
      s.front.put('door', 'wood', side * p.w * 0.32, 0.3, 0.1, { size: [4.4, one - 1, undefined] });
      windows(b, p, s, (k) => k === 0);
      for (let k = 1; k < p.storeys; k++) s.front.bays('course', p.body, p.w, k * one - 0.9, { seen: 1.2 });
      signs(s.front, side * p.w * 0.44, one + 0.4, [[b.pick(['emblem-fish', 'emblem-knife']), 'stone', 0.85]], 'wood');
      for (const at of [-0.3, 0.32]) if (b.rng() < 0.7) s.front.put('barrel', 'wood', x + at * wide, 0, 3, { shade: b.between(0.9, 1.2) });
      aloft(b, p);
    },
  },
  {
    id: 'circle-house-ebou-dar', name: 'Small house with cracked plaster', weight: 3, quarter: ['city'], ...CITY, w: [22, 32], storeys: [1, 2],
    says: [{ what: 'The house has two storeys and no balcony. Its plaster has cracked, and brick shows in places.', basis: 'book', src: [{ book: 'ACoS', ch: 23 }] }, { what: 'Near the river many houses are small, some of them run down.', basis: 'book', src: [{ book: 'ACoS', ch: 28 }] }, ARCHED, FLAT, { what: 'Some have only one storey.', basis: 'guess', why: 'So that the smaller streets vary.' }, OURS],
    build(b, p) {
      const s = shell(b, p, { wall: 2.5, shade: 0.88 }), d = entry(b, p, s);
      windows(b, p, s, (k, i) => k === 0 && i === d.at);
      for (const [side, wide] of free(p, s)) if (b.rng() < 0.75) side.put('peel', BRICK, b.between(-0.25, 0.25) * wide, b.between(-1, p.h - 10), 0.02, { size: [b.between(9, 12), b.between(8.5, 10), undefined], shade: 0.95 });
      aloft(b, p);
    },
  },
  {
    id: 'rahad-house', name: 'Tenement in the Rahad', weight: 2, quarter: ['outer'], ...CITY, w: [26, 40], deep: [26, 38], storeys: [5, 6],
    says: [
      { what: 'The buildings are blocky and crowded, five or six storeys high, and none has a balcony.', basis: 'book', src: [{ book: 'LoC', ch: 13 }, { book: 'ACoS', ch: 38 }] },
      { what: 'Much of the plaster has come off and shows red brick that is falling apart.', basis: 'book', src: [{ book: 'ACoS', ch: 38 }] },
      { what: 'Laundry is out at about one window in three.', basis: 'book', src: [{ book: 'ACoS', ch: 38 }] },
      { what: 'The door was never painted, and the roof is flat.', basis: 'inferred', src: [{ book: 'LoC', ch: 52 }, { book: 'ACoS', ch: 38 }], why: 'Told of two houses there. All are said to look alike.' },
      OURS,
    ],
    build(b, p) { tenement(b, p, true); },
  },
  {
    id: 'altaran-village-house', name: 'White village house', weight: 2, quarter: ['village'], shape: 'flat', bodies: [PLASTER], roofs: [TILE], w: [24, 42], deep: [18, 26], storeys: [1, 2],
    says: [
      { what: 'The plaster is white, and the flat roof is laid with pale reddish tile.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] },
      { what: 'There is brick under the plaster.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] },
      { what: 'A stair of masonry up the side to the roof, where things are dried and people sit in the evening.', basis: 'guess', why: 'A flat roof that is tiled is made to be walked on.' },
      OURS,
    ],
    build(b, p) {
      const s = shell(b, p, { wall: 2.3, shade: 1.5 }), d = entry(b, p, s);
      windows(b, p, s, (k, i) => k === 0 && i === d.at, 0.75);
      if (p.storeys === 1 && (p.place === 'alone' || p.place === 'right') && p.deep > 19) s.right.put('stair', p.body, 0, 0, 0, { size: [Math.min(p.deep - 1, 22), p.h, undefined], seen: 0 });
      else b.put('hatch', 'wood', 0, p.h + 0.2, 0);
      if (b.rng() < 0.6) s.front.put('bench', 'wood', d.x + (d.at ? -7 : 7), 0, 1.4, { size: [5, undefined, undefined] });
      for (let i = Math.floor(b.rng() * 3); i > 0; i--) s.front.put('jar', BRICK, d.x + (d.at ? 1 : -1) * (2.5 + i * 2.3), 0, 1.6, { shade: b.between(0.95, 1.3) });
    },
  },
];

/** A house of the Rahad. `lived`: with washing out. */
export function tenement(b: Raise, p: Plot, lived: boolean, entry: Mat = 'wood') {
  const s = shell(b, p, { wall: 2.4, shade: 0.75, dull: 0.82 }), one = p.h / p.storeys, many = Math.max(3, Math.floor(p.w / 9)), door = Math.floor(b.rng() * many);
  const tall = Math.min(5, one * 0.52);
  for (const [side, n, wide] of [[s.front, many, p.w], [s.back, Math.max(2, many - 1), p.w], ...free(p, s).slice(2).map((f) => [f[0], 2, p.deep] as const)] as const) for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * wide * 0.95;
    if (side === s.front && k === 0 && i === door) { side.put('door', entry, x, 0, 0.1, { size: [4.4, Math.min(8, one - 0.9), undefined], shade: entry === 'wood' ? 0.75 : 0.95 }); continue; }
    side.put('gap', p.body, x, k * one + one * 0.26, 0.1, { size: [undefined, tall, undefined], shade: 0.88 });
    if (lived && k > 0 && b.rng() < 0.28 && side !== s.left && side !== s.right) side.put('laundry', 'sail', x, k * one + one * 0.26 - 2.4, 0.3, { size: [Math.min(7.5, wide / n - 0.5), undefined, undefined], shade: b.between(0.72, 1) });
  }
  for (const [side, wide] of free(p, s)) for (let i = 0; i < wide / 10; i++) { const x = b.between(-0.5, 0.5) * (wide - 19), y = Math.min(p.h - 9, ((i + b.rng() * 0.8) / (wide / 10)) * (p.h - 14)), w = b.between(13, 19), h = Math.min(b.between(12, 20), p.h - y); side.put('peel', BRICK, x, y, 0.03 + i * 0.012, { size: [w, h, undefined], shade: b.between(0.78, 0.92) }); }
  b.put('hatch', 'wood', p.w * 0.2, p.h + 0.2, 0, { shade: 0.8 });
}
