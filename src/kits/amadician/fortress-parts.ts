// What only the Fortress of the Light has: the Dome of Truth, outside and in; stark walls for its ranges and barracks; the
// golden sun on white; and the furniture of the Lord Captain Commander's audience chamber.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { parts as tarValon } from '../tar-valon/parts';

type P = readonly [number, number];
const TAU = Math.PI * 2;
const two = (draw: (m: Model, rich: boolean) => void): Pick<Form, 'fine' | 'plain'> => ({ fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
const pane = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

// ---------- The Dome of Truth ----------
/** It is a ring of this many sides. Feet from its middle: the gold of the dome, the great columns, two rows of smaller ones,
 *  the alcoves' faces, and the outside of its wall. */
export const SIDES = 32, GOLD_R = 150, /** From its foot to its peak: with the columns it comes to fifty paces over the dais. */ RISE = 105, COLUMNS = 156, ROWS = [171, 183] as const, WALL = 206, THICK = 5, NICHE = 6;
/** Heights: the great columns, the ring they carry, where the dome starts, and the ceiling behind the columns. */
export const COLUMN = 44, SPRING = 49, CEILING = 39, EAVES = 42;
export const side = (r: number) => 2 * r * Math.tan(Math.PI / SIDES);

/** Half a ball in rings, pressed down to `high`. `inward` shows its inside. */
const ball = (m: Model, r: number, high: number, n: number, rings: number, from: number, inward: boolean, tone: (j: number, i: number) => number) => {
  const a0 = Math.asin(from / high), at = (j: number, i: number): V => { const b = a0 + (j / rings) * (Math.PI / 2 - a0), a = ((i % n) / n) * TAU, q = j === rings ? 0 : Math.cos(b) * r; return [q * Math.cos(a), Math.sin(b) * high, q * Math.sin(a)]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
    const a = at(j, i), b = at(j, i + 1), c = at(j + 1, i + 1), d = at(j + 1, i); m.at(tone(j, i));
    if (inward) { m.tri(a, b, c); if (j < rings - 1) m.tri(a, c, d); } else { m.tri(b, a, d); if (j < rings - 1) m.tri(b, d, c); }
  }
};
const STEPS: P[] = [[178, 0], [178, 7], [171, 8], [171, 15], [165, 16], [165, 23], [156.6, 24]];
const outside = (m: Model, rich: boolean) => { const n = rich ? 64 : 24; m.at(1).lathe(rich ? STEPS : [STEPS[0], [173, 9], STEPS[6]], n, rich ? [0.94, 1.05, 0.94, 1.05, 0.94, 1.05] : [0.95, 1]); ball(m, 160.4, RISE + 8, n, rich ? 13 : 4, 24, false, (_, i) => (rich ? [1.03, 0.97][(i >> 1) % 2] : 1)); };
/** Leaf laid in long panels between narrow ribs, brightest where the lamps are near. */
const inside = (m: Model, rich: boolean) => ball(m, GOLD_R, RISE, rich ? 64 : 24, rich ? 19 : 6, 0, true, (j, i) => (rich ? 1.24 - 0.02 * j + (i % 4 ? 0 : -0.1) + 0.05 * (chance(i, j + 12) - 0.5) : 1.18 - 0.063 * j));
/** What is left once it has come down: pieces of its rim, leaning in a ring. */
const shell = (m: Model, rich: boolean) => {
  const n = rich ? 96 : 15, top = (i: number) => { const a = ((i % n) / n) * TAU; return Math.max(1.5, 23 + 15 * Math.sin(a * 3 + 1) + 11 * Math.sin(a * 7 + 2) + (rich ? 5 * chance(i % n, 3) : 2.5)); }, at = (i: number, y: number, r: number): V => { const a = ((i % n) / n) * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) { const p = top(i), q = top(i + 1), lean = (y: number) => 148 - y * 0.35; m.at(1).quad(at(i + 1, -1, 148), at(i, -1, 148), at(i, p, lean(p)), at(i + 1, q, lean(q))).at(0.8).quad(at(i, -1, 142), at(i + 1, -1, 142), at(i + 1, q, lean(q) - 6), at(i, p, lean(p) - 6)).at(1.1).quad(at(i + 1, q, lean(q)), at(i, p, lean(p)), at(i, p, lean(p) - 6), at(i + 1, q, lean(q) - 6)); }
};
const column = (m: Model, rich: boolean) => { const n = rich ? 28 : 7; m.at(1); if (rich) m.lathe([[5, 0], [5, 0.9], [4.6, 1.3], [4.7, 1.8], [4.1, 2.4], [4.05, 14], [3.7, 41], [4.2, 41.6], [4.9, 42.8], [4.9, 44]], n, [0.97, 1.06, 0.9, 1.05, 1, 1.02, 0.84, 0.95, 1.05]); else m.lathe([[4.8, 0], [4.1, 2.2], [3.75, 41.3], [4.9, 44]], n, [1, 1, 0.95]); };
const columnStump = (m: Model, rich: boolean) => { const n = rich ? 20 : 7, top = (i: number) => 11 + 4 * Math.sin(((i % n) / n) * TAU), at = (i: number, y: number, r: number): V => { const a = ((i % n) / n) * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(1).quad(at(i + 1, 0, 4.6), at(i, 0, 4.6), at(i, 2.4, 4.1), at(i + 1, 2.4, 4.1)).quad(at(i + 1, 2.4, 4.1), at(i, 2.4, 4.1), at(i, top(i), 4), at(i + 1, top(i + 1), 4)).at(1.08).tri([0, 10.4, 0], at(i + 1, top(i + 1), 4), at(i, top(i), 4)); };

const arch = (r: number, y: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => [-r * Math.cos((i / n) * Math.PI), y + r * Math.sin((i / n) * Math.PI)]);
/** The face of a wall with an arched opening in it, and the sides of the opening from z0 to z1. */
const opening = (m: Model, e: number, top: number, r: number, spring: number, z0: number, z1: number, n: number, tone: number) => {
  m.at(tone); pane(m, -e, 0, -r, spring, z1); pane(m, r, 0, e, spring, z1); pane(m, -e, spring, -r, top, z1); pane(m, r, spring, e, top, z1);
  const p = arch(r, spring, n); for (let i = 0; i < n; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; m.at(tone).quad([ax, ay, z1], [bx, by, z1], [bx, top, z1], [ax, top, z1]).at(tone * 0.7).quad([bx, by, z1], [ax, ay, z1], [ax, ay, z0], [bx, by, z0]); }
  m.at(tone * 0.78).quad([-r, 0, z1], [-r, 0, z0], [-r, spring, z0], [-r, spring, z1]).quad([r, 0, z0], [r, 0, z1], [r, spring, z1], [r, spring, z0]);
};
/** A band that follows such an arch, from r0 to r1. */
const hoop = (m: Model, r0: number, r1: number, y: number, z: number, n: number) => { const p = arch(r0, y, n), q = arch(r1, y, n); for (let i = 0; i < n; i++) m.quad([...q[i], z], [...p[i], z], [...p[i + 1], z], [...q[i + 1], z]).quad([...q[i + 1], z], [...q[i + 1], 0], [...q[i], 0], [...q[i], z]); };
const OUT = side(WALL), IN = side(WALL - THICK - NICHE);
/** One side of the wall outside: a blind arch between two piers, under a cornice. All of it white. */
const truthBay = (m: Model, rich: boolean) => {
  const e = OUT / 2, n = rich ? 16 : 5; for (const s of [-1, 1]) m.at(1).slab(s > 0 ? e - 3.4 : -e, 0, 0, s > 0 ? e : -e + 3.4, 37.5, 1.6);
  m.at(0.8); m.plate([[-11, 3.4], [11, 3.4], ...arch(11, 21, n).reverse()] as P[], 0.06, 0.06); m.at(1.05); hoop(m, 11, 13, 21, 0.8, n);
  m.at(1.05).slab(-13, 2.6, 0, 13, 3.6, 1).slab(-e, 0, 0, e, 1.8, 2).at(1).slab(-e, 37.5, 0, e, 40, 1.9).at(1.07).slab(-e, 40, 0, e, EAVES, 3);
  if (!rich) return;
  for (const s of [-1, 1]) { m.at(1.05).slab(s * 12 - 1, 3.6, 0, s * 12 + 1, 20.4, 0.8).slab(s * 12 - 1.4, 20, 0, s * 12 + 1.4, 21.2, 1.2); m.at(1.06).slab(s > 0 ? e - 3.8 : -e, 35.8, 0, s > 0 ? e : -e + 3.8, 37.5, 2.1); }
  for (let i = 0; i < 20; i++) { const x = -e + ((i + 0.5) * 2 * e) / 20; m.at(0.86).box(x - 0.5, 39, 1.9, x + 0.5, 40, 2.7, 'kt'); }
  m.at(0.72); hoop(m, 10.2, 10.4, 21, 0.1, n); for (let j = 1; j < 9; j++) { m.at(0.9); pane(m, -11, 3.6 + j * 2, 11, 3.72 + j * 2, 0.1); }
};
/** One side of it within: a tall alcove for a picture, 15 wide and 30 high, as deep as the part. */
const alcove = (m: Model, rich: boolean) => {
  const e = IN / 2, n = rich ? 16 : 6; opening(m, e, CEILING, 7.5, 22.5, 0, NICHE, n, 0.93); m.at(0.85).quad([-7.5, 0, NICHE], [7.5, 0, NICHE], [7.5, 0.1, 0], [-7.5, 0.1, 0]);
  m.at(1.04).slab(-e, 0, 0, -7.5, 1.6, NICHE + 0.6).slab(7.5, 0, 0, e, 1.6, NICHE + 0.6).slab(-e, CEILING - 2, 0, e, CEILING, NICHE + 1.2);
  if (!rich) return; m.at(1.06); for (const s of [-1, 1]) m.box(s * 8.4 - 0.9, 1.6, NICHE, s * 8.4 + 0.9, 22.5, NICHE + 0.5, 'k'); const p = arch(7.5, 22.5, n), q = arch(9.3, 22.5, n); for (let i = 0; i < n; i++) m.quad([...q[i], NICHE + 0.5], [...p[i], NICHE + 0.5], [...p[i + 1], NICHE + 0.5], [...q[i + 1], NICHE + 0.5]).quad([...q[i + 1], NICHE + 0.5], [...q[i + 1], NICHE], [...q[i], NICHE], [...q[i], NICHE + 0.5]);
};
/** A stay that leans on the foot of the dome. Its back is at z = 0 and its foot stands on the wall. */
const stay = (m: Model, rich: boolean) => { const w = 2.4, q: P[] = [[0, 0], [33, 0], [33, 6], [26, 9], [8, 25], [0, 27]]; for (const s of [1, -1]) { const at = ([z, y]: P): V => [s * w, y, z]; for (let i = 1; i < q.length - 1; i++) { m.at(0.97); if (s > 0) m.tri(at(q[0]), at(q[i + 1]), at(q[i])); else m.tri(at(q[0]), at(q[i]), at(q[i + 1])); } } for (let i = 1; i < q.length - 1; i++) { const [az, ay] = q[i], [bz, by] = q[i + 1], o = rich && i > 1 ? 0.5 : 0; m.at(i > 1 ? 1.07 : 1).quad([-w - o, ay, az], [w + o, ay, az], [w + o, by, bz], [-w - o, by, bz]); } if (rich) m.at(1.07).box(-3, 5.4, 25.5, 3, 7, 34); };

// Pictures of the Children's triumphs, 15 wide and 29 high, in layers: one material to each.
const ARCHED = (k = 1): P[] => [[-7.5 * k, 0], [7.5 * k, 0], ...[...arch(7.5 * k, 22, 12)].reverse()];
const painted = (z: number, draw: (put: (tone: number, q: readonly P[]) => void, rich: boolean) => void): Form => ({ size: [15, 30, 0.3], stretch: 1.2, keep: 1, ...two((m, rich) => draw((tone, q) => { m.at(tone).plate(q, z, z); }, rich)) });
const man = (x: number, y: number, h: number): P[][] => [[[x - h * 0.2, y], [x + h * 0.2, y], [x + h * 0.11, y + h * 0.78], [x - h * 0.11, y + h * 0.78]], Array.from({ length: 6 }, (_, i): P => [x + h * 0.09 * Math.cos((i / 6) * TAU), y + h * 0.89 + h * 0.1 * Math.sin((i / 6) * TAU)])];
const line = (ax: number, ay: number, bx: number, by: number, w: number): P[] => { const n = Math.hypot(bx - ax, by - ay), u = (-(by - ay) / n) * (w / 2), v = ((bx - ax) / n) * (w / 2); return [[ax - u, ay - v], [bx - u, by - v], [bx + u, by + v], [ax + u, ay + v]]; };
const mount = (x: number, y: number, h: number): P[][] => [[[x - h * 0.5, y + h * 0.35], [x + h * 0.4, y + h * 0.33], [x + h * 0.45, y + h * 0.65], [x - h * 0.5, y + h * 0.65]], [[x + h * 0.25, y + h * 0.5], [x + h * 0.5, y + h * 0.5], [x + h * 0.78, y + h * 0.95], [x + h * 0.5, y + h * 1.05]], line(x - h * 0.42, y + h * 0.45, x - h * 0.55, y, h * 0.1), line(x + h * 0.3, y + h * 0.45, x + h * 0.6, y + h * 0.05, h * 0.1)];

// ---------- Ranges and barracks ----------
/** A window: a dark pane in a frame of stone that stands out from the wall. */
const light = (m: Model, x: number, y: number, w: number, h: number, rich: boolean, cross = false) => {
  m.at(0.2); pane(m, x - w / 2, y, x + w / 2, y + h, 0.14); if (!rich) return;
  m.at(1.12).slab(x - w / 2 - 0.55, y, 0, x - w / 2, y + h, 0.42).slab(x + w / 2, y, 0, x + w / 2 + 0.55, y + h, 0.42).at(1.2).slab(x - w / 2 - 0.9, y + h, 0, x + w / 2 + 0.9, y + h + 0.9, 0.55).slab(x - w / 2 - 0.9, y - 0.7, 0, x + w / 2 + 0.9, y, 0.8);
  if (cross) { m.at(1.05).slab(x - 0.16, y, 0.1, x + 0.16, y + h, 0.36).slab(x - w / 2, y + h * 0.62, 0.1, x + w / 2, y + h * 0.62 + 0.32, 0.36); }
};
const courses = (m: Model, e: number, y0: number, y1: number, step: number, seed: number) => { for (let y = y0 + step, j = 0; y < y1; y += step, j++) { m.at(0.82); pane(m, -e, y, e, y + 0.1, 0.05); for (let i = 0; i < 4; i++) { const x = -e + (i + 0.3 + 0.4 * chance(i, j + seed)) * (e / 2); m.at(0.84); pane(m, x, y, x + 0.1, Math.min(y1, y + step), 0.05); } } };
/** One bay of a barracks: four floors of plain windows between flat piers, under a heavy edge. The roof behind it is flat. */
const hulk = (m: Model, rich: boolean) => {
  m.at(1); pane(m, -10, 0, 10, 62, 0.02); if (rich) courses(m, 8.2, 0, 57, 2.6, 20);
  for (const s of [-1, 1]) m.at(1.02).slab(s > 0 ? 8.2 : -10, 0, 0, s > 0 ? 10 : -8.2, 58, 1.5); m.at(1.1).slab(-10, 58, 0, 10, 62, 2.4);
  for (let f = 0; f < 4; f++) { for (const x of [-4, 4]) light(m, x, f * 14.5 + (f ? 4.6 : 6.4), 2.3, f ? 5.6 : 3.6, rich); if (f && rich) m.at(1.06).slab(-8.2, f * 14.5 - 0.5, 0, 8.2, f * 14.5 + 0.4, 0.6); }
  if (rich) { m.at(0.9).slab(-10, 0, 0, 10, 2.2, 2); for (let i = 0; i < 7; i++) { const x = -8.6 + i * 2.87; m.at(0.95).box(x - 0.55, 56.3, 0, x + 0.55, 58, 1.9, 'kt'); } }
};
/** One bay of the great ranges. The second floor has its sills 21 feet up. `long` has a row of arched windows there. */
const range = (long: boolean) => (m: Model, rich: boolean) => {
  m.at(1); pane(m, -9, 0, 9, 56, 0.02); if (rich) courses(m, 9, 0, 54, 2.4, 50); light(m, 0, 7, 1.5, 5, rich);
  if (long) for (const x of [-4.4, 4.4]) { const p = arch(1.9, 28, rich ? 8 : 3); m.at(0.2).plate([[x - 1.9, 21], [x + 1.9, 21], ...[...p].reverse().map(([u, v]): P => [u + x, v])], 0.14, 0.14); if (!rich) continue; m.at(1.14).slab(x - 2.5, 21, 0, x - 1.9, 28, 0.5).slab(x + 1.9, 21, 0, x + 2.5, 28, 0.5).slab(x - 2.9, 20.2, 0, x + 2.9, 21, 0.9); const q = arch(2.6, 28, 8); for (let i = 0; i < 8; i++) m.at(1.1 + 0.08 * (i % 2)).quad([q[i][0] + x, q[i][1], 0.5], [p[i][0] + x, p[i][1], 0.5], [p[i + 1][0] + x, p[i + 1][1], 0.5], [q[i + 1][0] + x, q[i + 1][1], 0.5]); }
  else light(m, 0, 21, 4.2, 8, rich, true);
  light(m, 0, 35.5, 3, 5.6, rich, true); light(m, 0, 47.4, 1.7, 4, rich);
  m.at(1.08).slab(-9, 17.4, 0, 9, 18.3, rich ? 0.7 : 0.4).slab(-9, 54, 0, 9, 56, 1.5); if (rich) m.at(1.04).slab(-9, 32, 0, 9, 32.7, 0.5).at(0.92).slab(-9, 0, 0, 9, 2.6, 1);
};

// ---------- The golden sun on white ----------
const sun = (m: Model, R: number, x: number, y: number, z: number, rich: boolean, lay: (u: number, v: number, z: number) => V = (u, v, w) => [u, v, w]) => {
  const n = rich ? 16 : 7, k = rich ? 20 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, far = R * (i % 2 && rich ? 0.76 : 1), w = rich ? 0.2 : 0.3, bend = rich ? 0.05 : 0, p = (r: number, t: number): V => lay(x + r * Math.cos(a + t), y + r * Math.sin(a + t), z); m.at(i % 2 ? 0.92 : 1.05).tri(p(R * 0.4, w), p(R * 0.4, -w), p(far * 0.72, bend + w * 0.45)).tri(p(far * 0.72, bend + w * 0.45), p(R * 0.4, -w), p(far * 0.72, bend - w * 0.3)).tri(p(far * 0.72, bend + w * 0.45), p(far * 0.72, bend - w * 0.3), p(far, -bend * 0.6)); } // rays that flare like flames
  for (let i = 0; i < k; i++) { const a = (i / k) * TAU, b = ((i + 1) / k) * TAU, r = R * 0.43; m.at(1.12).tri(lay(x, y, z + 0.02), lay(x + r * Math.cos(a), y + r * Math.sin(a), z + 0.01), lay(x + r * Math.cos(b), y + r * Math.sin(b), z + 0.01)); }
};
const FW = 18, FH = 10, blow = (u: number, v: number, o = 0): V => [FW * u, 0.4 + FH * v - 1.6 * u * u, 1.3 * Math.sin(u * 7) * u + o];
/** Cloth in the wind from a mast at x = 0, seen from both sides. */
const streaming = (m: Model, n: number, u0: number, u1: number, v0: number, v1: number, o: number, tone: number) => { for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n; m.at(tone + 0.08 * Math.cos(a * 7)); const t = o || 0.001; m.quad(blow(a, v0, t), blow(b, v0, t), blow(b, v1, t), blow(a, v1, t)).quad(blow(b, v0, -t), blow(a, v0, -t), blow(a, v1, -t), blow(b, v1, -t)); } };

// ---------- The audience chamber ----------
const bay = (m: Model, rich: boolean) => { m.at(1).slab(-4, 0, 0, 4, 12, 0.2).at(1.25).slab(-4, 11.3, 0, 4, 12, 0.6).slab(-4, 0, 0, 4, 1, 0.45); for (const x of [-4, 0]) for (const [y0, y1] of [[1.3, 4.4], [4.9, 11]]) { m.at(0.66); pane(m, x + 0.4, y0, x + 3.6, y1, 0.22); if (rich) m.at(1.12).slab(x + 0.75, y0 + 0.35, 0.2, x + 3.25, y1 - 0.35, 0.34); } };
/** Cloth that was a battle banner once, its foot in tatters. */
const trophy = (m: Model, rich: boolean) => { const n = rich ? 12 : 4, foot = (i: number) => (i % 2 ? 0.2 : 2.6) * (0.5 + chance(i, 40)) + (i === 5 || i === 6 ? 2 : 0), z = (u: number, y: number) => 0.35 + 0.12 * Math.sin(u * 2.3 + y * 0.2); for (let i = 0; i < n; i++) { const a = -2.5 + (5 * i) / n, b = a + 5 / n; m.at(0.9 + 0.12 * Math.sin(a * 2.3)).quad([a, foot(i), z(a, 0)], [b, foot(i + 1), z(b, 0)], [b, 9.6, 0.3], [a, 9.6, 0.3]); } if (rich) { m.at(0.45).beam([-2.9, 9.7, 0.35], [2.9, 9.7, 0.35], 0.25); for (const [x, y, r] of [[-1.2, 4, 0.35], [1.1, 6.2, 0.28], [0.5, 3.4, 0.4]] as const) m.at(0.3).plate(Array.from({ length: 6 }, (_, i): P => [x + r * Math.cos(i * 1.047), y + r * 1.4 * Math.sin(i * 1.047)]), 0.56, 0.56); } };
const hearth = (m: Model, rich: boolean) => { m.at(1).slab(-10, 0, 0, -8, 8, 3).slab(8, 0, 0, 10, 8, 3).at(1.1).slab(-10.6, 8, 0, 10.6, 9.6, 3.6).at(0.95).quad([-10, 9.6, 3], [10, 9.6, 3], [8, 18, 1], [-8, 18, 1]).quad([10, 9.6, 3], [10, 9.6, 0], [8, 18, 0], [8, 18, 1]).quad([-10, 9.6, 0], [-10, 9.6, 3], [-8, 18, 1], [-8, 18, 0]).at(0.16); pane(m, -8, 0, 8, 8, 0.1); m.at(0.9).slab(-11, 0, 0, 11, 0.4, 5); if (rich) { for (let i = 0; i < 9; i++) { m.at(0.94 + 0.12 * chance(i, 70)).slab(-10.2 + i * 2.27, 8.1, 3.5, -8.05 + i * 2.27, 9.5, 3.75); } for (const s of [-1, 1]) for (let j = 0; j < 5; j++) m.at(1 + 0.1 * (j % 2)).slab(s * 9 - 1.08, j * 1.6 + 0.05, 2.9, s * 9 + 1.08, j * 1.6 + 1.55, 3.15); for (const x of [-5, 5]) m.at(0.4).box(x - 0.15, 0.4, 0.5, x + 0.15, 1.4, 3).box(x - 0.2, 0.4, 2.8, x + 0.2, 2.6, 3.2); } };
/** Heavy and high in the back, without any ornament. It looks along +z. */
const seat = (m: Model, rich: boolean) => { m.at(0.95).box(-1.5, 1.5, -1.2, 1.5, 1.9, 1.3, rich ? '' : 'k').box(-1.5, 1.9, -1.3, 1.5, 6.6, -0.95).at(1.15).box(-1.65, 6.4, -1.4, 1.65, 7, -0.85); for (const s of [-1, 1]) { const x = s * 1.5, o = rich ? 'b' : 'bt'; m.at(0.85).box(x - 0.2, 0, -1.3, x + 0.2, 1.5, -0.9, o).box(x - 0.2, 0, 1, x + 0.2, 3.1, 1.4, o).at(1.1).box(x - 0.25, 3.1, -1.1, x + 0.25, 3.45, 1.55); if (rich) m.at(0.8).box(x - 0.1, 1.9, -0.95, x + 0.1, 3.1, 1); } if (rich) for (let i = 0; i < 3; i++) m.at(1.08).box(-1.3 + i * 0.9, 2.3, -0.96, -0.6 + i * 0.9, 6.2, -0.88); };

// ---------- The yards ----------
const gallows = (m: Model, rich: boolean) => {
  const e = 30; if (rich) for (let i = 0; i < 30; i++) m.at(0.92 + 0.16 * chance(i, 81)).box(-e + i * 2 + 0.05, 8.6, -4, -e + i * 2 + 1.95, 9, 4); else m.at(0.98).box(-e, 8.6, -4, e, 9, 4);
  if (rich) m.at(0.8).box(-e, 8, 3.4, e, 8.6, 3.9).box(-e, 8, -3.9, e, 8.6, -3.4); m.at(0.95).box(-e - 1, 19.2, -0.45, e + 1, 20.1, 0.45);
  for (let i = 0; i < 5; i++) { const x = -e + 0.5 + (i * (2 * e - 1)) / 4; m.at(0.85).box(x - 0.45, -1, -0.45, x + 0.45, 19.2, 0.45, 'bt'); if (rich) for (const s of [-1, 1]) { m.at(0.8).box(x - 0.35, -1, s * 3.6 - 0.35, x + 0.35, 8, s * 3.6 + 0.35, 'bt'); if ((s < 0 && i) || (s > 0 && i < 4)) m.beam([x, 16.2, 0], [x + s * 3, 19.2, 0], 0.45, 0.4, false); } }
  if (rich) { m.at(0.5); for (let i = 0; i < 18; i++) { const x = -e + 3 + i * 3.2; m.at(0.55).quad([x - 1.1, 9.03, 1.3], [x + 1.1, 9.03, 1.3], [x + 1.1, 9.03, 1.15], [x - 1.1, 9.03, 1.15]).quad([x - 1.1, 9.03, -1.15], [x + 1.1, 9.03, -1.15], [x + 1.1, 9.03, -1.3], [x - 1.1, 9.03, -1.3]); } m.at(0.9).beam([e + 0.4, 8.8, 2], [e + 2.2, 13, 2], 0.4); } // trapdoors, and the lever at its end
  const n = rich ? 12 : 1; for (let i = 0; i < n; i++) { const y = 9 - ((i + 1) * 9) / (n + 1), x = -e - (i * 10) / n; if (rich) m.at(1).box(x - 0.95, y - 0.2, -2, x, y, 2); } for (const z of [-2, 2]) m.at(0.85).beam([-e, 8.4, z], [-e - 10.5, 0, z], 0.9, 0.3);
};
/** A post to cut at with a sword, hacked thin in the middle. */
const pell = (m: Model, rich: boolean) => { m.at(1).lathe(rich ? [[0.75, -0.5], [0.7, 2.4], [0.5, 3], [0.62, 3.5], [0.42, 4.2], [0.6, 4.9], [0.68, 6.3], [0, 6.5]] : [[0.75, -0.5], [0.55, 4], [0.66, 6.3], [0, 6.5]], rich ? 9 : 5, rich ? [0.95, 1.35, 1.1, 1.45, 1.2, 1, 1.15] : [1, 1.1, 1.1]); for (const a of [0, 2.1, 4.2]) m.at(0.85).beam([2 * Math.cos(a), 0.1, 2 * Math.sin(a)], [0.5 * Math.cos(a), 1.6, 0.5 * Math.sin(a)], 0.3, 0.3, rich); };
const linen = (m: Model, rich: boolean) => { const sheets = 5; for (let i = 0; i < sheets; i++) { const x0 = -11.4 + i * 4.7, n = rich ? 7 : 1, low = 1.6 + 1.1 * chance(i, 91), q = (u: number, y: number): V => [x0 + 4.1 * u, y, rich ? 0.22 * Math.sin(u * 9 + i) * (1 - (y - low) / 9) + (6.6 - y) * 0.06 : 0]; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n; m.at(0.97 + 0.07 * Math.sin(a * 9 + i)).quad(q(a, low), q(b, low), q(b, 6.5), q(a, 6.5)).quad(q(b, low), q(a, low), q(a, 6.5), q(b, 6.5)); } } };
const prop = (m: Model) => { for (const x of [-12, 12]) m.at(0.9).box(x - 0.18, -0.5, -0.18, x + 0.18, 7, 0.18, 'b'); m.at(0.8).beam([-12, 6.6, 0], [12, 6.6, 0], 0.12, 0.12, false); };
const rack = (m: Model, rich: boolean) => { for (const x of [-4, 4]) m.at(0.85).box(x - 0.2, 0, -0.6, x + 0.2, 5, 0.6, 'b'); m.at(1).box(-4.2, 4.4, -0.2, 4.2, 4.8, 0.2).box(-4.2, 1, -0.2, 4.2, 1.3, 0.2); for (let i = 0; i < (rich ? 10 : 4); i++) { const x = -3.6 + i * (rich ? 0.8 : 2.4); m.at(1.1).beam([x, 0.1, 1], [x + 0.1, 9.5, -0.4], 0.14, 0.14, false); } };
const flags = (m: Model) => { m.at(0.72).quad([-24, 0.08, 24], [24, 0.08, 24], [24, 0.08, -24], [-24, 0.08, -24]); const n = 12; for (let j = 0; j < n; j++) { let x = -24; for (let i = 0; x < 23.9; i++) { const w = Math.min(24 - x, x > 17 ? 24 - x : 3 + 2.8 * chance(i, j + 30)); m.at(0.93 + 0.13 * chance(i, j + 31)).quad([x + 0.06, 0.14, -24 + (j + 1) * 4 - 0.07], [x + w - 0.06, 0.14, -24 + (j + 1) * 4 - 0.07], [x + w - 0.06, 0.14, -24 + j * 4 + 0.07], [x + 0.06, 0.14, -24 + j * 4 + 0.07]); x += w; } } };

/** Lamps to one hoop, and hoops in the chamber: a thousand lamps between them. */
export const LAMPS = 25, HOOPS = 40;
export const fortress: Forms = {
  'dome-white': { size: [356, RISE + 8, 356], stretch: 1.1, ...two(outside) }, 'dome-white-broken': { size: [296, 54, 296], stretch: 1.1, ...two(shell) },
  'dome-leaf': { size: [300, RISE, 300], stretch: 1.1, ...two(inside) },
  'truth-column': { size: [10, 44, 10], stretch: 2.1, ...two(column) }, 'truth-column-broken': { size: [10, 15, 10], stretch: 2.1, ...two(columnStump) },
  /** The ring that the great columns carry, and the dome stands on. */
  'truth-ring': { size: [324, 5, 324], stretch: 1.1, ...two((m, rich) => { const q: P[] = [[150.5, 0], [161, 0], [162, 1.5], [162, 5], [149.4, 5], [149.4, 4], [150.5, 3.4], [150.5, 0]]; m.lathe(rich ? q : [q[0], q[1], q[3], q[4], q[7]], rich ? 64 : 14, rich ? [0.75, 0.9, 1, 1, 1.05, 0.9, 1] : [0.75, 1, 1.05, 1]); }) },
  /** The ceiling over the walk behind the columns, seen from below, and the white roof over it. */
  'truth-ceiling': { size: [402, 6, 402], stretch: 1.1, ...two((m, rich) => { m.lathe([[159, 6], [159, 0], [201, 0]], rich ? 64 : 22, [0.95, 0.8]); }) },
  'truth-roof': { size: [416, 9, 416], stretch: 1.1, ...two((m, rich) => { m.lathe(rich ? [[208, 0], [208, 0.8], [190, 5], [176, 9]] : [[208, 0.4], [176, 9]], rich ? 64 : 32, rich ? [1.05, 0.98, 1] : [1]); }) },
  'truth-bay': { size: [OUT, EAVES, 3], stretch: 1.1, ...two(truthBay) }, 'alcove-bay': { size: [IN, CEILING, NICHE + 1.2], stretch: 1.1, ...two(alcove) },
  'truth-stay': { size: [6, 27, 34], stretch: 1.2, ...two(stay) },
  'truth-floor': { size: [410, 0.3, 410], stretch: 1.1, ...two((m, rich) => { const r = rich ? [205, 196, 166, 148, 120, 90, 60, 30, 0] : [205, 0]; for (let k = 1; k < r.length; k++) m.at(k % 2 ? 1 : 0.93).lathe([[r[k - 1], 0.3], [r[k], 0.3]], rich ? 64 : 32); }) },
  /** Plain steps of white marble, in the middle of the floor. */
  'truth-dais': { size: [36, 3, 36], stretch: 1.3, ...two((m, rich) => { m.lathe([[18, 0], [18, 1], [16, 1], [16, 2], [14, 2], [14, 3], [0, 3]], rich ? 48 : 7, [0.84, 1.03, 0.84, 1.03, 0.84, 1.06]); }) },
  'lamp-hoop': { size: [13, 2.6, 13], stretch: 1.3, ...two((m, rich) => { m.lathe([[6.1, 0.8], [6.4, 0.8], [6.4, 1.1], [6.1, 1.1], [6.1, 0.8]], rich ? 25 : 8); for (let i = 0; i < (rich ? 5 : 3); i++) { const a = (i / (rich ? 5 : 3)) * TAU; m.beam([6.2 * Math.cos(a), 1, 6.2 * Math.sin(a)], [0, 2.6, 0], 0.16, 0.16, false); } }) },
  'lamp-flames': { size: [13.4, 1.1, 13.4], stretch: 1.3, ...two((m, rich) => { const n = rich ? LAMPS : 12; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.lathe([[0, 0], [rich ? 0.34 : 0.45, 0.35], [0, 1.1]], rich ? 6 : 3, undefined, 6.25 * Math.cos(a), 6.25 * Math.sin(a)); } }) },
  'lamp-chain': { size: [0.2, 1, 0.2], stretch: [3, Infinity, 3], ...two((m) => { m.box(-0.1, 0, -0.1, 0.1, 1, 0.1, 'bt'); }) },
  'fresco-hills': painted(0.1, (p) => { p(1, [[-7.5, 0], [7.5, 0], [7.5, 9], [3, 11.5], [-1, 9.5], [-4.5, 12.5], [-7.5, 10]]); }),
  'fresco-host': painted(0.18, (p, rich) => { for (let i = 0; i < (rich ? 9 : 4); i++) { const x = -6.4 + i * (rich ? 0.9 : 2), y = 5.5 + (i % 2) * 0.9; for (const q of man(x, y, 3.2)) p(1 - 0.07 * (i % 2), q); } for (const q of [...mount(-2.6, 1, 5), ...man(-2.7, 3.8, 3.9)]) p(1.04, q); if (rich) for (const q of [...mount(-5.6, 0.6, 4), ...man(-5.7, 2.8, 3.2)]) p(0.95, q); }),
  'fresco-lances': painted(0.24, (p, rich) => { for (let i = 0; i < (rich ? 9 : 4); i++) { const x = -6.2 + i * (rich ? 0.9 : 2); p(1, line(x, 6, x + 1.6, 13.4, 0.16)); } p(1.1, line(-2.3, 5.4, 4.4, 4.2, 0.2)); }),
  'fresco-foe': painted(0.16, (p, rich) => { for (let i = 0; i < (rich ? 7 : 3); i++) { const x = 2.4 + (i % 4) * (rich ? 1.2 : 1.6), y = 0.8 + Math.floor(i / 4) * 3 + 0.5 * chance(i, 5); for (const q of man(x, y, 3)) p(1 - 0.1 * (i % 2), q.map(([u, v]): P => [u + (v - y) * 0.35, v])); } }),
  'fresco-tower': painted(0.14, (p) => { p(1, [[2, 6], [6.6, 6], [6.2, 19], [2.4, 19]]); for (const x of [2.1, 3.9, 5.7]) p(1.05, [[x, 19], [x + 1, 19], [x + 1, 20.6], [x, 20.6]]); p(0.4, [[3.7, 6], [4.9, 6], [4.9, 9], [3.7, 9]]); p(0.4, [[4, 14], [4.6, 14], [4.6, 16], [4, 16]]); }),
  'fresco-scaffold': painted(0.15, (p) => { p(1, [[-1, 5], [7, 5], [7, 5.8], [-1, 5.8]]); for (const x of [-0.6, 6.4]) p(0.9, [[x - 0.2, 1], [x + 0.2, 1], [x + 0.2, 16], [x - 0.2, 16]]); p(1, [[-1, 15.6], [7, 15.6], [7, 16.3], [-1, 16.3]]); }),
  'fresco-sun': painted(0.2, (p, rich) => { const n = rich ? 14 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (r: number, t: number): P => [r * Math.cos(a + t), 21 + r * Math.sin(a + t)]; p(i % 2 ? 0.9 : 1.05, [q(2, -0.2), q(4.6, 0), q(2, 0.2)]); } p(1.1, Array.from({ length: 12 }, (_, i): P => [2.2 * Math.cos((i / 12) * TAU), 21 + 2.2 * Math.sin((i / 12) * TAU)])); }),
  'fresco-sky': painted(0.05, (p) => p(1, ARCHED())),

  'hulk-bay': { size: [20, 62, 2.4], stretch: 1.3, ...two(hulk) },
  'range-bay': { size: [18, 56, 1.5], stretch: 1.35, ...two(range(false)) }, 'corridor-bay': { size: [18, 56, 1.5], stretch: 1.35, ...two(range(true)) },
  /** The stones round a slit that is a real opening. */
  'slit-frame': { size: [3.2, 10.6, 0.5], stretch: 1.3, ...two((m) => { m.at(1.12).slab(-1.5, 0.6, 0, -0.7, 10, 0.4).slab(0.7, 0.6, 0, 1.5, 10, 0.4).slab(-1.6, 9.8, 0, 1.6, 10.6, 0.5).slab(-1.6, 0, 0, 1.6, 0.7, 0.5); }) },

  /** White cloth down a wall, 12 by 30, and on it the golden sun and the gold along its edges. */
  'sun-cloth': { size: [12, 30, 0.9], stretch: [2, 2, 1.5], ...two((m, rich) => { const n = rich ? 12 : 3, z = (x: number) => 0.4 + 0.14 * Math.sin(x * 1.7); for (let i = 0; i < n; i++) { const a = -6 + (12 * i) / n, b = a + 12 / n; m.at(0.98 + 0.05 * Math.sin(a * 1.7)).quad([a, 0, z(a)], [b, 0, z(b)], [b, 29.4, z(b)], [a, 29.4, z(a)]); } m.at(0.6).beam([-6.6, 29.5, 0.4], [6.6, 29.5, 0.4], 0.5); }) },
  'sun-gold': { size: [12, 30, 0.9], stretch: [2, 2, 1.5], keep: 1.2, ...two((m, rich) => { sun(m, 4.9, 0, 18.4, 0.66, rich); m.at(1); pane(m, -6, 0, -5.2, 29.4, 0.62); pane(m, 5.2, 0, 6, 29.4, 0.62); pane(m, -5.2, 0, 5.2, 1, 0.62); }) },
  /** The sun alone, gilded, over a gate. */
  'sun-disc': { size: [10, 10, 0.5], stretch: 2.2, keep: 0.8, ...two((m, rich) => sun(m, 5, 0, 5, 0.3, rich)) },
  /** The same as a flag in the wind. Its mast is at x = 0, and is a part by itself. */
  'sun-flag': { size: [18, 10.8, 2.6], stretch: 2, ...two((m, rich) => streaming(m, rich ? 14 : 4, 0, 1, 0, 1, 0, 1)) },
  'sun-flag-gold': { size: [18, 10.8, 2.6], stretch: 2, keep: 1.2, ...two((m, rich) => { const n = rich ? 14 : 3; streaming(m, n, 0, 1, 0, 0.07, 0.09, 1); streaming(m, n, 0, 1, 0.93, 1, 0.09, 1); streaming(m, 1, 0.95, 1, 0.07, 0.93, 0.09, 1); for (const s of [1, -1]) sun(m, 3.7, 0, 0, 0, rich, (x, y) => { const p = blow(0.46 + (s * x) / FW, 0.5 + y / FH); return [p[0], p[1], p[2] + s * 0.1]; }); }) },
  'flag-mast': { size: [1, 34, 1], stretch: 2, ...two((m, rich) => { m.lathe([[0.45, -1], [0.26, 33], [0.5, 33.4], [0, 34]], rich ? 8 : 4); }) },
  /** The Questioners' red crook, on a white disc over their door. */
  'crook-disc': { size: [9, 9, 0.5], stretch: 1.4, ...two((m, rich) => { m.at(1).plate(Array.from({ length: rich ? 28 : 10 }, (_, i): P => [4.5 * Math.cos((i / (rich ? 28 : 10)) * TAU), 4.5 + 4.5 * Math.sin((i / (rich ? 28 : 10)) * TAU)]), 0, 0.4); }) },
  crook: { size: [3.6, 7.6, 0.3], stretch: 1.4, ...two((m, rich) => { const n = rich ? 12 : 5; m.at(1).slab(-0.9, 0, 0, -0.35, 5.6, 0.25); for (let i = 0; i < n; i++) { const a = Math.PI - (i / n) * 4.2, b = Math.PI - ((i + 1) / n) * 4.2, p = (t: number, r: number): V => [0.72 + r * Math.cos(t), 5.6 + r * Math.sin(t), 0.25]; m.quad(p(a, 1.07), p(b, 1.07), p(b, 1.62), p(a, 1.62)); } }) },

  'panel-bay': { size: [8, 12, 0.6], stretch: [1.5, 1.5, 1.5], ...two(bay) },
  planks: { size: [16, 0.3, 18], stretch: 1.3, ...two((m, rich) => { if (!rich) { m.at(0.84).quad([-8, 0.3, 9], [8, 0.3, 9], [8, 0.3, -9], [-8, 0.3, -9]); return; } m.at(0.66).quad([-8, 0.22, 9], [8, 0.22, 9], [8, 0.22, -9], [-8, 0.22, -9]); for (let i = 0; i < 12; i++) m.at(0.9 + 0.16 * chance(i, 61)).quad([-8, 0.3, -9 + i * 1.5 + 1.46], [8, 0.3, -9 + i * 1.5 + 1.46], [8, 0.3, -9 + i * 1.5 + 0.04], [-8, 0.3, -9 + i * 1.5 + 0.04]); }) },
  'floor-sun': { size: [20, 0.1, 20], stretch: 1.4, keep: 0.6, ...two((m, rich) => sun(m, 10, 0, 0, 0.06, rich, (u, v, z) => [u, z, -v])) },
  trophy: { size: [5.8, 10, 0.7], stretch: 1.5, ...two(trophy) }, 'long-hearth': { size: [22, 18, 5], stretch: 1.3, ...two(hearth) }, 'high-seat': { size: [3.5, 7, 3], stretch: 1.2, ...two(seat) },

  gallows: { size: [72, 20.2, 8], stretch: 1.2, ...two(gallows) }, pell: { size: [4, 6.5, 4], stretch: 1.3, ...two(pell) },
  'drying-linen': { size: [24, 7, 1.2], stretch: 1.3, ...two(linen) }, 'drying-line': { size: [24.4, 7, 0.4], stretch: 1.3, ...two(prop) },
  'lance-rack': { size: [8.6, 9.5, 2], stretch: 1.3, ...two(rack) },
  flagging: { size: [48, 0.16, 48], stretch: 1.4, fine: flags, plain: (m) => m.at(0.98).quad([-24, 0.14, 24], [24, 0.14, 24], [24, 0.14, -24], [-24, 0.14, -24]) },
  'refuse-cart': tarValon['grain-cart'],
};
