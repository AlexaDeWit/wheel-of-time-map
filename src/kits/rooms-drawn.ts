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
import { chance } from './model';
import { inBox, Rooms, type Box, type Door, type Finish, type Inside, type Plan, type Room, type Span, type Window } from './rooms';
import { Use } from '../layers/settlements/basics';
import { scrawl } from './scrawl';
import { formOf, modelled } from './shapes';

/** Triangles of one material. Three numbers a corner, in feet; four, -127 to 127, for the way it faces; and four, 0 to 255: its
 *  brightness, the day and the lamplight on it, each at 128 for 1, and a number of its own. Of what glows, the day says instead how far
 *  it sways: 128 for not at all. */
export interface Skin { mat: Mat; /** The change in story/changes.ts that it is there for, if not always. */ when?: string; /** It turns about this point, once in so many seconds, and its corners count from there. */ spin?: { at: readonly [number, number, number]; seconds: number }; at: Float32Array<ArrayBuffer>; out: Int8Array<ArrayBuffer>; light: Uint8Array<ArrayBuffer> }
/** A door to the open air. Its leaf is drawn round the middle of its hinge, and swings inwards about it. */
export interface Gate { leaf: Skin[]; hinge: [x: number, y: number, z: number]; /** The way out, as for Raise.from. */ turn: number; /** The middle of its sill, where the outside ends. */ at: [x: number, y: number, z: number]; w: number; h: number }
export interface RoomsDrawn {
  /** The building's name. */
  name: string;
  skins: Skin[]; gates: Gate[]; plan: Plan;
  /** Daylight in the windows, for an eye outside that sees them through an open door. From inside one sees the world there. */
  panes: Skin;
  /** All walls, floors and ceilings, for the trick that keeps the world out: see layers/rooms. */
  shell: Float32Array<ArrayBuffer>;
}

/** Feet on each side of a hole within which a wall is cut by it, and the side of a tile for the light to lie on. */
const REACH = 3.2, TILE = 2.5;
type P3 = [number, number, number];
type Rect = [u0: number, v0: number, u1: number, v1: number];

/** What is in the way of light, in which room, and how bright it gets. */
interface Source { at: P3; /** For a window: the way its light goes, and its size. */ into?: P3; area: number; day: number; lamp: number }
interface Lit { room: Room | null; sources: Source[]; shades: Box[]; /** Light from all round. */ day: number; lamp: number }

class Cloth {
  at: number[] = []; out: number[] = []; light: number[] = [];
  skin(mat: Mat, from?: P3): Skin { return { mat, at: Float32Array.from(this.at, (v, i) => v - (from?.[i % 3] ?? 0)), out: Int8Array.from(this.out, (v) => Math.round(v * 127)), light: Uint8Array.from(this.light, (v) => Math.min(255, Math.max(0, Math.round(v)))) }; }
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
function tiles(w: number, h: number, { lay = 'smooth', size, shade = 1 }: Finish, seed: number): [Rect, number][] {
  const out: [Rect, number][] = [], high = lay === 'boards' ? size ?? 0.85 : lay === 'slabs' ? size ?? 2.4 : lay === 'blocks' ? size ?? 1.15 : size ?? TILE, rows = Math.max(1, Math.round(h / high));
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

/** Furniture that one walks over or that hangs: no wall to anybody. */
const SOFT = /(rug|curtain|flame|lamplight|cloth|bedding|sleeping)/;
/** Things on legs, which light passes under. */
const LEGS = /(table|bench|stool|chair|settle|stand|bed)/;

function planOf(r: Rooms, parts: readonly Placed[]): Plan {
  const rooms = r.rooms.map((o) => ({ id: o.id, name: o.name, corners: cornersOf(o), y: o.y })), plan: Plan = { rooms, ways: [], stairs: r.stairs, wells: r.wells, solid: [] };
  for (const d of r.doors) {
    const [from, to] = depthsOf(d, rooms);
    // It goes on a little into the rooms, and to the foot of the steps outside.
    const a = from - 0.6, b = d.out === undefined ? to + 0.6 : d.out + 4.5, m = (a + b) / 2;
    plan.ways.push({ x: d.at[0] - Math.sin(d.turn) * m, z: d.at[1] + Math.cos(d.turn) * m, turn: d.turn, w: d.w, d: b - a, y: [d.y, d.y + d.h], ...(d.out !== undefined && { out: true }) });
  }
  for (const p of parts) {
    if (SOFT.test(p.shape) || p.h < 1) continue;
    const room = rooms.find((o) => p.up >= o.y[0] - 0.5 && p.up < o.y[1] && p.x > Math.min(...o.corners.map((c) => c[0])) - 2 && p.x < Math.max(...o.corners.map((c) => c[0])) + 2 && p.z > Math.min(...o.corners.map((c) => c[1])) - 2 && p.z < Math.max(...o.corners.map((c) => c[1])) + 2);
    if (!room || p.up > room.y[0] + 5) continue;
    plan.solid.push({ x: p.x, z: p.z, turn: p.turn, w: p.w, d: p.d, y: [p.up, p.up + p.h], ...(p.when && { when: p.when }) });
  }
  return plan;
}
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

/** Does anything between two points throw a shade? */
function shaded(a: P3, b: P3, boxes: readonly Box[]): boolean {
  for (const o of boxes) {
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
/** Day and lamplight at a point of a surface that faces `n`. */
function lightAt({ room, sources, shades, day, lamp }: Lit, p: P3, n: P3): [number, number] {
  const q: P3 = [p[0] + n[0] * 0.12, p[1] + n[1] * 0.12, p[2] + n[2] * 0.12], near = shades.filter((o) => { const [u, v] = inBox(o, q[0], q[2]); return !(Math.abs(u) < o.w / 2 && Math.abs(v) < o.d / 2 && q[1] > o.y[0] && q[1] < o.y[1]); }); // not by the box it is part of
  let d = day, l = lamp;
  for (const s of sources) {
    const to: P3 = [s.at[0] - q[0], s.at[1] - q[1], s.at[2] - q[2]], far = Math.hypot(...to), falls = (to[0] * n[0] + to[1] * n[1] + to[2] * n[2]) / far;
    const face = s.into ? Math.max(0, -(to[0] * s.into[0] + to[1] * s.into[1] + to[2] * s.into[2]) / far) : 1;
    const share = ((Math.max(0, falls) * 0.8 + 0.2) * face * s.area) / (far * far + s.area); // a fifth comes by way of the walls
    if (share < 0.004) continue;
    const k = shaded(q, s.at, near) ? 0.16 : 1;
    d += s.day * share * k; l += s.lamp * share * k;
  }
  // Corners gather shade.
  let open = 1;
  if (room) {
    const c = cornersOf(room), shut = (gap: number, facing: number) => { if (facing > -0.5) open *= 1 - 0.3 * Math.exp(-Math.max(0, gap) / 1.1); };
    c.forEach(([ax, az], i) => { const [bx, bz] = c[(i + 1) % c.length], long = Math.hypot(bx - ax, bz - az) || 1, ix = (bz - az) / long, iz = -(bx - ax) / long; shut((p[0] - ax) * ix + (p[2] - az) * iz, -Math.abs(n[0] * ix + n[2] * iz)); });
    if (Math.abs(n[1]) < 0.5) { open *= 1 - 0.34 * Math.exp(-Math.max(0, p[1] - room.y[0]) / 0.9); open *= 1 - 0.28 * Math.exp(-Math.max(0, room.y[1] - p[1]) / 1.2); }
  }
  return [d * open, l * open];
}

/** All the steps of it. Give the kit that the building is in, for its parts. */
export function* drawRooms(kit: CultureKit, { name, inside }: { name: string; inside: Inside }, seed = 1): Generator<void, RoomsDrawn> {
  const b = Raise.from(kit.id, kit.parts, common, seed), r = new Rooms(b);
  inside.build(r);
  const plan = planOf(r, b.parts), cloths = new Map<Mat, Cloth>(), shell: number[] = [];
  yield;
  const of = (mat: Mat, list = cloths) => { let c = list.get(mat); if (!c) list.set(mat, (c = new Cloth())); return c; };

  // ---------- Where the light comes from ----------
  const shades = plan.solid.filter((s) => !s.when).map((s, i): Box => ({ ...s, ...(i < b.parts.length && { y: s.y }) }));
  const legs = new Set(b.parts.filter((p) => LEGS.test(p.shape)).map((p) => `${p.x},${p.z},${p.up}`));
  for (const s of shades) if (legs.has(`${s.x},${s.z},${s.y[0]}`)) s.y = [s.y[0] + (s.y[1] - s.y[0]) * (s.y[1] - s.y[0] > 3.4 ? 0.34 : 0.78), s.y[1]];
  const inRoom = (o: Room, [x, y, z]: P3) => { const c = cornersOf(o); return y > o.y[0] - 0.6 && y < o.y[1] + 0.6 && c.every(([ax, az], i) => { const [bx, bz] = c[(i + 1) % c.length]; return ((bz - az) * (x - ax) - (bx - ax) * (z - az)) / Math.hypot(bx - ax, bz - az) > -0.7; }); };
  const lits = new Map<Room, Lit>();
  for (const room of r.rooms) {
    const c = cornersOf(room), mid: P3 = [c.reduce((s, p) => s + p[0], 0) / c.length, (room.y[0] + room.y[1]) / 2, c.reduce((s, p) => s + p[1], 0) / c.length], wide = Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, sources: Source[] = [];
    for (const h of [...r.windows, ...r.doors]) c.forEach((p, i) => {
      const k = h.y < room.y[1] && h.y + h.h > room.y[0] ? cut(h, p, c[(i + 1) % c.length]) : null;
      if (!k) return;
      const ox = -Math.sin(h.turn), oz = Math.cos(h.turn), at: P3 = [h.at[0] + ox * k.deep, h.y + h.h / 2, h.at[1] + oz * k.deep], way = Math.sign((mid[0] - at[0]) * ox + (mid[2] - at[2]) * oz) || 1, area = h.w * h.h;
      // A window lets in the whole sky. Through a door between rooms comes a little of the next one's light.
      sources.push({ at, into: [ox * way, 0, oz * way], area: h.out === undefined ? area * 0.7 : area * 1.9, day: h.out === undefined ? 0.22 : 1, lamp: h.out === undefined ? 0.28 : 0 });
    });
    const day = sources.reduce((s, o) => s + o.area * o.day, 0) / wide;
    let fires = 0;
    for (const l of r.lights) if (inRoom(room, l.at as P3)) { sources.push({ at: l.at as P3, area: 9 * l.strength, day: 0, lamp: 1.25 }); fires += l.strength; }
    lits.set(room, { room, sources, shades: shades.filter((s) => inRoom(room, [s.x, (s.y[0] + s.y[1]) / 2, s.z])), day: 0.045 + Math.min(0.24, day * 0.5), lamp: 0.03 + Math.min(0.15, (fires * 5) / wide) });
  }
  const outside: Lit = { room: null, sources: [], shades: [], day: 0.75, lamp: 0.05 };
  yield;

  // ---------- Walls, floors and ceilings ----------
  const corner = (c: Cloth, lit: Lit, p: P3, n: P3, tone: number, own: number) => { const [day, lamp] = lightAt(lit, p, n); c.at.push(...p); c.out.push(...n, 0); c.light.push(tone * 128, day * 128, lamp * 128, own); };
  /** A flat shape, its corners anticlockwise as seen from where it shows. */
  const flat = (mat: Mat, lit: Lit, shape: P3[], n: P3, tone: number, own = 128) => {
    const c = of(mat), from = c.at.length;
    for (let i = 1; i + 1 < shape.length; i++) for (const p of [shape[0], shape[i], shape[i + 1]]) corner(c, lit, p, n, tone, own);
    for (let i = from; i < c.at.length; i++) shell.push(c.at[i]);
  };
  let n = 0;
  for (const room of r.rooms) {
    const lit = lits.get(room)!, c = cornersOf(room), [lo, hi] = room.y, xs = c.map((p) => p[0]), zs = c.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (const top of [false, true]) {
      const look = top ? room.ceiling : room.floor, y = top ? hi : lo, long = look.across ? z1 - z0 : x1 - x0, deep = look.across ? x1 - x0 : z1 - z0;
      const holes = plan.wells.filter((w) => Math.abs(w.y[top ? 0 : 1] - y) < 0.3);
      for (const [tile, tone] of tiles(long, deep, look, top ? 3 : 5)) {
        const at = ([a, b0, c0, d]: Rect): Rect => (look.across ? [x0 + b0, z0 + a, x0 + d, z0 + c0] : [x0 + a, z0 + b0, x0 + c0, z0 + d]);
        let list: Rect[] = [at(tile)];
        for (const w of holes) list = without(list, [w.x[0], w.z[0], w.x[1], w.z[1]]);
        for (const [a, e, f, g] of list) {
          let shape: [number, number][] = [[a, g], [f, g], [f, e], [a, e]];
          if (room.plan) for (let i = 0; i < c.length && shape.length > 2; i++) shape = clip(shape, c[i], c[(i + 1) % c.length]);
          if (shape.length < 3) continue;
          flat(look.mat, lit, (top ? shape.reverse() : shape).map(([x, z]): P3 => [x, y, z]), [0, top ? -1 : 1, 0], tone);
        }
        if (++n % 60 === 0) yield;
      }
    }
    for (let i = 0; i < c.length; i++) {
      const p = c[i], q = c[(i + 1) % c.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / long, uz = (q[1] - p[1]) / long, into: P3 = [uz, 0, -ux]; // the room is on its left
      const holes = [...r.doors, ...r.windows].flatMap((h): Rect[] => { const k = h.y < hi && h.y + h.h > lo ? cut(h, p, q) : null; return k ? [[k.from, h.y - lo, k.to, h.y + h.h - lo]] : []; });
      for (const [tile, tone] of tiles(long, hi - lo, room.walls, i + 11)) {
        let list = [tile];
        for (const h of holes) list = without(list, h);
        for (const [a, v0, f, v1] of list) { const at = (u: number, v: number): P3 => [p[0] + ux * u, lo + v, p[1] + uz * u]; flat(room.walls.mat, lit, [at(f, v0), at(a, v0), at(a, v1), at(f, v1)], into, tone); }
        if (++n % 60 === 0) yield;
      }
    }
  }

  // ---------- Holes ----------
  const roomOf = (p: P3) => r.rooms.find((o) => inRoom(o, p)), litAt = (p: P3): Lit => { const o = roomOf(p); return o ? lits.get(o)! : outside; };
  for (const h of [...r.doors, ...r.windows]) {
    const [a, e] = depthsOf(h, plan.rooms), c = Math.cos(h.turn), s = Math.sin(h.turn), at = (u: number, v: number, w: number): P3 => [h.at[0] + u * c - w * s, h.y + v, h.at[1] + u * s + w * c], half = h.w / 2, steps = Math.max(1, Math.ceil((e - a) / 1.2)), tone = h.shade ?? 1;
    for (let i = 0; i < steps; i++) {
      const w0 = a + ((e - a) * i) / steps, w1 = a + ((e - a) * (i + 1)) / steps;
      // What is in the wall gets the light of whichever side it is nearer to.
      const lit = (w: number): Lit => { const t = (w - a) / (e - a || 1), q = litAt(at(0, h.h / 2, t < 0.5 || h.out === undefined ? a - 0.8 : e)); return h.out !== undefined ? { ...q, shades: [], room: null, day: 0.35 + 0.55 * t, sources: q.sources.filter((o) => !o.into) } : { ...q, room: null }; }, l = lit((w0 + w1) / 2);
      flat(h.mat, l, [at(-half, 0, w1), at(-half, 0, w0), at(-half, h.h, w0), at(-half, h.h, w1)], [c, 0, s], tone);
      flat(h.mat, l, [at(half, 0, w0), at(half, 0, w1), at(half, h.h, w1), at(half, h.h, w0)], [-c, 0, -s], tone);
      flat(h.mat, l, [at(-half, 0, w1), at(half, 0, w1), at(half, 0, w0), at(-half, 0, w0)], [0, 1, 0], tone);
      flat(h.mat, l, [at(-half, h.h, w0), at(half, h.h, w0), at(half, h.h, w1), at(-half, h.h, w1)], [0, -1, 0], tone);
    }
  }
  for (const w of r.wells) {
    const at = (x: number, y: number, z: number): P3 => [x, y, z], [x0, x1] = w.x, [z0, z1] = w.z, [y0, y1] = w.y, l = litAt([(x0 + x1) / 2, y0 - 2, (z0 + z1) / 2]), t = w.shade ?? 0.9;
    flat(w.mat, l, [at(x0, y0, z1), at(x0, y0, z0), at(x0, y1, z0), at(x0, y1, z1)], [1, 0, 0], t); flat(w.mat, l, [at(x1, y0, z0), at(x1, y0, z1), at(x1, y1, z1), at(x1, y1, z0)], [-1, 0, 0], t);
    flat(w.mat, l, [at(x0, y0, z0), at(x1, y0, z0), at(x1, y1, z0), at(x0, y1, z0)], [0, 0, 1], t); flat(w.mat, l, [at(x1, y0, z1), at(x0, y0, z1), at(x0, y1, z1), at(x1, y1, z1)], [0, 0, -1], t);
  }
  yield;

  // ---------- Stairs, bars of windows, and all that stands in the rooms ----------
  const bar = (mat: Mat, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, shade: number, frame?: { x: number; y: number; z: number; turn: number }, mostly?: Lit) => solid(mat, modelled((m) => m.box(x0, y0, z0, x1, y1, z1)).pos, null, shade, frame ?? { x: 0, y: 0, z: 0, turn: 0 }, mostly);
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
    const along = s.up[1] === 'x', [a, e] = along ? s.x : s.z, [c, d] = along ? s.z : s.x, run = e - a, rise = s.y[1] - s.y[0], steps = Math.max(2, Math.round(rise / 0.66)), plus = s.up[0] === '+';
    for (let i = 0; i < steps; i++) {
      const t0 = a + (run * (plus ? i : steps - 1 - i)) / steps, t1 = t0 + run / steps, y1 = s.y[0] + ((i + 1) * rise) / steps, y0 = s.thick === undefined ? s.y[0] : Math.max(s.y[0], y1 - s.thick), nose = plus ? [t0 - 0.09, t1] : [t0, t1 + 0.09], tone = (s.shade ?? 1) * (0.96 + 0.08 * chance(i, 4));
      const put = (p0: number, p1: number, q0: number, q1: number, lo: number, hi: number, k: number) => (along ? bar(s.mat, p0, lo, q0, p1, hi, q1, k) : bar(s.mat, q0, lo, p0, q1, hi, p1, k));
      put(t0, t1, c, d, y0, y1 - 0.12, tone * 0.82); put(nose[0], nose[1], c - 0.04, d + 0.04, y1 - 0.12, y1, tone * 1.08);
    }
    yield;
  }
  const panes = new Map<Mat, Cloth>(), PANE: Mat = 'whitestone';
  for (const w of r.windows) {
    const [nu, nv] = w.panes ?? [2, 2], f = { x: w.at[0], y: w.y, z: w.at[1], turn: w.turn }, z = w.out - 0.55, [a] = depthsOf(w, plan.rooms), lit = { ...litAt([w.at[0] + Math.sin(w.turn) * (0.8 - a), w.y + 1, w.at[1] - Math.cos(w.turn) * (0.8 - a)]), shades: [], room: null, day: 0.42 };
    const rim = 0.16;
    bar('wood', -w.w / 2, 0, z, w.w / 2, rim, z + 0.2, 0.9, f, lit); bar('wood', -w.w / 2, w.h - rim, z, w.w / 2, w.h, z + 0.2, 0.9, f, lit); bar('wood', -w.w / 2, rim, z, -w.w / 2 + rim, w.h - rim, z + 0.2, 0.9, f, lit); bar('wood', w.w / 2 - rim, rim, z, w.w / 2, w.h - rim, z + 0.2, 0.9, f, lit);
    for (let i = 1; i < nu; i++) { const u = -w.w / 2 + (w.w * i) / nu; bar('wood', u - 0.06, rim, z + 0.03, u + 0.06, w.h - rim, z + 0.17, 0.95, f, lit); }
    for (let j = 1; j < nv; j++) { const v = (w.h * j) / nv, t = j * 2 === nv ? 0.1 : 0.05; bar('wood', -w.w / 2 + rim, v - t, z + 0.02, w.w / 2 - rim, v + t, z + 0.18, 0.95, f, lit); }
    solid(PANE, modelled((m) => m.quad([w.w / 2, 0, z + 0.2], [-w.w / 2, 0, z + 0.2], [-w.w / 2, w.h, z + 0.2], [w.w / 2, w.h, z + 0.2])).pos, null, 1, f, { room: null, sources: [], shades: [], day: 1, lamp: 0 }, panes);
    bar('wood', -w.w / 2 - 0.3, -0.16, a - 0.45, w.w / 2 + 0.3, 0, a + 0.3, 1, f); // the sill
  }
  for (const h of [...r.doors, ...r.windows]) if (h.trim) for (const { corners, y } of plan.rooms) if (h.y < y[1] && h.y + h.h > y[0]) corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length], k = cut(h, p, q), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!k) return;
    const f = { x: p[0], y: h.y, z: p[1], turn: Math.atan2(q[1] - p[1], q[0] - p[0]) }, foot = h.y - y[0] > 0.5 ? -0.4 : 0; // the room is on its left, towards -z
    for (const [u0, u1] of [[k.from - 0.42, k.from], [k.to, k.to + 0.42]]) if (u0 > 0 && u1 < long) bar(h.trim!, u0, foot, -0.13, u1, h.h, 0.05, 0.98, f);
    bar(h.trim!, Math.max(0, k.from - 0.55), h.h, -0.17, Math.min(long, k.to + 0.55), h.h + 0.5, 0.05, 1.04, f);
  });
  const shapes = new Map<string, { pos: number[]; shade: number[]; size: readonly [number, number, number] }>();
  const shapeOf = (name: string) => { let o = shapes.get(name); if (!o) { const form = formOf(name), m = modelled(form.fine); shapes.set(name, (o = { pos: setApart(m.pos, alike(m.shade)), shade: m.shade, size: form.size })); } return o; };
  const stretched = (name: string, w: number, h: number, d: number) => { const o = shapeOf(name), k = [w / o.size[0], h / o.size[1], d / o.size[2]]; return { pos: o.pos.map((v, i) => v * k[i % 3]), shade: o.shade }; };
  /** What is there for a while only, or turns, has skins of its own. */
  const apart = new Map<string, { when?: string; spin?: Skin['spin']; list: Map<Mat, Cloth> }>();
  const listOf = ({ when, turns, x, up, z }: Placed) => { if (!when && !turns) return cloths; const key = `${when} ${turns ? `${x},${up},${z}` : ''}`; let o = apart.get(key); if (!o) apart.set(key, (o = { when, ...(turns && { spin: { at: [x, up, z], seconds: turns } }), list: new Map() })); return o.list; };
  for (const [i, p] of b.parts.entries()) {
    if (!p.shape.includes(':')) throw new Error(`${p.shape} can't be used in a room: take a part from a kit`);
    const o = stretched(p.shape, p.w, p.h, p.d);
    solid(p.mat, o.pos, o.shade, p.shade, { x: p.x, y: p.up, z: p.z, turn: p.turn }, undefined, listOf(p), Math.floor(chance(i, 77) * 255), p.shape.includes('flame') ? Math.min(1, p.h / 3) / p.h : 0);
    yield;
  }

  // ---------- Doors to the open air ----------
  const gates: Gate[] = [], full = (name: string): string => (name.includes(':') ? name : `${name in kit.parts ? kit.id : 'common'}:${name}`);
  for (const d of r.doors) {
    const c = Math.cos(d.turn), s = Math.sin(d.turn), sunny: Lit = { ...outside };
    if (d.out === undefined) continue;
    const leaf = new Map<Mat, Cloth>(), marks = new Map<Mat, Cloth>(), hang = d.leaf?.out ?? 0, hinge: P3 = [d.at[0] - (d.w / 2) * c - hang * s, d.y, d.at[1] - (d.w / 2) * s + hang * c];
    if (d.leaf) { const { part, mat, shade = 1, size } = d.leaf, own = shapeOf(full(part)).size, o = stretched(full(part), size?.[0] ?? own[0], size?.[1] ?? own[1], own[2]); solid(mat, o.pos, o.shade, shade, { x: d.at[0] - hang * s, y: d.y, z: d.at[1] + hang * c, turn: d.turn }, { ...sunny, day: 0.6, lamp: 0.2 }, leaf);
      const on: Placed = { shape: full(part) as Placed['shape'], mat, use: Use.Wall, order: 0, x: d.at[0] - hang * s, z: d.at[1] + hang * c, up: d.y, turn: d.turn, w: size?.[0] ?? own[0], h: size?.[1] ?? own[1], d: own[2], shade, seen: 0, seed: 0 };
      for (const p of d.leaf.mark ? scrawl([on]).slice(1) : []) { const o = stretched(p.shape, p.w, p.h, p.d); solid(p.mat, o.pos, o.shade, p.shade, { x: p.x, y: p.up, z: p.z, turn: p.turn }, { ...sunny, day: 0.6, lamp: 0.2 }, marks); }
    }
    gates.push({ leaf: [...[...leaf].map(([mat, o]) => o.skin(mat, hinge)), ...[...marks].map(([mat, o]) => ({ ...o.skin(mat, hinge), when: d.leaf?.mark }))], hinge, turn: d.turn, at: [d.at[0] - d.out * s, d.y, d.at[1] + d.out * c], w: d.w, h: d.h });
  }
  const dated = [...apart.values()].flatMap(({ when, spin, list }) => [...list].map(([mat, c]): Skin => ({ ...c.skin(mat, spin && [...spin.at]), ...(when && { when }), ...(spin && { spin }) })));
  return { name, skins: [...[...cloths].map(([mat, c]) => c.skin(mat)), ...dated], gates, plan, panes: (panes.get(PANE) ?? new Cloth()).skin(PANE), shell: Float32Array.from(shell) };
}

/** The building with this id that has an inside, and its kit. */
export function insideOf(id: string, kits: readonly CultureKit[]): { kit: CultureKit; building: Building & { inside: Inside } } | undefined {
  for (const kit of kits) for (const building of kit.buildings) if (building.id === id && building.inside) return { kit, building: building as Building & { inside: Inside } };
  return undefined;
}
export { kitOf };
export type { Span };
