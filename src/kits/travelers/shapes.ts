// Ways to shape what carpentry can't: cloth between ropes, and animals. For the kits of people who travel.
import { Model, type V } from '../model';

export const TAU = Math.PI * 2;
export type P = readonly [number, number];
type Tone = number | ((u: number, v: number) => number);
const toneAt = (t: Tone, u: number, v: number) => (typeof t === 'number' ? t : t(u, v));

/** How thick cloth is, in feet. Its two faces would flicker through each other if they were in one place. */
const THICK = 0.14;
/** Cloth over a grid of points, seen from both sides. */
export function cloth(m: Model, nu: number, nv: number, at: (u: number, v: number) => V, tone: Tone = 1, both = true): Model {
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = at(i / nu, j / nv), b = at((i + 1) / nu, j / nv), c = at((i + 1) / nu, (j + 1) / nv), d = at(i / nu, (j + 1) / nv);
    m.at(toneAt(tone, (i + 0.5) / nu, (j + 0.5) / nv)).quad(a, b, c, d);
    if (!both) continue;
    const e = [0, 1, 2].map((k) => c[k] - a[k]), f = [0, 1, 2].map((k) => d[k] - b[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], long = Math.hypot(...n) || 1, back = (p: V): V => [0, 1, 2].map((k) => p[k] - (n[k] / long) * THICK) as unknown as V;
    m.quad(back(d), back(c), back(b), back(a));
  }
  return m;
}
/** A closed skin over a grid of points, its faces turned outwards whichever way the grid runs. */
export function skin(m: Model, nu: number, nv: number, at: (u: number, v: number) => V, tone: Tone = 1): Model {
  const t = cloth(new Model(), nu, nv, at, tone, false);
  let all = 0;
  for (let i = 0; i < t.pos.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = t.pos.slice(i, i + 9); all += a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g); }
  for (let i = 0; i < t.pos.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((o) => t.pos.slice(i + o, i + o + 3) as unknown as V);
    m.at(t.shade[i / 3]); if (all > 0) m.tri(a, b, c); else m.tri(a, c, b);
  }
  return m;
}
/** A limb or a body: rings round a line of points, each with its half width and half height. Both ends are closed. */
export function limb(m: Model, line: readonly (readonly [x: number, y: number, z: number, wide: number, high: number])[], sides: number, tone: Tone = 1): Model {
  const n = line.length - 1, ring = line.map(([x, y, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = Math.hypot(...d) || 1, level = Math.hypot(d[0], d[2]);
    const s: V = level < 0.05 * k ? [0, 0, 1] : [-d[2] / level, 0, d[0] / level], f = d.map((v) => v / k), u: V = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
    return { x, y, z, s, u };
  });
  return skin(m, n + 2, sides, (u, v) => {
    const k = Math.round(u * (n + 2)), i = Math.min(n, Math.max(0, k - 1)), cap = k === 0 || k === n + 2 ? 0.02 : 1, r = ring[i], [, , , w, h] = line[i], a = Math.round(v * sides) / sides * TAU, c = Math.cos(a) * w * cap, e = Math.sin(a) * h * cap;
    return [r.x + r.s[0] * c + r.u[0] * e, r.y + r.s[1] * c + r.u[1] * e, r.z + r.s[2] * c + r.u[2] * e];
  }, tone);
}
export const ball = (m: Model, [x, y, z]: V, [rx, ry, rz]: V, nu: number, nv: number, tone: Tone = 1): Model => skin(m, nu, nv, (u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI; return [x + rx * Math.cos(b) * Math.cos(a), y + ry * Math.sin(b), z + rz * Math.cos(b) * Math.sin(a)]; }, tone);
/** A flat shape on both faces of a cloth that hangs in the plane z = 0, `lift` clear of it. `blow` is how far the cloth has moved. */
export function sewn(m: Model, points: readonly P[], lift: number, blow: (x: number, y: number) => number = () => 0): Model {
  const at = ([x, y]: P, s: number): V => [x, y, blow(x, y) + s * lift];
  for (const s of [1, -1]) for (let i = 1; i < points.length - 1; i++) { const [a, b, c] = [points[0], points[i], points[i + 1]].map((p) => at(p, s)); if (s > 0) m.tri(a, b, c); else m.tri(a, c, b); }
  return m;
}
export const disc = (x: number, y: number, r: number, n = 8, from = 0): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos(from + (i / n) * TAU), y + r * Math.sin(from + (i / n) * TAU)]);
/** A stroke from a to b, `w` wide at first and `e` at its end. */
export const bar = ([ax, ay]: P, [bx, by]: P, w: number, e = w): P[] => { const n = Math.hypot(bx - ax, by - ay) || 1, u = -(by - ay) / n / 2, v = (bx - ax) / n / 2; return [[ax - u * w, ay - v * w], [bx - u * e, by - v * e], [bx + u * e, by + v * e], [ax + u * w, ay + v * w]]; };
