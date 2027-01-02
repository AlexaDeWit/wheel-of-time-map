// What people keep behind their houses. The books seldom look over a garden wall, so most of this is inferred from how
// each people lives, and from what stood behind houses in towns of this size before there were pipes and shops.
import type { HistorySource } from '../../contracts';
import type { Quarter } from '../format';
import type { Dye } from '../streets/stuffs';
import { BLUE, LINEN, OCHRE, RED, SAND } from '../streets/stuffs';

export const THINGS = ['privy', 'hens', 'pigs', 'oven', 'hives', 'wash', 'greens', 'poles', 'heap', 'wood', 'chopping', 'tub', 'jars', 'ladder', 'butt', 'shed', 'curing'] as const;
export type Kept = (typeof THINGS)[number];
export interface Ways {
  /** What of it there is behind a house, as a share of all houses. */
  keeps: Partial<Record<Kept, number>>;
  /** What closes the yards off, repeated to weight it. */
  fence: readonly ('wall' | 'low wall' | 'boards' | 'wattle' | 'none')[];
  wash: readonly (readonly [Dye, Dye])[];
}
const PLAIN: Ways['wash'] = [[LINEN, SAND], [LINEN, BLUE], [SAND, OCHRE], [LINEN, LINEN]], BRIGHT: Ways['wash'] = [[RED, BLUE], [OCHRE, LINEN], [BLUE, LINEN], [RED, LINEN]];
/** Timber country with cold winters. */
const WOODS: Ways = { fence: ['boards', 'boards', 'wattle', 'low wall', 'none'], wash: PLAIN, keeps: { privy: 0.75, hens: 0.5, pigs: 0.25, hives: 0.12, wash: 0.4, greens: 0.6, poles: 0.4, heap: 0.4, wood: 0.6, chopping: 0.45, tub: 0.25, ladder: 0.15, butt: 0.4, shed: 0.35 } };
/** Towns of brick and stone. */
const STONE: Ways = { ...WOODS, fence: ['wall', 'wall', 'wall', 'low wall', 'boards'] };
/** The Borderlands: fuel first. */
const NORTH: Ways = { ...WOODS, fence: ['wall', 'boards', 'boards', 'low wall'], keeps: { ...WOODS.keeps, wood: 0.9, chopping: 0.6, poles: 0.3, hives: 0.06 } };
/** White walls and hot summers: cooking moves out of doors, and water is kept in jars. */
const WARM: Ways = { fence: ['wall', 'wall', 'wall', 'low wall'], wash: BRIGHT, keeps: { privy: 0.5, hens: 0.4, oven: 0.45, hives: 0.08, wash: 0.55, greens: 0.45, poles: 0.25, heap: 0.15, wood: 0.25, tub: 0.3, jars: 0.5, ladder: 0.2 } };
/** Wet, warm lands by the southern rivers. */
const DELTA: Ways = { fence: ['wattle', 'boards', 'low wall', 'none'], wash: PLAIN, keeps: { privy: 0.65, hens: 0.5, pigs: 0.35, oven: 0.2, wash: 0.5, greens: 0.65, poles: 0.45, heap: 0.3, wood: 0.35, chopping: 0.2, tub: 0.3, jars: 0.3, butt: 0.3, shed: 0.25 } };
/** Tidy, and overlooked from finer houses. */
const NEAT: Ways = { fence: ['wall', 'wall', 'low wall'], wash: PLAIN, keeps: { privy: 0.6, hens: 0.15, hives: 0.08, wash: 0.35, greens: 0.5, poles: 0.25, wood: 0.35, butt: 0.45, jars: 0.1, shed: 0.3 } };
const BY: Record<string, Ways> = {
  // Tabac dries in tall sheds of boards (EotW 5).
  'two-rivers': { ...WOODS, keeps: { ...WOODS.keeps, curing: 0.14 } }, andor: STONE, maerone: WOODS, murandian: STONE, ghealdanin: STONE, amadician: STONE, 'altaran-inland': STONE, 'toman-head': STONE, 'almoth-plain': WOODS, cairhien: NEAT,
  shienar: NORTH, arafellin: NORTH, kandori: NORTH, saldaean: NORTH, malkieri: NORTH, altaran: WARM, taraboner: WARM, domani: WARM, mayener: WARM, illianer: DELTA, tear: DELTA,
  'far-madding': NEAT, 'tar-valon': NEAT, 'seanchan-home': { ...NEAT, fence: ['boards', 'wall'] }, 'black-tower': NORTH,
};
/** Pigs and dung heaps stay outside the best streets. */
const FINE: Partial<Record<Kept, number>> = { pigs: 0, heap: 0, hens: 0.4, privy: 1.1 }, TOWN: Partial<Record<Kept, number>> = { pigs: 0.5, hens: 0.8, heap: 0.6 };
const known = new Map<string, Ways>();
/** `kit` is undefined for a people without one. */
export function waysOf(kit?: string, quarter?: Quarter): Ways {
  const key = `${kit}/${quarter}`;
  let out = known.get(key);
  if (!out) {
    const ways = BY[kit ?? ''] ?? STONE, less = quarter === 'inner' ? FINE : quarter === 'city' ? TOWN : {};
    known.set(key, (out = { ...ways, keeps: Object.fromEntries(Object.entries(ways.keeps).map(([k, v]) => [k, v * (less[k as Kept] ?? 1)])) }));
  }
  return out;
}
export const SHOPS_READ: HistorySource = { work: 'Researching the History of Shops in Britain', author: 'Jean Manco', url: 'https://www.buildinghistory.org/buildings/shops.shtml', note: 'Medieval shops had large windows without glass. At night shutters closed them, and by day the lower one could fold down into a counter and the upper one give shelter.' };
export const READ: HistorySource = { work: 'From Medieval Burgage Plot to 18th-Century Inn: The Development of a Rye Street Corner, in Sussex Archaeological Collections 155', author: 'Andrew Margetts', url: 'https://discovery.ucl.ac.uk/10120393/1/SAC-155-Margetts-Rye%20streetcorner.pdf', note: 'Behind the houses of a small town on its hill lay rubbish pits, a well, fence posts between the plots and garden soil. Later the houses grew rear ranges and outbuildings into that room.' };
