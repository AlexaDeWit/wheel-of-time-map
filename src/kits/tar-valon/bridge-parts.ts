// The parts of Tar Valon's six bridges and of the gates they lead to. From the books: stone like lace, made with the One
// Power, in one leap from bank to bank; white walls streaked with silver; towers whose feet stand in the river, the greatest
// of them at the bridges, with toothed tops; gates strapped with bronze. The pattern of the lace and every shape are ours.
import { arched } from '../andor/arch';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** The roadway between the lace walls, and the bridge over all, in feet. */
export const ROAD = 60, OVER_ALL = 68;
/** One bay along the bridge. How far down the lace hangs: the roadway lies this far above the foot of a bay. */
export const BAY = 50, DROP = 36;
/** How steep each stretch of the bridge is, from its foot to its top. A part can't lean, so each has a bay of its own, and the
 *  arch is made of straight stretches that meet at little over a degree. */
export const SLOPES = [0.1, 0.088, 0.07, 0.05, 0.03, 0.01] as const;
/** How many bays of each there are on one side of the book's bridge, and what that comes to: 5,700 feet, "nearly a mile". */
export const BAYS = [8, 9, 10, 10, 10, 10] as const;
export const half = (bays: readonly number[]) => ({ long: BAY * bays.reduce((s, n) => s + n, 0), high: BAY * bays.reduce((s, n, k) => s + n * SLOPES[k], 0) });
/** The same arch over another width of water: what is added goes where the bridge is nearly level, so that it grows little in height. */
export function baysFor(long: number): number[] {
  const bays: number[] = [...BAYS]; let more = Math.round(long / 2 / BAY) - half(BAYS).long / BAY;
  for (let i = 0; more !== 0; i++) { const k = 5 - (i % 3); if (more > 0) { bays[k]++; more--; } else { if (bays[k] > 1) bays[k]--; more++; } }
  return bays;
}

type P = readonly [x: number, v: number];
/** Openwork: thin stone along lines drawn on a sheet that leans by `slope`. v is measured from the roadway. */
function lace(m: Model, slope: number, rich: boolean) {
  /** From afar, the same lines cut flat, for each side: a bridge has hundreds of bays. */
  const strip = (a: P, b: P, t: number) => {
    const [ax, ay] = at(...a), [bx, by] = at(...b), k = t / 2 / Math.hypot(bx - ax, by - ay), u = (ay - by) * k, w = (bx - ax) * k, q = (z: number): V[] => [[ax - u, ay - w, z], [bx - u, by - w, z], [bx + u, by + w, z], [ax + u, ay + w, z]];
    const [f, g] = [q(0.6), q(-0.6)]; return m.quad(f[0], f[1], f[2], f[3]).quad(g[3], g[2], g[1], g[0]);
  };
  const at = (x: number, v: number): V => [x, DROP + v + slope * x, 0], rod = (a: P, b: P, t: number, deep = t) => (rich ? m.beam(at(...a), at(...b), t, deep, false) : strip(a, b, t));
  const line = (p: readonly P[], t: number, deep = t) => { for (let i = 1; i < p.length; i++) rod(p[i - 1], p[i], t, deep); };
  const ring = (x: number, v: number, r: number, n: number, t: number) => line(Array.from({ length: n + 1 }, (_, i): P => [x + r * Math.sin((i / n) * TAU), v + r * Math.cos((i / n) * TAU)]), t);
  const H = BAY / 2, bar = (v: number, high: number, deep: number) => m.beam(at(-H, v), at(H, v), high, deep, false);
  m.at(1.03); bar(-2, 4, 2.6); bar(6.3, 1, 2); m.at(0.98); bar(-28.2, 3.4, 3);
  const cells = 5, w = BAY / cells;
  for (let i = 0; i < cells; i++) {
    const x = -H + (i + 0.5) * w;
    if (!rich) { m.at(0.97); line([[x - w / 2, -16], [x, -4], [x + w / 2, -16], [x, -27], [x - w / 2, -16]], 1.5, 1.3); if (i % 2 === 0) { rod([x - w / 2, 0], [x, 6.2], 0.9); rod([x, 6.2], [x + w / 2, 0], 0.9); } else rod([x, 0], [x, 6.2], 1.4); continue; }
    m.at(0.99); rod([x - w / 2, -3.6], [x - w / 2, -27], 1, 1.5);
    for (const s of [-1, 1]) {
      m.at(1.03); line([[x + 5 * s, -18], [x + 4.5 * s, -13.5], [x + 3.3 * s, -9.4], [x + 1.7 * s, -6.2], [x, -4]], 0.75, 1.2); // a pointed arch
      m.at(0.97); line([[x + 5 * s, -18], [x + 3.4 * s, -22.6], [x, -26.6]], 0.7, 1.1); rod([x + 5 * s, -29.6], [x, -33.4], 1.1, 1.4);
    }
    m.at(1.06); ring(x, -13.6, 3.1, 8, 0.55); m.at(1); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; rod([x, -13.6], [x + 3 * Math.sin(a), -13.6 + 3 * Math.cos(a)], 0.42, 0.5); }
    m.at(1.04); ring(x, -21.6, 1.7, 6, 0.45);
    for (const q of [x - w / 4, x + w / 4]) { m.at(1.05); ring(q, 2.9, 2.15, 6, 0.42); m.at(0.98); rod([q - 2.5, 0], [q - 2.5, 5.9], 0.55, 0.7); rod([q, 0.8], [q, 5], 0.3, 0.35); }
  }
}
/** The roadway, and below it the ribs that go over from one sheet of lace to the other. */
function deck(m: Model, slope: number, rich: boolean) {
  const H = BAY / 2, Z = 32, y = (x: number, v: number) => DROP + v + slope * x, rows = rich ? 10 : 1, cols = rich ? 8 : 1;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = -H + (i * BAY) / rows, b = a + BAY / rows, z0 = -Z + (j * 2 * Z) / cols, z1 = z0 + (2 * Z) / cols;
    m.at(rich ? 0.8 + 0.09 * chance(i, j) - (j === 3 || j === 4 ? 0.02 : 0) : 0.83).quad([a, y(a, 0), z1], [b, y(b, 0), z1], [b, y(b, 0), z0], [a, y(a, 0), z0]);
  }
  m.at(0.62).quad([-H, y(-H, -3), -Z], [H, y(H, -3), -Z], [H, y(H, -3), Z], [-H, y(-H, -3), Z]);
  for (const e of [1, -1]) m.at(0.7).quad([e * H, y(e * H, -3), e * Z], [e * H, y(e * H, -3), -e * Z], [e * H, y(e * H, 0), -e * Z], [e * H, y(e * H, 0), e * Z]); // where a bridge ends, or has broken
  if (rich) for (const s of [-1, 1]) m.at(1).beam([-H, y(-H, 0.4), s * 30.4], [H, y(H, 0.4), s * 30.4], 0.9, 1.2, false); // kerbs
  const n = rich ? 8 : 3, under = (k: number) => -5 - 20 * Math.abs((2 * k) / n - 1) ** 2;
  if (!rich) { // the ribs as they look from the side and from below, which is all that shows from afar
    for (const x of [-20, 0, 20]) for (let k = 0; k < n; k++) { const z0 = -Z + (k * 2 * Z) / n, z1 = z0 + (2 * Z) / n, a = y(x, under(k)), b = y(x, under(k + 1)); for (const s of [1, -1]) { const q: V[] = [[x + s, a - 1, z0], [x + s, b - 1, z1], [x + s, b + 1, z1], [x + s, a + 1, z0]]; m.at(0.86); if (s < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } m.quad([x - 1, a + 1, z0], [x - 1, b + 1, z1], [x + 1, b + 1, z1], [x + 1, a + 1, z0]); }
    return;
  }
  for (const x of [-20, -10, 0, 10, 20]) for (let k = 0; k < n; k++) m.at(0.86).beam([x, y(x, under(k)), -Z + (k * 2 * Z) / n], [x, y(x, under(k + 1)), -Z + ((k + 1) * 2 * Z) / n], 1.6, 1.4, false);
}
const far = half(BAYS);
/** Half a bridge in one piece, its foot at -x, for miles away. Simpler still, its lace closes up to a pale ribbon. */
function ribbon(m: Model, rich: boolean) {
  let x = -far.long / 2, v = 0; const pts: P[] = [[x, 0]];
  SLOPES.forEach((s, k) => { x += BAYS[k] * BAY; v += s * BAYS[k] * BAY; pts.push([x, v]); });
  if (!rich) pts.splice(1, 1);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], Z = 34, low = rich ? -5 : -31, q = (x: number, y: number, z: number): V => [x, y + DROP, z];
    m.at(0.84).quad(q(ax, ay, Z), q(bx, by, Z), q(bx, by, -Z), q(ax, ay, -Z)).at(0.64).quad(q(ax, ay + low, -Z), q(bx, by + low, -Z), q(bx, by + low, Z), q(ax, ay + low, Z));
    m.at(rich ? 1 : 0.92).quad(q(ax, ay + low, Z), q(bx, by + low, Z), q(bx, by + 6, Z), q(ax, ay + 6, Z)).quad(q(bx, by + low, -Z), q(ax, ay + low, -Z), q(ax, ay + 6, -Z), q(bx, by + 6, -Z));
    if (!rich) continue;
    const n = Math.round((bx - ax) / 50), on = (t: number, d: number, z: number): V => q(ax + (bx - ax) * t, ay + (by - ay) * t + d, z);
    for (const z of [-Z, Z]) { m.at(0.98).beam(on(0, -28, z), on(1, -28, z), 5, 4, false); for (let k = 0; k < n; k++) m.at(0.95).beam(on(k / n, -28, z), on((k + 0.5) / n, -4, z), 3.4, 3, false).beam(on((k + 0.5) / n, -4, z), on((k + 1) / n, -28, z), 3.4, 3, false); }
  }
}

/** A tower's outline: how far out at each height. Its foot spreads as a wave does on a beach. */
const SHAFT: readonly P[] = [[64, -10], [63, 2], [56, 16], [51, 38], [48.5, 76], [47.5, 126], [49, 170], [54, 198], [56, 206]];
const TH = 206;
const radius = (y: number) => { const i = Math.max(1, SHAFT.findIndex(([, h]) => h >= y)), [r0, y0] = SHAFT[i - 1], [r1, y1] = SHAFT[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
/** Round the tower the way the wind would go: each rib climbs a sixth of the way about. */
const on = (t: number, y: number, out = 0): V => { const a = (t + 0.16 * Math.max(0, y / TH) ** 1.5) * TAU, r = radius(y) + out; return [r * Math.cos(a), y, -r * Math.sin(a)]; };
function shaft(m: Model, rich: boolean, top = (_: number) => TH) {
  const ribs = 16, per = rich ? 4 : 1, n = ribs * per, rows = rich ? [-10, 2, 16, 38, 76, 126, 170, 198, 206] : [-10, 16, 76, 198, 206];
  const out = (i: number, y: number) => (rich && i % per === 0 ? 2.2 * Math.min(1, Math.max(0, (y + 10) / 40)) : 0);
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, ya = Math.min(rows[k], top(a)), yb = Math.min(rows[k], top(b)), lo = rows[k - 1]; if (ya <= lo && yb <= lo) continue;
    m.at(rich ? [1.06, 0.97, 0.95, 0.99][i % per] : 0.985).quad(on(a, Math.min(lo, ya), out(i, lo)), on(b, Math.min(lo, yb), out(i + 1, lo)), on(b, yb, out(i + 1, yb)), on(a, ya, out(i, ya)));
  }
  if (!rich) return;
  for (let j = 0; j < 30; j++) for (let i = 0; i < 24; i++) { // blocks that lie a little proud
    if (chance(i, j + 200) > 0.2) continue;
    const y = 12 + j * 6, a = (i + (j % 2) / 2) / 24, b = a + 0.036; if (y + 6 > Math.min(top(a), top(b))) continue;
    m.at(0.94 + 0.13 * chance(i, j)).quad(on(a, y, 1.2), on(b, y, 1.2), on(b, y + 5.6, 1.2), on(a, y + 5.6, 1.2)).at(0.7).quad(on(a, y, -0.4), on(b, y, -0.4), on(b, y, 1.2), on(a, y, 1.2));
  }
  for (const [y, h, every] of [[58, 11, 8], [104, 11, 8], [150, 14, 16]]) for (let i = 0; i < every; i++) { // slits under a pointed head
    const c = (i + 0.5) / every, w = 0.0042, up = (t: number, q: number, out: number): V => { const a = t * TAU, r = radius(q) + out + 1; return [r * Math.cos(a), q, -r * Math.sin(a)]; }; // upright, whatever the ribs do
    if (y + h + 4 > top(c)) continue;
    m.at(1.08).quad(up(c - 2.6 * w, y - 1.4, 1.3), up(c + 2.6 * w, y - 1.4, 1.3), up(c + 2.6 * w, y + h + 1, 1.3), up(c - 2.6 * w, y + h + 1, 1.3)).tri(up(c - 2.6 * w, y + h + 1, 1.3), up(c + 2.6 * w, y + h + 1, 1.3), up(c, y + h + 6, 1.3));
    m.at(0.18).quad(up(c - w, y, 1.6), up(c + w, y, 1.6), up(c + w, y + h, 1.6), up(c - w, y + h, 1.6)).tri(up(c - w, y + h, 1.6), up(c + w, y + h, 1.6), up(c, y + h + 2.6, 1.6));
  }
}
/** Its top: a walk that opens like the rim of a shell, with teeth. */
function crown(m: Model, rich: boolean) {
  const n = rich ? 48 : 10, teeth = 16, p = (t: number, y: number, r: number): V => [r * Math.cos(t * TAU), y, -r * Math.sin(t * TAU)];
  m.at(1).lathe(rich ? [[55, -2], [57, 2], [57.5, 4], [61, 11], [64, 16], [65, 17], [65, 22], [61, 22], [61, 17], [0, 17]] : [[55, -2], [65, 17], [65, 22], [61, 22], [0, 17]], n, rich ? [0.9, 1.08, 0.72, 0.84, 1.06, 1, 1.08, 0.8, 0.9] : [0.84, 1, 1.08, 0.9]);
  for (let i = 0; i < teeth; i++) {
    const a = (i + 0.2) / teeth, b = (i + 0.8) / teeth, c = (a + b) / 2, top = 30;
    m.at(1).quad(p(a, 22, 65), p(b, 22, 65), p(b, top, 65.6), p(a, top, 65.6)); if (!rich) { m.at(0.84).quad(p(b, 22, 61), p(a, 22, 61), p(a, top, 65.6), p(b, top, 65.6)); continue; }
    m.at(0.84).quad(p(b, 22, 61), p(a, 22, 61), p(a, top, 61), p(b, top, 61)).at(0.9).quad(p(b, 22, 65), p(b, 22, 61), p(b, top, 61), p(b, top, 65.6)).quad(p(a, 22, 61), p(a, 22, 65), p(a, top, 65.6), p(a, top, 61));
    m.at(1.08).tri(p(a, top, 65.6), p(b, top, 65.6), p(c, top + 3, 63.4)).tri(p(b, top, 65.6), p(b, top, 61), p(c, top + 3, 63.4)).tri(p(b, top, 61), p(a, top, 61), p(c, top + 3, 63.4)).tri(p(a, top, 61), p(a, top, 65.6), p(c, top + 3, 63.4));
    m.at(0.2).quad(p(c - 0.0016, 23, 64.75), p(c + 0.0016, 23, 64.75), p(c + 0.0016, 28.5, 65.25), p(c - 0.0016, 28.5, 65.25));
    for (const q of [i / teeth, (i + 0.5) / teeth]) m.at(1.04).quad(p(q - 0.006, 3, 58.4), p(q + 0.006, 3, 58.4), p(q + 0.006, 16, 65.4), p(q - 0.006, 16, 65.4)).at(0.66).quad(p(q + 0.006, 3, 58.4), p(q + 0.006, 3, 55), p(q + 0.006, 16, 60), p(q + 0.006, 16, 65.4)).quad(p(q - 0.006, 3, 55), p(q - 0.006, 3, 58.4), p(q - 0.006, 16, 65.4), p(q - 0.006, 16, 60));
  }
}

/** Streaks of silver that wander through the stone, mostly downwards. */
function veins(m: Model, rich: boolean) {
  const W = 76, H = 60;
  for (let i = 0; i < 15; i++) {
    let x = (chance(i, 301) - 0.5) * (W - 14), y = H * (0.45 + 0.52 * chance(i, 302)); const n = 9, step = (H * (0.3 + 0.4 * chance(i, 303))) / n, lean = 3.4 * (chance(i, 304) - 0.35), thick = 0.55 * (0.6 + chance(i, 305));
    const w = (q: number) => thick * (0.25 + Math.sin((Math.PI * (q + 0.4)) / (n + 0.8))), path: [number, number, number][] = [[x, y, w(0)]];
    for (let k = 0; k < n && y - step > 0.5; k++) { x = Math.max(-W / 2 + 2, Math.min(W / 2 - 2, x + lean + 2.6 * (chance(i * 7 + k, 306) - 0.5))); y -= step; path.push([x, y, w(k + 1)]); }
    const some = rich ? path : path.filter((_, k) => k % 3 === 0 || k === path.length - 1);
    for (let k = 1; k < some.length; k++) { const [x0, y0, w0] = some[k - 1], [x1, y1, w1] = some[k]; m.at(1 + 0.25 * chance(i, k + 306)).quad([x1 - w1, y1, 0.1], [x1 + w1, y1, 0.1], [x0 + w0, y0, 0.1], [x0 - w0, y0, 0.1]); }
  }
}

/** The way through: wide enough for six wagons side by side. */
export const WAY = { W: 110, H: 170, D: 52, R: 31, RISE: 32, SPRING: 42, ring: 9 };
/** How high a leaf is, from its hinge at -x to where the two meet. */
const LEAF = 30.4, leafTop = (x: number) => WAY.SPRING + WAY.RISE * Math.sqrt(Math.max(0, 1 - ((LEAF / 2 - x) / (WAY.R + 0.4)) ** 2)) - 0.5;
function leaf(m: Model, rich: boolean) {
  const n = rich ? 12 : 5, t = 0.9;
  for (let i = 0; i < n; i++) {
    const a = -LEAF / 2 + (i * LEAF) / n, b = a + LEAF / n, ya = leafTop(a), yb = leafTop(b);
    m.at(rich ? 0.9 + 0.2 * chance(i, 311) : 1); m.quad([a, 0.3, t], [b, 0.3, t], [b, yb, t], [a, ya, t]).quad([b, 0.3, -t], [a, 0.3, -t], [a, ya, -t], [b, yb, -t]).at(1.1).quad([a, ya, t], [b, yb, t], [b, yb, -t], [a, ya, -t]);
  }
  m.at(0.85).quad([-LEAF / 2, 0.3, -t], [-LEAF / 2, 0.3, t], [-LEAF / 2, leafTop(-LEAF / 2), t], [-LEAF / 2, leafTop(-LEAF / 2), -t]).quad([LEAF / 2, 0.3, t], [LEAF / 2, 0.3, -t], [LEAF / 2, leafTop(LEAF / 2), -t], [LEAF / 2, leafTop(LEAF / 2), t]);
}
function straps(m: Model, rich: boolean) {
  const t = 1.25;
  for (let j = 0; j < 9; j++) {
    const y = 2.4 + j * 7.4; let a = -LEAF / 2; while (leafTop(a) < y + 2.4) a += 0.5; if (a > LEAF / 2 - 3) continue;
    m.at(0.98).box(a, y, -t, LEAF / 2, y + 2.1, t);
    if (rich) for (let x = a + 1.4; x < LEAF / 2 - 0.5; x += 3) for (const s of [-1, 1]) m.at(1.2).box(x - 0.45, y + 0.6, s > 0 ? t : -t - 0.45, x + 0.45, y + 1.5, s > 0 ? t + 0.45 : -t, s > 0 ? 'k' : 'f');
  }
  for (const x of [-LEAF / 2, LEAF / 2 - 1.5]) m.at(0.9).box(x, 0.3, -t - 0.1, x + 1.5, Math.min(leafTop(x), leafTop(x + 1.5)) - 0.2, t + 0.1);
}
/** The Flame of Tar Valon, a drop with its point upwards, in relief with lines that wind round it. */
function flame(m: Model, rich: boolean) {
  const n = rich ? 28 : 10, edge = (i: number, k: number): P => { const a = (i / n) * TAU, s = Math.sin(a / 2); return [k * 9 * Math.sin(a) * s ** 1.5, 15 + k * 12.5 * Math.cos(a) * (Math.cos(a) > 0 ? 1.15 : 0.9)]; };
  for (let i = 0; i < n; i++) { const [a, b] = [edge(i + 1, 1), edge(i, 1)], [c, d] = [edge(i + 1, 0.55), edge(i, 0.55)], v = ([x, y]: P, z: number): V => [x, y, z]; m.at(0.92 + 0.2 * (i < n / 2 ? 0 : 1)).quad(v(a, 0), v(b, 0), v(d, 2.2), v(c, 2.2)).at(1.1).tri([0, 14, 3], v(c, 2.2), v(d, 2.2)); }
  const steps = rich ? 14 : 3, round = rich ? 28 : 8; for (let i = 0; i < round; i++) { const p = (k: number): V => [22.5 * Math.cos((k / round) * TAU), 15 + 22.5 * Math.sin((k / round) * TAU), 0]; m.at(0.45).tri([0, 15, 0], p(i), p(i + 1)); } // on a darker ground, or white on white would not show
  for (let k = 0; k < 7; k++) for (let i = 0; i < steps; i++) { const p = (u: number, r: number): V => { const a = (k / 7 + u * 0.3) * TAU, q = 14 + 7 * u + r; return [q * Math.cos(a), 15 + q * Math.sin(a), 0.7]; }, a = i / steps, b = (i + 1) / steps, w = 0.9 * (1 - a * 0.7); m.at(1.05).quad(p(a, -w), p(a, w), p(b, w), p(b, -w)); }
}
/** A post at the foot of the bridge: a stem that opens in leaves round a lamp. */
function post(m: Model, rich: boolean) {
  const n = rich ? 16 : 5; m.at(1).lathe([[3.4, -2], [3.4, 1.4], [2.3, 2.6], [1.5, 7], [1.3, 15], [1.9, 20], [3.2, 22.6], [2.8, 23.2], [0, 23.2]], n, [0.95, 1.06, 0.94, 0.98, 1, 0.84, 1.08, 1]);
  if (rich) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a); m.at(1.04).beam([1.8 * c, 19, 1.8 * s], [4.2 * c, 24.4, 4.2 * s], 0.5, 1.1).beam([4.2 * c, 24.4, 4.2 * s], [3.1 * c, 28.6, 3.1 * s], 0.4, 0.9).beam([3.1 * c, 28.6, 3.1 * s], [0, 31, 0], 0.4, 0.8); }
  else { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.at(1).beam([2.4 * Math.cos(a), 22, 2.4 * Math.sin(a)], [2.8 * Math.cos(a), 29.4, 2.8 * Math.sin(a)], 0.6, 0.6, false); } m.at(0.98).lathe([[3.8, 29], [0, 31]], 5); }
}

/** A banner 30 by 20 on a pole at its left, in the wind. Seven arms of cloth wind out from a flame, each a part in its own color. */
const CX = 15, CY = 10, waver = (x: number, y: number): V => [x - CX, y - 1.6 * (x / 30) ** 2, 1.5 * Math.sin(x * 0.34 + 0.4) * (x / 30)];
function arm(k: number): Form {
  const draw = (m: Model, n: number, turns: number) => {
    const at = (u: number, v: number): V => { const a = ((k + v) / 7 + 0.42 * (1 - u)) * TAU, c = Math.cos(a), s = Math.sin(a), out = Math.min(15 / Math.max(1e-6, Math.abs(c)), 10 / Math.max(1e-6, Math.abs(s))); return waver(CX + c * out * u, CY + s * out * u); };
    for (let i = 0; i < n; i++) for (let j = 0; j < turns; j++) { const q = [at(i / n, j / turns), at((i + 1) / n, j / turns), at((i + 1) / n, (j + 1) / turns), at(i / n, (j + 1) / turns)] as const, b = q.map(([x, y, z]): V => [x, y, z - 0.08]); m.at(1).quad(q[0], q[1], q[2], q[3]).at(0.94).quad(b[3], b[2], b[1], b[0]); }
  };
  return { size: [30, 20, 3], stretch: 2, keep: 1.5, fine: (m) => draw(m, 7, 5), plain: (m) => draw(m, 3, 2) };
}
const drop = (m: Model, n: number) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) { const p = (j: number): V => { const a = (j / n) * TAU, k = Math.sin(a / 2), [x, y, z] = waver(CX + 4.3 * Math.sin(a) * k ** 1.5, CY - 1 + 6.4 * Math.cos(a)); return [x, y, z + (s > 0 ? 0.2 : -0.28)]; }, [x, y, z] = waver(CX, CY - 2), c: V = [x, y, z + (s > 0 ? 0.3 : -0.38)]; m.at(1); if (s > 0) m.tri(c, p(i + 1), p(i)); else m.tri(c, p(i), p(i + 1)); } };
const banners: Forms = {
  ...Object.fromEntries(Array.from({ length: 7 }, (_, k) => [`banner-swirl-${k}`, arm(k)])), 'banner-flame': { size: [9, 13, 2], stretch: 2, keep: 1.5, fine: (m) => drop(m, 20), plain: (m) => drop(m, 8) },
  'banner-pole': { size: [1.6, 46, 1.6], stretch: 1.6, fine: (m) => m.at(0.95).lathe([[0.7, -4], [0.45, 43], [0.8, 44], [0, 46]], 8), plain: (m) => m.at(0.95).lathe([[0.7, -4], [0.45, 43.6], [0, 46]], 4) },
};

const two = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** What the Power made lasts like the ground itself, and the name says so to a ruin: see "Ruins" in docs/KITS.md. */
const bays: Forms = Object.fromEntries(SLOPES.flatMap((s, k) => [[`terrace-lace-${k}`, two([BAY, DROP + 7 + s * BAY, 3], (m, rich) => lace(m, s, rich))], [`terrace-deck-${k}`, two([BAY, DROP + s * BAY, 64], (m, rich) => deck(m, s, rich))]]));
export const bridgeParts: Forms = {
  ...bays, ...banners,
  'terrace-bridge-far': two([far.long, far.high + DROP, OVER_ALL], ribbon, { stretch: [2.2, 2.2, 1.5] }),
  'river-tower': two([128, TH, 128], shaft, { stretch: 2.2 }),
  'river-tower-broken': two([128, 110, 128], (m, rich) => { const top = (t: number) => 64 + 34 * Math.cos(t * TAU) + 9 * Math.sin(t * 5 * TAU); shaft(m, rich, top); const n = rich ? 64 : 16, q = (i: number, y: number, out: number) => on(i / n, y, out), T = (i: number) => top(i / n); for (let i = 0; i < n; i++) m.at(0.62).quad(q(i + 1, 20, -7), q(i, 20, -7), q(i, T(i), -7), q(i + 1, T(i + 1), -7)).at(1.05).quad(q(i, T(i), 0), q(i + 1, T(i + 1), 0), q(i + 1, T(i + 1), -7), q(i, T(i), -7)); for (let i = 0, j = rich ? 1 : 2; i < n; i += j) m.at(0.5).tri([0, 20, 0], q(i, 20, -7), q(i + j, 20, -7)); }, { stretch: 2.2 }),
  'river-crown': two([131, 33, 131], crown, { stretch: 2.2 }),
  veins: two([76, 60, 0.2], veins, { stretch: 2, keep: 1.2 }),
  'bridge-arch': two([WAY.W, WAY.H, WAY.D], (m, rich) => arched(m, rich ? 25 : 9, rich, WAY)),
  'bridge-gate-leaf': two([LEAF, 74, 1.8], leaf), 'bridge-gate-straps': two([LEAF, 74, 2.5], straps, { keep: 2 }),
  flame: two([45, 45, 3], flame, { stretch: 1.6 }),
  'lamp-post': two([8.4, 31, 8.4], post),
};
