// The ordinary houses of Maerone: low, of brick or stone, under whichever roof their owner could pay for.
import { THATCH } from '../../layers/settlements/kits';
import { BRICK, SLATE, TILE } from '../andor/mats';
import { along, clad, SIDES } from '../andor/shell';
import type { House, Plot, Raise, Say } from '../format';
import { coverOf, ROOFS, SHINGLE, skinOf, TOWN } from './build';

const REST: Say = { what: 'Shutters, a stone foot, and where the door and the chimney stand.', basis: 'guess', why: 'The book tells of walls, roofs and heights, and no more.' };
/** Walls and roof, and a front with its door at `door` of `many` bays. */
function shell(b: Raise, p: Plot, many: number, door: number, pane = true) {
  const { w, deep, h, rise, place } = p, s = b.walls(w, deep), [cover, tone] = coverOf(p.roof), roof = { w, deep, rise, up: h, as: 'roof' as const }, open = SIDES.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 }).roof(cover, p.roof, { ...roof, place, shade: tone }).gables(p.body, roof);
  clad(s, p, skinOf(p.body), p.body, open); for (const k of open) s[k].bays('footing', 'stone', along(k, p), 0, { size: [undefined, 1.4], shade: 0.9 });
  const F = h / p.storeys, x = (i: number) => ((i + 0.5) / many - 0.5) * w * 0.95, wide = Math.min(6, (w * 0.95) / many - 0.8), high = Math.min(4.7, F * 0.44);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < many; i++) { if (pane && (k || i !== door)) s.front.put('window', 'wood', x(i), k * F + F * 0.31, 0.25, { size: [Math.max(4.7, wide), high, undefined] }); if (i % 2 === door % 2) s.back.put('window', 'wood', x(i), k * F + F * 0.31, 0.25, { size: [Math.max(4.7, wide), high, undefined] }); }
  s.front.put('door', 'wood', x(door), 0.5, 0.28, { size: [undefined, Math.min(7.6, F - 1.6), undefined], shade: b.between(0.95, 1.35) }).put('steps', 'stone', x(door), -0.5, 0.35);
  for (const k of ['left', 'right'] as const) if (place === 'alone' || place === k) s[k].put('window-small', 'wood', 0, h + rise * 0.2, 0.05);
  return { s, x, F };
}
const fits = { bodies: [BRICK, 'stone'] as const, pitch: [0.61, 0.68] as const };
export const houses: House[] = [
  { id: 'low-house', name: 'Low house', weight: 6, ...fits, roofs: ROOFS, w: [26, 40], deep: [22, 27], storeys: [1, 1], says: [TOWN, REST],
    build(b, p) { const n = Math.max(3, Math.round(p.w / 10.5)), d = Math.floor(b.rng() * n), { s, x } = shell(b, p, n, d); b.put('chimney-brick', BRICK, b.pick([-0.3, 0.3]) * p.w, p.h + p.rise * 0.6, 0, { size: [undefined, p.rise * 0.4 + 5, undefined], seen: 0 }); if (b.rng() < 0.5) s.front.put('bench', 'wood', x(d ? 0 : n - 1), 0, 1.5, { size: [5, undefined, undefined] }); if (b.rng() < 0.4) s.back.put('firewood', 'wood', 0, 0, 0.6, { size: [7, 3.6, undefined] }); } },
  { id: 'shop-house', name: 'House with a workshop', weight: 2, ...fits, roofs: [SHINGLE, THATCH], w: [30, 42], deep: [22, 27], storeys: [1, 1], says: [TOWN, { what: 'A wide door for a shop or a workshop beside the house’s own.', basis: 'guess', why: 'A town that lived from goods on their way between Cairhien and Tear must have had smiths, wheelwrights and stores.' }, REST],
    build(b, p) { const { s } = shell(b, p, 3, 0, false); s.front.put('barn-door', 'wood', p.w * 0.2, 0, 0.3, { size: [9, Math.min(8.6, p.h - 1), undefined], shade: 1.1 }).put('barrel', 'wood', p.w * 0.43, 0, 2); b.put('chimney-stack', BRICK, -0.3 * p.w, p.h + p.rise * 0.6, 0, { size: [undefined, p.rise * 0.4 + 6, undefined], turn: Math.PI / 2, seen: 0 }); } },
  { id: 'two-floors', name: 'House of two storeys', weight: 1, ...fits, roofs: [SLATE, TILE], w: [28, 40], deep: [22, 27], storeys: [2, 2], says: [TOWN, REST],
    build(b, p) { const n = Math.max(3, Math.round(p.w / 10.5)), { s } = shell(b, p, n, 1); for (const k of ['front', 'back'] as const) s[k].bays('band', 'stone', p.w + 0.4, p.h / 2 + 0.2); for (const x of [-0.36, 0.36]) b.put('chimney-brick', BRICK, x * p.w, p.h + p.rise * 0.6, 0, { size: [undefined, p.rise * 0.4 + 5, undefined], seen: 0 }); } },
];
