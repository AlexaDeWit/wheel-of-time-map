// The camera and how it moves. Knows nothing about fingers or keys, so it can be tested alone.
import { FEET_PER_MILE, type WorldMeta, type XY } from '../contracts';
import type { Arc, Dir, Globe } from '../core/globe';
import type { Under } from '../core/caves';
import { floorFt } from '../core/hollows';
import { EXAGGERATION } from '../core/scale';
import type { Gap, V } from '../core/solids';
import { clamp, comfortPitch, ease, RAD, ray, reach, smooth, zoomPath, type Lens } from './view';

/** Closest approach to the ground in miles: 5.5 feet, the eye of someone standing. */
export const MIN_CLEAR = 5.5 / FEET_PER_MILE;
/** Below this, about 35 feet, one walks: walls stop one and the camera stays with the ground. */
export const AFOOT = 0.006;
const CEILING = 12_500; // from there a phone held upright shows the whole globe
const PITCH_MIN = -89, PITCH_MAX = 88;
const SPEED = 0.9;         // heights above ground a second, so it feels the same at any altitude
const WALK = 0.004;        // added to the height for speed and zoom, in miles, so that neither stalls near the ground
const NEAR = 0.05;         // added to heights when planning a trip, or it would spend itself on the last few feet
const TURN = 55, NOD = 40; // degrees a second
const CLIMB = 1.6;         // e-folds a second
const ARM = 0.0013;        // miles kept from a wall, about 8 feet: more than the nearest thing the camera can draw
const VIEW = 80;           // how many ARMs of clear street count as an open view, about 600 feet
const BANK = 13;           // degrees of roll in a full turn at full speed
const FLAT = 0.3;          // sine of the angle below the horizon, about 17 degrees, where holding the ground ends
const ORBIT_ABOVE = -8;    // degrees; closer to level than this, tilting turns the head only

/** Steering, each from -1 to 1. `fast` multiplies speed. `free` flies like a camera with no weight: ahead is where
 *  one looks, and climbing is straight up. Without it one keeps a steady height over the land and the view tilts with the height. */
export interface Steer { ahead: number; side: number; turn: number; climb: number; nod: number; fast: number; free?: boolean }
/** A piece of ground held under a finger. */
export interface Grip { p: XY; elevFt: number }
/** Where the camera is, `y` miles above the sea, and which way it looks, in degrees. */
export interface Pose { p: XY; y: number; heading: number; pitch: number }
export interface TripOptions { altitudeMiles?: number; seconds?: number; look?: boolean; /** End at eye height, facing this way. */ land?: number }

/** What being in a building, or at its door, asks of a walker: see indoors.ts. */
export interface Quarters {
  /** Miles to keep from a wall, in place of ARM. */
  arm: number;
  /** Times the speed out of doors. */
  pace: number;
  /** Is one in there? Then one always walks, whatever the height. */
  inside: boolean;
  /** How high the eye may go, in scene units. */
  top: number;
}

/** What is solid round the camera: Surroundings in core/solids.ts. Feet: east, up, south. */
export interface Solids {
  /** Where a move ends that begins here, so many feet over the ground. */
  move(p: XY, ft: number, by: V, dt: number, clear: number, gap?: Gap): V;
  /** Is anything nearer to a point than `room`? */
  tight(p: XY, ft: number, room: number): boolean;
  forget(): void;
}
/** Seconds that a move of the hand stands for. */
const HAND = 1 / 60;

interface Trip {
  from: XY; dx: number; dy: number; path: ReturnType<typeof zoomPath>; alt1: number;
  pitch0: number; pitch1: number; heading0: number; turn: number; lands: boolean; ground0: number; t: number; seconds: number; lift: number; done: () => void;
  /** The way over the sphere, the heading at the end, and how far the map's north has turned so far. */
  arc: Arc | null; aim: number; swung: number;
}

/** The same turn, the short way round. */
const halfTurn = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;
/** Zooms a height by e^amount. Steps don't shrink to nothing near the ground. */
const scaled = (clear: number, amount: number) => (clear + WALK) * Math.exp(amount) - WALK;

export class Rig {
  pos: XY;
  /** Above sea level, in scene units. */
  y: number;
  heading: number; pitch: number; roll = 0;
  readonly lens: Lens = { tanV: Math.tan(27.5 * RAD), aspect: 1 };
  /** No banking and no long swoops, for people who ask their device for less motion. */
  calm = false;
  /** Did something end the last trip early? */
  cut = false;
  /** Set by whoever knows the rooms that the camera is in or near. */
  quarters: Quarters | null = null;
  /** How long somebody has pushed up against a ceiling, more or less in seconds. */
  bump = 0;
  /** And how long down onto a roof. */
  sunk = 0;
  /** What is solid, for whoever sets it. Without it only the ground is. Trips and rides go through everything, as they have somewhere to be. */
  solids: Solids | null = null;
  /** Openings near here that somebody else looks after, such as a door with rooms behind it. */
  gap: (() => Gap | undefined) | null = null;
  private trip: Trip | null = null;
  private v = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0 };
  private glide = { x: 0, y: 0, zoom: 0, turn: 0, nod: 0 };
  /** Height above ground to keep while flying. Null after a hand or a trip has moved the camera. */
  private hold: number | null = null;
  private free = false;
  /** Chosen with the wheel: free flight goes this many times as fast. */
  gear = 1;
  /** In free flight, the height above ground one has come to by choice. Hills may take some of it away, not all.
   *  Like `hold` it ends when something else moves the camera, or flying on would pull it back there. */
  private keep: number | null = null;
  private held = { ahead: 0, side: 0, climb: 0 }; // what keys or sticks asked for in the last frame

  constructor(private readonly meta: WorldMeta, private readonly globe: Globe, private readonly elevFt: (p: XY) => number,
    /** Is there a house or a wall here? Asked only on foot. */
    private readonly built: (p: XY) => boolean = () => false,
    /** The cave at a point, for an eye at this height. */
    private readonly under: Under = () => null,
    /** The height of a deck far over the ground at a point, such as a terrace of the Stone of Tear, from wherever one asks. */
    private readonly deckFt: (p: XY) => number | null = () => null) {
    const { start } = meta;
    this.pos = start.pos;
    this.y = start.altitudeMiles;
    this.heading = start.headingDeg;
    this.pitch = start.pitchDeg;
  }

  private shown(elevFt: number) { return (elevFt / FEET_PER_MILE) * EXAGGERATION; }
  private get arm() { return this.quarters?.arm ?? ARM; }
  private groundFt(p: XY) { return this.cave(p)?.floorFt ?? floorFt(p, this.elevFt(p)); }
  /** The cave at a point close by, if that is where the camera is or is going: from further off, a hill is a hill. */
  private cave(p: XY) {
    return Math.abs(this.lapDelta(this.pos[0], p[0])) + Math.abs(p[1] - this.pos[1]) < 0.07 ? this.under(p, (this.y * FEET_PER_MILE) / EXAGGERATION) : null;
  }
  /** Has the camera come into a cave or over a deck since it was last asked, or left one? What counts as the ground is another then, and it stays where it is. */
  private changed(): boolean { const now = this.cave(this.pos) !== null, was = this.caved; this.caved = now; if (now === was) return false; this.hold = this.keep = null; return true; }
  private caved = false;
  /** The ground at a point that one is coming to. The edge of a deck is no hill to be lifted over. */
  private ahead(p: XY) { return (this.cave(p) !== null) === this.caved ? this.groundFt(p) : this.groundFt(this.pos); }
  /** Is there something here that stops one on foot? */
  private blocked(p: XY): boolean {
    const cave = this.cave(p);
    return cave ? Boolean(cave.wall || (cave.drop && !this.cave(this.pos)?.drop)) : this.built(p);
  }
  /** Scene height of the ground at a point. */
  groundAt(p: XY) { return this.shown(this.groundFt(p)); }
  /** Height above the ground right below. */
  get clear() { return Math.max(MIN_CLEAR, this.y - this.shown(this.groundFt(this.pos))); }
  /** In a room one walks by every means: nothing slides or swings the camera through a wall. */
  get within() { return this.quarters?.inside ?? false; }
  get travelling() { return this.trip !== null; }
  /** Where the trip that it is on ends, and how high above the sea. */
  get destination(): { pos: XY; up: number } | null {
    const { trip } = this;
    if (!trip) return null;
    const { xMin, xMax } = this.meta, x = trip.from[0] + trip.dx, pos: XY = [x - Math.floor((x - xMin) / (xMax - xMin)) * (xMax - xMin), trip.from[1] + trip.dy];
    return { pos, up: trip.lands ? this.shown(this.groundFt(pos)) + MIN_CLEAR : trip.alt1 };
  }

  /** Miles over the ground from one place to another close by, east and north. */
  way(a: XY, b: XY): XY { return this.globe.between(a, b); }
  /** Shortest way round the world. */
  lapDelta(a: number, b: number) {
    const lap = this.meta.xMax - this.meta.xMin, d = b - a;
    return d - Math.round(d / lap) * lap;
  }
  private moveTo(x: number, y: number) {
    const { xMin, xMax, yMin, yMax } = this.meta, lap = xMax - xMin;
    this.pos = [x - Math.floor((x - xMin) / lap) * lap, clamp(y, yMin, yMax)];
  }
  /** Moves over the ground by miles of the sphere, east and north. */
  private go(east: number, north: number, straight = false) { this.arrive(this.globe.move(this.pos, east, north), straight); }
  /** The map's north stays up, but near a pole it would spin the view, so there one flies straight on instead. `straight` does so everywhere. */
  private arrive({ p, turn }: { p: XY; turn: number }, straight = false) {
    this.moveTo(p[0], p[1]);
    const { x, y } = this.glide, c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
    this.glide.x = x * c + y * s; // a glide goes straight on, though the map's north turns under it
    this.glide.y = y * c - x * s;
    const colat = (Math.min(this.meta.yMax - p[1], p[1] - this.meta.yMin) / (this.meta.xMax - this.meta.xMin)) * 360;
    this.heading = (((this.heading + turn * (straight ? 1 : 1 - smooth((colat - 8) / 10))) % 360) + 360) % 360;
  }
  /** Where the ray through a screen point meets ground of this height, or the globe's edge if it misses. */
  private meet(d: ReturnType<typeof ray>, elevFt: number): Dir {
    const depth = Math.max(MIN_CLEAR / 2, this.y - this.shown(elevFt));
    return this.globe.hit(this.pos, this.y, d, this.y - depth, -d.up > 0.18 ? Infinity : depth * reach(d.up)).n;
  }
  /** The camera height that is `clear` above `elevFt`. */
  private above(elevFt: number, clear: number) { return Math.min(CEILING, this.shown(elevFt) + clear); }
  /** With a `dt` it rises in a few frames, so that finer ground coming in underfoot gives no jolt. */
  private stayAboveGround(dt = Infinity) {
    const ft = this.groundFt(this.pos);
    if (this.y < this.shown(ft) + MIN_CLEAR) {
      const y = this.above(ft, MIN_CLEAR);
      this.y = Math.max(this.above(ft, MIN_CLEAR * 0.6), this.y + (y - this.y) * ease(dt, 0.1));
      if (y - this.y < MIN_CLEAR * 0.002) this.y = y;
    }
    const top = this.quarters?.top ?? CEILING;
    if (this.y > top) this.y = Math.max(top, this.y + (top - this.y) * ease(dt, 0.07)); // one ducks under a lintel
    const roof = this.cave(this.pos)?.roofFt ?? Infinity;
    this.y = Math.min(CEILING, this.y, Math.max(this.shown(roof) - 0.4 * MIN_CLEAR, this.shown(ft) + 0.5 * MIN_CLEAR));
  }
  /** Keeps someone who flies about in a cave out of its rock: they slide along it. */
  private keepIn(was: XY) {
    const [x, y] = this.pos;
    if (!this.cave(this.pos)?.wall || this.cave(was)?.wall) return;
    for (const p of [[x, was[1]], [was[0], y], was] as XY[]) { this.moveTo(...p); if (!this.cave(this.pos)?.wall) return; }
  }

  /** Makes a move, and then takes back what solid things don't let by. One slides along them. Gives how far it came out higher than it was meant to, in miles.
   *  `still`: nobody asked for it, so that it may lift or lower the camera and not push it aside. */
  private among(dt: number, move: () => void, still = false): number {
    const { solids, pos: p, y, clear } = this, cave = this.cave(p), gap = solids ? this.gap?.() : undefined;
    if (!solids || this.within || (cave && cave.roofFt < Infinity)) { move(); solids?.forget(); return 0; }
    move();
    const [e, n] = this.globe.between(p, this.pos), F = FEET_PER_MILE, k = F / EXAGGERATION, by: V = [e * F, (this.y - y) * k, -n * F], to = solids.move(p, y * k, by, dt, clear * k, gap);
    if (Math.hypot(to[0] - by[0], to[1] - by[1], to[2] - by[2]) < 1e-3) return 0;
    const aside = still && Math.hypot(to[0], to[2]) > 1e-3, lift = aside ? -by[1] : to[1] - by[1];
    this.moveTo(...(aside ? p : this.globe.move(p, to[0] / F, -to[2] / F).p));
    this.y = y + (by[1] + lift) / k;
    this.stayAboveGround(dt);
    return lift / k;
  }
  /** Is there something here that one on foot could not stand in? For planning a way: whoever goes there slides along it. */
  private filled(p: XY, room: number): boolean { return this.blocked(p) || (this.solids?.tight(p, this.groundFt(p) + MIN_CLEAR * FEET_PER_MILE, room) ?? false); }

  // ---------- Hands ----------
  /** Stops whatever the camera is doing by itself. */
  stop() {
    this.glide = { x: 0, y: 0, zoom: 0, turn: 0, nod: 0 };
    if (this.trip) this.cut = true;
    this.trip?.done();
    this.trip = this.pace = null;
  }
  /** Puts the camera somewhere at once, `clear` miles above the ground there. */
  place(p: XY, clear: number, heading: number, pitch: number) {
    this.stop();
    this.v = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0 };
    this.moveTo(p[0], p[1]);
    this.y = this.above(this.groundFt(this.pos), Math.max(MIN_CLEAR, clear));
    this.heading = heading;
    this.pitch = clamp(pitch, PITCH_MIN, PITCH_MAX);
    this.roll = 0;
    this.hold = this.keep = null;
  }
  /** Puts the camera right there, whatever is round it. */
  set({ p, y, heading, pitch }: Pose) {
    this.place(p, 0, heading, pitch);
    this.y = y;
  }
  /** Goes on somewhere else just as before, `up` higher and turned by `turn` degrees. */
  hangOn(p: XY, up: number, turn: number) {
    this.moveTo(p[0], p[1]);
    this.y += up;
    this.heading = (((this.heading + turn) % 360) + 360) % 360;
    const { x, y } = this.glide, c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
    this.glide.x = x * c + y * s;
    this.glide.y = y * c - x * s;
    this.pace = this.keep = null;
    if (this.quarters) this.quarters.top += up;
  }
  /** Moves the camera a little, as part of a way that it is on already, and lets it keep the height it comes to. */
  nudge(p: XY, up: number) {
    this.moveTo(p[0], p[1]);
    if (!up) return;
    this.y += up;
    this.hold = this.keep = null;
  }
  /** One frame of a flight that someone else steers. It keeps clear of the ground, and hands can take over at any time. */
  lead({ p, y, heading, pitch }: Pose, dt: number) {
    this.moveTo(p[0], p[1]);
    this.y = y;
    this.look(heading - this.heading, pitch - this.pitch);
    this.roll *= 1 - ease(dt, 0.3);
    this.v = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0 };
    this.hold = this.keep = null;
    this.stayAboveGround();
  }
  isSky(sx: number, sy: number) { return ray(this.lens, this.heading, this.pitch, sx, sy).up > -0.02; }

  /** The ground seen at a screen point. */
  grip(sx: number, sy: number): Grip {
    const d = ray(this.lens, this.heading, this.pitch, sx, sy), clear = this.clear;
    // Guess the height, go there, and guess again from what is there. A summit level with the camera gives no leverage,
    // so hold it as if it were a little lower.
    let ft = this.groundFt(this.pos), p = this.pos;
    for (let i = 0; i < 4; i++) {
      p = this.globe.find(this.meet(d, ft), this.pos);
      ft += (Math.min(this.groundFt(p), ((this.y - clear * 0.2) * FEET_PER_MILE) / EXAGGERATION) - ft) * (i ? 0.6 : 1);
    }
    return { p: this.globe.find(this.meet(d, ft), p), elevFt: ft };
  }
  /** Moves the camera sideways so that the held ground sits at a screen point. */
  put(g: Grip, sx: number, sy: number) {
    if (this.within) return;
    this.among(HAND, () => this.carry(g, sx, sy));
  }
  private carry(g: Grip, sx: number, sy: number) {
    for (let i = 0; i < 3; i++) this.arrive(this.globe.carry(this.pos, this.meet(ray(this.lens, this.heading, this.pitch, sx, sy), g.elevFt), this.globe.at(g.p[0], g.p[1])));
    this.hold = this.keep = null;
    this.stayAboveGround();
  }
  /** Can the ground at a screen point be held and dragged? Not in the sky, nor close to the horizon, nor in a room. */
  holds(sx: number, sy: number) { return !this.within && ray(this.lens, this.heading, this.pitch, sx, sy).up < -FLAT; }
  /** Forgets the ground that the camera kept its height over. */
  letGo() { this.hold = this.keep = null; }
  /** Moves the map by a drag at a screen point, in radians of view to the right and down, without holding the ground.
   *  Where the ground can't be held, the map moves as fast as at the furthest point where it can. */
  slide(sx: number, sy: number, right: number, down: number) {
    const low = Math.max(FLAT, -ray(this.lens, this.heading, this.pitch, sx, sy).up), h = this.heading * RAD;
    const side = (-right * this.clear) / low, ahead = (down * this.clear) / low ** 2;
    this.shift(Math.sin(h) * ahead + Math.cos(h) * side, Math.cos(h) * ahead - Math.sin(h) * side);
  }
  private shift(dx: number, dy: number) {
    const far = Math.hypot(dx, dy);
    if (this.solids && !this.walks) this.among(HAND, () => { const was = this.pos; this.go(dx, dy); this.keepIn(was); this.stayAboveGround(); });
    else if ((this.within || this.clear < AFOOT) && far) { // through streets, in steps too short to hop over a wall
      const n = Math.min(8, Math.ceil(far / this.arm)), k = Math.min(1 / n, this.arm / far);
      for (let i = 0; i < n; i++) this.stride(dx * k, dy * k);
    } else { const was = this.pos; this.go(dx, dy); this.keepIn(was); }
    this.hold = this.keep = null;
    this.stayAboveGround();
  }
  /** Changes height by a factor of e^amount, seen from the held ground, and eases the tilt to suit. */
  zoom(amount: number, elevFt = this.groundFt(this.pos)) {
    for (const k of ['ahead', 'side', 'climb'] as const) if (!this.held[k]) this.v[k] = 0; // what is left of a flight would pull against it
    const was = this.clear, from = Math.max(MIN_CLEAR, this.y - this.shown(elevFt)), roof = this.cave(this.pos)?.roofFt ?? Infinity;
    const lift = this.among(HAND, () => {
      this.y = Math.min(this.above(elevFt, Math.max(MIN_CLEAR, scaled(from, amount))), this.shown(roof)); // one large step must not end above the roof
      this.stayAboveGround();
    });
    this.hold = this.keep = null;
    if (amount < 0) this.sink(lift, -amount);
    if (amount > 0) this.press(amount);
    this.lean(was, this.clear);
  }
  /** Somebody wants higher than the room allows. */
  private press(by: number) { if (this.within && this.y > this.quarters!.top - MIN_CLEAR * 0.02) this.bump += by; }
  /** Somebody wants lower than a roof lets them. */
  private sink(lift: number, by: number) { if (lift > 1e-7 && this.clear > 2 * MIN_CLEAR) this.sunk += by; }
  private lean(from: number, to: number) {
    const nod = comfortPitch(to) - comfortPitch(from); // never up past level: who looked ahead from high up keeps looking ahead
    this.pitch = clamp(nod > 0 ? Math.min(this.pitch + nod, Math.max(this.pitch, comfortPitch(to))) : this.pitch + nod, PITCH_MIN, PITCH_MAX);
  }
  look(turnDeg: number, nodDeg: number) {
    this.heading = (((this.heading + turnDeg) % 360) + 360) % 360;
    this.pitch = clamp(this.pitch + nodDeg, PITCH_MIN, PITCH_MAX);
  }
  /** Swings round the ground in the middle of the screen, keeping its distance. */
  orbit(turnDeg: number, tiltDeg: number) {
    const next = clamp(this.pitch + tiltDeg, PITCH_MIN, PITCH_MAX);
    if (this.within || this.pitch > ORBIT_ABOVE || next > ORBIT_ABOVE) { this.look(turnDeg, tiltDeg); return; }
    const g = this.grip(0, 0), dist = (this.y - this.shown(g.elevFt)) / Math.sin(-this.pitch * RAD);
    this.look(turnDeg, tiltDeg);
    this.among(HAND, () => {
      this.y = this.above(g.elevFt, Math.max(MIN_CLEAR, dist * Math.sin(-this.pitch * RAD)));
      this.carry(g, 0, 0);
    });
  }
  /** Lets go with some speed left: miles a second, and e-folds of height a second. */
  release(vx: number, vy: number, vZoom = 0) {
    const most = this.clear * 5, v = Math.hypot(vx, vy), k = v > most ? most / v : 1;
    const still = v < this.clear * 0.08;
    this.glide.x = still ? 0 : vx * k;
    this.glide.y = still ? 0 : vy * k;
    this.glide.zoom = Math.abs(vZoom) < 0.15 ? 0 : clamp(vZoom, -3, 3);
  }

  /** Lets go of the view while it turns, in degrees a second. It comes to rest softly. */
  spin(turn: number, nod: number) {
    const v = Math.hypot(turn, nod), k = this.calm || v < 4 ? 0 : Math.min(1, 220 / v);
    this.glide.turn = turn * k;
    this.glide.nod = nod * k;
  }

  // ---------- Trips ----------
  flyTo(p: XY, { altitudeMiles = this.y, seconds, look = false, land }: TripOptions = {}): Promise<void> {
    this.stop();
    const lands = land !== undefined;
    const alt1 = clamp(altitudeMiles, MIN_CLEAR, CEILING);
    let [x, y] = p, pitch1 = Math.min(this.pitch, -20); // low enough to see where it lands
    if (lands) pitch1 = comfortPitch(MIN_CLEAR);
    else if (look) { // stand back so that the place is in the middle of the screen
      const clear = Math.max(MIN_CLEAR, alt1 - this.shown(this.groundFt(p)));
      pitch1 = Math.min(-14, comfortPitch(clear));
      let q = p;
      const d = ray(this.lens, this.heading, pitch1, 0, 0), high = this.shown(this.groundFt(p));
      for (let i = 0; i < 4; i++) q = this.globe.carry(q, this.globe.hit(q, alt1, d, high).n, this.globe.at(x, y)).p;
      [x, y] = q;
    }
    y = clamp(y, this.meta.yMin, this.meta.yMax);
    const dx = this.lapDelta(this.pos[0], x), dy = y - this.pos[1], arc = this.globe.arc(this.pos, [x, y]);
    const path = zoomPath(arc?.miles ?? Math.hypot(dx, dy), ((lands ? this.clear : this.y) + NEAR) * 1.6, ((lands ? MIN_CLEAR : alt1) + NEAR) * 1.6);
    const time = this.calm ? 0 : seconds ?? clamp(path.length * 0.85, 1, 7);
    this.pace = null;
    const turn = lands ? ((land - this.heading + 540) % 360 + 360) % 360 - 180 : 0;
    return new Promise((done) => {
      this.trip = { from: this.pos, dx, dy, path, alt1, pitch0: this.pitch, pitch1, heading0: this.heading, turn: arc ? halfTurn(turn - this.swing(arc)) : turn, arc, aim: this.heading + turn, swung: 0, lands, ground0: this.y - this.clear, t: 0, seconds: time, lift: 0, done };
    });
  }
  /** Walks to a point, not too far in one go, facing the way one goes. */
  stepTo(p: XY) {
    const { arm } = this, look = this.quarters ? arm / 6 : arm, dx = this.lapDelta(this.pos[0], p[0]), dy = p[1] - this.pos[1], far = Math.hypot(dx, dy); // walls between rooms are thin
    let k = Math.min(1, 0.12 / Math.max(far, 1e-9));
    const room = this.within ? 0 : 1;
    if (this.within || !this.filled(this.pos, room)) for (let d = look; d < far * k + arm; d += look) { // as far as the first wall
      if (this.within ? this.blocked([this.pos[0] + (dx * d) / far, this.pos[1] + (dy * d) / far]) : this.filled([this.pos[0] + (dx * d) / far, this.pos[1] + (dy * d) / far], room)) { k = Math.max(0, d - 2 * arm) / far; break; }
    }
    return this.flyTo([this.pos[0] + dx * k, this.pos[1] + dy * k], { land: this.heading, seconds: 0.5 + far * k * 12 });
  }
  /** How far the map's north turns on the way. A trip flies straight on and makes up for this bit by bit, or the world
   *  would whirl round where it passes a pole. */
  private swing(arc: Arc): number {
    let sum = 0, p = this.pos;
    for (let i = 1; i <= 200; i++) { const q = arc.at(i / 200, p); sum += q.turn; p = q.p; }
    return sum;
  }
  private travel(trip: Trip, dt: number) {
    trip.t = Math.min(1, trip.t + dt / Math.max(trip.seconds, 1e-3));
    const at = trip.path.at(smooth(trip.t)), end = trip.t === 1;
    const go = (along: number): XY => (trip.arc && along < 1 ? trip.arc.at(along, this.pos).p : [trip.from[0] + trip.dx * along, trip.from[1] + trip.dy * along]);
    if (trip.arc && !end) {
      const q = trip.arc.at(at.along, this.pos);
      trip.swung += q.turn;
      this.moveTo(...q.p);
    } else this.moveTo(...go(end ? 1 : at.along));
    const up = at.span / 1.6 - NEAR;
    // A landing counts from the ground, asked anew each frame because it sharpens on the way.
    if (trip.lands) this.y = trip.ground0 + (this.shown(this.deckFt(go(1)) ?? this.groundFt(go(1))) - trip.ground0) * smooth(trip.t) + up;
    else this.y = end ? trip.alt1 : up;
    this.y = Math.min(CEILING, this.y);
    if (!end) { // rise early for hills on the way
      const next = go(trip.path.at(smooth(trip.t + 0.4 / trip.seconds)).along);
      const ground = this.shown(Math.max(this.groundFt(this.pos), this.groundFt(next))), room = clamp(0.1 * (this.y - ground), MIN_CLEAR, 0.02);
      trip.lift += (Math.max(0, ground + room - this.y) - trip.lift) * ease(dt, 0.15);
      this.y += trip.lift * smooth((1 - trip.t) * 4);
    }
    this.hold = this.keep = null;
    this.stayAboveGround();
    this.look((end ? trip.aim : trip.heading0 + trip.swung + trip.turn * smooth(trip.t)) - this.heading, 0);
    this.pitch = trip.pitch0 + (trip.pitch1 - trip.pitch0) * smooth(trip.t);
    if (end) { this.trip = null; this.cut = false; trip.done(); }
  }

  /** Does one go on foot from one free spot to the next, as in rooms, at their doors, in caves and on terraces? Elsewhere one goes straight on and slides along what is solid. */
  private get walks() { return !this.solids || this.quarters !== null || this.cave(this.pos) !== null; }
  /** A step on foot. The walls between rooms are thin, so there it is made of shorter ones. */
  private stride(dx: number, dy: number) {
    const n = this.quarters ? Math.min(36, Math.max(1, Math.ceil(Math.hypot(dx, dy) / (this.arm * 0.25)))) : 1;
    for (let i = 0; i < n; i++) this.walk(dx / n, dy / n);
  }
  /** The push and the last step of someone on foot, and how much they were just sent back near `at`. */
  private pace: { at: XY; backs: number; dx: number; dy: number; mx: number; my: number } | null = null;
  /** Is there something solid here or within `room` miles? */
  private tight(x: number, y: number, room: number): boolean {
    if (this.blocked([x, y])) return true;
    for (let i = 0; i < (room ? 16 : 0); i++) if (this.blocked([x + Math.cos((i * Math.PI) / 8) * room, y + Math.sin((i * Math.PI) / 8) * room])) return true;
    return false;
  }
  /** Moves on foot, never further than asked for in one go. Near a wall one turns aside just enough to keep clear of it. */
  private walk(dx: number, dy: number) {
    const was = this.pos, far = Math.hypot(dx, dy);
    if (!far) { this.pace = null; return; }
    this.turnAside(dx, dy, far);
    const mx = this.lapDelta(was[0], this.pos[0]), my = this.pos[1] - was[1];
    if (!mx && !my) return;
    let { pace } = this;
    // In a pocket between walls one would go to and fro for ever. After three times one stands still until
    // the push changes direction. A single step back is only someone rounding a corner.
    if (pace && dx * pace.dx + dy * pace.dy < 0.97 * far * Math.hypot(pace.dx, pace.dy)) pace = null;
    if (pace && Math.hypot(this.lapDelta(pace.at[0], was[0]), was[1] - pace.at[1]) > this.arm / 5) pace.backs = 0;
    const back = pace ? -(mx * pace.mx + my * pace.my) / (far * far) : 0;
    if (pace && back > 0) {
      if (!pace.backs) pace.at = was;
      pace.backs += back > 0.12 ? 4 : 1; // a smaller step can't be seen
      if (pace.backs > 11) { this.moveTo(...was); return; }
    }
    this.pace = { at: pace?.at ?? was, backs: pace?.backs ?? 0, dx: pace?.dx ?? dx, dy: pace?.dy ?? dy, mx, my };
  }
  private turnAside(dx: number, dy: number, far: number) {
    const [x, y] = this.pos, { arm } = this;
    if (this.blocked(this.pos)) { this.moveTo(x + dx, y + dy); return; } // inside a building: always let people out
    const ahead = [0, 1, 2, 3].every((k) => !this.blocked([x + (dx / far) * k * arm, y + (dy / far) * k * arm]));
    for (const room of [arm, arm / 2, 0]) { // the second is for narrow alleys, the last for a doorstep
      if (this.tight(x, y, room)) continue;
      const to = (deg: number): XY => {
        const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
        return [x + (dx * c - dy * s) * c, y + (dy * c + dx * s) * c];
      };
      const open = (deg: number) => !this.tight(...to(deg), room);
      let aside = open(0) ? 0 : NaN;
      // With a clear way ahead it is an alley, or a corner to squeeze past: then don't turn far.
      for (let a = 20; aside !== aside && a <= (ahead && room ? 60 : 80); a += 20) aside = open(a) ? a : open(-a) ? -a : NaN;
      if (aside !== aside) { if (ahead) continue; return; }
      for (let i = 0, no = aside - Math.sign(aside) * 20; aside && i < 4; i++) { const mid = (aside + no) / 2; if (open(mid)) aside = mid; else no = mid; }
      this.moveTo(...to(aside));
      break;
    }
    this.easeOff(far / 2);
  }
  /** Steps a little away from a wall that is too close, if there is room on the other side. */
  private easeOff(by: number) {
    const [x, y] = this.pos, { arm } = this;
    let nx = 0, ny = 0;
    for (let i = 0; i < 16; i++) {
      const ux = Math.cos((i * Math.PI) / 8), uy = Math.sin((i * Math.PI) / 8);
      if (this.blocked([x + ux * arm, y + uy * arm])) { nx -= ux; ny -= uy; }
    }
    const n = Math.hypot(nx, ny);
    if (n < 0.1) return;
    nx /= n; ny /= n;
    if (!this.blocked([x + nx * by, y + ny * by]) && !this.tight(x + nx * arm * 1.1, y + ny * arm * 1.1, arm)) this.moveTo(x + nx * by, y + ny * by);
  }
  /** The direction to look in from p: `heading` if one can see some way along it, else the most open one. */
  outlook(p: XY, heading: number): number {
    const sight = (deg: number) => {
      const ux = Math.sin(deg * RAD) * ARM, uy = Math.cos(deg * RAD) * ARM;
      let n = 1;
      while (n < VIEW && !this.blocked([p[0] + ux * n, p[1] + uy * n])) n++;
      return n / VIEW;
    };
    const open = (deg: number) => sight(deg) + (sight(deg - 12) + sight(deg + 12)) / 2; // the sides of the picture count too
    let best = heading, most = open(heading);
    if (most > 1) return heading;
    for (let turn = 15; turn < 360; turn += 15) {
      const o = open(heading + turn);
      if (o > most + 0.01) { most = o; best = heading + turn; }
    }
    return ((best % 360) + 360) % 360;
  }

  /** The nearest open ground to a point, or null if there is none within `miles`. */
  openNear(p: XY, miles: number): XY | null {
    for (let r = 0; r <= miles; r += ARM * 1.5) for (let i = 0; i < (r ? 16 : 1); i++) {
      const q: XY = [p[0] + r * Math.cos((i * Math.PI) / 8), p[1] + r * Math.sin((i * Math.PI) / 8)];
      if (!this.tight(q[0], q[1], ARM) && !this.filled(q, 3)) return q;
    }
    return null;
  }

  // ---------- Each frame ----------
  step(dt: number, s: Steer) {
    const steering = Boolean(s.ahead || s.side || s.turn || s.climb || s.nod);
    if (steering && (this.trip || this.glide.x || this.glide.y || this.glide.zoom)) this.stop();
    this.held = { ahead: s.ahead, side: s.side, climb: s.climb };
    const { v, glide } = this;
    const follow = (now: number, want: number) => {
      const next = now + (want - now) * ease(dt, want ? 0.28 : 0.4);
      return !want && Math.abs(next) < 0.004 ? 0 : next;
    };
    if (steering) this.free = Boolean(s.free);
    const { free, quarters } = this, within = this.within, afoot = within || (this.hold ?? this.clear) < AFOOT;
    const fast = s.fast * (free ? Math.min(this.gear, afoot ? 1 : Infinity) : 1); // nobody runs through streets that fast
    v.ahead = follow(v.ahead, s.ahead * fast);
    v.side = follow(v.side, s.side * fast);
    v.turn = follow(v.turn, s.turn);
    v.climb = free ? follow(v.climb, s.climb * fast) : clamp(follow(v.climb, s.climb), -1, 1);
    v.nod = follow(v.nod, s.nod);
    this.roll = this.calm ? 0 : -BANK * v.turn * clamp(Math.abs(v.ahead), 0, 1) * clamp(this.clear / 0.03, 0, 1);
    this.bump = s.climb > 0.3 ? this.bump : this.bump * (1 - ease(dt, 0.6));
    if (s.climb > 0.3) this.press(dt * 1.4);
    this.sunk = s.climb < -0.3 ? this.sunk : this.sunk * (1 - ease(dt, 0.6));
    if (this.trip) {
      Object.assign(v, { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0 });
      this.roll = 0;
      this.travel(this.trip, dt);
      return;
    }

    if (v.turn || v.nod) this.look(v.turn * TURN * dt, v.nod * NOD * dt);
    if (glide.turn || glide.nod) {
      const rest = ease(dt, 0.12), t = 0.12 * rest; // the way covered is the same at any frame rate
      this.look(glide.turn * t, glide.nod * t);
      glide.turn *= 1 - rest;
      glide.nod *= 1 - rest;
      if (Math.hypot(glide.turn, glide.nod) < 0.5) glide.turn = glide.nod = 0;
    }
    if (glide.zoom) {
      this.zoom(glide.zoom * dt);
      glide.zoom *= 1 - ease(dt, 0.25);
      if (Math.abs(glide.zoom) < 0.02) glide.zoom = 0;
    }
    if (free && !afoot && (v.ahead || v.side || v.climb)) {
      const lift = this.among(dt, () => this.soar(dt));
      if (lift) this.keep = this.clear;
      if (v.climb < 0) this.sink(lift, dt * 1.4);
      return;
    }
    this.keep = null;
    const pace = ((this.hold ?? this.clear) + WALK) * SPEED * (quarters?.pace ?? 1), h = this.heading * RAD;
    const vx = (Math.sin(h) * v.ahead + Math.cos(h) * v.side) * pace + glide.x;
    const vy = (Math.cos(h) * v.ahead - Math.sin(h) * v.side) * pace + glide.y;
    if (glide.x || glide.y) {
      const keep = 1 - ease(dt, 0.55);
      glide.x *= keep;
      glide.y *= keep;
      if (Math.hypot(glide.x, glide.y) < this.clear * 0.01) glide.x = glide.y = 0;
    }
    this.changed();
    if (within || this.clear < AFOOT) this.hold ??= this.clear; // stay with the ground while its detail arrives
    if (vx || vy || v.climb || (this.hold !== null && (within || this.hold < AFOOT))) {
      this.hold ??= this.clear;
      const { climb } = v, lift = this.among(dt, () => this.cruise(dt, vx, vy), !vx && !vy && !climb);
      if (climb < 0) this.sink(lift, dt * 1.4);
      if (climb * lift < 0) this.hold = this.clear; // what stopped the climb will not be there for long, and then one would shoot up
    }
    this.stayAboveGround(dt);
  }
  /** One frame over the land at a steady height. */
  private cruise(dt: number, vx: number, vy: number) {
    const { v, free, quarters, within } = this;
    let base = this.y - this.hold!;
    if ((within || this.hold! < AFOOT) && this.walks) this.stride(vx * dt, vy * dt); else { const was = this.pos; this.pace = null; this.go(vx * dt, vy * dt); this.keepIn(was); }
    if (this.changed()) base = this.y - (this.hold = this.clear);
    // Ride over the land at a steady height, looking a second ahead so that hills lift the camera gently.
    const at = (t: number) => this.ahead([this.pos[0] + vx * t, this.pos[1] + vy * t]);
    const under = this.cave(this.pos) !== null, far = under ? 0.25 : 1;
    const ground = this.shown(within ? at(0) : Math.max(at(0), at(far / 2), at(far))); // a floor is level, and stairs are short
    const was = this.hold!, pace = (was + WALK) * SPEED * (quarters?.pace ?? 1);
    // On foot, looking up is no reason to take off, but one may sink the last few feet.
    const next = free ? was + (v.climb + Math.min(0, v.ahead * Math.sin(this.pitch * RAD))) * pace * dt : scaled(was, v.climb * CLIMB * dt);
    this.hold = clamp(next, MIN_CLEAR, within ? Math.max(MIN_CLEAR, quarters!.top - ground) : CEILING);
    if (v.climb && !free) this.lean(was, this.hold);
    this.y = base + (ground - base) * ease(dt, within ? 0.1 : under ? 0.25 : 0.6) + this.hold;
    if (this.y >= CEILING) this.hold = Math.min(this.hold, CEILING - ground);
  }

  /** Free flight: straight ahead, sideways and straight up, as fast as the height allows. */
  private soar(dt: number) {
    const { v, clear, globe } = this, h = this.heading * RAD, p = this.pitch * RAD;
    this.changed();
    let keep = this.keep ?? clear;
    if (clear > keep) keep += (clear - keep) * ease(dt, 0.5); // the land falls away
    const pace = (keep + WALK) * SPEED * dt, ahead = v.ahead * pace, side = v.side * pace, room = Math.max(0, CEILING - this.y), up = Math.min(room, v.climb * pace + ahead * Math.sin(p));
    let flat = ahead * Math.cos(p), y = this.y + up;
    // Miles up here are fewer on the ground. From high up the straight way also leaves the curve of the world:
    // turn the view by as much, so that what is in the middle of the screen stays there.
    const r = globe.radius + this.y, bend = smooth((this.y - 2) / 30), turn = Math.atan2(flat, r + up), over = globe.radius / r;
    y += (Math.hypot(r + up, flat) - r - up) * bend;
    flat = turn * r;
    this.look(0, (turn / RAD) * bend);
    // Going straight up, the world shrinks. Keep the view on the same part of it, or the world would drop out of sight.
    const size = (h: number) => Math.asin(Math.min(1, globe.radius / (globe.radius + Math.max(0, h)))) / RAD; // from straight down to the horizon
    const was = size(this.y), now = size(Math.min(CEILING, this.y + v.climb * pace)), from = this.pitch + 90;
    this.look(0, (from < was ? from * (now / was - 1) : now - was) * bend);
    const east = (Math.sin(h) * flat + Math.cos(h) * side) * over, north = (Math.cos(h) * flat - Math.sin(h) * side) * over;
    const stood = this.pos;
    this.go(east, north, true);
    this.keepIn(stood);
    this.y = Math.min(CEILING, y);
    if (this.changed()) keep = this.clear;
    this.keep = keep = Math.max(MIN_CLEAR, Math.min(keep + up, CEILING - this.shown(this.groundFt(this.pos)))); // or the speed would grow without end up there
    // Hills in the way lift one over them, gently and a little ahead of time.
    const soon = 0.6 / dt, ahead1 = this.ahead([this.pos[0] + east * soon, this.pos[1] + north * soon]);
    const floor = this.shown(Math.max(this.groundFt(this.pos), ahead1)) + keep * 0.6;
    if (this.y < floor) this.y += (floor - this.y) * ease(dt, 0.35);
    this.hold = this.pace = null;
    this.stayAboveGround(dt);
  }
}
