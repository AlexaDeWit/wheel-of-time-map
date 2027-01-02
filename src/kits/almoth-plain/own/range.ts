// More of what stands on Almoth Plain. None of it is described in the books, which give the white plaster and no more. The plain has had no
// king for three hundred years. Farms there look after themselves, and the barns and walls come from the farms of Galloway and Jutland.
import type { House, Plot, Raise, Say } from '../../format';
import { KEYS, open, spread } from '../../toman-head/build';
import { BLUE, DRIFT, PALE, WOOD } from '../../toman-head/mats';
import { PLASTER, THATCH } from '../../../layers/settlements/kits';
import { SAYS, shell, worn } from '../houses';

const MADE = (what: string, why: string): Say[] => [SAYS.plaster, { what, basis: 'guess', why }, { what: 'The thatch, the sizes, and where doors and windows are.', basis: 'guess', why: 'The book gives the walls alone.' }];

/** Hay above, a threshing floor between two great doors, and slits to let the air through. */
function barn(b: Raise, p: Plot) {
  const s = shell(b, p, [], true), x = b.pick([-0.12, 0.12]) * p.w, high = Math.max(7.5, Math.min(11.5, p.h - 1));
  for (const [wall, at] of [[s.front, x], [s.back, -x]] as const) wall.put('barn-door', WOOD, at, 0.1, 0.1, { size: [11, high, undefined], shade: 1.1 });
  for (const t of spread(Math.round(p.w / 9), p.w * 0.94)) { if (Math.abs(t - x) > 7.5) s.front.put('window-small', DRIFT, t, 5, 0.05); if (Math.abs(t + x) > 7.5) s.back.put('window-small', DRIFT, t, 5, 0.05); }
  worn(s.front, b, p.w, [x - 4, x + 4], 0.8);
  for (const k of KEYS.slice(2)) if (p.place === 'alone' || p.place === k) { s[k].put('prop', PLASTER, p.deep * 0.3, 0, 0).put('barn-door', WOOD, 0, p.h * 0.98, 0.05, { size: [7.8, 7.4, undefined], seen: 4 }); }
  s.front.put('haystack', THATCH, -x * 2.8, 0, 7.4, { size: [12.4, 10.9, 12.4] });
}
/** A house behind its own wall, with one gate to shut at night. */
function walled(b: Raise, p: Plot) {
  const s = shell(b, p, [-0.3, 0.3], true), wood = b.pick([WOOD, DRIFT, BLUE]), floor = p.h / p.storeys, n = Math.max(3, Math.floor(p.w / 11)), xs = spread(n, p.w * 0.94), at = Math.floor(n / 2);
  for (let k = 0; k < p.storeys; k++) xs.forEach((x, i) => { if (k || i !== at) { s.front.put('window', wood, x, k * floor + floor * 0.32, 0.1, { size: [5.4, Math.min(4.6, floor * 0.46), undefined], shade: 1.1 }); s.back.put('window', wood, x, k * floor + floor * 0.32, 0.1, { size: [5.2, Math.min(4.4, floor * 0.44), undefined], shade: 1.1 }); } });
  for (const wall of [s.front, s.back]) wall.put('door', wood, xs[at], 0.5, 0.1, { size: [4.6, Math.min(7.4, floor - 1.4), undefined], shade: 1.15 }).put('steps', 'stone', xs[at], -0.6, 0.2, { size: [4.8, undefined, undefined] });
  for (const [k, wide] of open(p.place, p).slice(2)) for (let f = 0; f < p.storeys; f++) s[k].put('window', wood, wide * 0.2, f * floor + floor * 0.34, 0.1, { size: [5, Math.min(4.4, floor * 0.44), undefined] });
  // The wall stands close before the house, so that it keeps to its own ground.
  for (const [from, to] of [[-p.w / 2, xs[at] - 5.4], [xs[at] + 5.4, p.w / 2]]) { const many = Math.max(1, Math.round((to - from) / 9)), long = (to - from) / many; for (let i = 0; i < many; i++) s.front.put('box', PALE, from + (i + 0.5) * long, 0, 8, { size: [long, 4.2 + 0.25 * (i % 2), 1.5], shade: 0.5 }); }
}
const fits = { bodies: [PLASTER], roofs: [THATCH], pitch: [0.72, 0.84] } as const;
export const range: House[] = [
  { id: 'plain-barn', name: 'Barn', weight: 1.1, ...fits, w: [34, 52], deep: [24, 30], storeys: [1, 1], build: barn, says: MADE('Great doors on both sides let the wind through to clean the grain.', 'The plain is good farmland, and a harvest needs a roof.') },
  { id: 'plain-walled-house', name: 'Farmhouse behind a wall', weight: 1.4, ...fits, w: [36, 50], deep: [22, 27], storeys: [1, 1], build: walled, says: MADE('A wall stands before the house, with a gap for a gate.', 'No army keeps the peace here, so each farm keeps its own.') },
];
