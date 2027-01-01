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

/** Height of a mesh of triangles straight above or below a point, or null beside it. The highest if they overlap. */
export function heightOn(pos: ArrayLike<number>, index: ArrayLike<number>, x: number, z: number): number | null {
  let top: number | null = null;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ax = pos[a] - x, az = pos[a + 2] - z, bx = pos[b] - x, bz = pos[b + 2] - z, cx = pos[c] - x, cz = pos[c + 2] - z;
    const u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, sum = u + v + w;
    if (!sum || (u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const h = (pos[a + 1] * u + pos[b + 1] * v + pos[c + 1] * w) / sum;
    if (top === null || h > top) top = h;
  }
  return top;
}

/** Miles from the camera to a point in the scene. */
export const milesTo = (space: Space, eye: { x: number; y: number; z: number }, p: XY, elevFt: number) => {
  const at = space.toScene(p, elevFt);
  return Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
};
