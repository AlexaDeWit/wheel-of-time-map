// Which houses from the building kits (src/kits) stand in which town. Pure, like plan.ts.
// A house is chosen when its town is laid out, so that what stands there from afar has its shape, size and materials. Near
// by, close.ts has the kit build it in full.
import type { Place } from '../../contracts';
import { allKits, kitOf } from '../../kits/found';
import type { CultureKit, House, Placed, Plot, Quarter } from '../../kits/format';
import { plotFor, raiseBuilding, raiseHouse } from '../../kits/plots';
import { cultureOf, type Culture, type Mat } from './kits';
import type { Rng } from './random';

export interface Dress { kit: string; quarter: Quarter }
/** The kit that builds for a people. Those without one keep the towns' plain houses. */
const KIT: Partial<Record<Culture, string>> = { 'two-rivers': 'two-rivers', seanchan: 'seanchan-home' };

/** `place` is a town or a stretch of open country. */
export function dressOf(place: Pick<Place, 'culture' | 'region' | 'type'>): Dress | undefined {
  const kit = KIT[cultureOf(place)];
  return kit ? { kit, quarter: place.type === 'city' ? 'city' : place.type === 'town' || place.type === 'fortress' ? 'outer' : 'village' } : undefined;
}

/** What is asked of a house. */
interface Want { storeys: number; /** Wall to wall with others. */ row?: boolean; w?: number; deep?: number; body?: Mat; roof?: Mat; kind?: string }
export const kindOf = (h: House) => h.shape ?? 'gable';
/** Houses whose roof slopes on all sides stand by themselves. */
export const isAlone = (h: House) => kindOf(h) === 'hip' || kindOf(h) === 'cone';
const over = (v: number, [lo, hi]: readonly [number, number]) => Math.max(0, lo / v - 1, v / hi - 1);

/** A house that fits, by how common each is. */
export function choose(rng: Rng, { kit, quarter }: Dress, want: Want): House {
  const all = kitOf(kit)!.houses, there = all.filter((h) => !h.quarter || h.quarter.includes(quarter)), fits = (h: House) => (want.row ? !isAlone(h) : true)
    && (!want.body || h.bodies.includes(want.body)) && (!want.roof || h.roofs.includes(want.roof) || kindOf(h) === 'flat') && (!want.kind || kindOf(h) === want.kind);
  const list = there.filter(fits), from = list.length ? list : there.length ? there : all;
  // As many storeys as were asked for, or as near to that as there are. The same for its size.
  const off = (h: House) => (over(want.storeys, h.storeys) > 0 ? Math.min(...h.storeys.map((s) => Math.abs(s - want.storeys))) : 0) + (want.w && over(want.w, h.w) > 0.12 ? 1 : 0) + (want.deep && over(want.deep, h.deep) > 0.12 ? 1 : 0);
  const least = Math.min(...from.map(off)), best = from.filter((h) => off(h) === least);
  let t = rng() * best.reduce((n, h) => n + h.weight, 0);
  return best.find((h) => (t -= h.weight) < 0) ?? best[0];
}
export const houseOf = ({ kit }: Dress, id: string): House => kitOf(kit)!.houses.find((h) => h.id === id)!;

/** The brightness that a recipe gives its walls and its roof, which the far house has to share. */
const tones = new Map<string, [walls: number, roof: number]>();
export function tonesOf({ kit }: Dress, house: House, body: Mat, roof: Mat): [walls: number, roof: number] {
  const key = `${kit}/${house.id}/${body}/${roof}`;
  let t = tones.get(key);
  if (!t) {
    const parts = raiseHouse(kitOf(kit)!, house, { ...plotFor(house, 5), body, roof }, 5), of = (as: 'walls' | 'roof') => parts.find((p) => p.as === as && !p.shape.endsWith(':gable-wall'))?.shade ?? 1;
    tones.set(key, (t = [of('walls'), of('roof')]));
  }
  return t;
}
export const raised = ({ kit }: Dress, house: House, plot: Plot, seed: number) => raiseHouse(kitOf(kit) as CultureKit, house, plot, seed);

/** A named building, for `Builder.build()`. Its yards are left out: a flat sheet would part from a slope, so towns lay their own. */
export function standing(id: string): Placed[] {
  for (const kit of allKits) { const it = kit.buildings.find((k) => k.id === id); if (it) return raiseBuilding(kit, it).filter((p) => p.shape !== 'common:yard' && !p.shape.endsWith(':yard')); }
  throw new Error(`No kit has ${id}`);
}
