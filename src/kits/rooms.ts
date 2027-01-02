// The inside of a building: rooms, the doors, windows and stairs between them, and what stands in them. docs/ROOMS.md says how
// to furnish one. Pure, like format.ts, so that the towns' worker can put it all together: see rooms-drawn.ts.
//
// Everything is in feet, in the building's own frame, with its front towards +z as in `Building.build`.
import type { Mat } from '../layers/settlements/kits';
import type { Raise, Say } from './format';
import type { When } from '../story/when';
import type { Dye, Slot } from '../people/dyes';
import type { MoveName } from '../people/moves';
import { groinAt, type Groins } from './groins';

export type Span = readonly [from: number, to: number];
/** How a floor, a wall or a ceiling is laid. */
export interface Finish {
  mat: Mat;
  /** `boards` lie along x, or along z with `across`. `slabs` and `blocks` are stones with their joints. `tiles` and `diamonds` are laid
   *  close, and take their colours from `mats` in turn. `smooth` if not given. */
  lay?: 'smooth' | 'boards' | 'slabs' | 'blocks' | 'tiles' | 'diamonds';
  mats?: readonly Mat[];
  across?: boolean; shade?: number;
  /** Feet of a board's width, or of a stone. What is smooth gets a number for the light at every 2.5 feet: take more in a great hall. */
  size?: number;
}
export interface Room {
  id: string;
  /** What a visitor reads on coming in. */
  name: string;
  /** Its walls' faces: a box, or any shape without a hollow corner, its corners in either order. */
  x?: Span; z?: Span; plan?: readonly (readonly [x: number, z: number])[];
  /** Its floor and its ceiling, or where its walls end if that is a vault. */
  y: Span;
  floor: Finish; walls: Finish; ceiling: Finish;
  /** The ceiling rises so many feet over the walls: as a dome over any plan, as a barrel along x or z over a box, or over a square hall as a vault on columns. */
  vault?: { rise: number; along?: 'x' | 'z'; groins?: Groins };
  /** A court: no ceiling, and the real sky over it. Make it as high as the galleries that one can walk on. Whoever rises out of it is outside. */
  sky?: boolean;
  /** Rooms of one part are drawn together, and only with those no more than two doors away. For buildings with very many rooms. */
  part?: string;
  /** Where one is set down who picks this room from the list, and which way one looks, as for a door. Only rooms with a spot are listed. */
  spot?: readonly [x: number, z: number, turn: number, /** The floor one comes to, if not the room's own: a gallery's. */ y?: number];
}
/** A hole through a wall. It cuts every wall that runs along it within REACH feet, and gets sides of its own between them. */
interface Hole {
  /** Its middle, on or near the wall, and the way out through it: 0 is +z, and a quarter turn is -x, as for `Raise.from`. */
  at: readonly [x: number, z: number]; turn: number;
  w: number; h: number;
  /** Its foot. */
  y: number;
  /** What its sides are made of. */
  mat: Mat; shade?: number;
  /** Boards round it on the walls of the rooms. */
  trim?: Mat;
  /** Its head is round: this many feet of its height are the arch. */
  arch?: number;
  /** Feet from `at` to the plane where the building's own outside ends, for a hole to the open air. */
  out?: number;
}
export interface Window extends Hole { out: number; /** Panes across and up. */ panes?: readonly [number, number]; /** An opening with nothing in it, or only what `b` puts there. */ bare?: boolean }
export interface LeafSign { part: string; mat: Mat; shade?: number; x?: number; y: number; out: number }
export interface Door extends Hole {
  /** What swings in it: a part one foot thick or less, its back at z = 0, and how far its foot lies out from `at`. Only a door to the
   *  open air moves. One between rooms has none and stays open, unless `b` puts a closed one on the wall. */
  /** Great doors that nobody shuts: from how many feet outside one sees in. */
  stands?: number;
  leaf?: { part: string; mat: Mat; shade?: number; out: number; size?: readonly [w: number, h: number]; /** The change in story/changes.ts that scrawls the Dragon's Fang on it, as in scrawl(). For a front door. */ mark?: string;
    /** What is fixed to it, a little in front: its parts as placed on the leaf, x from the leaf's middle, y from its foot, and `out` from `at`. */ on?: readonly LeafSign[];
    /** A second leaf, hinged on the other side. Each is half as wide as the door, and this one has its own signs. */ twin?: readonly LeafSign[] };
}
export interface Stairs { x: Span; z: Span; y: Span; /** The way one goes up. */ up: '+x' | '-x' | '+z' | '-z'; mat: Mat; shade?: number; /** Feet of stone or timber under the steps, if not all the way down. */ thick?: number;
  /** A ramp, or a landing if both ends are as high, and not steps. */ smooth?: boolean; /** A parapet along the sides that lie at the low and the high end of the other axis. */ rails?: readonly [boolean, boolean];
  /** Only there to walk on: something that `b` places shows it, such as a gallery. */ unseen?: boolean }
/** A hole from a ceiling to the floor above it. */
export interface Well { x: Span; z: Span; y: Span; mat: Mat; shade?: number }
export interface Light { at: readonly [x: number, y: number, z: number]; /** 1 is a good lamp, 4 a great fire. */ strength: number }
/** Somebody in a room. Who they are and what they do comes from src/people: docs/FIGURES.md. */
export interface Figure {
  /** A people and how they are dressed, such as `tear/defender`. */
  look: string; does: MoveName;
  /** Where they stand, in the building's x and z. Those who walk have more than one point, and may rest at each for some seconds. */
  way: readonly (readonly [x: number, z: number, rest?: number])[];
  /** The floor they are on, or start from. */
  y: number;
  /** Which way they face, as for Raise.from: of those who stay where they are. */
  turn: number;
  /** Feet from the floor to what they sit on. */
  seat?: number;
  /** They go round from the last point to the first, and not there and back. */
  round?: boolean;
  /** The change in story/changes.ts that they are there for, if not always, and whether only by day or by night. */
  when?: string; hours?: 'day' | 'night';
  /** Dyes of their clothes that are not left to chance, such as the fringe of a shawl. */
  dyes?: Partial<Record<Slot, Dye>>;
  /** They go along with the one on that place in the list, so many feet behind: see Rooms.follows(). */
  after?: { who: number; behind: number };
}
export type FigureMore = Partial<Pick<Figure, 'seat' | 'when' | 'hours' | 'round' | 'dyes'>> & { /** The height of what they stand on, if it isn't the room's floor, such as a gallery. */ y?: number };

/** What a building is like within. What is in there may depend on the story's date: then `turns` has each date at which something changes, in order. */
export interface Inside { says: readonly Say[]; turns?: readonly When[]; /** Nobody can go in before this date, though something of the building may stand. Until then no list tells of it. */ opens?: When; build(r: Rooms, now: When): void }
/** Between which dates it is as it is at one. */
export function spell({ turns = [] }: Pick<Inside, 'turns'>, now: When): [from: When, until: When] {
  const i = turns.filter((t) => t <= now).length;
  return [i ? turns[i - 1] : -Infinity, turns[i] ?? Infinity];
}

export class Rooms {
  readonly rooms: Room[] = []; readonly doors: Door[] = []; readonly windows: Window[] = [];
  readonly stairs: Stairs[] = []; readonly wells: Well[] = []; readonly lights: Light[] = []; readonly figures: Figure[] = [];
  /** `b` places furniture, as in any recipe, with y = 0 where the building has it. */
  constructor(readonly b: Raise) {}
  room(r: Room): this { this.rooms.push(r); return this; }
  door(d: Door): this { this.doors.push(d); return this; }
  window(w: Window): this { this.windows.push(w); return this; }
  climb(s: Stairs): this { this.stairs.push(s); return this; }
  well(w: Well): this { this.wells.push(w); return this; }
  light(x: number, y: number, z: number, strength = 1): this { this.lights.push({ at: [x, y, z], strength }); return this; }
  /** Somebody who stays where they are: on a room's floor at x and z, facing `turn`, or at the middle of a `seat` so many feet high. */
  who(room: string, look: string, does: MoveName, x: number, z: number, turn: number, more: FigureMore = {}): this { this.figures.push({ look, does, way: [[x, z]], y: this.floorOf(room), turn, ...more }); return this; }
  /** Somebody who goes about, from one point to the next and back again. The way may lead through doors and up stairs. */
  goes(room: string, look: string, does: MoveName, way: Figure['way'], more: FigureMore = {}): this { this.figures.push({ look, does, way, y: this.floorOf(room), turn: 0, ...more }); return this; }
  /** Somebody who goes with the last one that `goes` round, all the time so many feet behind them and to their left. They stop together. */
  follows(look: string, does: MoveName, behind: number, left: number, more: Omit<FigureMore, 'seat' | 'round'> = {}): this {
    let who = this.figures.length - 1; while (this.figures[who]?.after) who--;
    const first = this.figures[who];
    if (!first?.round) throw new Error(`${look} can only follow somebody who goes round`);
    const { way, y, when, hours } = first, n = way.length, ways = way.map((p, i) => { const q = way[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; });
    // Beside each stretch of that way, and at its corners where the two meet.
    const beside = way.map(([x, z, rest], i): readonly [number, number, number?] => { const [ax, az] = ways[(i + n - 1) % n], [bx, bz] = ways[i], k = left / (1 + ax * bx + az * bz); return [x + k * (az + bz), z - k * (ax + bx), rest]; });
    this.figures.push({ look, does, way: beside, y, turn: 0, round: true, after: { who, behind }, ...(when && { when }), ...(hours && { hours }), ...more });
    return this;
  }
  private floorOf(id: string): number { const r = this.rooms.find((o) => o.id === id); if (!r) throw new Error(`No room ${id}`); return r.y[0]; }
  /** Places furniture on a room's floor, in the building's x and z. */
  on(id: string): Raise { return this.b.from(0, this.floorOf(id), 0); }
}

// ---------- What a walker needs to know ----------
/** A thing in a room, or a doorway: an upright box. */
export interface Box { x: number; z: number; turn: number; w: number; d: number; y: Span }
export interface Plan {
  rooms: { id: string; name: string; corners: [number, number][]; y: Span; part: string; vault?: Room['vault']; sky?: boolean; spot?: Room['spot'] }[];
  /** For each part, all that can be seen from it. */
  sees: Record<string, string[]>;
  /** Doorways. Along its depth, z, 0 is the middle. */
  ways: (Box & { /** Leads to the open air, by its +z. */ out?: boolean })[];
  stairs: Stairs[]; wells: Well[];
  solid: Box[];
  /** A place that is no building and works out for itself what one stands on: the Ways. One is in it only after going in by its gate. */
  own?: { ground(x: number, z: number, eye: number, from?: number): { floor: number; top: number; free: boolean; out: boolean } | null; /** What a point in there is called. */ name(x: number, z: number, floor: number): string | undefined; /** Times the speed of a walk through a small room. */ pace: number };
}
/** Somebody's eye above the floor, how high a step they take, and how low a beam they pass under. Feet. */
export const EYE = 5.5, STEP = 2.6, HEAD = 0.5;

const within = (v: number, [a, b]: Span, more = 0) => v >= a - more && v <= b + more;
/** A point in the frame of a box. */
export const inBox = ({ x, z, turn }: Pick<Box, 'x' | 'z' | 'turn'>, px: number, pz: number): [number, number] => {
  const c = Math.cos(turn), s = Math.sin(turn), dx = px - x, dz = pz - z;
  return [dx * c + dz * s, dz * c - dx * s];
};
export const holds = (corners: readonly [number, number][], x: number, z: number) => {
  let side = 0;
  for (let i = 0; i < corners.length; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % corners.length], s = Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
    if (s && side && s !== side) return false;
    side ||= s;
  }
  return true;
};
/** How high a stair is at a point that it covers. */
export function rampAt(s: Stairs, x: number, z: number): number {
  const along = s.up[1] === 'x' ? (x - s.x[0]) / (s.x[1] - s.x[0]) : (z - s.z[0]) / (s.z[1] - s.z[0]), t = s.up[0] === '+' ? along : 1 - along;
  return s.y[0] + (s.y[1] - s.y[0]) * Math.min(1, Math.max(0, t));
}
/** How high a room is over a point of its floor. */
export function ceilingAt({ corners, y, vault, sky }: Pick<Plan['rooms'][number], 'corners' | 'y' | 'vault' | 'sky'>, x: number, z: number): number {
  if (sky) return Infinity;
  if (!vault) return y[1];
  if (vault.groins) { const at = (k: 0 | 1) => { const all = corners.map((c) => c[k]); return (Math.min(...all) + Math.max(...all)) / 2; }; return y[1] + groinAt(vault.groins, x - at(0), z - at(1)); }
  const xs = corners.map((c) => c[0]), zs = corners.map((c) => c[1]), u = (2 * x - Math.min(...xs) - Math.max(...xs)) / (Math.max(...xs) - Math.min(...xs)), v = (2 * z - Math.min(...zs) - Math.max(...zs)) / (Math.max(...zs) - Math.min(...zs));
  return y[1] + vault.rise * Math.sqrt(Math.max(0, 1 - (vault.along === 'x' ? v * v : vault.along === 'z' ? u * u : u * u + v * v)));
}
/** The room that a point is in. */
export const roomAt = (plan: Plan, x: number, z: number, y: number) => plan.rooms.find((r) => y >= r.y[0] - 1.2 && holds(r.corners, x, z) && y <= (r.sky ? r.y[1] : ceilingAt(r, x, z)) + 1.2);
/** The things near a point. Great buildings have thousands, and every step asks. */
const grids = new WeakMap<Box[], Map<number, Box[]>>(), CELL = 16, NONE: Box[] = [];
function solidsAt(solid: Box[], x: number, z: number): Box[] {
  let grid = grids.get(solid);
  if (!grid) {
    grids.set(solid, (grid = new Map()));
    for (const s of solid) {
      const c = Math.abs(Math.cos(s.turn)), n = Math.abs(Math.sin(s.turn)), w = (s.w * c + s.d * n) / 2, d = (s.w * n + s.d * c) / 2;
      for (let i = Math.floor((s.x - w) / CELL); i <= Math.floor((s.x + w) / CELL); i++) for (let j = Math.floor((s.z - d) / CELL); j <= Math.floor((s.z + d) / CELL); j++) { const k = i * 4096 + j, l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); }
    }
  }
  return grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? NONE;
}
/** Where somebody with their eye at `eye`, who comes from a floor at `from`, would stand at a point, the underside of what is over them, and whether anything is in the way.
 *  Null where the building has neither room nor doorway. */
export function footing(plan: Plan, x: number, z: number, eye: number, from = eye - EYE): { floor: number; top: number; free: boolean; out: boolean } | null {
  if (plan.own) return plan.own.ground(x, z, eye, from);
  let floor = -Infinity, top = Infinity, found = false, out = false;
  const stand = (y: number, over: number) => { if (y <= from + STEP && y > floor) { floor = y; top = over; found = true; } };
  for (const r of plan.rooms) if (holds(r.corners, x, z)) {
    const hole = (y: number) => plan.wells.some((w) => within(x, w.x) && within(z, w.z) && (Math.abs(w.y[0] - y) < 0.3 || Math.abs(w.y[1] - y) < 0.3)), over = plan.wells.find((w) => within(x, w.x) && within(z, w.z) && Math.abs(w.y[0] - r.y[1]) < 0.3);
    const up = over && plan.rooms.find((o) => Math.abs(o.y[0] - over.y[1]) < 0.3 && holds(o.corners, x, z));
    if (!hole(r.y[0])) stand(r.y[0], up ? ceilingAt(up, x, z) : ceilingAt(r, x, z));
  }
  for (const w of plan.ways) { const [u, v] = inBox(w, x, z); if (Math.abs(u) <= w.w / 2 && Math.abs(v) <= w.d / 2) { stand(w.y[0], w.y[1]); if (w.out) out = true; } }
  /** The ceiling over a height, or that of the room above where a well goes up into it. */
  const over = (y: number): number => { let t = Infinity; for (const r of plan.rooms) if (r.y[1] > y + 1 && r.y[1] < t && holds(r.corners, x, z) && !plan.wells.some((w) => within(x, w.x) && within(z, w.z) && Math.abs(w.y[0] - r.y[1]) < 0.3)) t = ceilingAt(r, x, z); return t; };
  let low = Infinity; // the underside of a stair over somebody's head
  for (const s of plan.stairs) if (within(x, s.x) && within(z, s.z)) {
    const y = rampAt(s, x, z), under = s.thick === undefined ? s.y[0] : y - s.thick;
    if (y <= from + STEP) { if (y > floor) { floor = y; found = true; top = over(y); } } else low = Math.min(low, under);
  }
  if (!found) return null;
  top = Math.min(top, low);
  let free = floor > from - STEP; // nobody steps off an edge, or through a wall upstairs into the room below
  if (top < floor + EYE + HEAD) free = false;
  for (const s of solidsAt(plan.solid, x, z)) {
    if (s.y[1] < floor + 1.1 || s.y[0] > eye + HEAD || s.y[1] < eye - EYE * 1.4) continue;
    const [u, v] = inBox(s, x, z);
    if (Math.abs(u) <= s.w / 2 && Math.abs(v) <= s.d / 2) { free = false; break; }
  }
  return { floor, top, free, out };
}
