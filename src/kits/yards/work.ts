// Workshops. A craftsman lives in a house like anybody's, with his sign over the street and his work in the yard. So a
// trade is furniture, and suits every people's houses. Who works where in a town is in settlements/trades.ts.
import { DARK, THATCH, type Mat } from '../../layers/settlements/kits';
import { Raise, signs, type Forms, type Placed, type Plot } from '../format';
import { common } from '../common';
import * as S from '../streets/stuffs';
import type { Need } from './behind';
import { belfry } from './hall';

export const TRADES = ['smith', 'baker', 'cooper', 'wheelwright', 'carpenter', 'potter', 'tanner', 'dyer', 'stable', 'storer', 'weaver', 'chandler', 'weigher',
  'guild', 'watch', 'bath', 'school'] as const; // and those who serve the whole town
export type Trade = (typeof TRADES)[number];
type Put = (b: Raise) => unknown;
interface Work {
  /** What the sign shows. None hangs out where this is empty. */
  sign: readonly (readonly [part: string, mat: Mat, shade?: number])[];
  /** What stands in the yard, the most needed first. Nobody has room for all of it. */
  yard: readonly (readonly [Need, Put])[];
  /** What stands by the door, against the wall, where the front has room: its width, and no more than 3 ft deep. */
  front?: readonly [wide: number, Put];
  /** Has it a beam under the eaves to lift goods by? */
  hoist?: true;
  /** Has it a bell on the roof? */
  bell?: true;
  /** Does it carry the signs of several crafts in a row, each on a board? */
  arms?: true;
}
const [OAK, O] = S.OAK, [OLD, A] = S.OLD, [ASH, H] = S.ASH, [IRON, I] = S.IRON, HIDE: S.Dye = [S.OCHRE[0], 0.9], CLAY: S.Dye = [S.RED[0], 0.8];
const shelter = (b: Raise) => b.put('shelter', OLD, 0, 0, 0, { shade: A * 1.15, seen: 9 });
const bench = (b: Raise) => b.put('bench', ASH, 0, 0, 1, { shade: H });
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
  storer: {
    sign: [['sign-sheaf', THATCH, 1.1]], hoist: true,
    yard: [[{ w: 13.4, d: 15.4, at: 'end' }, (b) => b.put('granary', b.rng() < 0.5 ? OLD : OAK, 0, 0, 0, { shade: A * b.between(1.1, 1.35) }).put('staddles', 'stone', 0, 0, 0, { shade: 0.85 })], one('casks', OAK, O, { w: 11.4, d: 7, at: 'open' }), one('sacks', S.SAND[0], S.SAND[1], { w: 8.4, d: 5, at: 'house' }), one('cart', ASH, H, { w: 19, d: 9, at: 'open' })],
    front: [6.6, (b) => { for (const x of [-2.2, 0.1, 2.3]) b.put('barrel', OAK, x, 0, 1.3, { shade: O * b.between(0.9, 1.15) }); }],
  },
  weaver: {
    sign: [['sign-loom', OAK, O * 1.25]],
    yard: [[SHED, (b) => { shelter(b); b.put('loom', ASH, -2.6, 0, -0.6, { shade: H }); const [mat, k] = b.pick(cloths); b.put('loom-web', mat, -2.6, 2.8, -0.6, { shade: k }).put('sacks', S.LINEN[0], 3.6, 0, -2.4, { size: [6.4, 3.2, 4], shade: S.LINEN[1] }); }], yarn(), tenter(), yarn()],
    front: [10.2, (b) => yarn()[1](b.from(0, 0, 1.1))],
  },
  chandler: {
    sign: [['sign-candle', 'whitestone', 1]],
    yard: [one('copper', S.COPPER[0], S.COPPER[1], { w: 6, d: 6, at: 'open' }), dips(), dips(), [{ w: 9, d: 3, at: 'end' }, (b) => b.put('firewood', OAK, 0, 0, -1, { shade: O * 1.1 })], one('casks', OAK, O, { w: 11.4, d: 7, at: 'open' })],
  },
  /** Where the masters of several crafts meet and dine. */
  guild: { sign: [], arms: true, bell: true, yard: [one('cart', ASH, H, { w: 19, d: 9, at: 'open' }), one('casks', OAK, O, { w: 11.4, d: 7, at: 'house' }), [{ w: 9, d: 3, at: 'end' }, (b) => b.put('firewood', OAK, 0, 0, -1, { shade: O * 1.1 })]], front: [8, (b) => bench(b)] },
  /** The Town Watch, with its staffs and spears at hand. */
  watch: {
    sign: [['sign-shield', ...S.RED]],
    yard: [one('pole-rack', OAK, O, { w: 7, d: 2.6, at: 'house' }), one('pole-rack', OAK, O, { w: 7, d: 2.6, at: 'open' }), one('hitchrail', OAK, O, { w: 10, d: 4, at: 'open' }), [{ w: 9, d: 3, at: 'end' }, (b) => bench(b)]],
    front: [6.6, (b) => b.put('pole-rack', OAK, 0, 0, 1.1, { shade: O })],
  },
  /** Water is hot here all day, for people with no room for a tub at home. */
  bath: {
    sign: [['sign-tub', OAK, O * 1.3]],
    yard: [one('copper', S.COPPER[0], S.COPPER[1], { w: 6, d: 6, at: 'house' }), [SHED, (b) => { shelter(b); for (const x of [-4, 1.5]) b.put('tub', OAK, x, 0, -1, { shade: O * 1.1 }); }], [{ w: 9, d: 3, at: 'end' }, (b) => b.put('firewood', OAK, 0, 0, -1, { shade: O * 1.1 })], one('copper', S.COPPER[0], S.COPPER[1], { w: 6, d: 6, at: 'open' }), [{ w: 16, d: 3, at: 'open' }, (b) => b.put('line-posts', OAK, 0, 0, 0, { shade: O }).put('wash', S.LINEN[0], 0, 0, 0, { shade: S.LINEN[1] })], one('casks', OAK, O, { w: 11.4, d: 7, at: 'open' })],
  },
  /** Letters and sums, out of doors when it's dry. */
  school: {
    sign: [['sign-book', S.LINEN[0], S.LINEN[1]]], bell: true,
    yard: [[{ w: 13, d: 12, at: 'open' }, (b) => { for (const z of [-4, 0, 4]) bench(b.from(0, 0, z)); }], one('chopping', ASH, H, { w: 6, d: 5, at: 'end' })],
    front: [8, (b) => bench(b)],
  },
  /** One stands by the market, so that nobody can doubt a measure. */
  weigher: {
    sign: [['sign-scales', S.BRONZE[0], S.BRONZE[1]]], hoist: true,
    yard: [[SHED, (b) => { shelter(b); b.put('sacks', S.SAND[0], -2, 0, -1.6, { shade: S.SAND[1] }).put('barrel', OAK, 5, 0, -2, { shade: O }); }], one('casks', OAK, O, { w: 11.4, d: 7, at: 'open' }), one('cart', ASH, H, { w: 19, d: 9, at: 'open' })],
    front: [6.6, (b) => { for (const x of [-2, 0.4]) b.put('barrel', OAK, x, 0, 1.3, { shade: O * b.between(0.9, 1.15) }); }],
  },
};
function hides(): readonly [Need, Put] { return [{ w: 13, d: 4, at: 'open' }, (b) => b.put('hide-frames', OAK, 0, 0, 0, { shade: O }).put('hides', HIDE[0], 0, 0, 0, { shade: HIDE[1] * b.between(0.8, 1.1) })]; }
function tenter(): readonly [Need, Put] { return [{ w: 17.6, d: 4, at: 'open' }, (b) => { const c = b.pick(cloths), d = b.pick(cloths); b.put('tenters', OAK, 0, 0, 0, { shade: O }).put('tenter-cloth', c[0], 0, 0, 0, { shade: c[1] }).put('tenter-cloth-b', d[0], 0, 0, 0, { shade: d[1] }); }]; }

/** Of the town rather than of one master. */
const ARMS = [['sign-shoe', IRON, I], ['sign-loom', OAK, O * 1.25], ['sign-cask', OAK, O * 1.3], ['sign-saw', IRON, I * 1.1], ['sign-wheel', OAK, O * 1.2], ['sign-loaf', THATCH, 1.1], ['sign-candle', 'whitestone', 1]] as const;
function yarn(): readonly [Need, Put] { return [{ w: 11, d: 3, at: 'open' }, (b) => { const c = b.pick(cloths), d = b.pick([...cloths, S.LINEN]); b.put('yarn-rail', OAK, 0, 0, 0, { shade: O }).put('hanks', c[0], 0, 2.4, 0, { shade: c[1] }).put('hanks', d[0], 0, 2.4, 0, { turn: Math.PI, shade: d[1] }); }]; }
function dips(): readonly [Need, Put] { return [{ w: 9.4, d: 4, at: 'open' }, (b) => b.put('candle-frame', ASH, 0, 0, 0, { shade: H }).put('candles', S.LINEN[0], 0, 3.75, 0, { shade: S.LINEN[1] })]; }

/** Hangs out the sign and sets wares by the door of a finished house, in its own frame, its front towards +z. If its shop is open
 *  to the street (see open.ts), they keep clear of that. */
export function atTheDoor(yards: Forms, parts: readonly Placed[], plot: Plot, trade: Trade, seed: number, open?: { x: number; wide: number; high: number }): Placed[] {
  const b = Raise.from('yards', yards, common, seed), { w, deep, h } = plot, { sign, front } = WORK[trade], wall = b.from(0, 0, deep / 2);
  // Whatever is on the front at the height of a person, or at that of the sign, keeps its place.
  const on = (low: number, high: number) => [...(open && low < open.high ? [{ x: open.x, w: open.wide }] : []), ...parts.filter((p) => !p.as && p.z > deep / 2 - 0.5 && Math.abs(Math.cos(p.turn)) > 0.9 && p.w < w * 0.6 && p.up < high && p.up + p.h > low && /window|door|sash|slit|lattice|shutter|stall|awning|sign|bench|barrel|steps|vent|stair|porch|roof|arch|portal|gate/.test(p.shape))];
  const gap = (list: readonly Pick<Placed, 'x' | 'w'>[], wide: number, from = -w / 2 + 0.6, to = w / 2 - 0.6): number | undefined => {
    const spans = list.map((p) => [p.x - p.w / 2 - 0.2, p.x + p.w / 2 + 0.2] as const).sort((p, q) => p[0] - q[0]);
    let at = from, best: number | undefined, most = wide;
    for (const [a, c] of [...spans, [to, to] as const]) { if (a - at >= most) { most = a - at; best = (a + at) / 2; } at = Math.max(at, c); }
    return best;
  };
  const y = Math.max(6, Math.min(8.6, h - 4.6)), x = parts.some((p) => /:sign$/.test(p.shape)) ? undefined : gap(on(y + 2.4, y + 4.4), 0.7) ?? (b.rng() < 0.5 ? -1 : 1) * (w / 2 - 0.8);
  if (x !== undefined && sign.length) signs(wall, x, y, sign);
  if (WORK[trade].bell && parts.length) belfry(b, parts, plot);
  if (WORK[trade].arms) { // in a row along one floor, a board in each space between the windows, or three in a broad one
    const proud = parts.filter((p) => !p.as && Math.abs(Math.cos(p.turn)) > 0.9 && (p.z > deep / 2 + 0.05 || (p.z > deep / 2 - 0.5 && /window|surround|door|slit|lattice|quoin|band|cornice|balcon|gallery|jetty|pier|veranda/.test(p.shape))));
    let row: number[] = [], high = 0;
    for (let up = 8; up < Math.min(h - 3.4, 20); up += 0.5) {
      const spots: number[] = [], spans = proud.filter((p) => p.up < up + 3 && p.up + p.h > up - 0.2).map((p) => [p.x - p.w / 2, p.x + p.w / 2] as const).sort((p, q) => p[0] - q[0]);
      let at = 1 - w / 2;
      for (const [a, c] of [...spans, [w / 2 - 1, w / 2] as const]) { const wide = a - at, mid = (a + at) / 2; if (wide > 9.8) spots.push(mid - 3.1, mid, mid + 3.1); else if (wide > 3.1) spots.push(mid); at = Math.max(at, c); }
      const best = spots.sort((p, q) => Math.abs(p) - Math.abs(q)).slice(0, 5);
      if (best.length > row.length) { row = best; high = up; }
    }
    const from = Math.floor(b.rng() * ARMS.length);
    if (!row.length && x !== undefined) signs(wall, x, y, [ARMS[from]]);
    for (const [i, x] of row.sort((p, q) => p - q).entries()) { const [part, mat, tone] = ARMS[(from + i * 2) % ARMS.length]; wall.from(x, high, 0).put('box', S.LINEN[0], 0, 0, 0.12, { size: [2.7, 2.9, 0.24], shade: S.LINEN[1] * 0.9, seen: 2 }).put(part, mat, 0, 0.42, 0.24, { shade: tone, seen: 1.5 }); }
  }
  // We don't know where the door is in a plain house, so there nothing stands before the wall.
  if (front && parts.length) { const at = gap([...on(0.3, 5), ...parts.filter((p) => !p.as && p.z > deep / 2 - 0.5 && p.up < 5 && /shop|opening/.test(p.shape) && Math.abs(Math.cos(p.turn)) > 0.9)], front[0]); if (at !== undefined) front[1](wall.from(at, 0, 0)); }
  if (WORK[trade].hoist && h > 12.5) { const foot = h - 6.2, at = gap(parts.filter((p) => !p.as && p.z > deep / 2 - 0.6 && (p.z > deep / 2 + 0.3 || /window|shutter|door|arch/.test(p.shape)) && p.up < h - 0.4 && p.up + p.h > foot), 1); if (at !== undefined) wall.put('hoist', OAK, at, foot, 0, { shade: O }); }
  return b.parts;
}
