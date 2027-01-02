// The stones of a town's streets and what stands along them. paved.ts says which streets have which. paint.ts has the land
// itself carry their colour, and here come the stones that one sees from close by. Pure, like plan.ts: feet from the town's centre.
//
// Streets run into each other. The widest goes through with its stones, and the others stop at its edge. Its kerb is
// open where another comes in.
import type { Place } from '../../contracts';
import { thinned, Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import { field, inside, Line, pave, type Stones } from '../../kits/streets/lay';
import { KINDS } from '../../kits/streets/paving';
import { parts } from '../../kits/streets/parts';
import { WAYS, type People } from '../../kits/streets/people';
import { along, at as putAt, standing, type Beside } from '../../kits/streets/street';
import { THINGS, type Thing, type ThingName } from '../../kits/streets/things';
import { STONES_SEEN, Use, type P2 } from './basics';
import type { Cell } from './close';
import { PAVING } from './kits';
import { isGround, runs } from './paint';
import { BROAD, LAID, lightOf, peopleOf, SQUARE, stonesIn } from './paved';
import { boxOf, inRing, over, toRing } from './grown';
import { spread } from './commons';
import { setOut } from './market';
import type { Pit } from './moat';
import { SHARED } from './spot';
import { off, type Part, type Street, type Town } from './plan';
import { hashText, seeded } from './random';

/** Where stones come up, as a share of how far off the kits show them: a little before they would be too fine to see. */
const NEARER = 0.42;
/** Feet: the least radius of a bend in a town's street, so that whole beds fit round it. */
const ROUND = 320;
/** Feet round a crossing that stay free of things, the widest strip on either side that things may take, and its share of the street. */
const CROSSING = 14, STRIP = 11, SHARE = 0.32;
/** Side of a cell in which streets are looked up, in feet. */
const CELL = 128;

/** A stretch of a street without a break. */
interface Stretch { way: Line; /** The same and on over both ends, which the land rounds off: there its stones lie up to those of the next. */ laid: Line; width: number; seed: number; stones: Stones | null; street: Street; /** The corners it lies within. */ box: readonly [x0: number, z0: number, x1: number, z1: number] }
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
  for (const street of [...town.streets, ...town.lanes.filter((l) => l.way === Way.Paved).map((l): Street => ({ ...l, canal: false }))]) {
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
      const on = street.width / 2, [a, b] = [pts[1], pts[0]], [c, d] = [pts[pts.length - 2], pts[pts.length - 1]], more = (from: P2, to: P2): P2 => { const k = on / Math.hypot(to[0] - from[0], to[1] - from[1]); return [to[0] + (to[0] - from[0]) * k, to[1] + (to[1] - from[1]) * k]; };
      const laid = street.open ? way : new Line([more(a, b), ...pts, more(c, d)], street.width, ROUND); // one with trees ends square, and the next length goes on from there
      stretches.push({ way, laid, width: street.width, seed: hashText(`${place.id} ${pts[0].map(Math.round)} ${pts[1].map(Math.round)}`), stones, street, box: way.box(street.width / 2) });
    }
  }
  stretches.sort((a, b) => b.width - a.width || b.way.length - a.way.length);
  yield;
  const near = new Near(stretches);
  yield* near.fill();
  const chief = stonesIn(place, SQUARE);
  // Large stones for a great square. Small ones would be too many to draw.
  if (chief && town.urban) for (const p of town.parts) if (p.mat === PAVING && isGround(p)) squares.push({ x: p.x, z: p.z, turn: p.turn, w: p.w, d: p.d, bare: p.bare, stones: { ...chief, kerb: undefined, drain: undefined, ...(p.bare !== undefined && { wear: 0 }), ...(Math.min(p.w, p.d) > 260 && { kind: 'block' }) }, seed: hashText(`${place.id} square ${p.x | 0}`) });
  if (town.urban) for (const m of town.markets ?? []) { const q = boxOf(m.ring); squares.push({ ...q, w: q.long, d: q.wide, ring: m.ring, stones: m.way !== Way.Paved ? null : chief && { ...chief, kerb: undefined, drain: undefined, ...(q.wide > 260 && { kind: 'block' as const }) }, seed: hashText(`${place.id} market ${q.x | 0}`) }); }
  const named = (town.named ?? []).map((p) => ({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), far: (p.w + p.d) / 2 + 1 }));
  const kept = (x: number, z: number, room: number) => named.some((p) => Math.abs(x - p.x) < p.far + 2 * room && Math.abs(z - p.z) < p.far + 2 * room && Math.abs((x - p.x) * p.c + (z - p.z) * p.s) < p.w / 2 + room && Math.abs((z - p.z) * p.c - (x - p.x) * p.s) < p.d / 2 + room);
  const stand = (way: Line, width: number, seed: number, life: 'trade' | 'home' | 'none', busy: number, lit: boolean, stones: Stones | null, clear: (x: number, z: number) => boolean, only?: -1) => {
    const most = Math.min(STRIP, width * SHARE), up = standing(stones);
    for (const t of along({ way, width, people, life, busy, lit, only, most, rng: seeded(seed), but: (s, side) => { const p = way.beside(s, side * (width / 2 - most / 2)); return !clear(p.x, p.z) || kept(p.x, p.z, CROSSING); } })) {
      const { long, deep } = THINGS[t.name] as Thing, c = Math.cos(t.turn), s = Math.sin(t.turn);
      if (t.name === 'sedan' && life === 'home' && hashText(`${t.x} ${t.z}`) % 12) continue; // not at every other door
      if (life === 'home' && !solid(t.x + 12 * s, t.z - 12 * c, 14)) continue; // a barrel belongs by somebody's wall
      if ([-0.5, 0, 0.5].some((u) => { const x = t.x + u * long * c, z = t.z + u * long * s; return !clear(x, z) || town.blocked(x, z) || dug(town, x, z) || solid(x, z, deep / 2 + 0.5); })) continue;
      things.push({ name: t.name, x: t.x, z: t.z, turn: t.turn, up });
    }
  };
  for (const [i, { way, width, street, stones, seed }] of stretches.entries()) {
    if (i % 4 === 0) yield;
    const broad = width >= BROAD, village = street.quarter === 'village';
    stand(way, width, seed, broad && !village ? 'trade' : 'home', village ? 0.1 : broad ? 0.3 : 0.07, !!stones && broad, stones, (x, z) => !near.on(x, z, (k) => (k === i ? null : CROSSING)) && !squares.some((q) => within(q, x, z, CROSSING)));
  }
  // Markets stand round the edge of a square and look inwards.
  const up = standing(chief);
  for (const [i, m] of (town.urban ? town.markets ?? [] : []).entries()) {
    for (const t of yield* setOut(m, people, place.type === 'city', hashText(`${place.id} market ${i}`), (x, z, room) => !near.on(x, z, () => room) && !kept(x, z, room) && !town.blocked(x, z) && !dug(town, x, z) && !solid(x, z, room))) things.push({ ...t, up });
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
    things.push({ name: empty && name === 'washing' ? 'dry-tank' : name, x, z, turn, up: 0.04 });
  }
  yield;
  return { near, people, stretches, squares, things: things.filter((t) => !gone.has(t) && !(empty && (SOLD_FROM.has(t.name) || t.name === 'sedan'))) };
}
const within = (q: Square, x: number, z: number, more: number): boolean => { const room = (q.w + q.d) / 2 + 2 * Math.max(0, more) + 1; if (Math.abs(x - q.x) > room || Math.abs(z - q.z) > room) return false; /* most are, and a city asks a million times */ if (q.ring) return Math.hypot(x - q.x, z - q.z) < (q.w + q.d) / 2 + more && (inRing(q.ring, x, z) ? more >= 0 || toRing(q.ring, x, z) > -more : more > 0 && toRing(q.ring, x, z) < more); const c = Math.cos(q.turn), s = Math.sin(q.turn); return Math.abs((x - q.x) * c + (z - q.z) * s) < q.w / 2 + more && Math.abs((z - q.z) * c - (x - q.x) * s) < q.d / 2 + more; };

/** Calls back with points all over what has stones, and with each thing: a part of town that has nothing else needs a district for them. */
export function reached({ stretches, squares, things }: Laying, step: number, at: (x: number, z: number, thing: boolean) => void) {
  for (const { way, width, stones } of stretches) if (stones) for (const s of way.steps(step)) for (const u of [-0.45, 0.45]) { const p = way.beside(s, u * width); at(p.x, p.z, false); }
  for (const q of squares) if (q.stones) { if (q.ring) for (const [x, z] of over(q.ring, step)) at(x, z, false); else { const c = Math.cos(q.turn), s = Math.sin(q.turn), n = Math.ceil(q.w / step), m = Math.ceil(q.d / step); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n - 0.5) * (q.w - 4), v = (j / m - 0.5) * (q.d - 4); at(q.x + u * c - v * s, q.z + u * s + v * c, false); } } }
  for (const t of things) at(t.x, t.z, true);
}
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
/** Its wells and washing places, as Walk in spot.ts has them. */
export const wellsOf = (things: readonly Fixture[]) => new Float32Array(things.flatMap(({ name, x, z, turn, up }) => { const sort = (SHARED as readonly string[]).indexOf(name); return sort < 0 ? [] : [sort, x, z, turn, up]; }));
/** Where people sell and sit, as Walk in spot.ts has it. */
export const keepers = ({ things }: Laying) => ({
  stalls: new Float32Array(things.filter((t) => SOLD_FROM.has(t.name)).flatMap(({ name, x, z, turn, up }) => [x, z, turn, up, (THINGS[name] as Thing).deep])),
  benches: new Float32Array(things.filter((t) => SAT_ON.has(t.name)).flatMap(({ x, z, turn, up }) => [x, z, turn, up])),
  wells: wellsOf(things),
});
/** The boxes of what stands by the streets, for whoever walks there. */
export const boxes = ({ things }: Pick<Laying, 'things'>) => things.flatMap(({ name, x, z, turn }) => {
  const { long, deep, gate } = THINGS[name] as Thing, c = Math.cos(turn), s = Math.sin(turn), more = SOLD_FROM.has(name) && deep < 6 ? 1.6 : 0; // whoever buys at a barrow stands in the street
  // Something with a wall round it is open inside, and so is its gate.
  if (gate) { const end = (long - gate) / 2; return ([[0, 1 - deep / 2, long, 2], [1 - long / 2, 0, 2, deep], [long / 2 - 1, 0, 2, deep], [-(gate + end) / 2, deep / 2 - 1, end, 2], [(gate + end) / 2, deep / 2 - 1, end, 2]] as const).map(([u, v, w, d]) => ({ x: x + u * c - v * s, z: z + u * s + v * c, turn, w, d })); }
  return [{ x: x - s * more / 2, z: z + c * more / 2, turn, w: long, d: deep + more }];
});
/** Has a district any stones? */
export const paves = ({ stretches, squares }: Laying, c: Cell) => stretches.some(({ stones, box: [x0, z0, x1, z1] }) => stones && x1 > c.x0 && x0 < c.x1 && z1 > c.z0 && z0 < c.z1) || squares.some((q) => q.stones && Math.abs(q.x - (c.x0 + c.x1) / 2) < (q.w + q.d + c.x1 - c.x0) / 2 && Math.abs(q.z - (c.z0 + c.z1) / 2) < (q.w + q.d + c.z1 - c.z0) / 2);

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

/** The stones of one district. A street is laid in the same way for each district that it runs through, and each keeps its own. */
export function* stonesOfDistrict({ near, stretches, squares }: Laying, { x0, z0, x1, z1 }: Cell, town: Pick<Town, 'blocked' | 'named' | 'pits' | 'lanes'>): Generator<void, Part[]> {
  const out: Part[] = [], away = (x: number, z: number) => x < x0 || x >= x1 || z < z0 || z >= z1 || town.blocked(x, z) || dug(town, x, z);
  const take = (placed: readonly Placed[]) => { for (const { as: _, foot: __, ...p } of placed) out.push({ ...p, /* one for the whole town where a style picks the dye by it */ seed: p.mat.includes('|') ? undefined : 0.5, use: Use.Wall, rises: true, seen: Math.min(STONES_SEEN, (p.seen ?? 1) * NEARER) }); };
  for (const [i, { way, laid, width, stones, seed, box, street }] of stretches.entries()) {
    if (!stones || box[2] < x0 || box[0] >= x1 || box[3] < z0 || box[1] >= z1) continue;
    yield;
    const b = Raise.from('streets', parts, common, seed), kerb = !!stones.kerb;
    // Where a wider street or a square lies, and this one stops.
    const over = (x: number, z: number, more = 0) => near.on(x, z, (k) => (k < i && stretches[k].stones ? more - inside(stretches[k].width, !!stretches[k].stones!.kerb) : null)) || squares.some((q) => q.stones && within(q, x, z, more));
    const bed = (KINDS[stones.kind].w + KINDS[stones.kind].d) / 4;
    for (const [from, to, part] of open(laid, width / 2 - inside(width, kerb), over)) {
      if (to - from < 10) continue;
      const left = (x: number, z: number, edge: boolean) => away(x, z) || way.off(x, z) > width / 2 - (edge ? 0 : 2) || (part && over(x, z, edge ? 0.5 : -bed)) || (edge && near.on(x, z, (k) => (k > i ? 0 : null)));
      const n0 = b.parts.length;
      pave(b, laid.part(from, to), width, street.open ? { ...stones, drain: undefined, open: street.open } : stones, left);
      if (part) for (const p of b.parts.slice(n0)) p.up -= 0.09; // under the edge of those that they run into
      yield;
    }
    take(b.parts);
  }
  for (const q of squares) {
    const b = Raise.from('streets', parts, common, q.seed), c = Math.cos(q.turn), s = Math.sin(q.turn), named = town.named ?? [], wide = (Math.abs(c) * q.w + Math.abs(s) * q.d) / 2, deep = (Math.abs(s) * q.w + Math.abs(c) * q.d) / 2;
    if (!q.stones || q.x + wide < x0 || q.x - wide > x1 || q.z + deep < z0 || q.z - deep > z1) continue;
    yield;
    if (q.bare) { // a row of stones runs straight out from the centre, whatever shape the square has
      const e = Math.cos(q.bare), f = Math.sin(q.bare), out = q.x * e + q.z * f, side = (2 * Math.ceil((Math.hypot(q.w, q.d) / 2 + Math.abs(q.z * e - q.x * f)) / KINDS.block.w) + 1) * KINDS.block.w;
      field(b.from(out * e, 0, out * f, q.bare), 0, 0, side, side, q.stones, (u, v) => { const x = (out + u) * e - v * f, z = (out + u) * f + v * e; return away(x, z) || !within(q, x, z, -2); });
    } else field(b.from(q.x, 0, q.z, q.turn), 0, 0, q.w - 4, q.d - 4, q.stones, (u, v) => { const x = q.x + u * c - v * s, z = q.z + u * s + v * c; return away(x, z) || (q.ring && (!inRing(q.ring, x, z) || squares.some((o) => !o.ring && within(o, x, z, 0)))) || named.some((p) => Math.abs((x - p.x) * Math.cos(p.turn) + (z - p.z) * Math.sin(p.turn)) < p.w / 2 && Math.abs((z - p.z) * Math.cos(p.turn) - (x - p.x) * Math.sin(p.turn)) < p.d / 2); });
    // A pattern in the paving is a lane of other stones that lies over it: see tower-grounds.ts.
    for (const { pts, width, stone } of q.bare === undefined ? [] : town.lanes) if (stone !== undefined) for (const p of b.parts) if (pts.some((to, i) => i && off(p.x, p.z, pts[i - 1], to) < width / 2)) p.shade *= stone / (lightOf(q.stones) ?? 1);
    take(b.parts);
  }
  return out;
}
/** The stretches of a line that lie clear of what is `over` it, and those that do so in `part`: where two streets part slowly, a
 *  long wedge lies between them. */
function open(way: Line, half: number, over: (x: number, z: number) => boolean): [from: number, to: number, part: boolean][] {
  const out: [number, number, boolean][] = [];
  /** 2 where it is clear from side to side, 1 in part, 0 not at all. */
  const free = (s: number) => { const p = way.at(s), n = [0, 0.9, -0.9, 0.45, -0.45].filter((u) => !over(p.x - Math.sin(p.way) * u * half, p.z + Math.cos(p.way) * u * half)).length; return n === 5 ? 2 : n ? 1 : 0; };
  const edge = (a: number, b: number, at: number) => { for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (free(m) === at) a = m; else b = m; } return (a + b) / 2; };
  let from = 0, is = free(0), last = 0;
  for (const s of [...way.steps(6), way.length]) {
    const now = free(s);
    if (now !== is) { const e = edge(last, s, is); if (is) out.push([from, e, is === 1]); from = e; is = now; }
    last = s;
  }
  if (is) out.push([from, way.length, is === 1]);
  return out;
}
