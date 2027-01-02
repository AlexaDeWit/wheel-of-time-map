// The docks, shipyards and landings of the kits that stand in a harbour. Each was built for the gallery on stone of its own, with the
// water before it at 0. On the map it is pushed out into the shallows until only its land side lies on the bank, and it brings that
// stone along. world/harbours.json says which port has which, tools/harbours finds the spot, and port.ts puts it up. Pure.
import type { Placed } from '../../kits/format';

/** In feet, as the building is modelled: x along the bank, and z out over the water. */
export interface Works {
  /** Half of its width along the bank, and where it ends on the land side and out in the water. */
  half: number; back: number; front: number;
  /** How far to either side of its middle it lies on the bank, if that isn't all of it: a half moon only does so at its deepest. */
  grip?: number;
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
  'taren-ferry-landing': { half: 75, back: -119, front: 118, ferry: -42, keep: (p) => !/ferry-barge|ferry-irons|ferry-rope/.test(p.shape) && !(p.shape === 'common:lamplight' && p.z > 20) },
};
