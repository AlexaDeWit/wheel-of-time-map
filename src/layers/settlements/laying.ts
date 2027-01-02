// What stands along a town's streets: stalls, benches, lamps and wells. paved.ts says which streets have stones, and the ground's
// own shader draws those (paint.ts). Pure, like plan.ts: feet from the town's centre.
import type { Place } from '../../contracts';
import { thinned, Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { Line, type Stones } from '../../kits/streets/lay';
import { parts } from '../../kits/streets/parts';
import { WAYS, type People } from '../../kits/streets/people';
import { along, at as putAt, UP, type Beside } from '../../kits/streets/street';
import { THINGS, type Thing, type ThingName } from '../../kits/streets/things';
import { Use, type P2 } from './basics';
import type { Cell } from './close';
import { PAVING } from './kits';
import { isGround, runs } from './paint';
import { BROAD, LAID, peopleOf, SQUARE, stonesIn } from './paved';
import { boxOf, inRing, toRing } from './grown';
import { onPlot } from './plots';
import { spread } from './commons';
import { setOut } from './market';
import type { Pit } from './moat';
import { off, type Part, type Street, type Town } from './plan';
import { hashText, seeded } from './random';

/** Feet: the least radius of a bend in a town's street, so that what stands along it does. */
const ROUND = 320;
/** Feet round a crossing that stay free of things, the widest strip on either side that things may take, and its share of the street. */
const CROSSING = 14, STRIP = 11, SHARE = 0.32;
/** Side of a cell in which streets are looked up, in feet. */
const CELL = 128;

/** A stretch of a street without a break. */
interface Stretch { way: Line; width: number; seed: number; stones: Stones | null; street: Street }
interface Square { x: number; z: number; turn: number; w: number; d: number; /** Null for bare earth. */ stones: Stones | null; seed: number; /** Its edge, if it isn't a plain square. */ ring?: readonly P2[]; /** As in Part. */ bare?: number }
/** Something that stands by a street. `turn` has its front look at the middle of it. */
export interface Fixture extends Omit<Beside, 's' | 'side'> { /** Feet above the ground that it stands on. */ up: number }
/** All of it for one town. */
export interface Laying { near: Near; people: People; stretches: Stretch[]; squares: Square[]; things: Fixture[] }

/** Finds the streets that lie near a point. Those with a lower number are wider. */
class Near {
  /** For each cell, a street and the first and last of its pieces there, over and over. */
  private readonly cells = new Map<number, number[]>();
  constructor(private readonly of: readonly Stretch[]) {}
  *fill(): Generator<void, void> {
    for (const [n, { way, width }] of this.of.entries()) { if (n % 200 === 199) yield; for (let k = 0; k < way.pieces; k++) {
      const r = width / 2 + CROSSING, [a, b] = way.piece(k);
      for (let i = Math.floor((Math.min(a.x, b.x) - r) / CELL); i <= Math.floor((Math.max(a.x, b.x) + r) / CELL); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / CELL); j <= Math.floor((Math.max(a.z, b.z) + r) / CELL); j++) {
        const key = i * 65536 + j, c = this.cells.get(key);
        if (!c) this.cells.set(key, [n, k, k + 1]); else if (c[c.length - 3] === n && c[c.length - 1] === k) c[c.length - 1] = k + 1; else c.push(n, k, k + 1);
      }
    } }
  }
  /** Does it lie past an end of a street, rather than beside it? Asked with the pieces of it that are near. */
  private past(n: number, x: number, z: number, from: number, to: number): boolean {
    const { way } = this.of[n], before = (k: number, end: 0 | 1) => { const ends = way.piece(k), p = ends[end], q = ends[1 - end]; return (x - p.x) * (q.x - p.x) + (z - p.z) * (q.z - p.z) < 0; };
    return (from === 0 && before(0, 0)) || (to === way.pieces && before(to - 1, 1));
  }
  /** Is this point on some street, or within `more` feet of it? At most CROSSING, and null leaves that street out. */
  on(x: number, z: number, more: (n: number) => number | null): boolean {
    const c = this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL));
    if (c) for (let o = 0; o < c.length; o += 3) { const n = c[o], add = more(n); if (add !== null && this.of[n].way.off(x, z, c[o + 1], c[o + 2]) < this.of[n].width / 2 + add && !(this.of[n].street.open && this.past(n, x, z, c[o + 1], c[o + 2]))) return true; }
    return false;
  }
}

/** Whole squares and streets: what is where, and what stands by them. `solid` says where houses are. In an `empty` town nobody sells anything. */
export function* laySteps(place: Place, town: Town, solid: (x: number, z: number, room: number) => boolean, empty = false): Generator<void, Laying | undefined> {
  const people = peopleOf(place);
  if (!people || !LAID.has(place.status)) return undefined;
  const stretches: Stretch[] = [], squares: Square[] = [], things: Fixture[] = [];
  let n = 0;
  for (const street of [...town.streets, ...town.lanes.filter((l) => l.way === Way.Paved && !l.lonely).map((l): Street => ({ ...l, canal: false }))]) {
    if (++n % 10 === 0) yield;
    if (street.canal) continue;
    const stones = stonesIn(place, street);
    for (const run of runs(town, street.pts)) {
      // The very line that the land's own road takes.
      const flat: number[] = [], pts: P2[] = [];
      thinned(run, street.width, 0, flat, town.radius > 3000 ? street.width * 0.1 : undefined);
      for (let i = 0; i < flat.length; i += 6) { if (!i) pts.push([flat[0], flat[1]]); pts.push([flat[i + 2], flat[i + 3]]); }
      const way = new Line(pts, street.width, ROUND);
      if (way.length < 8) continue;
      stretches.push({ way, width: street.width, seed: hashText(`${place.id} ${pts[0].map(Math.round)} ${pts[1].map(Math.round)}`), stones, street });
    }
  }
  stretches.sort((a, b) => b.width - a.width || b.way.length - a.way.length);
  yield;
  const near = new Near(stretches);
  yield* near.fill();
  const chief = stonesIn(place, SQUARE);
  if (chief && town.urban) for (const p of town.parts) if (p.mat === PAVING && isGround(p)) squares.push({ x: p.x, z: p.z, turn: p.turn, w: p.w, d: p.d, bare: p.bare, stones: chief, seed: hashText(`${place.id} square ${p.x | 0}`) });
  if (town.urban) for (const m of town.markets ?? []) { const q = boxOf(m.ring); squares.push({ ...q, w: q.long, d: q.wide, ring: m.ring, stones: m.way !== Way.Paved ? null : chief, seed: hashText(`${place.id} market ${q.x | 0}`) }); }
  const named = (town.named ?? []).map((p) => ({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), far: (p.w + p.d) / 2 + 1 }));
  const kept = (x: number, z: number, room: number) => named.some((p) => Math.abs(x - p.x) < p.far + 2 * room && Math.abs(z - p.z) < p.far + 2 * room && Math.abs((x - p.x) * p.c + (z - p.z) * p.s) < p.w / 2 + room && Math.abs((z - p.z) * p.c - (x - p.x) * p.s) < p.d / 2 + room && (!p.rings || onPlot(p, x, z, room)));
  const stand = (way: Line, width: number, seed: number, life: 'trade' | 'home' | 'none', busy: number, lit: boolean, stones: Stones | null, clear: (x: number, z: number) => boolean, only?: -1) => {
    const most = Math.min(STRIP, width * SHARE);
    for (const t of along({ way, width, people, life, busy, lit, only, most, rng: seeded(seed), but: (s, side) => { const p = way.beside(s, side * (width / 2 - most / 2)); return !clear(p.x, p.z) || kept(p.x, p.z, CROSSING); } })) {
      const { long, deep } = THINGS[t.name] as Thing, c = Math.cos(t.turn), s = Math.sin(t.turn);
      if (t.name === 'sedan' && life === 'home' && hashText(`${t.x} ${t.z}`) % 12) continue; // not at every other door
      if (life === 'home' && !solid(t.x + 12 * s, t.z - 12 * c, 14)) continue; // a barrel belongs by somebody's wall
      if ([-0.5, 0, 0.5].some((u) => { const x = t.x + u * long * c, z = t.z + u * long * s; return !clear(x, z) || town.blocked(x, z) || dug(town, x, z) || solid(x, z, deep / 2 + 0.5); })) continue;
      things.push({ name: t.name, x: t.x, z: t.z, turn: t.turn, up: UP });
    }
  };
  for (const [i, { way, width, street, stones, seed }] of stretches.entries()) {
    if (i % 4 === 0) yield;
    const broad = width >= BROAD, village = street.quarter === 'village';
    stand(way, width, seed, broad && !village ? 'trade' : 'home', village ? 0.1 : broad ? 0.3 : 0.07, !!stones && broad, stones, (x, z) => !near.on(x, z, (k) => (k === i ? null : CROSSING)) && !squares.some((q) => within(q, x, z, CROSSING)));
  }
  // Markets stand round the edge of a square and look inwards.
  for (const [i, m] of (town.urban ? town.markets ?? [] : []).entries()) {
    for (const t of yield* setOut(m, people, place.type === 'city', hashText(`${place.id} market ${i}`), (x, z, room) => !near.on(x, z, () => room) && !kept(x, z, room) && !town.blocked(x, z) && !dug(town, x, z) && !solid(x, z, room))) things.push({ ...t, up: UP });
  }
  for (const q of squares) {
    yield;
    if (q.ring || q.bare !== undefined) continue;
    const c = Math.cos(q.turn), s = Math.sin(q.turn), put = (u: number, v: number): P2 => [q.x + u * c - v * s, q.z + u * s + v * c], u = q.w / 2 - 30, v = q.d / 2 - 30; // stalls stand with their backs to the edge, 12 ft from it, and none reaches into a corner
    if (Math.min(u, v) < 26) continue;
    for (const [i, [a, b]] of ([[[-u, -v], [u, -v]], [[u, -v], [u, v]], [[u, v], [-u, v]], [[-u, v], [-u, -v]]] as const).entries()) stand(new Line([put(...a), put(...b)], 20), 36, q.seed + i, 'trade', 0.45, false, q.stones, (x, z) => !near.on(x, z, () => CROSSING), -1);
  }
  // Wells and washing places come last. What stands by somebody's door makes room for them, and nothing else does.
  const beside = new Map<number, Fixture[]>(), cell = (x: number, z: number) => Math.floor(x / 40) * 65536 + Math.floor(z / 40);
  if (town.commons?.length) for (const t of things) { const k = cell(t.x, t.z); (beside.get(k) ?? beside.set(k, []).get(k)!).push(t); }
  const gone = new Set<Fixture>(), homely: readonly ThingName[] = WAYS[people].home;
  for (const well of town.commons ?? []) {
    const { name, x, z, turn } = well, { long } = THINGS[name] as Thing, by = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => beside.get(cell(x + i * 40, z + j * 40)) ?? [])).filter((t) => Math.hypot(t.x - x, t.z - z) < (long + (THINGS[t.name] as Thing).long) / 2 + 1);
    if (by.some((t) => !homely.includes(t.name)) || !spread(well).every(([px, pz]) => !kept(px, pz, 2) && !solid(px, pz, 1.5) && !dug(town, px, pz))) continue;
    for (const t of by) gone.add(t);
    things.push({ name: empty && name === 'washing' ? 'dry-tank' : name, x, z, turn, up: UP });
  }
  yield;
  return { near, people, stretches, squares, things: things.filter((t) => !gone.has(t) && !(empty && (SOLD_FROM.has(t.name) || t.name === 'sedan'))) };
}
const within = (q: Square, x: number, z: number, more: number): boolean => { const room = (q.w + q.d) / 2 + 2 * Math.max(0, more) + 1; if (Math.abs(x - q.x) > room || Math.abs(z - q.z) > room) return false; /* most are, and a city asks a million times */ if (q.ring) return Math.hypot(x - q.x, z - q.z) < (q.w + q.d) / 2 + more && (inRing(q.ring, x, z) ? more >= 0 || toRing(q.ring, x, z) > -more : more > 0 && toRing(q.ring, x, z) < more); const c = Math.cos(q.turn), s = Math.sin(q.turn); return Math.abs((x - q.x) * c + (z - q.z) * s) < q.w / 2 + more && Math.abs((z - q.z) * c - (x - q.x) * s) < q.d / 2 + more; };

/** Is this over a moat? The gates bring their own bridges. */
const dug = ({ pits }: Pick<Town, 'pits'>, x: number, z: number) => !!pits?.length && !!nearPits(pits).get(Math.floor(x / 128) * 65536 + Math.floor(z / 128))?.some(({ a, b, half }) => off(x, z, a, b) < half + 4);
/** Those that reach into each square of 128 feet. A city with canals has thousands. */
const nearPits = (pits: readonly Pit[]): Map<number, Pit[]> => {
  let map = sorted.get(pits);
  if (map) return map;
  sorted.set(pits, (map = new Map()));
  for (const p of pits) {
    const r = p.half + 4, [x0, x1, z0, z1] = [Math.min(p.a[0], p.b[0]) - r, Math.max(p.a[0], p.b[0]) + r, Math.min(p.a[1], p.b[1]) - r, Math.max(p.a[1], p.b[1]) + r].map((v) => Math.floor(v / 128));
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 65536 + j, c = map.get(k); if (c) c.push(p); else map.set(k, [p]); }
  }
  return map;
};
const sorted = new WeakMap<readonly Pit[], Map<number, Pit[]>>();
/** What somebody sells from, and what somebody sits on. */
const SOLD_FROM: ReadonlySet<string> = new Set<ThingName>(['stall', 'fruit', 'bread', 'cloth', 'pots', 'blades', 'fish', 'tray', 'barrow', 'pies', 'grinder']), SAT_ON: ReadonlySet<string> = new Set<ThingName>(['bench', 'stone-bench']);
/** Where people sell and sit, as Walk in spot.ts has it. */
export const keepers = ({ things }: Laying) => ({
  stalls: new Float32Array(things.filter((t) => SOLD_FROM.has(t.name)).flatMap(({ name, x, z, turn, up }) => [x, z, turn, up, (THINGS[name] as Thing).deep])),
  benches: new Float32Array(things.filter((t) => SAT_ON.has(t.name)).flatMap(({ x, z, turn, up }) => [x, z, turn, up])),
});
/** The boxes of what stands by the streets, for whoever walks there. */
export const boxes = ({ things }: Pick<Laying, 'things'>) => things.flatMap(({ name, x, z, turn }) => {
  const { long, deep, gate } = THINGS[name] as Thing, c = Math.cos(turn), s = Math.sin(turn), more = SOLD_FROM.has(name) && deep < 6 ? 1.6 : 0; // whoever buys at a barrow stands in the street
  // Something with a wall round it is open inside, and so is its gate.
  if (gate) { const end = (long - gate) / 2; return ([[0, 1 - deep / 2, long, 2], [1 - long / 2, 0, 2, deep], [long / 2 - 1, 0, 2, deep], [-(gate + end) / 2, deep / 2 - 1, end, 2], [(gate + end) / 2, deep / 2 - 1, end, 2]] as const).map(([u, v, w, d]) => ({ x: x + u * c - v * s, z: z + u * s + v * c, turn, w, d })); }
  return [{ x: x - s * more / 2, z: z + c * more / 2, turn, w: long, d: deep + more }];
});
/** One thing by a street or on a green, in full. */
export function thingAt({ name, x, z, turn, up }: Fixture, people: People): Part[] {
  const b = Raise.from('streets', parts, common, hashText(`${x.toFixed(1)} ${z.toFixed(1)}`));
  putAt(b, name, people, x, z, turn, up);
  return b.parts.map(({ foot, as: _, ...p }) => ({ ...p, use: Use.Wall, root: foot }));
}
/** What stands along the streets of one district, in full. */
export function* thingsIn({ people, things }: Laying, { x0, z0, x1, z1 }: Cell): Generator<void, Part[]> {
  const out: Part[] = [];
  let n = 0;
  for (const t of things) {
    if (t.x < x0 || t.x >= x1 || t.z < z0 || t.z >= z1) continue;
    if (++n % 20 === 0) yield;
    out.push(...thingAt(t, people));
  }
  return out;
}
