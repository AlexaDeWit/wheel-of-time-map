// What the towers that pass the Border's warnings need and a fortress does not: the stair to a door high over the ground. The
// mirror, its frame with the iron cup, and the kettle are Shienar's, as the book shows them there (EotW 48).
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { mine as shienar } from '../shienar/parts';

/** The stair rises from x = -14 to -3 and the landing goes on to 3. The wall is at z = 0, and the landing reaches 2 behind it, for
 *  a wall that is round. */
const RISE = 14, FROM = -14, LAND = 3, WIDE = 4.6;
/** From afar: the flight in one piece, the landing on its posts, and the rail. */
const far = (m: Model) => {
  m.at(0.95).beam([FROM - 0.4, 0, 2.5], [-LAND, RISE - 0.5, 2.5], 1, 4.1).at(1.05).box(-LAND - 0.1, RISE - 0.5, -2, LAND, RISE, WIDE + 0.2);
  for (const x of [-LAND + 0.35, LAND - 0.45]) for (const z of [0.5, WIDE - 0.3]) m.at(0.85).box(x - 0.35, -3, z - 0.35, x + 0.35, RISE - 0.45, z + 0.35);
  m.at(1).beam([FROM, 3.6, WIDE - 0.1], [-LAND, RISE + 3.2, WIDE - 0.1], 0.35, 0.3).beam([-LAND, RISE + 3.2, WIDE - 0.1], [LAND - 0.1, RISE + 3.2, WIDE - 0.1], 0.35, 0.3).at(0.9).box(LAND - 0.35, RISE - 0.1, WIDE - 0.3, LAND, RISE + 3.4, WIDE + 0.05);
};
/** Close by: treads on two beams, struts, and posts under the rail. */
const stair = (m: Model) => {
  const n = 18, run = (-LAND - FROM) / n, both = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => m.box(x0, y0, z0, x1, y1, z1);
  for (let i = 0; i < n; i++) { const x = FROM + i * run, y = ((i + 1) / n) * RISE; m.at(0.95 + 0.14 * chance(i, 3)); both(x - 0.12, y - 0.28, 0.5, x + run + 0.1, y, WIDE); }
  // The two beams that the treads lie on, the landing and its posts.
  for (const z of [0.7, WIDE - 0.25]) m.at(0.75).beam([FROM - 0.4, -0.5, z], [-LAND, RISE - 1, z], 0.9, 0.4, true);
  m.at(1.05); both(-LAND - 0.1, RISE - 0.5, -2, LAND, RISE, WIDE + 0.2);
  for (const x of [-LAND + 0.35, LAND - 0.45]) for (const z of [0.5, WIDE - 0.3]) { m.at(0.85); both(x - 0.35, -3, z - 0.35, x + 0.35, RISE - 0.45, z + 0.35); }
  m.at(0.8).beam([-LAND + 0.35, 1.5, WIDE - 0.3], [LAND - 0.45, RISE - 2, WIDE - 0.3], 0.4, 0.3, true).beam([LAND - 0.45, 1.5, 0.5], [LAND - 0.45, RISE - 2, WIDE - 0.3], 0.4, 0.3, true);
  // A rail, so that nobody is blown off it.
  const rail = (a: V, b: V) => m.at(1).beam(a, b, 0.35, 0.3, true), out = WIDE - 0.1;
  rail([FROM, 3.6, out], [-LAND, RISE + 3.2, out]); rail([-LAND, RISE + 3.2, out], [LAND - 0.1, RISE + 3.2, out]); rail([LAND - 0.15, RISE + 3.2, out], [LAND - 0.15, RISE + 3.2, 0]);
  for (let i = 0; i < 4; i++) { const t = i / 3, x = FROM + t * (-LAND - FROM); m.at(0.9); both(x - 0.18, t * RISE - 0.2, out - 0.2, x + 0.18, t * RISE + 3.4, out + 0.15); }
  m.at(0.9); both(LAND - 0.35, RISE - 0.1, out - 0.2, LAND, RISE + 3.4, out + 0.15);
};
const towerStair: Form = { size: [17.5, 17.6, 7], stretch: 1.25, keep: 0.5, fine: (m) => stair(m), plain: (m) => far(m) };

export const signals: Forms = { 'tower-stair': towerStair, 'mirror-frame': shienar['mirror-frame'], mirror: shienar.mirror, kettle: shienar.kettle };
