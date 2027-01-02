// More of the houses that a Cairhienin town would have. None is described in the books. They keep to what is told, stone in
// straight lines and sharp angles, and vary what a strict builder may: how wide a house is, how high, and what it is for.
// Blind fronts with one gate and a court within are how town houses were built in Rome, Beijing and Fez.
import { Biome } from '../../../contracts';
import { DARK, SLATE, type Mat } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { level, openings, slated, smoke, stonework } from '../houses';

const MADE = (what: string, why: string): Say[] => [
  { what, basis: 'guess', why },
  { what: 'Stone in straight lines and sharp angles, like the rest of the city.', basis: 'inferred', src: [{ book: 'TGH', ch: 25 }], why: 'The books describe the city and no house like this one.' },
];
const COUNTRY: Say[] = [{ what: 'Dark stone under slate, and every building in line with the next.', basis: 'inferred', src: [{ book: 'TGH', ch: 20 }, { book: 'ACoS', ch: 4 }], why: 'So the villages and farms are told. This building is not.' }];
/** Houses as their lords would show them, and no two alike. Which house has which colours here means nothing. */
const COLOURS: readonly (readonly [Mat, number])[] = [[`roof|${Biome.Rock}`, 1.5], [`roof|${Biome.Ocean}`, 1.8], [`roof|${Biome.Jungle}`, 1.8], [`roof|${Biome.Beach}`, 1.15], ['whitestone', 1]];
const LOW = [0.19, 0.21] as const, STONE = ['stone', DARK, 'stone'] as const, at = (i: number, n: number, wide: number) => ((i + 0.5) / n - 0.5) * wide * 0.94;

/** One room wide and very deep, squeezed between two others. */
function narrow(b: Raise, p: Plot) {
  const walls = slated(b, p), { front, back } = walls, floor = p.h / p.storeys, tall = Math.min(7.6, floor - 2.6), side = b.rng() < 0.5 ? -1 : 1;
  front.put('doorway', 'stone', side * p.w * 0.23, 0.3, 0.3, { size: [5.4, Math.min(11, floor - 0.6), undefined], seen: 4 }).put('door', 'wood', side * p.w * 0.23, 0.3, 0.3, { size: [3.1, Math.min(8.4, (floor - 0.6) * 0.77), undefined], seen: 4 });
  front.put('shopfront', 'stone', -side * p.w * 0.2, 0.2, 0.5, { size: [7.6, Math.min(8.6, floor - 0.9), undefined], seen: 4 });
  for (let s = 0; s < p.storeys; s++) for (const x of [-0.25, 0.25]) { if (s) front.put('window', 'stone', x * p.w, s * floor + 1.9, 0.22, { size: [3.6, tall, undefined], seen: 3 }); back.put('window', 'stone', x * p.w, s * floor + 1.9, 0.22, { size: [3.2, tall * 0.9, undefined], seen: 3 }); }
}
/** All that shows is a wall with a gate in it. The family looks inwards, to a court nobody else sees. */
function court(b: Raise, p: Plot) {
  const walls = level(b, p), { front, back } = walls, floor = p.h / p.storeys, tall = Math.min(7.6, floor - 2.6), n = 5, [colour, shade] = b.pick(COLOURS);
  front.put('court-gate', 'stone', 0, 0, 0.3, { size: [13, Math.min(13.4, p.h - 4), undefined], seen: 6 });
  for (const s of [-1, 1]) front.put('slashes', colour, s * 9, 1.6, 0.35, { size: [undefined, Math.min(10, p.h - 6), undefined], shade, seen: 5 });
  for (let s = 0; s < p.storeys; s++) for (let i = 0; i < n; i++) {
    if (s && i !== 2) front.put('window', 'stone', at(i, n, p.w), s * floor + 1.9, 0.22, { size: [3.6, tall, undefined], seen: 3 });
    if (s || i !== 2) back.put('window', 'stone', at(i, n, p.w), s * floor + 1.9, 0.22, { size: [3.8, tall, undefined], seen: 3 });
  }
  if (p.h - floor > 15) front.put('balcony', 'stone', 0, floor + 1.8, 0.25, { size: [9, Math.min(11.6, p.h - floor - 4.4), 3.6], seen: 4 });
  back.put('doorway', 'stone', 0, 0.3, 0.3, { size: [6, Math.min(11.2, floor - 0.6), undefined], seen: 4 }).put('door', 'wood', 0, 0.3, 0.3, { size: [3.45, Math.min(8.6, (floor - 0.6) * 0.77), undefined], seen: 4 });
}
/** The city's watch, at a corner where two great streets cross: slits below, and a walk behind the parapet. */
function guards(b: Raise, p: Plot) {
  const walls = level(b, p), floor = p.h / p.storeys, lit = p.place === 'alone' ? (['front', 'left', 'right', 'back'] as const) : (['front', 'back'] as const);
  for (const k of lit) { const long = k === 'front' || k === 'back', wide = long ? p.w : p.deep; for (let s = 0; s < p.storeys; s++) for (const x of [-0.3, 0.3]) walls[k].put(s ? 'window' : 'slits', 'stone', x * wide, s * floor + (s ? 1.9 : 4.4), 0.22, { size: s ? [3.4, Math.min(7.4, floor - 2.6), undefined] : [5.4, 3.6, undefined], seen: 3 }); }
  for (const w of [walls.front, walls.back]) w.put('doorway', 'stone', 0, 0.3, 0.3, { size: [6, Math.min(11, floor - 0.6), undefined], seen: 4 }).put('door', 'wood', 0, 0.3, 0.3, { size: [3.45, Math.min(8.4, (floor - 0.6) * 0.77), undefined], seen: 4 });
  for (const s of [-1, 1]) walls.front.put('pier', 'stone', s * (p.w / 2 - 1.4), 0, 0.2, { size: [2.4, p.h, 2.4], seen: 4 });
}
/** Grain: thick walls, air through slits under every floor, and a hoist for the sacks. */
function grain(b: Raise, p: Plot) {
  const walls = slated(b, p), floor = p.h / p.storeys, n = Math.max(3, Math.round(p.w / 12));
  for (const k of ['front', 'back'] as const) {
    for (let s = 0; s < p.storeys; s++) for (let i = 0; i < n; i++) { const x = at(i, n, p.w); if (Math.abs(x) > 7.5) walls[k].put('slits', 'stone', x, (s + 1) * floor - 6.2, 0.25, { seen: 3 }); }
    walls[k].put('barn-door', 'wood', 0, 0.1, 0.35, { size: [10, Math.min(10, floor - 0.8), undefined], shade: 0.9 });
  }
  if (p.h - floor > 10.4) walls.front.put('hoist', 'wood', 0, floor + 0.6, 0.2, { size: [6, Math.min(11, p.h - floor - 2), undefined] });
}
/** One high room with a threshing floor between two doors, so that the wind blows through. */
function barn(b: Raise, p: Plot) {
  const { w, deep, h, rise } = p;
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
  b.hip('slate-hip', p.roof, { w, deep, rise, up: h, as: 'roof' });
  const walls = stonework(b, p);
  for (const k of ['front', 'back'] as const) { walls[k].put('barn-door', 'wood', 0, 0.1, 0.35, { size: [10.4, Math.min(10, h - 2.6), undefined], shade: 0.95 }); for (const s of [-1, 1]) walls[k].put('slits', 'stone', s * (w / 2 - 5.4), h * 0.42, 0.25, { size: [5, undefined, undefined], seen: 3 }); }
}
/** The best house of a village: wider, higher, and with its steps exactly in the middle. */
function elder(b: Raise, p: Plot) { const walls = slated(b, p); openings(b, p, walls); walls.front.put('plaque', 'metal', 4.6, 6, 0.35, { shade: 0.8 }); smoke(b, p, p.h + p.rise * 0.1); }

export const range: House[] = [
  { id: 'narrow-house', name: 'Narrow house with a shop', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], bodies: STONE, quarter: ['city'], weight: 2, w: [23, 26], deep: [32, 42], storeys: [3, 5], says: MADE('One room wide, deep and high.', 'Ground by a good street is dear in any city, and here nobody may build out over it.'), build: narrow },
  { id: 'court-house', name: 'House round a hidden court', shape: 'flat', pitch: LOW, roofs: [SLATE], bodies: STONE, quarter: ['city', 'inner'], weight: 1.5, w: [44, 56], deep: [34, 44], storeys: [2, 3], says: [...MADE('A blind ground floor with one gate. The garden is known to guests only.', 'People who play Daes Dae’mar don’t let the street see in.'), { what: 'Slashes of a lord’s colours hang by the gate.', basis: 'inferred', src: [{ book: 'TGH', ch: 25 }], why: 'Nobles here wear their colours as slashes across the chest. That a gate has them too is our guess.' }], build: court },
  { id: 'guard-house', name: 'Guard house', shape: 'flat', pitch: LOW, roofs: [SLATE], bodies: STONE, quarter: ['city'], weight: 0.25, w: [26, 34], deep: [30, 40], storeys: [2, 2], says: MADE('Slits below and windows above, with a walk round the roof.', 'A city with a guard needs somewhere to keep it, and there is no better place than a crossing.'), build: guards },
  { id: 'grain-hall', name: 'Grain hall', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], bodies: ['stone', DARK], quarter: ['city'], weight: 0.6, w: [34, 42], deep: [34, 44], storeys: [2, 4], says: MADE('Thick walls with slits for air, and a hoist for the sacks.', 'The city lives on grain that comes up the river, and it has to lie dry somewhere.'), build: grain },
  { id: 'threshing-barn', name: 'Threshing barn', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], bodies: ['stone', DARK], quarter: ['village'], weight: 0.7, w: [34, 46], deep: [26, 34], storeys: [1, 2], says: [{ what: 'Two wide doors face each other, and the grain is beaten out between them.', basis: 'guess', why: 'Every village that grows wheat threshes it, and wind carries off the chaff.' }, ...COUNTRY], build: barn },
  { id: 'elders-house', name: 'Large village house', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], bodies: STONE, quarter: ['village'], weight: 0.8, w: [36, 46], deep: [28, 36], storeys: [2, 2], says: [{ what: 'Five windows across, and the door exactly in the middle.', basis: 'guess', why: 'Somebody in every village can afford more room than the rest.' }, ...COUNTRY], build: elder },
];
