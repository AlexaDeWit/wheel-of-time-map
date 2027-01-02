// Walking through doors and about in rooms: what one stands on there, what is in the way, and how one always gets out again.
// The camera's own rules are in rig.ts. Where rooms are is in core/rooms.ts.
import { FEET_PER_MILE, type XY } from '../contracts';
import { GIRTH, headingOf, HIGH_SILL, into, isHigh, isInside, open, outOf, past, type Entrance, type Open } from '../core/rooms';
import { EXAGGERATION } from '../core/scale';
import type { Gap } from '../core/solids';
import { EYE, footing, HEAD, roomAt } from '../kits/rooms';
import type { Quarters, Rig, Pose } from './rig';
import { smooth } from './view';

const FT = EXAGGERATION / FEET_PER_MILE;
/** Feet to keep from walls and tables in a room. */
const ARM = 1.4;
/** Feet before a lintel, or the underside of a stair, at which one ducks. */
const DUCKS = 2.5;
/** Feet from a door over which one slows down and comes closer to walls. */
const NEARS = 16;
/** Feet round a doorway, and before and behind it, where one may touch what is there. */
const JAMB = 1.2, DEEP = 6;
/** Feet from a door from which somebody who flies at it is led in. */
const USHERS = 40;
/** Seconds of pushing up against a ceiling that take one outside. */
const PRESSED = 0.7;
/** Feet from a door from which one is offered to go in, and how high over its sill. */
const OFFERS = 70, LOW = 30;
/** Nearer than this to a building, in feet from its middle, its doors are looked at. */
const CLOSE = 600;
/** Feet of height in a room at which one walks as in a small house. In a great hall one gets on faster, up to three times. */
const LOW_ROOM = 9;

export class Indoors {
  /** The floor that somebody in there stands on, in the building's frame. */
  private floor = 0;
  /** On a floor high over the land. */
  private aloft = false;
  /** The building whose rooms were there in the last frame, and how high it stands. */
  private known: Open | null = null;
  private stands = 0;
  /** Where the camera was after its last move, in that frame. */
  private stood: readonly [number, number] = [0, 0];
  constructor(private readonly rig: () => Rig | undefined, private readonly outsideFt: (p: XY) => number, private readonly outsideBlocked: (p: XY) => boolean) {}

  /** How high the eye is in the building's frame. */
  private eye(o: Open): number { return (this.rig()?.y ?? 0) / FT - this.up(o); }
  /** Feet above the sea of its y = 0. Asked once a frame, as each step asks a thousand times what is in the way. */
  private up(o: Open): number { return o === this.known ? this.stands : o.house.elevFt(); }
  /** The floor at a point as somebody at this height would find it, in there or in a doorway before one. */
  private at(o: Open, p: XY) {
    const [x, z] = into(o, p);
    if (Math.abs(x) > CLOSE || Math.abs(z) > CLOSE) return { x, z, f: null };
    const eye = this.eye(o), f = footing(o.plan, x, z, eye, open.indoors ? this.floor : undefined);
    return { x, z, f: f && (open.indoors || (f.out && o.gates.some((g) => past(g, x, z).off < 1 && eye > g.at[1] + 1 && eye < g.at[1] + g.h))) ? f : null };
  }
  /** Feet above the sea of what one stands on. */
  groundFt = (p: XY): number => {
    const o = open.now;
    if (!o) return this.outsideFt(p);
    const { x, z, f } = this.at(o, p), up = this.up(o);
    if (open.indoors) return f ? f.floor + up : this.isOut(o, x, z) ? this.outsideFt(p) : this.floor + up;
    return f ? Math.max(this.outsideFt(p), f.floor + up) : this.outsideFt(p);
  };
  blocked = (p: XY): boolean => {
    const o = open.now;
    if (!o) return this.outsideBlocked(p);
    const { x, z, f } = this.at(o, p);
    if (f) return !f.free || this.inSomebody(o, x, z, f.floor);
    return open.indoors ? !this.isOut(o, x, z) || this.outsideBlocked(p) : this.outsideBlocked(p);
  };
  /** Would one walk into somebody? Whoever is that close already may always step away. */
  private inSomebody(o: Open, x: number, z: number, floor: number): boolean {
    if (!open.indoors) return false;
    for (const b of o.people) if (Math.abs(b.x - x) < GIRTH && Math.abs(b.z - z) < GIRTH && Math.abs(b.y - floor) < 3 && Math.hypot(b.x - x, b.z - z) < GIRTH) { const [u, v] = this.stood; if (Math.hypot(b.x - u, b.z - v) > GIRTH * 1.3) return true; }
    return false;
  }
  /** Is this a point that only the rooms have a say in? */
  covers(p: XY): boolean { const o = open.now; return open.indoors && !!o && !this.isOut(o, ...into(o, p)); }
  /** Before a door, as seen from in there. */
  private isOut(o: Open, x: number, z: number) { return o.gates.some((g) => { const { out, off } = past(g, x, z); return out > 0 && out < 30 && off < out; }); }

  /** Which points, in feet east, up and south of where the camera is now, are in an open doorway? What closes it is only there for whoever looks from afar. */
  gap = (): Gap | undefined => {
    const rig = this.rig(), o = open.now;
    if (!rig || !o) return undefined;
    const [u, v] = into(o, rig.pos), c = Math.cos(o.house.turn), s = Math.sin(o.house.turn), eye = this.eye(o), near = o.gates.filter((g) => Math.hypot(g.at[0] - u, g.at[2] - v) < 100 && (!o.plan.own || (g.open > 0 && past(g, u, v).out > 0))); // a Waygate is solid from behind, and while it is shut
    return near.length ? (x, y, z) => near.some((g) => { const { out, off } = past(g, u + x * c + z * s, v + z * c - x * s), at = eye + y; return off < JAMB && Math.abs(out) < DEEP && at > g.at[1] - 1 && at < g.at[1] + g.h + JAMB; }) : undefined;
  };
  /** Leads somebody who flies at a door the last few feet into its opening. `east` and `north` are how far they came in this frame, in miles. */
  usher(east: number, north: number) {
    const rig = this.rig(), o = open.now, far = Math.hypot(east, north) * FEET_PER_MILE;
    if (!rig || !o || open.indoors || far < 0.02) return;
    const [x, z] = into(o, rig.pos), eye = this.eye(o), c = Math.cos(o.house.turn), s = Math.sin(o.house.turn), dx = (east * c - north * s) * FEET_PER_MILE, dz = (-north * c - east * s) * FEET_PER_MILE;
    for (const g of o.gates) {
      const gc = Math.cos(g.turn), gs = Math.sin(g.turn), out = (z - g.at[2]) * gc - (x - g.at[0]) * gs, side = (x - g.at[0]) * gc + (z - g.at[2]) * gs, towards = dx * gs - dz * gc, across = dx * gc + dz * gs;
      if (out < 0.5 || out > USHERS || towards < far * 0.5) continue;
      const room = Math.max(0, g.w / 2 - 1.6), lands = side + (across / towards) * out, sill = g.at[1];
      if (Math.abs(lands) > g.w / 2 + 5 || eye < sill - 4 || eye > sill + g.h + 14) continue;
      const k = Math.min(1, towards / Math.max(1, out - 3)), aside = (Math.max(-room, Math.min(room, side)) - side) * k, high = Math.max(sill + EYE, Math.min(sill + g.h - HEAD - 0.3, eye)), up = (high - eye) * k;
      rig.nudge(outOf(o, x + aside * gc, z + aside * gs), up * FT);
      return;
    }
  }

  /** Is somebody in the thickness of a wall or a floor, and not far over or beside the house? */
  private amid(o: Open, x: number, z: number, eye: number) { return o.plan.rooms.some((r) => eye < r.y[1] + 1 && r.corners.some(([u]) => u < x + 3) && r.corners.some(([u]) => u > x - 3) && r.corners.some(([, v]) => v < z + 3) && r.corners.some(([, v]) => v > z - 3)); }

  /** After each move of the camera. `placed` is for one that was put where it is, and came by no door. */
  settle(placed = false, led = false) {
    const rig = this.rig();
    if (open.next && open.now && open.indoors && rig) this.carry(open.now, open.next, rig);
    open.next = null;
    open.busy = rig?.travelling ?? false;
    const o = open.now;
    const fresh = o !== this.known;
    this.known = o;
    const stood = this.stands;
    if (o) this.stands = o.house.elevFt();
    if (o?.plan.own && !fresh && open.indoors && !placed && stood !== this.stands) rig?.hangOn(rig.pos, (this.stands - stood) * FT, 0); // the land outside that it hangs by got sharper
    if (!rig || !o) { open.indoors = false; open.close = 0; if (rig) rig.quarters = null; return; }
    const [x, z] = (this.stood = into(o, rig.pos)), eye = this.eye(o), far = Math.max(Math.abs(x), Math.abs(z));
    if (far > CLOSE) { open.indoors = false; open.close = 0; rig.quarters = null; return; }
    const was = open.indoors, door = nearest(o, x, z, eye);
    // Rooms may come to be round somebody who is there already, as when the page starts anew. And whoever is in the thickness of a wall is still in.
    open.indoors = o.plan.own ? this.crossed(o, x, z, eye, was, placed, led) : isInside(o, x, z, eye) ? was || placed || fresh || o.gates.some((g) => { const { out, off } = past(g, x, z); return off === 0 && out > -5; }) : was && !placed && !fresh && !this.isOut(o, x, z) && this.amid(o, x, z, eye);
    let f = footing(o.plan, x, z, eye, open.indoors && was && !placed ? this.floor : undefined);
    if (fresh && was && open.indoors && !f?.free) { const free = this.roomNear(o, x, z, eye); if (free) { rig.place(outOf(o, free.x, free.z), EYE / FEET_PER_MILE, rig.heading, rig.pitch); f = footing(o.plan, free.x, free.z, eye, this.floor); } } // the story went on, and something was put where one stood
    if (open.indoors && f) this.floor = f.floor;
    const k = open.indoors ? 1 : smooth(1.3 - door.feet / NEARS), q: Quarters | null = k > 0 ? { arm: (ARM + (7.8 - ARM) * (1 - k)) / FEET_PER_MILE, pace: (0.36 + 0.64 * (1 - k)) * (open.indoors && o.plan.own ? o.plan.own.pace : open.indoors && f ? Math.min(3, Math.max(1, (Math.min(f.top, 99) - f.floor) / LOW_ROOM)) : 1), inside: open.indoors, top: Infinity } : null;
    if (q && f && (open.indoors || (f.out && door.past.out < 4)) && f.top < Infinity) {
      const under = (g: NonNullable<typeof f>) => Math.max(g.top - HEAD, g.floor + EYE);
      let top = under(f); // and of what is a step away, so that one ducks in time
      for (let i = 0; i < 8; i++) { const g = footing(o.plan, x + DUCKS * Math.cos((i * Math.PI) / 4), z + DUCKS * Math.sin((i * Math.PI) / 4), eye, f.floor); if (g?.free) top = Math.min(top, under(g)); }
      q.top = (top + o.house.elevFt()) * FT;
      rig.y = Math.min(rig.y, (under(f) + 0.3 + o.house.elevFt()) * FT);
    }
    rig.quarters = q;
    // Past the end of a balcony one is in the air, and stays as high as one is.
    const aloft = (open.indoors ? this.floor : f?.out && eye < f.top ? f.floor : 0) > HIGH_SILL;
    if (this.aloft && !aloft && !open.indoors) rig.letGo();
    this.aloft = aloft;
    if (!open.indoors) rig.bump = 0;
    open.close = open.indoors ? 1 : k;
  }
  /** How far out from the gate somebody was in the last frame. */
  private before = 0;
  /** What is behind such a gate isn't on the map. So one is in there only after going through it from the front, and out again past it. */
  private crossed(o: Open, x: number, z: number, eye: number, was: boolean, placed: boolean, led: boolean): boolean {
    const [g] = o.gates, { out, off } = past(g, x, z), { before } = this;
    this.before = out;
    return was || led || placed ? (was || led) && out <= 0 : before > 0 && before < 20 && out <= 0 && off === 0 && g.open > 0 && eye > g.at[1] && eye < g.at[1] + g.h;
  }
  /** Takes somebody along to another gate. What is round them stays as it was, and only the map outside changes. */
  private carry(from: Open, to: Open, rig: Rig) {
    const [x, z] = into(from, rig.pos);
    rig.hangOn(outOf(to, x, z), (to.house.elevFt() - from.house.elevFt()) * FT, headingOf(to, 0) - headingOf(from, 0));
    open.now = this.known = to;
    this.stands = to.house.elevFt();
    this.before = past(to.gates[0], x, z).out;
  }
  /** A free spot near a point of a floor, with room to walk away from it, so that nobody lands behind a cupboard. */
  private roomNear(o: Open, x: number, z: number, eye: number): { x: number; z: number } | null {
    const wide = (u: number, v: number) => { let n = 0; for (let i = 0; i < 8; i++) if (footing(o.plan, u + 1.5 * Math.cos((i * Math.PI) / 4), v + 1.5 * Math.sin((i * Math.PI) / 4), eye, this.floor)?.free) n++; return n > 5; };
    for (let far = 1; far < 24; far++) for (let i = 0; i < 12; i++) { const u = x + far * Math.cos((i * Math.PI) / 6), v = z + far * Math.sin((i * Math.PI) / 6), f = footing(o.plan, u, v, eye, this.floor); if (f?.free && !f.out && wide(u, v)) return { x: u, z: v }; }
    return null;
  }
  /** Rooms that one can be taken to, in the order of the recipe. */
  get rooms(): { id: string; name: string }[] { return open.now?.plan.rooms.filter((r) => r.spot).map(({ id, name }) => ({ id, name })) ?? []; }
  /** The pose of somebody in the middle of things in one of them. */
  spotIn(id: string): Pose | null {
    const o = open.now, r = o?.plan.rooms.find((q) => q.id === id && q.spot);
    if (!o || !r) return null;
    const [x, z, turn, y = r.y[0]] = r.spot!, f = footing(o.plan, x, z, y + EYE);
    return { p: outOf(o, x, z), y: ((f?.floor ?? y) + EYE + o.house.elevFt()) * FT, heading: headingOf(o, turn), pitch: 0 };
  }
  /** Has somebody pushed so long against the ceiling that they want out? */
  get pressed(): boolean { return open.indoors && (this.rig()?.bump ?? 0) > PRESSED; }

  /** The door by which one leaves, and the pose on its doorstep, looking away from it. */
  doorstep(): { p: XY; heading: number } | null {
    const rig = this.rig(), o = open.now;
    if (!rig || !o || !o.gates.length) return null;
    const [x, z] = into(o, rig.pos), low = o.gates.filter((g) => !isHigh(g)), { gate } = nearest({ gates: low.length ? low : o.gates }, x, z, this.eye(o)), spot = (out: number) => outOf(o, gate.at[0] - Math.sin(gate.turn) * out, gate.at[2] + Math.cos(gate.turn) * out);
    for (const out of [9, 12, 16, 22, 30, 7]) if (!this.outsideBlocked(spot(out))) return { p: spot(out), heading: headingOf(o, gate.turn) };
    return { p: spot(9), heading: headingOf(o, gate.turn) };
  }
  /** What one can do here by the button at the foot of the screen. */
  get offer(): { in: boolean; house: string; room?: string; words?: Open['words'] } | null {
    const rig = this.rig(), o = open.now;
    if (!rig || !o || !o.gates.length) return null;
    const [x, z] = into(o, rig.pos), eye = this.eye(o);
    if (open.indoors) return { in: true, house: o.name, words: o.words, room: o.plan.own ? o.plan.own.name(x, z, this.floor) : roomAt(o.plan, x, z, this.floor)?.name };
    const { gate, feet, past: { out } } = nearest(o, x, z, eye);
    return feet < OFFERS && out > 0 && eye - gate.at[1] < LOW && eye > gate.at[1] - 12 ? { in: false, house: o.name, words: o.words } : null;
  }
  /** A way in by the nearest door, for FlightService.follow. */
  enter(): ((dt: number) => Pose | null) | null {
    const rig = this.rig(), o = open.now;
    if (!rig || !o || !o.gates.length || open.indoors) return null;
    const from = into(o, rig.pos), { gate } = nearest(o, from[0], from[1], this.eye(o)), sill = gate.at[1] + EYE, y0 = this.eye(o);
    const spot = (out: number): [number, number] => [gate.at[0] - Math.sin(gate.turn) * out, gate.at[2] + Math.cos(gate.turn) * out];
    let deep = -9;
    while (deep < -4 && !footing(o.plan, ...spot(deep), sill)?.free) deep += 0.5;
    // To the doorstep, and then straight in.
    const way = [from, spot(9), spot(deep)], long = [0, 1].map((i) => Math.hypot(way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1])), whole = long[0] + long[1], seconds = Math.min(5, 1.4 + whole / 16);
    const aim = headingOf(o, gate.turn) + 180, h0 = rig.heading, turn = ((((aim - h0 + 180) % 360) + 360) % 360) - 180, p0 = rig.pitch;
    let t = 0;
    return (dt) => {
      if (t >= 1 || open.now !== o) return null;
      t = Math.min(1, t + dt / seconds);
      const s = smooth(t) * whole, i = s < long[0] ? 0 : 1, k = i ? (s - long[0]) / long[1] : s / (long[0] || 1), a = way[i], b = way[i + 1], near = smooth(Math.min(1, s / Math.max(1, long[0])));
      return { p: outOf(o, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), y: (y0 + (sill - y0) * near + o.house.elevFt()) * FT, heading: h0 + turn * near, pitch: p0 * (1 - near) };
    };
  }
}
/** The doorway nearest to a point. `feet` counts from its sill. */
function nearest(o: Pick<Open, 'gates'>, x: number, z: number, y: number): { gate: Entrance; feet: number; past: ReturnType<typeof past> } {
  let best = { gate: o.gates[0], feet: Infinity, past: { out: 0, off: 0 } };
  for (const gate of o.gates) { const at = past(gate, x, z), feet = Math.hypot(at.out, at.off, Math.max(0, y - gate.at[1] - gate.h, gate.at[1] - y)); if (feet < best.feet) best = { gate, feet, past: at }; }
  return best;
}
