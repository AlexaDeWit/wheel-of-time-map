// Workshops. A craftsman lives in a house like anybody's, with his sign over the street and his work in the yard. So a
// trade is furniture, and suits every people's houses. Who works where in a town is in settlements/trades.ts.
import { DARK, THATCH, type Mat } from '../../layers/settlements/kits';
import { Raise, signs, type Forms, type Placed, type Plot } from '../format';
import { common } from '../common';
import * as S from '../streets/stuffs';
import type { Need } from './behind';

export const TRADES = ['smith', 'baker', 'cooper', 'wheelwright', 'carpenter', 'potter', 'tanner', 'dyer', 'stable', 'weaver'] as const;
export type Trade = (typeof TRADES)[number];
type Put = (b: Raise) => unknown;
interface Work {
  /** What the sign shows. */
  sign: readonly (readonly [part: string, mat: Mat, shade?: number])[];
  /** What stands in the yard, the most needed first. Nobody has room for all of it. */
  yard: readonly (readonly [Need, Put])[];
  /** What stands by the door, against the wall, where the front has room: its width, and no more than 3 ft deep. */
  front?: readonly [wide: number, Put];
}
const [OAK, O] = S.OAK, [OLD, A] = S.OLD, [ASH, H] = S.ASH, [IRON, I] = S.IRON, HIDE: S.Dye = [S.OCHRE[0], 0.9], CLAY: S.Dye = [S.RED[0], 0.8];
const shelter = (b: Raise) => b.put('shelter', OLD, 0, 0, 0, { shade: A * 1.15, seen: 9 });
const SHED: Need = { w: 16, d: 12.5, at: 'end' };
const one = (part: string, mat: Mat, shade: number, need: Need): readonly [Need, Put] => [need, (b) => b.put(part, mat, 0, 0, 0, { shade: shade * b.between(0.92, 1.08) })];
const cloths = [S.BLUE, S.RED, S.OCHRE, S.GREEN, S.PURPLE, S.TEAL] as const;

export const WORK: Record<Trade, Work> = {
  smith: {
    sign: [['sign-shoe', IRON, I]],
    yard: [[SHED, (b) => { shelter(b); b.put('forge', 'stone', -3.6, 0, -2.6, { shade: 0.8, seen: 6 }).put('anvil', IRON, 1, 0, 0.6, { turn: 0.5, shade: 0.8 }).put('barrel', OAK, 5, 0, -3, { shade: O }); }], one('wheels', ASH, H, { w: 11, d: 3.4, at: 'open' }), one('hitchrail', OAK, O, { w: 10, d: 4, at: 'open' })],
  },
  baker: {
    sign: [['sign-loaf', THATCH, 1.1]],
    yard: [[{ w: 7, d: 9, at: 'end' }, (b) => b.put('oven', 'whitestone', 0, 0, 0, { shade: 0.78 })], [{ w: 9, d: 3, at: 'end' }, (b) => b.put('firewood', OAK, 0, 0, -1, { shade: O * 1.1 })], one('sacks', S.SAND[0], S.SAND[1], { w: 8.4, d: 5, at: 'house' })],
  },
  cooper: {
    sign: [['sign-cask', OAK, O * 1.3]],
    yard: [[SHED, (b) => { shelter(b); b.put('casks', OAK, -2.5, 0, -1.5, { shade: O * 1.1 }).put('chopping', ASH, 4, 0, 1, { shade: H }); }], one('staves', ASH, H * 1.05, { w: 6, d: 6, at: 'open' }), one('staves', ASH, H, { w: 6, d: 6, at: 'open' }), one('casks', OAK, O, { w: 11.4, d: 7, at: 'open' })],
    front: [6.6, (b) => { for (const x of [-2.2, 0.1, 2.3]) b.put('barrel', OAK, x, 0, 1.3, { shade: O * b.between(0.9, 1.15) }); }],
  },
  wheelwright: {
    sign: [['sign-wheel', OAK, O * 1.2]],
    yard: [[SHED, (b) => { shelter(b); b.put('wheels', ASH, -1, 0, -3, { shade: H }).put('chopping', ASH, 3, 0, 1.5, { shade: H }); }], one('timber', ASH, H, { w: 15, d: 6, at: 'end' }), one('cart', ASH, H, { w: 19, d: 9, at: 'open' }), one('wheels', ASH, H, { w: 11, d: 3.4, at: 'open' })],
    front: [10.8, (b) => b.put('wheels', ASH, 0, 0, 1.3, { shade: H })],
  },
  carpenter: {
    sign: [['sign-saw', IRON, I * 1.1]],
    yard: [one('sawing', ASH, H, { w: 14, d: 6, at: 'open' }), one('timber', ASH, H, { w: 15, d: 6, at: 'end' }), [SHED, (b) => { shelter(b); b.put('timber', ASH, 0, 0, -2, { size: [11], shade: H }); }], one('timber', ASH, H, { w: 15, d: 6, at: 'open' })],
  },
  potter: {
    sign: [['sign-jug', ...CLAY]],
    yard: [one('kiln', S.RED[0], 0.75, { w: 10, d: 11, at: 'end' }), one('pot-rack', ...CLAY, { w: 10, d: 3.4, at: 'open' }), one('pot-rack', ...CLAY, { w: 10, d: 3.4, at: 'open' }), one('clay', ...CLAY, { w: 7, d: 5.4, at: 'open' }), [{ w: 9, d: 3, at: 'end' }, (b) => b.put('firewood', OAK, 0, 0, -1, { shade: O * 1.1 })]],
    front: [9.2, (b) => b.put('pot-rack', CLAY[0], 0, 0, 1.3, { shade: CLAY[1] })],
  },
  tanner: {
    sign: [['sign-hide', ...HIDE]],
    yard: [one('vats', OAK, O, { w: 14, d: 10, at: 'open' }), hides(), hides(), one('clay', S.MUD[0], S.MUD[1], { w: 7, d: 5.4, at: 'open' }), [SHED, (b) => { shelter(b); hides()[1](b); }]],
  },
  dyer: {
    sign: [['sign-drop', ...S.BLUE]],
    yard: [tenter(), one('copper', S.COPPER[0], S.COPPER[1], { w: 6, d: 6, at: 'open' }), one('copper', S.COPPER[0], S.COPPER[1], { w: 6, d: 6, at: 'open' }), tenter(), one('tub', OAK, O, { w: 6, d: 4, at: 'house' })],
  },
  stable: {
    sign: [['sign-horse', DARK, 1]],
    yard: [[SHED, (b) => { shelter(b); b.put('hay', THATCH, -3.4, 0, -2, { shade: 1 }).put('beast-horse', OAK, 3.2, 0, -0.8, { turn: Math.PI / 2, shade: O * 0.9 }); }], [SHED, (b) => { shelter(b); b.put('beast-horse', OAK, 0, 0, -0.8, { turn: Math.PI / 2, shade: O * 1.2 }); }], one('trough', 'stone', 0.85, { w: 8, d: 4, at: 'open' }), one('hitchrail', OAK, O, { w: 10, d: 4, at: 'open' }), one('hay', THATCH, 1, { w: 8, d: 8, at: 'open' }), one('heap', S.MUD[0], S.MUD[1], { w: 7.4, d: 6, at: 'end' })],
  },
  weaver: {
    sign: [['sign-shuttle', ASH, H]],
    yard: [[SHED, (b) => { const c = b.pick(cloths); shelter(b); b.put('loom', ASH, -2.4, 0, -0.6, { shade: H }).put('loom-cloth', c[0], -2.4, 0, -0.6, { shade: c[1] }).put('skeins', c[0], 4.6, 0, -2, { shade: c[1] * 0.9 }); }], skeins(), tenter(), skeins()],
  },
};
/** Yarn hung up to dry, each in its own dye. */
function skeins(): readonly [Need, Put] { return [{ w: 9, d: 3, at: 'open' }, (b) => { const c = b.pick(cloths), d = b.pick(cloths); b.put('skein-pole', OAK, 0, 0, 0, { shade: O }).put('skein-row', c[0], -1.9, 0, 0, { shade: c[1] }).put('skein-row', d[0], 1.9, 0, 0, { shade: d[1] }); }]; }
function hides(): readonly [Need, Put] { return [{ w: 13, d: 4, at: 'open' }, (b) => b.put('hide-frames', OAK, 0, 0, 0, { shade: O }).put('hides', HIDE[0], 0, 0, 0, { shade: HIDE[1] * b.between(0.8, 1.1) })]; }
function tenter(): readonly [Need, Put] { return [{ w: 17.6, d: 4, at: 'open' }, (b) => { const c = b.pick(cloths), d = b.pick(cloths); b.put('tenters', OAK, 0, 0, 0, { shade: O }).put('tenter-cloth', c[0], 0, 0, 0, { shade: c[1] }).put('tenter-cloth-b', d[0], 0, 0, 0, { shade: d[1] }); }]; }

/** Hangs out the sign and sets wares by the door of a finished house, in its own frame, its front towards +z. */
export function atTheDoor(yards: Forms, parts: readonly Placed[], plot: Plot, trade: Trade, seed: number): Placed[] {
  const b = Raise.from('yards', yards, common, seed), { w, deep, h } = plot, { sign, front } = WORK[trade], wall = b.from(0, 0, deep / 2);
  // Whatever is on the front at the height of a person, or at that of the sign, keeps its place.
  const on = (low: number, high: number) => parts.filter((p) => !p.as && p.z > deep / 2 - 0.5 && Math.abs(Math.cos(p.turn)) > 0.9 && p.w < w * 0.6 && p.up < high && p.up + p.h > low && /window|door|sash|slit|lattice|shutter|stall|awning|sign|bench|barrel|steps|vent|stair|porch|roof/.test(p.shape));
  const gap = (list: readonly Placed[], wide: number, from = -w / 2 + 0.6, to = w / 2 - 0.6): number | undefined => {
    const spans = list.map((p) => [p.x - p.w / 2 - 0.2, p.x + p.w / 2 + 0.2] as const).sort((p, q) => p[0] - q[0]);
    let at = from, best: number | undefined, most = wide;
    for (const [a, c] of [...spans, [to, to] as const]) { if (a - at >= most) { most = a - at; best = (a + at) / 2; } at = Math.max(at, c); }
    return best;
  };
  const y = Math.max(6, Math.min(8.6, h - 4.6)), x = parts.some((p) => /:sign$/.test(p.shape)) ? undefined : gap(on(y + 2.4, y + 4.4), 0.7) ?? (b.rng() < 0.5 ? -1 : 1) * (w / 2 - 0.8);
  if (x !== undefined) signs(wall, x, y, sign);
  // We don't know where the door is in a plain house, so there nothing stands before the wall.
  if (front && parts.length) { const at = gap(on(0.3, 5), front[0]); if (at !== undefined) front[1](wall.from(at, 0, 0)); }
  return b.parts;
}
