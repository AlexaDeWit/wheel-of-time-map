// Finds the ways of ships over the open sea, from the coasts of a baked world: npm run roads -- --lanes. See docs/WORLD.md, "Sea lanes".
import { readFileSync, writeFileSync } from 'node:fs';
import { FEET_PER_MILE, type World, type XY } from '../../src/contracts';
import { WORKS } from '../../src/layers/settlements/works';
import { sea } from '../../world/trade.json';
import { SORTS, fields } from '../../src/layers/traffic/rounds';
import { wayfarers } from '../../src/layers/traffic/stretches';
import { Timetable, wide } from '../../src/layers/traffic/timetable';
import { Ground } from './ground';
import type { Kept } from './kept';
import { shoals } from './shoals';

/** Miles across one cell of the chart. */
const CELL = 2;
/** Miles off the land: a master likes this much water, and will not take less than this. Near a port there is no choice. */
const LIKES = 14, LEAST = 3, PORT = 30;
/** Miles between the points of a finished lane. */
const STEP = 8;

/** Cells of land and water, and how far each is from the nearest land. */
export class Chart {
  readonly cols: number; readonly rows: number;
  readonly off: Float32Array;
  constructor(rings: XY[][], readonly x0: number, readonly y0: number, x1: number, y1: number, readonly cell = CELL) {
    this.cols = Math.ceil((x1 - x0) / cell); this.rows = Math.ceil((y1 - y0) / cell);
    const { cols, rows } = this, off = (this.off = new Float32Array(cols * rows).fill(1e6)), cuts: number[][] = Array.from({ length: rows }, () => []);
    for (const ring of rings) for (let i = 0; i < ring.length; i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], lo = Math.min(ay, by), hi = Math.max(ay, by);
      for (let r = Math.max(0, Math.ceil((lo - y0) / cell - 0.5)); r < rows; r++) {
        const y = y0 + (r + 0.5) * cell;
        if (y >= hi) break;
        if (y >= lo) cuts[r].push(ax + ((bx - ax) * (y - ay)) / (by - ay));
      }
      // The line of the coast itself is land, or a narrow spit would fall between two rows.
      for (let n = Math.ceil(Math.hypot(bx - ax, by - ay) / cell) + 1, k = 0; k <= n; k++) { const j = this.index([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]); if (j >= 0) off[j] = 0; }
    }
    cuts.forEach((at, r) => { at.sort((a, b) => a - b); for (let i = 0; i + 1 < at.length; i += 2) for (let c = Math.max(0, Math.ceil((at[i] - x0) / cell - 0.5)); c < cols && x0 + (c + 0.5) * cell < at[i + 1]; c++) off[r * cols + c] = 0; });
    const near = (j: number, c: number, r: number, far: number) => { if (c >= 0 && c < cols && r >= 0 && r < rows) off[j] = Math.min(off[j], off[r * cols + c] + far * cell); };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const j = r * cols + c; near(j, c - 1, r, 1); near(j, c, r - 1, 1); near(j, c - 1, r - 1, Math.SQRT2); near(j, c + 1, r - 1, Math.SQRT2); }
    for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) { const j = r * cols + c; near(j, c + 1, r, 1); near(j, c, r + 1, 1); near(j, c + 1, r + 1, Math.SQRT2); near(j, c - 1, r + 1, Math.SQRT2); }
  }
  private sea?: Uint8Array;
  /** Is it on the open sea, and not in a lake or a lagoon that the chart is too coarse to lead out of? */
  open(j: number): boolean {
    if (!this.sea) {
      const sea = (this.sea = new Uint8Array(this.off.length)), todo = [this.off.reduce((best, v, i) => (v > this.off[best] ? i : best), 0)];
      sea[todo[0]] = 1;
      while (todo.length) { const i = todo.pop()!, c = i % this.cols; for (const k of [c ? i - 1 : -1, c < this.cols - 1 ? i + 1 : -1, i - this.cols, i + this.cols]) if (k >= 0 && k < sea.length && !sea[k] && this.off[k] > 0) { sea[k] = 1; todo.push(k); } }
    }
    return !!this.sea[j];
  }
  index([x, y]: XY): number { const c = Math.floor((x - this.x0) / this.cell), r = Math.floor((y - this.y0) / this.cell); return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c; }
  at(j: number): XY { return [this.x0 + ((j % this.cols) + 0.5) * this.cell, this.y0 + (Math.floor(j / this.cols) + 0.5) * this.cell]; }
  /** Miles from a point to the nearest land, to within a cell. */
  clear(p: XY): number { const j = this.index(p); return j < 0 ? 0 : this.off[j]; }
}

/** The way from one water to another, or null. `near` are the ports, round which it may come close to land. */
export function way(chart: Chart, from: XY, to: XY, likes = LIKES, leastOff = LEAST): XY[] | null {
  const { cols, off, cell } = chart, start = chart.index(from), goal = chart.index(to), [gx, gy] = to;
  const port = (p: XY) => Math.min(Math.hypot(p[0] - from[0], p[1] - from[1]), Math.hypot(p[0] - gx, p[1] - gy));
  const least = (p: XY) => Math.min(leastOff, (port(p) / PORT) * leastOff), wants = (p: XY) => Math.min(likes, Math.max(LEAST, port(p) * 0.5));
  const cost = (p: XY, clear: number) => 1 + 3 * Math.max(0, 1 - clear / wants(p)) ** 2;
  const best = new Map<number, number>([[start, 0]]), back = new Map<number, number>(), heap: [number, number][] = [[0, start]], done = new Set<number>();
  const push = (e: [number, number]) => { let i = heap.push(e) - 1; while (i) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
  while (heap.length) {
    const [, j] = pop();
    if (j === goal) { const out = [j]; for (let k = j; k !== start;) out.push((k = back.get(k)!)); return [from, ...out.reverse().slice(1, -1).map((k) => chart.at(k)), to]; }
    if (done.has(j)) continue;
    done.add(j);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]) {
      const c = (j % cols) + dc, k = j + dc + dr * cols;
      if (c < 0 || c >= cols || k < 0 || k >= off.length || done.has(k)) continue;
      const p = chart.at(k), clear = off[k];
      if (k !== goal && clear <= least(p)) continue;
      const g = best.get(j)! + Math.hypot(dc, dr) * cell * cost(p, clear);
      if (g < (best.get(k) ?? Infinity)) { best.set(k, g); back.set(k, j); push([g + Math.hypot(p[0] - gx, p[1] - gy), k]); }
    }
  }
  return null;
}

/** Evenly spaced points, with the steps of the cells pulled and worn to a fair curve that keeps off the land. */
export function fair(chart: Chart, line: XY[], step = STEP): XY[] {
  // Pull it straight wherever that takes it no nearer to land than it already went, or than one likes.
  const clear = line.map((p) => chart.clear(p)), open = (i: number, j: number) => {
    const [a, b] = [line[i], line[j]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / chart.cell);
    let least = LIKES * 0.8;
    for (let k = i; k <= j; k++) least = Math.min(least, clear[k]);
    for (let k = 1; k < n; k++) if (chart.clear([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) < Math.max(least, chart.cell / 2)) return false;
    return true;
  };
  const pulled = [0];
  while (pulled.at(-1)! < line.length - 1) { const i = pulled.at(-1)!; let j = i + 1; for (let far = 256; far >= 1; far >>= 1) while (j + far < line.length && open(i, j + far)) j += far; pulled.push(j); }
  const even: XY[] = [line[0]];
  for (let i = 1; i < pulled.length; i++) { const a = line[pulled[i - 1]], b = line[pulled[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 1; k <= n; k++) even.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  for (let round = 0; round < 24; round++) for (let i = 1; i < even.length - 1; i++) {
    const p: XY = [(even[i - 1][0] + 2 * even[i][0] + even[i + 1][0]) / 4, (even[i - 1][1] + 2 * even[i][1] + even[i + 1][1]) / 4];
    if (chart.clear(p) >= Math.min(chart.clear(even[i]), LEAST)) even[i] = p;
  }
  return even.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
}

/** Water off a port: the mouth of its river, or the nearest sea with room to lie in. */
export function roadstead(chart: Chart, world: World, port: string, river?: string): XY {
  const line = river && world.lines.find((l) => l.id === river);
  if (line) { const [x, y] = line.points.at(-1)!; return [x, y]; }
  const pos = world.places.find((p) => p.id === port)!.pos;
  let best: XY = pos, least = Infinity;
  for (let j = 0; j < chart.off.length; j++) { const p = chart.at(j), far = Math.hypot(p[0] - pos[0], p[1] - pos[1]); if (far < 160 && chart.off[j] >= 2 && chart.open(j) && far - chart.off[j] * 0.5 < least) { least = far - chart.off[j] * 0.5; best = p; } }
  return best;
}

export function lanes(world: World, log: (s: string) => void = () => {}): NonNullable<World['lanes']> {
  const rings = world.lines.filter((l) => l.type === 'coast').map((l) => l.points.map(([x, y]) => [x, y] as XY));
  const spots = sea.flatMap((r) => [r.from, r.to]).map((id) => world.places.find((p) => p.id === id)?.pos).filter((p): p is XY => !!p);
  if (!spots.length) return [];
  const edge = 500, xs = spots.map((p) => p[0]), ys = spots.map((p) => p[1]), chart = new Chart(rings, Math.min(...xs) - edge, Math.min(...ys) - edge, Math.max(...xs) + edge, Math.max(...ys) + edge), out: NonNullable<World['lanes']> = [];
  for (const r of sea) {
    if (![r.from, r.to].every((id) => world.places.some((p) => p.id === id))) continue;
    const a = roadstead(chart, world, r.from, 'fromRiver' in r ? r.fromRiver : undefined), b = roadstead(chart, world, r.to), line = way(chart, a, b) ?? way(chart, a, b, LIKES, 0); // through a strait if there is no other way
    if (!line) throw new Error(`No way by sea for ${r.id}`);
    const points = fair(chart, line);
    out.push({ id: r.id, points });
    log(`${r.id}: ${points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0).toFixed(0)} miles, ${points.length} points`);
  }
  return out;
}

/** Where wagons turn round, or others give those a wide berth, and where a fort of the harbour's stands, so that no tree or house stands there. */
export function clearings(world: World): NonNullable<World['clearings']> {
  const seen = new Set<object>(), ends = new Set<string>(), out: NonNullable<World['clearings']> = [], short = (v: number) => Math.round(v * 1e5) / 1e5;
  const put = (list: [number, number, number][]) => { for (const [x, y, r] of list) out.push([short(x), short(y), short(r)]); };
  for (const some of wayfarers(world, { elevFt: () => 0 })) {
    if (some instanceof Timetable) { const { road, skirts } = some.office; for (const { s } of skirts) { const id = `${road.line.id} ${s.toFixed(3)}`; if (!ends.has(id)) { ends.add(id); put(wide(road, s)); } } continue; }
    for (const { round, sort } of some ?? []) { if (!seen.has(round)) { seen.add(round); if (sort === 'trains') put(fields(round, SORTS[sort])); } }
  }
  for (const { place, works = [] } of world.harbours ?? []) for (const [id, x, z] of works) {
    const { land } = WORKS[id], pos = world.places.find((p) => p.id === place)?.pos;
    if (land && pos) put([[pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE, land / FEET_PER_MILE]]);
  }
  return out;
}

export function run(kept: Kept, _from: string, out: string) {
  const file = `${out}/world.json`, world = JSON.parse(readFileSync(file, 'utf8')) as World, ground = new Ground(out, world);
  world.lanes = lanes(world, (s) => console.log(s));
  world.shoals = shoals(world, (p) => ground.ft(p, 8), (name, given, work) => kept.of(name, given, ground, work));
  console.log(`${world.shoals.reduce((n, s) => n + s.length / 2 - 1, 0)} fishing boats off ${world.shoals.length} shores`);
  world.clearings = clearings(world);
  console.log(`${world.clearings.length} clearings where travellers turn round`);
  writeFileSync(file, JSON.stringify(world));
}
