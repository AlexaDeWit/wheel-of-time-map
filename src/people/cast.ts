// From looks to people: models a look, and picks somebody who wears it.
import type { Folk, Look } from './format';
import { BONES, measures } from './human';
import { MOVES, bakeAll, placeOf, roundOf, strideOf, walks, type MoveName } from './moves';
import { Tailor, type Level } from './tailor';
import type { Bones, Model, Person } from './crowd';
import type { Dye, Slot } from './dyes';
import { seeded } from '../layers/settlements/random';

export const keyOf = (folk: Folk, look: Look): string => `${folk.id}/${look.id}`;
export function modelOf(folk: Folk, look: Look): Model {
  const level = (l: Level) => { const t = new Tailor(look.build, l); look.wear(t); return t.s.done(); };
  return { id: keyOf(folk, look), tall: measures[look.build.frame].tall, levels: [level(0), level(1), level(2)] };
}
/** The bones that every look shares: one table for all frames and movements. */
export function humanBones(): Bones {
  const all = bakeAll(), table = new Float32Array(all.reduce((n, t) => n + t.length, 0));
  all.reduce((o, t) => { table.set(t, o); return o + t.length; }, 0);
  return { count: BONES, table };
}
/** Somebody who wears this, always the same one for the same seed. They stand at 0, 0, 0 until they are put elsewhere. */
export function somebody(folk: Folk, look: Look, seed: number, move?: MoveName): Person {
  const rng = seeded(seed * 7919 + 17), pick = <T>(l: readonly T[]): T => l[Math.floor(rng() * l.length)];
  const all = { skin: folk.skin, hair: look.build.frame === 'elder' ? (['hairgray', 'hairwhite'] as const) : folk.hair, ...look.dyes }, dyes: Partial<Record<Slot, Dye>> = {};
  for (const [slot, list] of Object.entries(all) as [Slot, readonly Dye[]][]) dyes[slot] = pick(list);
  const does = move ?? pick(look.moves), tall = look.tall[0] + (look.tall[1] - look.tall[0]) * (rng() + rng()) / 2;
  return { model: keyOf(folk, look), x: 0, y: look.lift ?? 0, z: 0, yaw: 0, tall, girth: 0.95 + 0.12 * rng(), move: placeOf(look.build.frame, does), beat: rng(), pace: (0.92 + 0.16 * rng()) / roundOf(does), dyes, seed: rng() };
}
/** Feet a second at which their feet don't slide. */
export const speedOf = (look: Look, p: Person, move: MoveName): number => (walks(move) ? strideOf(look.build.frame, p.tall) * p.pace : 0);
export { MOVES };
