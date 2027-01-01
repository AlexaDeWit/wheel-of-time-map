// Where a landmark stands and how large it is drawn. Pure functions, tested in landmarks.test.ts.
import { FEET_PER_MILE, type Line, type Space, type XY } from '../../contracts';
import type { PlacedLandmark } from '../../landmarks/kit';

export type Level = 0 | 1 | 2;

/** Miles from the camera at which the near and the middle model give way to the next. */
export function levelFor(miles: number, sizeMiles: number, last: Level | null): Level {
  const near = 3 + 1.5 * sizeMiles, hold = (l: Level) => (last !== null && last <= l ? 1.15 : 1); // no flicker at an edge
  return miles < near * hold(0) ? 0 : miles < near * 4 * hold(1) ? 1 : 2;
}

/** Buildings grow with propScale like everything else. A model as big as Tar Valon can be seen without that,
 *  so it only grows once it would look small. Mountains keep their true width. */
export function sizeFactor(l: PlacedLandmark, propScale: number, altitudeMiles: number): number {
  if (l.isGround) return 1;
  const miles = l.sizeFt / FEET_PER_MILE;
  return miles < 2 ? propScale : Math.max(1, Math.min(propScale, (0.06 * altitudeMiles) / miles));
}

/** Height of a model that stands level: the highest ground within `r` feet, a little raised. */
export function levelOver(at: (x: number, z: number) => number, r: number): number {
  let level = at(0, 0);
  if (r) for (let i = 0; i < 96; i++) {
    const a = (i * Math.PI) / 12, d = (r * (1 + Math.floor(i / 24))) / 4;
    level = Math.max(level, at(d * Math.cos(a), d * Math.sin(a)));
  }
  return level + r * 0.0015; // the drawn ground can bulge a little between samples
}

export interface Stand { pos: XY; turn: number; grow: number }

/** Finds the nearest river within reach and sets the model across it, or facing it. */
export function standAt(l: PlacedLandmark, pos: XY, rivers: Line[], lap: number): Stand {
  if (!l.river) return { pos, turn: 0, grow: 1 };
  const near = (d: number) => d - Math.round(d / lap) * lap; // the short way round the world
  let best = l.river === 'span' ? 6 : 12, hit: { at: XY; dx: number; dy: number; width: number } | null = null;
  for (const { points } of rivers) for (let i = 1; i < points.length; i++) {
    const [x0, ay, , aw] = points[i - 1], [x1, by, , bw] = points[i], ax = pos[0] + near(x0 - pos[0]), dx = near(x1 - x0), dy = by - ay, l2 = dx * dx + dy * dy;
    if (!l2) continue;
    const t = Math.min(1, Math.max(0, ((pos[0] - ax) * dx + (pos[1] - ay) * dy) / l2)), at: XY = [ax + dx * t, ay + dy * t];
    const d = Math.hypot(pos[0] - at[0], pos[1] - at[1]);
    if (d < best) { best = d; hit = { at, dx, dy, width: aw + (bw - aw) * t }; }
  }
  if (!hit) return { pos, turn: 0, grow: 1 };
  if (l.river === 'face') {
    // -x looks at the river, so +x points straight away from it.
    const away = best > 0.05 ? [pos[0] - hit.at[0], pos[1] - hit.at[1]] : [hit.dy, -hit.dx];
    return { pos, turn: Math.atan2(away[1], away[0]), grow: 1 };
  }
  // +x is the town's bank: the side the place is on, or east when it is in midstream.
  let nx = -hit.dy, ny = hit.dx;
  const side = best > 0.05 ? (pos[0] - hit.at[0]) * nx + (pos[1] - hit.at[1]) * ny : nx;
  if (side < 0) { nx = -nx; ny = -ny; }
  return { pos: hit.at, turn: Math.atan2(ny, nx), grow: Math.max(1, Math.min(4, (hit.width * FEET_PER_MILE) / l.spanFt!)) };
}

/** World position of a point given in the model's own axes. */
export function modelToWorld({ pos, turn, grow }: Stand, x: number, z: number): XY {
  const c = Math.cos(turn), s = Math.sin(turn), k = grow / FEET_PER_MILE;
  return [pos[0] + (x * c + z * s) * k, pos[1] + (x * s - z * c) * k];
}

/** The other way: feet along the model's own axes. */
export function worldToModel({ pos, turn, grow }: Stand, p: XY, lap: number): [x: number, z: number] {
  const c = Math.cos(turn), s = Math.sin(turn), k = FEET_PER_MILE / grow, d = p[0] - pos[0], dx = (d - Math.round(d / lap) * lap) * k, dy = (p[1] - pos[1]) * k;
  return [dx * c + dy * s, dx * s - dy * c];
}

const CELLS = 64;
/** Finds the height of a mesh of triangles above or below a point. Heights may change later, x and z may not. */
export class Footing {
  private readonly cells: number[][] = Array.from({ length: CELLS * CELLS }, () => []);
  private x0 = Infinity; private z0 = Infinity; private x1 = -Infinity; private z1 = -Infinity;

  constructor(private readonly pos: ArrayLike<number>, private readonly index: ArrayLike<number>) {
    for (let i = 0; i < pos.length; i += 3) {
      this.x0 = Math.min(this.x0, pos[i]); this.x1 = Math.max(this.x1, pos[i]);
      this.z0 = Math.min(this.z0, pos[i + 2]); this.z1 = Math.max(this.z1, pos[i + 2]);
    }
    if (!(this.x1 > this.x0 && this.z1 > this.z0)) return;
    for (let i = 0; i < index.length; i += 3) {
      const xs = [0, 1, 2].map((k) => this.column(pos[index[i + k] * 3])), zs = [0, 1, 2].map((k) => this.row(pos[index[i + k] * 3 + 2]));
      for (let r = Math.min(...zs); r <= Math.max(...zs); r++) for (let c = Math.min(...xs); c <= Math.max(...xs); c++) this.cells[r * CELLS + c].push(i);
    }
  }
  private column(x: number) { return Math.min(CELLS - 1, Math.floor(((x - this.x0) / (this.x1 - this.x0)) * CELLS)); }
  private row(z: number) { return Math.min(CELLS - 1, Math.floor(((z - this.z0) / (this.z1 - this.z0)) * CELLS)); }

  /** Null beside the mesh, and for one that stands on edge. The highest if it overlaps itself. */
  at(x: number, z: number): number | null {
    if (!(this.x1 > this.x0 && this.z1 > this.z0)) return null;
    if (!(x >= this.x0 && x <= this.x1 && z >= this.z0 && z <= this.z1)) return null;
    const { pos, index } = this;
    let top: number | null = null;
    for (const i of this.cells[this.row(z) * CELLS + this.column(x)]) {
      const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
      const ax = pos[a] - x, az = pos[a + 2] - z, bx = pos[b] - x, bz = pos[b + 2] - z, cx = pos[c] - x, cz = pos[c + 2] - z;
      const u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, sum = u + v + w;
      if (!sum || (u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      const h = (pos[a + 1] * u + pos[b + 1] * v + pos[c + 1] * w) / sum;
      if (top === null || h > top) top = h;
    }
    return top;
  }
}

/** Miles from the camera to a point in the scene. */
export const milesTo = (space: Space, eye: { x: number; y: number; z: number }, p: XY, elevFt: number) => {
  const at = space.toScene(p, elevFt);
  return Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
};
