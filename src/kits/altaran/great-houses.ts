// The palaces of Ebou Dar's nobles, among the shops and the inns. The books send us to only two of them by name (palaces.ts).
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import type { Building, Say } from '../format';
import { paved } from './houses';
import { domed, spired, wing } from './palaces';
import { BLUE, GREEN, PLASTER, TILE, WATER } from './stuffs';

const FLOOR = 15.5, GOLD: Mat = 'metal';
const SHARED: readonly Say[] = [
  { what: 'White palaces with columns in front stand close beside weavers’ shops, stables and inns.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
  { what: 'Domes like turnips and like pears, and sharp spires with balconies round them, in bands of red, blue or gold.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
  { what: 'Servants and kitchens are at the bottom, and the good rooms at the top, where there is a breeze.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
  { what: 'Balconies caged in white iron.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
  { what: 'Whose it is, its court, how many domes and spires it has, and all sizes.', basis: 'guess', why: 'Palaces like it are told of all over the city, but seldom one by itself.' },
];

interface Great {
  id: string; name: string; /** Its front, how deep that range is, and its storeys. */ w: number; d: number; floors: number;
  /** How far its two wings run back round the court, and how wide and high they are. */
  back: number; wing: number; low: number;
  /** Feet from the middle of the front range, and across. */
  domes: readonly (readonly [x: number, z: number, wide: number, ringed: Mat, pear?: boolean])[];
  spires: readonly (readonly [x: number, z: number, high: number, wide: number, ringed: Mat])[];
  /** Columns before the door, or columned walks upstairs. */
  walks: 'columns' | 'arcades';
}
const great = (g: Great): Building => {
  const deep = g.d + g.back, room = g.walks === 'columns' ? 30 : 12, Z = deep / 2 - room / 2;
  return {
    id: g.id, name: g.name, place: 'ebou-dar', ground: [g.w + 8, deep + room + 6], sign: null, says: SHARED,
    build(all) {
      const b = all.from(0, 0, Z - g.d / 2), s = wing(b, g.w, g.d, g.floors), H = g.floors * FLOOR, half = g.w / 2;
      paved(all, PLASTER, g.w + 4, room, 0, 0.78, 0, Z + room / 2);
      // The front: a door, screened rooms beside it, and better windows at each floor going up.
      s.front.put('portal', PLASTER, 0, g.walks === 'columns' ? 8 : 0, 0.1, { size: [18, 21, 3], seen: 0 }).put('door', 'wood', 0, g.walks === 'columns' ? 8 : 0, 0.35, { size: [6.6, 11.6, 0.75], shade: 1.35 });
      const n = Math.max(2, Math.floor((half - 14) / 15)), at = Array.from({ length: n }, (_, i) => 14 + ((i + 0.5) / n) * (half - 17));
      for (const e of [-1, 1]) for (const [i, x] of at.entries()) {
        s.front.put('screen', PLASTER, e * x, 2.4, 0.1, { size: [7.4, 10.6, undefined] });
        for (let f = 1; f < g.floors; f++) if (g.walks === 'columns' || f < g.floors - 1) { s.front.put('triple', PLASTER, e * x, f * FLOOR + 1.3, 0.1, { size: [11, 11, undefined] }); if ((i + f) % 2 === 0) s.front.put('balcony', PLASTER, e * x, f * FLOOR - 1.6, 0.05, { size: [13, 11.2, undefined] }); }
      }
      for (let f = 2; f < g.floors; f++) if (g.walks === 'columns' || f < g.floors - 1) s.front.put('triple', PLASTER, 0, f * FLOOR + 1.3, 0.1);
      if (g.walks === 'arcades') {
        const m = Math.round(g.w / 13.5), one = g.w / m;
        for (let i = 0; i < m; i++) s.front.put('arcade', PLASTER, ((i + 0.5) / m - 0.5) * g.w, (g.floors - 1) * FLOOR, 0, { size: [one, FLOOR, undefined], seen: 0 });
        s.front.put('balcony', PLASTER, 0, FLOOR * 1.5 - 1, 0.05, { size: [15, 11.4, undefined] });
      } else {
        s.front.put('terrace', PLASTER, 0, 0, 6.6, { size: [54, 8, 13.2], seen: 0 }).put('flight', PLASTER, 0, 0, 13, { size: [46, 8, 15], seen: 0 });
        for (const x of [-22, -11.5, 11.5, 22]) s.front.put('column', PLASTER, x, 8, 10.4, { size: [3.8, 25, 3.8], seen: 0 });
        s.front.put('box', PLASTER, 0, 33, 6.6, { size: [53, 3.2, 13.6], seen: 0, shade: 1.03 }).bays('parapet', PLASTER, 53, 36.2, { z: 12.2, size: [undefined, 3, undefined], seen: 0 });
      }
      for (const k of ['left', 'right'] as const) for (let f = 0; f < g.floors; f++) for (const z of [-0.28, 0, 0.28]) s[k].put('window', PLASTER, z * g.d, f * FLOOR + 2.4, 0.1, { size: [5, f ? 10.4 : 8, undefined] });
      for (let f = 1; f < g.floors; f++) for (const x of [-0.24, 0, 0.24]) s.back.put('window', PLASTER, x * (g.w - g.wing * 2), f * FLOOR + 2, 0.1, { size: [5.4, 10.6, undefined] });
      // Two wings round a court with a basin and a tree or two, shut off by a wall at the far end.
      for (const e of [-1, 1]) {
        const w = b.from(e * (half - g.wing / 2), 0, -g.d / 2 - g.back / 2 + 1), v = wing(w, g.wing, g.back - 2, g.low), many = Math.max(2, Math.floor(g.back / 20));
        for (const k of ['left', 'right'] as const) for (let i = 0; i < many; i++) for (let f = 0; f < g.low; f++) v[k].put('window', PLASTER, ((i + 0.5) / many - 0.5) * (g.back - 8), f * FLOOR + 2.2, 0.1, { size: [5, f ? 10.4 : 8, undefined] });
        v.back.put('triple', PLASTER, 0, (g.low - 1) * FLOOR + 1.3, 0.1);
      }
      const inside = g.w - g.wing * 2, court = b.from(0, 0, -g.d / 2 - g.back / 2);
      court.put('yard', YARD, 0, 0, 0, { size: [inside, 0.1, g.back], seen: 0 });
      paved(court, PLASTER, inside - 10, 10, 0.05, 0.8);
      court.put('basin', PLASTER, 0, 0, 0, { size: [20, 3, 20], seen: 0 }).put('water', WATER, 0, 2, 0, { size: [17.2, undefined, 17.2] });
      for (const e of [-1, 1]) court.tree(e * inside * 0.3, -g.back * 0.22, b.between(18, 25));
      const wall = court.from(0, 0, -g.back / 2 + 1.5, Math.PI), m = Math.ceil(inside / 14);
      for (let i = 0; i < m; i++) wall.put('garden-wall', PLASTER, ((i + 0.5) / m - 0.5) * inside, 0, 0, { size: [inside / m, 15, undefined], seen: 0 });
      for (const [x, z, wide, ringed, pear] of g.domes) {
        const base = z < -g.d / 2 ? g.low * FLOOR : H;
        if (wide > 40) { b.put('block', PLASTER, x, base, z, { size: [wide * 0.9, 9, wide * 0.9], seen: 0 }); domed(b, x, base + 9, z, wide, ringed, pear); } else domed(b, x, base, z, wide, ringed, pear);
      }
      for (const [x, z, high, wide, ringed] of g.spires) spired(b, x, z, high, wide, ringed);
    },
  };
};

export const greatHouses: readonly Building[] = [
  great({ id: 'ebou-dar-great-house', name: 'A palace with a blue-banded dome', w: 148, d: 50, floors: 4, back: 84, wing: 32, low: 3, walks: 'arcades',
    domes: [[0, 0, 48, BLUE], [-50, 0, 27, BLUE, true], [50, 0, 27, BLUE, true], [58, -84, 25, GOLD]], spires: [[-66, -27, 132, 13, BLUE], [66, -27, 132, 13, BLUE]] }),
  great({ id: 'ebou-dar-columned-palace', name: 'A palace with three pear-shaped domes', w: 124, d: 48, floors: 3, back: 66, wing: 28, low: 2, walks: 'columns',
    domes: [[0, 0, 42, GOLD, true], [-42, 0, 30, TILE, true], [42, 0, 30, TILE, true]], spires: [[-55, -26, 104, 11, TILE], [55, -26, 118, 11.5, GOLD], [-48, -82, 92, 11.2, TILE]] }),
  great({ id: 'ebou-dar-spired-palace', name: 'A palace with a tall spire', w: 106, d: 54, floors: 4, back: 70, wing: 27, low: 3, walks: 'columns',
    domes: [[-18, 0, 46, TILE], [-39, -92, 24, GREEN, true]], spires: [[36, 0, 176, 17, TILE], [-46, -30, 112, 11, BLUE]] }),
];
