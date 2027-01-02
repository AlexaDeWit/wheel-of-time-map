// The ordinary houses of Bandar Eban, and two that Domani villages might have.
import type { House, Plot, Raise, Say } from '../format';
import { BANNERS, FLAT, OURS, SQUARE, WALK, balcony, boardwalk, book, clear, fly, free, hang, open, shell, windows, type Cloth, type Sides } from './build';
import { BLACK, BLUE, GOLD, GREEN, ORANGE, PINE, ROSE, TEAL, THATCH, WASH, WHITE, WOOD, YELLOW } from './mats';
import { logs } from './logs';

export const FAMILIES = ['mark-star', 'mark-gull'], TRADES = ['mark-carpet', 'mark-goblet', 'mark-fish', 'mark-candles'];
const DYES: readonly Omit<Cloth, 'mark'>[] = [{ cloth: BLUE, ink: WHITE, light: 1.25 }, { cloth: TEAL, ink: WHITE, light: 1.2 }, { cloth: GOLD, ink: BLACK, light: 1.05 }, { cloth: 'roof', ink: GOLD, light: 1.15 }, { cloth: ORANGE, ink: BLUE, light: 1.1 }, { cloth: WHITE, ink: BLUE }, { cloth: GREEN, ink: GOLD, light: 1.35 }, { cloth: ROSE, ink: WHITE, light: 1.15 }];
export const TRIMS = [WASH, WOOD, YELLOW] as const;

/** What stands on the roof, over the back half of the house. */
export function aloft(b: Raise, p: Plot, c: Pick<Cloth, 'cloth' | 'light'>, tall = b.between(17, 25)) {
  const s = b.rng() < 0.5 ? -1 : 1;
  b.put('hut', p.body, s * p.w * 0.24, p.h + 0.2, -p.deep * 0.18, { seen: 5 }).put('chimney', 'stone', -s * p.w * 0.3, p.h - 1, -p.deep * 0.32, { size: [3.6, b.between(7.5, 10), 3.2], seen: 4 });
  if (b.rng() < 0.5) b.put('barrel', WOOD, s * p.w * 0.24 + s * 4.6, p.h + 0.2, -p.deep * 0.1, { shade: 1.3 });
  fly(b, -s * p.w * b.between(0.02, 0.2), p.h, p.deep * b.between(0.15, 0.3), c, { tall, long: b.between(10, 15), turn: b.between(0.35, 0.75) });
}
/** Windows on the back and on the free ends, and a back door. */
export function rest(b: Raise, p: Plot, s: Sides, trim: Cloth['ink'], most = 3) {
  const n = Math.min(most, Math.max(2, Math.floor(p.w / 11))), at = Math.floor(b.rng() * n), o = open(p);
  windows(p, s.back, p.w, n, trim, (k, i) => !k && i === at);
  s.back.put('door', WOOD, ((at + 0.5) / n - 0.5) * p.w * 0.96, 0.4, 0.15, { size: [4.6, 6.9, undefined], shade: 1.2 });
  for (const [side, there] of [[s.left, o.left], [s.right, o.right]] as const) if (there) windows(p, side, p.deep, 2, trim, (k) => !k && (most < 3 || b.rng() < 0.5));
}
export const cloth = (b: Raise, marks: readonly string[]): Cloth => ({ ...b.pick(DYES), mark: b.pick(marks) });
/** The banner down the front takes the place of the last column of windows above the ground floor. */
export function sideBanner(p: Plot, s: Sides, x: number, c: Cloth, wide: number) { const one = p.h / p.storeys, foot = p.storeys > 2 ? one * 1.15 : one * 0.95; hang(s.front, x, foot, p.h - 1.4 - foot, c, wide); }

export const CITY = { w: [30, 38], deep: [30, 37], shape: 'flat', bodies: [WOOD, PINE, PINE], roofs: [WOOD] } as const;
const COTTAGE: Say = { what: 'The houses are of painted yellow wood under thatch, a single storey high, with shutters.', basis: 'inferred', src: book(['TGS', 37]), why: 'The gatekeeper’s cottage at Lady Chadmar’s is built so. That villages have its like is our step.' };

export const houses: House[] = [
  {
    id: 'bandar-eban-house', name: 'House with a balcony', weight: 5, quarter: ['city'], ...CITY, storeys: [3, 3],
    says: [SQUARE, { what: 'The house has three storeys.', basis: 'book', src: book(['TGS', 29]) }, { what: 'Many of the houses have balconies. Two that face each other across a street break from their supports and fall.', basis: 'book', src: book(['TGS', 29]) }, BANNERS, WALK, FLAT, OURS],
    build(b, p) {
      const trim = b.pick(TRIMS), s = shell(b, p), c = cloth(b, FAMILIES), n = 3, flip = b.rng() < 0.5 ? 0 : 2, col = (i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.96, up = 1 + Math.floor(b.rng() * 2), both = b.rng() < 0.3;
      windows(p, s.front, p.w, n, trim, (k, i) => (k ? i === flip || (i === 1 && (k === up || both)) : i === 1));
      for (const k of [1, 2]) if (k < p.storeys && (k === up || both)) balcony(p, s.front, col(1), k, Math.min(12.5, p.w * 0.36), trim === YELLOW ? WASH : trim, trim);
      s.front.put('door', WOOD, col(1), 1.05, 0.15, { size: [5, clear(p, 0).high - 0.1, undefined], shade: b.between(1.1, 1.6) });
      sideBanner(p, s, col(flip), c, 6.5); boardwalk(p, s); rest(b, p, s, trim); aloft(b, p, c);
      if (b.rng() < 0.5) s.front.put('bench', WOOD, col(2 - flip), 1.05, 1.5, { size: [5, undefined, undefined], shade: 1.3 });
    },
  },
  {
    id: 'bandar-eban-shop', name: 'House over a shop', weight: 4, quarter: ['city', 'outer'], ...CITY, storeys: [2, 3],
    says: [SQUARE, { what: 'Its banner shows the trade, as a wooden sign would in Caemlyn.', basis: 'book', src: book(['TGS', 29]) }, WALK, FLAT, { what: 'Carpets, glass and fish are among the trades.', basis: 'inferred', src: [{ book: 'Companion' }, ...book(['TGS', 32])], why: 'Carpets and glass are what Domani merchants deal in, and a quarter by the docks lives by fish.' }, OURS],
    build(b, p) {
      const trim = b.pick(TRIMS), s = shell(b, p), c = cloth(b, TRADES), flip = b.rng() < 0.5 ? 0 : 2, col = (i: number) => ((i + 0.5) / 3 - 0.5) * p.w * 0.96, side = flip ? 1 : -1, wide = Math.min(15, p.w * 0.46), x = -side * p.w * 0.17;
      windows(p, s.front, p.w, 3, trim, (k, i) => !k || i === flip);
      s.front.put('shopfront', trim, x, 1.05, 0.15, { size: [wide, clear(p, 0).high - 0.3, undefined] }).put('door', WOOD, col(flip), 1.05, 0.15, { size: [4.8, clear(p, 0).high - 0.1, undefined], shade: 1.3 });
      if (b.rng() < 0.55) s.front.put('awning', c.cloth, x, 0.2, 1.3, { size: [wide + 1, 8.4, undefined], shade: c.light });
      for (const at of [-0.38, 0.4]) if (b.rng() < 0.6) s.front.put('barrel', WOOD, x + at * wide, 1.05, 4.4, { shade: b.between(1, 1.5) });
      sideBanner(p, s, col(flip), c, 7); boardwalk(p, s); rest(b, p, s, trim); aloft(b, p, c);
    },
  },
  {
    id: 'gull-quarter-house', name: 'Old house by the docks', weight: 4, quarter: ['outer'], ...CITY, w: [18, 28], deep: [24, 32], storeys: [2, 2],
    says: [SQUARE, { what: 'The house is narrow, with two rooms on the upper floor.', basis: 'inferred', src: book(['TGS', 32]), why: 'Told of the chandler’s shop in this quarter.' }, { what: 'Broken boards, and a banner that has been mended.', basis: 'inferred', src: book(['TGS', 29]), why: 'Said of some buildings after the city’s troubles. By the docks it would be the rule.' }, { what: 'Fish dries on racks at the back.', basis: 'guess', why: 'The quarter stinks of fish, but the books speak only of its waste.' }, WALK, FLAT, OURS],
    build(b, p) {
      const s = shell(b, p, { shade: b.between(0.8, 0.95), roofShade: 0.7 }), c = cloth(b, ['mark-fish', 'mark-gull']), side = b.rng() < 0.5 ? -1 : 1;
      windows(p, s.front, p.w, 2, WOOD, (k, i) => i === (side < 0 ? 0 : 1) && (!k || p.w < 23), 1.15);
      s.front.put('door', WOOD, side * p.w * 0.24, 1.05, 0.15, { size: [4.6, clear(p, 0).high - 0.1, undefined] });
      hang(s.front, side * p.w * 0.24, p.h * 0.5 + 0.7, p.h * 0.5 - 2, { ...c, light: (c.light ?? 1) * 0.85 }, 5.4);
      boardwalk(p, s, WOOD, 4, 0.95); rest(b, p, s, WOOD); aloft(b, p, { cloth: c.cloth, light: (c.light ?? 1) * 0.8 }, b.between(13, 17));
      if (b.rng() < 0.6) s.back.put('fish-rack', WOOD, 0, 0, 7, { shade: 1.1 });
      if (b.rng() < 0.5) s.front.put('barrel', WOOD, -side * p.w * 0.2, 1.05, 3.6);
    },
  },
  {
    id: 'bandar-eban-merchant', name: 'Merchant’s house', weight: 3, quarter: ['inner'], ...CITY, w: [40, 48], deep: [38, 46], bodies: [WASH, PINE, WASH], storeys: [3, 3],
    says: [SQUARE, { what: 'Homes in the rich quarter are more lavish.', basis: 'book', src: book(['TGS', 29]) }, { what: 'It is washed white, with wooden pillars before the door.', basis: 'inferred', src: book(['TGS', 29]), why: 'Told of Lady Chadmar’s mansion, in the same quarter.' }, BANNERS, WALK, FLAT, OURS],
    build(b, p) {
      const trim = p.body === WASH ? WASH : WOOD, frame = trim === WOOD ? WASH : WOOD, s = shell(b, p, { trim: p.body }), c = cloth(b, FAMILIES), one = p.h / p.storeys, col = (i: number) => ((i + 0.5) / 4 - 0.5) * p.w * 0.96, { low, high } = clear(p, 1);
      windows(p, s.front, p.w, 4, frame, (k, i) => k === 1 || (!k && (i === 1 || i === 2)) || (k === 2 && (i === 0 || i === 3)));
      for (const i of [1, 2]) s.front.put('window-door', frame, col(i), low, 0.2, { size: [5.6, Math.min(high, 9), undefined] });
      for (const e of [-1, 1]) s.front.put('balcony', trim, e * p.w * 0.17, low - 2.2, 0, { size: [p.w * 0.34, undefined, 5.5], seen: 0 });
      for (let i = 0; i < 4; i++) s.front.put('pillar', WASH, (i / 3 - 0.5) * p.w * 0.64, 1.05, 4.6, { size: [1.8, one - 0.65, 1.8], seen: 3 });
      s.front.put('door', WOOD, 0, 1.05, 0.15, { size: [6.4, clear(p, 0).high, undefined], shade: 1.5 });
      for (const i of [0, 3]) hang(s.front, col(i), one * 1.1, p.h - one * 1.1 - 1.4, c, 7);
      boardwalk(p, s); rest(b, p, s, frame, 2); aloft(b, p, c, b.between(24, 30));
    },
  },
  {
    id: 'domani-cottage', name: 'Painted cottage under thatch', weight: 3, quarter: ['village'], shape: 'gable', bodies: [YELLOW, WASH, YELLOW], roofs: [THATCH], w: [24, 38], deep: [18, 26], storeys: [1, 1],
    says: [COTTAGE, { what: 'The fireplace is gray stone.', basis: 'inferred', src: book(['TGS', 37]), why: 'Told of the same cottage.' }, { what: 'No village of Arad Doman is described, so the rest is ours.', basis: 'guess', why: 'The books only pass through.' }],
    build(b, p) { cottage(b, p); },
  },
  {
    id: 'domani-log-house', name: 'Log house in the hills', weight: 3, quarter: ['village'], shape: 'hip', pitch: [0.42, 0.52], bodies: [WOOD], roofs: [WOOD], w: [26, 40], deep: [20, 28], storeys: [1, 1],
    says: [{ what: 'The walls are thick logs.', basis: 'inferred', src: book(['TGS', 1], ['TGS', 29]), why: 'Told of a lord’s retreat in the pine hills of the east, in a style that rich Domani favour. That poorer people build so too is our step: they have the same trees.' }, { what: 'Split shingles cover the roof.', basis: 'guess', why: 'Pine is at hand and straw is not.' }, { what: 'No village of Arad Doman is described, so the rest is ours.', basis: 'guess', why: 'The books only pass through.' }],
    build(b, p) {
      b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).hip('shake-hip', p.roof, { ...p, up: p.h, as: 'roof', shade: 1.35 });
      const s = logs(b, p.w, p.deep, p.h), n = p.w > 32 ? 4 : 3, at = 1, col = (i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.94;
      for (const side of [s.front, s.back]) for (let i = 0; i < n; i++) if (i === at) side.put('door', WOOD, col(i), 0.5, 0.7, { size: [4.6, 7.2, undefined], shade: 1.3 }); else side.put('window', WOOD, col(i), 2.9, 0.7, { size: [5.2, 4.8, undefined], shade: 1.35 });
      for (const side of [s.left, s.right]) side.put('window', WOOD, 0, 2.9, 0.7, { size: [5.2, 4.8, undefined], shade: 1.35 });
      b.put('chimney', 'stone', p.w * (b.rng() < 0.5 ? -0.17 : 0.17), p.h + p.rise * 0.55, 0, { size: [undefined, p.rise * 0.45 + 6, undefined], seen: 4 });
      s.front.put('steps', 'stone', col(at), -0.6, 0.6, { size: [5, 1.1, undefined] });
      if (b.rng() < 0.7) s.left.put('firewood', WOOD, -p.deep * 0.2, 0, 0.8, { size: [7, 4, undefined] });
      if (b.rng() < 0.6) s.front.put('bench', WOOD, col(n - 1), 0, 2, { size: [5, undefined, undefined], shade: 1.2 });
    },
  },
];

/** One floor of painted boards under thatch. */
export function cottage(b: Raise, p: Plot) {
  const { w, deep, h, rise } = p, o = { w, deep, rise, up: h, as: 'roof' as const, place: p.place }, s = b.walls(w, deep), n = w > 31 ? 4 : 3, col = (i: number) => ((i + 0.5) / n - 0.5) * w * 0.94;
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls' }).roof('thatch', p.roof, o).gables(p.body, o);
  for (const [side, wide] of free(p, s)) { side.bays('lap', p.body, wide, 0, { size: [undefined, h], seen: 0 }); side.bays('footing', 'stone', wide, 0, { size: [undefined, 1.5] }); }
  for (const [side, at] of [[s.front, 1], [s.back, n - 2]] as const) for (let i = 0; i < n; i++) if (i === at) side.put('door', WOOD, col(i), 0.8, 0.35, { size: [4.6, 7, undefined], shade: 1.2 }).put('steps', 'stone', col(i), -0.3, 0.4, { size: [4.6, 1.1, undefined] }); else side.put('window', WOOD, col(i), 2.9, 0.35, { size: [5.4, 4.8, undefined], shade: 1.1 });
  for (const [side, wide] of free(p, s).slice(2)) { side.put('window', WOOD, wide * 0.05, 2.9, 0.35, { size: [5.2, 4.8, undefined], shade: 1.1 }).put('window-small', WOOD, 0, h + rise * 0.2, 0.05); }
  b.put('chimney', 'stone', w * (b.rng() < 0.5 ? -0.28 : 0.28), h + rise * 0.7, 0, { size: [undefined, rise * 0.3 + 6, undefined], seen: 4 });
  if (b.rng() < 0.5) s.front.put('bench', WOOD, col(n - 1), 0, 1.6, { size: [5, undefined, undefined] });
}
