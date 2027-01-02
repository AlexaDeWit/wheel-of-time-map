// Lays out the docks, ships and boats of every port of a baked world: where there is water for them, on the ground as the map
// draws it. What belongs where is in world/harbours.json. See docs/WORLD.md, "Harbours".
import { readFileSync, writeFileSync } from 'node:fs';
import { Biome, FEET_PER_MILE, type Ctx, type Harbour, type Line, type Place, type World, type XY } from '../../src/contracts';
import { SHIPS, type Name } from '../../src/kits/ships/vessels';
import { HARBOURS as RINGS, QUAY_FT, WALL, WHARF_FT } from '../../src/landmarks/white-tower/plan';
import { hashText, seeded } from '../../src/layers/settlements/random';
import { distance, linesNear, standing, type Stretch } from '../../src/layers/settlements/stand';
import { isTown, radiusFt } from '../../src/layers/settlements/size';
import { standAt } from '../../src/layers/landmarks/place';
import { whiteBridge } from '../../src/landmarks/white-bridge/plan';
import { Course } from '../../src/layers/water/course';
import { Ground } from '../roads/ground';
import type { Kept } from '../roads/kept';

type Many = Partial<Record<Name, number>>;
export interface Port { docks: 'stone' | 'wood'; /** The river it lies on, where the nearest one is another. */ river?: string; /** It lies on the sea, though a river comes out beside it. Its shore is drawn by hand round it in tools/solve/design.py, so the town stays where it is. */ sea?: boolean; piers?: number; long?: number; /** Feet from one dock to the next, where they line a whole quay. */ apart?: number; /** Feet by which the row of docks is moved along the shore, to the right as one looks out. */ along?: number; /** Mouths of the town's canals, in feet from its middle, east and south. No dock stands before one. */ mouths?: [number, number][]; /** Docks run round the inside of Tar Valon's two harbours. */ ring?: boolean; tied?: Many; anchor?: Many; sailing?: Many; boats?: Many; /** Ships that are there for only a part of the story, by the subject of src/story/changes.ts that tells when. */ dated?: Record<string, { anchor?: Many; /** Under sail, out to sea. */ leaving?: Many; /** Under sail, in from the sea. */ arriving?: Many; burning?: Many; /** Burned out, and aground in the shallows. */ wrecks?: Many }> }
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
  bank(t: number): { x: number; z: number; out: number } | null;
  /** A point `t` along and `far` off the bank, and the way a ship lies there at anchor. */
  off(t: number, far: number): { x: number; z: number; lie: number };
  /** Room from the bank to the other one, or to the edge of what is looked at. */
  across: number;
  river: boolean;
  /** Roads over it. */
  roads: Stretch[];
}
const list = (many: Many = {}) => (Object.entries(many) as [Name, number][]).flatMap(([name, n]) => Array<Name>(n).fill(name)).sort((a, b) => halves(b)[0] - halves(a)[0]);

/** Puts a port in its water. What finds no room is left out, and counted in `left`. */
export function layPort(id: string, port: Port, water: Water): { harbour: Harbour; left: Many } {
  const rng = seeded(hashText(`harbour/${id}`)), between = (a: number, b: number) => a + (b - a) * rng();
  const harbour: Harbour = { place: id, docks: port.docks, piers: [], ships: [] }, taken: Box[] = [], left: Many = {};
  const clear = (b: Box) => !water.roads.some((r) => [-1, 0, 1].some((k) => distance(r, ...along(b, k * b.long, 0)) < r.half + b.wide + 60));
  /** All of it, and some water round it. */
  const swims = (b: Box, room: number) => [-1, -0.5, 0, 0.5, 1].every((u) => [-1, 0, 1].every((v) => water.wet(...along(b, u * (b.long + room), v * (b.wide + room)))));
  const fits = (b: Box, room: number, gap: number) => swims(b, room) && clear(b) && !taken.some((o) => meet(b, o, gap));
  const round = (v: number) => Math.round(v), fine = (v: number) => Math.round(v * 1000) / 1000;
  let when: string | undefined;
  const put = (name: Name, b: Box, way: Harbour['ships'][number][4]) => { taken.push(b); const at = [name, round(b.x), round(b.z), fine(b.turn), way] as const; harbour.ships.push(when ? [...at, when] : [...at]); };

  const tied = list(port.tied), widest = Math.max(0, ...tied.map((n) => halves(n)[1])), wide = port.docks === 'stone' ? 26 : 20;
  const step = port.apart ?? Math.max(wide + 4 * Math.min(widest, 22) + 36, 90), many = port.piers ?? 0, IN = 60;
  const piers: Box[] = [];
  // Side by side along the bank. Where something is in the way, such as a bridge, the row goes on beyond it.
  for (let i = 0; i < many * 3 && piers.length < many; i++) for (const shift of [0, 0.35, -0.35]) {
    const row = i < many ? i - (many - 1) / 2 : ((i - many) % 2 ? -1 : 1) * ((many + 1) / 2 + ((i - many) >> 1)), at = water.bank((row + shift) * step + (port.along ?? 0));
    if (!at || port.mouths?.some(([x, z]) => Math.hypot(at.x - x, at.z - z) < 190)) continue;
    let long = Math.round(Math.min(port.long ?? 120, water.across * 0.22) * between(0.85, 1.1));
    const c = Math.cos(at.out), s = Math.sin(at.out), of = (l: number): Box => ({ x: at.x + (c * l) / 2, z: at.z + (s * l) / 2, long: l / 2, wide: wide / 2, turn: at.out });
    while (long >= 40 && ![0.35, 0.6, 0.8, 1].every((u) => [-1, 1].every((v) => water.wet(at.x + c * long * u - s * v * 30, at.z + s * long * u + c * v * 30)))) long -= 20;
    const b = of(long);
    if (long < 40 || !clear(b) || taken.some((o) => meet(b, o, 30))) continue;
    taken.push(b); piers.push(b);
    harbour.piers.push([round(at.x - c * IN), round(at.z - s * IN), fine(at.out), long + IN, wide]);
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
  return { harbour, left };
}

/** Tar Valon's harbours: ships moored by the stern to the wharf round the inside of each. The town brings the
 *  wharf itself: src/kits/tar-valon/harbors.ts. */
function ringed(id: string, port: Port, from: [number, number], water: Water): { harbour: Harbour; left: Many } {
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
    return {
      river: true, roads, across: 2 * p.halfWidth * FEET_PER_MILE,
      wet: (x, z) => near.some(([a, b, half]) => Math.hypot(x - a, z - b) < half - 4),
      bank(t) { const { q, x, z } = edge(t, 0); return { x, z, out: Math.atan2(side * q.ny, -side * q.nx) }; },
      // Bow to the stream, as at anchor. The left of the stream is (nx, ny), so it runs along (ny, -nx).
      off(t, far) { const { q, x, z } = edge(t, far); return { x, z, lie: Math.atan2(-q.nx, -q.ny) }; },
    };
  }
  // The sea, or a lake. The nearest shore with open water before it.
  const known = new Map<number, boolean>(), CELL = 50;
  // A city's wall runs straight on over a cove, and nothing is moored behind it.
  const walled = (x: number, z: number) => place.type === 'city' && !sea && Math.hypot(x - shift[0], z - shift[1]) < R + 40;
  const wet = (x: number, z: number) => {
    if (walled(x, z)) return false;
    const i = Math.round(x / CELL), j = Math.round(z / CELL), key = i * 100003 + j;
    let v = known.get(key);
    if (v === undefined) { const p = world(i * CELL, j * CELL), b = ground.biome(p); known.set(key, (v = b === Biome.Lake || ground.ft(p, 11) < -1.5)); }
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
    for (let d = Math.max(-R, far - 2500); d < far + 1800; d += 25) if (wet(x + c * d, z + s * d) && wet(x + c * (d + 80), z + s * (d + 80))) return walled(x + c * (d - 30), z + s * (d - 30)) ? null : { x: x + c * d, z: z + s * d, out: a };
    return null;
  };
  return { river: false, roads, across: 9000, wet, bank, off: (t, d) => ({ x: shift[0] + c * (far + d) - s * t, z: shift[1] + s * (far + d) + c * t, lie: wind }) };
}

/** Peoples who keep off the water, or whose places nobody lives in. */
const NONE = /aiel|trolloc|blight/;
/** Miles round a port within which a line may matter to it. */
const NEAR = 30;
/** The world as one port sees it: what is said of the place but not how, and the lines that come near. */
function seenFrom({ id, type, pos, status, culture, landmark, importance }: Place, world: World, tower?: Place) {
  const lap = world.meta.xMax - world.meta.xMin;
  const lines = world.lines.filter((l) => {
    if (l.type !== 'river' && l.type !== 'road') return false;
    const xs = l.points.map((p) => p[0]), ys = l.points.map((p) => p[1]), x0 = Math.min(...xs) - NEAR, x1 = Math.max(...xs) + NEAR;
    return Math.min(...ys) - NEAR < pos[1] && Math.max(...ys) + NEAR > pos[1] && [-lap, 0, lap].some((k) => x0 < pos[0] + k && x1 > pos[0] + k);
  }).map((l) => ({ id: l.id, type: l.type, importance: l.importance, points: l.points }) as Line);
  return { place: { id, type, pos, status, culture, landmark, importance } as Place, world: { meta: { xMin: world.meta.xMin, xMax: world.meta.xMax }, places: [], regions: [], lines } as unknown as World, tower: tower?.pos };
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
      const { port, place, world, tower } = seen, water = waterAt({ world, terrain } as Ctx, ground, place, world.lines, port);
      if (!water) return null;
      const done = port.ring && tower ? ringed(place.id, port, [(tower[0] - place.pos[0]) * FEET_PER_MILE, (place.pos[1] - tower[1]) * FEET_PER_MILE], water) : layPort(place.id, port, water);
      return { ...done, river: water.river, across: water.across };
    });
    if (!laid) { if (told) wrong.push(`${place.id} has no water near it`); continue; }
    const { harbour, left, river, across } = laid;
    if (told && (port.piers ?? 0) > 0 && !harbour.piers.length) wrong.push(`${place.id} has no room for a dock`);
    if (harbour.piers.length || harbour.ships.length) out.push(harbour);
    if (told || harbour.ships.length) console.log(`${place.id}: ${river ? `river, ${Math.round(across)} ft` : 'open water'}, ${harbour.piers.length} docks, ${harbour.ships.length} ships and boats${Object.keys(left).length ? `, no room for ${JSON.stringify(left)}` : ''}`);
  }
  // A place that has moved elsewhere must not hold up the whole map.
  for (const w of wrong) console.log(`Warning: harbours: ${w}`);
  world.harbours = out;
  writeFileSync(file, JSON.stringify(world));
  console.log(`${out.length} harbours`);
}
