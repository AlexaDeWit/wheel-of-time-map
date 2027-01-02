// The docks, shipyards and landings of the kits that stand in a harbour. Each was built for the gallery on stone of its own, with the
// water before it at 0. On the map it is pushed out into the shallows until only its land side lies on the bank, and it brings that
// stone along. world/harbours.json says which port has which, tools/harbours finds the spot, and port.ts puts it up. Pure.
import type { Harbour } from '../../contracts';
import type { Placed } from '../../kits/format';

/** In feet, as the building is modelled: x along the bank, and z out over the water. */
export interface Works {
  /** Half of its width along the bank, and where it ends on the land side and out in the water. */
  half: number; back: number; front: number;
  /** How far to either side of its middle it lies on the bank, if that isn't all of it: a half moon only does so at its deepest. */
  grip?: number;
  /** Where it takes the height of the water from, if not at its front. */
  foot?: number;
  /** A bridge: how far its roadway lies above the water. One to an island stands where src/core/isles.ts says. */
  over?: number;
  /** Where a slope goes down from its roadway to the land: how far out from its middle that begins, back or front, and how long and wide it is. */
  ramps?: readonly { from: number; long: number; wide: number }[];
  /** It carries a road over a river, and this is the widest that the river may be. */
  crosses?: number;
  /** It stands on dry land, and this many feet round its middle are its own: no wood, field or farm comes there. */
  land?: number;
  /** It lies out in the water, clear of the docks. */
  off?: boolean;
  /** It is where a ferry puts in, at the end of its road: where the water's edge is. The boat is that of the traffic layer. */
  ferry?: number;
  /** It runs out from the bank along its own x. */
  out?: boolean;
  /** Only these of its parts: a village has houses of its own. */
  keep?: (p: Placed) => boolean;
  /** How far its back is driven into the land: a cliff that a hill of world/hills.json rises behind, or a wall that starts on the beach. */
  into?: number;
  /** A wall that the gallery shows the end of: what lies to this side of `to` comes again, `times` times, each `by` feet further on. */
  again?: { to: number; by: number; times: number };
}
const NIGHT = /beast-horse|pikes|rowboat|canvas-cradle/; // what Medo's docks hold on the one night that the book shows them
export const WORKS: Readonly<Record<string, Works>> = {
  'tear-docks': { half: 315, back: -308, front: 256 },
  'tear-shipyards': { half: 215, back: -190, front: 190 },
  'illian-shipyards': { half: 310, back: -235, front: 235 },
  'illian-breakwater': { half: 90, back: -1218, front: 172, into: 190, out: true, again: { to: 93, by: -262, times: 4 } },
  'illian-fishing-boats': { half: 105, back: -72, front: 72 },
  'illian-bumboats': { half: 165, back: -105, front: 105, off: true },
  'bandar-eban-docks': { half: 490, back: -317, front: 206, grip: 190 },
  'falme-docks': { half: 420, back: -287, front: 258, grip: 170 },
  'watchers-towers': { half: 212, back: -132, front: 160, into: 170 },
  'medo-docks': { half: 192, back: -40, front: 178, keep: (p) => p.z > -40 && !NIGHT.test(p.shape) },
  'mayene-shipyard': { half: 95, back: -115, front: 115 },
  // The ramp behind its gate would lie in the city's own streets.
  'cairhien-docks': { half: 215, back: -120, front: 98, keep: (p) => !/ramp/.test(p.shape) },
  'tanchico-ring-fort': { half: 150, back: -155, front: 155, foot: 0, land: 190 },
  // The land on either side is the map's.
  'carysford-bridge': { half: 30, back: -150, front: 150, foot: 0, over: 5.4, ramps: [{ from: -94, long: 56, wide: 18 }, { from: 94, long: 56, wide: 18 }], crosses: 110, keep: (p) => !/river|^common:terrace$|terrace-bank|tree|crown|trunk/.test(p.shape) && p.mat !== 'tree' },
  // The town's own gate and wall stand where the gallery shows them at the near end.
  'far-madding-bridge': { half: 210, back: -2250, front: 2570, foot: 0, over: 11, ramps: [{ from: 2470, long: 100, wide: 32 }], keep: (p) => p.z > -2250 },
  'taren-ferry-landing': { half: 75, back: -119, front: 118, ferry: -42, keep: (p) => !/ferry-barge|ferry-irons|ferry-rope/.test(p.shape) && !(p.shape === 'common:lamplight' && p.z > 20) },
};
/** How deep the foot of a slope lies under the water's level, so that it ends in the ground. */
export const SUNK = 1.6;
/** Feet of a bridge's roadway above the water, so far out from its middle. */
export function roadwayFt({ over = 0, ramps = [] }: Works, out: number): number {
  for (const { from, long } of ramps) { const down = (out - from) * Math.sign(from); if (down > 0) return over - ((over + SUNK) * down) / long; }
  return over;
}
/** How far a roadway that is laid as ground lifts the land at a spot of a harbour, where a bridge has its foot. */
export const liftAt = (works: Harbour['works'], x: number, z: number): number => WORKS[works?.find((w) => WORKS[w[0]].over !== undefined && Math.hypot(w[1] - x, w[2] - z) < 2)?.[0] ?? '']?.over ?? 0;
