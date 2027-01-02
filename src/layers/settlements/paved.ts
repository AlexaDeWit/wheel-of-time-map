// Which streets of a town are paved, and with what. Each people's stones, and what the books say of them, are in
// src/kits/streets/people.ts. Here stands which town has them where. Pure, like plan.ts.
//
// From the books: only villages and smaller towns have dirt streets, as Perrin had seen so far (TDR 50). Most broad streets of
// Baerlon have flagstones and its others are mud (EotW 15), and in Aringill the main streets are paved (TDR 40). So a town that
// the books say nothing of has stones on its broad streets and dirt in its lanes, which is inferred.
import type { Place } from '../../contracts';
import { Way } from '../../core/ways';
import type { Quarter } from '../../kits/format';
import type { Stones } from '../../kits/streets/lay';
import { stonesOf, WAYS, type People } from '../../kits/streets/people';
import { BROWNSTONE, GRANITE, GRAY, WARM, YELLOW } from '../../kits/streets/stuffs';
import { cultureOf } from './kits';
import type { Street } from './plan';

/** Feet from which a town's street is a broad one. */
export const BROAD = 28;
const st = (kind: Stones['kind'], [mat, shade]: typeof GRAY, wear: number, more: Partial<Stones> = {}): Stones => ({ kind, mat, shade, wear, ...more });
/** Towns of which the books tell more: the stones of their broad streets and of their lanes, or null for dirt. */
const TOLD: Record<string, { broad: Stones | null; lanes: Stones | null }> = {
  // Stone-paved, every street that is seen: TDR 11, TPoD 30, CoT 26, TFoH 39. Of what stones is a guess.
  darein: both(st('fist', GRAY, 0.3)), abila: both(st('sett', GRAY, 0.35)), 'so-habor': both(st('fist', GRAY, 0.6)), samara: both(st('fist', GRAY, 0.7)),
  // Granite slabs, worn by generations (TFoH 9).
  mardecin: both(st('flag', GRANITE, 0.7)),
  // Stone-paved, most of them wide (CoT 29, KoD 6).
  jurador: both(st('flag', GRAY, 0.3)),
  // A wide main street, and twisting ones paved with rough blocks as big as two fists (KoD 11).
  maderin: { broad: st('flag', GRAY, 0.35), lanes: st('fist', GRAY, 0.5) },
  // A cobbled street (AMoL 1).
  'taren-ferry': { broad: st('cobble', GRAY, 0.4), lanes: null },
  // Cobblestones, in the streets and in an alley for carts (TGH 29, 45).
  falme: both(st('cobble', WARM, 0.35)),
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
type Where = Pick<Place, 'id' | 'culture' | 'region' | 'type' | 'status'>;
/** The stones of a street, or null for none. */
export function stonesIn(place: Where, { width, quarter, way, canal }: Pick<Street, 'width' | 'quarter' | 'way' | 'canal'>): Stones | null {
  const people = peopleOf(place);
  if (!people || canal || (way !== undefined && way !== Way.Paved) || !LIVES.has(place.status)) return null;
  const told = TOLD[place.id];
  if (told) return width >= BROAD ? told.broad : told.lanes;
  return stonesOf(people, quarter ?? quarterOf(place, width, false));
}
/** The quarter that a street belongs to, as far as its paving goes. */
export function quarterOf({ type }: Pick<Place, 'type'>, width: number, inner: boolean): Quarter {
  return type === 'city' ? (inner ? 'inner' : 'city') : type === 'town' || type === 'fortress' ? (width >= BROAD ? 'city' : 'outer') : 'village';
}
/** What a town's squares are paved with is what its broadest street would be. */
export const SQUARE: Pick<Street, 'width' | 'quarter' | 'canal'> = { width: 99, canal: false, quarter: 'city' };
/** How light stones look beside the palest there are, by what they are cut from. */
const LIGHT: Record<string, number> = { whitestone: 0.95, stone: 0.62, [YELLOW[0]]: 0.55, [BROWNSTONE[0]]: 0.45 };
export const lightOf = (stones: Stones | null): number | undefined => (stones ? Math.min(0.95, (stones.shade ?? 1) * (LIGHT[stones.mat] ?? 1)) : undefined);
/** Says of each street what it is made of, where its plan doesn't. */
export const madeOf = (place: Where, streets: readonly Street[], inner: (x: number, z: number) => boolean = () => false): Street[] => streets.map((s) => {
  const [x, z] = s.pts[s.pts.length >> 1], quarter = s.quarter ?? quarterOf(place, s.width, inner(x, z)), stones = stonesIn(place, { ...s, quarter });
  return s.canal ? s : { ...s, quarter, way: s.way ?? (stones ? Way.Paved : Way.Dirt), stone: lightOf(stones) };
});
