// Lays out one town: streets first, then houses along them, then walls, towers and fields.
// Pure and repeatable, with no three.js, so it can be tested and could run in a worker.
// Feet from the town's centre, x east and z south.
//
// The order copies how unplanned towns grew: roads fix the gates, gates fix the main streets, plots line
// the streets with their ends to them, and the space behind fills last. The fields round it are the land's own:
// see src/farmland/.
import type { Place } from '../../contracts';
import cities from '../../../world/cities.json';
import { charts, laid, rim, sharedGate, type Chart } from './charts';
import { emondsField } from './emonds-field';
import type { Species } from '../../trees/species';
import { grownTo, kindFor, type Sort } from './trees';
import { cultureOf, GRASS, GROUND, kits, own, PAVING, type Kit, type Look, type Mark, type Mat } from './kits';
export type { Mat };
import { EAVES, FLOOR, SEEN, THICK, Use, USES, walk, YARD, type P2 } from './basics';
export { EAVES, FLOOR, THICK, Use, USES, walk, YARD, type P2 };
import { CAMPS } from './camps';
import { isDrawn, isStedding, isTown, radiusFt, sizeOf } from './size';
export { isDrawn, isStedding, isTown, radiusFt };
import { alThorFarm } from './al-thor-farm';
import { alSeenFarm, aybaraFarm } from './farms';
import { watchHill } from './watch-hill';
import { devenRide } from './deven-ride';
import { seatNamed, seatsOf } from './named';
import { towersOfMidnight } from './towers-of-midnight';
import { addressed, gatesOf, type Addressed, type InWall } from './addresses';
import { blackTower } from './black-tower';
import { clear, dry, raise, seatLarge, seatOnStreets, type Around, type Plot } from './plots';
export type { Plot };
import { bareFt } from './lived';
import { hashText, seeded, type Rng } from './random';
import { fallen, left, living, TOMAN_GATE, type Laid } from './stedding';
import { lone } from './lone';
import { overRoofs } from './malden';
import { LONE } from './lone-places';
import { rhuidean } from './rhuidean';
import { shanties } from './shanties';
import { shadarLogoth } from './shadar-logoth';
import { salidar } from './salidar';
import { sevenTowers } from './malkier';
import { tarValon } from './tar-valon';
import type { Shape } from './shapes';
import { choose, dressOf, lookOf, houseOf, isAlone, keep, kindOf, tonesOf, within, type Dress } from './dress';
import type { House, Placed, Quarter } from '../../kits/format';
import type { Trade } from '../../kits/yards/work';
import { LIFT } from '../../kits/yards/hall';
import { commons, WATERED, type Common } from './commons';
import { corners } from './corners';
import { employ, IN_A_FORT, WITH_WEAVERS } from './trades';
import { hillsOf, riseFt, terracesOf } from '../../core/hills';
import { isStony, SOOT, SOOTY } from '../../kits/burnt';
import { burnsAt, fateOf, statusOf, type Fate } from '../../story/towns';
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import { Cut, paving, Rim, Way } from '../../core/ways';
import { hold } from './hold';
import { kinsFarm } from './kins-farm';
import { tuathaanCamp } from './tuathaan-camp';
import { rahad } from './rahad';
import { digMoat, type Pit } from './moat';
import { bridged, digCanals } from './canals';
import { adorn, cityStreets, dancesIn, quayside, claimCity, planCity, quayOf, squaresOf, type City, type Quay } from './ebou-dar';
import { holed, ROOFLESS } from './falme';
import { inPark, outside, plant, quilt, type Open, type Park } from './quilt';
import { closeness, crown, openLand, wardOf, warren, wound } from './walking-city';
import { CLOSE, wallToWall } from './rows';
import { Plotted, type Box } from './plotted';
import { goRound, ruled, ruledWidth, scattered, shareOut, type Goods } from './squares';
import { boxOf, deal, grown, inRing, over, roadsOf, toRing, type Block, type Market } from './grown';
import { toldOf, madeOf, peopleOf, SQUARE, stonesIn, LIVES } from './paved';
import { covers, LIES, type Lane } from './paint';
import { foregate, granaries } from './foregate';
import { alleys, faceTerraces, fronts, terracedMarkets, terracedStreets } from './terraces';

export interface Part {
  shape: Shape; mat: Mat; use: Use;
  x: number; z: number; turn: number;
  /** Size in feet, and height of its base above the ground. */
  w: number; h: number; d: number; up: number;
  /** Brightness, near 1. */
  shade: number;
  /** 0 to 1 among parts of the same use. Showing only the low ones thins the town evenly. */
  order: number;
  /** Part of a house in `homes`, which close.ts draws in full near by. */
  home?: boolean;
  /** Of a paved square: nobody sells there. Lanes over it that say what stones they have make a pattern. */
  bare?: number;
  /** 0 to 1: which of a style's dyes it takes, and how soon it shows. Without one it comes from its place. */
  seed?: number;
  /** Below 1, and higher the later it came to its building: of two parts of about one size in one plane that one shows. See kits/late.ts. */
  late?: number;
  /** Close by only: how big it looks, in feet. It grows in as that comes to a few pixels. 0 is always there. */
  seen?: number;
  /** What it starts out as when the camera comes near, so that it takes the place of a far part unnoticed. */
  far?: { h: number; up: number; mat: Mat; shade: number };
  /** The point whose ground it stands on, if not its own: all parts of a building share one, or a slope would pull it apart. */
  root?: Root;
  /** The same for what it takes the place of. */
  from?: Root;
}
/** Feet from the town's centre. */
export interface Root { readonly x: number; readonly z: number }
/** A stretch of houses under one roof from afar. Its front looks along +z before turning, at the street. */
export interface Home { x: number; z: number; turn: number; w: number; d: number; h: number; storeys: number; kind: Kit['shape'][number]; body: Mat; roof: Mat; pitch: number; shade: number;
  /** How many houses stand side by side in it, how deep they are, and how high the roof is. Yards take the rest. */
  count: number; deep: number; rise: number; seed: number; /** Says what grows behind each of its houses, 0 to 1: see plotsOf in core/ways.ts. */ yard: number; /** Brightness of its roof. */ tone: number;
  /** The kit that builds it near by, and the house it was chosen for. */ dress?: Dress; house?: string;
  /** Who works in the first of its houses and the yard behind: see trades.ts. */ trade?: Trade;
  /** Its first house (1), its last (2) or both (3) have a side on a street too: see corners.ts. */ corner?: 1 | 2 | 3;
  /** It stands on posts, as a market hall. Its height counts from the ground. */ hall?: true;
  /** It has burned down, and this is what it was. */ was?: { h: number; rise: number; storeys: number; body: Mat; roof: Mat; /** Its yard burned too, with the whole quarter. */ ash: boolean; /** How much of their height its walls keep, 0 to 1. At 0 they are down. */ shell: number } }
/** A road from the middle of town outwards, and its direction where it leaves. */
export interface Arm { heading: number; pts: P2[] }
export interface Setting {
  /** Directions of roads leaving town, in radians: 0 east, a quarter turn south. */
  roads: number[];
  /** The map's date: when the story begins, if not given. */
  now?: When;
  /** What an army has done to it, for a village without a name. Towns have theirs in story/towns.ts. */
  fate?: Fate;
  /** The roads themselves, as the map draws them, from the one point nearest to the middle of town outwards. */
  arms?: readonly Arm[];
  /** True where nothing can stand: rivers, sea, another model's ground. */
  blocked(x: number, z: number): boolean;
  /** The kinds of tree that grow round here, each as often as it does. */
  trees?: readonly Species[];
  /** Direction along the shore or river, if the town has one, and the side the water is on. */
  shore?: { angle: number; distance: number };
}
/** A building with rooms, by its id: see kits/rooms.ts. */
export interface Inside { id: string; x: number; z: number; turn: number; /** Feet above the ground there. */ up: number; /** See House in core/rooms.ts. */ ground?: readonly [number, number] }
export interface Town {
  radius: number; parts: Part[];
  /** What comes in on the buildings of `build()` near by. */
  details: Part[];
  /** What close.ts needs to draw the town from a street. */
  homes: Home[]; streets: Street[]; /** Ways that no house stands on, such as footpaths. */ lanes: Lane[]; /** Where the land is dug away. */ pits?: Pit[]; blocked: Setting['blocked'];
  /** Is this rectangle clear of houses, streets and everything else? */
  free(x: number, z: number, w: number, d: number, turn: number): boolean;
  /** Is its ground paved or trodden, rather than grass? */
  urban: boolean;
  /** Are there garden beds wherever nothing else lies? */
  beds: boolean;
  /** The stones of its squares, if they are known, as paving() in core/ways.ts tells them. */
  stone?: number;
  /** Its market places, and the greens of villages, where no house stands. */
  markets?: readonly Market[];
  /** Where people dance in a ring, on the night of a festival. */
  dances?: readonly P2[];
  /** Who has a place of their own there: see Walk in spot.ts. */ posts?: Float32Array<ArrayBuffer>;
  /** Nobody lives here any more, so nobody hangs out washing. */ empty?: boolean;
  /** The kinds of tree that grow round it. */
  trees?: readonly Species[];
  /** Where its ground is a landmark's and there are no floor parts: where people could walk. */
  floored?(x: number, z: number): boolean;
  /** What else stands there that nobody can walk through. */
  solid?: { x: number; z: number; turn: number; w: number; d: number }[];
  /** Its wells and washing places. */
  commons?: readonly Common[];
  /** Its buildings that one can walk into. */
  insides?: Inside[];
  /** The ground of its named buildings from the kits. */
  named?: readonly Plot[];
  /** A place to stand that is better than any street. */
  stand?: P2;
  /** For a town in a wood: circles round all that stands there. Wild trees grow everywhere else in it. */
  clear?: { x: number; z: number; r: number; /** Trees keep off it, but not grass and flowers. */ grassy?: boolean }[];
}

const TAU = Math.PI * 2, STOREY = 11;
/** Places drawn by hand from what the books say of them. They stay exactly where they are put. */
const drawn: Record<string, (b: Builder, kit: Kit) => Generator<void, P2 | void>> = { 'emonds-field': emondsField, 'al-thor-farm': alThorFarm, 'black-tower': blackTower, 'towers-of-midnight': towersOfMidnight, 'kins-farm': kinsFarm,
  'aybara-farm': aybaraFarm, 'al-seen-farm': alSeenFarm, 'watch-hill': watchHill, 'deven-ride': devenRide };

/** Marks which ground is taken, on a fine grid. */
class Ground {
  private readonly n: number;
  private readonly used: Uint8Array;
  constructor(private readonly half: number, private readonly cell: number) {
    this.n = Math.ceil((half * 2) / cell) + 1;
    this.used = new Uint8Array(Math.ceil((this.n * this.n) / 8)); // a bit for each cell
  }
  private each(x: number, z: number, wide: number, deep: number, turn: number, visit: (i: number) => boolean): boolean {
    const w = Math.max(1, wide - this.cell), d = Math.max(1, deep - this.cell); // rounding to cells grows a shape by one
    const c = Math.cos(turn), s = Math.sin(turn), nu = Math.max(1, Math.ceil(w / this.cell)), nv = Math.max(1, Math.ceil(d / this.cell));
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
      const u = (a / nu - 0.5) * w, v = (b / nv - 0.5) * d;
      const i = Math.round((x + u * c - v * s + this.half) / this.cell), j = Math.round((z + u * s + v * c + this.half) / this.cell);
      if (i < 0 || j < 0 || i >= this.n || j >= this.n) return false;
      if (!visit(j * this.n + i)) return false;
    }
    return true;
  }
  free(x: number, z: number, w: number, d: number, turn: number) { return this.each(x, z, w, d, turn, (i) => !(this.used[i >> 3] & (1 << (i & 7)))); }
  take(x: number, z: number, w: number, d: number, turn: number) { this.each(x, z, w, d, turn, (i) => { this.used[i >> 3] |= 1 << (i & 7); return true; }); }
}

export interface Street { pts: P2[]; width: number; canal: boolean; /** Dirt, if it doesn't say. */ way?: Way; /** Feet of ground to each house, from the street back, how much wider than usual the gaps between them are, and what share of the street has only gardens. */ deep?: number; gap?: number; bare?: number; /** Feet of grass down its middle. */ open?: number;
  /** The quarter whose paving it has: see paved.ts. */ quarter?: Quarter; /** Do its houses stand a few to a row? */ short?: boolean; /** Its stones, as paving() in core/ways.ts tells them. */ stone?: number }

/** The road that leaves town in this direction, if one does. */
export function armOf({ arms = [] }: Setting, heading: number): P2[] | undefined {
  let best: P2[] | undefined, least = 0.1;
  for (const a of arms) { const off = Math.abs(((a.heading - heading + Math.PI * 3) % TAU) - Math.PI); if (off < least) { least = off; best = a.pts; } }
  return best;
}

export class Builder {
  readonly parts: Part[] = [];
  readonly homes: Home[] = [];
  readonly lanes: Lane[] = [];
  /** What lies round the buildings of the kits, over every road. */
  readonly floors: Lane[] = [];
  readonly details: Part[] = [];
  readonly insides: Inside[] = [];
  readonly pits: Pit[] = [];
  /** Set while the parts being added belong to one of `homes`. */
  home = false;
  seed: number | undefined;
  /** The share of houses added from here on that have burned down. Nothing else about a town changes with it. */
  burning: number | ((x: number, z: number) => number) = 0;
  /** Where people dance in a ring. */
  dances?: P2[];
  /** Those of stone stand on as walls without a roof. */
  shells = false;
  readonly ground: Ground;
  constructor(readonly rng: Rng, readonly set: Setting, reach: number) { this.ground = new Ground(reach, Math.min(16, Math.max(7, reach / 520))); }
  /** The same builder on other ground. */
  on(set: Setting): Builder { return Object.assign(Object.create(Builder.prototype) as Builder, this, { set }); }
  /** The same builder with dice of its own, so that what it does shifts nothing else in the town. */
  aside(rng: Rng): Builder { return Object.assign(Object.create(Builder.prototype) as Builder, this, { rng }); }
  pick<T>(m: readonly T[]): T { return m[Math.min(m.length - 1, Math.floor(this.rng() * m.length))]; }
  between(a: number, b: number) { return a + (b - a) * this.rng(); }
  add(shape: Shape, mat: Mat, use: Use, x: number, z: number, turn: number, w: number, h: number, d: number, up = 0, shade = this.between(0.88, 1.1)) {
    this.parts.push({ shape, mat, use, x, z, turn, w, h, d, up, shade, order: 0, ...(this.home && { home: true, seed: this.seed }) });
  }
  /** Lays a way along a smooth line through these points, as part of the ground. It takes no room by itself. */
  lane(pts: P2[], width: number, way = Way.Dirt, over = false, worn: boolean | 'worn' | 'ash' = false) { this.lanes.push({ pts, width, way, over, worn: worn === true || worn === 'worn', ...(worn === 'ash' && { ash: true }) }); }
  /** Plants a tree with so much room, in feet. It is as tall as its kind grows, or younger where it is cramped. */
  tree(use: Use, x: number, z: number, room: number, sort: Sort | Species = 'wild') {
    const kind = sort === 'wild' || sort === 'fruit' || sort === 'water' ? kindFor(sort, this.set.trees, this.rng()) : sort, [w, h] = grownTo(kind, room, this.rng());
    this.add(`tree-${kind}`, 'tree', use, x, z, this.rng() * TAU, w, h, w);
  }
  /** Stands a building from a kit at a point, all of it on the ground there. What makes up its outline (`seen: 0`) is seen from
   *  any distance, in its plain form. So is what has a `seen` over BIG, once it is a few pixels big. The rest grows in on it
   *  near by. Nothing takes the place of anything. */
  build(parts: readonly Placed[], x: number, z: number, turn: number) {
    const c = Math.cos(turn), s = Math.sin(turn), middle: Root = { x, z }, feet = new Map<Placed['foot'], Root>([[undefined, middle]]);
    for (const { foot, as: _, ...p } of parts) {
      let root = feet.get(foot);
      if (!root) feet.set(foot, (root = { x: x + foot!.x * c - foot!.z * s, z: z + foot!.x * s + foot!.z * c }));
      if (p.rooms) { this.insides.push({ id: p.rooms, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + turn, up: p.up }); continue; }
      if (isOutside(p)) { this.floors.push(...floorsIn(p, x + p.x * c - p.z * s, z + p.x * s + p.z * c, p.turn + turn)); continue; }
      const q: Part = { ...p, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + turn, root };
      if (p.seen && p.seen < BIG) this.details.push({ ...q, use: Use.Wall, seen: Math.min(p.seen, SEEN) }); else this.parts.push({ ...q, use: Use.Mark, seen: p.seen || undefined });
    }
  }
}

/** Paving round a building. A building stands on one level, and the land beside it need not: the square before the palace of Caemlyn
 *  once hung nine feet over its hill. So on the map such a floor is painted on the land, and only the gallery lays it as a sheet. */
const isOutside = (p: Placed) => !p.foot && p.up < 0.2 && p.w * p.d > 400 && (p.shape === 'strip' ? LIES.has(p.mat) || /^(stone|whitestone)/.test(p.mat) : /:(paving-rings|setts)$/.test(p.shape));
/** What such a court is paved with, if it isn't the town's own stones. */
const PALE = paving({ light: 0.66, kind: 'block', rim: Rim.Field }), SETTS = paving({ light: 0.55, kind: 'fist', rim: Rim.Field }), WHITE = paving({ light: 0.9, kind: 'block', cut: Cut.White, rim: Rim.Field });
const LIGHT = paving({ light: 0.92, kind: 'block', rim: Rim.Field }), RINGS = [1, 0.8, 0.58, 0.34] as const;
function floorsIn(p: Placed, x: number, z: number, turn: number): Lane[] {
  const way = LIES.get(p.mat)?.way ?? Way.Paved, across = Math.min(p.w, p.d), dir = p.w >= p.d ? turn : turn + Math.PI / 2;
  const lane = (run: number, width: number, more: Partial<Lane>): Lane => { const u = Math.max(0.5, run) * Math.cos(dir), v = Math.max(0.5, run) * Math.sin(dir); return { pts: [[x - u, z - v], [x + u, z + v]], width, way, over: true, lonely: true, ...more }; };
  // An oval of paving, in rings of lighter and darker stone.
  if (p.shape.endsWith('rings')) return RINGS.map((k, i) => lane(((Math.max(p.w, p.d) - across) / 2) * k, across * k, { stone: i % 2 ? PALE : LIGHT }));
  const stone = p.shape.endsWith('setts') ? SETTS : p.mat.startsWith('whitestone') ? WHITE : p.mat.startsWith('stone') ? PALE : undefined;
  return [lane(Math.max(p.w, p.d) / 2, across, { square: true, ...(stone && { stone }) })];
}

/** What looks this big, in feet, needn't wait for its district to come near. A stedding has thousands of mounds, and from ten miles off none shows. */
const BIG = 40;

/** The town's edge: a circle pushed in and out, or a square. */
function outline(rng: Rng, square: boolean, wobble: number): (a: number) => number {
  if (square) return (a) => 0.86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  const p1 = rng() * TAU, p2 = rng() * TAU, p3 = rng() * TAU;
  return (a) => 1 + wobble * (0.6 * Math.sin(2 * a + p1) + 0.4 * Math.sin(3 * a + p2) + 0.25 * Math.sin(5 * a + p3));
}

/** Gates where real roads arrive, plus enough others that no side is shut out. */
function gatesFor(rng: Rng, roads: number[], want: number): number[] {
  const gates: number[] = [], apart = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI);
  for (const r of roads) if (gates.every((g) => apart(g, r) > 0.35)) gates.push(r);
  for (let tries = 0; gates.length < want && tries < (want > 9 ? want * 30 : 60); tries++) {
    const a = rng() * TAU;
    if (gates.every((g) => apart(g, a) > (TAU / want) * 0.6)) gates.push(a);
  }
  return gates;
}

function organicStreets(b: Builder, R: number, heart: number, edge: (a: number) => number, gates: number[], kit: Kit, spacing: number): Street[] {
  const streets: Street[] = [], bend = b.rng() * TAU;
  const radial = (a: number, from: number, to: number, width: number, canal = false) => {
    const pts: P2[] = [], sway = b.between(-0.16, 0.16);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, r = from + (to - from) * t, th = a + sway * Math.sin(t * Math.PI) + 0.03 * Math.min(1, (1 - t) * 4) * Math.sin(r / 700 + bend); // it ends right at its gate
      pts.push([r * Math.cos(th), r * Math.sin(th)]);
    }
    streets.push({ pts, width, canal });
  };
  for (const [i, g] of gates.entries()) {
    radial(g, gates.length > 9 && i % 3 ? R * 0.5 : heart, R * edge(g) * 1.02, R > 1200 ? 46 : 30);
    // Where a road comes in, that is the street.
    const arm = armOf(b.set, g), end = arm?.findIndex(([x, z]) => Math.hypot(x, z) > R * edge(g) * 1.02) ?? -1;
    if (arm) streets[streets.length - 1].pts = end < 0 ? arm : arm.slice(0, end + 1);
  }
  const rings = Math.round((R - heart) / spacing);
  for (let k = 0; k <= rings; k++) {
    const r = heart + 14 + k * spacing, canal = kit.canals !== undefined && k > 0 && b.rng() < kit.canals;
    const n = Math.max(20, Math.min(Math.max(90, R / 90), Math.round((r * TAU) / 160))), pts: P2[] = [], ph = b.rng() * TAU, grow = r / R;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, rr = r * (1 + (edge(a) - 1) * grow) + spacing * 0.2 * Math.sin(3 * a + ph);
      pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
    }
    // Lanes break off here and there: few old towns have a full circle of streets.
    if (k === 0 || canal) streets.push({ pts, width: canal ? 60 : R < 950 ? 14 : 24, canal });
    else for (let i = 0; i < n;) {
      const run = Math.round(b.between(0.15, 0.4) * n), piece = pts.slice(i, Math.min(n, i + run) + 1);
      if (piece.length > 2) streets.push({ pts: piece, width: R < 950 ? 12 : 22, canal: false });
      i += run + (b.rng() < 0.4 ? 1 : 0);
    }
    const lanes = Math.round((r * TAU) / (spacing * 3.4));
    if (k < rings) for (let i = 0; i < lanes; i++) radial(((i + b.rng() * 0.7) / lanes) * TAU, r, r + spacing, 18, canal && b.rng() < 0.2);
  }
  return streets;
}

function gridStreets(spacing: number, n: number, half: number): Street[] {
  const streets: Street[] = [];
  for (let k = -n; k <= n; k++) {
    const at = k * spacing, width = ruledWidth(k);
    streets.push({ pts: [[at, -half], [at, half]], width, canal: false }, { pts: [[-half, at], [half, at]], width, canal: false });
  }
  return streets;
}

/** The pieces of a street that lie outside some ground. */
function apart(street: Street, inside: (x: number, z: number) => boolean): Street[] {
  const out: Street[] = [];
  let run: P2[] = [];
  const end = () => { if (run.length > 1) out.push({ ...street, pts: run }); run = []; };
  for (const p of street.pts.flatMap((q, i, all): P2[] => i ? [[(q[0] + all[i - 1][0]) / 2, (q[1] + all[i - 1][1]) / 2], q] : [q])) if (inside(...p)) end(); else run.push(p);
  end();
  return out;
}
/** How deep an ordinary plot is, in feet, so that the houses suit the people a city is said to have, or the kind of place it is. */
function plotsOf(place: Place, R: number, village: boolean, city: boolean): number {
  const people = (cities as Record<string, { people?: number }>)[place.id]?.people, each = people ? (Math.PI * R * R) / (people / 5.3) : village ? 6500 : city ? 6500 : 3900;
  return Math.min(village ? 125 : 215, Math.max(55, (each * 0.8) / 31 - 12));
}

/** Distance from a point to a stretch of line. */
export function off(x: number, z: number, [ax, az]: P2, [bx, bz]: P2): number {
  const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export interface Decay { ruined: number }

/** Cities that the books show as orderly or cared for, where no plot in a row stays empty. */
const WELL_KEPT: ReadonlySet<string> = new Set(['tar-valon', 'cairhien', 'far-madding']);
/** A kit's houses on a stretch of street, wall to wall or each by itself. What is added here is how they look from afar. */
function dressed(b: Builder, dress: Dress, x: number, z: number, turn: number, w: number, d: number, tall: number) {
  const first = choose(b.rng, dress, { storeys: tall, w: w > 52 ? undefined : w, many: true, deep: d > 40 ? undefined : d, row: w > 52 && b.rng() < (dress.rows ?? 0.7) }), lone = isAlone(first), [least, most] = first.w, gap = lone ? 5 : 0;
  const n = Math.max(1, Math.ceil((w + gap) / (most + gap)), Math.min(Math.floor((w + gap) / (least + gap)), Math.round((w + gap) / (b.between(Math.max(least, 25), Math.max(least, Math.min(most, 33))) + gap))));
  const luck = seeded(hashText(`${x.toFixed(1)},${z.toFixed(1)} gap`));
  if (!lone && n > 3 && dress.quarter !== 'inner' && !WELL_KEPT.has(dress.kit) && luck() < 0.16) { // one of them fell, and nobody has built there again
    const one = w / n, k = 1 + Math.floor(luck() * (n - 2)), at = (u: number) => [x + u * Math.cos(turn), z + u * Math.sin(turn)] as const;
    homeOf(b, dress, first, ...at((k * one - w) / 2), turn, k * one, d, tall, k);
    homeOf(b.aside(luck), dress, first, ...at(((k + 1) * one) / 2), turn, (n - k - 1) * one, d, tall, n - k - 1, false, b.homes[b.homes.length - 1]);
    return;
  }
  if (!lone) { homeOf(b, dress, first, x, z, turn, w, d, tall, n); return; }
  for (let i = 0; i < n; i++) { const one = (w + gap) / n, u = (i + 0.5) * one - (w + gap) / 2; homeOf(b, dress, i ? choose(b.rng, dress, { storeys: tall, w: one - gap, kind: kindOf(first) }) : first, x + u * Math.cos(turn), z + u * Math.sin(turn), turn, one - gap, d, tall, 1); }
}
/** One home of `count` houses from a kit, on a plot w by d. `like` is the other part of the same row, if it is in two. */
export function homeOf(b: Builder, dress: Dress, { id }: House, x: number, z: number, turn: number, w: number, d: number, tall: number, count: number, hall = false, like?: Home) {
  const house = houseOf(dress, id), into = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v)), bodies = keep(house.bodies, dress.bodies), roofs = keep(house.roofs, dress.roofs);
  const deep = Math.min(d, into(d > 40 ? Math.min(44, Math.max(32, d * 0.5)) : d, house.deep)), yard = d - deep, storeys = hall ? 1 : into(tall, house.storeys), body = like?.was?.body ?? like?.body ?? b.pick(bodies), kind = kindOf(house), flat = kind === 'flat' || kind === 'stack';
  const roof = like?.was?.roof ?? like?.roof ?? b.pick(roofs), pitch = like?.pitch ?? b.between(...(house.pitch ?? [0.72, 0.88])), rise = deep * pitch, h = like ? like.was?.h ?? like.h : storeys * b.between(9.3, 10.6) + (storeys === 1 ? 1 : 0), [walls, tiles] = tonesOf(dress, house, body, roof);
  const near = like && !like.was ? like : undefined, shade = near?.shade ?? b.between(0.88, 1.08) * walls, tone = near?.tone ?? b.between(0.9, 1.08) * (flat ? walls : tiles), seed = b.rng();
  b.home = true;
  b.seed = seed;
  const lost = typeof b.burning === 'number' ? b.burning : b.burning(x, z), shell = b.shells && isStony(body) ? 0.62 + 0.34 * ((seed * 97) % 1) : 0;
  const was = seed < lost ? { h, rise, storeys, body, roof, ash: lost === 1 && !b.shells, shell } : undefined, home: Home = { x, z, turn, w, d, h, storeys, kind, body, roof, pitch, shade, count, deep, rise, seed, yard: b.rng(), tone, dress, house: id };
  b.homes.push(was?.shell ? { ...home, h: h * shell, rise: 0.4, kind: 'flat', roof: SOOT, shade: shade * SOOTY, tone: 0.06, was } : was ? { ...home, h: 2.4, rise: 0.4, storeys: 1, kind: 'flat', body: SOOT, roof: SOOT, shade: 0.09, tone: 0.09, was } : home);
  x -= (yard / 2) * Math.sin(turn); z += (yard / 2) * Math.cos(turn);
  if (was?.shell) { b.add('block', body, Use.House, x, z, turn, w, h * shell, deep, 0, shade * SOOTY); b.add('block', SOOT, Use.House, x, z, turn, Math.max(4, w - 3), 0.3, deep - 3, h * shell, 0.06); } // the dark inside, seen from above
  else if (was) b.add('block', SOOT, Use.House, x, z, turn, w, 2.4, deep, 0, 0.09);
  else b.add(kind === 'flat' ? 'block' : kind === 'stack' ? 'stack' : 'body', body, Use.House, x, z, turn, w, h, deep, 0, shade);
  if (!flat && !was) b.add(kind as 'gable', roof, Use.House, x, z, turn, w * EAVES, rise, deep, h, tone);
  b.home = false;
  b.seed = undefined;
}

/** Peoples who, as far as the books tell, sell in the open or under the earth, and the one city whose markets have no stalls. */
const HALLS_NOT: ReadonlySet<string> = new Set(['aiel', 'ogier', 'seanchan']), BARE_MARKETS: ReadonlySet<string> = new Set(['far-madding']);
/** Bankers, warehouses and stables stand round its Strangers' Markets (WH 22). */
const BANKS: ReadonlySet<string> = new Set(['far-madding']);
/** The markets for hay and horses have bare ground. */
const SOFT: ReadonlySet<Goods> = new Set<Goods>(['hay', 'horses']);
/** Houses that are half something else. */
const HALF = /stable|barn|shed|loft/;
/** A market hall: one floor of a house, lifted onto posts. */
export function hallOf(b: Builder, dress: Dress, x: number, z: number, turn: number) {
  const like = (i: number) => choose(b.rng, dress, { storeys: 1 + (i % 3), w: 46 - (i % 4) * 7, deep: 28, row: true });
  let first = like(0);
  for (let i = 1; i < 24 && HALF.test(first.id); i++) first = like(i);
  const from = b.parts.length;
  homeOf(b, dress, first, x, z, turn, Math.min(54, Math.max(34, first.w[1])), first.deep[0], 1, 1, true);
  const home = b.homes.at(-1)!;
  if (home.was) return; // burned down, posts and all
  for (const p of b.parts.slice(from)) if (p.up) p.up += LIFT; else p.h += LIFT;
  home.h += LIFT; home.storeys = 1; home.hall = true;
}

/** One house, front along `turn`. */
export function house(b: Builder, kit: Kit, look: Look, x: number, z: number, turn: number, w: number, d: number, storeys: number, use = Use.House, decay?: Decay) {
  if (kit.dress && use === Use.House && !decay && w >= 15) { dressed(b, kit.dress, x, z, turn, w, d, storeys); return; }
  const kind = b.pick(kit.shape), h = storeys * STOREY * b.between(0.9, 1.12), body = b.pick(look.body), shade = b.between(0.84, 1.1);
  if (decay && b.rng() < decay.ruined) { // walls broken off short, no roof
    b.add('block', body, use, x, z, turn + b.between(-0.03, 0.03), w * b.between(0.5, 1), h * b.between(0.15, 0.7), d * b.between(0.4, 1), 0, shade);
    return;
  }
  const roof = kind === 'flat' || kind === 'stack' ? body : b.pick(look.roof), town = use === Use.House;
  // Rows stand along the street with their yards behind. Each house in a row has the same roof line from afar.
  const deep = town && d > 40 ? Math.min(44, Math.max(32, d * 0.5)) : d, yard = d - deep, count = Math.max(1, Math.round(w / (town && w > 52 ? b.between(25, 33) : 60))), rise = kit.pitch * Math.min(w, deep) * 0.66;
  b.home = town;
  b.seed = b.rng();
  if (b.home) b.homes.push({ x, z, turn, w, d, h, storeys, kind, body, roof, pitch: kit.pitch, shade, count, deep, rise, seed: b.seed, yard: b.rng(), tone: b.between(0.88, 1.1) });
  if (town && yard > 0) {
    x -= (yard / 2) * Math.sin(turn); z += (yard / 2) * Math.cos(turn); d = deep;
  }
  if (kind === 'flat') b.add('block', body, use, x, z, turn, w, h, d, 0, shade);
  else if (kind === 'stack') for (let i = 0; i < count; i++) { const u = ((i + 0.5) / count - 0.5) * w; b.add('stack', body, use, x + u * Math.cos(turn), z + u * Math.sin(turn), turn, w / count, h, d, 0, shade); }
  else { b.add('body', body, use, x, z, turn, w, h, d, 0, shade); b.add(kind === 'cone' ? 'cone' : kind === 'hip' && (count === 1 || !town) ? 'hip' : 'gable', roof, use, x, z, turn, town ? w * EAVES : w, rise, d, h, town ? b.homes.at(-1)!.tone : undefined); }
  b.home = false;
  b.seed = undefined;
}

export function towerAt(b: Builder, kind: 'tower' | 'square', mat: Mat, cap: Mat | undefined, use: Use, x: number, z: number, turn: number, w: number, h: number, capH = w * 0.9, shade = 1) {
  b.add(kind === 'tower' ? 'tower' : 'block', mat, use, x, z, turn, w, h, w, 0, shade);
  if (cap) b.add(kind === 'tower' ? 'cone' : 'hip', cap, use, x, z, turn, w, capH, w, h, 1);
}

/** Where a line from `at` out at an angle crosses the wall from a to b, and which way the wall runs there. */
function onLine([ax, az]: P2, [bx, bz]: P2, at: P2, g: number) {
  const dx = bx - ax, dz = bz - az, c = Math.cos(g), s = Math.sin(g), t = Math.min(1, Math.max(0, ((at[0] - ax) * s - (at[1] - az) * c) / (dx * s - dz * c)));
  return { x: ax + dx * t, z: az + dz * t, way: Math.atan2(dz, dx) };
}
/** A gate from the kits in the line of a wall: its middle there, which way the wall runs, and how far its own stretch reaches. */
interface Stood { x: number; z: number; way: number; half: number; of: InWall }
/** Stands them, each at the free way out that lies nearest to where it belongs. */
function standGates(b: Builder, models: readonly InWall[], ways: { g: number; x: number; z: number; way: number }[], plots: Plot[]): Stood[] {
  const out: Stood[] = [], free = [...ways], off = (g: number, to: number) => Math.abs(((g - to + Math.PI * 3) % TAU) - Math.PI);
  const stand = (m: InWall, { x, z, way }: (typeof ways)[number]) => {
    const plot = { id: m.id, x: x - m.line * Math.sin(way), z: z + m.line * Math.cos(way), w: m.w, d: m.d, turn: way + Math.PI }; // its front, which is z, looks out
    if (!dry(b, plot)) return;
    out.push({ x, z, way, half: m.half, of: m }); plots.push(plot);
    b.ground.take(plot.x, plot.z, m.w, m.d, plot.turn);
    raise(b, m.id, plot);
  };
  for (const m of models) if (m.faces !== undefined && free.length) { free.sort((p, q) => off(p.g, m.faces!) - off(q.g, m.faces!)); stand(m, free.shift()!); }
  const rest = models.find((m) => m.faces === undefined);
  if (rest) for (const way of free) stand(rest, way);
  return out;
}
/** What is left of the wall from a to b beside the gates, drawn to their very ends. */
function upTo(a: P2, b: P2, gates: readonly Stood[]): [P2, P2][] {
  let runs: [P2, P2][] = [[a, b]];
  for (const { x, z, way, half } of gates) {
    const c = Math.cos(way), s = Math.sin(way), along = ([px, pz]: P2) => (px - x) * c + (pz - z) * s, end = (k: number): P2 => [x + k * c * half, z + k * s * half];
    runs = runs.flatMap(([p, q]): [P2, P2][] => {
      const from = along(p), to = along(q);
      if (from >= half) return [[from < half + 1 ? end(1) : p, q]];
      if (to <= -half) return [[p, to > -half - 1 ? end(-1) : q]];
      return [...(from < -half ? [[p, end(-1)] as [P2, P2]] : []), ...(to > half ? [[end(1), q] as [P2, P2]] : [])];
    });
  }
  return runs;
}

/** The stones of a wall where it was blown open, heaped in the gap and thrown to both sides. */
function strewn(b: Builder, x: number, z: number, way: number, feet: number, w: Kit['wall']) {
  const rng = seeded(4711), c = Math.cos(way), s = Math.sin(way); // dice of its own, so that nothing else in the town moves
  for (let i = 0, n = Math.round(feet / 5); i < n; i++) {
    const u = (rng() - 0.5) * feet * 1.15, v = (rng() + rng() - 1) * 75, near = 1 - Math.abs(v) / 90, size = 9 + 15 * rng() * near;
    b.parts.push({ shape: 'common:rubble', mat: w.mat, use: Use.Wall, order: 0, x: x + u * c - v * s, z: z + u * s + v * c, up: 0, turn: rng() * TAU, w: size, h: 2 + 8 * near * rng(), d: size * (0.6 + 0.5 * rng()), shade: (w.shade ?? 1) * (0.7 + 0.25 * rng()) });
  }
}

function ringWall(b: Builder, kit: Kit, w: Kit['wall'], R: number, edge: (a: number) => number, gates: number[], square: boolean, ruined: boolean, at: P2 = [0, 0], open?: { facing: number; open: number }, models: readonly InWall[] = [], plots: Plot[] = [], box?: readonly [number, number], breach?: Fate['breach']) {
  const sharp = box ? [1, -1].flatMap((u) => [1, -1].map((v) => Math.atan2(v * box[1], u * box[0]))) : [];
  const n = square ? 4 : Math.max(14, Math.min(Math.max(72, R / 40), Math.round((TAU * R) / 260))), corner = (i: number): P2 => {
    let a = square ? Math.PI / 4 + (i / 4) * TAU : (i / n) * TAU;
    for (const s of box ? sharp : []) if (Math.abs((((a - s + Math.PI * 3) % TAU) + TAU) % TAU - Math.PI) <= Math.PI / n) a = s;
    const r = R * edge(a);
    return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)];
  };
  const cap = w.cap ?? (kit.pitch > 0.9 ? kit.markRoof[0] : undefined), tw = Math.max(w.thick * 1.9, w.height * 0.62);
  let since = Infinity;
  const stood = standGates(b, models, gates.map((g) => { // where the line of the wall crosses the way out
    if (square) return { g, ...onLine(corner(Math.floor((g - Math.PI / 4) / (TAU / 4) + 1e-6)), corner(Math.floor((g - Math.PI / 4) / (TAU / 4) + 1e-6) + 1), at, g) };
    const i = Math.floor((g / TAU) * n);
    return { g, ...onLine(corner(i), corner(i + 1), at, g) };
  }), plots);
  /** A length of wall. Beside a gate from the kits it is as high to its walk as that is, with as much to stand behind. */
  const stretch = (x: number, z: number, way: number, long: number, share = 1) => {
    if (breach) { // blown open where the line of the wall meets that direction
      const c = Math.cos(way), s = Math.sin(way), ca = Math.cos(breach.at), sa = Math.sin(breach.at), px = x - at[0], pz = z - at[1], u = (pz * ca - px * sa) / (c * sa - s * ca), half = breach.feet / 2;
      if (Math.abs(u) < long / 2 && (px + u * c) * ca + (pz + u * s) * sa > 0) {
        for (const [from, to, high] of [[-long / 2, u - half - 9, 1], [u - half - 9, u - half, 0.55], [u + half, u + half + 9, 0.4], [u + half + 9, long / 2, 1]]) if (to - from > 1 && from >= -long / 2 - 1 && to <= long / 2 + 1) length(x + ((from + to) / 2) * c, z + ((from + to) / 2) * s, way, to - from, high);
        strewn(b, x + u * c, z + u * s, way, breach.feet, w);
        return;
      }
    }
    length(x, z, way, long, share);
  };
  const length = (x: number, z: number, way: number, long: number, share: number) => {
    if (!stood.length || w.mat === 'wood') { b.add('curtain', w.mat, Use.Wall, x, z, way + Math.PI, long, w.height * share, w.thick, 0, w.shade ?? 1); return; }
    const out = w.thick / 2 - 1.1;
    b.add('rampart', w.mat, Use.Wall, x, z, way, long, w.height * share, w.thick, 0, w.shade ?? 1);
    if (share === 1) b.add('rampart', w.mat, Use.Wall, x + out * Math.sin(way), z - out * Math.cos(way), way, long, 6, 2.2, w.height, w.shade ?? 1);
  };
  for (let i = 0; i < n; i++) {
    const [ax, az] = corner(i), [bx, bz] = corner(i + 1), len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax);
    const cuts = square ? Math.max(3, Math.round(len / 330) | 1) : 1;
    for (let k = 0; k < cuts; k++) {
      const t = (k + 0.5) / cuts, x = ax + (bx - ax) * t, z = az + (bz - az) * t, here = Math.atan2(z - at[1], x - at[0]);
      if (open && Math.cos(here - open.facing) > Math.cos(open.open)) continue; // the harbour side
      const met = stood.filter((s) => Math.hypot(x - s.x, z - s.z) < len / cuts / 2 + s.half);
      if (met.length) { // a gate from the kits brings its own stretch of wall. This one runs up to it
        for (const [[px, pz], [qx, qz]] of upTo([ax + ((bx - ax) * k) / cuts, az + ((bz - az) * k) / cuts], [ax + ((bx - ax) * (k + 1)) / cuts, az + ((bz - az) * (k + 1)) / cuts], met)) {
          const mx = (px + qx) / 2, mz = (pz + qz) / 2, long = Math.hypot(qx - px, qz - pz), way = Math.atan2(qz - pz, qx - px);
          if (!b.set.blocked(mx, mz)) stretch(mx, mz, way, long);
          b.ground.take(mx, mz, long, w.thick + 16, way);
        }
        since = 0;
        continue;
      }
      const gate = square ? k === (cuts - 1) / 2 && gates.some((g) => Math.cos(g - here) > 0.9) : gates.some((g) => Math.abs(((g - here + Math.PI * 3) % TAU) - Math.PI) < Math.PI / n);
      const dry = !b.set.blocked(x, z);
      if (gate) for (const side of [-1, 1]) { // twin gate towers with the road between
        const o = Math.max(40, tw * 0.9) * side;
        if (dry) towerAt(b, w.tower === 'tower' ? 'tower' : 'square', w.mat, cap, Use.Wall, x + o * Math.cos(turn), z + o * Math.sin(turn), turn, tw * 1.15, w.height * 1.5, undefined, w.shade);
      }
      else if (dry && !(ruined && b.rng() < 0.45)) stretch(x, z, turn, len / cuts, ruined ? b.between(0.3, 0.9) : 1);
      if (!gate) b.ground.take(x, z, len / cuts, w.thick + 16, turn);
      since += len / cuts;
      if (w.tower !== 'none' && since >= w.every && (!ruined || b.rng() < 0.6)) {
        const cx = ax + ((bx - ax) * k) / cuts, cz = az + ((bz - az) * k) / cuts;
        if (!b.set.blocked(cx, cz)) towerAt(b, w.tower, w.mat, cap, Use.Wall, cx, cz, turn, tw, w.height * b.between(1.3, 1.5), undefined, w.shade);
        since = 0;
      }
    }
  }
  const model = stood.find((s) => s.of.moat)?.of, moat = model?.moat;
  if (!moat) return;
  const line: P2[] = [], put = (p: P2) => { const last = line.at(-1); if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 2) line.push(p); };
  for (let i = 0; i < n; i++) {
    const p = corner(i), q = corner(i + 1);
    for (const run of upTo(p, q, stood.filter((s) => off(s.x, s.z, p, q) < s.half))) run.forEach(put);
  }
  if (Math.hypot(line[0][0] - line.at(-1)![0], line[0][1] - line.at(-1)![1]) < 2) line.pop();
  digMoat(b, line, { ...moat, near: moat.near - moat.wall, far: moat.far - moat.wall, road: model.d / 2 - model.line + 20 }, w.mat, w.shade ?? 1, (x, z) => stood.some((s) => Math.hypot(x - s.x, z - s.z) < 5));
}

/** The buildings a traveller would name. Each one takes its ground before any house does. */
function addMark(b: Builder, mark: Mark, kit: Kit, R: number, heart: number, slot: number, city: boolean, chart?: Chart, within: (x: number, z: number) => boolean = () => true, core?: { x: number; z: number; rx: number }, plots?: Plot[], front?: (size: number) => P2) {
  const { markMat: m } = kit, cap = b.pick(kit.markRoof), size = Math.min(R * 0.12, city ? 420 : 190);
  const spot = (far: number): P2 => {
    for (let i = 0; i < 30; i++) {
      const a = b.rng() * TAU, inside = core && b.rng() < 0.6; // most of them in the inner city
      const r = inside ? core.rx * 0.85 * Math.sqrt(b.rng()) : heart + size + b.rng() * R * far, x = (inside ? core.x : 0) + r * Math.cos(a), z = (inside ? core.z : 0) + r * Math.sin(a);
      if (within(x, z) && !b.set.blocked(x, z) && b.ground.free(x, z, size, size, 0)) return [x, z];
    }
    return [heart + size, 0];
  };
  const claim = (x: number, z: number, w: number, d = w, turn = 0) => { b.ground.take(x, z, w * 1.15, d * 1.15, turn); plots?.push({ id: mark, x, z, w: w * 1.05, d: d * 1.05, turn }); }; // lanes end at it
  switch (mark) {
    case 'palace': {
      const [x, z] = slot > 0 ? spot(0.4) : chart?.palace ? [chart.palace[0] * R, chart.palace[1] * R] : front ? front(size) : [0, -heart - size * 0.8], h = size * 0.28;
      claim(x, z, size * 1.5, size);
      b.add('body', m, Use.Mark, x, z, 0, size * 1.2, h, size * 0.5, 0, 1); b.add('hip', cap, Use.Mark, x, z, 0, size * 1.2, h * 0.5, size * 0.5, h);
      for (const s of [-1, 1]) {
        b.add('body', m, Use.Mark, x + s * size * 0.5, z + size * 0.32, 0, size * 0.24, h * 0.8, size * 0.6, 0, 1);
        b.add('hip', cap, Use.Mark, x + s * size * 0.5, z + size * 0.32, 0, size * 0.24, h * 0.4, size * 0.6, h * 0.8);
        towerAt(b, 'tower', m, cap, Use.Mark, x + s * size * 0.6, z - size * 0.22, 0, size * 0.16, h * 2.1, size * 0.26);
      }
      b.add('tower', m, Use.Mark, x, z, 0, size * 0.3, h * 1.9, size * 0.3, 0, 1); b.add(kit.dome ?? 'dome', cap, Use.Mark, x, z, 0, size * 0.3, size * (kit.dome ? 0.32 : 0.2), size * 0.3, h * 1.9, 1);
      break;
    }
    case 'sun-palace': {
      // A square mass where the two avenues cross, rising in steps to its middle.
      const s = size * 1.7, h = s * 0.13;
      claim(0, 0, s * 1.25);
      for (let k = 0; k < 4; k++) b.add('block', m, Use.Mark, 0, 0, 0, s * (1 - k * 0.22), h * (k + 1), s * (1 - k * 0.22), 0, 1 + k * 0.05);
      for (const [k, far] of [0.5, 0.39, 0.28].entries()) for (const [u, v] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) towerAt(b, 'square', m, cap, Use.Mark, u * s * far, v * s * far, 0, s * 0.09, h * (k * 1.5 + 2.1));
      towerAt(b, 'square', m, cap, Use.Mark, 0, 0, 0, s * 0.13, h * 6.4);
      break;
    }
    case 'domes': for (let i = 0; i < (city ? 5 : 2); i++) {
      const [x, z] = spot(0.6), s = size * b.between(0.45, 0.85);
      claim(x, z, s * 1.3);
      const h = s * 0.5, roof = b.pick(kit.markRoof);
      b.add('block', m, Use.Mark, x, z, 0, s, h, s, 0, 1); b.add(kit.dome ?? 'onion', roof, Use.Mark, x, z, 0, s * 0.66, s * 0.8, s * 0.66, h, 1);
      for (const [u, v] of [[-1, -1], [1, 1], [-1, 1], [1, -1]].slice(0, i % 2 ? 2 : 4)) towerAt(b, 'tower', m, roof, Use.Mark, x + u * s * 0.55, z + v * s * 0.55, 0, s * 0.13, s * 1.15, s * 0.25);
    } break;
    case 'spires': for (let i = 0; i < (city ? 14 : 3); i++) {
      const [x, z] = spot(0.75), w = b.between(0.09, 0.16) * size, h = w * b.between(4, 7);
      claim(x, z, w * 1.4);
      towerAt(b, 'tower', m, b.pick(kit.markRoof), Use.Mark, x, z, 0, w, h, w * 1.7);
    } break;
    case 'square-towers': for (let i = 0; i < (city ? 16 : 3); i++) {
      const [x, z] = spot(0.7), w = b.between(0.14, 0.2) * size, broken = kit.layout === 'grid' && i % 3 === 0, h = w * b.between(2.4, 4.6) * (broken ? 1.8 : 1);
      claim(x, z, w * 1.4);
      b.add('block', m, Use.Mark, x, z, 0, w, h, w, 0, 1);
      // Cairhien's Topless Towers: tops broken in the Aiel War, wrapped in scaffolding.
      if (broken) b.add('block', 'wood', Use.Mark, x, z, 0, w * 1.16, h * 0.16, w * 1.16, h * 0.86); else b.add('hip', cap, Use.Mark, x, z, 0, w, w * 0.35, w, h);
    } break;
    case 'keep': {
      const [x, z] = slot === 0 ? [0, 0] : spot(0.35), s = size * 0.8, h = s * 0.42;
      claim(x, z, s * 1.2);
      b.add('block', m, Use.Mark, x, z, 0, s, h, s, 0, 1); b.add('block', m, Use.Mark, x, z, 0, s * 0.45, h * 1.9, s * 0.45, 0, 1);
      b.add('hip', cap, Use.Mark, x, z, 0, s * 0.45, s * 0.3 * Math.min(1.3, kit.pitch + 0.2), s * 0.45, h * 1.9);
      for (const [u, v] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) towerAt(b, 'square', m, cap, Use.Mark, x + u * s * 0.5, z + v * s * 0.5, 0, s * 0.2, h * 1.45, s * 0.2);
      break;
    }
    case 'bells': for (let i = 0; i < (city ? 9 : 2); i++) {
      const [x, z] = spot(0.75), w = b.between(0.1, 0.16) * size, h = w * b.between(3.4, 5);
      claim(x, z, w * 1.5);
      b.add('block', m, Use.Mark, x, z, 0, w, h, w, 0, 1); b.add('dome', cap, Use.Mark, x, z, 0, w * 0.7, w * 0.8, w * 0.7, h * 0.99, 1);
      b.add('hip', m, Use.Mark, x, z, 0, w, w * 0.8, w, h + w * 0.75, 1);
    } break;
    case 'arena': for (const c of chart?.circles ?? []) {
      const x = R * c.at[0], z = R * c.at[1], r = R * c.r;
      claim(x, z, r * 2.2);
      for (let k = 0; k < 14; k++) b.add('block', m, Use.Mark, x + r * Math.cos((k / 14) * TAU), z + r * Math.sin((k / 14) * TAU), (k / 14) * TAU + Math.PI / 2, r * 0.48, r * 0.3, r * 0.34, 0, 1);
    } break;
    case 'black-towers': for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU, r = R * 0.55, x = r * Math.cos(a), z = r * Math.sin(a), w = size * 0.42;
      if (b.set.blocked(x, z)) continue;
      claim(x, z, w * 1.5);
      const dark = kits.shadow.markMat;
      b.add('block', dark, Use.Mark, x, z, a, w * 1.4, w * 0.8, w * 1.4, 0, 1); b.add('tower', dark, Use.Mark, x, z, a, w * 0.8, w * 2.6, w * 0.8, 0, 1);
    } break;
    case 'inn': {
      // The biggest house in the village, on the green, with its stable behind.
      const x = heart + 34, z = 0, q = Math.PI / 2; // at the east end, like the Winespring Inn
      claim(x, z, 46, 84); claim(x + 62, z + 14, 30, 60);
      b.add('body', 'stone', Use.Mark, x, z, q, 78, 13, 38, 0, 1); b.add('body', 'whitestone', Use.Mark, x, z, q, 82, 11, 42, 13, 1);
      b.add('gable', 'roof', Use.Mark, x, z, q, 82, 22, 42, 24, 1); b.add('body', 'wood', Use.House, x + 62, z + 14, q, 56, 12, 26); b.add('gable', b.pick(kit.roof), Use.House, x + 62, z + 14, q, 56, 14, 26, 12);
      break;
    }
    case 'banners': break; // hung on houses below
  }
}

/** Side of a town's districts, which index.ts draws each in its own detail. Floor tiles fit them exactly. */
export const districtFt = (R: number) => Math.min(1100, Math.max(800, R / 9));
/** Trodden ground under the streets, or grass in a village, in rings of alternating tone. From far off it holds the houses together
 *  as one patch of the cloth. */
export function* floor(b: Builder, R: number, edge: (a: number) => number, reach: number, mat: Mat = GROUND, high = THICK, from = -1): Generator<void, void> {
  const tile = districtFt(R) / (R > 5000 ? 2 : R > 1000 ? 4 : 5), n = Math.ceil((R * reach * 1.25) / tile), RINGS = 6;
  for (let i = -n; i <= n; i++) { yield; for (let j = -n; j <= n; j++) {
    const x = (i + 0.5) * tile, z = (j + 0.5) * tile, r = Math.hypot(x, z) / (R * edge(Math.atan2(z, x)));
    if (r > reach || r <= from) continue;
    const lay = (u: number, v: number, size: number) => { // cut smaller along the water
      const q = size / 2;
      if (![[0, 0], [q, q], [-q, q], [q, -q], [-q, -q], [q, 0], [-q, 0], [0, q], [0, -q]].some(([c, d]) => b.set.blocked(u + c, v + d))) b.add('floor', mat, Use.Ground, u, v, 0, size * 1.02, high, size * 1.02, 0, Math.floor(r * RINGS) % 2 ? 0.86 : 1.08);
      else if (size > 90) for (const c of [-1, 1]) for (const d of [-1, 1]) lay(u + (c * q) / 2, v + (d * q) / 2, q);
    };
    lay(x, z, tile);
  } }
}

/** A stedding, as src/layers/settlements/stedding.ts lays it out. */
function* stedding(b: Builder, place: Place, R: number): Generator<void, Laid> {
  const seed = hashText(place.id);
  if (place.id === 'artur-hawkwing-statue-ruin') return yield* fallen(b, seed, R);
  return yield* place.status === 'inhabited' ? living(b, sizeOf(place.id, seed), seed) : left(b, seed, { radius: R, blighted: place.region === 'great-blight', waygate: place.id === 'abandoned-stedding-toman-head' ? TOMAN_GATE : undefined });
}

/** How high a building may stand at a point, in feet, and not hide what a plan keeps in view. */
function sights(chart: Chart | undefined, hills: ReturnType<typeof hillsOf>): (x: number, z: number) => number {
  const over0 = riseFt(hills, 0, 0), land = (x: number, z: number) => riseFt(hills, x, z) - over0;
  const lines = (chart?.views ?? []).flatMap(({ eye, up, over }) => [...walk(over, () => 40)].map(([x, z]) => ({ eye, up, dx: x - eye[0], dz: z - eye[1], far: Math.hypot(x - eye[0], z - eye[1]), to: land(x, z) + 5 })));
  return (x, z) => {
    let most = Infinity;
    for (const { eye, up, dx, dz, far, to } of lines) {
      const u = x - eye[0], v = z - eye[1], t = (u * dx + v * dz) / (far * far);
      if (t > 0 && t < 1 && Math.abs(u * dz - v * dx) / far < 75) most = Math.min(most, up + (to - up) * t - land(x, z));
    }
    return most;
  };
}

/** A great street in lengths, with or without green down its middle. There is none before a gate or where another great street
 *  comes in, so that both halves join there, and every few hundred feet one can cross. Through a gate the street is as wide as the arch. */
function lengths(chart: Chart, v: Chart['avenues'][number], R: number): Length[] {
  let all = cutUp.get(v);
  if (!all) cutUp.set(v, (all = [...lengthsOf(chart, v, R)]));
  return all;
}
interface Length { pts: P2[]; width: number; green: boolean }
/** By avenue: both those that plant one and those that pave it ask. */
const cutUp = new WeakMap<Chart['avenues'][number], Length[]>();
function* lengthsOf(chart: Chart, v: Chart['avenues'][number], R: number): Generator<Length> {
  const feet = (pts: readonly P2[]) => pts.map(([x, z]): P2 => [x * R, z * R]), own = feet(v.pts), others = chart.avenues.filter((o) => o !== v).map((o) => { const pts = feet(o.pts), room = (o.width + v.width * GREEN) / 2 + 50, [xs, zs] = [0, 1].map((k) => pts.map((p) => p[k])); return { pts, room, x0: Math.min(...xs) - room, z0: Math.min(...zs) - room, x1: Math.max(...xs) + room, z1: Math.max(...zs) + room }; });
  const line = [...walk(own, () => 30)].map(([x, z]): P2 => [x, z]), gate = (p: P2) => v.gate ? Math.hypot(p[0] - own[0][0], p[1] - own[0][1]) : Infinity;
  line.push(own[own.length - 1]);
  const isGreen = (p: P2, i: number) => v.planted === true && i > 2 && i < line.length - 3 && gate(p) > v.width + 220 && (i * 30) % 780 > 70 && !others.some((o) => p[0] > o.x0 && p[0] < o.x1 && p[1] > o.z0 && p[1] < o.z1 && o.pts.some((q, k) => k > 0 && off(p[0], p[1], o.pts[k - 1], q) < o.room));
  if (v.gate) yield { pts: [own[0], ...line.filter((p) => gate(p) < v.width / 2 + 60)], width: Math.min(v.width, chart.quilt ? 58 : 40), green: false };
  const rest = line.map((p, i) => ({ p, green: isGreen(p, i) })).filter(({ p }) => gate(p) > v.width / 2 + 24);
  for (let i = 0; i < rest.length - 1;) {
    let k = i + 1;
    while (k < rest.length - 1 && rest[k].green === rest[i].green) k++;
    yield { pts: rest.slice(i, k + 1).map((q) => q.p), width: v.width, green: rest[i].green };
    i = k;
  }
}
/** Where the lawns of an inner city begin, as a share of the way to its wall. Nearer to the Palace there is no room for them. */
const LAWNS = 0.66;
/** How much of a planted street's width is green. */
const GREEN = 0.36;

/** The great streets of a recorded plan, with their trees, and its squares. They take their ground first. */
function* avenues(b: Builder, chart: Chart, R: number): Generator<void, void> {
  const at = ([x, z]: P2): P2 => [x * R, z * R];
  for (const q of chart.squares ?? []) {
    const [x, z] = at(q.at), turn = chart.turn ?? 0;
    b.add('strip', PAVING, Use.Ground, x, z, turn, q.w * R, 1, q.d * R, 0, 1);
    b.ground.take(x, z, q.w * R, q.d * R, turn);
  }
  for (const v of chart.avenues) {
    yield;
    for (const { pts, green } of lengths(chart, v, R)) if (green && pts.length > 3) { // the street itself is one of chartStreets()
      b.lane(pts, v.width * GREEN, Way.Grass, true);
      for (const [x, z] of walk(pts.slice(1, -1), () => 120)) b.tree(Use.Field, x, z, 38);
    }
    for (const [x, z, turn] of walk(v.pts.map(at), () => 120)) {
      b.ground.take(x, z, 126, v.width, turn);
    }
  }
  if (chart.belt > 0.05) for (let i = 0; i < (chart.quilt ? 2600 : 420); i++) { // groves inside the wall
    if (i % 90 === 0) yield;
    const a = b.rng() * TAU, r = R * rim(chart.outline)(a) * (1 - chart.belt * b.between(0.28, 0.95)), x = r * Math.cos(a), z = r * Math.sin(a), w = b.between(50, 80);
    if (b.set.blocked(x, z) || !b.ground.free(x, z, w, w, 0)) continue;
    b.ground.take(x, z, w * 0.7, w * 0.7, 0);
    b.tree(Use.Field, x, z, w);
  }
}

/** What a city needs to know of its people to be laid out round them: how close they live, feet from the middle to the foot of its hill, and where nobody does. */
interface Crowd { close(x: number, z: number): number; foot(a: number): number; open: Open[] }

/** Side streets of a recorded plan: they wander round its inner city, or its middle, and out to the wall. */
function* chartStreets(b: Builder, chart: Chart, R: number, kit: Kit, spacing: number, within: (x: number, z: number) => boolean, inward: (x: number, z: number) => number, bare: number, parks: Park[], markets: Market[], dry: (x: number, z: number, w: number) => boolean, water?: P2, crowd?: Crowd, islands?: City, quay?: Quay): Generator<void, Street[]> {
  const out: Street[] = [], round = () => 1, { inner } = chart, [cx, cz] = inner?.at ?? chart.squares?.[0].at ?? [0, 0];
  /** Keeps the runs of a street that lie on its own side of the walls. */
  const cut = function* (list: Street[], keep: (x: number, z: number) => boolean, place: (p: P2) => P2): Generator<void, void> {
    for (const [i, s] of list.entries()) {
      if (i % 40 === 0) yield;
      let run: P2[] = [];
      const end = () => { if (run.length > 1) out.push({ ...s, pts: run }); run = []; };
      for (const p of s.pts.map(place)) if (keep(...p)) run.push(p); else end();
      end();
    }
  };
  const spokes = (n: number) => Array.from({ length: n }, (_, i) => ((i + b.rng() * 0.5) / n) * TAU);
  const at = ([x, z]: P2): P2 => [x * R, z * R];
  for (const v of chart.avenues) for (const { pts, width, green } of lengths(chart, v, R)) out.push({ pts, width, canal: false, way: Way.Paved, open: green ? width * GREEN : undefined });
  if (islands) {
    yield* digCanals(b, islands.waters, 'stone', 0.8);
    const all = yield* cityStreets(b, islands, chart.avenues.map((v) => ({ pts: v.pts.map(at), width: v.width })), within, quay), { streets, bridges } = bridged([...out, ...all], islands.waters);
    markets.push(...squaresOf(b, islands, chart.avenues.filter((v) => v.gate).map((v) => at(v.pts[0])), water));
    yield* adorn(b, islands, bridges, kit.dress!);
    if (quay) quayside(b, quay, islands);
    if (stateOf('swovan-night', b.set.now) === 'as-drawn') b.dances = dancesIn(islands.squares);
    return streets;
  }
  /** Inside the wall of the inner city the streets go round its palace. */
  const ring = function* (): Generator<void, void> { if (inner) yield* cut(organicStreets(b, inner.rx * R * (1 - 0.07 * bare), 200, round, inner.gates, kit, spacing * 1.05), (x, z) => inward(x, z) < 1 - 0.06 * bare, ([x, z]) => [cx * R + x, cz * R + z * squash]); };
  const from = inner ? inner.rx * R * (1 + 0.16 * bare) : (chart.squares?.[0].w ?? 0.08) * R * 0.6, squash = inner ? inner.rz / inner.rx : 1;
  yield;
  if (chart.bends && inner) {
    const { streets, markets: sold } = yield* quilt(b, R, (x, z) => within(x, z) && inward(x, z) > 1.05, { quarter: 1250, space: [150, 190], deep: 62, widths: [26, 17, 11], way: Way.Paved, rng: b.rng, sway: 0.45, squares: true });
    markets.push(...shareOut(sold, chart.avenues.filter((v) => v.gate).map((v) => at(v.pts[0])), [cx * R, cz * R]));
    out.push(...outside(streets, parks));
    yield* ring();
    return goRound(out, markets);
  }
  if (crowd && inner) {
    const { streets, markets: sold, open } = yield* quilt(b, R, (x, z) => within(x, z) && inward(x, z) > 1.05, { wards: 1750, of: (p) => wardOf(crowd.close(...p)), sells: (p) => crowd.close(...p) > 0.4 });
    crowd.open.push(...open);
    markets.push(...shareOut(sold, chart.avenues.filter((v) => v.gate).map((v) => at(v.pts[0])), [cx * R, cz * R]));
    out.push(...outside(streets, parks), ...outside(yield* wound(b, crowd.foot, (a) => 0.975 * R / Math.hypot(Math.cos(a) / inner.rx, Math.sin(a) / inner.rz), chart.avenues.map((v) => v.pts.map(at)), (x, z) => inward(x, z) < 0.965), parks));
    return out;
  }
  yield* cut(organicStreets(b, R * 1.75, from, round, spokes(11), kit, spacing), (x, z) => within(x, z) && inward(x, z) > 1 + 0.1 * bare, ([x, z]) => [cx * R + x, cz * R + z * (1 + (squash - 1) * Math.min(1, from / Math.hypot(x, z)))]);
  // A canal can't stop at a market and go on behind it.
  const boats = out.filter((s) => s.canal).flatMap((s) => [...walk(s.pts, () => 40)]);
  const sold = yield* scattered(b.rng, R, Math.min(9, Math.round(R / 1100)), (x, z, w) => b.ground.free(x, z, w, w, 0) && within(x, z) && within(x + w / 2, z) && within(x - w / 2, z) && within(x, z + w / 2) && within(x, z - w / 2) && (inward(x, z) > 1.15 || inward(x, z) < 0.8) && !parks.some((p) => inPark(p, x, z, w / 2)) && dry(x, z, w) && boats.every(([u, v]) => Math.hypot(u - x, v - z) > w * 0.55 + 14));
  markets.push(...shareOut(sold, chart.avenues.filter((v) => v.gate).map((v) => at(v.pts[0])), [cx * R, cz * R], water));
  for (const m of markets) for (const [x, z] of over(m.ring, 14)) b.ground.take(x, z, 20, 20, 0);
  yield* ring();
  return goRound(out, markets);
}

/** The whole plan at once. */
export function planTown(place: Place, set: Setting): Town {
  for (const steps = planSteps(place, set); ;) { const s = steps.next(); if (s.done) return s.value; }
}

/** The plan in small steps, so that laying out a city never holds up a frame. */
export function* planSteps(place: Place, set: Setting, R = radiusFt(place)): Generator<void, Town> {
  const town = yield* layOut(place, set, R);
  town.empty = place.type === 'ruin' || !LIVES.has(set.fate?.is ?? statusOf(place, set.now)) || place.culture === 'shadow';
  yield* corners(town);
  if (!town.empty) yield* employ(town, hashText(`${place.id} trades`), place.type === 'fortress' ? IN_A_FORT : place.id === 'ebou-dar' ? WITH_WEAVERS : undefined);
  return town;
}
function* layOut(place: Place, set: Setting, R: number): Generator<void, Town> {
  const mine = own[place.id] ?? {}, base: Kit = kits[cultureOf(place)], dress = dressOf(place, set.now), kit: Kit = { ...base, ...lookOf(dress), ...mine.kit, dress };
  const rng = seeded(hashText(place.id)), ruined = place.type === 'ruin' || place.status === 'ruined' || place.status === 'destroyed';
  const plots: Plot[] = [], b = new Builder(rng, set, R * (isDrawn(place) || charts[place.id]?.across ? 2.2 : 1.45)), done = (streets: Street[] = [], urban = false, stand?: P2, inner?: (x: number, z: number) => boolean, markets?: readonly Market[]): Town => ({ markets: markets?.map((m) => { const stones = stonesIn(place, SQUARE); return { ...m, way: !urban ? undefined : stones && !SOFT.has(m.sells!) ? Way.Paved : Way.Trodden, stone: toldOf(stones) }; }), radius: R, parts: mixed(b.parts, rng), details: b.details, insides: b.insides, homes: b.homes, streets: madeOf(place, streets, inner), stone: toldOf(stonesIn(place, SQUARE)), lanes: [...b.lanes, ...b.floors].map((l) => (l.way === Way.Paved && l.stone === undefined ? { ...l, ...madeOf(place, [{ ...l, canal: false }], inner)[0] } : l)), pits: b.pits, blocked: set.blocked, trees: set.trees, free: (x, z, w, d, turn) => b.ground.free(x, z, w, d, turn), urban, beds: urban, stand, named: plots, ...(b.dances && { dances: b.dances }) });

  const fate = set.fate ?? fateOf(place.id, set.now);
  b.shells = !!fate.walls;
  let marketEdge: readonly P2[] | undefined, due = 0.5; // the edge once there is one
  const burns = (x: number, z: number) => burnsAt(fate, [x / R, z / R], marketEdge && toRing(marketEdge, x, z) / R);
  // Few houses stand round a square, so there one in so many burns, whatever the dice say.
  b.burning = fate.where === 'square' ? (x, z) => { due += burns(x, z); if (due < 1) return 0; due--; return 0.9999; } : fate.where ? burns : fate.burnt ?? 0;
  if (place.id === 'falme' && stateOf('falme-scars', set.now) === 'as-drawn') b.burning = ROOFLESS;
  if (place.id === 'tar-valon') { const { streets, markets, ...rest } = yield* tarValon(b, kit, R, plots); return { ...done(streets, true, undefined, undefined, markets), ...rest, free: () => false, beds: false, blocked: () => false }; }
  if (stateOf(place.id, set.now) === 'gone' && place.id !== 'black-tower') return done();
  if (place.id === 'shadar-logoth') { const { streets, stand } = yield* shadarLogoth(b); return { ...done(streets, true, stand), free: () => false, beds: false }; } // no gardens between the houses
  if (place.id === 'rhuidean') { const { streets, stand } = yield* rhuidean(b); return { ...done(streets, false, stand), streets, lanes: [...b.lanes, ...b.floors], free: () => false }; }
  if (place.id === 'seven-towers') { const { stand, clear } = yield* sevenTowers(b); return { ...done([], false, stand), clear }; }
  if (place.id === 'salidar') { const { stand, clear } = yield* salidar(b); return { ...done([], false, stand), clear }; }
  if (place.id in LONE) { const { stand, clear, streets = [], posts } = yield* lone(b, place.id); return { ...done(streets, false, stand), clear, posts }; }
  if (isDrawn(place)) { const stand = yield* drawn[place.id](b, kit); return done([], false, stand ?? undefined); }
  if (isStedding(place)) { const { stand, streets, clear } = yield* stedding(b, place, R); return { ...done(streets, false, stand), clear }; }
  if (kit.layout === 'hold' && !ruined) { const { stand, streets } = yield* hold(b, place.id, hashText(place.id), R * 1.4); return done(streets, false, stand); }
  if (place.id in CAMPS) { const { stand, streets } = yield* tuathaanCamp(b, place.id); return done(streets, false, stand); }
  if (place.type === 'inn') {
    house(b, kit, kit, 0, 0, 0, 76, 40, 3, Use.Mark); house(b, kit, kit, 58, 44, Math.PI / 2, 60, 28, 1, Use.House); house(b, kit, kit, -52, 50, Math.PI / 2, 44, 24, 1, Use.House);
    return done();
  }

  const square = kit.layout === 'grid', city = R > 2500, village = place.type === 'village', fort = place.type === 'fortress';
  const plotted = charts[place.id], chart = plotted && laid(plotted, set.roads);
  const { box } = mine, edge = chart ? rim(chart.outline) : mine.outline ? rim(mine.outline as P2[]) : box ? (a: number) => 1 / Math.max(Math.abs(Math.cos(a)) / box[0], Math.abs(Math.sin(a)) / box[1]) : outline(rng, square, village ? 0.2 : 0.11), roads = square && !set.roads.length ? [0, Math.PI / 2, Math.PI, -Math.PI / 2] : set.roads;
  const gates = mine.ways && typeof mine.ways !== 'number' ? [...mine.ways] : square ? [0, Math.PI / 2, Math.PI, -Math.PI / 2] : chart ? chart.avenues.filter((a) => a.gate).map(({ pts: [[x, z]] }) => Math.atan2(z, x)) : gatesFor(rng, roads, mine.ways ?? (city ? 7 : village ? 3 : 4));
  const known = ruined ? [] : addressed(place), middle = known.find((a) => a.seat && a.at?.[0] === 0 && a.at[1] === 0);
  const named = ruined ? { seats: [] } : seatsOf(place), heart = mine.heart ?? named.heart ?? Math.max(city ? 230 : village ? 105 : 120, middle ? Math.max(middle.w, middle.d) / 2 + 30 : 0), wild = !square && !chart, walled = (kit.walled as readonly string[]).includes(place.type);
  // A house drawn in a big city stands for a short terrace.
  const grain = city ? 1.55 + Math.min(R, 9000) / 9000 : village ? 1 : 1.15, gap = village ? kit.gap * 2.6 : kit.gap, depth = kit.depth * grain, spacing = depth * 2 + (village ? 130 : city ? 52 : 50);

  /** Would either end of a house this wide, or its middle, stand in water? */
  const wet = (x: number, z: number, w: number, turn: number) => [0, 0.5, -0.5].some((k) => set.blocked(x + k * w * Math.cos(turn), z + k * w * Math.sin(turn)));
  const wall = { ...kit.wall, ...mine.wall };
  const gated = ruined ? undefined : gatesOf(place.id);
  if (walled) for (const [i, share] of (mine.walls ?? [1]).entries()) ringWall(b, kit, i ? { ...wall, height: wall.height * 1.1 } : wall, R * share, edge, gates, square, ruined || (place.id === 'lugard' && i > 0), undefined, chart?.water, i ? [] : gated?.outer, plots, box, i ? undefined : fate.breach);
  if (place.id === 'malden') overRoofs(b);
  if (mine.inner?.wall && !charts[place.id]?.inner) ringWall(b, kit, { ...wall, mat: mine.inner.wall, height: wall.height * 1.15 }, R * mine.inner.radius, edge, gates, square, ruined);
  const oval = chart?.inner && { x: chart.inner.at[0] * R, z: chart.inner.at[1] * R, rx: chart.inner.rx * R, rz: chart.inner.rz * R };
  /** 0 in the middle of the inner city, 1 at its wall. */
  const inward = oval ? (x: number, z: number) => Math.hypot((x - oval.x) / oval.rx, (z - oval.z) / oval.rz) : () => Infinity;
  const ovalEdge = (a: number) => oval ? 1 / Math.hypot(Math.cos(a) / oval.rx, Math.sin(a) / oval.rz) / oval.rx : 1;
  if (oval) ringWall(b, kit, { ...wall, mat: mine.inner?.wall ?? 'whitestone', shade: undefined, height: mine.inner?.high ?? wall.height * 1.15, every: 420 }, oval.rx, ovalEdge, chart!.inner!.gates, false, ruined, [oval.x, oval.z], undefined, gated?.inner, plots);
  const built = chart ? 0.965 - chart.belt : walled ? (mine.walls?.[1] ?? 0) > 0.9 ? 0.985 : 0.965 : 1.08, rimAt = (x: number, z: number) => Math.hypot(x, z) / (R * edge(Math.atan2(z, x)));

  // What lies outside a wall, and the bare strip round an inner one, are as wide for a great city as for others.
  const skirt = Math.min(0.24, 1700 / R), bare = oval ? Math.min(1, 1900 / oval.rx) : 1;
  const sight = sights(chart, hillsOf(place.id)), parks: Park[] = [...chart?.parks ?? []];

  // A town that grew has its roads and its market first. All else finds room round them.
  const inner0 = (walled ? mine.walls ?? [] : []).filter((w) => w < 0.97), keepFt = !wild || known.some((a) => a.instead === 'keep') || !(fort || (kit.marks[0] === 'keep' && place.type !== 'village')) ? 0 : Math.min(R * 0.12, city ? 420 : 190) * 0.48 + 62;
  const main = R > 1200 ? 46 : 30, roadways = wild ? roadsOf(b, R, edge, gates, (g) => armOf(set, g), set.arms ?? [], keepFt || middle || named.heart ? Math.max(heart, keepFt, middle ? Math.hypot(middle.w, middle.d) / 2 + 60 : 0) : heart * (village ? 1 : city ? Math.min(1.35, Math.max(0.8, R / 7500)) : 1.35), !!middle || !!named.heart || keepFt > 0, main, mine.market) : undefined, chief = roadways?.market;
  marketEdge = chief?.ring;
  if (chief && !middle && !named.heart && !keepFt) for (const [x, z] of over(chief.ring, 14)) b.ground.take(x, z, 20, 20, 0);
  /** A keep in the middle holds the whole of its plot, corners and all: roads that took one pushed Fal Dara's off its square. Chachin's palace
   *  is still pushed aside like that. In its place it takes the city over what a phone may draw, so it has to get lighter first. */
  const holds = middle?.instead === 'keep', onPlot = (x: number, z: number) => { if (!middle || !holds) return false; const t = middle.turn ?? 0, c = Math.cos(t), s = Math.sin(t); return Math.abs(x * c + z * s) < middle.w / 2 + 40 && Math.abs(z * c - x * s) < middle.d / 2 + 40; };
  for (const way of roadways?.ways ?? []) for (const [x, z, turn] of walk(way, () => 30)) if (!onPlot(x, z) && Math.hypot(x, z) > (middle || named.heart || keepFt ? heart : 0)) b.ground.take(x, z, 30, main, turn);

  const cut = ruined ? undefined : terracesOf(place.id);
  if (cut) yield* faceTerraces(b, cut, R * 0.86 - 60, wall.mat, wall.shade ?? 0.94);

  const bank = set.shore && Math.min(set.shore.distance - 120, R * 0.9);
  const around: Around = { R, market: chief?.ring, water: set.shore && [Math.cos(set.shore.angle) * bank!, Math.sin(set.shore.angle) * bank!], ok: (x, z) => { const core = inward(x, z); return rimAt(x, z) < built - 120 / R && sight(x, z) > 60 && !parks.some((p) => inPark(p, x, z, 60)) && (chief ? !inRing(chief.ring, x, z) : chart !== undefined || Math.hypot(x, z) > heart * 0.9) && !(core > 1 - 0.05 * bare && core < 1 + 0.09 * bare); } };
  if (named.seats.length) yield* seatNamed(b, named, heart, R, (m) => (m === 'sun-palace' ? [0, 0] : m === 'palace' && chart?.palace ? [chart.palace[0] * R, chart.palace[1] * R] : undefined), plots);
  // Where all great streets lead to the palace, it takes its ground before they do. So does what looks straight at a square of Ebou Dar.
  const first = (a: Addressed) => (chart?.quilt === true && a.instead === 'palace') || (chart?.canals === true && a.turn !== undefined);
  yield* seatLarge(b, known.filter(first), around, square, plots);
  // Towards its harbour a city of islands ends at the quay, not at a line of its own.
  const quay = chart?.canals && chart.water ? quayOf(b, chart.water.facing, R * 0.8, R * 1.1, (x, z) => rimAt(x, z) < 0.985) : undefined, held = (x: number, z: number) => rimAt(x, z) < (quay && Math.cos(Math.atan2(z, x) - chart!.water!.facing) > Math.cos(chart!.water!.open + 0.12) ? 0.995 : built) && (!quay || quay.behind(x, z));
  const islands = chart?.canals ? planCity(b, chart.turn ?? 0, chart.avenues.map((v) => v.pts.map(([x, z]): P2 => [x * R, z * R])), held, quay) : undefined;
  if (islands) claimCity(b, islands);
  if (chart) yield* avenues(b, chart, R);
  yield* seatLarge(b, known.filter((a) => !first(a)), around, square, plots);
  if (chief && holds) for (const [x, z] of over(chief.ring, 14)) b.ground.take(x, z, 20, 20, 0); // the paving round it, where no garden grows

  /** The ground of what has no name. Lanes end at it too. */
  const stands: Plot[] = [];
  const marks = (village && place.importance > 3 ? kit.marks.filter((m) => m === 'inn') : place.type === 'town' && place.importance > 3 ? kit.marks.slice(0, 1) : kit.marks).filter((m) => !known.some((a) => a.instead === m) && !named.seats.some((s) => s.instead === m) && !(m === 'inn' && known.length) && (city || m !== 'palace'));
  /** A palace looks over the market, from the nearest place beside it that has the room. */
  const facing = (size: number): P2 => {
    const { at: [x, z], sides } = roadways!, free = (u: number, v: number) => b.ground.free(u, v, size * 1.5, size, 0) && ![[0, 0], [-0.75, -0.5], [0.75, -0.5], [0.75, 0.5], [-0.75, 0.5]].some(([i, j]) => set.blocked(u + i * size, v + j * size));
    let best: P2 | undefined, least = Infinity;
    for (const [u, v] of sides.flat()) for (let out = size * 0.6; out < size * 4; out += size * 0.2) {
      const far = Math.hypot(u - x, v - z) || 1, p: P2 = [u + ((u - x) / far) * out, v + ((v - z) / far) * out], from = toRing(chief!.ring, ...p);
      if (from >= least || inRing(chief!.ring, ...p)) continue;
      if (free(...p)) { best = p; least = from; break; }
    }
    return best ?? [0, -heart - size * 0.8];
  };
  marks.forEach((m, i) => addMark(b, m, kit, R, heart, i, city, chart, chart && ((x, z) => rimAt(x, z) < built - 0.05 && sight(x, z) > 250 && !parks.some((p) => inPark(p, x, z, 200))), oval || undefined, wild || islands ? stands : undefined, roadways && facing));
  if (fort && !marks.includes('keep') && !known.some((a) => a.instead === 'keep')) addMark(b, 'keep', kit, R, heart, 0, false, undefined, undefined, undefined, wild ? stands : undefined);

  yield;
  if (village) yield* floor(b, R, edge, 1, GRASS, 1.6);
  else if (chart?.quilt && oval) { // the outer half of the Inner City lies among lawns. Whole tiles only: the lanes along every edge are smooth
    const tile = districtFt(R) / 2, n = Math.ceil(R / tile), all = (x: number, z: number, keep: (x: number, z: number) => boolean) => [-1, 1].every((u) => [-1, 1].every((v) => keep(x + (u * tile) / 2, z + (v * tile) / 2)));
    for (let i = -n; i < n; i++) { yield; for (let j = -n; j < n; j++) {
      const x = (i + 0.5) * tile, z = (j + 0.5) * tile, mat = all(x, z, (u, v) => inward(u, v) > 1.01 && rimAt(u, v) < built) || all(x, z, (u, v) => inward(u, v) < LAWNS) ? GROUND : all(x, z, (u, v) => inward(u, v) < 0.99 && inward(u, v) > LAWNS) ? GRASS : undefined;
      if (mat && !set.blocked(x, z)) b.add('floor', mat, Use.Ground, x, z, 0, tile * 1.02, THICK, tile * 1.02, 0, 1);
    } }
    for (const [share, way] of [[0.91, Way.Grass], [1.09, Way.Trodden], [LAWNS, Way.Trodden]] as const) b.lane(Array.from({ length: 73 }, (_, i): P2 => [oval.x + share * oval.rx * Math.cos((i / 72) * TAU), oval.z + share * oval.rz * Math.sin((i / 72) * TAU)]), 0.18 * oval.rx, way);
  } else yield* floor(b, R, edge, chart ? built + 0.01 : mine.outside && !cut ? 1 + skirt : walled ? built - 0.005 : 1.02);
  if (chart?.quilt) { // the last houses, and those outside the wall, end along a line and not in steps
    const ring = (share: number): P2[] => Array.from({ length: 145 }, (_, i) => { const a = (i / 144) * TAU, r = R * share * edge(a); return [r * Math.cos(a), r * Math.sin(a)]; });
    b.lane(ring(built - 420 / R), 840, Way.Trodden);
    b.lane(ring((built + 0.99) / 2 + 0.002), (0.984 - built) * R, Way.Grass); // the green belt
    if (mine.outside) b.lane(ring(1.005 + skirt / 2), skirt * R, Way.Trodden);
  } else if (chart && mine.outside) yield* floor(b, R, edge, 1 + skirt, GROUND, THICK, 1.01);
  const tiles = b.parts.filter((p) => p.shape === 'floor');
  const hill = plots.find((p) => p.rings)?.rings?.[0], round = hill && Array.from({ length: 721 }, (_, i) => rim(hill as P2[])((i / 720) * TAU)), foot = (a: number) => { if (!round) return heart; const t = ((((a / TAU) % 1) + 1) % 1) * 720, i = Math.floor(t); return round[i] + (round[i + 1] - round[i]) * (t - i); };
  const crowd: Crowd | undefined = chart?.quilt && oval ? {
    close: closeness({
      inner: (x, z) => Math.max(0, (inward(x, z) - 1) * oval.rx), great: chart.avenues.filter((v) => v.planted).map((v) => v.pts.map(([x, z]): P2 => [x * R, z * R])),
      gates: chart.avenues.filter((v) => v.gate).map(({ pts: [[x, z]] }): P2 => [x * R, z * R]), inns: known.flatMap((a) => (a.at ? [[a.at[0] * R, a.at[1] * R] as P2] : [])),
    }), foot, open: [],
  } : undefined;
  for (const { rings: [slope, ...squares] = [] } of plots) if (slope) { // grass up to the street round its foot, and bare ground where crowds stand
    for (const [pts, width] of covers(slope.map(([x, z]): P2 => { const k = 1 - 24 / Math.hypot(x, z); return [x * k, z * k]; }))) b.lane(pts, width, Way.Grass, true);
    for (const q of squares) for (const [pts, width] of covers(q)) b.lane(pts, width, Way.Trodden, false, true);
  }
  const squares: Market[] = [], lines = Math.max(1, Math.floor((R * 0.86) / spacing)), laidOut = cut ? terracedStreets(cut, R * 0.86) : square ? gridStreets(spacing, lines, R * 0.86) : chart ? yield* chartStreets(b, chart, R, kit, spacing, held, inward, bare, parks, squares, (x, z, w) => !set.blocked(x, z) && !wet(x, z, w, 0), around.water, crowd, islands, quay) : [];
  if (square && !village && !fort && !ruined) {
    for (const m of (cut ? terracedMarkets.bind(null, cut, R * 0.86) : ruled.bind(null, spacing, lines))((x, z, w) => b.ground.free(x, z, w, w, 0) && rimAt(x, z) < built - 0.1 && !set.blocked(x, z) && !(wet(x, z, w, 0)))) { squares.push(m); const q = boxOf(m.ring); b.ground.take(q.x, q.z, q.long, q.wide, 0); }
    if (squares.length > 4) squares.splice(0, Infinity, ...shareOut(squares, gates.map((g): P2 => [R * Math.cos(g), R * Math.sin(g)]), [0, 0], around.water));
  }
  if (cut) yield* alleys(b, cut, R * 0.86);
  let blocks: Block[] = [], markets: Market[] = chief ? [chief] : squares;
  const deepAt = plotsOf(place, R, village, city);
  if (roadways) {
    const made = yield* grown(b, roadways, { main, deep: (x, z) => deepAt * (0.72 + 0.6 * Math.min(1, rimAt(x, z))), rim: (a) => R * edge(a) * built, walled, canals: kit.canals, squares: city ? Math.min(7, Math.round(R / 1700)) : R > 1400 ? 1 : 0 });
    ({ blocks, markets } = made);
    // Where a town stands on the water, one of its lesser markets is for what the boats bring in.
    if (around.water && markets.length > 1) { const [u, v] = around.water, far = ({ ring: [[x, z]] }: Market) => Math.hypot(x - u, z - v), by = markets.slice(1).reduce((a, m) => (far(m) < far(a) ? m : a)); markets = markets.map((m) => (m === by ? { ...m, sells: 'fish' as const } : m)); }
    // No lane goes through a wall. The roads go through at its gates.
    for (const st of made.streets) laidOut.push(...(inner0.length && st.width !== main ? apart(st, (x, z) => inner0.some((w) => Math.abs(rimAt(x, z) - w) * R < 34)) : [st]));
    for (const m of markets.slice(1)) for (const [x, z] of over(m.ring, 14)) b.ground.take(x, z, 20, 20, 0);
  }
  // A market hall stands off the road and clear of the doors, and leaves the best of the ground to the stalls.
  const halls = kit.dress && LIVES.has(place.status) && !village && !fort && !ruined && !HALLS_NOT.has(cultureOf(place)) && !BARE_MARKETS.has(place.id) ? (chief ? [chief] : markets.filter((m, i) => m.sells === 'cloth' || (!m.sells && i % 2 === 0))) : [];
  for (const { ring, turn } of halls) {
    yield;
    const roads = (roadways?.ways ?? []).flatMap((w) => [...walk(w, () => 20)]), at = [...over(ring, 12)].filter(([x, z]) => { const room = toRing(ring, x, z); return room > 36 && room < 62 && !set.blocked(x, z) && !plots.some((p) => { const c = Math.cos(p.turn), s = Math.sin(p.turn), u = x - p.x, v = z - p.z; return Math.abs(u * c + v * s) < p.w / 2 + 34 && Math.abs(v * c - u * s) < p.d / 2 + 34; }) && roads.every(([u, v]) => Math.hypot(u - x, v - z) > main / 2 + 34); });
    if (at.length) hallOf(b, kit.dress!, ...b.pick(at), turn);
  }
  const paved = (x: number, z: number) => chart !== undefined && (chart.squares ?? []).some((q) => Math.abs(x - q.at[0] * R) < q.w * R * 0.6 && Math.abs(z - q.at[1] * R) < q.d * R * 0.6)
    || chart !== undefined && chart.avenues.some((v) => v.pts.some(([bx, bz], i) => i > 0 && off(x / R, z / R, v.pts[i - 1], [bx, bz]) * R < v.width / 2 + 30));
  // A planned town keeps its own streets, so a country road ends at its edge, and is led from there to the gate.
  if (chart || square) for (const g of set.roads) {
    const way = sharedGate(set.roads, g), to: P2 = chart ? [R * edge(way) * Math.cos(way), R * edge(way) * Math.sin(way)] : Math.abs(Math.cos(g)) > Math.SQRT1_2 ? [Math.sign(Math.cos(g)) * R * 0.86, 0] : [0, Math.sign(Math.sin(g)) * R * 0.86];
    b.lane([to, [R * Math.cos(g), R * Math.sin(g)]], chart?.quilt ? 56 : 30);
    if (chart) for (const [x, z, turn] of walk([to, [R * 1.15 * Math.cos(g), R * 1.15 * Math.sin(g)]], () => 60)) b.ground.take(x, z, 76, 60, turn);
  }
  for (const st of laidOut) if (st.canal || st.width >= 30) for (const [x, z, turn] of walk(st.pts, () => 30)) b.ground.take(x, z, 30, st.width * (wild ? 1 : 0.8), turn);
  yield* seatOnStreets(b, known, around, laidOut, plots);
  yield* plant(b, parks, sight);
  const streets = yield* clear(laidOut, [...plots, ...stands]);
  const lanes = yield* clear(b.lanes.map((l) => ({ ...l, canal: false })), [...plots.filter((p) => !p.rings), ...stands]);
  b.lanes.splice(0, Infinity, ...lanes);
  // The road runs on through a gate that has a moat, over its bridge.
  for (const p of plots) if (gated?.outer.some((g) => g.moat && g.id === p.id)) { const u = -Math.sin(p.turn) * (p.d / 2 + 40), v = Math.cos(p.turn) * (p.d / 2 + 40); b.lane([[p.x - u, p.z - v], [p.x + u, p.z + v]], 30, Way.Paved); }
  if (chart?.quilt) for (const v of chart.avenues) if (!v.planted) b.lane(v.pts.slice(-6).map(([x, z]): P2 => [x * R, z * R]), v.width, Way.Paved); // on to the very door
  for (const st of streets) {
    yield;
    let run: P2[] = [];
    const end = () => { if (run.length > 1) b.lanes.push({ pts: run, width: st.width * 0.85, way: Way.Water }); run = []; };
    const step = Math.max(16, st.width) * (st.canal && R > 7000 ? 2.5 : 1);
    for (const [x, z, turn] of walk(st.pts, () => step)) {
      if (st.canal && !paved(x, z) && Math.hypot(x, z) < R * 1.02 && !set.blocked(x, z) && (village || tiles.some((p) => Math.abs(p.x - x) < p.w / 2 && Math.abs(p.z - z) < p.d / 2))) run.push([x, z]); else end();
      b.ground.take(x, z, step, st.width * 0.8, turn);
    }
    end();
  }
  yield;
  if (square) b.ground.take(0, 0, heart * 1.5, heart * 1.5, 0);

  const banners = kit.marks.includes('banners'), decay = ruined ? { ruined: place.type === 'ruin' ? 0.62 : 0.9 } : undefined;
  const most = chart?.quilt ? 40_000 : islands ? 26_000 : city ? 20_000 : 2600, ends = ruined ? 0.45 : 0;
  let count = 0;
  /** Stands some houses on a plot, unless something is in the way. `empty`: it stays a garden. */
  /** Floors of a house in a crowded city: the closer people live, the more they build up. */
  const floors = (x: number, z: number, street: number) => inward(x, z) < 1 ? 2.3 + 1.7 * crown(Math.hypot(x, z) - foot(Math.atan2(z, x))) + b.between(-0.7, 0.9) : 2.3 + 1.7 * crowd!.close(x, z) + b.between(-0.8, 0.9) + (street > 60 ? 0.6 : 0);
  const settle = (x: number, z: number, turn: number, w: number, depth: number, empty: boolean, street = 0, plain = false): boolean => {
    const r = Math.hypot(x, z), rel = r / (R * edge(Math.atan2(z, x))), core = inward(x, z);
    if (parks.some((p) => inPark(p, x, z, depth / 2))) return false;
    if ((islands ? !held(x, z) : rel > built) || (square && r < heart * 0.9) || (core > 1 - 0.05 * bare && core < 1 + 0.09 * bare)) return false;
    if (empty || (ends && rng() < ends)) return false; // gardens and yards
    if (wet(x, z, w, turn) || [-0.5, 0.5].some((k) => wet(x - k * depth * Math.sin(turn), z + k * depth * Math.cos(turn), w, turn)) || !b.ground.free(x, z, w * 0.94, depth * 0.92, turn)) return false;
    b.ground.take(x, z, w * 0.94, depth * 0.92, turn);
    const inner = mine.inner && (oval ? core < 1 : rel < mine.inner.radius) ? mine.inner : undefined;
    const most_ = place.type === 'village' ? Math.min(kit.storeys[1], kit.storeys[0] + 1) : kit.storeys[1], clear = sight(x, z), low = Math.floor((clear - 20) / 11);
    if (low < (crowd && clear > 26 ? 0 : kit.storeys[0])) return false;
    let tall = crowd ? Math.max(1, Math.min(low, plain ? 2 : 6, Math.round(floors(x, z, street)))) : Math.min(low, Math.max(kit.storeys[0], Math.min(most_, Math.round(kit.storeys[0] + (most_ - kit.storeys[0]) * (1.15 - rel) * b.between(0.4, 1.2) + (street >= 30 ? 0.5 : 0)))));
    const sold = BANKS.has(place.id) && markets.some((m) => m !== chief && toRing(m.ring, x, z) < depth / 2 + 45);
    if (sold) tall = Math.min(low, 2 + Math.floor(b.between(0, 2.99)));
    house(b, (inner || sold || plain) && kit.dress ? { ...kit, dress: { ...within(kit.dress, plain ? 'outer' : 'inner'), ...(crowd && inner && { rows: 0.15 + 0.85 * crown(r - foot(Math.atan2(z, x))) }) } } : crowd && kit.dress ? { ...kit, dress: { ...kit.dress, rows: 0.96 } } : kit, inner ?? kit, x, z, turn, w, wild ? depth : depth * (inner ? 0.95 : 0.88), tall, Use.House, decay);
    if (banners && rng() < 0.4) b.add('block', b.pick(['sail', ...base.markRoof]), Use.House, x - depth * 0.5 * Math.sin(turn), z + depth * 0.5 * Math.cos(turn), turn, w * 0.16, tall * STOREY * 0.7, 2.5, tall * 3);
    return true;
  };
  /** Would anything keep a row of houses from standing there: a park, a wall, water, or a view that has to stay open? */
  const dropped = ({ x, z, turn, w, d }: Box) => { const core = inward(x, z); return rimAt(x, z) > built || (core > 1 - 0.05 * bare && core < 1 + 0.09 * bare) || sight(x, z) <= 26 || parks.some((p) => inPark(p, x, z, d / 2)) || wet(x, z, w, turn) || [-0.5, 0.5].some((k) => wet(x - k * d * Math.sin(turn), z + k * d * Math.cos(turn), w, turn)); };
  if (cut) { // wall to wall, and in two where something is in the way
    let n = 0;
    for (const { x, z, turn, w, d, street } of fronts(cut, R * 0.86)) {
      if (++n % 20 === 0) yield;
      const c = Math.cos(turn), s = Math.sin(turn), parts = w > 110 && rng() < 0.5 ? 2 : 1;
      const stand = (m: number): number => Array.from({ length: m }, (_, k) => { const u = ((k + 0.5) / m - 0.5) * w; return settle(x + u * c, z + u * s, turn, w / m, d, rng() < 0.15, street); }).filter(Boolean).length;
      count += stand(parts) || (w > 80 ? stand(parts + 1) : 0);
    }
  }
  else if (crowd) {
    const taken = new Plotted<Box>(), rows = [...chart!.avenues.map((v): Street => ({ pts: v.pts.map(([x, z]): P2 => [x * R, z * R]), width: v.width, canal: false, deep: 96, bare: v.gate ? 0.12 : 0.03 }))];
    for (const p of plots) if (!p.rings) taken.add(p);
    // The street round the foot of the hill and the one round the plaza are part of the Palace's own ground. Houses look at both, from their far side.
    if (hill) rows.unshift({ pts: Array.from({ length: 121 }, (_, i): P2 => { const a = (i / 120) * TAU, r = foot(a) - 12; return [r * Math.cos(a), r * Math.sin(a)]; }), width: 24, canal: false, deep: 82 });
    for (const r of plots.find((p) => p.rings)?.rings?.slice(1, 2) ?? []) rows.unshift({ pts: [...r, r[0]], width: 6, canal: false, deep: 96 });
    let garden = false;
    const spread = (st: Street) => st.gap ?? 1, lanes = (st: Street) => (st.bare ?? 0) > 0.7;
    yield* wallToWall([...rows, ...streets.filter((st) => !st.canal).sort((p, q) => q.width - p.width)], {
      deep: (st) => st.deep ?? 96,
      wide: (st) => { const bare = st.bare ?? 0; garden = rng() < (130 * bare) / (220 - 90 * bare); return garden ? 0 : st.short ? b.between(54, 76) : lanes(st) ? b.between(34, 90) : 100; },
      most: (st, x, z) => st.short ? 76 : lanes(st) ? 90 : Math.hypot(x, z) < 2200 ? 150 : 205, // shorter where streets bend with the hill
      sizes: CLOSE,
      gap: (st) => garden ? b.between(120, 320) : spread(st) > 1 ? b.between(4, 14) * spread(st) : rng() < 0.72 - (st.bare ?? 0) * 0.6 ? b.between(0, 1.5) : b.between(4, 11),
      clear: ({ x, z, w, d, turn }) => b.ground.free(x, z, w, d * 0.9, turn),
      fits: (at) => count <= most && b.ground.free(at.x, at.z, at.w * 0.94, at.d * 0.92, at.turn) && !taken.under(at, 2).size && !dropped(at),
      stand: (at, st) => { taken.add(at); if (settle(at.x, at.z, at.turn, at.w, at.d, false, st.width, lanes(st))) count++; },
    });
    yield* openLand(b, crowd.open, (x, z) => rimAt(x, z) < built && inward(x, z) > 1.03 && !parks.some((p) => inPark(p, x, z, 20)));
  }
  // Between the islands' houses are smaller ones, wherever there is room: nobody in Ebou Dar leaves ground idle inside the wall.
  else if (!wild) for (const part of islands ? [1, 0.52] : [1]) for (const st of streets) for (const side of [-1, 1]) {
    if (count > most) break;
    yield;
    let w = 0, run = 0, garden = false; // houses stand in runs, with gardens between
    const depth = (st.deep ?? kit.depth * grain) * part;
    for (const [x0, z0, turn] of walk(st.pts, () => { w = b.between(...kit.front) * grain * part * (st.short || (st.gap ?? 1) > 4 ? 0.6 : 1); return w + gap * (st.gap ?? 1) * (village ? b.between(0.5, 2) : b.between(0.4, 1.5)); })) {
      if (part < 1 && rimAt(x0, z0) > b.between(0.3, 0.8)) continue;
      if (st.bare) {
        if (run <= 0) { garden = rng() < st.bare; run = b.between(160, 560); }
        run -= w;
        if (garden) continue;
      }
      const off = side * (st.width / 2 + depth / 2 + 4 + (village ? b.between(0, 26) : square ? 0 : b.between(0, 6)));
      const x = x0 - off * Math.sin(turn), z = z0 + off * Math.cos(turn);
      if (settle(x, z, side < 0 ? turn : turn + Math.PI, w, depth, rng() < (village ? 0.12 : 0.03) + (chart ? 0 : walled ? 0.1 : 0.55) * Math.max(0, rimAt(x, z) - 0.62))) count++;
    }
  }
  if (roadways) {
    // Wall to wall by the market and along the main roads, and looser towards the edge, where gardens and yards come in between.
    const loose = (x: number, z: number, street: number) => Math.max(0, rimAt(x, z) - (street >= 26 ? 0.55 : 0.3)) / 0.7 + (village ? 0.45 : 0), one = city ? 31 : village ? 33 : 29, rows = R > 9000 ? [2, 3, 3, 4, 4, 5, 6, 7] : city ? [2, 2, 3, 3, 4, 4, 5, 6] : village ? [1, 1, 1, 1, 1, 2] : [1, 1, 1, 2, 2, 3, 3, 4];
    yield* deal(blocks, {
      width: (x, z, street) => { const far = loose(x, z, street); return one * b.pick(rows.slice(0, Math.max(2, Math.round(rows.length * (1.1 - 0.5 * far))))) * b.between(0.84, 1.2); },
      gap: (x, z, street) => { const far = loose(x, z, street); return rng() < 0.45 - far * 0.5 ? b.between(0, 1.5) : b.between(4, 9) + far * far * b.between(0, 70); },
      back: (x, z, street) => (village ? b.between(3, 26) : 2 + b.between(0, 2.5) + Math.min(1.5, loose(x, z, street)) * b.between(0, 9)),
      deep: (x, z) => deepAt * (0.72 + 0.6 * Math.min(1, rimAt(x, z))) * b.between(0.8, 1.15),
      stand: ({ x, z, turn, w, d, street }) => count <= most && settle(x, z, turn, w, d, rng() < 0.03 + (walled ? 0.1 : street >= 26 ? 0.9 : 1.5) * Math.max(0, rimAt(x, z) - (walled ? 0.62 : street >= 26 ? 0.7 : 0.55)), street) && !!++count,
    });
  }

  if (chart?.quilt) for (let i = 0; i < 5000; i++) { // orchards and garden trees behind the houses
    if (i % 200 === 0) yield;
    const a = rng() * TAU, r = (i % 3 ? oval ? oval.rx : 0 : R * edge(a) * built) * Math.sqrt(rng()), x = r * Math.cos(a), z = r * Math.sin(a), w = b.between(24, 46);
    if (Math.hypot(x, z) < 1230 || set.blocked(x, z) || sight(x, z) < 60 || !b.ground.free(x, z, w * 1.5, w * 1.5, 0)) continue;
    b.ground.take(x, z, w, w, 0);
    b.tree(Use.Field, x, z, w, rng() < 0.45 ? 'fruit' : 'wild');
  }

  if (place.id === 'falme' && stateOf('falme-scars', set.now) === 'as-drawn') holed(b, streets);
  // Beyond the gates: inns, tanners and late comers along the road.
  const open = bareFt(place.id) > 0;
  if (walled && !village && !fort && !ruined && !open && !cut) for (const g of roads.length ? roads : gates.slice(0, 2)) {
    for (let r = R * edge(g) + Math.min(R * 0.08, 400); r < R * edge(g) + Math.min(R * 0.38, 4000); r += b.between(...kit.front) * grain + gap * 2) for (const side of [-1, 1]) {
      const x = r * Math.cos(g) - side * (depth * 0.9 + 20) * Math.sin(g), z = r * Math.sin(g) + side * (depth * 0.9 + 20) * Math.cos(g), w = b.between(...kit.front) * grain;
      if (rng() < 0.3 || wet(x, z, w, g) || !b.ground.free(x, z, w, depth, g)) continue;
      b.ground.take(x, z, w, depth, g);
      house(b, kit, kit, x, z, side > 0 ? g + Math.PI : g, w, depth * 0.85, 1);
    }
  }
  if (mine.outside && cut) {
    const is = stateOf('foregate', set.now), calm = b.burning;
    b.burning = is === 'as-drawn' ? calm : 1;
    streets.push(...yield* foregate(b, kit, mine.outside, R * 0.86 + wall.thick / 2, is, plots));
    b.burning = calm;
    yield* granaries(b, R * 0.86, stateOf('cairhien-granaries', set.now));
  } else if (mine.outside && crowd) {
    const rng = seeded(hashText(`${place.id} outside`)), it = b.aside(rng), past = (x: number, z: number) => Math.hypot(x, z) - R * edge(Math.atan2(z, x)), dress = kit.dress && within(kit.dress, 'outer'), taken = new Plotted<Box>();
    const { streets: dirt } = yield* quilt(it, R * 1.14, (x, z) => warren(past(x, z), x, z, gates) && b.ground.free(x, z, 30, 30, 0), { quarter: 800, space: [186, 230], deep: 88, widths: [22, 15, 11], way: Way.Dirt, rng, sway: 0.45, squares: false });
    for (const st of dirt) for (const [x, z, turn] of walk(st.pts, () => 24)) b.ground.take(x, z, 24, st.width * 0.8, turn);
    yield* wallToWall(dirt.sort((p, q) => q.width - p.width), {
      deep: () => 88, wide: () => 100, most: () => 180, sizes: CLOSE, gap: () => (rng() < 0.45 ? it.between(0, 2) : it.between(5, 26)),
      clear: ({ x, z, w, d, turn }) => b.ground.free(x, z, w, d * 0.9, turn), fits: (at) => b.ground.free(at.x, at.z, at.w * 0.94, at.d * 0.9, at.turn) && !taken.under(at, 2).size && !wet(at.x, at.z, at.w, at.turn),
      stand: (at) => { taken.add(at); b.ground.take(at.x, at.z, at.w * 0.94, at.d * 0.9, at.turn); house(it, { ...kits.andoran, dress }, mine.outside!, at.x, at.z, at.turn, at.w, at.d, rng() < 0.45 ? 2 : 1); },
    });
    streets.push(...dirt);
  } else if (mine.outside) for (let i = 0; i < 2600 * Math.max(1, Math.min(1.6, R / 6600)); i++) { // no plan at all: whatever ground is free, thickest by the wall
    if (i % 60 === 0) yield;
    const a = rng() * TAU, r = R * edge(a) * (1 + skirt * (0.17 + 1.25 * rng() ** 1.6)), x = r * Math.cos(a), z = r * Math.sin(a), w = b.between(...kit.front) * grain * 0.8, turn = a + Math.PI / 2 + b.between(-0.35, 0.35);
    if (mine.bare !== undefined && Math.cos(a - mine.bare) > 0.72) continue; // the river side
    if (wet(x, z, w, turn) || gates.some((g) => Math.abs(r * Math.sin(a - g)) < 45 && Math.cos(a - g) > 0) || !b.ground.free(x, z, w * 1.15, depth * 0.9, turn)) continue;
    b.ground.take(x, z, w * 1.15, depth * 0.9, turn);
    house(b, { ...kits.andoran, dress: kit.dress && within(kit.dress, 'outer') }, mine.outside, x, z, turn, w, depth * 0.72, rng() < 0.3 ? 2 : 1);
  }
  if (place.id === 'samara' && stateOf('samara-crowd', set.now) !== 'gone') yield* shanties(b, R, edge, gates, wet);
  if (chart?.across) {
    yield* rahad(b, kit, chart.across.look, [chart.across.at[0] * R, chart.across.at[1] * R], hashText('rahad'));
  }
  const people = ruined || WATERED.has(place.id) ? undefined : peopleOf(place);
  const shared = people && (yield* commons({ streets, lanes: b.lanes, homes: b.homes, markets, parts: b.parts, blocked: set.blocked, free: (...at) => b.ground.free(...at) }, R, gates, people, village, hashText(`${place.id} wells`), ({ x, z, turn }, long, deep) => b.ground.take(x, z, long, deep, turn)));
  return { commons: shared, ...done(streets, !village, undefined, (x, z) => !!mine.inner && (oval ? inward(x, z) < 1 : Math.hypot(x, z) < R * edge(Math.atan2(z, x)) * mine.inner.radius), markets) };
}

/** Mixed evenly, so that the first few houses already sketch the whole town. A roof keeps its walls' order. */
function mixed(parts: Part[], rng: Rng): Part[] {
  let last: Part | undefined;
  for (const p of parts) {
    if (p.use === Use.Field) continue; // fields fill outwards from the houses instead
    const same = last && last.use === p.use && Math.abs(last.x - p.x) + Math.abs(last.z - p.z) < 1e-6;
    // A town's floor comes before its paving and canals: alone it still holds far houses together.
    p.order = p.shape === 'floor' ? 0 : same ? last!.order : p.use === Use.Ground ? FLOOR + (1 - FLOOR) * rng() : rng();
    last = p;
  }
  return parts;
}
