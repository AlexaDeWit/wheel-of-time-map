// Where a building of the books stands with no town round it: a ruin, a statue, a lord's house, a farm, an inn. Only numbers: the
// page reads this before any plan or kit is loaded. The models are in src/kits, and lone.ts puts them on the ground. The hills
// that some of them stand on, and the level ground that the large ones need, are in world/hills.json.
import type { P2 } from './basics';

/** A building of the kits: where its middle is, in feet from the place, and its turn. */
type Stand = readonly [id: string, x: number, z: number, turn: number];
export interface Lone {
  /** Feet to its outermost thing, or nearly. */
  radius: number;
  stands: readonly Stand[];
  /** What time has made of it, if its model shows it whole. */
  left?: 'fallen' | 'buried';
  /** Feet east and south from the place to where it stands, if the map knows the place as something wider. */
  from?: P2;
  /** Feet round each that woods and fields keep clear of. Without it that is the whole radius. */
  open?: number;
  /** Feet from its middle to the middle of the road it stands on: it turns its front to the one that comes nearest, if that is within half the radius. */
  road?: number;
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
  // By itself on its ridge (TGS 37): src/core/reshape/natrins-barrow.ts.
  'natrins-barrow': { radius: 260, stands: [['natrins-barrow-palace', 0, 0, 0]] },
  // Two miles and more across, with Polov Heights beyond the river. What stands on it, and when, is in merrilor.ts, which measures
  // from the place itself; this is the middle of it all.
  'field-of-merrilor': { radius: 18_000, from: [-7000, -8500], stands: [], visit: 'Stand on the field' },
  'coremanda-arch': { radius: 130, stands: [['coremanda-arch', 0, 0, 0.5]] },
  'mountains-of-mist-ruins': { radius: 200, stands: [['mountains-of-mist-remains', 0, 0, 0.3]] },
  'shiotan-queen': { radius: 160, stands: [['shiotan-queen', 0, 0, 0]] },
  'altara-column-forest': { radius: 220, stands: [['altara-column-forest', 0, 0, 0.2]] },
  'altara-statue-head': { radius: 130, stands: [['altara-statue-head', 0, 0, 0]] },
  'amahnrukane-hand': { radius: 140, stands: [['ghealdan-sword-arm', 0, 0, -1.5]] },
  'maredo-stone-face': { radius: 130, stands: [['maredo-stone-face', 0, 0, 0]] },
  // 300 feet deep and 3,000 across, with a cliff of clay on one side and a ramp on the other (TGH 20).
  'tremonsien-statue': { radius: 1750, stands: [['tremonsien-statue', 0, 0, 0]], dig: { radius: 1500, deep: 300, steps: 3, ramp: 2.09 } },
  // A hill among fields, and later a deep hollow in its place (EotW 24, TPoD 1, KoD 22). How wide and deep is a guess.
  tremalking: { radius: 330, stands: [['tremalking-statue', 0, 0, 0]], dig: { radius: 230, deep: 90, steps: 2, after: 'tremalking-statue' } },
  // Just off the road, on the right of whoever goes to Tar Valon (LoC 55): the map's road runs through the place itself. What
  // stands round the wells, and when, is in fields-of-battle.ts.
  'dumais-wells': { radius: 5900, from: [700, -560], stands: [], visit: 'Stand by the wells' },
  // The eight camps round Caemlyn: see siege-camps.ts.
  'siege-tar-valon-road': { radius: 2250, stands: [], visit: 'Stand before Arymilla’s tent' },
  'siege-erinin-road': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-far-madding-road': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-caemlyn-road': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-west': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-north': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-south-east': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  'siege-south-west': { radius: 2250, stands: [], visit: 'Stand in the middle of the camp' },
  // Perrin and those who followed him: see perrins-camps.ts.
  'mist-camp': { radius: 1100, stands: [], visit: 'Stand by the cook fires' },
  'bethal-camp': { radius: 1650, stands: [], visit: 'Stand by Perrin’s tent' },
  'abila-camp': { radius: 2850, stands: [], visit: 'Stand on the hilltop' },
  'brytan-camp': { radius: 720, stands: [], visit: 'Stand among the carts' },
  'jehannah-road-camp': { radius: 1750, stands: [], visit: 'Stand by the wagons' },
  'sword-arm-camp': { radius: 1950, stands: [], visit: 'Stand by the wagons' },
  // The sisters who left the Tower, and the army that came with them: see sisters-camps.ts.
  'rebel-siege-camp': { radius: 3050, stands: [], visit: 'Stand on the walkway' },
  'rebel-snow-camp': { radius: 1500, stands: [], visit: 'Stand among the tents' },
  'rebel-lake': { radius: 2700, stands: [], visit: 'Stand by the lake' },
  'salidar-camp': { radius: 1700, stands: [], visit: 'Stand by the fires' },
  // Tents for more than a mile round the walls of Malden, and the aqueduct that comes down to the town from the east. Both are in
  // malden.ts, and both measure from the middle of the town. `open` is small, as farms were there before the Shaido came.
  'malden-camp': { radius: 7800, from: [2340, -900], open: 300, stands: [], visit: 'Stand by the red tent' },
  'malden-windmills': { radius: 14_600, from: [-3220, 2720], open: 300, stands: [], visit: 'Stand by the windmills' },
  // Valan Luca's show, wherever it is pitched: see show.ts. Those by a road look for it by the points that it is drawn with, which can lie
  // most of a mile apart (armsOf in site.ts), and so their radius is wider than their canvas.
  'show-sienda': { radius: 560, stands: [], visit: 'Stand among the wagons' },
  'show-samara': { radius: 760, stands: [], visit: 'Stand under the sign' },
  'show-ebou-dar': { radius: 3900, open: 560, stands: [], visit: 'Stand before the banner' },
  'show-jurador': { radius: 1600, open: 560, stands: [], visit: 'Stand before the banner' },
  'show-runnien-crossing': { radius: 1600, open: 560, stands: [], visit: 'Stand before the banner' },
  'show-maderin': { radius: 1600, open: 560, stands: [], visit: 'Stand before the banner' },
  // The clearing in the Green Man's garden, with a hill north of it that ends in a cliff. All of it is in green-mans-garden.ts.
  'eye-of-the-world': { radius: 950, stands: [], visit: 'Stand before the arch' },
  // The bowl where the clans meet, and the hollow south of it where the fair is held. All of it is in alcair-dal.ts.
  'alcair-dal': { radius: 6900, stands: [], visit: 'Stand in the bowl' },
  // Nobody in the books comes to one. Their gates look away from the Blight, which lies north.
  'malkier-borderfort': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, 0.1]] },
  'malkier-borderfort-west': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, -0.35]] },
  'malkier-borderfort-east': { radius: 210, left: 'buried', stands: [['malkier-borderfort', 0, 0, 0.5]] },
  // Cities that are gone: the one scene that is told, and more of the same ground round it.
  'manetheren-city': { radius: 1500, stands: [['manetheren-remains', 0, 0, 0], ...ring('manetheren-remains', 7, 1150, 0.4)] },
  'londaren-cor': { radius: 1900, stands: [['londaren-cor-remains', 520, 340, 0], ...ring('londaren-cor-remains', 7, 1700, 1.1)] },
  // Half a mile of them on both banks of the Arinelle (EotW 24): see kings() in lone.ts.
  'river-kings': { radius: 1700, stands: [] },
  'kinslayers-dagger-portal-stone': { radius: 160, stands: [['portal-stone-rockfall', 0, 0, 2.9]] }, // the mountain goes up to the south of it
  'two-rivers-sickhouse': { radius: 120, open: 62, stands: [['two-rivers-sickhouse', 0, 0, 0.7]] }, // the forest presses close on it
  // Lords' houses, and a king's.
  'tellaens-manor': { radius: 300, open: 215, stands: [['tellaens-manor', 0, 0, 0.35]] },
  'osanas-hunting-lodge': { radius: 300, open: 205, stands: [['osanas-lodge', 0, 0, -0.3]] },
  'algarins-manor': { radius: 300, open: 215, stands: [['algarins-manor', 0, 0, 0.15]] },
  'amadician-royal-lodge': { radius: 420, open: 340, stands: [['amadician-royal-lodge', 0, 0, 0.5]] }, // in a wide clearing (KoD prologue)
  'amadician-manor': { radius: 260, open: 180, stands: [['amadician-manor', 0, 0, 0]] },
  'jumai-estate': { radius: 380, open: 280, stands: [['jumai-estate', 0, 0, -0.2]] },
  // Farms, a hamlet, and an inn on the open road.
  'grinwell-farm': { radius: 240, open: 145, stands: [['grinwell-farm', 0, 0, 0.3]] },
  'caemlyn-road-farm': { radius: 900, open: 190, road: 130, stands: [['andor-road-farm', 0, 0, 0]] },
  'shienar-farm': { radius: 240, open: 165, stands: [['shienar-farm', 0, 0, 0.2]] },
  'saldaea-farm': { radius: 280, open: 205, stands: [['saldaea-farm', 0, 0, -0.25]] },
  'tar-valon-farm': { radius: 320, open: 230, stands: [['tar-valon-farm', 0, 0, 0.1]] },
  'erinin-hamlet': { radius: 260, open: 175, stands: [['shienar-hamlet', 0, 0, 0.15]] },
  'marriage-knife': { radius: 900, open: 110, road: 88, stands: [['marriage-knife', 0, 0, 0]] },
  'imre-stand': { radius: 240, open: 190, stands: [['aiel-stand', 0, 0, 0]] },
  // Half a mile apart on their hilltops, with the post that marked the end of Shienar in sight of them (EotW 48).
  'blight-border-towers': { radius: 6300, open: 260, stands: [...[0, -3000, 3000, -6000, 6000].map((x): Stand => ['blight-border-tower', x, 260 * Math.sin(x / 2100), x / 4000]), ['blight-borderpost', 420, -1300, 0.3]] },
  // The Waygates by themselves. What is round each is in waygates.ts.
  'tear-waygate': { radius: 650, stands: [] },
  'fal-dara-waygate': { radius: 190, stands: [] },
  'manetheren-waygate': { radius: 850, stands: [] },
  'illian-waygate': { radius: 1900, stands: [] },
  'ebou-dar-waygate': { radius: 220, stands: [] },
  'maradon-waygate': { radius: 430, stands: [] },
  'katar-waygate': { radius: 420, stands: [] },
  'new-braem-waygate': { radius: 300, stands: [] },
  // So that the gate in its garden is where the map has it.
  'cairhien-waygate': { radius: 1000, open: 460, stands: [['barthanes-estate', 60, 192, 0]] },
};
