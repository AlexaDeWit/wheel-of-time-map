// The great houses round the Mol Hara. Three more sides of the square have them, with inns and shops between (LoC 47). None is described one by one.
import type { House, Plot, Raise, Say } from '../../format';
import { ARCHED, free, shell, WHITE } from '../houses';
import { domed } from '../palaces';
import { BLUE, GREEN, PLASTER, TEAL, TILE } from '../stuffs';

/** They have one floor fewer than their height would hold: the rooms are tall. */
const floors = (p: Plot) => p.storeys - 1;
const SAYS: Say[] = [WHITE, ARCHED, { what: 'Grand houses stand on three sides of the Mol Hara, between inns and shops, and face the palace.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] }];
const ours = (what: string): Say => ({ what, basis: 'guess', why: 'The books describe none of them. They follow the lesser palaces: columns, screened balconies and a dome with rings of colour.' });
const LOOK = { quarter: ['inner'], shape: 'flat', bodies: [PLASTER], roofs: [PLASTER], deep: [46, 54], storeys: [5, 5] } as const;

/** Windows on the sides and back, and a moulding at each floor. */
function round(b: Raise, p: Plot) {
  const s = shell(b, p, { wall: 0 }), n = floors(p), one = p.h / n;
  s.front.bays('parapet', p.body, p.w, p.h, { z: -1.1, size: [undefined, 4], seen: 0 });
  for (const [side, wide] of free(p, s)) if (side !== s.front) side.put('box', p.body, 0, p.h, -0.65, { size: [wide, 4, 1.3], seen: 0, shade: 0.97 });
  for (const [side, wide] of free(p, s)) for (let k = 1; k < n; k++) if (side !== s.front) { const many = Math.max(2, Math.round(wide / 19)); for (let i = 0; i < many; i++) side.put('window', PLASTER, ((i + 0.5) / many - 0.5) * wide * 0.94, k * one + 1.8, 0.1, { size: [4.8, Math.min(9.6, one * 0.72), undefined] }); }
  for (let k = 1; k < n; k++) s.front.put('box', p.body, 0, k * one - 0.9, 0.15, { size: [p.w, 1.1, 0.8], seen: 1.2, shade: 1.05 });
  return { s, n, one };
}
/** Steps behind tall columns, two floors high, and a dome over the hall. */
function pillared(b: Raise, p: Plot) {
  const { s, n, one } = round(b, p), wide = Math.min(40, p.w * 0.5), cols = 4, high = one * 2;
  for (let i = 0; i < cols; i++) s.front.put('column', PLASTER, (i / (cols - 1) - 0.5) * (wide - 4), 0.6, 6.6, { size: [3.4, high - 0.6, 3.4], seen: 0 });
  s.front.put('box', PLASTER, 0, 0, 4.4, { size: [wide + 2, 0.7, 9], seen: 0, shade: 0.94 }).put('box', PLASTER, 0, high, 4.3, { size: [wide + 1, 2.8, 8.8], seen: 0, shade: 1.03 }).bays('parapet', PLASTER, wide + 1, high + 2.8, { z: 7.4, size: [undefined, 3, undefined], seen: 0 });
  s.front.put('door', 'wood', 0, 0.7, 0.1, { size: [6.6, 11.6, 0.8], shade: 1.3, seen: 0 });
  for (const x of [-1, 1]) s.front.put('screen', PLASTER, x * wide * 0.3, 2, 0.1, { size: [7.4, 9.4, undefined] });
  const out = Math.max(1, Math.round((p.w - wide) / 2 / 15)), room = (p.w - wide) / 2 / out;
  for (const x of [-1, 1]) for (let i = 0; i < out; i++) for (let k = 0; k < n; k++) { const at = x * (wide / 2 + (i + 0.5) * room); s.front.put(k ? 'triple' : 'screen', PLASTER, at, k * one + 1.3, 0.1, { size: [Math.min(k ? 13 : 10, room - 1.5), Math.min(11, one - 2), undefined] }); if (k === n - 1) s.front.put('balcony', PLASTER, at, k * one - 1.6, 0.05, { size: [Math.min(15, room - 0.5), one * 0.9, undefined] }); }
  s.front.put('triple', PLASTER, 0, 3 * one + 1, 0.1).put('balcony', PLASTER, 0, 3 * one - 1.6, 0.05, { size: [15, one * 0.9, undefined] });
  domed(b, 0, p.h + 0.2, -p.deep * 0.06, Math.min(p.deep - 8, 30 + p.w * 0.08), b.pick([TILE, GREEN, BLUE, TEAL]), b.rng() < 0.5);
}
/** A columned walk along the whole of its top floor, where the breeze is, and a gate to the court behind. */
function walked(b: Raise, p: Plot) {
  const { s, n, one } = round(b, p), bays = Math.round(p.w / 12), m = Math.max(3, Math.round(p.w / 16));
  for (let i = 0; i < bays; i++) s.front.put('arcade', PLASTER, ((i + 0.5) / bays - 0.5) * p.w, (n - 1) * one, 0, { size: [p.w / bays, Math.max(11.6, one), undefined], seen: 0 });
  const gate = m >> 1;
  for (let i = 0; i < m; i++) {
    const x = ((i + 0.5) / m - 0.5) * p.w * 0.97;
    if (i === gate) s.front.put('opening', PLASTER, x, 0, 0.1, { size: [13, 11.6, undefined], seen: 0 }).put('barn-door', 'wood', x, 0, 0.16, { size: [8.6, 8.8, undefined], shade: 1.1 }); else s.front.put('screen', PLASTER, x, 2, 0.1, { size: [8, 9, undefined] });
    for (let k = 1; k < n - 1; k++) { s.front.put('triple', PLASTER, x, k * one + 1.3, 0.1, { size: [11.5, Math.min(11, one - 2), undefined] }); if (k === 1 ? i === gate : i !== gate) s.front.put('balcony', PLASTER, x, k * one - 1.6, 0.05, { size: [13.4, one * 0.9, undefined] }); }
  }
  for (const x of [-1, 1]) domed(b, x * (p.w / 2 - 13), p.h + 0.2, -p.deep * 0.12, 22, b.pick([TILE, GREEN, BLUE]), true);
}

export const great: House[] = [
  { id: 'ebou-dar-pillared-house', name: 'Great house with columns', weight: 1, ...LOOK, w: [72, 100], build: pillared, says: [...SAYS, ours('Four columns two floors high stand before the door, and a pointed dome over the hall.')] },
  { id: 'ebou-dar-walked-house', name: 'Great house with a walk on top', weight: 1, ...LOOK, w: [60, 96], build: walked, says: [...SAYS, ours('The top floor opens on the square in a row of arches, and a gate below leads to a court.')] },
];
