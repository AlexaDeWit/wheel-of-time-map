// The likely way from one place to another: by the map's own roads, down its rivers, or round its coasts by sea. The
// books seldom give the exact way, so this is ours, and the page says so.
import type { Line, XY } from '../../contracts';
import type { By } from './books';

/** What a mile away from the road or the water costs, next to one on it. */
const OFF_ROAD = 1.4, OFF_RIVER = 8;
const STEP = 0.5;     // miles between the points kept of a line
const JOIN = 1.5;     // lines that come this close meet
const ROOM = 700;     // miles of sea to look at round a voyage
const INLAND = 40;    // miles in which to find open water off a port
const PORT = 25;      // a place nearer than this to a coast has the sea at its quays

export class Ways {
  private roads?: Net;
  private rivers?: Net;
  private readonly coasts: readonly (readonly XY[])[];
  constructor(private readonly lines: readonly Line[], private readonly lap: number) {
    this.coasts = lines.filter((l) => l.type === 'coast').map((l) => l.points.map((p): XY => [p[0], p[1]]));
  }

  way(by: By | undefined, a: XY, b: XY): XY[] {
    const to: XY = [a[0] + this.delta(a[0], b[0]), b[1]];
    if (by === 'riverboat') return this.river(a, to);
    if (by === 'ship') return this.voyage(a, to);
    return (this.roads ??= new Net(this.of('road'), this.lap)).way(a, to, OFF_ROAD);
  }
  private river(a: XY, b: XY) { return (this.rivers ??= new Net(this.of('river'), this.lap)).way(a, b, OFF_RIVER); }
  /** By sea, with the way up or down a river at a port that lies inland, such as Tear or Tar Valon. */
  private voyage(a: XY, b: XY): XY[] {
    const from = this.mouthFor(a), to = this.mouthFor(b);
    if (from !== a && to !== b) return this.river(a, b); // from one river port to another
    const sea = from && to && this.sail(from, to);
    if (!sea) return this.river(a, b);
    return [...(from === a ? [] : this.river(a, from).slice(0, -1)), ...sea, ...(to === b ? [] : this.river(to, b).slice(1))];
  }
  private mouths?: XY[];
  /** The place itself if the sea is at its quays, else the mouth of its river. */
  private mouthFor(p: XY): XY | null {
    const near = (q: XY) => this.coasts.some((ring) => ring.some((c) => Math.abs(c[1] - q[1]) < PORT && Math.hypot(this.delta(c[0], q[0]), c[1] - q[1]) < PORT));
    if (near(p)) return p;
    this.mouths ??= this.of('river').map((l): XY => [l.points.at(-1)![0], l.points.at(-1)![1]]).filter(near);
    const here = this.mouths.map((m): XY => [p[0] + this.delta(p[0], m[0]), m[1]]);
    let best: XY | null = null, least = Infinity;
    for (const { to, cost } of (this.rivers ??= new Net(this.of('river'), this.lap)).costs(p, here, OFF_RIVER)) if (cost < least) { least = cost; best = to; }
    return best;
  }
  private of(type: Line['type']) { return this.lines.filter((l) => l.type === type && l.points.length > 1); }
  private delta(a: number, b: number) { const d = b - a; return d - Math.round(d / this.lap) * this.lap; }

  /** The shortest way over open water, or null if one end lies far inland. */
  private sail(a: XY, b: XY): XY[] | null {
    const x0 = Math.min(a[0], b[0]) - ROOM, y0 = Math.min(a[1], b[1]) - ROOM, wide = Math.abs(a[0] - b[0]) + 2 * ROOM, high = Math.abs(a[1] - b[1]) + 2 * ROOM;
    const cell = Math.max(7, wide / 260, high / 260), cols = Math.ceil(wide / cell), rows = Math.ceil(high / cell);
    const land = this.land(x0, y0, cell, cols, rows), tight = new Uint8Array(land.length);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (const [i, j] of ROUND) if (land[(r + j) * cols + c + i] && c + i >= 0 && c + i < cols) tight[r * cols + c] = 1;
    const harbor = (p: XY) => {
      const c = Math.floor((p[0] - x0) / cell), r = Math.floor((p[1] - y0) / cell), most = Math.ceil(INLAND / cell);
      let best = -1, near = INLAND / cell;
      for (let j = -most; j <= most; j++) for (let i = -most; i <= most; i++) {
        const d = Math.hypot(i, j), k = (r + j) * cols + c + i;
        if (d < near && !land[k]) { near = d; best = k; }
      }
      return best;
    };
    const from = harbor(a), to = harbor(b);
    if (from < 0 || to < 0) return null;
    const cost = new Float64Array(land.length).fill(Infinity), back = new Int32Array(land.length).fill(-1), open = new Heap();
    const left = (k: number) => Math.hypot((k % cols) - (to % cols), Math.floor(k / cols) - Math.floor(to / cols));
    cost[from] = 0;
    open.push(left(from), from);
    for (let k = open.pop(); k !== undefined && k !== to; k = open.pop()) for (const [i, j] of ROUND) {
      const c = (k % cols) + i, r = Math.floor(k / cols) + j, n = r * cols + c;
      if (c < 0 || r < 0 || c >= cols || r >= rows || land[n]) continue;
      const g = cost[k] + Math.hypot(i, j) * (tight[n] ? 1.6 : 1); // ships keep clear of the shore
      if (g < cost[n]) { cost[n] = g; back[n] = k; open.push(g + left(n), n); }
    }
    if (back[to] < 0 && to !== from) return null;
    const cells = [to];
    while (cells[0] !== from) cells.unshift(back[cells[0]]);
    // From headland to headland, not from cell to cell.
    const clear = (p: number, q: number) => {
      const dx = (q % cols) - (p % cols), dy = Math.floor(q / cols) - Math.floor(p / cols), n = Math.max(Math.abs(dx), Math.abs(dy)) * 2;
      for (let i = 1; i < n; i++) if (tight[Math.round(Math.floor(p / cols) + (dy * i) / n) * cols + Math.round((p % cols) + (dx * i) / n)]) return false;
      return true;
    };
    const turns = [0];
    for (let i = 2; i < cells.length; i++) if (!clear(cells[turns.at(-1)!], cells[i])) turns.push(i - 1);
    const sea = [...turns, cells.length - 1].map((i): XY => [x0 + ((cells[i] % cols) + 0.5) * cell, y0 + (Math.floor(cells[i] / cols) + 0.5) * cell]);
    return [a, ...sea, b];
  }
  /** Which cells are land, row by row from the south. */
  private land(x0: number, y0: number, cell: number, cols: number, rows: number) {
    const out = new Uint8Array(cols * rows), cuts: number[][] = Array.from({ length: rows }, () => []);
    for (const ring of this.coasts) {
      // A ring that crosses the seam is unrolled, and then set down wherever a copy of it may show.
      const xs: number[] = [];
      for (const p of ring) xs.push(xs.length ? xs.at(-1)! + this.delta(xs.at(-1)!, p[0]) : p[0]);
      for (const shift of [-this.lap, 0, this.lap]) ring.forEach((p, i) => {
        const j = (i + 1) % ring.length, ax = xs[i] + shift, bx = (j ? xs[j] : ax - shift + this.delta(ax - shift, xs[0])) + shift, ay = p[1], by = ring[j][1];
        const r0 = Math.max(0, Math.ceil((Math.min(ay, by) - y0) / cell - 0.5)), r1 = Math.min(rows - 1, Math.floor((Math.max(ay, by) - y0) / cell - 0.5));
        for (let r = r0; r <= r1; r++) { const y = y0 + (r + 0.5) * cell; if (ay > y !== by > y) cuts[r].push(ax + ((y - ay) / (by - ay)) * (bx - ax)); }
      });
    }
    cuts.forEach((xs, r) => {
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - x0) / cell - 0.5)); c < cols && x0 + (c + 0.5) * cell < xs[i + 1]; c++) out[r * cols + c] = 1;
    });
    return out;
  }
}
const ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Lines that join where they meet. One may leave and join them anywhere, at a price. */
class Net {
  private readonly x: number[] = []; private readonly y: number[] = [];
  private readonly next: number[][] = [];
  constructor(lines: readonly Line[], private readonly lap: number) {
    const cells = new Map<string, number[]>(), line: number[] = [];
    lines.forEach((l, which) => {
      let last = -1;
      l.points.forEach(([x, y], i) => {
        if (last >= 0 && i < l.points.length - 1 && Math.hypot(x - this.x[last], y - this.y[last]) < STEP) return;
        const k = this.x.push(x) - 1;
        this.y.push(y); this.next.push([]); line.push(which);
        if (last >= 0) this.join(last, k);
        last = k;
      });
    });
    for (let k = 0; k < this.x.length; k++) {
      const cx = Math.floor(this.x[k] / JOIN), cy = Math.floor(this.y[k] / JOIN);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of cells.get(`${cx + i},${cy + j}`) ?? []) {
        if (line[n] !== line[k] && Math.hypot(this.x[n] - this.x[k], this.y[n] - this.y[k]) < JOIN) this.join(n, k);
      }
      const key = `${cx},${cy}`, cell = cells.get(key);
      if (cell) cell.push(k); else cells.set(key, [k]);
    }
  }
  private join(a: number, b: number) { this.next[a].push(b); this.next[b].push(a); }

  /** What it costs to come from one place to each of several. */
  costs(a: XY, to: readonly XY[], off: number) { return to.map((b) => ({ to: b, cost: this.find(a, b, off).cost })); }
  way(a: XY, b: XY, off: number): XY[] { return this.find(a, b, off).way; }
  private find(a: XY, b: XY, off: number): { way: XY[]; cost: number } {
    const { x, y, next, lap } = this, n = x.length;
    const near = (k: number) => x[k] + Math.round((a[0] - x[k]) / lap) * lap; // the copy beside the traveller
    const cost = new Float64Array(n), back = new Int32Array(n).fill(-1), open = new Heap();
    for (let k = 0; k < n; k++) open.push((cost[k] = off * Math.hypot(near(k) - a[0], y[k] - a[1])), k);
    let best = off * Math.hypot(b[0] - a[0], b[1] - a[1]), end = -1;
    const shut = new Uint8Array(n);
    for (let k = open.pop(); k !== undefined && cost[k] < best; k = open.pop()) {
      if (shut[k]) continue;
      shut[k] = 1;
      const all = cost[k] + off * Math.hypot(near(k) - b[0], y[k] - b[1]);
      if (all < best - 1e-9) { best = all; end = k; }
      for (const m of next[k]) {
        const g = cost[k] + Math.hypot(near(m) - near(k), y[m] - y[k]);
        if (g < cost[m]) { cost[m] = g; back[m] = k; open.push(g, m); }
      }
    }
    const way: XY[] = [b];
    for (let k = end; k >= 0; k = back[k]) way.unshift([near(k), y[k]]);
    way.unshift(a);
    return { cost: best, way: way.filter((p, i) => !i || i === way.length - 1 || Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) > 0.05) };
  }
}

/** A queue that gives the smallest first. */
class Heap {
  private readonly key: number[] = []; private readonly of: number[] = [];
  push(key: number, of: number) {
    let i = this.key.length;
    for (let up = (i - 1) >> 1; i && this.key[up] > key; up = (i - 1) >> 1) { this.key[i] = this.key[up]; this.of[i] = this.of[up]; i = up; }
    this.key[i] = key; this.of[i] = of;
  }
  pop(): number | undefined {
    const first = this.of[0], key = this.key.pop(), of = this.of.pop(), n = this.key.length;
    if (key === undefined || of === undefined || !n) return first;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c + 1 < n && this.key[c + 1] < this.key[c]) c++;
      if (c >= n || this.key[c] >= key) break;
      this.key[i] = this.key[c]; this.of[i] = this.of[c]; i = c;
    }
    this.key[i] = key; this.of[i] = of;
    return first;
  }
}
