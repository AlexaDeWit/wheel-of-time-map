// Drawing for banners: smooth outlines, limbs that taper, and dark lines round them, as flat shapes of plain triangles. Everything is in the
// units of its own picture, x to the right and y up. Beasts face left, which is towards the staff.
export type P = readonly [number, number];
/** A point of an outline. A third number that isn't 0 makes it a sharp corner. */
export type Q = readonly [x: number, y: number, corner?: number];
/** One flat shape. Later ones lie over earlier ones. */
export interface Shape {
  at: readonly P[];
  /** Brightness within its dye: 1 is the dye itself. */
  tone: number;
  /** How wide a dark line runs round it. */
  ink?: number;
  /** Only for an eye close by. */
  small?: boolean;
}
export type Drawing = readonly Shape[];
export const INK = 0.3;

const STEPS = 7;
/** A closed smooth outline through all the points. */
export function outline(points: readonly Q[]): P[] {
  const n = points.length, at = (i: number) => points[(i + n) % n], out: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), ta = a[2] ? [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2] : [(b[0] - at(i - 1)[0]) / 2, (b[1] - at(i - 1)[1]) / 2], tb = b[2] ? [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2] : [(at(i + 2)[0] - a[0]) / 2, (at(i + 2)[1] - a[1]) / 2];
    if (a[2] && b[2]) { out.push([a[0], a[1]]); continue; }
    for (let k = 0; k < STEPS; k++) {
      const t = k / STEPS, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2];
      out.push([0, 1].map((c) => h[0] * a[c]! + h[1] * ta[c] + h[2] * b[c]! + h[3] * tb[c]) as unknown as P);
    }
  }
  return out;
}
/** A leg, a tail or a branch: a smooth line through the points, so wide at each. It ends round, or in a point where the width is 0. */
export function limb(spine: readonly (readonly [x: number, y: number, wide: number])[]): P[] {
  const n = spine.length, at = (i: number) => spine[Math.min(n - 1, Math.max(0, i))], line: [number, number, number][] = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < STEPS + (i === n - 2 ? 1 : 0); k++) {
    const t = k / STEPS, [o, a, b, c] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    line.push([0, 1, 2].map((j) => 0.5 * (2 * a[j] + (b[j] - o[j]) * t + (2 * o[j] - 5 * a[j] + 4 * b[j] - c[j]) * t * t + (3 * a[j] - o[j] - 3 * b[j] + c[j]) * t ** 3)) as [number, number, number]);
  }
  const left: P[] = [], right: P[] = [], cap = (i: number, d: number): P[] => { const [x, y, w] = line[i], r = w / 2, [u, v] = way(i); return r < 0.03 ? [] : [-1, 0, 1].map((k): P => { const a = Math.atan2(v * d, u * d) + k * 0.8; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }); };
  const way = (i: number): P => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  line.forEach(([x, y, w], i) => { const [u, v] = way(i), r = Math.max(0.005, w / 2); left.push([x - v * r, y + u * r]); right.push([x + v * r, y - u * r]); });
  return [...right, ...cap(line.length - 1, 1), ...left.reverse(), ...cap(0, -1)];
}
export const ring = (x: number, y: number, r: number, n = 14, squash = 1, turn = 0): P[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 2 * Math.PI; return [x + r * Math.cos(a), y + r * squash * Math.sin(a)]; });
export const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A drawing at another size and place, mirrored if `k` is negative, and turned. */
export const mirrored = (d: Drawing, wide = 10): Shape[] => d.map((f) => ({ ...f, at: f.at.map(([x, y]): P => [wide - x, y]).reverse() }));
export function moved(d: Drawing, k: number, dx: number, dy: number, turn = 0): Shape[] {
  const c = Math.cos(turn), s = Math.sin(turn), big = Math.abs(k);
  return d.map((f) => ({ ...f, ink: f.ink && f.ink * big, at: f.at.map(([x, y]): P => [dx + k * x * c - big * y * s, dy + k * x * s + big * y * c]) }));
}

const area = (p: readonly P[]) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
/** The same outline with fewer points, never further off than `gap`. Anticlockwise. Nothing at all if it is smaller than that. */
export function thinned(points: readonly P[], gap: number): P[] {
  const p = area(points) < 0 ? [...points].reverse() : [...points];
  const far = p.reduce((b, q, i) => (Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > Math.hypot(p[b][0] - p[0][0], p[b][1] - p[0][1]) ? i : b), 0);
  const cut = (a: number, b: number): P[] => { // Douglas and Peucker's way
    const A = p[a], B = p[b % p.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]);
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const q = p[i], d = l < 1e-9 ? Math.hypot(q[0] - A[0], q[1] - A[1]) : Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / l; if (d > worst) { worst = d; at = i; } }
    return worst > gap ? [...cut(a, at), ...cut(at, b)] : [A];
  };
  const out = [...cut(0, far), ...cut(far, p.length)];
  return out.length > 2 ? out : []; // too small to be seen
}
/** Cuts any outline that doesn't cross itself into triangles, ear by ear. */
export function ears(points: readonly P[]): [P, P, P][] {
  const p = points.filter((q, i) => { const o = points[(i + 1) % points.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-5; }), out: [P, P, P][] = [];
  const turn = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (p.length > 3) {
    let best = -1, most = -Infinity;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], k = turn(a, b, c);
      if (k <= 1e-12) continue;
      if (p.some((q) => q !== a && q !== b && q !== c && turn(a, b, q) >= 0 && turn(b, c, q) >= 0 && turn(c, a, q) >= 0)) continue;
      const long = k / (Math.hypot(c[0] - a[0], c[1] - a[1]) ** 2 + 1e-9); // the least slender first
      if (long > most) { most = long; best = i; }
    }
    if (best < 0) { const flat = p.findIndex((b, i) => Math.abs(turn(p[(i + p.length - 1) % p.length], b, p[(i + 1) % p.length])) <= 1e-12); if (flat < 0) break; p.splice(flat, 1); continue; }
    out.push([p[(best + p.length - 1) % p.length], p[best], p[(best + 1) % p.length]]); p.splice(best, 1);
  }
  if (p.length === 3 && turn(p[0], p[1], p[2]) > 0) out.push([p[0], p[1], p[2]]);
  return out;
}
export interface Flat { corners: readonly P[]; tone: number; /** Which shape it belongs to, from the bottom up. */ level: number }
/** Convex pieces of a drawing, ready to be laid on cloth. `gap`: how far an outline may stray, in the drawing's units. */
export function flats(d: Drawing, gap: number, rich: boolean): Flat[] {
  const out: Flat[] = [];
  d.forEach((f, level) => {
    if (f.small && !rich) return;
    const at = thinned(f.at, gap);
    for (const corners of ears(at)) out.push({ corners, tone: f.tone, level });
    if (!rich || !f.ink) return;
    const n = at.length, w = f.ink, away = at.map((b, i): P => { // the line stands outside the shape, mitred but never spiky
      const a = at[(i + n - 1) % n], c = at[(i + 1) % n], u = [b[1] - a[1], a[0] - b[0]], v = [c[1] - b[1], b[0] - c[0]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1;
      const x = u[0] / lu + v[0] / lv, y = u[1] / lu + v[1] / lv, l = Math.hypot(x, y) || 1, k = w * Math.min(2, 2 / l);
      return [b[0] + (x / l) * k, b[1] + (y / l) * k];
    });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; out.push({ corners: [at[i], away[i], away[j], at[j]], tone: INK, level }); }
  });
  return out;
}
/** Cuts a convex piece where it crosses the line x = `at`: what is left of it, or what is right. */
export function side(p: readonly P[], at: number, right: boolean): P[] {
  const out: P[] = [], ok = (q: P) => (right ? q[0] >= at : q[0] <= at);
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b) && a[0] !== at && b[0] !== at) out.push([at, a[1] + ((b[1] - a[1]) * (at - a[0])) / (b[0] - a[0])]); });
  return out;
}
