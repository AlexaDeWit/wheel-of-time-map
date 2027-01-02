// Lays every road of a baked world again, along the land as the map draws it. See docs/WORLD.md, "Roads".
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { Biome, FEET_PER_MILE, type Line, type World, type XY } from '../../src/contracts';
import { stretchesInside } from '../../src/core/pad';
import { padsOf } from '../../src/core/pads';
import { TILE_STRIDE, tileKey, tilePath, tileSize, type TileId } from '../../src/core/tiles';
import { Channels } from '../../src/layers/terrain/channels';
import { noise } from '../../src/core/noise';
import { prepare, type Grown } from '../../src/layers/terrain/prepare';
import { ReliefMap } from '../../src/layers/terrain/relief';
import { Course } from '../../src/layers/water/course';
import { movedFrom } from '../harbours/ashore';
import { bridgesOf, isOn, lanes, through, type Bridge } from './doors';
import { beside, broadWay, closeWay, ease, grade, thin, worn, type Land, type Point } from './route';

/** Depths of the ground that the broad way, a way through easy country and one through mountains are found on: a sample
 *  every 1,500, 750 and 375 feet. */
const BROAD = 7, EASY = 8, HARD = 9;
/** The steepest a road is built, and the miles at each end over which it comes back to the ground as it is. */
const MOST = 0.1, END = 1;
const AHEAD = 60, KEEP = 40; // miles worked out at a time, and how many of them are kept
/** Causeways cross a marsh in the straightest line, and the books name both for it. */
const STRAIGHT = /causeway/;

export type Lines = Pick<Line, 'id' | 'type' | 'points'>[];

/** The ground of a baked world at any depth, as the map grows it. */
export class Ground {
  private readonly made = new Map<string, Grown>();
  private readonly pads; private readonly channels; private readonly relief; private readonly lap: number;
  /** Stretches of river by cell of one mile: both ends and half the width. */
  private readonly rivers = new Map<string, [number, number, number, number, number][]>();
  /** Cells of an eighth of a mile with a road in them. */
  private readonly trodden = new Set<string>();

  constructor(private readonly root: string, private readonly world: World) {
    this.pads = [...padsOf(world).values()];
    this.channels = new Channels(world);
    this.relief = new ReliefMap(world);
    this.lap = world.meta.xMax - world.meta.xMin;
    for (const l of world.lines) if (l.type === 'river' && l.points.length > 1) {
      const c = new Course(l, this.lap, { elevFt: () => 0 }), n = Math.ceil(c.length / 0.25);
      for (let k = 0; k < n; k++) {
        const a = c.place((c.length * k) / n), b = c.place((c.length * (k + 1)) / n);
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
          const key = this.cell(Math.floor(a.x) + i, Math.floor(a.y) + j), list = this.rivers.get(key), one = [a.x, a.y, b.x, b.y, a.halfWidth] as [number, number, number, number, number];
          if (list) list.push(one); else this.rivers.set(key, [one]);
        }
      }
    }
  }
  private cell(i: number, j: number) { return `${((i % this.lap) + this.lap) % this.lap}/${j}`; }

  private tile(id: TileId): Grown {
    const key = tileKey(id), old = this.made.get(key);
    if (old) return old;
    const hash = this.world.meta.tiles[key], png = hash ? new Uint8Array(readFileSync(`${this.root}/${tilePath(id, hash)}`)) : null;
    const parent = png ? null : this.tile({ z: id.z - 1, tx: id.tx >> 1, ty: id.ty >> 1 });
    const { data } = prepare({ id, png, parent, open: 0, plain: false, pads: this.pads, channels: this.channels.near(id), relief: this.relief.near(id) });
    if (this.made.size > 400) this.made.clear();
    this.made.set(key, data);
    return data;
  }
  /** The tile's arrays and the index of a sample of a depth's grid. */
  private at(z: number, i: number, j: number): [Grown, number] {
    const all = Math.round(this.lap / (tileSize(z) / 256)), first = Math.round(this.world.meta.xMin / (tileSize(z) / 256)), x = ((((i - first) % all) + all) % all) + first;
    const tx = x >> 8, ty = (j - 1) >> 8;
    return [this.tile({ z, tx, ty }), ((ty + 1) * 256 - j + 1) * TILE_STRIDE + x - tx * 256 + 1];
  }
  /** Height at a point on the finest of these depths, or on another. */
  ft([x, y]: XY, z = HARD): number {
    const s = tileSize(z) / 256, i = Math.floor(x / s), j = Math.floor(y / s), u = x / s - i, v = y / s - j;
    const at = (a: number, b: number) => { const [d, n] = this.at(z, i + a, j + b); return d.heightFt[n]; };
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  }
  /** What the ground is at a point. */
  biome([x, y]: XY): Biome {
    const s = tileSize(HARD) / 256, [d, n] = this.at(HARD, Math.round(x / s), Math.round(y / s));
    return d.biome[n];
  }
  /** Sea or a lake, and not just a river. */
  isSea([x, y]: XY): boolean {
    const s = tileSize(HARD) / 256, [d, n] = this.at(HARD, Math.round(x / s), Math.round(y / s)), b = d.biome[n];
    return (b === Biome.Ocean || b === Biome.Shallows || b === Biome.Lake) && this.river(x, y)[0] > 0.3;
  }
  /** Miles from the edge of the nearest river, and that river's width. */
  private river(x: number, y: number): [off: number, width: number] {
    let off = Infinity, width = 0;
    for (const [ax, ay, bx, by, half] of this.rivers.get(this.cell(Math.floor(x), Math.floor(y))) ?? []) {
      const px = x - Math.round((x - ax) / this.lap) * this.lap, dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((px - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - ax - t * dx, y - ay - t * dy) - half;
      if (d < off) { off = d; width = 2 * half; }
    }
    return [off, width];
  }
  /** Later roads like to join this one. */
  tread(line: Point[]) { for (const [x, y] of ease(line.map(([x, y]) => [x, y]), 0.06, 0)) this.trodden.add(this.cell(Math.round(x * 8), Math.round(y * 8))); }

  land(z: number): Land {
    const step = tileSize(z) / 256, bank = Math.max(0.13, step);
    return {
      step,
      ft: (i, j) => { const [d, n] = this.at(z, i, j); return d.heightFt[n]; },
      toll: (i, j) => {
        const [d, n] = this.at(z, i, j), b = d.biome[n], x = i * step, y = j * step;
        const [off, width] = this.river(x, y);
        // A bridge or a ferry is worth a few miles' detour, and a road keeps off the bank.
        if (off < bank) return 1 + (2 + 25 * width) / (2 * bank + width);
        if (b === Biome.Ocean || b === Biome.Shallows || b === Biome.Lake) return 60;
        if (this.trodden.has(this.cell(Math.round(x * 8), Math.round(y * 8)))) return 0.7;
        const h = d.heightFt, run = 2 * step * FEET_PER_MILE, slope = Math.hypot(h[n + 1] - h[n - 1], h[n + TILE_STRIDE] - h[n - TILE_STRIDE]) / run;
        const soil = b === Biome.Swamp || b === Biome.Drowned ? 2.5 : b === Biome.Snow ? 1.6 : b === Biome.Rock || b === Biome.Jungle ? 1.3 : b === Biome.Forest || b === Biome.Conifer ? 1.1 : 1;
        // Fields, soft ground and old habit: what bends a road where the land is level. Ours, as the books say nothing of it.
        return soil * (off < 1 ? 1.25 : 1) * (1 + 0.5 * slope + 0.5 * (1 + noise(x / 5, y / 5, 977)) + 0.2 * noise(x / 1.6, y / 1.6, 978));
      },
    };
  }
}

const length = (line: ArrayLike<number>[]) => line.reduce((sum, p, n) => sum + (n ? Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1]) : 0), 0);

/** How steep the steeper part of the land along a line is. */
function steepness(land: Land, line: XY[]): number {
  const all = line.map(([x, y]) => {
    const i = Math.round(x / land.step), j = Math.round(y / land.step), run = 2 * land.step * FEET_PER_MILE;
    return Math.hypot(land.ft(i + 1, j) - land.ft(i - 1, j), land.ft(i, j + 1) - land.ft(i, j - 1)) / run;
  }).sort((a, b) => a - b);
  return all[Math.floor(all.length * 0.8)];
}

/** One stretch between two places. `line` has the points in between that only say roughly where it runs. */
export function lay(ground: Ground, line: XY[]): Point[] {
  const miles = length(line), broad = ease(broadWay(beside(ground.land(BROAD), line), line, Math.min(25, 3 + miles * 0.2)), 0.25, 8);
  broad[0] = line[0]; broad[broad.length - 1] = line.at(-1)!;
  const out: XY[] = [], close: number[] = [];
  let at = 0, start = broad[0], heading = -1;
  for (;;) {
    let end = at;
    for (let sum = 0; end < broad.length - 1 && sum < AHEAD; end++) sum += Math.hypot(broad[end + 1][0] - broad[end][0], broad[end + 1][1] - broad[end][1]);
    const last = end === broad.length - 1, part = [start, ...broad.slice(at + 1, end + 1)];
    const hard = steepness(ground.land(EASY), part) > 0.1, land = hard ? worn(ground.land(HARD)) : ground.land(EASY);
    const way = closeWay(land, part, hard ? 2 : 1, heading);
    let cut = way.points.length - 1, next = broad.length - 1;
    if (!last) {
      // Keep what is surely far enough from the made-up end, and go on from there.
      next = at;
      for (let sum = 0; sum < KEEP; next++) sum += Math.hypot(broad[next + 1][0] - broad[next][0], broad[next + 1][1] - broad[next][1]);
      let least = Infinity;
      way.points.forEach(([x, y], n) => { const d = Math.hypot(x - broad[next][0], y - broad[next][1]); if (d < least) { least = d; cut = n; } });
    }
    const piece = way.points.slice(0, cut + 1);
    out.push(...ease(piece, 0.0625, hard ? 3 : 8).slice(out.length ? 1 : 0));
    while (close.length < out.length) close.push(hard ? 0.02 : 0.05);
    if (last) break;
    at = next; start = piece.at(-1)!; heading = way.headings[cut];
  }
  out[0] = line[0]; out[out.length - 1] = line.at(-1)!;
  return level(ground, out, close);
}

/** Miles between points at most, and by how much the curve that the map draws through them may leave the straight line. */
const LONGEST = 2, STRAY = 0.04;
/** The farthest the drawn curve strays from the straight line, for each stretch between two points. */
export function strays(line: Point[]): number[] {
  const c = new Course({ id: '', name: '', type: 'road', importance: 5, confidence: 'low', points: line.map((p) => [...p, 0]) }, 1e9, { elevFt: () => 0 });
  return c.pieces().map(({ from, to }, n) => {
    const [ax, ay] = line[n], dx = line[n + 1][0] - ax, dy = line[n + 1][1] - ay, run = Math.hypot(dx, dy) || 1;
    return Math.max(...[0.2, 0.35, 0.5, 0.65, 0.8].map((t) => { const p = c.place(from + (to - from) * t); return Math.abs((p.x - ax) * dy - (p.y - ay) * dx) / run; }));
  });
}
/** Puts points back until the drawn curve keeps to the way. Close to the ends above all, where another stretch may join at an angle. */
function fill(all: Point[], some: Point[]): Point[] {
  const at = new Map(all.map((p, n) => [p, n]));
  for (let round = 0; round < 12; round++) {
    const off = strays(some), out = [some[0]];
    for (let n = 1; n < some.length; n++) {
      const a = at.get(some[n - 1])!, b = at.get(some[n])!, long = Math.hypot(some[n][0] - some[n - 1][0], some[n][1] - some[n - 1][1]) > (n === 1 || n === some.length - 1 ? 0.3 : LONGEST);
      if (b - a > 1 && (long || off[n - 1] > STRAY)) out.push(all[(a + b) >> 1]);
      out.push(some[n]);
    }
    if (out.length === some.length) break;
    some = out;
  }
  return some;
}

/** The heights the road is built at, and no more points than that takes. */
function level(ground: Ground, line: XY[], off: number[]): Point[] {
  const own = line.map((p) => ground.ft(p)), ft = grade(line, own, MOST), run = [0];
  for (let n = 1; n < line.length; n++) run.push(run[n - 1] + Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]));
  const first = own[0] - ft[0], last = own[own.length - 1] - ft[ft.length - 1], share = (miles: number) => Math.max(0, 1 - miles / END);
  const all = line.map(([x, y], n): Point => [x, y, ft[n] + first * share(run[n]) + last * share(run.at(-1)! - run[n])]);
  return fill(all, thin(all, off));
}

/** Roads as they were given, before the bake drew them. */
export function given(folder: string): Lines {
  const read = (path: string): Lines => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []);
  const areas = existsSync(`${folder}/areas`) ? readdirSync(`${folder}/areas`, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
  return [read(`${folder}/skeleton/lines.json`), ...areas.map((a) => read(`${folder}/areas/${a}/lines.json`))].flat().filter((l) => l.type === 'road');
}

/** What the books and the plan say of a road must still hold: the places on it in their order, how far it is, and that it can be driven. */
export function faults(id: string, given: XY[], laid: Point[], isPlace: (p: XY) => boolean): string[] {
  const out: string[] = [];
  let from = 0;
  for (const p of given) if (isPlace(p) || p === given[0] || p === given.at(-1)) {
    const n = laid.findIndex(([x, y], k) => k >= from && Math.hypot(x - p[0], y - p[1]) < 0.02);
    if (n < 0) out.push(`${id} misses the place at ${p}`); else from = n;
  }
  const share = length(laid) / length(given);
  // The distances were worked out for roads 1.15 times as long as the straight line: tools/solve/speeds.json.
  if (length(given) > 60 && share > 1.25) out.push(`${id} is ${share.toFixed(2)} times as long as it was given`);
  const astray = Math.max(...strays(laid));
  if (astray > 0.15) out.push(`${id} is drawn ${astray.toFixed(2)} miles off its way`);
  const steep = laid.slice(1).filter((p, n) => Math.abs(p[2] - laid[n][2]) > 50 + 0.2 * FEET_PER_MILE * Math.hypot(p[0] - laid[n][0], p[1] - laid[n][1])).length;
  if (steep) out.push(`${id} is too steep in ${steep} stretches`);
  return out;
}

/** Roads that come to water and find no way over it. A narrow river gets a plain bridge and a wide one a ferry, in
 *  src/layers/roads/. So what is left is a landmark's own water, where its bridge must stand, and the sea and lakes. */
export function stranded(world: World, bridges: readonly Bridge[], isSea: (p: XY) => boolean): string[] {
  const out: string[] = [], lap = world.meta.xMax - world.meta.xMin, pads = [...padsOf(world).values()];
  for (const l of world.lines) if (l.type === 'road' && !STRAIGHT.test(l.id)) {
    const c = new Course(l, lap, { elevFt: () => 0 }), at = (s: number): XY => { const { x, y } = c.place(s); return [x, y]; };
    const say = (what: string, [x, y]: XY) => out.push(`${l.id} ${what} at ${x.toFixed(1)}, ${y.toFixed(1)}`);
    for (const [from, to] of stretchesInside(pads, c.length, (s) => c.place(s))) for (const s of [from, to]) if (s > 0.05 && s < c.length - 0.05) {
      const p = at(s), off = Math.min(...bridges.map(({ outer: [ax, ay], inner: [bx, by] }) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy); }));
      if (off > 0.05) say('stops at the water with no bridge', p);
    }
    for (let s = 0.5, wet = 0; s < c.length; s += 0.25) { wet = isSea(at(s)) ? wet + 1 : 0; if (wet === 3) say('runs into open water', at(s)); }
  }
  return out;
}

/** Straight over a bridge. The landmark draws that stretch itself. */
function across(ground: Ground, a: XY, b: XY): Point[] {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2), from = ground.ft(a), to = ground.ft(b);
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, from + ((to - from) * i) / n]);
}

export function run(from: string, root: string, only?: string[]) {
  const file = `${root}/world.json`, world = JSON.parse(readFileSync(file, 'utf8')) as World;
  if (world.meta.maxZoom < 4) { console.log('The world is too coarse to lay roads on, so they stay as the bake drew them.'); return; }
  const moved = movedFrom(from, world), put = (p: number[]) => { const m = moved.find(({ was }) => Math.hypot(was[0] - p[0], was[1] - p[1]) < 0.02); return m ? [...m.now, ...p.slice(2)] : p; };
  const bridges = bridgesOf(world), all = given(from).map((l) => ({ ...l, points: l.points.map(put) }));
  const more = lanes(bridges, all.map((l) => through(l.points.map(([x, y]): XY => [x, y]), bridges).map((s) => s.at)), world.places);
  // A second run starts from what the first one wrote.
  for (const l of more) { const n = world.lines.findIndex((w) => w.id === l.id); if (n < 0) world.lines.push(l); else world.lines[n] = l; }
  const ground = new Ground(root, world);
  const places = world.places.map((p) => p.pos), isPlace = ([x, y]: XY) => places.some(([a, b]) => Math.hypot(a - x, b - y) < 0.6);
  // The great roads first: the lesser ones join them.
  const roads = [...all, ...more].filter((l) => l.points.length > 1 && !STRAIGHT.test(l.id) && (!only || only.includes(l.id)))
    .map((l) => ({ id: l.id, points: l.points, line: world.lines.find((w) => w.id === l.id)! })).sort((a, b) => a.line.importance - b.line.importance || (a.id < b.id ? -1 : 1));
  const wrong: string[] = [], laid = new Map<string, Point[]>();
  for (const { id, points, line } of roads) {
    const began = Date.now(), stops = through(points.map(([x, y]): XY => [x, y]), bridges), at = stops.map((s) => s.at), out: Point[] = [], isStop = (p: XY) => isPlace(p) || bridges.some((b) => isOn(b, p));
    for (let a = 0, b = 1; b < at.length; b++) {
      if (b < at.length - 1 && !isStop(at[b])) continue;
      const key = at.slice(a, b + 1).join(' '), back = at.slice(a, b + 1).reverse().join(' ');
      let way = laid.get(key);
      if (!way) { way = stops[b].over ? across(ground, at[a], at[b]) : lay(ground, at.slice(a, b + 1)); laid.set(key, way); laid.set(back, [...way].reverse()); ground.tread(way); }
      out.push(...way.slice(out.length ? 1 : 0));
      a = b;
    }
    const width = points[0][3] ?? 0, before = length(line.points);
    line.points = out.map(([x, y, ft]) => [+x.toFixed(3), +y.toFixed(3), Math.max(0, Math.round(ft)), width]);
    wrong.push(...faults(id, at, out, isStop));
    console.log(`${id}: ${Math.round(length(at))} miles as given, ${Math.round(before)} as baked, ${Math.round(length(out))} as laid, ${out.length} points, ${((Date.now() - began) / 1000).toFixed(1)} s`);
  }
  wrong.push(...stranded(world, bridges, (p) => ground.isSea(p)));
  if (wrong.length) throw new Error(`Roads went wrong:\n  ${wrong.join('\n  ')}`);
  writeFileSync(file, JSON.stringify(world));
}
