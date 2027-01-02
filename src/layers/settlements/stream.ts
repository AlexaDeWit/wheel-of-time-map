// The stream that runs through Emond's Field, on its own, so that the page can ask about it without loading every building.
import type { P2 } from './plan';

export const SPRING: P2 = [-770, 6];
/** The stream, and its width at each bend. It ends where the map's own river line takes over. */
const STREAM: [x: number, z: number, wide: number][] = [
  [...SPRING, 9], [-690, -10, 12], [-590, -34, 14], [-480, -22, 16], [-370, -46, 17], [-250, -30, 19], [-120, -4, 21], [0, 0, 22], [130, -22, 24], [270, 4, 25],
  [420, 34, 27], [560, 14, 28], [700, -18, 34], [800, -14, 74], [890, 0, 92], [934, 2, 84], [956, -8, 34], [1014, -2, 25], [1080, 30, 29], [1240, 22, 31], [1420, 70, 32], [1600, 96, 34], [1780, 104, 36], [1930, 120, 36],
];

/** A smooth line through points, a step every few feet. */
export function curve<T extends number[]>(pts: T[], step: number): T[] {
  const out: T[] = [];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 2)], a = pts[i - 1], b = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(a.map((v, j) => 0.5 * (2 * v + (b[j] - p[j]) * t + (2 * p[j] - 5 * v + 4 * b[j] - q[j]) * t2 + (3 * v - p[j] - 3 * b[j] + q[j]) * t3)) as T);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export const stream = curve(STREAM, 26);
/** The middle of the stream, and its width, at a distance east. */
export function streamAt(x: number): { z: number; wide: number } {
  let i = stream.findIndex((p) => p[0] >= x);
  if (i <= 0) i = i < 0 ? stream.length - 1 : 1;
  const [ax, az, aw] = stream[i - 1], [bx, bz, bw] = stream[i], t = Math.min(1, Math.max(0, (x - ax) / (bx - ax || 1)));
  return { z: az + (bz - az) * t, wide: aw + (bw - aw) * t };
}
