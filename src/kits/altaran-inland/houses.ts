// Ordinary houses away from the coast: river stone under thatch, and stone or brick under tile in the towns.
import { Biome } from '../../contracts';
import { BRICK, SLATE, THATCH, TILE } from '../../layers/settlements/kits';
import type { Mat } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';

type Sides = ReturnType<Raise['walls']>;
export const SIZES: Say = { what: 'Sizes, chimneys, and which house has what.', basis: 'guess', why: 'So that neighbours differ.' };
export const free = (p: Plot, s: Sides) => ([[s.front, p.w, true], [s.back, p.w, true], [s.left, p.deep, p.place === 'alone' || p.place === 'left'], [s.right, p.deep, p.place === 'alone' || p.place === 'right']] as const).filter((x) => x[2]);

/** One box and one roof, as the plain house has, with a face of stone if it has one, a footing and a chimney. */
export function shell(b: Raise, p: Plot, { roof, face, chimney = 'chimney', stack = 'stone', shade = 1 }: { roof: string; face?: string; chimney?: string; stack?: Mat; shade?: number }): Sides {
  const { w, deep, h, rise } = p, s = b.walls(w, deep), floor = h / p.storeys;
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls', shade });
  b.roof(roof, p.roof, { w, deep, rise, up: h, as: 'roof', place: p.place }).gables(p.body, { w, deep, rise, up: h, as: 'roof', shade });
  for (const [side, wide] of free(p, s)) {
    if (face) for (let k = 0; k < p.storeys; k++) side.bays(face, p.body, wide, k * floor, { size: [undefined, floor], seen: 0, shade });
    side.bays('footing', 'stone', wide, 0, { size: [undefined, 1.6], shade: 0.9 });
  }
  b.put(chimney, stack, (b.rng() < 0.5 ? -1 : 1) * w * b.between(0.22, 0.32), h + rise * 0.6, deep * 0.08, { size: [undefined, rise * 0.4 + 5, undefined], shade: 0.95 });
  return s;
}
interface Look { door: string; window: string; wide: number; tall: number; pane: Mat; grille?: boolean; laundry?: number; /** What of the front, downstairs, is taken by something else. */ skip?: (x: number) => boolean }
/** A door near the middle and windows in rows. Returns where the door is. */
export function openings(b: Raise, p: Plot, s: Sides, { door, window, wide, tall, pane, grille, laundry = 0, skip }: Look): number {
  const floor = p.h / p.storeys, many = Math.max(2, Math.floor(p.w / (wide + 4))), at = (i: number, n = many, w = p.w) => ((i + 0.5) / n - 0.5) * w * 0.95, mine = skip ? (skip(at(0)) ? many - 1 : 0) : many > 2 ? 1 + Math.floor(b.rng() * (many - 2)) : b.rng() < 0.5 ? 0 : 1;
  const one = (side: Raise, x: number, k: number, front: boolean) => {
    side.put(window, pane, x, k * floor + floor * 0.3, 0.28, { size: [wide, tall, undefined], shade: pane === 'wood' ? 1.2 : 1 });
    if (grille && !k) side.put('grille', front ? 'whitestone' : 'metal', x, floor * 0.3 - 0.2, 0.3, { size: [wide + 0.4, tall + 0.4, undefined] });
    if (laundry && k && b.rng() < laundry) side.put('laundry', 'sail', x, k * floor + floor * 0.3 - 2.6, 0.5, { size: [6, undefined, undefined], shade: b.between(0.85, 1.05) });
  };
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < many; i++) {
    if (k || (i !== mine && !skip?.(at(i)))) one(s.front, at(i), k, true);
    if (k || i !== many - 1 - mine) one(s.back, at(i), k, false); else s.back.put('door', 'wood', at(i), 0.4, 0.25, { size: [4.2, Math.min(7.4, floor - 1), undefined], shade: 0.95 });
  }
  for (const [side] of free(p, s).slice(2)) for (let k = 0; k < p.storeys; k++) one(side, b.pick([-0.18, 0, 0.18]) * p.deep, k, false);
  s.front.put(door, 'wood', at(mine), 0.5, 0.3, { size: [4.6, Math.min(7.8, floor - 0.8), undefined], shade: b.between(1, 1.3) }).put('steps', 'stone', at(mine), -0.5, 0.3, { size: [4.6, 1.2, undefined] });
  return at(mine);
}

export const houses: House[] = [
  {
    id: 'salidar-house', name: 'House of river stone', weight: 5, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [26, 44], deep: [20, 28], storeys: [1, 2],
    says: [
      { what: 'Salidar’s houses are of rounded stones from the river, under thatch.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
      { what: 'Trees grew close against the walls of some, and stumps were left before others.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
      SIZES,
    ],
    build(b, p) {
      const s = shell(b, p, { roof: 'thatch', face: 'cobble' }), x = openings(b, p, s, { door: 'door', window: 'window', wide: 4.8, tall: 4, pane: 'wood' });
      if (b.rng() < 0.4) s.front.put('stump', 'wood', x + (x > 0 ? -9 : 9), 0, 6, { size: [3.6, 1.4, 3.6], shade: 1.3 });
      if (b.rng() < 0.5) s.back.put('firewood', 'wood', -x, 0, 0.9, { size: [6.5, 3.4, undefined] });
      if (b.rng() < 0.5) s.front.put('barrel', 'wood', x + 4, 0, 1.7);
    },
  },
  {
    id: 'altara-farm', name: 'Farmhouse of pale stone', weight: 3, quarter: ['village'], pitch: [0.38, 0.44], bodies: ['stone'], roofs: [TILE], w: [36, 54], deep: [20, 26], storeys: [1, 1],
    says: [
      { what: 'The farmhouse is wide and roofed in tile, though the barns beside it make do with thatch.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
      { what: 'Farms have low houses and barns of pale stone.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'CoT', ch: 29 }] },
      SIZES,
    ],
    build(b, p) {
      const s = shell(b, p, { roof: 'tiles', face: 'ashlar', shade: 1.15 }), x = openings(b, p, s, { door: 'door', window: 'window', wide: 4.7, tall: 4.2, pane: 'wood' });
      s.front.put('bench', 'wood', x + (x > 0 ? -8 : 8), 0, 1.6);
      if (b.rng() < 0.6) for (const e of [0, 2.5]) s.front.put('jar', BRICK, x - 4.4 - e, 0, 1.9, { shade: 1.1 });
      if (b.rng() < 0.6) s.back.put('firewood', 'wood', -x, 0, 0.9);
    },
  },
  {
    id: 'jurador-house', name: 'Town house of stone', weight: 4, quarter: ['city'], pitch: [0.38, 0.44], bodies: ['stone'], roofs: [TILE], w: [24, 38], deep: [22, 30], storeys: [2, 2],
    says: [
      { what: 'Jurador is all stone under reddish tile, and its houses have two storeys.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
      { what: 'Iron screens guard the lower windows of most houses. Some are painted white.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
      { what: 'Shops set out their goods on a narrow table in the street.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
      SIZES,
    ],
    build(b, p) {
      const s = shell(b, p, { roof: 'tiles', face: 'ashlar' }), x = openings(b, p, s, { door: 'arch-door', window: 'arch-window', wide: 4.2, tall: 6, pane: 'wood', grille: b.rng() < 0.8 });
      if (b.rng() < 0.45) s.front.put('table', 'wood', x + (x > 0 ? -7.5 : 7.5), 0, 3.4, { size: [6, undefined, undefined], shade: 1.2 });
      if (b.rng() < 0.4) s.front.put('barrel', 'wood', x + 4.3, 0, 2).put('barrel', 'wood', x + 6.8, 0, 2.3);
    },
  },
  {
    id: 'maderin-house', name: 'Town house of brick', weight: 3, quarter: ['city'], pitch: [0.38, 0.44], bodies: [BRICK], roofs: [TILE], w: [24, 38], deep: [24, 32], storeys: [3, 4],
    says: [
      { what: 'Most buildings on Maderin’s main street are of brick with tile roofs, three or four storeys high.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
      { what: 'The rich have large lamps over arched doorways. Where the poor live, washing hangs at almost every window.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
      SIZES,
    ],
    build(b, p) {
      const rich = b.rng() < 0.5, s = shell(b, p, { roof: 'tiles', chimney: 'chimney-brick', stack: BRICK }), x = openings(b, p, s, { door: rich ? 'arch-door' : 'door', window: 'arch-window', wide: 3.9, tall: 5.6, pane: rich ? 'whitestone' : 'wood', laundry: rich ? 0 : 0.7 });
      const floor = p.h / p.storeys;
      if (rich) s.front.put('lantern', 'metal', x, floor * 1.02 - 0.4, 0.2, { size: [0.9, 2.4, 1.9], shade: 0.5 }).put('lamplight', 'glow', x, floor * 1.02 - 0.25, 1.45, { size: [0.6, 1.1, 0.6], seen: 1 });
      for (let k = 1; k < p.storeys; k++) s.front.put('box', 'stone', 0, k * floor - 0.4, 0.1, { size: [p.w, 0.7, 0.7], shade: 1.05, seen: 1.2 });
    },
  },
  {
    id: 'malden-house', name: 'House in Malden', weight: 2, quarter: ['city'], pitch: [0.6, 0.7], bodies: [`stone|${Biome.Ice}`, 'wood'], roofs: [SLATE], w: [26, 40], deep: [22, 30], storeys: [2, 2],
    says: [
      { what: 'The roofs are slate, and as many of the houses under them are timber as stone.', basis: 'book', src: [{ book: 'CoT', ch: 9 }] },
      { what: 'The houses have two storeys, of gray stone like that of the town’s walls.', basis: 'guess', why: 'The book names neither.' },
      SIZES,
    ],
    build(b, p) {
      const wood = p.body === 'wood', s = shell(b, p, { roof: 'slates', face: wood ? 'boards' : 'ashlar', shade: wood ? 1.15 : 0.66 });
      openings(b, p, s, { door: 'door', window: 'window', wide: 4.8, tall: 4.6, pane: 'wood' });
      if (b.rng() < 0.4) s.back.put('firewood', 'wood', 0, 0, 0.9);
    },
  },
];
