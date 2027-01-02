// Which streets of a town are paved, and with what. Each people's stones, and what the books say of them, are in
// src/kits/streets/people.ts. Here stands which town has them where. Pure, like plan.ts.
//
// From the books: only villages and smaller towns have dirt streets, as Perrin had seen so far (TDR 50). Most broad streets of
// Baerlon have flagstones and its others are mud (EotW 15), and in Aringill the main streets are paved (TDR 40). So a town that
// the books say nothing of has stones on its broad streets and dirt in its lanes, which is inferred.
import type { Place } from '../../contracts';
import { Cut, paving, Rim, Way } from '../../core/ways';
import type { Quarter } from '../../kits/format';
import type { Stones } from '../../kits/streets/lay';
import { stonesOf, WAYS, type People } from '../../kits/streets/people';
import { DARK, GRANITE, GRAY, YELLOW } from '../../kits/streets/stuffs';
import { cultureOf } from './kits';
import type { Street } from './plan';

/** Feet from which a town's street is a broad one. */
export const BROAD = 28;
const st = (kind: Stones['kind'], [mat, shade]: typeof GRAY, wear: number, more: Partial<Stones> = {}): Stones => ({ kind, mat, shade, wear, ...more });
/** Towns of which the books tell more: the stones of their broad streets and of their lanes, or null for dirt. */
const TOLD: Record<string, { broad: Stones | null; lanes: Stones | null }> = {
  // Stone-paved, every street that is seen: TDR 11, TPoD 30, CoT 26, TFoH 39. Of what stones is a guess.
  darein: both(st('fist', GRAY, 0.3)), abila: both(st('sett', GRAY, 0.35)), 'so-habor': both(st('fist', GRAY, 0.6)),
  // Its narrow streets have rounded stones (TFoH 39, 40). What its broad ones have is a guess.
  samara: { broad: st('fist', GRAY, 0.7), lanes: st('cobble', GRAY, 0.7) },
  // Granite slabs, worn by generations (TFoH 9).
  mardecin: both(st('flag', GRANITE, 0.7)),
  // Stone-paved, most of them wide (CoT 29, KoD 6).
  jurador: both(st('flag', GRAY, 0.3)),
  // A wide main street, and twisting ones paved with rough blocks as big as two fists (KoD 11).
  maderin: { broad: st('flag', GRAY, 0.35), lanes: st('fist', GRAY, 0.5) },
  // A cobbled street (AMoL 1).
  'taren-ferry': { broad: st('cobble', GRAY, 0.4), lanes: null },
  // Cobblestones, in the streets and in an alley for carts (TGH 29, 45).
  falme: both(st('cobble', DARK, 0.35)),
  // Once it is a town, some of its streets have smooth, well-fitted stones that nobody has worn yet (WH 26). Before that it has dirt: see its plan.
  'emonds-field': both(st('flag', GRAY, 0)),
  // Most streets are hard-packed dirt (LoC 5).
  maerone: { broad: null, lanes: null },
};
function both(stones: Stones) { return { broad: stones, lanes: stones }; }

/** Whose streets a place has. None for those whose ways nobody has looked up yet. */
export function peopleOf(place: Pick<Place, 'id' | 'culture' | 'region' | 'type'>): People | undefined {
  const who = place.id === 'far-madding' ? 'far-madding' : cultureOf(place);
  return who in WAYS ? who as People : undefined;
}
/** Far Madding's state is not recorded, and people live there. */
export const LIVES: ReadonlySet<Place['status']> = new Set<Place['status']>(['inhabited', 'unknown']);
/** Places whose streets lie as somebody left them. Some of these were lived in earlier in the story: see story/towns.ts. */
export const LAID: ReadonlySet<Place['status']> = new Set<Place['status']>([...LIVES, 'abandoned']);
type Where = Pick<Place, 'id' | 'culture' | 'region' | 'type' | 'status'>;
/** The stones of a street, or null for none. */
export function stonesIn(place: Where, { width, quarter, way, canal }: Pick<Street, 'width' | 'quarter' | 'way' | 'canal'>): Stones | null {
  const people = peopleOf(place);
  if (!people || canal || (way !== undefined && way !== Way.Paved) || !LAID.has(place.status)) return null;
  const told = TOLD[place.id];
  if (told) return width >= BROAD ? told.broad : told.lanes;
  return stonesOf(people, quarter ?? quarterOf(place, width, false));
}
/** Cities whose stones begin at the gates of the inner city, with mud outside (Tear: TDR 50, TSR 13, 18). */
const MUD: ReadonlySet<string> = new Set(['tear-city']);
/** Towns whose cobbles give way to dirt at the edge (TGH 29, 45): from this share of the way out, and the broad streets go on. */
const EDGE: Record<string, number> = { falme: 0.8 };
/** The quarter that a street belongs to, as far as its paving goes. */
export function quarterOf({ id, type }: Pick<Place, 'id' | 'type'>, width: number, inner: boolean): Quarter {
  return type === 'city' ? (inner ? 'inner' : MUD.has(id) ? 'outer' : 'city') : type === 'town' || type === 'fortress' ? (width >= BROAD ? 'city' : 'outer') : 'village';
}
/** What a town's squares are paved with is what its broadest street would be. */
export const SQUARE: Pick<Street, 'width' | 'quarter' | 'canal'> = { width: 99, canal: false, quarter: 'city' };
/** How light stones look beside the palest there are, by what they are cut from. The ground's shader draws them from what toldOf() says. */
const LIGHT: Record<string, number> = { whitestone: 0.95, [YELLOW[0]]: 0.55 };
export const toldOf = (stones: Stones | null): number | undefined => stones ? paving({ kind: stones.kind, wear: stones.wear ?? 0.2, light: Math.min(0.95, (stones.shade ?? 1) * (LIGHT[stones.mat] ?? 1)), cut: stones.mat === 'whitestone' ? Cut.White : stones.mat === YELLOW[0] ? Cut.Yellow : Cut.Gray, rim: stones.kerb ? Rim.Kerb : stones.drain ? Rim.Drain : Rim.None }) : undefined;
/** Says of each street what it is made of, where its plan doesn't. */
export function madeOf(place: Where, streets: readonly Street[], inner: (x: number, z: number) => boolean = () => false): Street[] {
  const middle = ({ pts }: Street) => pts[pts.length >> 1], edge = place.id in EDGE ? EDGE[place.id] * Math.max(...streets.map((s) => Math.hypot(...middle(s)))) : Infinity;
  return streets.map((s) => {
    const [x, z] = middle(s), quarter = s.quarter ?? quarterOf(place, s.width, inner(x, z)), stones = s.width < BROAD && Math.hypot(x, z) > edge ? null : stonesIn(place, { ...s, quarter });
    return s.canal ? s : { ...s, quarter, way: s.way ?? (stones ? Way.Paved : Way.Dirt), stone: s.stone ?? toldOf(stones) };
  });
}
