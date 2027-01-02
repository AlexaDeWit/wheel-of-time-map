// The Ways as one walks them here: islands in the dark, and the bridges and ramps between them. Where things are, what one
// stands on and what a part of it is called. Pure, in feet: x and z across, y up. index.ts draws it and opens the gates.
//
// From the books: flat islands with a Guiding each, walled bridges that nothing holds up, ramps without rails that come out right
// over or under where they began, a white line from a Guiding to a gate (EotW 44 and 45, TSR 27). A journey takes them a day or
// two. Here it is a few crossings, and which island lies next to which is ours.
import type { Room, Span } from '../../kits/rooms';
import { EYE, HEAD, STEP } from '../../kits/rooms';
import { arch, HALF, LANE, LEVEL, R, rampR, rampY, THICK } from '../../kits/ogier/ways';

const TAU = Math.PI * 2, rad = (deg: number) => (deg * Math.PI) / 180;
/** From the middle of one island to the next, and how far a gate is from the middle of its own. */
export const APART = 280, GATE_AT = 146;
/** Feet over the ground that one can rise, before it takes one out. */
const ROOF = 15;

export interface Island { id: string; x: number; z: number; y: number; /** The way from its middle to its gate, if it has one: 0 is +x, and a quarter turn is +z. */ gate?: { place: string; a: number } }
/** `broken` says where along it there is nothing, as shares of its length. `trap`: what was built to catch Shadowspawn has done so there. */
export interface Bridge { from: string; to: string; broken?: Span; trap?: boolean }
/** Once round, from an island up to the one over it. `a` is where it leaves the one and comes to the other. */
export interface Ramp { from: string; to: string; a: number }

const ring = (i: number, up = 0): Omit<Island, 'id' | 'gate'> => ({ x: APART * Math.cos((i * TAU) / 6), z: APART * Math.sin((i * TAU) / 6), y: up * LEVEL });
const outer = (i: number, place: string, up = 0): Island => ({ id: `${up ? 'high' : 'low'}-${i}`, ...ring(i, up), gate: { place, a: (i * TAU) / 6 } });
/** Neighbours here are not neighbours in the world. The books say that much, and no more. */
export const ISLANDS: readonly Island[] = [
  { id: 'hub', x: 0, z: 0, y: 0 }, { id: 'hub-high', x: 0, z: 0, y: LEVEL },
  outer(0, 'tear-waygate'), outer(1, 'illian-waygate'), outer(2, 'manetheren-waygate'), outer(3, 'katar-waygate'), outer(4, 'fal-dara-waygate'), outer(5, 'maradon-waygate'),
  outer(0, 'cairhien-waygate', 1), outer(2, 'ebou-dar-waygate', 1), outer(4, 'new-braem-waygate', 1),
];
export const BRIDGES: readonly Bridge[] = [
  { from: 'hub', to: 'low-0' }, { from: 'hub', to: 'low-2' }, { from: 'hub', to: 'low-4' }, { from: 'hub-high', to: 'high-2' }, { from: 'hub-high', to: 'high-4' },
  { from: 'low-0', to: 'low-1' }, { from: 'low-2', to: 'low-3' }, { from: 'low-4', to: 'low-5' },
  { from: 'low-1', to: 'low-2', broken: [0.42, 0.58] }, { from: 'low-3', to: 'low-4', broken: [0.2, 0.86], trap: true },
];
export const RAMPS: readonly Ramp[] = [{ from: 'hub', to: 'hub-high', a: rad(35) }, ...[0, 2, 4].map((i) => ({ from: `low-${i}`, to: `high-${i}`, a: rad(i * 60 + 257) }))];

const byId = new Map(ISLANDS.map((i) => [i.id, i]));
export const island = (id: string): Island => byId.get(id)!;
export const GATES = ISLANDS.filter((i): i is Island & { gate: NonNullable<Island['gate']> } => !!i.gate);
/** Where a gate stands, and the way out through it, as for a doorway: 0 is +z and a quarter turn is -x. */
export function gateOf(place: string): { at: readonly [x: number, y: number, z: number]; turn: number; island: Island } {
  const i = GATES.find((g) => g.gate.place === place)!, { a } = i.gate;
  return { at: [i.x + GATE_AT * Math.cos(a), i.y, i.z + GATE_AT * Math.sin(a)], turn: a - Math.PI / 2, island: i };
}

// ---------- Shapes
/** From rim to rim. Its ends reach a little into the islands. */
export const SPAN: Span = [R - 4, APART - R + 4];
interface Found { y: number; /** Is it far enough from an edge? */ ok: boolean }
const along = (b: Bridge, x: number, z: number) => { const p = island(b.from), q = island(b.to), ux = (q.x - p.x) / APART, uz = (q.z - p.z) / APART, dx = x - p.x, dz = z - p.z; return { s: dx * ux + dz * uz, off: dz * ux - dx * uz, y: p.y }; };
/** Each thing that one could stand on at a point, at any height. */
function* surfaces(x: number, z: number): Generator<Found> {
  for (const i of ISLANDS) {
    const dx = x - i.x, dz = z - i.z, d = Math.hypot(dx, dz);
    if (d <= R) yield { y: i.y, ok: d < R - 2 };
    if (i.gate) { const c = Math.cos(i.gate.a), s = Math.sin(i.gate.a), u = dx * c + dz * s, v = Math.abs(dz * c - dx * s); if (u > R - 8 && u < GATE_AT + 2 && v <= LANE) yield { y: i.y, ok: v < LANE - 1.4 }; }
  }
  for (const b of BRIDGES) {
    const { s, off, y } = along(b, x, z), t = (s - SPAN[0]) / (SPAN[1] - SPAN[0]);
    if (t < 0 || t > 1 || Math.abs(off) > HALF) continue;
    const gap = b.broken, edge = 0.014;
    if (gap && t > gap[0] && t < gap[1]) continue;
    yield { y: y + arch(t), ok: Math.abs(off) < HALF - 1.6 && !(gap && t > gap[0] - edge && t < gap[1] + edge) };
  }
  for (const r of RAMPS) {
    const i = island(r.from), dx = x - i.x, dz = z - i.z, d = Math.hypot(dx, dz);
    if (d < R - 20 || d > R + 34) continue;
    const t = (((Math.atan2(dz, dx) - r.a) / TAU) % 1 + 1) % 1, half = HALF / (R + 10) / TAU; // both ends reach a little past the turn
    for (const k of [t, t > 1 - half ? t - 1 : t < half ? t + 1 : NaN]) if (Number.isFinite(k)) { const off = Math.abs(d - rampR(Math.min(1, Math.max(0, k)))); if (off <= HALF) yield { y: i.y + rampY(k), ok: off < HALF - 0.9 }; }
  }
}
/** What stands in the way: an upright round thing. */
export interface Post { x: number; z: number; y: number; r: number; h: number }
/** The Guiding in the middle of each island, and a signpost at the foot of each bridge and ramp. */
export interface Sign { x: number; z: number; y: number; /** The way it faces: towards whoever comes from the middle. */ a: number; to: string; broken?: boolean }
export const SIGNS: readonly Sign[] = [
  ...BRIDGES.flatMap((b) => [[b.from, b.to, 0], [b.to, b.from, 1]] as const).map(([at, to]) => ({ at, to, a: Math.atan2(island(to).z - island(at).z, island(to).x - island(at).x) })),
  ...RAMPS.flatMap((r) => [{ at: r.from, to: r.to, a: r.a }, { at: r.to, to: r.from, a: r.a }]),
].map(({ at, to, a }) => { const i = island(at), q = a - 0.19, d = R - 11; return { x: i.x + d * Math.cos(q), z: i.z + d * Math.sin(q), y: i.y, a, to, broken: BRIDGES.some((b) => b.trap && b.from === at && b.to === to) }; });
const POSTS: readonly Post[] = [...ISLANDS.map((i) => ({ x: i.x, z: i.z, y: i.y, r: 4.6, h: 15 })), ...SIGNS.map((s) => ({ x: s.x, z: s.z, y: s.y, r: 1.7, h: s.broken ? 1 : 7 }))];

/** What somebody finds under their feet, as `footing()` in kits/rooms.ts answers. `open` is the gate that lets one out now. */
export function ground(x: number, z: number, eye: number, from = eye - EYE, open?: { place: string; w: number }): { floor: number; top: number; free: boolean; out: boolean } | null {
  let floor = -Infinity, over = Infinity, free = false;
  const all = [...surfaces(x, z)];
  for (const { y } of all) if (y <= from + STEP && y > floor) floor = y;
  for (const { y, ok } of all) { if (ok && Math.abs(y - floor) < 1.2) free = true; if (y > floor + STEP) over = Math.min(over, y - THICK); }
  if (floor === -Infinity) return null;
  const top = Math.min(floor + ROOF, over);
  if (floor < from - STEP || top < floor + EYE + HEAD) free = false;
  for (const p of POSTS) if (Math.abs(p.y - floor) < 2 && p.h > 1.1 && Math.hypot(x - p.x, z - p.z) < p.r) free = false;
  let out = false;
  for (const g of GATES) {
    const dx = x - g.x, dz = z - g.z, c = Math.cos(g.gate.a), s = Math.sin(g.gate.a), u = dx * c + dz * s, v = Math.abs(dz * c - dx * s);
    if (Math.abs(g.y - floor) > 2 || u < GATE_AT - 2.2 || v > LANE) continue;
    if (open?.place === g.gate.place && v < open.w / 2) { out = true; free = true; } else free = false;
  }
  return { floor, top, free, out };
}

// ---------- What a place in there is called
const nextTo = (id: string) => [...BRIDGES.filter((b) => !b.broken), ...RAMPS].flatMap((b) => (b.from === id ? [b.to] : b.to === id ? [b.from] : []));
/** The gates one reaches soonest by way of a neighbour, nearest first. Each is named at one bridge only, as on a Guiding. */
function beyond(from: string, to: string): string[] {
  const way = new Map([[from, '']]), line = [from];
  for (const at of line) for (const n of nextTo(at)) if (!way.has(n)) { way.set(n, at === from ? n : way.get(at)!); line.push(n); }
  return line.filter((id) => way.get(id) === to).flatMap((id) => island(id).gate?.place ?? []);
}
const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
/** What a visitor reads, by what each gate's place is called. */
export function regions(nameOf: (place: string) => string): { island(id: string): string; way(from: string, to: string): string } {
  return {
    island: (id) => { const { gate } = island(id); return gate ? `An island. The white line runs to the gate at ${nameOf(gate.place)}` : 'An island with no gate of its own'; },
    way: (from, to) => {
      const ramp = RAMPS.find((r) => (r.from === from && r.to === to) || (r.to === from && r.from === to)), what = ramp ? (ramp.from === from ? 'The ramp up' : 'The ramp down') : 'The bridge', far = beyond(from, to).map(nameOf);
      if (BRIDGES.some((b) => b.broken && ((b.from === from && b.to === to) || (b.to === from && b.from === to)))) return 'A broken bridge. Nobody crosses here';
      return far.length ? `${what} to ${listed(far)}` : `${what} to an island straight ${ramp && ramp.from === from ? 'overhead' : 'below'}`;
    },
  };
}
/** Where somebody is: an island, or the way from one to another that they came to first. */
export function whereIs(x: number, z: number, y: number): { on: string } | { from: string; to: string } | null {
  for (const s of SIGNS) { const i = ISLANDS.find((o) => o.y === s.y && Math.hypot(o.x - s.x, o.z - s.z) < R)!, d = Math.hypot(x - i.x, z - i.z); if (Math.abs(y - s.y) < 4 && d > R - 24 && d < R + 22 && Math.abs(Math.atan2(Math.sin(Math.atan2(z - i.z, x - i.x) - s.a), Math.cos(Math.atan2(z - i.z, x - i.x) - s.a))) < 0.24) return { from: i.id, to: s.to }; }
  for (const i of ISLANDS) if (Math.abs(y - i.y) < 4) { const d = Math.hypot(x - i.x, z - i.z); if (d < R + 1 || (i.gate && d < GATE_AT + 4 && Math.abs((z - i.z) * Math.cos(i.gate.a) - (x - i.x) * Math.sin(i.gate.a)) < LANE)) return { on: i.id }; }
  return null;
}
/** Where one is set down who asks for a gate: on the white line, looking at it. */
export const spotBy = (place: string): NonNullable<Room['spot']> => { const { at, turn, island: i } = gateOf(place), k = 44; return [at[0] + Math.sin(turn) * k, at[2] - Math.cos(turn) * k, turn, i.y]; };
