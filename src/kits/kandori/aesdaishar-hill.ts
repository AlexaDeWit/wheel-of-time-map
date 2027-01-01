// The mountaintop under the Aesdaishar Palace, cut off flat: where its edge runs, the rock below it, and the street that
// climbs round it to the gates. x is to the north and z to the east, in feet: the palace is seen from its gates.
import { chance, type Model, type V } from '../model';

/** How high the top stands over the ground that the model is set on. The roofs at the foot of the western cliff are 25 feet
 *  high, so that it is two hundred from the walk down to them. */
export const TOP = 225;
/** What stands along a stretch of the edge. `range`: a wing with balconies over the city. `rail`: a garden with a stone rail. */
export type Edge = 'gate' | 'range' | 'rail' | 'walk';
/** Corners from the gates round by the north, and what is on the stretch that starts at each. `foot` is how high the ground
 *  comes up the rock there, as a share of TOP, and `ledge` how broad it is before it falls away. */
const DRAWN: readonly (readonly [x: number, z: number, edge: Edge, foot: number, ledge: number])[] = [
  [-224, 1080, 'gate', 1, 150], [224, 1080, 'range', 1, 150], [460, 1036, 'range', 0.9, 70], [680, 960, 'rail', 0.79, 52], [900, 810, 'range', 0.68, 50], [1080, 610, 'range', 0.56, 50],
  [1200, 380, 'range', 0.44, 50], [1262, 120, 'range', 0.32, 50], [1255, -150, 'range', 0.2, 50], [1170, -410, 'rail', 0.08, 50], [1020, -650, 'range', 0, 40], [820, -850, 'range', 0, 40],
  [590, -990, 'rail', 0, 40], [330, -1060, 'walk', 0, 40], [-330, -1060, 'rail', 0, 40], [-610, -1000, 'range', 0, 40], [-850, -860, 'range', 0.1, 40], [-1050, -660, 'rail', 0.22, 40],
  [-1190, -410, 'range', 0.34, 40], [-1255, -130, 'range', 0.46, 40], [-1240, 150, 'range', 0.57, 40], [-1160, 420, 'range', 0.68, 40], [-1010, 650, 'rail', 0.78, 40], [-800, 850, 'range', 0.87, 50], [-540, 1000, 'range', 0.95, 90],
];
const N = DRAWN.length, turned = (i: number) => ((i % N) + N) % N;
const areaOf = (p: readonly (readonly [number, number, ...unknown[]])[]) => Math.abs(p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z; }, 0)) / 2;
/** Fifty hides, each a hundred paces by a hundred, at three feet to the pace. */
export const HIDES = 50 * 300 * 300;
const K = Math.sqrt(HIDES / areaOf(DRAWN));
export const OUTLINE = DRAWN.map(([x, z, edge, foot, ledge]) => ({ x: x * K, z: z * K, edge, foot: foot * TOP, ledge }));
export const covered = areaOf(OUTLINE.map(({ x, z }) => [x, z] as const));

/** A stretch of the edge: its middle, its length, and the turn that makes +z look out from it. */
export function stretch(i: number) { const a = OUTLINE[turned(i)], b = OUTLINE[turned(i + 1)]; return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, long: Math.hypot(b.x - a.x, b.z - a.z), turn: Math.atan2(b.z - a.z, b.x - a.x), edge: a.edge }; }
/** How far inside the edge a point lies. Less than 0 is outside. */
export function inside(x: number, z: number): number { let least = Infinity; for (let i = 0; i < N; i++) { const s = stretch(i); least = Math.min(least, (x - s.x) * Math.sin(s.turn) - (z - s.z) * Math.cos(s.turn)); } return least; }
/** A corner moved out, each side by the same. */
function pushed(i: number, by: number): [number, number] {
  const a = stretch(i - 1).turn, b = stretch(i).turn, u = [-Math.sin(a), Math.cos(a)], v = [-Math.sin(b), Math.cos(b)], k = by / (1 + u[0] * v[0] + u[1] * v[1]), c = OUTLINE[turned(i)];
  return [c.x + (u[0] + v[0]) * k, c.z + (u[1] + v[1]) * k];
}
/** The flat top as strips, for what has to stand on something in a ruin. */
export function strips(deep = 60): { x: number; z: number; w: number; d: number }[] {
  const across = (z: number) => { const xs = OUTLINE.flatMap((a, i) => { const b = OUTLINE[turned(i + 1)]; return (a.z <= z) !== (b.z <= z) ? [a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)] : []; }); return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : null; };
  const zs = OUTLINE.map((o) => o.z), lo = Math.min(...zs), hi = Math.max(...zs), n = Math.ceil((hi - lo) / deep), one = (hi - lo) / n, out: { x: number; z: number; w: number; d: number }[] = [];
  for (let i = 0; i < n; i++) { const a = across(lo + i * one + 0.5), b = across(lo + (i + 1) * one - 0.5); if (a && b) { const l = Math.max(a[0], b[0]), r = Math.min(a[1], b[1]); out.push({ x: (l + r) / 2, z: lo + (i + 0.5) * one, w: r - l, d: one }); } }
  return out;
}

/** How far the slope runs for each foot it falls. */
const RUN = 1.9;
/** A point between corners i and i + 1, `t` of the way, `out` from the edge. */
const between = (i: number, t: number, a: number, b: number): [number, number] => { const p = pushed(i, a), q = pushed(i + 1, b); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
const mix = (i: number, t: number, f: (o: (typeof OUTLINE)[number]) => number) => { const a = f(OUTLINE[turned(i)]), b = f(OUTLINE[turned(i + 1)]); return a + (b - a) * t; };

/** The rock, cut sheer, in beds that step a little in and out. */
export function crag(m: Model, rich: boolean) {
  const per = rich ? 5 : 1, rows = rich ? 10 : 1;
  for (let i = 0; i < N; i++) for (let k = 0; k < per; k++) {
    const t0 = k / per, t1 = (k + 1) / per, f0 = mix(i, t0, (o) => o.foot) - 3, f1 = mix(i, t1, (o) => o.foot) - 3;
    if (Math.min(f0, f1) > TOP - 6) continue;
    const at = (t: number, f: number, r: number, c: number): V => { const s = r / rows, o = rich && r > 0 ? 1.5 + 5 * s + 9 * chance(c % (N * per), r) * Math.min(1, (TOP - f) / 90) : 1.5 + 7 * s, [x, z] = between(i, t, o, o); return [x, Math.max(-3, TOP - 2 + (f - TOP + 2) * s), z]; };
    const c = i * per + k;
    for (let r = 0; r < rows; r++) m.at(rich ? 0.86 + 0.1 * (r % 2) + 0.14 * chance(c, r + 70) : 0.97).quad(at(t0, f0, r + 1, c), at(t1, f1, r + 1, c + 1), at(t1, f1, r, c + 1), at(t0, f0, r, c));
  }
}
/** The top, and the slopes that fall away below the rock. */
export function slopes(m: Model, rich: boolean) {
  const rows = rich ? 6 : 1, per = rich ? 7 : 1;
  for (let i = 0; i < N; i++) {
    const a = pushed(i, 1), b = pushed(i + 1, 1); m.at(1).tri([0, TOP, 0], [a[0], TOP, a[1]], [b[0], TOP, b[1]]);
    if (OUTLINE[i].foot + OUTLINE[turned(i + 1)].foot < 1) continue;
    const corner = (j: number, r: number): V => { const o = OUTLINE[turned(j)], s = r < 0 ? 0 : r / rows, [x, z] = pushed(j, r < 0 ? 0 : o.ledge + 8 + s * Math.max(30, o.foot * RUN)); return [x, Math.max(0, o.foot * (1 - s) ** 1.12), z]; };
    const at = (t: number, r: number): V => { const p = corner(i, r), q = corner(i + 1, r); return [0, 1, 2].map((c) => p[c] + (q[c] - p[c]) * t) as unknown as V; };
    for (let r = -1; r < rows; r++) for (let k = 0; k < per; k++) m.at(0.95 + 0.06 * chance(i * per + k, r + 9)).quad(at(k / per, r + 1), at((k + 1) / per, r + 1), at((k + 1) / per, r), at(k / per, r));
  }
}
/** The street: from the level before the gates round by the north and down. */
export const STREET = { from: 0, to: 10, wide: 46 };
export function street(m: Model, rich: boolean) {
  const per = rich ? 12 : 1;
  for (let i = -1; i < STREET.to; i++) for (let k = 0; k < per; k++) {
    const at = (t: number, outer: boolean): V => { const w = (o: (typeof OUTLINE)[number]) => o.ledge - 2, near = (o: (typeof OUTLINE)[number]) => (o.foot > TOP - 1 ? 0 : 9), a = (outer ? w : near)(OUTLINE[turned(i)]), b = (outer ? w : near)(OUTLINE[turned(i + 1)]), [x, z] = between(i, t, a, b); return [x, mix(i, t, (o) => o.foot) + 0.5, z]; };
    m.at(rich ? 0.96 + 0.07 * (k % 2) : 0.995).quad(at(k / per, true), at((k + 1) / per, true), at((k + 1) / per, false), at(k / per, false));
  }
}
