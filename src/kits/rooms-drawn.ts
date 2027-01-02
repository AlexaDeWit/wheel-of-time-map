// Puts the inside of a building together as triangles, with the light in it. This takes a second or so, and the towns' worker
// does it when somebody comes near the door. No three.js and no colours here.
//
// Light is worked out once for each corner and never changes: how much day reaches it from the windows and doors of its own
// room, how much lamplight, and what stands between. The style gives both their colours, and the hour dims the day.
import { alike, setApart } from './flicker';
import type { Mat } from '../layers/settlements/kits';
import { kitOf } from './found';
import { common } from './common';
import { Raise, type Building, type CultureKit, type Placed } from './format';
import { chance, Model } from './model';
import { groinPieces } from './groins';
import { ceilingAt, inBox, Rooms, spell, type Box, type Door, type Finish, type Inside, type Plan, type Room, type Span, type Stairs, type Window } from './rooms';
import { HIGH_SILL } from '../core/rooms';
import type { Front, WayIn } from '../core/doors';
import { START, type When } from '../story/when';
import { Use } from '../layers/settlements/basics';
import { peopled, type Somebody } from './rooms-people';
import { scrawl } from './scrawl';
import { formOf, modelled } from './shapes';

/** Triangles of one material. Three numbers a corner, in feet; four, -127 to 127, for the way it faces; and four, 0 to 255: its
 *  brightness, the day and the lamplight on it, each at 128 for 1, and a number of its own. Of what glows, the day says instead how far
 *  it sways: 128 for not at all. */
export interface Skin { mat: Mat; /** The part of the building that it belongs to: see `Room.part`. */ part: string; /** The change in story/changes.ts that it is there for, if not always. */ when?: string; /** It turns about this point, once in so many seconds, and its corners count from there. */ spin?: { at: readonly [number, number, number]; seconds: number }; at: Float32Array<ArrayBuffer>; out: Int8Array<ArrayBuffer>; light: Uint8Array<ArrayBuffer> }
/** A door to the open air. Its leaf is drawn round the middle of its hinge, and swings inwards about it. */
export interface Gate { leaf: Skin[]; hinge: [x: number, y: number, z: number]; /** The other half of a double door, which swings the other way. */ twin?: { leaf: Skin[]; hinge: [x: number, y: number, z: number] }; /** The way out, as for Raise.from. */ turn: number; /** The middle of its sill, where the outside ends. */ at: [x: number, y: number, z: number]; w: number; h: number; /** From how many feet outside one sees in, if its doors always stand open. */ stands?: number; /** The part that one comes into. */ part: string }
export interface RoomsDrawn {
  /** The building's name. */
  name: string;
  skins: Skin[]; gates: Gate[]; plan: Plan;
  /** Daylight in the windows, for an eye outside that sees them through an open door. From inside one sees the world there. */
  panes: Skin[];
  /** All walls, floors and ceilings, for the trick that keeps the world out: see layers/rooms. */
  shells: { part: string; at: Float32Array<ArrayBuffer> }[];
  /** Everybody in there: layers/rooms/people.ts shows them. */
  people: Somebody[];
  /** The dates in the story between which it is like this. */
  spell: [from: number, until: number];
}

/** Feet on each side of a hole within which a wall is cut by it, and the side of a tile for the light to lie on. */
const REACH = 3.2, TILE = 2.5;
type P3 = [number, number, number];
type Rect = [u0: number, v0: number, u1: number, v1: number];

/** What is in the way of light, in which room, and how bright it gets. */
interface Source { at: P3; /** For a window: the way its light goes, and its size. */ into?: P3; area: number; day: number; lamp: number }
interface Lit { room: Room | null; sources: Source[]; shades: Shades; walls: Wall[]; /** Light from all round. */ day: number; lamp: number }

class Cloth {
  at: number[] = []; out: number[] = []; light: number[] = [];
  constructor(readonly mat: Mat, readonly part: string, readonly when?: string, readonly spin?: Skin['spin']) {}
  skin(from: readonly number[] | undefined = this.spin?.at): Skin { const { mat, part, when, spin } = this; return { mat, part, ...(when && { when }), ...(spin && { spin }), at: Float32Array.from(this.at, (v, i) => v - (from?.[i % 3] ?? 0)), out: Int8Array.from(this.out, (v) => Math.round(v * 127)), light: Uint8Array.from(this.light, (v) => Math.min(255, Math.max(0, Math.round(v)))) }; }
}

const cornersOf = (r: Room): [number, number][] => {
  const list = r.plan ? r.plan.map(([x, z]): [number, number] => [x, z]) : [[r.x![0], r.z![1]], [r.x![1], r.z![1]], [r.x![1], r.z![0]], [r.x![0], r.z![0]]] as [number, number][];
  let twice = 0;
  for (let i = 0; i < list.length; i++) { const [a, b] = [list[i], list[(i + 1) % list.length]]; twice += a[0] * b[1] - b[0] * a[1]; }
  return twice > 0 ? list.reverse() : list; // so that the left of every wall, seen from above, is the room
};
/** Cuts a rectangle out of others. */
function without(list: Rect[], [a, b, c, d]: Rect): Rect[] {
  return list.flatMap((r): Rect[] => {
    const [u0, v0, u1, v1] = r;
    if (a >= u1 - 1e-4 || c <= u0 + 1e-4 || b >= v1 - 1e-4 || d <= v0 + 1e-4) return [r];
    const out: Rect[] = [], lo = Math.max(v0, b), hi = Math.min(v1, d);
    if (b > v0) out.push([u0, v0, u1, b]);
    if (d < v1) out.push([u0, d, u1, v1]);
    if (a > u0) out.push([u0, lo, a, hi]);
    if (c < u1) out.push([c, lo, u1, hi]);
    return out;
  });
}
/** A surface from (0, 0) to (w, h) in the tiles of its finish, each with a brightness. */
function tiles(w: number, h: number, { lay = 'smooth', size, shade = 1 }: Finish, seed: number): [Rect, number, number?][] {
  const out: [Rect, number, number?][] = [], high = lay === 'boards' ? size ?? 0.85 : lay === 'slabs' ? size ?? 2.4 : lay === 'blocks' ? size ?? 1.15 : lay === 'tiles' ? size ?? 2 : size ?? TILE, rows = Math.max(1, Math.round(h / high));
  for (let j = 0; j < rows; j++) {
    const v0 = (j * h) / rows, v1 = ((j + 1) * h) / rows, own = chance(j, seed);
    // Boards are far longer than a tile, so their tone goes by the board and its ends are where chance has them.
    const wide = lay === 'boards' ? TILE : lay === 'blocks' ? high * 1.7 : high, n = Math.max(1, Math.round(w / wide)), shift = lay === 'slabs' || lay === 'blocks' ? (j % 2) * 0.5 : 0;
    for (let i = 0; i < n + (shift ? 1 : 0); i++) {
      const u0 = Math.max(0, ((i - shift) * w) / n), u1 = Math.min(w, ((i + 1 - shift) * w) / n);
      if (u1 - u0 < 0.01) continue;
      const board = lay === 'boards' ? Math.floor((i + own * 5) / 5) : i, t = lay === 'smooth' ? 0 : chance(j * 7 + seed, board + 3) - 0.5;
      const tone = shade * (1 + t * (lay === 'boards' ? 0.5 : 0.34));
      if (lay === 'smooth') { out.push([[u0, v0, u1, v1], tone]); continue; }
      if (lay === 'tiles') { out.push([[u0, v0, u1, v1], tone, i + j * 3]); continue; }
      if (lay === 'boards') { out.push([[u0, v0 + 0.035, u1, v1], tone], [[u0, v0, u1, v0 + 0.035], shade * 0.42]); continue; } // and a dark line where two meet
      const gap = 0.045; // a joint round each stone, a little darker, in the same plane
      out.push([[u0 + gap, v0 + gap, u1 - gap, v1 - gap], tone], [[u0, v0, u1, v0 + gap], shade * 0.66], [[u0, v1 - gap, u1, v1], shade * 0.66], [[u0, v0 + gap, u0 + gap, v1 - gap], shade * 0.66], [[u1 - gap, v0 + gap, u1, v1 - gap], shade * 0.66]);
    }
  }
  return out;
}
/** The part of a flat shape on the left of a line. */
function clip(shape: [number, number][], [ax, az]: [number, number], [bx, bz]: [number, number]): [number, number][] {
  const side = ([x, z]: [number, number]) => (bz - az) * (x - ax) - (bx - ax) * (z - az), out: [number, number][] = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length], a = side(p), b = side(q);
    if (a >= -1e-6) out.push(p);
    if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}

/** Furniture that one walks over or under, or that hangs: no wall to anybody. */
const SOFT = /(gallery-walk|-frame|silver-arch|silver-ring|oval-ring|rug|curtain|flame|lamplight|cloth|bedding|sleeping)/;
/** Things on legs, which light passes under. */
const LEGS = /(table|bench|stool|chair|settle|stand|bed)/;

function planOf(r: Rooms, parts: readonly Placed[]): Plan {
  const rooms = r.rooms.map((o) => ({ id: o.id, name: o.name, corners: cornersOf(o), y: o.y, part: o.part ?? '', ...(o.vault && { vault: o.vault }), ...(o.sky && { sky: true }), ...(o.spot && { spot: o.spot }) })), plan: Plan = { rooms, sees: {}, ways: [], stairs: r.stairs, wells: r.wells, solid: [] };
  for (const d of r.doors) {
    const [from, to] = depthsOf(d, rooms);
    // It goes on a little into the rooms, and to the foot of the steps outside.
    const a = from - 0.6, b = d.out === undefined ? to + 0.6 : d.out + 4.5, m = (a + b) / 2;
    plan.ways.push({ x: d.at[0] - Math.sin(d.turn) * m, z: d.at[1] + Math.cos(d.turn) * m, turn: d.turn, w: d.w, d: b - a, y: [d.y, d.y + d.h], ...(d.out !== undefined && { out: true }) });
  }
  for (const p of parts) {
    if (SOFT.test(p.shape) || p.h < 1 || p.when) continue;
    const room = rooms.find((o) => p.up >= o.y[0] - 0.5 && p.up < o.y[1] && p.x > Math.min(...o.corners.map((c) => c[0])) - 2 && p.x < Math.max(...o.corners.map((c) => c[0])) + 2 && p.z > Math.min(...o.corners.map((c) => c[1])) - 2 && p.z < Math.max(...o.corners.map((c) => c[1])) + 2);
    const on = r.stairs.some((s) => p.x > s.x[0] - 1 && p.x < s.x[1] + 1 && p.z > s.z[0] - 1 && p.z < s.z[1] + 1); // it may stand on a landing
    if (!room || (p.up > room.y[0] + 5 && !on)) continue;
    plan.solid.push({ x: p.x, z: p.z, turn: p.turn, w: p.w, d: p.d, y: [p.up, p.up + p.h] });
  }
  for (const s of r.stairs) for (const { x0, x1, z0, z1, y0, y1 } of parapets(s)) { // in short pieces, as one goes by beside it at every height
    const along = s.up[1] === 'x', long = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(long / 3));
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, h = [y0 + (y1 - y0) * a, y0 + (y1 - y0) * b]; plan.solid.push({ x: along ? x0 + long * (a + b) / 2 : (x0 + x1) / 2, z: along ? (z0 + z1) / 2 : z0 + long * (a + b) / 2, turn: 0, w: along ? long / n : x1 - x0, d: along ? z1 - z0 : long / n, y: [Math.min(...h), Math.max(...h) + RAIL] }); }
  }
  // What can be seen from each part: what lies next to it, and next to that.
  const next = new Map<string, Set<string>>(rooms.map((o) => [o.part, new Set([o.part])])), link = (a: string, b: string) => { next.get(a)!.add(b); next.get(b)!.add(a); };
  for (const w of r.wells) { const m: [number, number] = [(w.x[0] + w.x[1]) / 2, (w.z[0] + w.z[1]) / 2], [low, top] = [w.y[0] - 1, w.y[1] + 1].map((y) => rooms.find((o) => y > o.y[0] && y < o.y[1] && holds(o.corners, m))); if (low && top) link(low.part, top.part); }
  for (const d of [...r.doors, ...r.windows]) { const near = rooms.filter((o) => d.y < o.y[1] && d.y + d.h > o.y[0] && o.corners.some((p, i) => cut(d, p, o.corners[(i + 1) % o.corners.length]))); for (const o of near) link(near[0].part, o.part); }
  for (const part of next.keys()) plan.sees[part] = [...new Set([...next.get(part)!].flatMap((p) => [...next.get(p)!]))];
  return plan;
}
/** Feet of a parapet's height, and of its thickness. */
const RAIL = 3.4, THICK = 0.8;
/** The parapets along a ramp, each from its low end in x or z to its high end. */
function parapets(s: Stairs): { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }[] {
  const along = s.up[1] === 'x', [y0, y1] = s.up[0] === '+' ? s.y : [s.y[1], s.y[0]], out = [];
  for (const side of [0, 1] as const) if (s.rails?.[side]) { const [a, b] = along ? s.z : s.x, c = side ? b - THICK : a; out.push(along ? { x0: s.x[0], x1: s.x[1], z0: c, z1: c + THICK, y0, y1 } : { x0: c, x1: c + THICK, z0: s.z[0], z1: s.z[1], y0, y1 }); }
  return out;
}
const holds = (c: readonly [number, number][], [x, z]: readonly [number, number], more = 0) => c.every(([ax, az], i) => { const [bx, bz] = c[(i + 1) % c.length]; return ((bz - az) * (x - ax) - (bx - ax) * (z - az)) / Math.hypot(bx - ax, bz - az) > -more; });
/** How far in and out from its `at` the walls are that a hole goes through. */
function depthsOf(h: Door | Window, rooms: Plan['rooms']): [number, number] {
  let a = Infinity, b = h.out ?? -Infinity;
  for (const { corners, y } of rooms) if (h.y < y[1] && h.y + h.h > y[0]) corners.forEach((p, i) => { const c = cut(h, p, corners[(i + 1) % corners.length]); if (c) { a = Math.min(a, c.deep); b = Math.max(b, c.deep); } });
  if (a === Infinity) throw new Error(`No wall for the hole at ${h.at}`);
  return [a, b];
}
/** Where a hole is along a wall from p to q, in feet from p, or null if it isn't in it. */
function cut(h: Door | Window, [px, pz]: [number, number], [qx, qz]: [number, number]): { from: number; to: number; deep: number } | null {
  const long = Math.hypot(qx - px, qz - pz), ux = (qx - px) / long, uz = (qz - pz) / long, ox = -Math.sin(h.turn), oz = Math.cos(h.turn);
  if (Math.abs(ux * ox + uz * oz) > 0.02) return null;
  const deep = (px - h.at[0]) * ox + (pz - h.at[1]) * oz, mid = (h.at[0] - px) * ux + (h.at[1] - pz) * uz;
  return Math.abs(deep) > REACH || mid < h.w / 2 - 0.01 || mid > long - h.w / 2 + 0.01 ? null : { from: mid - h.w / 2, to: mid + h.w / 2, deep };
}

/** What throws shade in a room, by where it is. */
const CELL = 12;
class Shades {
  round = 0;
  private readonly cells = new Map<number, (Box & { met?: number })[]>();
  constructor(list: readonly Box[]) {
    for (const s of list) {
      const c = Math.abs(Math.cos(s.turn)), n = Math.abs(Math.sin(s.turn)), w = (s.w * c + s.d * n) / 2 + 3, d = (s.w * n + s.d * c) / 2 + 3, own = { ...s };
      for (let i = Math.floor((s.x - w) / CELL); i <= Math.floor((s.x + w) / CELL); i++) for (let j = Math.floor((s.z - d) / CELL); j <= Math.floor((s.z + d) / CELL); j++) { const k = i * 4096 + j, l = this.cells.get(k); if (l) l.push(own); else this.cells.set(k, [own]); }
    }
  }
  at(x: number, z: number): (Box & { met?: number })[] { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? BARE; }
}
const BARE: Box[] = [], NO_SHADE = new Shades([]);
/** Does anything between two points throw a shade? */
function shaded(a: P3, b: P3, shades: Shades): boolean {
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (CELL * 0.5)), met = ++shades.round;
  for (let i = 0; i <= steps; i++) for (const o of shades.at(a[0] + ((b[0] - a[0]) * i) / (steps || 1), a[2] + ((b[2] - a[2]) * i) / (steps || 1))) {
    if (o.met === met) continue;
    o.met = met;
    if (Math.max(a[1], b[1]) < o.y[0] || Math.min(a[1], b[1]) > o.y[1]) continue;
    const [u, v] = inBox(o, a[0], a[2]);
    if (Math.abs(u) < o.w / 2 && Math.abs(v) < o.d / 2 && a[1] > o.y[0] && a[1] < o.y[1]) continue; // not by the box it is part of
    const [ax, az] = inBox(o, a[0], a[2]), [bx, bz] = inBox(o, b[0], b[2]);
    let lo = 0.02, hi = 0.98;
    for (const [p, q, from, to] of [[ax, bx, -o.w / 2, o.w / 2], [az, bz, -o.d / 2, o.d / 2], [a[1], b[1], o.y[0], o.y[1]]]) {
      const d = q - p;
      if (Math.abs(d) < 1e-6) { if (p <= from || p >= to) { lo = 2; break; } continue; }
      const t0 = (from - p) / d, t1 = (to - p) / d;
      lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      if (lo >= hi) break;
    }
    if (lo < hi) return true;
  }
  return false;
}
/** A point of a wall, and the way into the room. */
interface Wall { x: number; z: number; ix: number; iz: number }
const wallsOf = (c: readonly [number, number][]): Wall[] => c.map(([ax, az], i) => { const [bx, bz] = c[(i + 1) % c.length], long = Math.hypot(bx - ax, bz - az) || 1; return { x: ax, z: az, ix: (bz - az) / long, iz: -(bx - ax) / long }; });
/** Day and lamplight at a point of a surface that faces `n`. */
function lightAt({ room, sources, shades, walls, day, lamp }: Lit, p: P3, n: P3): [number, number] {
  const q: P3 = [p[0] + n[0] * 0.12, p[1] + n[1] * 0.12, p[2] + n[2] * 0.12];
  let d = day, l = lamp;
  for (const s of sources) {
    const to: P3 = [s.at[0] - q[0], s.at[1] - q[1], s.at[2] - q[2]], far = Math.hypot(...to), falls = (to[0] * n[0] + to[1] * n[1] + to[2] * n[2]) / far;
    const face = s.into ? Math.max(0, -(to[0] * s.into[0] + to[1] * s.into[1] + to[2] * s.into[2]) / far) : 1;
    const share = ((Math.max(0, falls) * 0.8 + 0.2) * face * s.area) / (far * far + s.area); // a fifth comes by way of the walls
    if (share < 0.004) continue;
    const k = shaded(q, s.at, shades) ? 0.16 : 1;
    d += s.day * share * k; l += s.lamp * share * k;
  }
  // Corners gather shade.
  let open = 1;
  if (room) {
    if (walls.length < 9) for (const { x, z, ix, iz } of walls) { const gap = (p[0] - x) * ix + (p[2] - z) * iz; if (gap < 6 && Math.abs(n[0] * ix + n[2] * iz) < 0.5) open *= 1 - 0.3 * Math.exp(-Math.max(0, gap) / 1.1); }
    if (Math.abs(n[1]) < 0.5) { open *= 1 - 0.34 * Math.exp(-Math.max(0, p[1] - room.y[0]) / 0.9); if (!room.sky && !room.vault) open *= 1 - 0.28 * Math.exp(-Math.max(0, room.y[1] - p[1]) / 1.2); }
  }
  return [d * open, l * open];
}

/** All the steps of it. Give the kit that the building is in, for its parts. */
/** `now` is the story's date, and the map's first one if not given. */
export function* drawRooms(kit: CultureKit, { name, inside }: { name: string; inside: Inside }, now: When = START, seed = 1): Generator<void, RoomsDrawn> {
  const b = Raise.from(kit.id, kit.parts, common, seed), r = new Rooms(b);
  inside.build(r, now);
  const plan = planOf(r, b.parts), cloths = new Map<string, Cloth>(), shells = new Map<string, number[]>();
  /** The part of the building, and the change of the story, that what comes next belongs to. */
  let part = '', when: string | undefined, /** What it turns about. */ spin: Skin['spin'];
  yield;
  const of = (mat: Mat, list = cloths) => { const key = `${part}#${mat}#${when ?? ''}#${spin?.at ?? ''}`; let c = list.get(key); if (!c) list.set(key, (c = new Cloth(mat, part, when, spin))); return c; };
  const shellOf = () => { let l = shells.get(part); if (!l) shells.set(part, (l = [])); return l; };

  // ---------- Where the light comes from ----------
  const shades = plan.solid.map((s, i): Box => ({ ...s, ...(i < b.parts.length && { y: s.y }) }));
  const legs = new Set(b.parts.filter((p) => LEGS.test(p.shape)).map((p) => `${p.x},${p.z},${p.up}`));
  for (const s of shades) if (legs.has(`${s.x},${s.z},${s.y[0]}`)) s.y = [s.y[0] + (s.y[1] - s.y[0]) * (s.y[1] - s.y[0] > 3.4 ? 0.34 : 0.78), s.y[1]];
  const shapesOf = new Map(r.rooms.map((o) => [o, cornersOf(o)])), inRoom = (o: Room, [x, y, z]: P3) => y > o.y[0] - 0.6 && y < o.y[1] + (o.vault?.rise ?? 0) + 0.6 && holds(shapesOf.get(o)!, [x, z], 0.7);
  const lits = new Map<Room, Lit>();
  for (const room of r.rooms) {
    const c = cornersOf(room), mid: P3 = [c.reduce((s, p) => s + p[0], 0) / c.length, (room.y[0] + room.y[1]) / 2, c.reduce((s, p) => s + p[1], 0) / c.length], wide = Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, sources: Source[] = [];
    for (const h of [...r.windows, ...r.doors]) c.forEach((p, i) => {
      const k = h.y < room.y[1] && h.y + h.h > room.y[0] ? cut(h, p, c[(i + 1) % c.length]) : null;
      if (!k) return;
      const ox = -Math.sin(h.turn), oz = Math.cos(h.turn), at: P3 = [h.at[0] + ox * k.deep, h.y + h.h / 2, h.at[1] + oz * k.deep], way = Math.sign((mid[0] - at[0]) * ox + (mid[2] - at[2]) * oz) || 1, area = h.w * h.h;
      // A window lets in the whole sky, and an arch to a court much of it. Through a door between rooms comes a little of the next one's light.
      const open = h.out !== undefined, court = !open && r.rooms.some((o) => o.sky && o !== room && inRoom(o, [at[0] - ox * way * REACH, h.y + h.h / 2, at[2] - oz * way * REACH]));
      sources.push({ at, into: [ox * way, 0, oz * way], area: open ? area * 1.9 : court ? area * 1.3 : area * 0.7, day: open ? 1 : court ? 0.8 : 0.22, lamp: open || court ? 0 : 0.28 });
    });
    const day = sources.reduce((s, o) => s + o.area * o.day, 0) / wide;
    let fires = 0;
    for (const l of r.lights) if (inRoom(room, l.at as P3)) { sources.push({ at: l.at as P3, area: 9 * l.strength, day: 0, lamp: 1.25 }); fires += l.strength; }
    if (room.sky) sources.push({ at: [mid[0], room.y[1] + 30, mid[2]], into: [0, -1, 0], area: wide * 1.5, day: 0.6, lamp: 0 });
    lits.set(room, { room, sources, walls: wallsOf(c), shades: new Shades(shades.filter((s) => inRoom(room, [s.x, (s.y[0] + s.y[1]) / 2, s.z]))), day: room.sky ? 0.36 : 0.045 + Math.min(0.24, day * 0.5), lamp: 0.03 + Math.min(0.15, (fires * 5) / wide) });
  }
  const outside: Lit = { room: null, sources: [], shades: NO_SHADE, walls: [], day: 0.75, lamp: 0.05 };
  yield;

  // ---------- Walls, floors and ceilings ----------
  const corner = (c: Cloth, lit: Lit, p: P3, n: P3, tone: number, own: number) => { const [day, lamp] = lightAt(lit, p, n); c.at.push(...p); c.out.push(...n, 0); c.light.push(tone * 128, day * 128, lamp * 128, own); };
  /** A flat shape, its corners anticlockwise as seen from where it shows. */
  const flat = (mat: Mat, lit: Lit, shape: P3[], n: P3 | ((p: P3) => P3), tone: number, own = 128) => {
    const c = of(mat), from = c.at.length, shell = shellOf();
    for (let i = 1; i + 1 < shape.length; i++) for (const p of [shape[0], shape[i], shape[i + 1]]) corner(c, lit, p, typeof n === 'function' ? n(p) : n, tone, own);
    for (let i = from; i < c.at.length; i++) shell.push(c.at[i]);
  };
  let n = 0;
  for (const room of r.rooms) {
    const lit = lits.get(room)!, c = cornersOf(room), [lo, hi] = room.y, xs = c.map((p) => p[0]), zs = c.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    part = room.part ?? '';
    for (const top of [false, true]) {
      if (top && (room.sky || room.vault)) continue;
      const look = top ? room.ceiling : room.floor, y = top ? hi : lo, long = look.across ? z1 - z0 : x1 - x0, deep = look.across ? x1 - x0 : z1 - z0;
      const holes = plan.wells.filter((w) => Math.abs(w.y[top ? 0 : 1] - y) < 0.3);
      // One plain sheet close behind, as specks of light show through the joints of many small pieces.
      const all: [number, number][][] = room.plan ? (holes.length ? [] : [c.map(([x, z]): [number, number] => [x, z])]) : holes.reduce((l, w) => without(l, [w.x[0], w.z[0], w.x[1], w.z[1]]), [[x0, z0, x1, z1] as Rect]).map(([a, e, f, g]) => [[a, g], [f, g], [f, e], [a, e]]);
      for (const shape of all) flat(look.mat, lit, (top ? shape.reverse() : shape).map(([x, z]): P3 => [x, top ? y + 0.05 : y - 0.05, z]), [0, top ? -1 : 1, 0], (look.shade ?? 1) * 0.8);
      if (look.lay === 'diamonds') { // squares on their corners, cut off at the walls
        const d = look.size ?? 2, mats = look.mats ?? [look.mat];
        for (let i = 0; i <= (x1 - x0) / d + 1; i++) for (let j = 0; j <= ((z1 - z0) / d) * 2 + 2; j++) {
          const x = x0 + (i + (j % 2) / 2) * d, z = z0 + (j / 2) * d;
          let shape: [number, number][] = [[x, z + d / 2], [x + d / 2, z], [x, z - d / 2], [x - d / 2, z]];
          for (let k = 0; k < c.length && shape.length > 2; k++) shape = clip(shape, c[k], c[(k + 1) % c.length]);
          if (shape.length > 2) flat(mats[(i + j) % mats.length], lit, (top ? shape.reverse() : shape).map(([u, v]): P3 => [u, y, v]), [0, top ? -1 : 1, 0], (look.shade ?? 1) * (0.9 + 0.2 * chance(i * 31 + j, 9)));
          if (++n % 60 === 0) yield;
        }
        continue;
      }
      for (const [tile, tone, which] of tiles(long, deep, look, top ? 3 : 5)) {
        const at = ([a, b0, c0, d]: Rect): Rect => (look.across ? [x0 + b0, z0 + a, x0 + d, z0 + c0] : [x0 + a, z0 + b0, x0 + c0, z0 + d]);
        let list: Rect[] = [at(tile)];
        for (const w of holes) list = without(list, [w.x[0], w.z[0], w.x[1], w.z[1]]);
        for (const [a, e, f, g] of list) {
          let shape: [number, number][] = [[a, g], [f, g], [f, e], [a, e]];
          if (room.plan) for (let i = 0; i < c.length && shape.length > 2; i++) shape = clip(shape, c[i], c[(i + 1) % c.length]);
          if (shape.length < 3) continue;
          flat(which !== undefined && look.mats ? look.mats[which % look.mats.length] : look.mat, lit, (top ? shape.reverse() : shape).map(([x, z]): P3 => [x, y, z]), [0, top ? -1 : 1, 0], tone);
        }
        if (++n % 60 === 0) yield;
      }
    }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, round = c.length > 9 ? ([x, , z]: P3): P3 => { const d = Math.hypot(x - mx, z - mz) || 1; return [(mx - x) / d, 0, (mz - z) / d]; } : null;
    if (room.vault?.groins) {
      for (const { at, out, tone, wall } of groinPieces(room.vault.groins, (x1 - x0) / 2)) {
        const look = wall ? room.walls : room.ceiling, from = at.map(([x, y, z]): P3 => [mx + x, hi + y, mz + z]), faces = new Map(from.map((p, i) => [p, out[i]]));
        flat(look.mat, lit, from, (p) => faces.get(p)!, tone * (look.shade ?? 1));
        if (++n % 60 === 0) yield;
      }
    } else if (room.vault) { // in bands from where the walls end
      const { rise, along } = room.vault, form = plan.rooms.find((o) => o.id === room.id)!, bands = Math.max(along ? 10 : 5, Math.ceil((along ? Math.PI * Math.max(rise, along === 'x' ? (z1 - z0) / 2 : (x1 - x0) / 2) * 0.8 : Math.max(rise, (x1 - x0) / 2)) / (room.ceiling.size ?? 3.5))), own = room.ceiling.shade ?? 1;
      /** The way in from a point of the vault: down and to its middle. */
      const a = (x1 - x0) / 2, b0 = (z1 - z0) / 2, inwards = ([x, y, z]: P3): P3 => { const v: P3 = [along === 'x' ? 0 : (mx - x) / (a * a), (hi - y) / (rise * rise), along === 'z' ? 0 : (mz - z) / (b0 * b0)], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
      const up = (x: number, z: number): P3 => [x, ceilingAt(form, x, z), z];
      if (along) {
        const X = along === 'x', [s0, s1] = X ? [x0, x1] : [z0, z1], half = X ? b0 : a, mid = X ? mz : mx, lengths = Math.max(1, Math.round((s1 - s0) / (room.ceiling.size ?? 3.5))), at = (s: number, k: number) => { const o = mid - half * Math.cos((k / bands) * Math.PI); return X ? up(s, o) : up(o, s); };
        for (let i = 0; i < lengths; i++) for (let k = 0; k < bands; k++) { const sa = s0 + ((s1 - s0) * i) / lengths, sb = s0 + ((s1 - s0) * (i + 1)) / lengths, four = [at(sa, k), at(sb, k), at(sb, k + 1), at(sa, k + 1)]; flat(room.ceiling.mat, lit, X ? four : four.reverse(), inwards, own * (0.97 + 0.06 * chance(i, k + 3))); if (++n % 60 === 0) yield; }
        for (const end of [0, 1]) { // and the walls go up into it at both ends
          const s = end ? s1 : s0, n1: P3 = X ? [end ? -1 : 1, 0, 0] : [0, 0, end ? -1 : 1];
          for (let k = 0; k < bands; k++) { const p = at(s, k), q = at(s, k + 1), four: P3[] = [[p[0], hi, p[2]], [q[0], hi, q[2]], q, p]; flat(room.walls.mat, lit, X !== !!end ? four.reverse() : four, n1, room.walls.shade ?? 1); }
        }
      } else for (let i = 0; i < c.length; i++) for (let k = 0; k < bands; k++) {
        const p = c[i], q = c[(i + 1) % c.length], in0 = Math.cos((k / bands) * Math.PI / 2), in1 = Math.cos(((k + 1) / bands) * Math.PI / 2), at = ([x, z]: readonly [number, number], s: number) => up(mx + (x - mx) * s, mz + (z - mz) * s);
        flat(room.ceiling.mat, lit, k === bands - 1 ? [at(q, in0), at(p, in0), at(p, 0)] : [at(q, in0), at(p, in0), at(p, in1), at(q, in1)], inwards, own * (0.97 + 0.06 * chance(i, k + 3)));
        if (++n % 60 === 0) yield;
      }
    }
    for (let i = 0; i < c.length; i++) {
      const p = c[i], q = c[(i + 1) % c.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / long, uz = (q[1] - p[1]) / long, into: P3 = [uz, 0, -ux]; // the room is on its left
      const holes = [...r.doors, ...r.windows].flatMap((h): Rect[] => { const k = h.y < hi && h.y + h.h > lo ? cut(h, p, q) : null; return k ? [[k.from, h.y - lo, k.to, h.y + h.h - lo]] : []; });
      for (const [a, v0, f, v1] of holes.reduce((l, h) => without(l, h), [[0, 0, long, hi - lo] as Rect])) { const at = (u: number, v: number): P3 => [p[0] + ux * u - into[0] * 0.05, lo + v, p[1] + uz * u - into[2] * 0.05]; flat(room.walls.mat, lit, [at(f, v0), at(a, v0), at(a, v1), at(f, v1)], round ?? into, (room.walls.shade ?? 1) * 0.8); }
      for (const [tile, tone, which] of tiles(long, hi - lo, room.walls, i + 11)) {
        let list = [tile];
        for (const h of holes) list = without(list, h);
        for (const [a, v0, f, v1] of list) { const at = (u: number, v: number): P3 => [p[0] + ux * u, lo + v, p[1] + uz * u]; flat(which !== undefined && room.walls.mats ? room.walls.mats[which % room.walls.mats.length] : room.walls.mat, lit, [at(f, v0), at(a, v0), at(a, v1), at(f, v1)], round ?? into, tone); }
        if (++n % 60 === 0) yield;
      }
    }
  }

  // ---------- Holes ----------
  let last: Room | undefined;
  const roomOf = (p: P3) => (last && inRoom(last, p) ? last : (last = r.rooms.find((o) => inRoom(o, p)))), litAt = (p: P3): Lit => { const o = roomOf(p); return o ? lits.get(o)! : outside; };
  for (const h of [...r.doors, ...r.windows]) {
    const [a, e] = depthsOf(h, plan.rooms), c = Math.cos(h.turn), s = Math.sin(h.turn), at = (u: number, v: number, w: number): P3 => [h.at[0] + u * c - w * s, h.y + v, h.at[1] + u * s + w * c], half = h.w / 2, steps = Math.max(1, Math.ceil((e - a) / 1.2)), tone = h.shade ?? 1, foot = h.arch ? h.h - h.arch : h.h, inner = roomOf(at(0, Math.min(2, h.h / 2), a - 0.8));
    part = inner?.part ?? '';
    /** The round of its head, from the right to the left. */
    const N = h.arch ? 10 : 0, head = Array.from({ length: N + 1 }, (_, k): [number, number] => [half * Math.cos((k / (N || 1)) * Math.PI), foot + (h.arch ?? 0) * Math.sin((k / (N || 1)) * Math.PI)]);
    for (let k = 0; k < N; k++) { // the wall over it, on both sides
      const [u0, v0] = head[k], [u1, v1] = head[k + 1], over: [number, number][] = [[u0, v0], [u0, h.h], [u1, h.h], [u1, v1]], inside = inner ? lits.get(inner)! : outside, far = h.out !== undefined ? outside : litAt(at(0, h.h / 2, e + 0.8));
      flat(h.mat, far, over.map(([u, v]) => at(u, v, e)), [-s, 0, c], tone); flat(h.mat, inside, over.reverse().map(([u, v]) => at(u, v, a)), [s, 0, -c], tone);
    }
    for (let i = 0; i < steps; i++) {
      const w0 = a + ((e - a) * i) / steps, w1 = a + ((e - a) * (i + 1)) / steps;
      // What is in the wall gets the light of whichever side it is nearer to.
      const lit = (w: number): Lit => { const t = (w - a) / (e - a || 1), q = litAt(at(0, h.h / 2, t < 0.5 || h.out === undefined ? a - 0.8 : e)); return h.out !== undefined ? { ...q, shades: NO_SHADE, room: null, day: 0.35 + 0.55 * t, sources: q.sources.filter((o) => !o.into) } : { ...q, room: null }; }, l = lit((w0 + w1) / 2);
      flat(h.mat, l, [at(-half, 0, w1), at(-half, 0, w0), at(-half, foot, w0), at(-half, foot, w1)], [c, 0, s], tone);
      flat(h.mat, l, [at(half, 0, w0), at(half, 0, w1), at(half, foot, w1), at(half, foot, w0)], [-c, 0, -s], tone);
      flat(h.mat, l, [at(-half, 0, w1), at(half, 0, w1), at(half, 0, w0), at(-half, 0, w0)], [0, 1, 0], tone);
      if (!h.arch) flat(h.mat, l, [at(-half, h.h, w0), at(half, h.h, w0), at(half, h.h, w1), at(-half, h.h, w1)], [0, -1, 0], tone);
      for (let k = 0; k < N; k++) { const [u0, v0] = head[k], [u1, v1] = head[k + 1], m = ((k + 0.5) / N) * Math.PI; flat(h.mat, l, [at(u1, v1, w0), at(u0, v0, w0), at(u0, v0, w1), at(u1, v1, w1)], [-Math.cos(m) * c, -Math.sin(m), -Math.cos(m) * s], tone); }
    }
  }
  for (const w of r.wells) {
    part = roomOf([(w.x[0] + w.x[1]) / 2, w.y[1] + 1, (w.z[0] + w.z[1]) / 2])?.part ?? '';
    const at = (x: number, y: number, z: number): P3 => [x, y, z], [x0, x1] = w.x, [z0, z1] = w.z, [y0, y1] = w.y, l = litAt([(x0 + x1) / 2, y0 - 2, (z0 + z1) / 2]), t = w.shade ?? 0.9;
    flat(w.mat, l, [at(x0, y0, z1), at(x0, y0, z0), at(x0, y1, z0), at(x0, y1, z1)], [1, 0, 0], t); flat(w.mat, l, [at(x1, y0, z0), at(x1, y0, z1), at(x1, y1, z1), at(x1, y1, z0)], [-1, 0, 0], t);
    flat(w.mat, l, [at(x0, y0, z0), at(x1, y0, z0), at(x1, y1, z0), at(x0, y1, z0)], [0, 0, 1], t); flat(w.mat, l, [at(x1, y0, z1), at(x0, y0, z1), at(x0, y1, z1), at(x1, y1, z1)], [0, 0, -1], t);
  }
  yield;

  // ---------- Stairs, bars of windows, and all that stands in the rooms ----------
  const bar = (mat: Mat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, shade: number, frame?: { x: number; y: number; z: number; turn: number }, mostly?: Lit) => solid(mat, modelled((m) => m.box(x0, y0, z0, x1, y1, z1)).pos, null, shade, frame ?? { x: 0, y: 0, z: 0, turn: 0 }, mostly);
  /** A slab that rises from one end to the other, between `under` and `over` its slope. */
  const slope = (mat: Mat, x: Span, z: Span, [y0, y1]: Span, along: boolean, under: number, over: number, shade: number) => {
    const long = along ? x[1] - x[0] : z[1] - z[0], n = Math.max(1, Math.round(long / 5)), m = new Model();
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b, p = (t: number, side: 0 | 1, y: number): P3 => (along ? [x[0] + long * t, y, z[side]] : [x[side ? 0 : 1], y, z[0] + long * t]);
      m.quad(p(a, 1, ya + over), p(b, 1, yb + over), p(b, 0, yb + over), p(a, 0, ya + over)).quad(p(a, 0, ya + under), p(b, 0, yb + under), p(b, 1, yb + under), p(a, 1, ya + under)).quad(p(a, 1, ya + under), p(b, 1, yb + under), p(b, 1, yb + over), p(a, 1, ya + over)).quad(p(b, 0, yb + under), p(a, 0, ya + under), p(a, 0, ya + over), p(b, 0, yb + over));
      if (!i) m.quad(p(0, 0, ya + under), p(0, 1, ya + under), p(0, 1, ya + over), p(0, 0, ya + over));
      if (i === n - 1) m.quad(p(1, 1, yb + under), p(1, 0, yb + under), p(1, 0, yb + over), p(1, 1, yb + over));
    }
    solid(mat, m.pos, null, shade, { x: 0, y: 0, z: 0, turn: 0 });
  };
  const cache = new Map<string, [number, number]>();
  const solid = (mat: Mat, pos: ArrayLike<number>, shade: ArrayLike<number> | null, by: number, f: { x: number; y: number; z: number; turn: number }, mostly?: Lit, list = cloths, own = 128, sways = 0) => {
    const c = Math.cos(f.turn), s = Math.sin(f.turn), to = of(mat, list), glow = mat === 'glow' || mat.startsWith('glow|');
    for (let i = 0; i < pos.length; i += 9) {
      const p = [0, 3, 6].map((k): P3 => { const x = pos[i + k], z = pos[i + k + 2]; return [f.x + x * c - z * s, f.y + pos[i + k + 1], f.z + x * s + z * c]; }), [o, q, e] = p;
      const ux = q[0] - o[0], uy = q[1] - o[1], uz = q[2] - o[2], vx = e[0] - o[0], vy = e[1] - o[1], vz = e[2] - o[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, long = Math.hypot(nx, ny, nz);
      if (long < 1e-9) continue;
      const face: P3 = [nx / long, ny / long, nz / long];
      p.forEach((v, k) => {
        const tone = (shade?.[i / 3 + k] ?? 1) * by;
        let light: [number, number] = [1, 0];
        if (glow) light = [1 + sways * Math.max(0, pos[i + k * 3 + 1]), 0]; // what is over 1 moves, as flames do
        else {
          const key = `${Math.round(v[0] * 2)},${Math.round(v[1] * 2)},${Math.round(v[2] * 2)},${Math.round(face[0])},${Math.round(face[1])},${Math.round(face[2])}`;
          light = (!mostly && cache.get(key)) || lightAt(mostly ?? litAt(v), v, face);
          if (!mostly) cache.set(key, light);
        }
        to.at.push(...v); to.out.push(...face, 0); to.light.push(tone * 128, light[0] * 128, light[1] * 128, own);
      });
    }
  };
  for (const s of r.stairs) {
    if (s.unseen) continue;
    part = roomOf([(s.x[0] + s.x[1]) / 2, (s.y[0] + s.y[1]) / 2 + 1, (s.z[0] + s.z[1]) / 2])?.part ?? '';
    for (const { x0, x1, z0, z1, y0, y1 } of parapets(s)) slope(s.mat, [x0, x1], [z0, z1], [y0, y1], s.up[1] === 'x', -(s.thick ?? 0), RAIL, 1.04);
    if (s.smooth) { slope(s.mat, s.x, s.z, s.up[0] === '+' ? s.y : [s.y[1], s.y[0]], s.up[1] === 'x', -(s.thick ?? 1), 0, s.shade ?? 1); yield; continue; }
    const along = s.up[1] === 'x', [a, e] = along ? s.x : s.z, [c, d] = along ? s.z : s.x, run = e - a, rise = s.y[1] - s.y[0], steps = Math.max(2, Math.round(rise / 0.66)), plus = s.up[0] === '+';
    for (let i = 0; i < steps; i++) {
      const t0 = a + (run * (plus ? i : steps - 1 - i)) / steps, t1 = t0 + run / steps, y1 = s.y[0] + ((i + 1) * rise) / steps, y0 = s.thick === undefined ? s.y[0] : Math.max(s.y[0], y1 - s.thick), nose = plus ? [t0 - 0.09, t1] : [t0, t1 + 0.09], tone = (s.shade ?? 1) * (0.96 + 0.08 * chance(i, 4));
      const put = (p0: number, p1: number, q0: number, q1: number, lo: number, hi: number, k: number) => (along ? bar(s.mat, p0, lo, q0, p1, hi, q1, k) : bar(s.mat, q0, lo, p0, q1, hi, p1, k));
      put(t0, t1, c, d, y0, y1 - 0.12, tone * 0.82); put(nose[0], nose[1], c - 0.04, d + 0.04, y1 - 0.12, y1, tone * 1.08);
    }
    yield;
  }
  const panes = new Map<string, Cloth>(), PANE: Mat = 'whitestone';
  for (const w of r.windows) {
    part = roomOf([w.at[0] + Math.sin(w.turn) * 1.5, w.y + 1, w.at[1] - Math.cos(w.turn) * 1.5])?.part ?? '';
    const [nu, nv] = w.panes ?? [2, 2], f = { x: w.at[0], y: w.y, z: w.at[1], turn: w.turn }, z = w.out - 0.55, [a] = depthsOf(w, plan.rooms), lit = { ...litAt([w.at[0] + Math.sin(w.turn) * (0.8 - a), w.y + 1, w.at[1] - Math.cos(w.turn) * (0.8 - a)]), shades: NO_SHADE, room: null, day: 0.42 };
    const rim = 0.16;
    if (!w.bare) {
    bar('wood', -w.w / 2, 0, z, w.w / 2, rim, z + 0.2, 0.9, f, lit); bar('wood', -w.w / 2, w.h - rim, z, w.w / 2, w.h, z + 0.2, 0.9, f, lit); bar('wood', -w.w / 2, rim, z, -w.w / 2 + rim, w.h - rim, z + 0.2, 0.9, f, lit); bar('wood', w.w / 2 - rim, rim, z, w.w / 2, w.h - rim, z + 0.2, 0.9, f, lit);
    for (let i = 1; i < nu; i++) { const u = -w.w / 2 + (w.w * i) / nu; bar('wood', u - 0.06, rim, z + 0.03, u + 0.06, w.h - rim, z + 0.17, 0.95, f, lit); }
    for (let j = 1; j < nv; j++) { const v = (w.h * j) / nv, t = j * 2 === nv ? 0.1 : 0.05; bar('wood', -w.w / 2 + rim, v - t, z + 0.02, w.w / 2 - rim, v + t, z + 0.18, 0.95, f, lit); }
    }
    solid(PANE, modelled((m) => m.quad([w.w / 2, 0, z + 0.2], [-w.w / 2, 0, z + 0.2], [-w.w / 2, w.h, z + 0.2], [w.w / 2, w.h, z + 0.2])).pos, null, 1, f, { ...outside, day: 1, lamp: 0 }, panes);
    if (!w.bare) bar('wood', -w.w / 2 - 0.3, -0.16, a - 0.45, w.w / 2 + 0.3, 0, a + 0.3, 1, f); // the sill
  }
  for (const h of [...r.doors, ...r.windows]) if (h.trim) for (const { corners, y, part: own } of plan.rooms) if (h.y < y[1] && h.y + h.h > y[0]) corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length], k = cut(h, p, q), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!k) return;
    part = own;
    const f = { x: p[0], y: h.y, z: p[1], turn: Math.atan2(q[1] - p[1], q[0] - p[0]) }, foot = h.y - y[0] > 0.5 ? -0.4 : 0; // the room is on its left, towards -z
    for (const [u0, u1] of [[k.from - 0.42, k.from], [k.to, k.to + 0.42]]) if (u0 > 0 && u1 < long) bar(h.trim!, u0, foot, -0.13, u1, h.h - (h.arch ?? 0), 0.05, 0.98, f);
    if (!h.arch) bar(h.trim!, Math.max(0, k.from - 0.55), h.h, -0.17, Math.min(long, k.to + 0.55), h.h + 0.5, 0.05, 1.04, f);
  });
  const shapes = new Map<string, { pos: number[]; shade: number[]; size: readonly [number, number, number] }>();
  const shapeOf = (name: string) => { let o = shapes.get(name); if (!o) { const form = formOf(name), m = modelled(form.fine); shapes.set(name, (o = { pos: setApart(m.pos, alike(m.shade)), shade: m.shade, size: form.size })); } return o; };
  const stretched = (name: string, w: number, h: number, d: number) => { const o = shapeOf(name), k = [w / o.size[0], h / o.size[1], d / o.size[2]]; return { pos: o.pos.map((v, i) => v * k[i % 3]), shade: o.shade }; };
  for (const [i, p] of b.parts.entries()) {
    if (!p.shape.includes(':')) throw new Error(`${p.shape} can't be used in a room: take a part from a kit`);
    const o = stretched(p.shape, p.w, p.h, p.d);
    part = roomOf([p.x, p.up + Math.min(1, p.h / 2), p.z])?.part ?? ''; when = p.when; spin = p.turns ? { at: [p.x, p.up, p.z], seconds: p.turns } : undefined;
    solid(p.mat, o.pos, o.shade, p.shade, { x: p.x, y: p.up, z: p.z, turn: p.turn }, undefined, cloths, Math.floor(chance(i, 77) * 255), p.shape.includes('flame') ? Math.min(1, p.h / 3) / p.h : 0);
    yield;
  }
  when = spin = undefined;

  // ---------- Doors to the open air ----------
  const gates: Gate[] = [], full = (name: string): string => (name.includes(':') ? name : `${name in kit.parts ? kit.id : 'common'}:${name}`);
  for (const d of r.doors) {
    const c = Math.cos(d.turn), s = Math.sin(d.turn), sunny: Lit = { ...outside };
    if (d.out === undefined) continue;
    part = roomOf([d.at[0] + Math.sin(d.turn) * 1.5, d.y + 2, d.at[1] - Math.cos(d.turn) * 1.5])?.part ?? '';
    const leaf = new Map<string, Cloth>(), marks = new Map<string, Cloth>(), hang = d.leaf?.out ?? 0, hinge: P3 = [d.at[0] - (d.w / 2) * c - hang * s, d.y, d.at[1] - (d.w / 2) * s + hang * c];
    const two = !!d.leaf?.twin, other = new Map<string, Cloth>(), sill: Lit = { ...sunny, day: 0.6, lamp: 0.2 };
    if (d.leaf) {
      const { part, mat, shade = 1, size } = d.leaf, own = shapeOf(full(part)).size, w = size?.[0] ?? own[0], h = size?.[1] ?? own[1], o = stretched(full(part), w, h, own[2]);
      /** A point on the door: along it, and out from `at`. */
      const spot = (x: number, out: number) => ({ x: d.at[0] + x * c - out * s, z: d.at[1] + x * s + out * c });
      for (const [mid, cloth, signs] of two ? [[-d.w / 4, leaf, d.leaf.on], [d.w / 4, other, d.leaf.twin]] as const : [[0, leaf, d.leaf.on]] as const) {
        solid(mat, o.pos, o.shade, shade, { ...spot(mid, hang), y: d.y, turn: d.turn }, sill, cloth);
        for (const q of signs ?? []) { const it = shapeOf(full(q.part)); solid(q.mat, it.pos, it.shade, q.shade ?? 1, { ...spot(mid + (q.x ?? 0), q.out), y: d.y + q.y, turn: d.turn }, sill, cloth); }
      }
      const on: Placed = { shape: full(part) as Placed['shape'], mat, use: Use.Wall, order: 0, ...spot(0, hang), up: d.y, turn: d.turn, w, h, d: own[2], shade, seen: 0, seed: 0 };
      for (const p of d.leaf.mark ? scrawl([on]).slice(1) : []) { const o = stretched(p.shape, p.w, p.h, p.d); solid(p.mat, o.pos, o.shade, p.shade, { x: p.x, y: p.up, z: p.z, turn: p.turn }, sill, marks); }
    }
    const far: P3 = [d.at[0] + (d.w / 2) * c - hang * s, d.y, d.at[1] + (d.w / 2) * s + hang * c];
    gates.push({ leaf: [...[...leaf.values()].map((o) => o.skin(hinge)), ...[...marks.values()].map((o) => ({ ...o.skin(hinge), when: d.leaf?.mark }))], hinge, ...(two && { twin: { leaf: [...other.values()].map((o) => o.skin(far)), hinge: far } }), part, ...(d.stands && { stands: d.stands }), turn: d.turn, at: [d.at[0] - d.out * s, d.y, d.at[1] + d.out * c], w: d.w, h: d.h });
  }
  const people = peopled(r.figures, plan, (p, n) => { const o = roomOf(p); return o ? lightAt(lits.get(o)!, p, n) : null; });
  return { name, people, skins: [...cloths.values()].map((c) => c.skin()), gates, plan, panes: [...panes.values()].map((c) => c.skin()), shells: [...shells].map(([p, at]) => ({ part: p, at: Float32Array.from(at) })), spell: spell(inside, now) };
}

/** What the map tells of a building with rooms before anybody is near: its name, its doors on the ground, and the rooms on its list. */
export function wayInto(kit: CultureKit, { id, name, place, inside }: Building & { inside: Inside }, now: When = START): WayIn | null {
  if (!place) return null;
  const r = new Rooms(Raise.from(kit.id, kit.parts, common, 1));
  inside.build(r, now);
  // A keep may have its one door high up, at the head of a stair. Otherwise high ones only lead to balconies.
  const outer = r.doors.filter((d) => d.out !== undefined), low = outer.filter((d) => d.y <= HIGH_SILL), sill = Math.min(...outer.map((d) => d.y));
  const fronts = (low.length ? low : outer.filter((d) => d.y === sill)).map((d): Front => ({ at: [d.at[0] - Math.sin(d.turn) * d.out!, d.y, d.at[1] + Math.cos(d.turn) * d.out!], turn: d.turn, h: d.h }));
  return { id, name, place, rooms: r.rooms.filter((o) => o.spot).map((o) => o.name), fronts };
}

/** The building with this id that has an inside, and its kit. */
export function insideOf(id: string, kits: readonly CultureKit[]): { kit: CultureKit; building: Building & { inside: Inside } } | undefined {
  for (const kit of kits) for (const building of kit.buildings) if (building.id === id && building.inside) return { kit, building: building as Building & { inside: Inside } };
  return undefined;
}
export { kitOf };
export type { Span };
