// Fills the yard behind one house: what stands in it, and what closes it off. Pure, and the same seed gives the same yard.
import type { Mat } from '../../layers/settlements/kits';
import { DARK, THATCH } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import * as S from '../streets/stuffs';
import type { Kept, Ways } from './who';

/** What a yard is like, in feet: x along the house, z from the back wall at 0 to -deep. */
export interface Yard {
  w: number; deep: number; ways: Ways;
  /** What the ground shows there: see growsIn() in core/ways.ts. */
  grows: 'grass' | 'beds' | 'earth';
  body: Mat; roof: Mat;
  /** Which sides to close off. Two yards side by side share a fence. */
  sides: { left: boolean; right: boolean; back: boolean };
  /** Room that something takes already: a wing of the house, or the way from its door. */
  taken: readonly Room[];
}
export interface Room { x0: number; x1: number; z0: number; z1: number }

/** Width and depth of each thing with the room people need round it, and where it likes to stand. */
const NEEDS: Record<Kept, { w: number; d: number; at: 'house' | 'end' | 'open'; on?: readonly Yard['grows'][] }> = {
  shed: { w: 13, d: 11, at: 'end' }, privy: { w: 5.6, d: 7, at: 'end' }, pigs: { w: 11.6, d: 10, at: 'end', on: ['earth', 'grass'] }, hens: { w: 6, d: 8, at: 'end' }, oven: { w: 7, d: 9, at: 'open' }, hives: { w: 6.4, d: 4, at: 'end', on: ['grass', 'beds'] },
  wash: { w: 16, d: 5, at: 'open', on: ['grass', 'earth'] }, poles: { w: 10.6, d: 4.4, at: 'open', on: ['beds'] }, greens: { w: 10.4, d: 5, at: 'open', on: ['beds'] }, heap: { w: 7.4, d: 6, at: 'end', on: ['earth', 'beds'] },
  wood: { w: 8.6, d: 2.6, at: 'house' }, chopping: { w: 6, d: 5, at: 'open', on: ['earth', 'grass'] }, tub: { w: 6, d: 4, at: 'house' }, jars: { w: 7.4, d: 3, at: 'house' }, ladder: { w: 2.6, d: 4.4, at: 'house' }, butt: { w: 3, d: 3, at: 'house' },
};
/** Large things first, so that the small ones find the gaps. */
const ORDER: readonly Kept[] = ['shed', 'pigs', 'privy', 'hens', 'oven', 'wash', 'greens', 'poles', 'greens', 'hives', 'heap', 'wood', 'jars', 'tub', 'butt', 'ladder', 'chopping'];

function put(b: Raise, what: Kept, y: Yard) {
  const wood = b.between(0.85, 1.12), timber = (mat: Mat, shade: number) => [mat, shade * wood] as const, [oak, o] = timber(...(b.rng() < 0.5 ? S.OAK : S.OLD));
  switch (what) {
    case 'shed': { const w = b.between(9, 12), h = b.between(6.8, 8); b.put('body', oak, 0, 0, 0, { size: [w, h, 9], shade: o, seen: 9 }).put('gable', y.roof, 0, h, 0, { size: [w, 4, 9], shade: 0.9, seen: 9 }); return void b.put('box', DARK, w * 0.15, 0, 4.5, { size: [3.2, 5.6, 0.14], shade: 0.55 }); }
    case 'privy': return void b.put('privy', oak, 0, 0, 0, { shade: o });
    case 'hens': return void b.put('henhouse', oak, 0, 0, 0, { shade: o });
    case 'pigs': return void b.put('sty', oak, 0, 0, 0, { shade: o });
    case 'oven': return void b.put('oven', 'whitestone', 0, 0, 0, { shade: b.between(0.7, 0.86) });
    case 'hives': return void b.put('hives', THATCH, 0, 0, 0, { shade: b.between(0.95, 1.1) });
    case 'wash': { const [c, d] = b.pick(y.ways.wash); b.put('line-posts', oak, 0, 0, 0, { shade: o }); return void b.put('wash', c[0], 0, 0, 0, { shade: c[1], seen: 4 }).put('wash-b', d[0], 0, 0, 0, { shade: d[1], seen: 4 }); }
    case 'greens': return void b.put('greens', 'leaf', 0, 0, 0, { shade: b.between(0.85, 1.05), seen: 2.6 });
    case 'poles': return void b.put('bean-poles', oak, 0, 0, 0, { shade: o * 1.1, seen: 3 });
    case 'heap': return void b.put('heap', S.MUD[0], 0, 0, 0, { shade: S.MUD[1] * b.between(0.8, 1) });
    case 'wood': return void b.put('firewood', oak, 0, 0, -1, { shade: o * 1.1 });
    case 'chopping': return void b.put('chopping', S.ASH[0], 0, 0, 0, { shade: S.ASH[1] * wood });
    case 'tub': return void b.put('tub', oak, 0, 0, 0, { shade: o });
    case 'jars': return void b.put('jars', S.RED[0], 0, 0, -0.4, { shade: b.between(0.8, 1.05) });
    case 'ladder': return void b.put('ladder', oak, 0, 0, -0.5, { shade: o, size: [undefined, b.between(8.6, 9.6)] });
    case 'butt': return void b.put('barrel', oak, 0, 0, 0, { shade: o });
  }
}

/** Puts things in the yard, and gives back the middle of a free spot where a tree can stand, if there is one. */
export function behind(b: Raise, y: Yard): { x: number; z: number; wide: number } | undefined {
  const { w, deep, ways, grows, taken } = y, M = 2, rooms: Room[] = [...taken];
  const clear = (r: Room) => r.x0 >= -w / 2 + M && r.x1 <= w / 2 - M && r.z1 <= 0 && r.z0 >= -deep + M && !rooms.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.z0 < o.z1 && r.z1 > o.z0);
  const room = (x: number, z: number, a: number, c: number): Room => ({ x0: x - a / 2, x1: x + a / 2, z0: z - c / 2, z1: z + c / 2 });
  /** What may be built over. The rest is for walking in. */
  let left = w * deep * 0.5;
  for (const what of ORDER) {
    const share = ways.keeps[what] ?? 0, n = NEEDS[what], dice = b.rng(), tries = [b.rng(), b.rng(), b.rng(), b.rng()];
    if (dice >= share || (n.on && !n.on.includes(grows)) || n.w * n.d > left) continue;
    for (const t of tries) {
      // At the far end things look at the house. On a long side wall they look across the yard.
      const across = n.at === 'end' && t > 0.6 && w > n.d + 9, turn = across ? (t > 0.8 ? -Math.PI / 2 : Math.PI / 2) : 0, a = across ? n.d : n.w, c = across ? n.w : n.d, far = w / 2 - M - a / 2;
      const x = across ? (t > 0.8 ? -far : far) : n.at === 'end' ? (t < 0.3 ? -far : t < 0.55 ? far : (t - 0.575) * 20 * far) : (t * 2 - 1) * far;
      const z = n.at === 'house' ? -c / 2 - 0.05 : n.at === 'end' && !across ? -deep + M + c / 2 : -c / 2 - 2 - (deep - c - 2 - M) * ((t * 7.3) % 1), r = room(x, z, a, c);
      if (!clear(r)) continue;
      rooms.push(r); left -= n.w * n.d;
      put(b.apart(x, z, n.at === 'house' ? Math.PI : turn), what, y);
      break;
    }
  }
  fences(b, y);
  if (grows === 'earth') return undefined;
  const wide = b.between(11, 20), x = b.between(-0.3, 0.3) * w, z = -deep * b.between(0.35, 0.7);
  return b.rng() < 0.5 && clear(room(x, z, 6, 6)) ? { x, z, wide } : undefined;
}

function fences(b: Raise, { w, deep, ways, sides, body }: Yard) {
  const kind = b.pick(ways.fence), stone: Mat = body === 'wood' || body.startsWith('wood|') ? 'stone' : body, tone = b.between(0.8, 0.95);
  if (kind === 'none') return;
  // Along a side from the house to the far end, and along that. They stand clear of a neighbour's own, and of each other.
  const T = 1.3, runs = [sides.left && [-w / 2 + T, (T - deep) / 2, Math.PI / 2, deep - T], sides.right && [w / 2, (T - deep) / 2, Math.PI / 2, deep - T], sides.back && [0, -deep + T / 2, 0, w]].filter((r) => !!r) as [number, number, number, number][];
  for (const [x, z, turn, long] of runs) {
    const r = b.from(x, 0, z, turn);
    if (kind === 'wall' || kind === 'low wall') { r.put('block', stone, 0, 0, 0, { size: [long, kind === 'wall' ? 6 : 3.6, 1.2], shade: tone, seen: 5 }); continue; }
    const [part, one, mat, shade] = kind === 'boards' ? (['boards', 13, ...S.OLD] as const) : (['wattle', 10, ...S.HEMP] as const), n = Math.max(1, Math.round(long / one));
    for (let i = 0; i < n; i++) r.put(part, mat, ((i + 0.5) * long) / n - long / 2, 0, 0, { size: [long / n], shade: shade * tone * 1.1, seen: 4.6 });
  }
}
