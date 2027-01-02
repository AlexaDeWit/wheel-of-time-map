// The ordinary houses of a Two Rivers village.
import { BRICK, THATCH } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';

const SAYS: Say[] = [
  { what: 'Houses are frame-built under high-peaked thatch.', basis: 'book', src: [{ book: 'EotW', ch: 1 }] },
  { what: 'The walls are whitewashed, on a stone foundation.', basis: 'book', src: [{ book: 'EotW', ch: 7 }] },
  { what: 'The chimneys are brick.', basis: 'book', src: [{ book: 'EotW', ch: 7 }] },
  { what: 'Each has a front door and a back door, sash windows and shutters.', basis: 'inferred', src: [{ book: 'EotW', ch: 5 }], why: 'Told of the al’Thor farmhouse, which is called usual for the district.' },
  { what: 'Some have their timbers left bare and others are boarded. There is firewood, and a bench by the door.', basis: 'guess', why: 'So that neighbours differ.' },
];

/** What all of them share. It covers the plain house that stands here from afar: one box, one roof. */
export function shell(b: Raise, p: Plot) {
  const { w, deep, h, rise, roof, body } = p;
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
  b.roof('thatch', roof, { w, deep, rise, up: h, as: 'roof', place: p.place }).gables(body, { w, deep, rise, up: h, as: 'roof' });
  const sides = b.walls(w, deep);
  for (const k of ['front', 'back'] as const) sides[k].bays('footing', 'stone', w, 0, { size: [undefined, 1.7] });
  if (p.place !== 'middle' && p.place !== 'right') sides.left.bays('footing', 'stone', deep, 0, { size: [undefined, 1.7] });
  if (p.place !== 'middle' && p.place !== 'left') sides.right.bays('footing', 'stone', deep, 0, { size: [undefined, 1.7] });
  const at = (b.rng() < 0.5 ? -1 : 1) * w * b.between(0.24, 0.32);
  b.put('chimney-brick', BRICK, at, h + rise * 0.72, 0, { size: [undefined, rise * 0.28 + 6, undefined] });
  return sides;
}
/** Doors and windows, front and back, on each floor, and a light in the gable. */
function openings(b: Raise, p: Plot, sides: ReturnType<Raise['walls']>) {
  const { w, h, deep, rise, storeys } = p, floor = h / storeys, high = Math.min(7.6, floor - 0.9), pane = Math.min(4.8, floor * 0.46), sill = Math.min(3, floor * 0.3);
  const many = Math.max(2, Math.floor(w / 11)), at = (i: number) => ((i + 0.5) / many - 0.5) * w * 0.96, door = many > 2 ? 1 + Math.floor(b.rng() * (many - 2)) : b.rng() < 0.5 ? 0 : 1;
  for (let i = 0; i < many; i++) {
    for (const [side, mine] of [[sides.front, door], [sides.back, many - 1 - door]] as const) {
      if (i === mine) { side.put('door', 'wood', at(i), 0.9, 0.25, { size: [Math.min(4.6, w / many - 1), high, undefined], shade: b.between(0.95, 1.25) }); side.put('steps', 'stone', at(i), -0.3, 0.3, { size: [4.6, 1.2, undefined] }); }
      else side.put('window', 'wood', at(i), sill, 0.28, { size: [Math.min(6, w / many - 0.6), pane, undefined] });
      for (let k = 1; k < storeys; k++) side.put('window', 'wood', at(i), k * floor + floor * 0.3, 0.28, { size: [Math.min(6, w / many - 0.6), pane, undefined] });
    }
  }
  for (const [side, free] of [[sides.left, p.place === 'alone' || p.place === 'left'], [sides.right, p.place === 'alone' || p.place === 'right']] as const) if (free) {
    side.put('window-small', 'wood', 0, h + rise * 0.2, 0.05);
    if (deep > 18) for (let k = 0; k < storeys; k++) side.put('window', 'wood', 0, k * floor + sill, 0.28, { size: [5.4, pane, undefined] });
  }
  // What stands by the front door, to one side of it.
  const spare = at(door === 0 ? many - 1 : 0), front = sides.front;
  if (b.rng() < 0.55) front.put('bench', 'wood', spare, 0, 1.4, { size: [5, undefined, undefined] });
  if (b.rng() < 0.3) front.put('barrel', 'wood', at(door) + 3.9, 0, 1.6);
  if (b.rng() < 0.65) sides.back.put('firewood', 'wood', at(many - 1 - door === 0 ? many - 1 : 0), 0, 0.5, { size: [6.5, 3.4, undefined] });
}
/** An overlay on every wall that stands free. */
export function face(p: Plot, sides: ReturnType<Raise['walls']>, part: string, mat: Parameters<Raise['put']>[1], from: number) {
  const floor = (p.h - from) / p.storeys;
  for (const [side, wide, free] of [[sides.front, p.w, true], [sides.back, p.w, true], [sides.left, p.deep, p.place === 'alone' || p.place === 'left'], [sides.right, p.deep, p.place === 'alone' || p.place === 'right']] as const)
    if (free) for (let k = 0; k < p.storeys; k++) side.bays(part, mat, wide, from + k * floor, { size: [undefined, floor], seen: 0 });
}
const fits = { w: [22, 50], deep: [18, 32], storeys: [1, 2], roofs: [THATCH], says: SAYS } as const;

export const houses: House[] = [
  { id: 'whitewashed', name: 'Whitewashed house', weight: 5, bodies: ['whitestone'], ...fits, build(b, p) { openings(b, p, shell(b, p)); } },
  { id: 'timbered', name: 'Timber-framed house', weight: 4, bodies: ['whitestone', 'wall'], ...fits, build(b, p) { const s = shell(b, p); face(p, s, 'timber', 'wood', 1.5); openings(b, p, s); } },
  { id: 'boarded', name: 'Boarded house', weight: 2, bodies: ['wood'], ...fits, build(b, p) { const s = shell(b, p); face(p, s, 'boards', p.body, 1.6); openings(b, p, s); } },
];
