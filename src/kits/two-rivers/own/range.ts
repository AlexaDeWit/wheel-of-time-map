// Houses of the Two Rivers that are also something else. The books are full of sheep and say little of where the wool is
// kept. These follow old English farmhouses, where the beasts lived under the same thatch. Tabac dries in sheds of its own,
// behind the houses: see src/kits/yards.
import { THATCH } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { face, shell } from '../houses';

const THATCHED: Say = { what: 'Framed in timber on a stone foundation, under high thatch.', basis: 'inferred', src: [{ book: 'EotW', ch: 1 }, { book: 'EotW', ch: 7 }], why: 'So the houses of the district are told.' };
const says = (what: string, why: string): Say[] => [THATCHED, { what, basis: 'guess', why }];
const spread = (n: number, wide: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * wide);

/** People at one end, sheep or a cow at the other, and one roof over them all. */
function longHouse(b: Raise, p: Plot) {
  const s = shell(b, p), side = b.rng() < 0.5 ? -1 : 1, byre = side * p.w * 0.27, home = -side, pane = Math.min(4.8, p.h * 0.46);
  if (p.body !== 'whitestone') face(p, s, p.body === 'wood' ? 'boards' : 'timber', p.body === 'wood' ? p.body : 'wood', 1.6);
  s.front.put('barn-door', 'wood', byre, 0, 0.35, { size: [9, Math.min(8.6, p.h - 0.8), undefined], shade: 0.9 }).put('door', 'wood', home * p.w * 0.1, 0.9, 0.3, { size: [4.4, Math.min(7.4, p.h - 1.4), undefined], shade: b.between(0.95, 1.25) }).put('steps', 'stone', home * p.w * 0.1, -0.3, 0.3, { size: [4.6, 1.2, undefined] });
  for (const x of [0.24, 0.39]) s.front.put('window', 'wood', home * x * p.w, 3, 0.3, { size: [5.2, pane, undefined] });
  for (const x of [0.12, 0.34]) s.back.put('window', 'wood', -home * x * p.w, 3, 0.3, { size: [5.2, pane, undefined] });
  s.back.put('window-small', 'wood', -byre, 4.4, 0.25).put('firewood', 'wood', -home * p.w * 0.23, 0, 0.5, { size: [6.5, 3.4, undefined] });
  s.front.put('barrel', 'wood', byre + side * 6.4, 0, 1.7);
}
/** A house with a room for the fleeces above, and a beam to haul them up by. */
function woolHouse(b: Raise, p: Plot) {
  const s = shell(b, p), floor = p.h / 2, side = b.rng() < 0.5 ? -1 : 1, at = side * p.w * 0.25;
  face(p, s, p.body === 'wood' ? 'boards' : 'timber', p.body === 'wood' ? p.body : 'wood', 1.6);
  s.front.put('barn-door', 'wood', at, 0, 0.35, { size: [8.6, Math.min(8.4, floor - 0.8), undefined], shade: 0.95 }).put('door', 'wood', -side * p.w * 0.12, 0.8, 0.3, { size: [4.2, Math.min(7.2, floor - 1.2), undefined], shade: 1.1 }).put('window', 'wood', -side * p.w * 0.35, 3, 0.3, { size: [5, Math.min(4.6, floor * 0.46), undefined] });
  s.front.put('door', 'wood', at, floor + 0.6, 0.35, { size: [4, 6.6, undefined], shade: 0.85, seen: 5 }).put('box', 'wood', at, p.h - 1.4, 2.2, { size: [0.7, 0.7, 5], shade: 0.9, seen: 2.5 });
  for (const x of [0.12, 0.35]) s.front.put('window', 'wood', -side * x * p.w, floor * 1.3, 0.3, { size: [5, Math.min(4.6, floor * 0.46), undefined] });
  for (const k of [0, 1]) for (const x of spread(3, p.w)) s.back.put(k || x !== 0 ? 'window' : 'door', 'wood', x, k || x !== 0 ? (k ? floor * 1.3 : 3) : 0.9, 0.3, { size: [k || x !== 0 ? 5 : 4.4, k || x !== 0 ? Math.min(4.6, floor * 0.46) : Math.min(7.2, floor - 1.2), undefined] });
  s.front.put('sacks', 'sail', at - side * 7.4, 0, 2, { shade: 0.95 });
}
const fits = { roofs: [THATCH] } as const;
export const range: House[] = [
  { id: 'long-house', name: 'Long house', weight: 2, ...fits, bodies: ['whitestone', 'wall', 'wood'], w: [36, 52], deep: [18, 24], storeys: [1, 1], says: says('The family lives at one end, and the beasts at the other behind wide doors.', 'Farmhouses were built so for centuries wherever winters are long.'), build: longHouse },
  { id: 'wool-house', name: 'House with a wool loft', weight: 1.2, ...fits, bodies: ['whitestone', 'wood'], w: [30, 42], deep: [20, 28], storeys: [2, 2], says: says('The fleeces lie dry above, and come down by a beam over the upper door.', 'Merchants come to the Two Rivers for wool every spring, so it has to wait somewhere.'), build: woolHouse },
];
