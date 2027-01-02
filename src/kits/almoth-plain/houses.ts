// The ordinary houses of Almoth Plain: white plaster over stone, in villages round a green.
import { PLASTER, THATCH, type Mat } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';
import { KEYS, open, spread, type Side } from '../toman-head/build';
import { BLUE, DRIFT, PALE, WOOD } from '../toman-head/mats';

export const SAYS: Record<'plaster' | 'thatch' | 'rest', Say> = {
  plaster: { what: 'White plaster covers the stone here, as it does on almost every building of the plain.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
  thatch: { what: 'The roof is thatched.', basis: 'guess', why: 'No roof there is described. The plain is open grassland with straw at hand, and when the Whitecloaks come houses burn in columns of smoke.' },
  rest: { what: 'One storey, where the plaster has worn through, sloping props against some walls, and shutters in different paints.', basis: 'guess', why: 'The book gives the walls alone. The rest is what such a house needs, and lets neighbours differ.' },
};
const PAINTS: readonly Mat[] = [WOOD, DRIFT, BLUE];
export interface Main { w: number; deep: number; h: number; rise: number; storeys: number; place?: Plot['place']; body?: Mat; roof?: Mat }
/** Walls and thatch, the stone foot, chimneys at `stacks` (shares of the width), and worn places. */
export function shell(b: Raise, { w, deep, h, rise, place = 'alone', body = PLASTER, roof = THATCH }: Main, stacks: readonly number[], plot = false): ReturnType<Raise['walls']> {
  const s = b.walls(w, deep), t = { w, deep, rise, up: h, as: plot ? ('roof' as const) : undefined };
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: plot ? 'walls' : undefined, seen: 0 }).roof('thatch', roof, { ...t, place }).gables(body, t);
  for (const [k, wide] of open(place, { w, deep })) s[k].bays('footing', PALE, wide, 0, { size: [undefined, 1.5], shade: 0.45 });
  for (const x of stacks) b.put('chimney', 'stone', x * w, h + rise * 0.62, 0, { size: [undefined, rise * 0.38 + 6, undefined], seen: 0 });
  return s;
}
/** A patch of bare stone low on a wall, clear of what stands at `taken`. */
export function worn(wall: Raise, b: Raise, wide: number, taken: readonly number[], share = 0.5) {
  for (let x = -wide / 2 + 3.6; x < wide / 2 - 3.5; x += 2) if (taken.every((t) => Math.abs(t - x) > 6) && b.rng() < share) { wall.put('bare-stone', 'stone', x, b.between(1.2, 2.4), 0, { size: [b.between(4, 6.4), b.between(2.8, 4.6), undefined] }); return; }
}
function house(b: Raise, p: Plot, byre: boolean) {
  const { w, h, deep, place } = p, s = shell(b, p, [b.pick([-1, 1]) * (byre ? 0.05 : b.between(0.2, 0.3))], true), wood = b.pick(PAINTS), many = Math.max(2, Math.floor(w / 11)), xs = spread(many, w * 0.94), door = byre ? 0 : Math.floor(b.rng() * many), pane = Math.min(4.6, h * 0.46);
  const put = (k: Side, x: number) => s[k].put('window', wood, x, h * 0.32, 0.1, { size: [Math.min(6, w / many - 1), pane, undefined], shade: 1.1 });
  const big = byre ? xs[many - 1] - 1 : Infinity;
  xs.forEach((x, i) => {
    if (i === door) s.front.put('door', wood, x, 0.5, 0.1, { size: [4.6, Math.min(7.4, h - 1.4), undefined], shade: 1.15 }).put('steps', 'stone', x, -0.6, 0.2, { size: [4.8, undefined, undefined] });
    else if (Math.abs(x - big) > 8) put('front', x);
    if (i % 2 || many < 3) put('back', x);
  });
  if (byre) s.front.put('barn-door', wood, big, 0.1, 0.1, { size: [8, Math.min(8.2, h - 1), undefined] });
  else worn(s.front, b, w, xs, 0.9);
  worn(s.back, b, w, xs.filter((_, i) => i % 2 || many < 3), 0.6);
  for (const k of KEYS.slice(2)) if (place === 'alone' || place === k) { if (b.rng() < 0.5) s[k].put('prop', PLASTER, deep * b.pick([-0.32, 0.32]), 0, 0); worn(s[k], b, deep, [], 0.3); s[k].put('window-small', wood, 0, h + p.rise * 0.18, 0.05); }
  const r = b.rng(), spare = xs[door === 0 ? many - 1 : 0];
  if (!byre && r < 0.5) s.front.put('bench', DRIFT, spare, 0, 1.4, { size: [5, undefined, undefined] });
  if (b.rng() < 0.5) s.back.put('firewood', WOOD, xs[many > 2 ? 2 : 0], 0, 0.5, { size: [6.5, 3.4, undefined] });
}
const fits = { bodies: [PLASTER], roofs: [THATCH], storeys: [1, 1], pitch: [0.72, 0.84] } as const;
export const houses: House[] = [
  { id: 'plain-house', name: 'White house', weight: 5, ...fits, w: [26, 42], deep: [19, 25], says: [SAYS.plaster, SAYS.thatch, SAYS.rest], build(b, p) { house(b, p, false); } },
  { id: 'long-house', name: 'House and byre under one roof', weight: 3, ...fits, w: [48, 62], deep: [20, 25], says: [SAYS.plaster, SAYS.thatch, SAYS.rest, { what: 'People and cattle live under one roof.', basis: 'guess', why: 'An old habit in cold open country, where the beasts help to warm the house.' }], build(b, p) { house(b, p, true); } },
];
