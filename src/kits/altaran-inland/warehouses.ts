// The grain warehouses of So Habor, on the narrow street between the town's two walls.
import { Biome } from '../../contracts';
import { SLATE } from '../../layers/settlements/kits';
import type { Building } from '../format';

export const GRAY = `stone|${Biome.Ice}` as const;
const LANE = 12, W = 50, D = 43, H = 25, LONG = 166, T = 0.62;
export const warehouses: Building = {
  id: 'so-habor-warehouse', name: 'The grain warehouses of So Habor', place: 'so-habor', ground: [LONG + 30, 140], sign: null,
  says: [
    { what: 'The warehouses are all alike: two storeys of stone without a window, each with broad double doors of wood, shut by a bar as thick as a ceiling beam.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
    { what: 'The street, paved with stone, lies between the town’s two walls and is scarcely wider than a wagon.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
    { what: 'The roofs are slate.', basis: 'inferred', src: [{ book: 'CoT', ch: 26 }], why: 'Told of an inn in the same town.' },
    { what: 'The inner wall is the higher of the two, and both have towers.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
    { what: 'How high the walls are, how many warehouses stand in a row, and all sizes.', basis: 'guess', why: 'The book tells only that they stand on both sides of the street.' },
  ],
  build(whole) {
    const b = whole.from(0, 0, -20);
    b.put('strip', 'stone', 0, 0, 20, { size: [LONG + 10, 0.14, LANE + 2], seen: 0, shade: 0.95 });
    const wall = (z: number, turn: number, high: number) => { const at = b.from(0, 0, z, turn), s = at.walls(LONG, 11); at.put('block', GRAY, 0, 0, 0, { size: [LONG, high, 11], seen: 0, shade: T }); for (const k of ['front', 'back'] as const) { s[k].bays('ashlar-great', GRAY, LONG, 0, { size: [undefined, high, undefined], seen: 3, shade: T }); s[k].bays('batter', GRAY, LONG, 0, { size: [undefined, 6, 2.6], shade: T * 0.97 }); } s.front.bays('battlement', GRAY, LONG, high, { z: -1.2, seen: 0, shade: T }); for (const x of [-LONG / 2 + 6, 0, LONG / 2 - 6]) at.put('drum', GRAY, x, 0, 3, { size: [22, high + 10, 22], seen: 0, shade: T }).put('drum-top', GRAY, x, high + 6, 3, { size: [25.7, 8, 25.7], seen: 0, shade: T * 1.06 }); };
    wall(78, 0, 28); wall(-38, 0, 38); // the outer wall, and the inner one behind the stores
    for (const over of [0, 1]) for (let i = 0; i < 3; i++) {
      const at = b.from((i - 1) * 54, 0, over ? 26.6 + D / 2 : 13.4 - D / 2, over * Math.PI), s = at.walls(W, D), rise = 19.5;
      at.put('body', GRAY, 0, 0, 0, { size: [W, H, D], seen: 0, shade: T * 1.05 }).roof('slates', SLATE, { w: W, deep: D, rise, up: H }).gables(GRAY, { w: W, deep: D, rise, up: H, shade: T * 1.05 });
      for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? W : D; for (const f of [0, 1]) s[k].bays('ashlar', GRAY, wide, (f * H) / 2, { size: [undefined, H / 2], seen: 0, shade: T * 1.05 }); s[k].put('box', GRAY, 0, H / 2 - 0.4, 0.15, { size: [wide + 0.5, 0.8, 0.8], shade: T * 1.15 }); }
      s.front.put('barred-door', 'wood', 0, 0, 0.3, { size: [14, 11.6, undefined], shade: 1.2, seen: 0 });
    }
    const w = b.from(-62, 0.2, 20.6, 0); w.put('wagon', 'wood', 0, 0, 0, { seen: 6, shade: 1.1 }); b.put('sacks', 'sail', 20, 0.2, 17, { size: [7, 3.6, 4.4], shade: 0.8 });
  },
};
