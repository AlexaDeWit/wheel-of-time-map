// The course of one river or road: a smooth curve through its points that can be asked for at any detail.
import { FEET_PER_MILE, type Line, type Space, type Terrain, type XY } from '../../contracts';
import { floorFt } from '../../core/hollows';

/** One point of a course. x runs on past the seam, so neighbours never jump by a lap. */
export interface Node {
  x: number; y: number;
  /** Unit vector to the left of the direction of travel. */
  nx: number; ny: number;
  /** Height in miles, before exaggeration. */
  h: number;
  /** Ground slope in x and y, rise over run. Rivers lie level: 0. */
  gx: number; gy: number;
  halfWidth: number;
  /** Miles from the first point. */
  along: number;
}

const DEPTH = 22;               // a course splits into at most 2^22 pieces
const FLOAT_FT = 40;            // how far a river's surface may stand above the ground under it
const MAX_CACHE = 60_000;
const CUT_PIECE = 0.05;         // miles, beside a cut
const MIN_PIECE = 0.008;        // miles, about 50 ft

/** A river's own surface where the ground is carved for it, else on top of ground too coarse to show the valley. */
const surfaceFt = (ground: number, own: number) => Math.max(0, Math.min(ground + FLOAT_FT, Math.max(ground, own)));

export class Course {
  readonly length: number;
  private readonly kept: boolean;
  readonly importance: number;
  readonly type: Line['type'];
  private readonly at: number[] = [0];      // miles along at each point
  private readonly px: number[]; private readonly py: number[];
  private readonly tx: number[] = []; private readonly ty: number[] = [];
  private readonly nodes = new Map<number, Node>();
  /** Stretches left undrawn, in miles along: where a road meets a river. */
  readonly gaps: (readonly [from: number, to: number])[] = [];
  /** Stretches that a landmark draws itself. The line runs right up to them from any distance. */
  readonly cuts: (readonly [from: number, to: number])[] = [];

  constructor(readonly line: Line, private readonly lap: number, private readonly terrain: Pick<Terrain, 'elevFt'>) {
    const p = line.points.filter((q, i, all) => !i || q[0] !== all[i - 1][0] || q[1] !== all[i - 1][1]);
    this.line = { ...line, points: p };
    this.kept = p.length === line.points.length;
    this.importance = line.importance;
    this.type = line.type;
    this.px = p.map((q) => q[0]);
    this.py = p.map((q) => q[1]);
    for (let i = 1; i < p.length; i++) {
      this.px[i] -= Math.round((this.px[i] - this.px[i - 1]) / lap) * lap;
      this.at.push(this.at[i - 1] + Math.hypot(this.px[i] - this.px[i - 1], this.py[i] - this.py[i - 1]));
    }
    this.length = this.at.at(-1)!;
    // Direction at each point, weighted towards the shorter side so uneven spacing makes no loops.
    for (let i = 0; i < p.length; i++) {
      const a = Math.max(0, i - 1), b = Math.min(p.length - 1, i + 1);
      const back = this.slope(a, i), on = this.slope(i, b), da = this.at[i] - this.at[a], db = this.at[b] - this.at[i];
      const w = !da ? 0 : !db ? 1 : db / (da + db); // at the ends, the one side there is
      this.tx.push(back[0] * w + on[0] * (1 - w));
      this.ty.push(back[1] * w + on[1] * (1 - w));
    }
  }

  /** Miles at its end over which a river lies level with the sea and is lost in it. 0 where it ends otherwise. */
  get mouth(): number {
    const p = this.line.points, k = p.findIndex((q) => q[2] <= 0);
    return this.type === 'river' && k > 0 ? this.length - this.at[k] : 0;
  }

  /** Miles along at each of the line's points. */
  get ends(): readonly number[] { return this.at; }

  private slope(a: number, b: number): [number, number] {
    const d = this.at[b] - this.at[a];
    return d ? [(this.px[b] - this.px[a]) / d, (this.py[b] - this.py[a]) / d] : [0, 0];
  }

  /** The point `i / 2^depth` of the way along. */
  node(depth: number, i: number): Node {
    const key = i * 2 ** (DEPTH - depth);
    let n = this.nodes.get(key);
    if (!n) {
      if (this.nodes.size > MAX_CACHE) this.nodes.clear();
      this.nodes.set(key, (n = this.make((key / 2 ** DEPTH) * this.length)));
    }
    return n;
  }

  /** The curve `s` miles along, without asking for the ground. `own` is the recorded height in feet. */
  place(s: number) {
    const { at, px, py, tx, ty } = this, pts = this.line.points;
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
    const d = at[hi] - at[lo], t = d ? Math.min(1, Math.max(0, (s - at[lo]) / d)) : 0, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = (t3 - 2 * t2 + t) * d, h01 = 3 * t2 - 2 * t3, h11 = (t3 - t2) * d;
    const x = h00 * px[lo] + h10 * tx[lo] + h01 * px[hi] + h11 * tx[hi];
    const y = h00 * py[lo] + h10 * ty[lo] + h01 * py[hi] + h11 * ty[hi];
    const k = 6 * t2 - 6 * t, m0 = (3 * t2 - 4 * t + 1) * d, m1 = (3 * t2 - 2 * t) * d;
    const dx = k * (px[lo] - px[hi]) + m0 * tx[lo] + m1 * tx[hi], dy = k * (py[lo] - py[hi]) + m0 * ty[lo] + m1 * ty[hi];
    const run = Math.hypot(dx, dy) || 1, own = pts[lo][2] + (pts[hi][2] - pts[lo][2]) * t;
    return { x, y, nx: -dy / run, ny: dx / run, own, halfWidth: (pts[lo][3] + (pts[hi][3] - pts[lo][3]) * t) / 2 };
  }

  /** Miles along at the recorded points `i - 1` and `i`, unless some of them fell together. */
  between(i: number): [from: number, to: number] | undefined { return this.kept ? [this.at[i - 1], this.at[i]] : undefined; }

  /** The pieces between its points: miles along at each end, and a box that holds the curve there. */
  pieces(): { from: number; to: number; minX: number; minY: number; maxX: number; maxY: number }[] {
    const { at, px, py } = this;
    return at.slice(1).map((to, i) => {
      const from = at[i], spare = (to - from) * 0.3; // a curve this smooth strays from its chord by less
      return { from, to,
        minX: Math.min(px[i], px[i + 1]) - spare, maxX: Math.max(px[i], px[i + 1]) + spare,
        minY: Math.min(py[i], py[i + 1]) - spare, maxY: Math.max(py[i], py[i + 1]) + spare };
    });
  }

  /** Points `from` to `to` miles along, as close as `step` miles, but for what is left undrawn. In runs. */
  drawn(from: number, to: number, step: number): { x: number; y: number }[][] {
    const out: { x: number; y: number }[][] = [], n = Math.max(1, Math.ceil((to - from) / step)), shut = [...this.gaps, ...this.cuts];
    let run: { x: number; y: number }[] = [];
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n;
      if (shut.some(([a, b]) => s > a && s < b)) { if (run.length > 1) out.push(run); run = []; } else run.push(this.place(s));
    }
    if (run.length > 1) out.push(run);
    return out;
  }

  /** Height in feet of a river's surface, `s` miles along. */
  waterFt(s: number): number {
    const { x, y, own } = this.place(s);
    return surfaceFt(this.terrain.elevFt([x, y]), own);
  }

  private make(s: number): Node {
    const { x, y, nx, ny, own, halfWidth } = this.place(s);
    const ground = this.terrain.elevFt([x, y]);
    let ft = ground, gx = 0, gy = 0;
    if (this.line.type === 'river') {
      ft = surfaceFt(ground, own);
    } else {
      const e = Math.max(0.01, halfWidth);
      gx = (this.terrain.elevFt([x + e, y]) - ground) / e / FEET_PER_MILE;
      gy = (this.terrain.elevFt([x, y + e]) - ground) / e / FEET_PER_MILE;
    }
    return { x, y, nx, ny, h: ft / FEET_PER_MILE, gx, gy, halfWidth, along: s };
  }

  private box?: [number, number, number, number];
  private bounds(): [number, number, number, number] {
    const all = this.pieces();
    return [Math.min(...all.map((p) => p.minX)), Math.min(...all.map((p) => p.minY)), Math.max(...all.map((p) => p.maxX)), Math.max(...all.map((p) => p.maxY))];
  }
  /** Forget heights in a box whose ground changed. */
  forget(minX: number, minY: number, maxX: number, maxY: number) {
    const [x0, y0, x1, y1] = (this.box ??= this.bounds());
    if (y1 < minY - 1 || y0 > maxY + 1) return;
    const ahead = (((x0 - maxX - 1) % this.lap) + this.lap) % this.lap; // from the box eastwards to this course
    if (ahead > 0 && ahead + (x1 - x0) + (maxX - minX) + 2 < this.lap) return;
    for (const [key, { x, y }] of this.nodes) {
      if (y < minY - 1 || y > maxY + 1) continue;
      const over = (((x - minX + 1) % this.lap) + this.lap) % this.lap;
      if (over <= maxX - minX + 2) this.nodes.delete(key);
    }
  }

  /** Walks the course from the camera's view: pieces near `eye` are short, far ones long.
   *  Calls `emit(node, starts)` for each point; `starts` is true where a visible run begins. */
  walk(eye: { pos: XY; height: number }, detail: number, reach: number, emit: (n: Node, starts: boolean) => void) {
    if (this.length <= 0) return;
    let open = false;
    const visit = (depth: number, i: number, from: Node, to: Node) => {
      const len = this.length / 2 ** depth, m = this.node(depth + 1, i * 2 + 1);
      let dx = m.x - eye.pos[0];
      dx -= Math.round(dx / this.lap) * this.lap;
      // The curve bends by little within a piece once it is short, so allow some slack only on long ones.
      const near = Math.hypot(Math.max(0, Math.hypot(dx, m.y - eye.pos[1]) - len * 0.5), eye.height);
      if (near > reach) { open = false; return; }
      if (depth < DEPTH - 1 && (len > this.length / 4 || (len > detail * near && len > MIN_PIECE) || (len > CUT_PIECE && this.cuts.length && this.cuts.some(([a, b]) => to.along > a && from.along < b && !(from.along >= a && to.along <= b))))) {
        visit(depth + 1, i * 2, from, m);
        visit(depth + 1, i * 2 + 1, m, to);
        return;
      }
      if (this.gaps.length && this.gaps.some(([a, b]) => m.along > a && m.along < b && len < b - a)) { open = false; return; }
      if (this.cuts.length && this.cuts.some(([a, b]) => m.along > a && m.along < b)) { open = false; return; }
      if (!open) emit(from, true);
      emit(to, false);
      open = true;
    };
    visit(0, 0, this.node(0, 0), this.node(0, 1));
  }
}

export type Eye = Parameters<Course['walk']>[0];
export const eyeOf = (space: Space, cam: { x: number; y: number; z: number }, terrain: Terrain): Eye => {
  const pos = space.toWorld(cam.x, cam.z);
  const ground = (floorFt(pos, terrain.elevFt(pos)) / FEET_PER_MILE) * space.exaggeration;
  return { pos, height: Math.max(0.02, cam.y - ground) };
};
