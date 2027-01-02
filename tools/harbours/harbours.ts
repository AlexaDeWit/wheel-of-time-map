// Lays out the docks, ships and boats of every port of a baked world: where there is water for them, on the ground as the map
// draws it. What belongs where is in world/harbours.json. See docs/WORLD.md, "Harbours".
import { readFileSync, writeFileSync } from 'node:fs';
import { Biome, FEET_PER_MILE, type Ctx, type Harbour, type Line, type Place, type World, type XY } from '../../src/contracts';
import { bridgesOfIsle } from '../../src/core/isles';
import { SHIPS, type Name } from '../../src/kits/ships/vessels';
import { HARBOURS as RINGS, QUAY_FT, WALL, WHARF_FT } from '../../src/landmarks/white-tower/plan';
import { hashText, seeded } from '../../src/layers/settlements/random';
import { distance, linesNear, standing, type Stretch } from '../../src/layers/settlements/stand';
import { WORKS } from '../../src/layers/settlements/works';
import { cultureOf, kits } from '../../src/layers/settlements/kits';
import { isTown, radiusFt } from '../../src/layers/settlements/size';
import { standAt } from '../../src/layers/landmarks/place';
import { whiteBridge } from '../../src/landmarks/white-bridge/plan';
import { crossings } from '../../src/layers/roads/crossings';
import { kitSide, landings, toldOf } from '../../src/layers/roads/landings';
import { Course } from '../../src/layers/water/course';
import { Ground } from '../roads/ground';
import type { Kept } from '../roads/kept';

type Many = Partial<Record<Name, number>>;
export interface Port { docks: 'stone' | 'wood'; /** The river it lies on, where the nearest one is another. */ river?: string; /** It lies on the sea, though a river comes out beside it. Its shore is drawn by hand round it in tools/solve/design.py, so the town stays where it is. */ sea?: boolean; piers?: number; long?: number; /** Feet from one dock to the next, where they line a whole quay. */ apart?: number; /** Feet by which the row of docks is moved along the shore, to the right as one looks out. */ along?: number; /** Mouths of the town's canals, in feet from its middle, east and south. No dock stands before one. */ mouths?: [number, number][]; /** Docks run round the inside of Tar Valon's two harbours. */ ring?: boolean; /** A bridge of the kits carries the road over the river here. */ crossing?: boolean; /** Docks and yards of the kits, and how far along the bank from the middle of the docks each is wanted, in feet: down the river, or to the right as one looks out to sea. */ works?: Record<string, number>; /** Buildings that stand on dry land round the harbour, and about where: feet east and south of the place. */ ashore?: Record<string, [number, number][]>; tied?: Many; anchor?: Many; sailing?: Many; boats?: Many; /** Ships that are there for only a part of the story, by the subject of src/story/changes.ts that tells when. */ dated?: Record<string, { anchor?: Many; /** Under sail, out to sea. */ leaving?: Many; /** Under sail, in from the sea. */ arriving?: Many; burning?: Many; /** Burned out, and aground in the shallows. */ wrecks?: Many }> }
export type Ports = Record<string, Port> & { usual: Record<'city' | 'town' | 'village', Port> };

/** An oblong in the water, in feet: its middle, half its length and width, and its turn. */
export interface Box { x: number; z: number; long: number; wide: number; turn: number }
const along = ({ x, z, turn }: Box, u: number, v: number): [number, number] => [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)];
/** Do two oblongs come within `gap` of each other? */
export function meet(a: Box, b: Box, gap: number): boolean {
  const dx = b.x - a.x, dz = b.z - a.z;
  if (Math.hypot(dx, dz) > Math.hypot(a.long, a.wide) + Math.hypot(b.long, b.wide) + gap) return false;
  return [a.turn, a.turn + Math.PI / 2, b.turn, b.turn + Math.PI / 2].every((t) => {
    const c = Math.cos(t), s = Math.sin(t), reach = (o: Box) => o.long * Math.abs(Math.cos(o.turn) * c + Math.sin(o.turn) * s) + o.wide * Math.abs(Math.cos(o.turn) * s - Math.sin(o.turn) * c);
    return Math.abs(dx * c + dz * s) < reach(a) + reach(b) + gap;
  });
}
/** How far a hull with its bowsprit and its stern reaches, and half its width. */
export function halves(name: Name): [long: number, wide: number] {
  const { hull, rig } = SHIPS[name] as { hull: { long: number; beam: number; rake: readonly [number, number] }; rig?: { sprit?: { long: number } } };
  return [hull.long / 2 + Math.max(hull.rake[0], hull.rake[1]) + (rig?.sprit?.long ?? 0) * 0.6, hull.beam / 2];
}

/** The water at a place, in feet from it. */
export interface Water {
  wet(x: number, z: number): boolean;
  /** Where the line of docks begins and how it runs: on the bank, at `t` feet along it, and the way out into the water. Null where there is no bank. */
  bank(t: number): { x: number; z: number; out: number; /** Feet of flats between it and dry land, where the sea is too shallow for a boat. */ flats?: number } | null;
  /** A point `t` along and `far` off the bank, and the way a ship lies there at anchor. */
  off(t: number, far: number): { x: number; z: number; lie: number };
  /** Room from the bank to the other one, or to the edge of what is looked at. */
  across: number;
  river: boolean;
  /** Where the ferry lands on this side, which way it leaves, and how far the other bank is. */
  ferry?: { x: number; z: number; out: number; over: number };
  /** Where the road through the place crosses its river, which way it goes there, and how wide the water is. */
  ford?: { x: number; z: number; out: number; wide: number };
  /** How high dry land lies, in feet. Null where it is wet. */
  land?(x: number, z: number): number | null;
  /** Roads over it. */
  roads: Stretch[];
}
const list = (many: Many = {}) => (Object.entries(many) as [Name, number][]).flatMap(([name, n]) => Array<Name>(n).fill(name)).sort((a, b) => halves(b)[0] - halves(a)[0]);

/** Feet that a building of the kits may lie over the bank where that bends. */
const BEND = 160;
/** Where one of the kits' docks or yards lies: its back on the bank, all before it in the water. Null where there is no room. */
export function placeWorks(id: string, want: number, water: Water, free: (b: Box) => boolean): { x: number; z: number; turn: number; boxes: Box[] } | null {
  const { half, back, front, grip = half, off, out, into = 12 } = WORKS[id];
  for (let i = 0; i < 160; i++) {
    const t = want + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 40;
    const row = Array.from({ length: 9 }, (_, k) => {
      const u = t + ((k - 4) / 4) * grip; if (off) return { ...water.off(u, 900), out: NaN };
      const p = water.bank(u), { flats = 0, out: a = 0 } = p ?? {}; return p && { ...p, x: p.x - flats * Math.cos(a), z: p.z - flats * Math.sin(a), flats };
    });
    if (row.some((p) => !p)) continue;
    const flats = Math.max(0, ...row.map((p) => ('flats' in p! && p.flats) || 0));
    const [a, b, m] = [row[0]!, row[8]!, row[4]!], deep = off ? water.off(t, 1000) : { x: m.x + Math.cos(m.out), z: m.z + Math.sin(m.out) };
    let [nx, nz] = [a.z - b.z, b.x - a.x]; const long = Math.hypot(nx, nz) * ((deep.x - m.x) * nx + (deep.z - m.z) * nz < 0 ? -1 : 1); nx /= long; nz /= long;
    const far = row.map((p) => (p!.x - m.x) * nx + (p!.z - m.z) * nz), low = Math.min(...far), bend = Math.max(...far) - low;
    if (!off && bend > BEND) continue;
    const go = low - into - back, x = m.x + nx * go, z = m.z + nz * go, turn = Math.atan2(nz, nx) - Math.PI / 2;
    const box = (z0: number, z1: number): Box => ({ x: x + nx * (z0 + z1) / 2, z: z + nz * (z0 + z1) / 2, long: (z1 - z0) / 2, wide: half, turn: turn + Math.PI / 2 }), all = box(back, front), moon = grip < half, wet = box(moon ? (back + front) / 2 : Math.min(back + into + bend + 48 + flats, front - 20), front);
    // A half moon's arms may lie on the bank, but not its middle.
    if (!off && moon && ![0.3, 0.6].every((u) => water.wet(x + nx * (back + u * (front - back)), z + nz * (back + u * (front - back))))) continue;
    // A cliff may end in rocks and shallows.
    const swims = into > 50 && !out || [-1, -0.6, -0.2, 0.2, 0.6, 1].every((u) => [-1, -0.5, 0, 0.5, 1].every((v) => water.wet(...along(wet, u * wet.long, v * wet.wide))));
    const open = [300, 700, 1200].every((d) => d > water.across * 0.5 || water.wet(...along(all, all.long + d, 0))); // and a way out to sea
    if (swims && open && free(all)) return { x, z, turn: out ? turn + Math.PI / 2 : turn, boxes: [all] };
  }
  return null;
}

/** The best hill near a spot for a building on dry land: high, but level for `r` feet round its middle. */
function highest([x0, z0]: [number, number], r: number, water: Water, free: (b: Box) => boolean): Box | null {
  let best: Box | null = null, most = -Infinity;
  for (let far = 0; far <= 900; far += 100) for (let k = 0, n = Math.max(1, Math.round(far / 16)); k < n; k++) {
    const a = (k / n) * 2 * Math.PI, x = x0 + far * Math.cos(a), z = z0 + far * Math.sin(a), box = { x, z, long: r, wide: r, turn: 0 };
    const feet = [0, 0.5, 1].flatMap((u) => Array.from({ length: u ? 8 : 1 }, (_, i) => water.land?.(x + u * r * Math.cos(i * 0.785), z + u * r * Math.sin(i * 0.785)) ?? null));
    if (feet.some((f) => f === null)) continue;
    const low = Math.min(...(feet as number[])), worth = feet[0]! - 4 * (Math.max(...(feet as number[])) - low) - far / 200;
    if (worth > most && free(box)) { most = worth; best = box; }
  }
  return best;
}

/** Puts a port in its water. What finds no room is left out, and counted in `left`. */
export function layPort(id: string, port: Port, water: Water): { harbour: Harbour; left: Many; lost?: string[] } {
  const lost: string[] = [], rng = seeded(hashText(`harbour/${id}`)), between = (a: number, b: number) => a + (b - a) * rng();
  const harbour: Harbour = { place: id, docks: port.docks, piers: [], ships: [] }, taken: Box[] = [], left: Many = {};
  const clear = (b: Box) => !water.roads.some((r) => [-1, 0, 1].some((k) => distance(r, ...along(b, k * b.long, 0)) < r.half + b.wide + 60));
  /** All of it, and some water round it. */
  const swims = (b: Box, room: number) => [-1, -0.5, 0, 0.5, 1].every((u) => [-1, 0, 1].every((v) => water.wet(...along(b, u * (b.long + room), v * (b.wide + room)))));
  const fits = (b: Box, room: number, gap: number) => swims(b, room) && clear(b) && !taken.some((o) => meet(b, o, gap));
  const round = (v: number) => Math.round(v), fine = (v: number) => Math.round(v * 1000) / 1000;
  let when: string | undefined;
  const put = (name: Name, b: Box, way: Harbour['ships'][number][4]) => { taken.push(b); const at = [name, round(b.x), round(b.z), fine(b.turn), way] as const; harbour.ships.push(when ? [...at, when] : [...at]); };

  // The kits' own docks and yards come first. Each takes the spot nearest to where it is wanted that has a straight bank and water enough.
  for (const [id, want] of Object.entries(port.works ?? {})) {
    const { half, back, front, ferry, crosses } = WORKS[id];
    if (crosses) { // in line with the road
      if (!water.ford || water.ford.wide > crosses) { lost.push(id); continue; }
      const { x, z, out } = water.ford;
      taken.push({ x, z, long: (front - back) / 2, wide: half, turn: out });
      (harbour.works ??= []).push([id, round(x), round(z), fine(out - Math.PI / 2)]);
      continue;
    }
    if (ferry !== undefined) { // in line with the road, where the boat puts in
      if (!water.ferry) { lost.push(id); continue; }
      const { x, z, out, over } = water.ferry, far = (d: number) => [x + d * Math.cos(out), z + d * Math.sin(out)] as const, [mx, mz] = far(-ferry), [bx, bz] = far((front + back) / 2 - ferry);
      taken.push({ x: bx, z: bz, long: (front - back) / 2, wide: half, turn: out });
      (harbour.works ??= []).push([id, round(mx), round(mz), fine(out - Math.PI / 2), round(over)]);
      continue;
    }
    const at = placeWorks(id, want, water, (b) => clear(b) && !taken.some((o) => meet(b, o, 30)));
    if (!at) { lost.push(id); continue; }
    taken.push(...at.boxes); (harbour.works ??= []).push([id, round(at.x), round(at.z), fine(at.turn)]);
  }

  for (const { id: bridge, x, z, out, longFt } of bridgesOfIsle(id)) {
    taken.push({ x, z, long: longFt / 2, wide: 20, turn: out });
    (harbour.works ??= []).push([bridge, round(x), round(z), fine(out - Math.PI / 2)]);
  }

  for (const [id, spots] of Object.entries(port.ashore ?? {})) for (const spot of spots) {
    const at = highest(spot, WORKS[id].land!, water, (b) => clear(b) && !taken.some((o) => meet(b, o, 30)));
    if (!at) { lost.push(id); continue; }
    taken.push(at); (harbour.works ??= []).push([id, round(at.x), round(at.z), fine(Math.atan2(at.x, -at.z))]); // its gate towards the town
  }

  const tied = list(port.tied), widest = Math.max(0, ...tied.map((n) => halves(n)[1])), wide = port.docks === 'stone' ? 26 : 20;
  const step = port.apart ?? Math.max(wide + 4 * Math.min(widest, 22) + 36, 90), many = port.piers ?? 0, IN = 60;
  const piers: Box[] = [];
  // Side by side along the bank. Where something is in the way, such as a bridge, the row goes on beyond it.
  for (let i = 0; i < many * 3 && piers.length < many; i++) for (const shift of [0, 0.35, -0.35]) {
    const row = i < many ? i - (many - 1) / 2 : ((i - many) % 2 ? -1 : 1) * ((many + 1) / 2 + ((i - many) >> 1)), at = water.bank((row + shift) * step + (port.along ?? 0));
    if (!at || port.mouths?.some(([x, z]) => Math.hypot(at.x - x, at.z - z) < 190)) continue;
    let long = Math.round(Math.min(port.long ?? 120, water.across * 0.22) * between(0.85, 1.1));
    const c = Math.cos(at.out), s = Math.sin(at.out), inland = IN + (at.flats ?? 0), of = (l: number): Box => ({ x: at.x + (c * l) / 2, z: at.z + (s * l) / 2, long: l / 2, wide: wide / 2, turn: at.out });
    while (long >= 40 && ![0.35, 0.6, 0.8, 1].every((u) => [-1, 1].every((v) => water.wet(at.x + c * long * u - s * v * 30, at.z + s * long * u + c * v * 30)))) long -= 20;
    const b = of(long);
    if (long < 40 || !clear(b) || taken.some((o) => meet(b, o, 30))) continue;
    taken.push(b); piers.push(b);
    harbour.piers.push([round(at.x - c * inland), round(at.z - s * inland), fine(at.out), long + inland, wide]);
    break;
  }
  // Large ships take the best berths. Each lies along a side of a dock with her bow in or out, or across its end.
  for (const name of tied) {
    const [half, beam] = halves(name), berths: Box[] = [];
    for (const p of piers) {
      for (const side of [-1, 1]) for (let u = p.long - half; u > half - p.long - 40; u -= 22) { const [x, z] = along(p, u, side * (p.wide + beam + 3.5)); berths.push({ x, z, long: half, wide: beam, turn: p.turn + (rng() < 0.65 ? 0 : Math.PI) + between(-0.012, 0.012) }); }
      const [x, z] = along(p, p.long + beam + 3.5, 0); if (half > p.long * 0.8) berths.push({ x, z, long: half, wide: beam, turn: p.turn + (rng() < 0.5 ? 1 : -1) * Math.PI / 2 });
    }
    const free = berths.filter((b) => fits(b, 2, 3)), at = free[Math.floor(rng() ** 1.5 * free.length)];
    if (at) put(name, at, 'furled'); else left[name] = (left[name] ?? 0) + 1;
  }
  // The rest lie off the docks, all swung the same way by the wind or the stream.
  const reach = Math.max(900, Math.min(many * step * 0.75, port.apart ? 4500 : Infinity)) + (water.river ? 500 : 900), deep = Math.min(water.across - 80, water.river ? Infinity : 700 + reach * 1.3), past = Math.max(60, ...piers.map((p) => p.long * 2));
  const loose = (names: Name[], room: number, gap: number, way: Harbour['ships'][number][4], turn: (lie: number) => number, near: number, far: number) => {
    for (const name of names) {
      const [half, beam] = halves(name);
      let done = false;
      for (let tries = 0; tries < 260 && !done; tries++) {
        const grow = 1 + tries / 200, { x, z, lie } = water.off(between(-reach, reach) * grow, near + (Math.max(near + 60, far * grow) - near) * rng() ** 1.3), b: Box = { x, z, long: half, wide: beam, turn: turn(lie) };
        if ((done = fits(b, room, gap))) put(name, b, way);
      }
      if (!done) left[name] = (left[name] ?? 0) + 1;
    }
  };
  loose(list(port.anchor), water.river ? 15 : 90, 70, 'furled', (lie) => lie + between(-0.14, 0.14), past + 50, deep);
  loose(list(port.sailing), water.river ? 15 : 120, 120, 'set', (lie) => lie + (rng() < 0.5 ? Math.PI : 0) + between(-0.2, 0.2), past + 80, deep * 1.1);
  loose(list(port.boats), water.river ? 8 : 40, 24, 'oars', () => between(0, 2 * Math.PI), 50, Math.min(deep, past + 900));
  // Ships of different dates may take the same water, but never that of the ships and docks that are always there.
  const always = taken.length;
  for (const [subject, { anchor, leaving, arriving, burning, wrecks }] of Object.entries(port.dated ?? {})) {
    when = subject; taken.length = always;
    const a = water.off(0, 0), b = water.off(0, 100), out = Math.atan2(b.z - a.z, b.x - a.x);
    loose(list(wrecks), 0, 40, 'wreck', () => between(0, 2 * Math.PI), past * 0.6, deep * 0.9);
    loose(list(burning), 90, 120, 'burning', (lie) => lie + between(-0.3, 0.3), past + 50, deep * 1.3);
    loose(list(anchor), 90, 110, 'furled', (lie) => lie + between(-0.14, 0.14), past + 50, deep * 2.4);
    loose(list(leaving), 120, 260, 'set', () => out + between(-0.25, 0.25), deep * 0.8, deep * 4);
    loose(list(arriving), 120, 260, 'set', () => out + Math.PI + between(-0.25, 0.25), deep * 0.8, deep * 4);
  }
  return { harbour, left, lost };
}

/** Tar Valon's harbours: ships moored by the stern to the wharf round the inside of each. The town brings the
 *  wharf itself: src/kits/tar-valon/harbors.ts. */
function ringed(id: string, port: Port, from: [number, number], water: Water): { harbour: Harbour; left: Many; lost?: string[] } {
  const rng = seeded(hashText(`harbour/${id}`)), loose = layPort(id, { ...port, tied: {}, piers: 0 }, water), { harbour } = loose, names = list(port.tied), EDGE = WALL.thick / 2 + WHARF_FT;
  harbour.downFt = QUAY_FT;
  RINGS.forEach((h, k) => {
    const X = from[0] + h.x * FEET_PER_MILE, Z = from[1] + h.z * FEET_PER_MILE, R = h.r * FEET_PER_MILE, at = (a: number, r: number): [number, number] => [X + r * Math.sin(a), Z + h.out * r * Math.cos(a)];
    const first = 0.24;
    const mine = names.filter((_, i) => i % 2 === k);
    mine.sort(() => rng() - 0.5).forEach((name, i) => {
      const a = first + 0.14 + ((i + 0.3 + 0.4 * rng()) / mine.length) * (2 * Math.PI - 2 * first - 0.28), [x, z] = at(a, R - EDGE - 6 - halves(name)[0]), [cx, cz] = [X - x, Z - z];
      harbour.ships.push([name, Math.round(x), Math.round(z), Math.round(Math.atan2(cz, cx) * 1000) / 1000, 'furled']);
    });
  });
  return loose;
}

/** The ground as towns ask for it. */
const terrainOf = (ground: Ground): Ctx['terrain'] => ({ elevFt: (p) => ground.ft(p), cover: (p) => ({ biome: ground.biome(p), trees: 0, tilled: 0, shore: 0 }), onRefine: () => () => {} });

/** The rivers that ships could be on, or the one named. */
const courses = new WeakMap<Line, Course>();
export const coursesOf = (lines: Line[], lap: number, river?: string) => lines.filter((l) => l.type === 'river' && l.points.length > 1 && (!river || l.id === river)).map((l) => {
  let c = courses.get(l);
  if (!c) courses.set(l, (c = new Course(l, lap, { elevFt: () => 0 })));
  return c;
});
/** Feet: lower ground than this lies under the sea. */
const WET = -0.5;
/** The shore lies up to 200 feet further in on the coarser tiles that the map draws from farther off. A dock has to reach the land on those too. */
const lowest = (ground: Ground, p: XY) => Math.min(ground.ft(p, 11), ground.ft(p));
const cityWalled = (p: Place) => p.type === 'city' && (kits[cultureOf(p)].walled as readonly string[]).includes('city');
/** What a place has to do with water, or null if it is too far from any. */
export function waterAt(ctx: Ctx, ground: Ground, place: Place, all: Line[], { river, sea }: Pick<Port, 'river' | 'sea'> = {}): Water | null {
  const { pos } = place, R = radiusFt(place), lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  let shift: [number, number] = [0, 0];
  for (const steps = standing(ctx, pos, R, !!place.landmark); ;) { const s = steps.next(); if (s.done) { shift = s.value.shift; break; } }
  const roads = linesNear(ctx, pos, R * 2 + 6000).filter((l) => l.type === 'road');
  const world = (x: number, z: number): XY => [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE], local = (p: { x: number; y: number }): [number, number] => { const dx = p.x - pos[0]; return [(dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, (pos[1] - p.y) * FEET_PER_MILE]; };
  // The great bridge of Whitebridge is a model of its own, set across the river as the landmarks layer does it.
  if (place.landmark === whiteBridge.id) {
    const { pos: [x, y], turn, grow } = standAt(whiteBridge, pos, ctx.world.lines.filter((l) => l.type === 'river'), lap), far = (whiteBridge.sizeFt / 2) * grow, [mx, mz] = local({ x, y }), c = Math.cos(turn) * far, s = -Math.sin(turn) * far;
    roads.push({ type: 'road', ax: mx - c, az: mz - s, bx: mx + c, bz: mz + s, half: 60 * grow });
  }
  // The river that runs by, if the town's edge is near its bank. A brook carries no ships.
  const rivers = sea ? [] : coursesOf(all, lap, river);
  let best: { c: Course; s: number; gap: number } | undefined;
  for (const c of rivers) for (const { from, to, minX, minY, maxX, maxY } of c.pieces()) {
    const [x0, z0] = local({ x: (minX + maxX) / 2, y: (minY + maxY) / 2 }), far = R * 2 + 3000;
    if (Math.abs(x0) > far + ((maxX - minX) / 2) * FEET_PER_MILE || Math.abs(z0) > far + ((maxY - minY) / 2) * FEET_PER_MILE) continue;
    for (let s = from, n = Math.max(1, Math.ceil((to - from) / 0.02)), i = 0; i <= n; i++, s = from + ((to - from) * i) / n) {
      const p = c.place(s), [x, z] = local(p), gap = Math.hypot(x - shift[0], z - shift[1]) - p.halfWidth * FEET_PER_MILE;
      if (p.halfWidth * FEET_PER_MILE >= 70 && gap < R + 700 && (!best || gap < best.gap)) best = { c, s, gap };
    }
  }
  if (best) {
    const { c, s } = best, p = c.place(s), [px, pz] = local(p), side = (shift[0] - px) * p.nx - (shift[1] - pz) * p.ny > 0 ? 1 : -1; // left of the stream or right
    const at = (t: number) => c.place(Math.min(c.length, Math.max(0, s + t / FEET_PER_MILE)));
    const edge = (t: number, far: number) => { const q = at(t), [x, z] = local(q), d = q.halfWidth * FEET_PER_MILE - far; return { q, x: x + side * q.nx * d, z: z - side * q.ny * d }; };
    const near: [number, number, number][] = [];
    for (let t = -9000; t <= 9000; t += 60) { const q = at(t); near.push([...local(q), q.halfWidth * FEET_PER_MILE]); }
    // Near its mouth a river lies in a bay wider than its own bed. There the bank is the shore of the bay.
    const tidal = (x: number, z: number) => ground.ft(world(x, z), 11) < WET;
    return {
      river: true, roads, across: 2 * p.halfWidth * FEET_PER_MILE,
      wet: (x, z) => near.some(([a, b, half]) => Math.hypot(x - a, z - b) < half - 4) || tidal(x, z),
      bank(t) {
        const { q, x, z } = edge(t, 0), out = Math.atan2(side * q.ny, -side * q.nx), c = Math.cos(out), s = Math.sin(out);
        let inland = 0; while (inland < 1600 && !(cityWalled(place) && Math.hypot(x - c * inland - shift[0], z - s * inland - shift[1]) < R + 40) && lowest(ground, world(x - c * inland, z - s * inland)) < WET) inland += 15;
        return inland < 1600 ? { x: x - c * inland, z: z - s * inland, out } : null;
      },
      // Bow to the stream, as at anchor. The left of the stream is (nx, ny), so it runs along (ny, -nx).
      off(t, far) { const { q, x, z } = edge(t, far); return { x, z, lie: Math.atan2(-q.nx, -q.ny) }; },
    };
  }
  // The sea, or a lake. The nearest shore with open water before it.
  const known = new Map<number, boolean>(), CELL = 50;
  // A city's wall runs straight on over a cove, and nothing is moored behind it.
  const ringed = cityWalled(place), walled = (x: number, z: number) => ringed && !sea && Math.hypot(x - shift[0], z - shift[1]) < R + 40;
  const wet = (x: number, z: number) => {
    if (walled(x, z)) return false;
    const i = Math.round(x / CELL), j = Math.round(z / CELL), key = i * 100003 + j;
    let v = known.get(key);
    if (v === undefined) { const p = world(i * CELL, j * CELL), b = ground.biome(p); known.set(key, (v = b === Biome.Lake || ground.ft(p, 11) < WET)); }
    return v;
  };
  let way: { a: number; far: number; score: number } | undefined;
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), most = R * 1.5 + 2500;
    for (let d = 0; d < most; d += 60) if (wet(shift[0] + c * d, shift[1] + s * d)) {
      let open = 0;
      for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) for (let e = 300; e <= 3600; e += 300) if (wet(shift[0] + c * d + e * Math.cos(a + b), shift[1] + s * d + e * Math.sin(a + b))) open++;
      const score = d + (60 - open) * 90;
      if (open > 20 && (!way || score < way.score)) way = { a, far: d, score };
      break;
    }
  }
  if (!way) return null;
  const { a, far } = way, c = Math.cos(a), s = Math.sin(a), wind = a + Math.PI + 0.5;
  const bank = (t: number) => {
    const x = shift[0] - s * t, z = shift[1] + c * t;
    for (let d = Math.max(-R, far - 2500); d < far + 1800; d += 25) if (wet(x + c * d, z + s * d) && wet(x + c * (d + 80), z + s * (d + 80))) {
      if (walled(x + c * (d - 30), z + s * (d - 30))) return null;
      let flats = 0;
      while (flats < 500 && !walled(x + c * (d - flats), z + s * (d - flats)) && lowest(ground, world(x + c * (d - flats), z + s * (d - flats))) < 0.5) flats += 15;
      return flats < 500 ? { x: x + c * d, z: z + s * d, out: a, flats } : null;
    }
    return null;
  };
  return { river: false, roads, across: 9000, wet, bank, off: (t, d) => ({ x: shift[0] + c * (far + d) - s * t, z: shift[1] + s * (far + d) + c * t, lie: wind }) };
}

/** The landing by a place of the ferry that world/trade.json puts there. */
function ferryAt(ground: Ground, { id, pos }: Place, world: World): Water['ferry'] {
  const lap = world.meta.xMax - world.meta.xMin;
  const steps = landings(world, { elevFt: (p) => ground.ft(p) });
  let found = steps.next();
  while (!found.done) found = steps.next();
  for (const land of found.value) {
    if (toldOf(land.c)?.near !== id) continue;
    const side = kitSide(land, pos, lap), [x, y] = land.ends[side], on = side ? -1 : 1, dx = x - pos[0];
    return { x: (dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, z: (pos[1] - y) * FEET_PER_MILE, out: Math.atan2(-on * land.dir[1], on * land.dir[0]), over: land.long * FEET_PER_MILE };
  }
  return undefined;
}

/** At a bridge over a small river no ship lies. */
const NO_WATER: Water = { wet: () => false, bank: () => null, off: () => ({ x: 0, z: 0, lie: 0 }), across: 0, river: true, roads: [] };
/** Where the road through a place meets its river. */
function fordAt({ pos }: Place, world: World): Water['ford'] {
  const lap = world.meta.xMax - world.meta.xMin, on = (type: Line['type']) => world.lines.filter((l) => l.type === type && l.points.length > 1).map((l) => new Course(l, lap, { elevFt: () => 0 }));
  const local = (x: number, y: number) => { const dx = x - pos[0]; return { x: (dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, z: (pos[1] - y) * FEET_PER_MILE }; };
  const [best] = crossings(on('road'), on('river'), lap).map((c) => ({ ...local(c.x, c.y), out: Math.atan2(-c.dy, c.dx), wide: 2 * c.river.place(c.downstream).halfWidth * FEET_PER_MILE })).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  return best && Math.hypot(best.x, best.z) < 3000 ? best : undefined;
}

/** Peoples who keep off the water, or whose places nobody lives in. */
const NONE = /aiel|trolloc|blight/;
/** Miles round a port within which a line may matter to it. */
const NEAR = 30;
/** The world as one port sees it: what is said of the place but not how, and the lines that come near. */
function seenFrom({ id, type, pos, status, culture, region, landmark, importance }: Place, world: World, tower?: Place) {
  const lap = world.meta.xMax - world.meta.xMin;
  const lines = world.lines.filter((l) => {
    if (l.type !== 'river' && l.type !== 'road') return false;
    const xs = l.points.map((p) => p[0]), ys = l.points.map((p) => p[1]), x0 = Math.min(...xs) - NEAR, x1 = Math.max(...xs) + NEAR;
    return Math.min(...ys) - NEAR < pos[1] && Math.max(...ys) + NEAR > pos[1] && [-lap, 0, lap].some((k) => x0 < pos[0] + k && x1 > pos[0] + k);
  }).map((l) => ({ id: l.id, type: l.type, importance: l.importance, points: l.points }) as Line);
  return { place: { id, type, pos, status, culture, region, landmark, importance } as Place, world: { meta: { xMin: world.meta.xMin, xMax: world.meta.xMax }, places: [], regions: [], lines } as unknown as World, tower: tower?.pos };
}
export function run(kept: Kept, from: string, root: string, only?: string[]) {
  const file = `${root}/world.json`, world = JSON.parse(readFileSync(file, 'utf8')) as World;
  if (world.meta.maxZoom < 4) { console.log('The world is too coarse for harbours, so it gets none.'); return; }
  const ports = JSON.parse(readFileSync(`${from}/harbours.json`, 'utf8')) as Ports, ground = new Ground(root, world), terrain = terrainOf(ground), white = world.places.find((p) => p.id === 'white-tower');
  const out: Harbour[] = [], wrong: string[] = [];
  for (const id of Object.keys(ports)) if (id !== 'usual' && !world.places.some((p) => p.id === id)) wrong.push(`${id} is not a place of this world`);
  for (const place of world.places) {
    if (only && !only.includes(place.id)) continue;
    const told = ports[place.id], port = told ?? (['city', 'town', 'village'].includes(place.type) && place.status === 'inhabited' && !place.landmark && !NONE.test(place.culture) ? ports.usual[place.type as 'city'] : undefined);
    if (!port || !isTown(place)) { if (told) wrong.push(`${place.id} is no town`); continue; }
    const seen = { port, ...seenFrom(place, world, port.ring ? white : undefined) }, laid = kept.of(`harbour ${place.id}`, seen, ground, () => {
      const { port, place, world, tower } = seen, water = port.crossing ? { ...NO_WATER, ford: fordAt(place, world) } : waterAt({ world, terrain } as Ctx, ground, place, world.lines, port);
      if (!water) return null;
      if (Object.keys(port.works ?? {}).some((w) => WORKS[w].ferry !== undefined)) water.ferry = ferryAt(ground, place, world);
      if (port.ashore) water.land = (x, z) => { const p: XY = [place.pos[0] + x / FEET_PER_MILE, place.pos[1] - z / FEET_PER_MILE], ft = lowest(ground, p); return ft < 4 || ground.biome(p) === Biome.Lake ? null : ft; };
      const done = port.ring && tower ? ringed(place.id, port, [(tower[0] - place.pos[0]) * FEET_PER_MILE, (place.pos[1] - tower[1]) * FEET_PER_MILE], water) : layPort(place.id, port, water);
      return { ...done, river: water.river, across: water.across };
    });
    if (!laid) { if (told) wrong.push(`${place.id} has no water near it`); continue; }
    const { harbour, left, river, across, lost = [] } = laid;
    for (const w of lost) wrong.push(`${place.id} has no room for ${w}`);
    if (told && (port.piers ?? 0) > 0 && !harbour.piers.length) wrong.push(`${place.id} has no room for a dock`);
    if (harbour.piers.length || harbour.ships.length || harbour.works) out.push(harbour);
    if (told || harbour.ships.length) console.log(`${place.id}: ${river ? `river, ${Math.round(across)} ft` : 'open water'}, ${harbour.works?.length ? `${harbour.works.map((w) => w[0]).join(', ')}, ` : ''}${harbour.piers.length} docks, ${harbour.ships.length} ships and boats${Object.keys(left).length ? `, no room for ${JSON.stringify(left)}` : ''}`);
  }
  // A place that has moved elsewhere must not hold up the whole map.
  for (const w of wrong) console.log(`Warning: harbours: ${w}`);
  world.harbours = out;
  writeFileSync(file, JSON.stringify(world));
  console.log(`${out.length} harbours`);
}
