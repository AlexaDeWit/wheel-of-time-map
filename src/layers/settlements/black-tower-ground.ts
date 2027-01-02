// Where things stand in the Black Tower, in numbers only, for its layout and for those who put people there. Feet from the middle of its ground,
// x east and z south. Only the gate in the north and the huts in the south are from the books. All the rest is a guess.
import type { P2 } from './plan';

const Q = Math.PI / 2;
/** Half a side of the wall, its thickness, and the share of its height at which one walks along it. */
export const HALF = 5280, THICK = 30, WALK = 0.86;
/** How high the wall is by state. At first it is nowhere above fifteen feet (WH prologue), and in the end it is fifty. What lies between is a guess. */
export const HIGH = { village: 13, gated: 26, founded: 26, walled: 50 } as const;
/** Named buildings of the Asha'man's village and round it: x, z and turn. Fronts are towards the street or square that they stand on. */
export const STANDS: readonly (readonly [id: string, x: number, z: number, turn: number])[] = [
  ['taims-palace', 0, 620, 2 * Q], ['black-tower-foundations', -900, 560, 2 * Q], ['great-gathering', 420, 424, 2 * Q], ['logains-house', -1420, -1000, -Q],
  ...[-2150, -1780, -1410, -1040, -670, -300, 70].map((z) => ['black-tower-barracks', 1560, z, Q] as const),
  ['black-tower-storehouse', -420, 424, 2 * Q], ['black-tower-dormitory', -1420, -300, -Q], ['traitors-tree', 1800, 740, 0], ['black-tower-training', 2520, 1000, 0],
];
/** The Craft Town, about a mile from the village: the middle of its square. */
export const CRAFT: P2 = [3720, 2640];
/** Its workshops, in feet from there. */
export const SHOPS: readonly (readonly [id: string, x: number, z: number, turn: number])[] = [
  ['craft-town-fountain', 0, 0, 0], ['craft-town-tavern', -10, -152, 0], ['craft-town-shops', 155, 12, Q], ['craft-town-smithy', -165, 30, -Q],
  ['craft-town-masons', -880, -640, -0.94], ['craft-town-carpenters', 760, -600, 1.1], ['craft-town-stables', -800, 570, -2.65],
];
/** Is this on the Craft Town's side of the wood? */
export const inCraft = (x: number, z: number) => Math.hypot(x - CRAFT[0], z - CRAFT[1]) < 1500;
/** From a spot in a building's own feet, its front towards +z, to one on the ground: and the turn that goes with it. */
export const on = (id: string, n = 0): ((u: number, v: number) => P2) & { turn: number } => {
  const [, x, z, turn] = [...STANDS, ...SHOPS.map(([id, x, z, turn]) => [id, x + CRAFT[0], z + CRAFT[1], turn] as const)].filter((s) => s[0] === id)[n], c = Math.cos(turn), s = Math.sin(turn);
  return Object.assign((u: number, v: number): P2 => [x + u * c - v * s, z + u * s + v * c], { turn });
};
/** The guard posts on top of the wall, one every fifty feet (ToM 53), and the way out from each. None stands in the gate or in a tower. */
export function guardPosts(): { x: number; z: number; turn: number }[] {
  const out: { x: number; z: number; turn: number }[] = [], n = Math.round((2 * HALF) / 50), tower = (2 * HALF) / 36;
  for (let side = 0; side < 4; side++) for (let i = 1; i < n; i++) {
    const turn = side * Q, c = Math.cos(turn), s = Math.sin(turn), u = -HALF + (i * 2 * HALF) / n, near = Math.abs(u - Math.round(u / tower) * tower);
    if (near < 27 || HALF - Math.abs(u) < 60 || side === 0 && Math.abs(u) < 440) continue;
    out.push({ x: u * c + HALF * s, z: u * s - HALF * c, turn });
  }
  return out;
}
