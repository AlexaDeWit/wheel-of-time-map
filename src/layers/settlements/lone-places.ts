// Where a lone ruin, statue or stone of the books stands, with no town round it. Only numbers: the page reads this before any
// plan or kit is loaded. The models are in src/kits/old-stones, and lone.ts puts them on the ground.
import type { P2 } from './basics';

/** A building of the old-stones kit: where its middle is, in feet from the place, and its turn. */
type Stand = readonly [id: string, x: number, z: number, turn: number];
export interface Lone {
  /** Feet to its outermost thing, or nearly. */
  radius: number;
  stands: readonly Stand[];
  /** What time has made of it, if its model shows it whole. */
  left?: 'fallen' | 'buried';
  /** Feet east and south from the place to where it stands, if the map knows the place as something wider. */
  from?: P2;
  /** What the button on its card says, where people are invited to stand in it. */
  visit?: string;
  /** A hole in the ground round it, in feet: see dig.ts. */
  dig?: Dig;
}
export interface Dig {
  radius: number; deep: number;
  /** Its sides go down in so many steps. */
  steps: number;
  /** The way down for wagons: where it starts on the rim, in radians (0 east, a quarter turn south). */
  ramp?: number;
  /** Once this subject of story/changes.ts is 'gone', and whatever stood here with it. If not given the hole is always there, and all that stands here stands at its bottom. */
  after?: string;
}
const ring = (id: string, n: number, far: number, seed: number): Stand[] => Array.from({ length: n }, (_, i) => { const a = seed + (i / n) * 6.283 + 0.3 * Math.sin(i * 5.1), r = far * (0.72 + 0.28 * Math.sin(i * 3.7 + seed)); return [id, r * Math.cos(a), r * Math.sin(a), i * 2.4 + seed] as const; });
export const LONE: Readonly<Record<string, Lone>> = {
  'tower-of-ghenjei': { radius: 260, stands: [['tower-of-ghenjei', 0, 0, 0]] },
  'black-hills-spire': { radius: 220, stands: [['black-hills-golden-spire', 0, 0, 0.4]] },
  'caemlyn-road-hill-fort': { radius: 240, stands: [['caemlyn-road-hill-fort', 0, 0, 0.3]] },
  'leaning-tower-oak': { radius: 130, stands: [['leaning-tower-oak', 0, 0, -0.5]] },
  'hardan-manor': { radius: 220, stands: [['hardan-manor', 0, 0, 0.2]] },
  'portal-stone-hardan': { radius: 160, stands: [['portal-stone-hardan', 0, 0, 0]] },
  'tear-portal-stones': { radius: 160, stands: [['portal-stone-tear', 0, 0, 0]] },
  // On the lower slope that looks down into Rhuidean's valley (TSR 23). The place itself is the mountain's top.
  chaendaer: { radius: 150, from: [12000, 4000], stands: [['portal-stone-chaendaer', 0, 0, -1.4]] },
  // Along the north side of the field (ToM 56).
  // Egwene's crystal is on the slopes south-west of it (AMoL 37). How far off is a guess.
  'field-of-merrilor': { radius: 1900, from: [3600, -9000], stands: [['merrilor-fortress', 0, 0, 0], ['egwene-crystal', -1500, 1700, 0.4]] },
  'coremanda-arch': { radius: 130, stands: [['coremanda-arch', 0, 0, 0.5]] },
  'mountains-of-mist-ruins': { radius: 200, stands: [['mountains-of-mist-remains', 0, 0, 0.3]] },
  'shiotan-queen': { radius: 160, stands: [['shiotan-queen', 0, 0, 0]] },
  'altara-column-forest': { radius: 220, stands: [['altara-column-forest', 0, 0, 0.2]] },
  'altara-statue-head': { radius: 130, stands: [['altara-statue-head', 0, 0, 0]] },
  'amahnrukane-hand': { radius: 140, stands: [['ghealdan-sword-arm', 0, 0, 0.3]] },
  'maredo-stone-face': { radius: 130, stands: [['maredo-stone-face', 0, 0, 0]] },
  // 300 feet deep and 3,000 across, with a cliff of clay on one side and a ramp on the other (TGH 20).
  'tremonsien-statue': { radius: 1750, stands: [['tremonsien-statue', 0, 0, 0]], dig: { radius: 1500, deep: 300, steps: 3, ramp: 2.09 } },
  // A hill among fields, and later a deep hollow in its place (EotW 24, TPoD 1, KoD 22). How wide and deep is a guess.
  tremalking: { radius: 330, stands: [['tremalking-statue', 0, 0, 0]], dig: { radius: 230, deep: 90, steps: 2, after: 'tremalking-statue' } },
  // Just off the road, on the right of whoever goes to Tar Valon (LoC 55): the map's road runs through the place itself. What
  // stands round the wells, and when, is in fields-of-battle.ts.
  'dumais-wells': { radius: 5900, from: [700, -560], stands: [], visit: 'Stand by the wells' },
  // The sisters who left the Tower, and the army that came with them: see sisters-camps.ts.
  'rebel-siege-camp': { radius: 2900, stands: [], visit: 'Stand on the walkway' },
  'rebel-snow-camp': { radius: 1500, stands: [], visit: 'Stand among the tents' },
  'rebel-lake': { radius: 2700, stands: [], visit: 'Stand by the lake' },
  'salidar-camp': { radius: 1700, stands: [], visit: 'Stand by the fires' },
  // Nobody in the books comes to one. Their gates look away from the Blight, which lies north.
  'malkier-borderfort': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, 0.1]] },
  'malkier-borderfort-west': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, -0.35]] },
  'malkier-borderfort-east': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, 0.5]] },
  // Cities that are gone: the one scene that is told, and more of the same ground round it.
  'manetheren-city': { radius: 1500, stands: [['manetheren-remains', 0, 0, 0], ...ring('manetheren-remains', 7, 1150, 0.4)] },
  'londaren-cor': { radius: 1900, stands: [['londaren-cor-remains', 520, 340, 0], ...ring('londaren-cor-remains', 7, 1700, 1.1)] },
  // Half a mile of them on both banks of the Arinelle (EotW 24): see kings() in lone.ts.
  'river-kings': { radius: 1700, stands: [] },
  // A slab by itself among brush (TSR 18), and one alone in the woods (EotW 45).
  'tear-waygate': { radius: 60, stands: [['waygate', 0, 0, 0.8]] },
  'fal-dara-waygate': { radius: 60, stands: [['waygate', 0, 0, -0.6]] },
};
