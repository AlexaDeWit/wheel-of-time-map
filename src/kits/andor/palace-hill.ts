// The hilltop under the Royal Palace: where its walls run, the slope below them, and the way up to the gates.
// x is to the west and z to the north, in feet: the palace is seen from the front.
import type { Model, V } from '../model';

/** How high the palace stands over the street and the plaza, and how far the slope runs out from the foot of its walls. */
export const TOP = 20, SLOPE = 34;
/** Where a stretch of the wall is unlike the rest. */
type Kind = 'gate' | 'rough' | 'stable-gate' | 'plum-gate' | 'wall';
/** The corners of the wall, from the gates round by the west. `kind` is of the stretch that starts there. */
export const OUTLINE: readonly (readonly [x: number, z: number, kind: Kind])[] = [
  [-60, 336, 'gate'], [60, 336, 'wall'], [200, 336, 'wall'], [320, 312, 'wall'], [440, 240, 'wall'], [522, 120, 'wall'], [545, -30, 'wall'], [530, -190, 'wall'], [490, -330, 'wall'], [390, -450, 'wall'], [230, -530, 'wall'],
  [50, -556, 'stable-gate'], [-90, -556, 'wall'], [-240, -544, 'wall'], [-370, -500, 'plum-gate'], [-490, -390, 'wall'], [-532, -260, 'wall'], [-538, -110, 'rough'], [-558, -10, 'rough'], [-560, 110, 'rough'], [-535, 225, 'rough'], [-475, 320, 'rough'], [-395, 372, 'rough'], [-310, 372, 'rough'], [-240, 336, 'wall'],
];
const N = OUTLINE.length, corner = (i: number) => OUTLINE[((i % N) + N) % N];
/** A corner moved out from the wall, so that the slope keeps one width. */
export function pushed(i: number, by: number): [number, number] {
  const [a, b, c] = [corner(i - 1), corner(i), corner(i + 1)], out = (p: readonly [number, number, Kind], q: readonly [number, number, Kind]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
  const u = out(a, b), v = out(b, c), k = by / (1 + u[0] * v[0] + u[1] * v[1]);
  return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k];
}
/** The same place as a stack of strips from side to side, each as wide as the wall leaves it: for what stands on it in a ruin. */
export function strips(deep = 50): { x: number; z: number; w: number; d: number; turn: number }[] {
  const across = (z: number) => { const xs = OUTLINE.flatMap(([ax, az], i) => { const [bx, bz] = corner(i + 1); return (az <= z) !== (bz <= z) ? [ax + ((bx - ax) * (z - az)) / (bz - az)] : []; }); return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : null; };
  const out: { x: number; z: number; w: number; d: number; turn: number }[] = [];
  for (let z = -550; z < 336; z += deep) { const a = across(z), b = across(Math.min(335, z + deep)); if (a && b) { const l = Math.max(a[0], b[0]), r = Math.min(a[1], b[1]), d = Math.min(335, z + deep) - z; out.push({ x: (l + r) / 2, z: z + d / 2, w: r - l, d, turn: 0 }); } }
  return out;
}
export function hill(m: Model, rich: boolean) {
  const mid: V = [0, TOP, -100], rows = rich ? 4 : 1, y = (t: number) => TOP * (1 - t) ** 1.15;
  for (let i = 0; i < N; i++) {
    const at = (j: number, k: number): V => { const t = k / rows, p = pushed(j, 2 + t * SLOPE); return [p[0], k === rows ? 0 : y(t), p[1]]; };
    m.at(1).tri(mid, at(i, 0), at(i + 1, 0)); // the corners run clockwise as seen from above
    for (let k = 0; k < rows; k++) m.at(0.94 + 0.03 * (k % 2)).quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k));
  }
}
/** Up to the gates from the plaza, between low walls. Its high end is at -z. */
export function ramp(m: Model, rich: boolean) {
  const L = 75, W = 27, n = rich ? 30 : 1, y = (t: number) => TOP * (1 - t), z = (t: number) => -L + 2 * L * t;
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.at(rich ? 0.95 + 0.08 * (i % 2) : 0.99).quad([-W, y(b), z(b)], [W, y(b), z(b)], [W, y(a), z(a)], [-W, y(a), z(a)]); }
  for (const s of [-1, 1]) {
    const [l, r] = s > 0 ? [W, W + 4] : [-W - 4, -W], q = (x: number, face: 1 | -1, t: number) => { const c: V[] = [[x, -1, L], [x, -1, -L], [x, TOP + 4, -L], [x, 4, L]]; m.at(t); if (face > 0) m.quad(c[0], c[1], c[2], c[3]); else m.quad(c[2], c[1], c[0], c[3]); };
    q(r, 1, 1); q(l, -1, 0.94); m.at(1.06).quad([l, 4, L], [r, 4, L], [r, TOP + 4, -L], [l, TOP + 4, -L]).at(1).quad([l, -1, L], [r, -1, L], [r, 4, L], [l, 4, L]);
  }
}

// ---------- Where Rand climbs (EotW 39 and 40) ----------
/** His seat on the rough wall: the stretch it is on, and how far along. From there the last curve of the great street, the plaza and the gates are all in sight. Which stretch it is, is ours. */
const CLIMB = { from: 21, along: 0.7 };
/** A point so many feet in from that seat, and along the wall towards the gates. `turn` faces out over the wall. */
export function bySeat(inward: number, along = 0): { x: number; z: number; turn: number } {
  const [ax, az] = corner(CLIMB.from), [bx, bz] = corner(CLIMB.from + 1), l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, k = CLIMB.along * l + along;
  return { x: ax + u * k + v * inward, z: az + v * k - u * inward, turn: Math.atan2(v, u) };
}
export const RANDS_SEAT = bySeat(0);
/** The tree that Elayne climbs, where Rand comes down beside it, the walk that passes, the bench under its arbour, and where a visitor stands to see it all. */
export const ELAYNES_TREE = bySeat(12, 7), RAND_LANDS = bySeat(16, -3), BY_THE_WALK = bySeat(25, -16);
/** The palace was modelled from the front, and in Caemlyn its front looks north: its middle is the town's, x is east there and z south. */
export const inCaemlyn = ({ x, z }: { x: number; z: number }): readonly [x: number, z: number] => [-x, -z];

/** How high one stands at a point of the hill, in feet over the street: level within the wall, and then down the slope. 0 beyond it. */
export function hillFt(x: number, z: number): number {
  let inside = false, far = Infinity;
  for (let i = 0; i < N; i++) {
    const [ax, az] = corner(i), [bx, bz] = corner(i + 1), dx = bx - ax, dz = bz - az;
    if ((az > z) !== (bz > z) && x < ax + (dx * (z - az)) / dz) inside = !inside;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    far = Math.min(far, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return inside ? TOP : TOP * (1 - Math.min(1, Math.max(0, (far - 2) / SLOPE))) ** 1.15;
}
