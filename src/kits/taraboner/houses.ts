// The ordinary houses of Tanchico, and of the villages inland.
import type { Mat } from '../../layers/settlements/kits';
import { signs, type House, type Plot, type Raise, type Say } from '../format';
import { OURS, TWIN, WHITE, LACE, book, domed, free, gabled, lamp, line, paved, rug, spread, window, worn, type Sides } from './build';
import { AMBER, BLUE, BOARD, BRICK, CREAM, CRIMSON, DARK, GREEN, INDIGO, PLASTER, RED, SILK } from './stuffs';

export const FLAT: Say = { what: 'The roof is flat.', basis: 'book', src: book(['TSR', 11]) };
const BLIND: Say = { what: 'No window looks on the street.', basis: 'book', src: book(['TSR', 11]) };
const SHAFT: Say = { what: 'Light comes down a shaft in the middle and through small openings at the back.', basis: 'guess', why: 'A house with no window to the street needs its light from somewhere. Old towns round the Mediterranean solve it with an inner court.' };
const ROOF: Say = { what: 'People use the roof: a trap door, jars, washing, and rugs out to air.', basis: 'guess', why: 'The books leave the roofs empty. Rugs are what Tarabon is known for.' };
const TIRED: Say = { what: 'Carts, houses and ships alike look in poor repair.', basis: 'book', src: book(['TSR', 11]) };

const INN: Say = { what: 'The merchant trains once kept over a dozen inns busy in this one village.', basis: 'book', src: book(['KoD', 'prologue']) };
export const CLOTHS = [[CRIMSON, SILK], [INDIGO, CREAM], [CRIMSON, INDIGO]] as const;
export function shell(b: Raise, p: Plot, wall = 2.6): Sides {
  const s = b.walls(p.w, p.deep);
  b.put('block', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' });
  paved(b, p.roof, p.w - 0.6, p.deep - 0.6, p.h, 0.9);
  for (const [side, wide] of free(p, s)) line(side, 'parapet', p.body, wide, p.h, { z: -1.1, high: wall });
  return s;
}
export function aloft(b: Raise, p: Plot, s: Sides, shaft: boolean, rugAt?: number) {
  if (shaft) b.put('lightwell', p.body, 0, p.h + 0.2, -p.deep * 0.08, { size: [Math.min(13, p.w * 0.42), undefined, Math.min(11, p.deep * 0.36)], seen: 3 });
  b.put('hatch', 'wood', p.w * (b.rng() < 0.5 ? -0.34 : 0.34), p.h + 0.2, p.deep * b.between(-0.3, 0.1));
  if (b.rng() < 0.5) for (const k of [0, 1]) b.put('jar', BRICK, p.w * 0.3 - k * 2.6, p.h + 0.2, p.deep * 0.3, { shade: b.between(0.95, 1.25) });
  if (rugAt !== undefined && b.rng() < 0.4) { const [cloth, figure] = b.pick(CLOTHS); rug(s.front, rugAt, p.h - 5.6, cloth, figure, 0.1, 1); }
  else if (b.rng() < 0.35) b.from(-p.w * 0.2, p.h + 0.2, p.deep * 0.28).put('laundry', 'sail', 0, 2, -1.9).put('laundry-poles', 'wood', 0, 2, -1.9);
}
export function entry(wall: Raise, x: number, one: number, shade = 1) { wall.put('door', 'wood', x, 0.2, 0.1, { size: [undefined, Math.min(9.4, one - 0.7), undefined], shade }).put('steps', PLASTER, x, -0.9, 0.1, { size: [5.6, undefined, 2], shade: 0.9 }); }
/** The back gives on a yard, and may have openings. */
export function behind(p: Plot, s: Sides) { const one = p.h / p.storeys, n = Math.max(2, Math.floor(p.w / 11)); for (let k = 0; k < p.storeys; k++) spread(n, p.w).forEach((x, i) => { if (!k && !i) entry(s.back, x, one); else s.back.put('vent', p.body, x, k * one + one * 0.5, 0.1, { size: [3, 2.9, undefined] }); }); }

export const CITY = { shape: 'flat', bodies: [PLASTER], roofs: [PLASTER], pitch: [0.28, 0.32] } as const;
export const houses: House[] = [
  {
    id: 'tanchico-house', name: 'House with a blind front', weight: 6, quarter: ['outer', 'city'], ...CITY, w: [22, 36], deep: [24, 34], storeys: [1, 2],
    says: [WHITE, FLAT, BLIND, TIRED, TWIN, SHAFT, ROOF, OURS],
    build(b, p) {
      const s = shell(b, p), one = p.h / p.storeys, x = p.w * b.pick([-0.25, 0, 0.25]);
      entry(s.front, x, one, b.between(0.85, 1.2)); behind(p, s);
      for (const [side, wide, k] of free(p, s)) if (k !== 'back') worn(b, side, wide, p.h, k === 'front' ? 0.8 : 1);
      if (b.rng() < 0.4) s.front.put('bench', PLASTER, x + (x > 0 ? -7 : 7), 0, 1.2, { size: [5, undefined, undefined], shade: 0.95 });
      aloft(b, p, s, p.w > 25, x > 0 ? -p.w * 0.25 : p.w * 0.27);
    },
  },
  {
    id: 'tanchico-grilled-house', name: 'House with grilled windows', weight: 3, quarter: ['city', 'inner'], ...CITY, w: [26, 40], deep: [28, 36], storeys: [2, 3],
    says: [WHITE, FLAT, TWIN, { what: 'There is nothing but the door near the ground, and fanciful iron covers the windows further up.', basis: 'inferred', src: book(['TSR', 39], ['TSR', 38]), why: 'Told of the Three Plum Court. A merchant’s court has no window but on the upper floor, and the small house that Egeanin lives in has iron on a window to its yard.' }, ROOF, OURS],
    build(b, p) {
      const s = shell(b, p, 3), one = p.h / p.storeys, n = Math.max(2, Math.floor(p.w / 10)), at = Math.floor(b.rng() * n), h = Math.min(8, one * 0.74);
      entry(s.front, spread(n, p.w)[at], one); behind(p, s); lamp(s.front, spread(n, p.w)[at] + 4.4, 5.6);
      for (let k = 1; k < p.storeys; k++) { for (const x of spread(n, p.w)) window(s.front, x, k * one + 1.2, { h }); line(s.front, 'course', p.body, p.w, k * one - 0.6, { seen: 1.5 }); }
      for (const [side, wide, k] of free(p, s)) if (k !== 'front') worn(b, side, wide, p.h, 0.5); else worn(b, side, wide, one, 0.4);
      aloft(b, p, s, p.w > 29);
    },
  },
  {
    id: 'tanchico-shop', name: 'Shop, locked up', weight: 2, quarter: ['outer', 'city'], ...CITY, w: [24, 36], deep: [26, 34], storeys: [1, 2],
    says: [WHITE, FLAT, { what: 'Iron grilles cover the doors of shops. Near the Great Circle they have been locked for good.', basis: 'book', src: book(['TSR', 46]) }, { what: 'A sign with a loom or a cup, and here and there a shop that is still open, under an awning.', basis: 'guess', why: 'The books describe no shop sign there.' }, TWIN, OURS],
    build(b, p) {
      const s = shell(b, p), one = p.h / p.storeys, e = b.rng() < 0.5 ? -1 : 1, x = -e * p.w * 0.17, wide = Math.min(12, p.w * 0.44), open = b.rng() < 0.3;
      s.front.put('opening', PLASTER, x, 0, 0.1, { size: [wide, Math.min(one - 0.5, 10.4), undefined] });
      if (!open) s.front.put('shop-grate', DARK, x, 0.1, 0.5, { size: [wide * 0.92, Math.min(8.2, one * 0.8), undefined], shade: 0.8 }); else s.front.put('awning', b.pick([CRIMSON, INDIGO, SILK]), x, one * 0.95 - 9.4, 0.3, { size: [wide + 1, undefined, undefined] });
      entry(s.front, e * p.w * 0.32, one); behind(p, s);
      if (p.storeys > 1) for (const t of spread(Math.floor(p.w / 10), p.w)) window(s.front, t, one + 1.3, { h: Math.min(7.4, one * 0.72) });
      if (p.h > 12) signs(s.front, e * p.w * 0.12, Math.min(p.h - 4.5, one + 0.2), [[b.pick(['emblem-loom', 'emblem-cup']), 'wood', 0.8]]);
      for (const [side, w, k] of free(p, s)) if (k !== 'back' && k !== 'front') worn(b, side, w, p.h, 1);
      aloft(b, p, s, false);
    },
  },
  {
    id: 'tanchico-stable', name: 'Stable', weight: 1, quarter: ['outer', 'city'], ...CITY, w: [30, 44], deep: [26, 34], storeys: [1, 1],
    says: [{ what: 'Large patches of brick show through the white plaster, and the doors are big. Straw covers a dirt floor.', basis: 'book', src: book(['TSR', 11]) }, { what: 'The roof is flat.', basis: 'guess', why: 'Like its neighbours.' }, OURS],
    build(b, p) {
      const s = shell(b, p, 2), n = p.w > 36 ? 2 : 1;
      for (const x of spread(n, p.w)) { s.front.put('opening', PLASTER, x, 0, 0.1, { size: [12.4, Math.min(10.2, p.h - 0.4), undefined] }); for (const e of [-1, 1]) s.front.put('box', 'wood', x + e * 5.1, 0.1, 0.55, { size: [3.6, 8, 0.4], shade: 0.95 }); }
      for (const [side, wide, k] of free(p, s)) worn(b, side, wide, p.h, k === 'front' ? 0.5 : 1.6);
      s.front.put('trough', 'stone', p.w * (n > 1 ? 0 : 0.36), 0, 2.4, { size: [6, undefined, undefined] }); b.put('hatch', 'wood', p.w * 0.3, p.h + 0.2, 0);
    },
  },
  {
    id: 'tanchico-mansion', name: 'Mansion under a dome', weight: 4, quarter: ['inner'], ...CITY, w: [48, 66], deep: [40, 54], storeys: [2, 3],
    says: [{ what: 'Almost as many pointed domes as towers rise over the city, and some are gilded.', basis: 'book', src: book(['TSR', 11]) }, { what: 'Palaces and the larger buildings are of stone, still white, with fine cracks all through them.', basis: 'book', src: book(['TSR', 11]) }, TWIN, { ...LACE, basis: 'inferred', why: 'Told of the Panarch’s Palace.' }, { what: 'Each great house has one dome over its hall.', basis: 'guess', why: 'The books tell of domes everywhere, but not what stands beneath them.' }, OURS],
    build(b, p) {
      const s = shell(b, p, 3.6), one = p.h / p.storeys, n = Math.max(3, Math.floor(p.w / 12) | 1), mid = (n - 1) / 2, h = Math.min(8.2, one * 0.74), xs = spread(n, p.w);
      entry(s.front, 0, one, 1.1); for (const e of [-5, 5]) lamp(s.front, e, 5.8);
      for (let k = 1; k < p.storeys; k++) { xs.forEach((x, i) => window(s.front, x, k * one + 1.2, { h, iron: i !== mid })); s.front.put('balcony', PLASTER, 0, k * one - 1.8, 0.1, { size: [Math.min(13, p.w / n), one + 0.9, undefined] }); }
      for (const [side, wide, key] of free(p, s)) { for (let k = 1; k < p.storeys; k++) line(side, 'course', p.body, wide, k * one - 0.6, { seen: 1.5 }); if (key !== 'front') { for (let k = 1; k < p.storeys; k++) for (const x of spread(2, wide)) window(side, x, k * one + 1.2, { h }); if (key === 'left') side.put('crack', PLASTER, wide * b.between(-0.3, 0.3), 0.5, 0.02, { shade: 0.9 }); } }
      entry(s.back, 0, one);
      domed(b, 0, p.h, 0, Math.min(p.w, p.deep) * b.between(0.5, 0.62), { gold: b.rng() < 0.4, top: b.rng() < 0.5 ? 'vane' : 'spike' });
    },
  },
  village('serana-house', 'Board house under glazed tile', 6, { w: [26, 40], deep: [20, 28], storeys: [1, 2] }),
  village('serana-inn', 'Roadside inn', 1, { w: [44, 60], deep: [28, 34], storeys: [2, 2] }),
];

export function village(id: string, name: string, weight: number, size: Pick<House, 'w' | 'deep' | 'storeys'>): House {
  const isInn = id === 'serana-inn';
  return {
    id, name, weight, quarter: ['village'], shape: 'gable', pitch: [0.4, 0.5], bodies: [BOARD], roofs: [RED, GREEN, BLUE], ...size,
    says: [
      { what: 'The houses are wooden, under tile in red, green or blue. This is how the village of Serana is built, far from the coast.', basis: 'book', src: book(['KoD', 'prologue']) },
      { what: 'Fires burn under laundry kettles behind the houses, and the chimneys smoke at breakfast.', basis: 'book', src: book(['KoD', 'prologue']) },
      ...(isInn ? [INN, { what: 'The sign shows a cup.', basis: 'guess', why: 'None of these inns is named.' } satisfies Say] : []),
      { what: 'Rugs hang on frames behind some houses.', basis: 'guess', why: 'Tarabon sells rugs to the whole world, and somebody weaves them.' },
      { what: 'Pitched roofs, shutters, and boards that lie over each other.', basis: 'guess', why: 'Glazed tile needs a slope to shed rain. The book gives only the wood, the tile and its colours.' }, OURS,
    ],
    build(b, p) {
      const s = b.walls(p.w, p.deep), one = p.h / p.storeys, n = Math.max(2, Math.floor(p.w / 11)), at = Math.floor(b.rng() * n), xs = spread(n, p.w * 0.97), h = Math.min(5, one * 0.5);
      b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' });
      gabled(b, p, p.roof, p.body, 'roof', p.place);
      for (const [side, wide, k] of free(p, s)) {
        for (let f = 0; f < p.storeys; f++) line(side, 'boards', p.body, wide, f * one, { high: one, seen: 3 });
        const ends = k === 'left' || k === 'right';
        for (let f = 0; f < p.storeys; f++) (ends ? spread(2, wide) : xs).forEach((x, i) => { if (!f && !ends && i === at) side.put('plain-door', 'wood', x, 0, 0.25, { shade: 0.9 }).put('steps', 'stone', x, -0.9, 0.2, { size: [undefined, undefined, 2] }); else side.put('shutters', 'wood', x, f * one + one * 0.3, 0.25, { size: [Math.min(6.4, (ends ? wide / 2 : p.w / n) - 1.6), h, undefined], shade: 1.1 }); });
      }
      for (const x of isInn ? [-0.28, 0.3] : [b.pick([-0.27, 0.27])]) b.put('chimney', 'stone', x * p.w, p.h + p.rise * 0.5, -p.deep * 0.12, { size: [undefined, p.rise * 0.5 + 4.6, undefined], seen: 0 });
      s.back.put('kettle', DARK, xs[at] + 8, 0, 9, { shade: 0.8 });
      if (isInn) { signs(s.front, xs[at] + 5, one + 1.5, [['emblem-cup', AMBER, 1]], 'wood'); lamp(s.front, xs[at] - 4, 5.6); s.front.put('bench', 'wood', xs[(at + 1) % n], 0, 1.7).put('hitchrail', 'wood', xs[(at + 1) % n], 0, 9); }
      else if (b.rng() < 0.5) { const [cloth, figure] = b.pick(CLOTHS as readonly (readonly [Mat, Mat])[]); const f = s.back.from(-xs[at] * 0.7, 0, 13, 0.3); for (const e of [-1, 1]) f.put('box', 'wood', e * 3.2, 0, 0, { size: [0.35, 8.4, 0.35], seen: 4 }); f.put('box', 'wood', 0, 8.1, 0, { size: [7, 0.3, 0.3], seen: 4 }); rug(f, 0, 1, cloth, figure, 0, 0.9); rug(f.from(0, 0, 0, Math.PI), 0, 1, cloth, figure, 0, 0.9); }
      if (b.rng() < 0.5) s.back.put('firewood', 'wood', -xs[at] * 0.5, 0, 0.5, { size: [6.4, 4, undefined] });
    },
  };
}
