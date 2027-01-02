// Plots for ordinary houses to stand on, as a town would give them. For the gallery and the tests.
import { seeded } from '../layers/settlements/random';
import { LANE } from '../layers/settlements/kits';
import { common } from './common';
import { Raise, stand, type Building, type CultureKit, type House, type Placed, type Plot, type Quarter } from './format';

/** A roof that slopes on every side can't be shared: the towns draw it on houses that stand by themselves. */
export const alone = (house: House) => house.shape === 'hip' || house.shape === 'cone';
export function plotFor(house: House, seed: number, place: Plot['place'] = 'alone', like?: Plot): Plot {
  const rng = seeded(seed), in2 = ([a, b]: readonly [number, number], t = rng()) => a + (b - a) * t, [lo, hi] = house.storeys;
  const storeys = like?.storeys ?? lo + Math.floor(rng() * (hi - lo + 1)), deep = like?.deep ?? in2(house.deep, 0.2 + 0.6 * rng());
  return {
    w: in2(house.w), deep, storeys, h: like?.h ?? storeys * (9 + rng()) + (storeys === 1 ? 1 : 0), rise: like?.rise ?? deep * in2(house.pitch ?? [0.72, 0.88]), place,
    body: house.bodies[Math.floor(rng() * house.bodies.length)], roof: like?.roof ?? house.roofs[Math.floor(rng() * house.roofs.length)],
  };
}
export function raiseHouse(kit: CultureKit, house: House, plot: Plot, seed: number): Placed[] {
  const b = Raise.from(kit.id, kit.parts, common, seed);
  house.build(b, plot);
  return b.parts;
}
export function raiseBuilding(kit: CultureKit, building: Building, seed = 1): Placed[] {
  const b = Raise.from(kit.id, kit.parts, common, seed);
  building.build(b);
  return b.parts;
}
/** The same as the gallery shows it, with what is there only for a while, and without what gives way to that. */
export const shownBuilding = (kit: CultureKit, building: Building): Placed[] => raiseBuilding(kit, building).filter((p) => p.when?.[0] !== '!');
/** The quarters that a kit tells apart. Null is the one that all its houses stand in. People who live in tents or wagons have none. */
export function quartersOf(kit: CultureKit): (Quarter | null)[] {
  if (!kit.houses.length) return [];
  const named = [...new Set(kit.houses.flatMap((h) => h.quarter ?? []))];
  return named.length ? named : [null];
}
/** A lane in one quarter, with houses on both sides, by how common each is, some of them in rows under one roof. */
export function lane(kit: CultureKit, length: number, seed = 7, quarter = quartersOf(kit)[0]): Placed[] {
  const houses = kit.houses.filter((h) => !quarter || !h.quarter || h.quarter.includes(quarter));
  const rng = seeded(seed), out: Placed[] = [], rows = houses.filter((h) => !alone(h));
  out.push(...Raise.from(kit.id, kit.parts, common, seed).put('strip', LANE, 0, 0, 0, { size: [length + 40, 0.1, 22], seen: 0 }).parts);
  const any = (list: readonly House[]) => { let t = rng() * list.reduce((s, h) => s + h.weight, 0); return list.find((h) => (t -= h.weight) < 0) ?? list[0]; };
  for (const side of [1, -1]) for (let x = -length / 2, k = 0; x < length / 2; k++) {
    const many = k % 4 === 2 && rows.length ? 3 : 1;
    let like: Plot | undefined;
    for (let i = 0; i < many; i++) {
      const house = any(many === 1 ? houses : rows), n = Math.floor(rng() * 1e6), plot = plotFor(house, n, many === 1 ? 'alone' : i === 0 ? 'left' : i === many - 1 ? 'right' : 'middle', like);
      like ??= plot;
      // Houses face the lane, so on the far side a row runs the other way.
      out.push(...stand(raiseHouse(kit, house, plot, n), side * (x + plot.w / 2), -side * (26 + plot.deep / 2), side > 0 ? 0 : Math.PI));
      x += plot.w;
    }
    x += 12 + rng() * 26;
  }
  return out;
}
