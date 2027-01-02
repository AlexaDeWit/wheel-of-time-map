// What stands in the rooms of the White Tower (tower-rooms.ts). What the novels describe is said there. The shapes of what they
// only name, such as the lamps in the halls, are ours.
import type { Form, Forms } from '../format';
import { bare, chair, frame, leaf, type P, table, two } from '../furniture/fine-parts';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** The Flame of Tar Valon: a drop with its point up, `h` high, its foot at y. */
export const flame = (h: number, x = 0, y = 0, n = 7): P[] => { const side = (s: number) => Array.from({ length: n }, (_, i): P => { const t = (i + 0.5) / n, w = Math.sin(t * Math.PI) ** 0.9 * (1 - 0.72 * t) * 0.42; return [x + s * w * h, y + t * h]; }); return [[x, y], ...side(1), [x, y + h], ...side(-1).reverse()]; };
/** A vine that climbs from one point to another, with leaves on both sides. */
const vine = (m: Model, x: number, y0: number, y1: number, sway: number, z: number, n: number, w = 0.07) => { let was: V = [x, y0, z]; for (let i = 1; i <= n; i++) { const at: V = [x + sway * Math.sin(i * 1.15), y0 + ((y1 - y0) * i) / n, z]; m.at(1.15).beam(was, at, w, w, false).at(1.28); leaf(m, [at[0], at[1]], [at[0] + (i % 2 ? 1 : -1) * sway * 1.5, at[1] + ((y1 - y0) / n) * 0.7], sway * 0.9, z + 0.01, 0.05); was = at; } };
/** A beast or a bird that never was, in relief: a few leaves make its body, neck, wings and tail. */
function creature(m: Model, k: number, x: number, y: number, s: number, z: number) {
  const f = k % 2 ? 1 : -1, at = (u: number, v: number): P => [x + f * u * s, y + v * s], part = (a: P, b: P, w: number, t: number) => { m.at(t); leaf(m, f > 0 ? a : b, f > 0 ? b : a, w * s, z, 0.07 * s); };
  if (k % 3 < 2) { part(at(-0.5, 0.2), at(0.45, 0.55), 0.42, 1.16); part(at(0.3, 0.5), at(0.62, 1.15), 0.18, 1.2); part(at(0.55, 1.1), at(0.95, 1.05), 0.16, 1.24); for (let i = 0; i < 4; i++) part(at(-0.4, 0.25), at(-1.05 + i * 0.1, 0.9 - i * 0.42), 0.16, 1.12 + 0.05 * i); for (let i = 0; i < 3; i++) part(at(0.05, 0.45), at(-0.5 + i * 0.22, 1.25 - i * 0.05), 0.2, 1.25); for (const u of [-0.05, 0.2]) part(at(u, 0.3), at(u + 0.08, -0.4), 0.07, 1.1); }
  else { part(at(-0.75, 0.35), at(0.5, 0.45), 0.44, 1.16); part(at(0.35, 0.4), at(0.8, 0.95), 0.3, 1.2); part(at(0.65, 0.95), at(1.1, 0.72), 0.22, 1.24); part(at(0.75, 1), at(0.55, 1.45), 0.1, 1.25); for (const u of [-0.6, -0.35, 0.2, 0.42]) part(at(u, 0.35), at(u + 0.1, -0.42), 0.13, 1.1); part(at(-0.7, 0.4), at(-1.1, 1.1), 0.12, 1.2); }
}
/** A hearth of dressed stone: posts at both sides, a lintel, a shelf and a tall breast. */
function mantel(m: Model, w: number, h: number, d: number, open: number, lintel: number, rich: boolean) {
  const a = open / 2, b = w / 2; m.at(0.12).quad([-a, 0, 0.1], [a, 0, 0.1], [a, lintel, 0.1], [-a, lintel, 0.1]).at(0.2).quad([-a, 0, d], [-a, 0, 0.1], [-a, lintel, 0.1], [-a, lintel, d]).quad([a, 0, 0.1], [a, 0, d], [a, lintel, d], [a, lintel, 0.1]).at(0.25).quad([-a, lintel, 0.1], [a, lintel, 0.1], [a, lintel, d], [-a, lintel, d]);
  m.at(0.85).box(-b - 0.3, 0, 0, b + 0.3, 0.3, d + 1.2, 'bk'); for (const s of [-1, 1]) { const x0 = s < 0 ? -b : a, x1 = s < 0 ? -a : b; m.at(0.96).box(x0, 0.3, 0, x1, lintel, d, 'bkt').at(1.06).slab(x0 - 0.1, 0.3, d, x1 + 0.1, 0.9, d + 0.14).slab(x0 - 0.1, lintel - 0.5, d, x1 + 0.1, lintel, d + 0.14); if (rich) vine(m, (x0 + x1) / 2, 1, lintel - 0.6, (x1 - x0) * 0.16, d + 0.06, 9); }
  m.at(1).box(-b, lintel, 0, b, lintel + 1.5, d + 0.05, 'k').at(1.1).box(-b - 0.4, lintel + 1.5, 0, b + 0.4, lintel + 1.85, d + 0.5, 'k').at(0.94).box(-b + 0.3, lintel + 1.85, 0, b - 0.3, h - 0.6, d * 0.6, 'kb').at(1.08).box(-b, h - 0.6, 0, b, h, d * 0.75, 'k');
  if (!rich) return; m.at(1.2).plate(flame(1.25, 0, lintel + 0.12), d + 0.05, d + 0.16); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { m.at(1.1 + 0.05 * (i % 2)); leaf(m, [s * (0.7 + i * (b - 1) / 4), lintel + 0.35 + 0.5 * (i % 2)], [s * (0.7 + (i + 0.9) * (b - 1) / 4), lintel + 0.35 + 0.5 * ((i + 1) % 2)], 0.4, d + 0.07, 0.07); }
  m.at(1.06); frame(m, -b + 0.9, lintel + 2.4, b - 0.9, h - 1.1, d * 0.6, 0.22, 0.14);
}
/** One storey of a gallery round a well, without its wall: the floor, a rail of stone balusters, and posts that bear the next. */
function walk(m: Model, rich: boolean) {
  const X = 6; m.at(1).box(-X, 0, 0, X, 0.7, 5, 'lrkb').at(0.5).quad([-X, 0, 0], [X, 0, 0], [X, 0, 5], [-X, 0, 5]).at(1.05).box(-X, 3.3, 4.2, X, 3.7, 5, 'lr').at(0.92).box(-X, 0.7, 4.3, X, 0.95, 4.9, 'lrb');
  if (rich) for (let i = 0; i < 8; i++) m.at(0.98).lathe([[0.2, 0.95], [0.3, 1.5], [0.14, 2.3], [0.24, 3.3]], 5, undefined, -X + 1.2 + i * 1.42, 4.6);
  m.at(0.98).box(-X, 0.7, 4.1, -X + 0.9, 10, 5, 'tb').at(1.04).box(-X + 0.9, 8.7, 4.3, X, 10, 4.9, 'lrt');
}
const ring = (r0: number, r1: number, a0: number, a1: number, n: number, each: (p: (r: number, k: number) => P, k: number) => void) => { for (let k = 0; k < n; k++) each((r, j) => { const a = a0 + ((a1 - a0) * j) / n; return [r * Math.cos(a), r * Math.sin(a)]; }, k); void r0; void r1; };
/** The stone of a round window: petals left open in three rings round a flame. Its glass is `rose-glass`. */
const ROSE = 13;
const rose = (m: Model) => {
  ring(0, 0, 0, TAU, 48, (p, k) => { const a = p(ROSE, k), b = p(ROSE, k + 1), c = p(ROSE - 1, k + 1), d = p(ROSE - 1, k); m.at(1.05).quad([...d, 0.5], [...a, 0.5], [...b, 0.5], [...c, 0.5]).at(0.7).quad([...c, 0], [...d, 0], [...d, 0.5], [...c, 0.5]); const e = (q: P): P => { const s = (ROSE + 0.6) / Math.max(Math.abs(q[0]), Math.abs(q[1])); return [q[0] * s, q[1] * s]; }; m.at(0.96).quad([...a, 0.3], [...e(a), 0.3], [...e(b), 0.3], [...b, 0.3]); });
  for (const [r, n] of [[4.2, 14], [8.2, 28]] as const) ring(0, 0, 0, TAU, 42, (p, k) => { const a = p(r + 0.25, k), b = p(r + 0.25, k + 1), c = p(r - 0.25, k + 1), d = p(r - 0.25, k); m.at(1).quad([...d, 0.4], [...a, 0.4], [...b, 0.4], [...c, 0.4]); void n; });
  for (const [r0, r1, n] of [[4.3, 8.1, 14], [8.3, 12.2, 28]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.at(0.98).beam([r0 * Math.cos(a), r0 * Math.sin(a), 0.25], [r1 * Math.cos(a), r1 * Math.sin(a), 0.25], 0.34, 0.34, false); }
};
/** A petal of its glass, turned to its place in the ring. */
const petal = (r0: number, r1: number, n: number, i: number) => (m: Model) => { const w = (TAU / n) * 0.43, t = ((i + 0.5) / n) * TAU, c = Math.cos(t), s = Math.sin(t), q = (r: number, a: number): P => { const x = r * Math.sin(a), y = r * Math.cos(a); return [x * c + y * s, y * c - x * s]; }; m.at(0.95 + 0.12 * chance(i, 5)).plate([q(r0 + 0.3, 0), q(r0 + (r1 - r0) * 0.45, -w * 0.8), q(r0 + (r1 - r0) * 0.78, -w), q(r1 - 0.25, 0), q(r0 + (r1 - r0) * 0.78, w), q(r0 + (r1 - r0) * 0.45, w * 0.8)].reverse(), 0.1, 0.16); };
const petals = (name: string, r0: number, r1: number, n: number): Forms => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}-${i}`, { size: [r1 * 2, r1 * 2, 0.16], stretch: 1.1, fine: petal(r0, r1, n, i), plain: petal(r0, r1, n, i) } satisfies Form]));
/** One of the seven bands of colour in the floor of the Hall: it winds out from the Flame to the edge. */
const spiral = (m: Model) => { const n = 28, at = (t: number, e: number): V => { const r = 4.6 + 24.4 * t, a = 1.9 * t ** 0.8 + e * (0.5 - 0.28 * t) * (t < 0.08 ? t / 0.08 : 1); return [r * Math.sin(a), 0.03, r * Math.cos(a)]; }; for (let i = 0; i < n; i++) m.at(0.96 + 0.08 * chance(i, 3)).quad(at(i / n, -0.5), at((i + 1) / n, -0.5), at((i + 1) / n, 0.5), at(i / n, 0.5)); };
/** A twenty-fourth of the platform round the Hall, two steps high. Its middle is the Hall's. */
const stage = (m: Model) => { const k = TAU / 48, n = 3, p = (r: number, i: number, y: number): V => { const a = -k + (2 * k * i) / n; return [r * Math.sin(a), y, r * Math.cos(a) - 36]; }; for (const [r, y0, y1, to] of [[31, 0, 0.55, 32.2], [32.2, 0.55, 1.08, 42]] as const) for (let i = 0; i < n; i++) m.at(0.8).quad(p(r, i + 1, y0), p(r, i, y0), p(r, i, y1), p(r, i + 1, y1)).at(1.02).quad(p(r, i, y1), p(to, i, y1), p(to, i + 1, y1), p(r, i + 1, y1)); };
/** An arch of silver just high enough to walk under, with feet that stand on the ring. */
const archway = (m: Model, n: number, sides: number) => { const line = Array.from({ length: n + 1 }, (_, i): V => { const a = (i / n) * Math.PI; return [2.2 * Math.cos(a), 3.6 + 3.6 * Math.sin(a), 0]; }), all: V[] = [[2.2, 0, 0], ...line, [-2.2, 0, 0]]; tube(m, all, 0.3, sides); };
/** A rounded rod along a line in the plane z = 0. */
function tube(m: Model, line: readonly V[], r: number, sides: number, closed = false) {
  const N = line.length, p = (i: number, j: number): V => { const c = line[(i + N) % N], a = line[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = line[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = (j / sides) * TAU, u = Math.cos(t) * r; return [c[0] + (dy / l) * u, c[1] - (dx / l) * u, c[2] + Math.sin(t) * r]; };
  const from = m.pos.length; for (let i = 0; i < (closed ? N : N - 1); i++) for (let j = 0; j < sides; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); void from;
}
/** The oval ring, a third of it, so that each third can have its colour. */
const oval = (part: number) => (m: Model) => { const n = 12, at = (i: number): V => { const a = ((part * n + i) / (3 * n)) * TAU + Math.PI / 2; return [1.5 * Math.cos(a) * (0.9 + 0.1 * Math.abs(Math.cos(a))), 3.7 + 3.45 * Math.sin(a), 0]; }; m.at(1); tube(m, Array.from({ length: n + 1 }, (_, i) => at(i)), 0.17, 10); };
/** A woman of bronze with both hands raised, who bears a flame between them. */
const bearer = (m: Model) => { m.at(0.9).lathe([[0.34, 0], [0.36, 0.1], [0.2, 0.16]], 10).lathe([[0.26, 0.16], [0.2, 0.5], [0.11, 0.86], [0.15, 1.06], [0.06, 1.2], [0.09, 1.3], [0.08, 1.42], [0, 1.47]], 10, [0.95, 1, 1.05, 1, 1.05, 1, 0.9]); for (const s of [-1, 1]) m.at(1.05).beam([s * 0.13, 1.06, 0], [s * 0.3, 1.34, 0.03], 0.07).beam([s * 0.3, 1.34, 0.03], [s * 0.14, 1.72, 0.03], 0.06); };

const forms: Forms = {
  'lacquer-box': two([0.9, 0.5, 0.65], (m) => { m.at(1).box(-0.45, 0, -0.32, 0.45, 0.34, 0.32, 'b').at(1.15).box(-0.45, 0.35, -0.32, 0.45, 0.46, 0.32, 'b').at(1.6).plate(flame(0.24, 0, 0.06, 4), 0.32, 0.34); }, 2),
  /** A leaf of a great door, seen from both sides: sunk panels in a frame. Its silver is `leaf-flame`. */
  'tall-leaf': two([8, 16, 0.7], (m, rich) => { m.at(0.95).box(-4, 0, -0.25, 4, 16, 0.25); for (const s of [1, -1]) for (let j = 0; j < 4; j++) for (const x of [-1.9, 1.9]) { const z = s * 0.25; if (!rich) continue; const y = 0.6 + j * 3.8, a = s > 0 ? z : z - 0.1, b = s > 0 ? z + 0.1 : z; m.at(1.12); for (const [x0, y0, x1, y1] of [[x - 1.6, y, x + 1.6, y + 0.24], [x - 1.6, y + 3.2, x + 1.6, y + 3.44], [x - 1.6, y + 0.24, x - 1.36, y + 3.2], [x + 1.36, y + 0.24, x + 1.6, y + 3.2]]) m.box(x0, y0, a, x1, y1, b, s > 0 ? 'k' : 'f'); } }, 3),
  'leaf-flame': { size: [2.4, 4.2, 0.5], stretch: 2.5, fine: (m) => { for (const s of [1, -1]) { const p = flame(4.2), q = s > 0 ? p : [...p].reverse(); m.at(1.1); for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; m.tri([0, 1.5, s * 0.25], [a[0], a[1], s * 0.2], [b[0], b[1], s * 0.2]); } } }, plain: 'bare' },
  /** A flat door with a frame, for the outside of a wall. Nothing of it has a back. */
  /** The leaf of a door to a balcony, of small panes. */
  'glazed-leaf': { size: [4.8, 11.5, 0.24], stretch: 1.2, fine: (m) => { const X = 2.34, H = 11.4; for (const x of [-X, X - 0.3]) m.at(1).box(x, 0.06, 0, x + 0.3, H, 0.22); m.at(0.96).box(-X + 0.3, 0.06, 0, X - 0.3, 2.6, 0.22).at(1.05).box(-X + 0.3, 2.6, 0, X - 0.3, 2.9, 0.22).box(-X + 0.3, H - 0.3, 0, X - 0.3, H, 0.22); for (let i = 1; i < 4; i++) { const x = -X + i * X * 0.5; m.at(1).box(x - 0.06, 2.9, 0.05, x + 0.06, H - 0.3, 0.17, 'tb'); } for (let j = 1; j < 4; j++) m.at(1).box(-X + 0.3, 2.9 + j * 2.05 - 0.06, 0.05, X - 0.3, 2.9 + j * 2.05 + 0.06, 0.17, 'lr'); }, plain: (m) => m.at(0.8).box(-2.34, 0.06, 0, 2.34, 11.4, 0.2) },
  // ---------- The galleries ----------
  'gallery-walk': two([12, 10, 5], walk, 1.5),
  /** Three storeys of the same, higher up than anybody walks. */
  'gallery-far': { size: [12, 30, 5], stretch: 1.5, fine: (m) => { for (let k = 0; k < 3; k++) { const y = k * 10; m.at(1).box(-6, y, 0, 6, y + 0.7, 5, 'lrk').at(1.05).box(-6, y + 3.3, 4.2, 6, y + 3.7, 5, 'lr').at(0.98).box(-6, y + 0.7, 4.1, -5.1, y + 10, 5, 'tb').at(1.04).box(-5.1, y + 8.7, 4.3, 6, y + 10, 4.9, 'lrt'); for (let i = 0; i < 6; i++) m.at(0.95).box(-4.6 + i * 1.8, y + 0.7, 4.4, -4.25 + i * 1.8, y + 3.3, 4.75, 'tb'); } }, plain: (m) => m.at(0.95).box(-6, 0, 4.1, 6, 30, 5) },
  'gallery-far-doors': { size: [12, 30, 0.2], stretch: 1.5, fine: (m) => { for (let k = 0; k < 3; k++) m.at(0.95).slab(-1.55, k * 10 + 0.7, 0, 1.55, k * 10 + 7.5, 0.1); }, plain: 'bare' },
  /** The door of a novice's room, in its frame. */
  'plain-door': two([3.9, 7.2, 0.3], (m, rich) => { m.at(1.04).slab(-1.95, 0, 0, -1.55, 7.2, 0.3).slab(1.55, 0, 0, 1.95, 7.2, 0.3).slab(-1.55, 6.8, 0, 1.55, 7.2, 0.3).at(0.97).quad([-1.55, 0, 0.1], [1.55, 0, 0.1], [1.55, 6.8, 0.1], [-1.55, 6.8, 0.1]); if (rich) { for (const y of [0.5, 3.7]) { m.at(1.05); frame(m, -1.2, y, 1.2, y + 2.7, 0.1, 0.14, 0.07); } m.at(0.4).slab(1.05, 3.1, 0.1, 1.3, 3.35, 0.24); } }),
  /** A bed built against the wall at its back, no wider than it must be. */
  'wall-bed': two([6.6, 2.6, 2.7], (m, rich) => { m.at(0.95).box(-3.3, 0, 0, 3.3, 1.3, 2.7, 'bk').at(1.05).box(-3.3, 1.3, 2.5, 3.3, 1.55, 2.7, 'b'); for (const s of [-1, 1]) m.at(1).box(s * 3.2 - 0.1, 1.3, 0, s * 3.2 + 0.1, 2.6, 2.7, 'bk'); if (rich) m.at(0.85).slab(-0.05, 0.1, 2.7, 0.05, 1.3, 2.72); }),
  'wall-bed-bedding': two([6.2, 0.8, 2.4], (m) => { m.at(1).box(-3.1, 0, 0, 3.1, 0.35, 2.4, 'bk').at(1.08).box(-3, 0.35, 0.3, -1.9, 0.62, 2.1, 'b').at(0.92).box(-1.5, 0.35, 0, 3.1, 0.46, 2.4, 'bk').at(1.1).box(-1.7, 0.35, 0, -1.3, 0.5, 2.4, 'bk'); }),
  pegs: two([4, 0.5, 0.45], (m) => { m.at(0.95).slab(-2, 0.1, 0, 2, 0.4, 0.1); for (const x of [-1.6, -0.55, 0.55, 1.6]) m.at(1.05).beam([x, 0.25, 0.1], [x, 0.33, 0.44], 0.08); }),
  // ---------- The Hall of the Tower ----------
  'hall-stage': { size: [11.1, 1.08, 11.1], stretch: 1.1, fine: stage, plain: stage },
  'hall-spiral': { size: [58, 0.06, 58], stretch: 1.1, fine: spiral, plain: spiral },
  /** The Flame of Tar Valon in the middle of that floor. */
  'floor-flame': { size: [6, 0.06, 9.2], stretch: 1.2, fine: (m) => { const p = flame(9.2), mid: V = [0, 0.05, 1.4]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; m.at(1).tri(mid, [a[0], 0.05, 4.6 - a[1]], [b[0], 0.05, 4.6 - b[1]]); } }, plain: 'bare' },
  /** A Sitter's chair, painted all over. */
  'sitters-chair': two([2.5, 4.9, 2.2], (m, rich) => { chair(m, 2.4, 1.6, 4.9, 2.1, rich); if (rich) { m.at(1.16).plate(flame(1.5, 0, 2.5), -0.85, -0.78); vine(m, -0.66, 1.9, 4.3, 0.11, -0.82, 6, 0.04); vine(m, 0.66, 1.9, 4.3, 0.11, -0.82, 6, 0.04); } }),
  /** The Amyrlin Seat: taller than any, and carved with vines. */
  'amyrlin-seat': two([3.6, 8.2, 3], (m, rich) => { chair(m, 3.4, 2, 7.2, 2.8, rich); m.at(1.05).box(-1.7, 0, 1, 1.7, 0.45, 1.5, 'b'); if (!rich) { m.box(-1, 7.1, -1.4, 1, 8.2, -1.15); return; } for (const s of [-1, 1]) { vine(m, s * 1.28, 2.2, 7, 0.16, -1.14, 11, 0.06); vine(m, s * 0.62, 2.2, 6.6, 0.16, -1.16, 10, 0.05); m.at(1.1).lathe([[0.16, 6.9], [0.24, 7.15], [0.1, 7.4], [0, 7.75]], 8, undefined, s * 1.56, -1.27); } m.at(1.15).plate([[-1.3, 7.1], [1.3, 7.1], [0.9, 7.55], [0.35, 7.8], [0, 8.2], [-0.35, 7.8], [-0.9, 7.55]], -1.4, -1.15, true); }),
  /** One of the stripes of paint on its back. */
  'seat-stripe': { size: [0.16, 4.5, 0.04], stretch: 2, fine: (m) => m.at(1).slab(-0.08, 0, 0, 0.08, 4.5, 0.04), plain: 'bare' },
  'rose-tracery': { size: [27.2, 27.2, 0.5], stretch: 1.1, fine: rose, plain: rose },
  ...petals('rose-glass-in', 4.4, 8.1, 14), ...petals('rose-glass-out', 8.4, 12.1, 28),
  'rose-flame': { size: [3.4, 7, 0.16], stretch: 1.1, fine: (m) => m.at(1).plate(flame(7, 0, -3.4), 0.1, 0.16), plain: (m) => m.at(1).plate(flame(7, 0, -3.4), 0.1, 0.16) },
  /** The edge of a wall that was blown out, and what is left of its foot. */
  'hall-breach': { size: [34, 44, 9], stretch: 1.2, fine: (m) => { const n = 26; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 + 0.16 * (chance(i, 91) - 0.5), x = 15 * k * Math.cos(a), y = 21 + 19.5 * k * Math.sin(a), s = 1.5 + 1.8 * chance(i, 92); if (y < 0.5) continue; m.at(0.5 + 0.35 * chance(i, 93)).beam([x - s * 0.7, y - s * 0.3, 1.6], [x + s * 0.7, y + s * 0.4, -1.4 - 2 * chance(i, 94)], s * 1.3, s * 1.5); } for (let i = 0; i < 34; i++) { const x = -15 + 30 * chance(i, 95), z = 7.5 * chance(i, 96) ** 1.6, s = 0.4 + 1.5 * chance(i, 97) * (1 - z / 11); m.at(0.5 + 0.45 * chance(i, 98)).beam([x - s * 0.5, s * 0.3, z], [x + s * 0.5, s * 0.36, z + s * (chance(i, 99) - 0.5)], s * 0.7, s * 0.9); } }, plain: 'bare' },
  // ---------- The Amyrlin's rooms ----------
  /** The hearth of golden marble from Kandor, carved all over. */
  'kandori-hearth': two([10.8, 15, 4], (m, rich) => mantel(m, 10, 15, 2.8, 6, 5.4, rich)),
  /** One panel of pale striped wood, with beasts and birds that nobody knows. Its stripes are `beast-stripes`. */
  'beast-panel': two([4, 12, 0.3], (m, rich) => { m.at(0.98).quad([-2, 0, 0.02], [2, 0, 0.02], [2, 12, 0.02], [-2, 12, 0.02]); m.at(1.05); frame(m, -2, 0, 2, 12, 0, 0.26, 0.2); if (!rich) return; m.slab(-1.74, 3.4, 0, 1.74, 3.6, 0.2); for (let k = 0; k < 3; k++) creature(m, k, 0.1 * (k - 1), 4.5 + k * 2.5, 1.2, 0.06); creature(m, 4, 0, 1.2, 1.25, 0.06); }, [1.3, 1.4, 2]),
  'beast-stripes': { size: [4, 12, 0.3], stretch: [1.3, 1.4, 2], fine: (m) => { for (let i = 0; i < 8; i++) { const x = -1.66 + i * 0.44 + 0.08 * chance(i, 6), w = 0.05 + 0.1 * chance(i, 7); m.at(0.8 + 0.25 * chance(i, 8)).quad([x, 0.28, 0.035], [x + w, 0.28, 0.035], [x + w, 11.72, 0.035], [x, 11.72, 0.035]); } }, plain: 'bare' },
  /** Stone like glittering pearls, round a tall arched window. */
  'pearl-frame': { size: [6.4, 11.6, 0.4], stretch: 1.3, fine: (m) => { const at = (t: number): P => (t < 9 ? [2.65, t] : t > 9 + Math.PI * 2.5 ? [-2.65, 9 - (t - 9 - Math.PI * 2.5)] : [2.65 * Math.cos((t - 9) / 2.5), 8.6 + 2.65 * Math.sin((t - 9) / 2.5)]), long = 18 + Math.PI * 2.5, n = 62; for (let i = 0; i < n; i++) { const [x, y] = at(((i + 0.5) / n) * long); m.at(0.95 + 0.2 * chance(i, 14)).stone(x, y, 0.3, 0.3, 0.22, 7); } m.at(0.8).slab(-3.2, 0, 0, -2.3, 0.3, 0.3).slab(2.3, 0, 0, 3.2, 0.3, 0.3); }, plain: 'bare' },
  /** A small drawing in a plain frame: boats among reeds. */
  'boats-drawing': { size: [2.6, 1.9, 0.14], stretch: 1.5, fine: (m) => { m.at(0.7); frame(m, -1.3, 0, 1.3, 1.9, 0, 0.13, 0.14); m.at(1.15).quad([-1.17, 0.13, 0.04], [1.17, 0.13, 0.04], [1.17, 1.77, 0.04], [-1.17, 1.77, 0.04]); const line = (a: P, b: P, w = 0.03) => m.at(0.35).beam([...a, 0.05], [...b, 0.05], w, 0.01, false); for (const [x, y, s] of [[-0.5, 0.75, 1], [0.3, 0.95, 0.7], [0.75, 0.62, 0.85]]) { line([x - 0.25 * s, y], [x + 0.25 * s, y], 0.06 * s); line([x, y], [x, y + 0.5 * s]); m.at(0.6).tri([x + 0.02, y + 0.08, 0.06], [x + 0.24 * s, y + 0.1, 0.06], [x + 0.02, y + 0.48 * s, 0.06]); } for (let i = 0; i < 16; i++) { const x = -1.1 + 2.2 * chance(i, 2); line([x, 0.16], [x + 0.1 * (chance(i, 3) - 0.5), 0.4 + 0.3 * chance(i, 4)], 0.018); } }, plain: (m) => m.at(1).slab(-1.3, 0, 0, 1.3, 1.9, 0.14) },
  /** A table of Elaida's, its sides and legs carved in rings that hang through each other by threes. */
  'ring-table': two([8, 2.55, 3.9], (m, rich) => { table(m, 8, 2.55, 3.9, rich, 0.2); if (rich) for (let i = -2; i <= 2; i++) for (const [dx, dy] of [[-0.14, 0], [0.14, 0], [0, 0.2]]) { const r = 0.19; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, b = ((k + 1) / 10) * TAU, x = i * 1.35 + dx, y = 2.1 + dy - 0.1; m.at(1.25).beam([x + r * Math.cos(a), y + r * Math.sin(a), 1.78], [x + r * Math.cos(b), y + r * Math.sin(b), 1.78], 0.05, 0.05, false); } } }),
  'ivory-flame': { size: [0.8, 1.5, 0.08], stretch: 2, fine: (m) => m.at(1.1).plate(flame(1.5), 0, 0.08), plain: 'bare' },
  'bearer-lamp': { size: [0.72, 1.76, 0.72], stretch: 1.5, fine: bearer, plain: bearer },
  /** The same bars after something made them run like wax, and let them set again. */
  'melted-bars': { size: [8, 8, 0.6], stretch: 1.4, fine: (m) => { for (let i = 0; i <= 18; i++) { const x = -3.9 + i * 0.433, y = 2.2 + 4.6 * chance(i, 71), lean = 0.5 * (chance(i, 72) - 0.5); m.at(0.8 + 0.3 * chance(i, 73)).lathe([[0.06, y], [0.06, 8]], 5, undefined, x, 0).lathe([[0, y - 0.5], [0.13, y - 0.1], [0.06, y + 0.3]], 5, undefined, x, 0); m.beam([x, 0, 0], [x + lean, 1 + 1.4 * chance(i, 74), 0.1], 0.14); m.lathe([[0.34 + 0.2 * chance(i, 75), 0], [0.2, 0.14], [0, 0.3]], 6, undefined, x + lean * 0.5, 0.1); } m.at(0.9).box(-4, 7.7, -0.1, 4, 7.9, 0.1); }, plain: (m) => m.at(0.8).box(-4, 6, -0.06, 4, 8, 0.06) },
  /** The ring of silver that the three arches stand on. */
  'silver-ring': two([9, 0.7, 9], (m, rich) => m.at(1).lathe([[4.3, 0], [4.5, 0.25], [4.4, 0.55], [4.1, 0.7], [3.8, 0.55], [3.7, 0.25], [3.9, 0]], rich ? 48 : 14)),
  'silver-arch': { size: [5, 7.5, 0.6], stretch: 1.2, fine: (m) => { m.at(1); archway(m, 22, 10); }, plain: (m) => { m.at(1); archway(m, 6, 4); } },
  /** What shows between the arches: a light that hurts to look at. */
  'arch-flame': { size: [3.6, 7, 0.1], stretch: 1.3, fine: (m) => { const p: P[] = [[-1.8, 0], [1.8, 0], ...Array.from({ length: 11 }, (_, i): P => { const a = (i / 10) * Math.PI; return [1.8 * Math.cos(a), 3.6 + 3.2 * Math.sin(a)]; })]; m.at(0.9).lined((o) => o.plate(p, 0, 0), 1); }, plain: 'bare' },
  'silver-chalice': two([0.8, 1.1, 0.8], (m, rich) => m.at(1).lathe([[0.3, 0], [0.28, 0.06], [0.07, 0.16], [0.06, 0.4], [0.11, 0.46], [0.07, 0.52], [0.3, 0.68], [0.38, 1.1], [0.34, 1.08], [0.24, 0.74], [0, 0.7]], rich ? 16 : 6), 2),
  'oval-ring-a': { size: [3.4, 7.4, 0.36], stretch: 1.2, fine: oval(0), plain: oval(0) }, 'oval-ring-b': { size: [3.4, 7.4, 0.36], stretch: 1.2, fine: oval(1), plain: oval(1) }, 'oval-ring-c': { size: [3.4, 7.4, 0.36], stretch: 1.2, fine: oval(2), plain: oval(2) },
};

export const roomParts: Forms = bare(forms);
