// The arch over the way to the Eye, the Green Man himself, and what is left of both after the fight.
import { blossom, gardenParts, onCrown } from '../andor/garden-parts';
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { across, add, both, round, skin, TAU } from '../power/shape';

/** The arch: half its opening, where its curve springs from, its height, and half its width. */
export const ARCH = { open: 5, spring: 13, high: 22.5, half: 8.2, deep: 5 } as const;
/** The bank that it stands in: half its width, its height, and how far back it goes. */
export const BANK = { half: 92, high: 36, back: 90 } as const;
const arc = (r: number, i: number, n: number): [number, number] => { const a = Math.PI * (1 - i / n); return [r * Math.cos(a), ARCH.spring + r * Math.sin(a)]; };

function arch(m: Model, rich: boolean) {
  const { open, spring, half, deep } = ARCH, n = rich ? 15 : 7, f = deep / 2;
  // Two legs of great blocks, and a curve of cut stones over them. Nothing is carved but the keystone.
  const courses = rich ? 5 : 1;
  for (const s of [-1, 1]) for (let j = 0; j < courses; j++) {
    const y0 = -1 + ((spring + 1) * j) / courses, y1 = -1 + ((spring + 1) * (j + 1)) / courses - (rich ? 0.06 : 0);
    m.at(rich ? 0.96 + 0.08 * chance(j, s + 3) : 1).box(s > 0 ? open : -half, y0, -f, s > 0 ? half : -open, y1, f, 'b');
  }
  for (let i = 0; i < n; i++) {
    const a = arc(open, i, n), b = arc(open, i + 1, n), c = arc(half, i + 1, n), d = arc(half, i, n);
    m.at(rich ? 0.95 + 0.1 * chance(i, 7) : 1);
    m.quad([a[0], a[1], f], [b[0], b[1], f], [c[0], c[1], f], [d[0], d[1], f]).quad([d[0], d[1], -f], [c[0], c[1], -f], [b[0], b[1], -f], [a[0], a[1], -f]);
    m.quad([d[0], d[1], f], [c[0], c[1], f], [c[0], c[1], -f], [d[0], d[1], -f]).at(0.8).quad([a[0], a[1], -f], [b[0], b[1], -f], [b[0], b[1], f], [a[0], a[1], f]);
  }
  // The keystone stands a little proud of the rest.
  m.at(1.04).plate([[-1.5, 17.6], [1.5, 17.6], [2.1, ARCH.high], [-2.1, ARCH.high]], -f - 0.35, f + 0.35, true);
}
/** A circle halved by a winding line, one half rough and the other smooth. */
function sign(m: Model, rich: boolean) {
  const n = rich ? 24 : 6, R = 1.15, edge = (i: number, k: number): [number, number] => { const a = -Math.PI / 2 + (i / n) * Math.PI * k; return [R * Math.cos(a), R * Math.sin(a)]; }, mid = (i: number): [number, number] => { const y = -R + (2 * R * i) / n; return [0.52 * R * Math.sin((y / R) * Math.PI) * Math.sqrt(Math.max(0, 1 - (y / R) ** 2)), y]; };
  for (let i = 0; i < n; i++) for (const k of [1, -1]) {
    const e = (j: number): [number, number] => { const [, y] = mid(j); return [k * Math.sqrt(Math.max(0, R * R - y * y)), y]; }, [a, b, c, d] = [mid(i), e(i), e(i + 1), mid(i + 1)], rough = k < 0, z = (j: number) => 0.12 + (rough && rich ? 0.1 * chance(i + j, 4) : 0);
    m.at(rough ? 0.5 + (rich ? 0.22 * chance(i, 5) : 0.1) : 1.2);
    if (k > 0) m.quad([...a, z(0)], [...b, z(1)], [...c, z(2)], [...d, z(3)]); else m.quad([...b, z(1)], [...a, z(0)], [...d, z(3)], [...c, z(2)]);
  }
  for (let i = 0; i < n * 2; i++) { const a = edge(i, 1), b = edge(i + 1, 1), o = 1.16; m.at(0.62).quad([a[0], a[1], 0.24], [a[0] * o, a[1] * o, 0.24], [b[0] * o, b[1] * o, 0.24], [b[0], b[1], 0.24]).quad([a[0] * o, a[1] * o, 0], [b[0] * o, b[1] * o, 0], [b[0] * o, b[1] * o, 0.24], [a[0] * o, a[1] * o, 0.24]); }
}
/** How far the way has wound aside and gone down, this far in. */
const wound = (t: number): [x: number, y: number] => [5.5 * t * t, -7 * t ** 1.6];
const DEEP = 46;
/** The way in: smooth walls that wind gently down, seen from inside only, and dark at its end. */
function way(m: Model, rich: boolean) {
  const n = rich ? 14 : 6, k = rich ? 10 : 6, line: [number, number][] = [[-ARCH.open, 0], ...Array.from({ length: k + 1 }, (_, i) => arc(ARCH.open, i, k)), [ARCH.open, 0]];
  const ring = (i: number): V[] => { const t = i / n, [x, y] = wound(t); return line.map(([u, v]): V => [u + x, v + y, -t * DEEP]); };
  for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1), dim = 0.95 * (1 - (i + 0.5) / n) ** 1.7 + 0.03; for (let j = 0; j < line.length; j++) { const q = (j + 1) % line.length; m.at(dim * (j === line.length - 1 ? 0.8 : rich ? 0.94 + 0.12 * chance(i, j + 9) : 1)).quad(a[j], b[j], b[q], a[q]); } }
  const end = ring(n), c: V = [wound(1)[0], wound(1)[1] + 9, -DEEP]; m.at(0.01); for (let j = 0; j < end.length; j++) m.tri(c, end[(j + 1) % end.length], end[j]);
}
/** The side of the hill round the arch, with an opening left in its face. */
function bank(m: Model, rich: boolean) {
  const { half, high, back } = BANK, nx = rich ? 24 : 8, nz = rich ? 12 : 5, w = ARCH.half - 0.5, top = ARCH.high - 1.4;
  const crest = (x: number) => { const t = Math.min(1, Math.abs(x) / half); return (high - 2) * (1 - t * t) ** 1.5 * (1 + 0.1 * Math.sin(x * 0.09 + 0.8) * Math.min(1, Math.max(0, Math.abs(x) - w) / 20)) - 3; };
  const lump = (x: number, z: number) => (rich ? 1.3 * Math.sin(x * 0.31 + z * 0.2) + 0.7 * Math.sin(x * 0.8 - z * 0.47) : 0);
  // The face leans back, and wraps round at both sides.
  const fx = [...Array.from({ length: nx / 2 }, (_, i) => -half + ((half - w) * i) / (nx / 2 - 1)), ...Array.from({ length: nx / 2 }, (_, i) => w + ((half - w) * i) / (nx / 2 - 1))], ny = rich ? 6 : 2;
  const bend = (x: number) => -0.0062 * Math.max(0, Math.abs(x) - w) ** 2 * (x > 0 ? 0.8 : 1), face = (x: number, t: number): V => { const y = -4 + (crest(x) + 4) * t, lean = 0.32 * Math.max(0, y) * Math.min(1, Math.max(0, (Math.abs(x) - w) / 30)); return [x, y, bend(x) - lean - (rich && t > 0 && t < 1 ? 0.35 * lump(x * 2.3, y * 3) * Math.min(1, (Math.abs(x) - w) / 5) : 0)]; };
  const stone = (i: number, j: number) => (rich ? 0.86 + 0.24 * chance(i, j + 21) : 0.98);
  for (let i = 0; i < fx.length - 1; i++) {
    if (i === nx / 2 - 1) { // over the arch
      const y = crest(w); m.at(0.98).quad([-w, top, 0], [w, top, 0], [w, y, 0], [-w, y, 0]);
      const round = rich ? 10 : 4; for (let k = 0; k < round; k++) { const p = arc(w, k, round), q = arc(w, k + 1, round); m.quad([...p, 0], [...q, 0], [q[0], top, 0], [p[0], top, 0]); } // and down to its curve
      continue;
    }
    for (let j = 0; j < ny; j++) m.at(stone(i, j)).quad(face(fx[i], j / ny), face(fx[i + 1], j / ny), face(fx[i + 1], (j + 1) / ny), face(fx[i], (j + 1) / ny));
  }
  // The top, back to where the hill takes over, and down into it.
  const roof = (i: number, j: number): V => { const x = fx[i], t = j / nz, [, , z0] = face(x, 1), z = z0 + (-back - z0) * t, h = crest(x); return [x, h * (1 - t ** 3) - 6 * t ** 3 + (t > 0 && t < 1 ? lump(x, z) : 0), z]; };
  for (let i = 0; i < fx.length - 1; i++) for (let j = 0; j < nz; j++) m.at(rich ? 0.94 + 0.16 * chance(i, j + 40) : 1.02).quad(roof(i, j), roof(i + 1, j), roof(i + 1, j + 1), roof(i, j + 1));
}

// ---------- The Green Man. He stands fifteen feet high and looks towards +z.
const LEGS = [-1, 1] as const;
/** A limb of twisted vines from ring to ring. */
function vine(m: Model, path: readonly (readonly [V, number])[], sides: number, tones = 7) {
  if (sides < 5) path = path.filter((_, i) => i === 0 || i === path.length - 1 || i === path.length >> 1);
  const rings = path.map(([at, r], k) => { const a = path[Math.max(0, k - 1)][0], b = path[Math.min(path.length - 1, k + 1)][0]; return across(at, add(b, a, -1), round(sides, r), [0, 0, 1], k * 0.5); });
  skin(m, rings, { tone: (i, k) => 0.78 + 0.16 * (i % 3) + 0.1 * chance(i, k + tones) });
}
function body(m: Model, rich: boolean) {
  const n = rich ? 12 : 3;
  for (const s of LEGS) vine(m, [[[s * 1.15, 2, 0.1], 0.72], [[s * 1.15, 4, 0.3], 0.95], [[s * 1.05, 6.6, 0], 1.15]], n);
  vine(m, [[[0, 6, 0], 2], [[0, 8.2, 0.1], 1.85], [[0, 10.4, 0.1], 2.5], [[0, 11.9, 0], 2.25], [[0, 12.5, 0], 1]], rich ? 16 : 4);
  // One arm hangs, and the other is held out with the palm up.
  vine(m, [[[-2.5, 11.4, 0], 0.95], [[-3.3, 9, 0.2], 0.78], [[-3.4, 6.7, 0.8], 0.6], [[-3.3, 5.7, 1.1], 0.62], [[-3.25, 5, 1.3], 0.3]], n);
  vine(m, [[[2.5, 11.4, 0], 0.95], [[3.3, 9.2, 0.6], 0.78], [[3.1, 8.8, 3], 0.58], [[3, 8.9, 3.9], 0.6], [[2.9, 9.05, 4.7], 0.28]], n);
  vine(m, [[[0, 12.2, 0.1], 0.8], [[0, 12.9, 0.25], 0.95], [[0, 13.8, 0.25], 1.15], [[0, 14.7, 0.1], 0.95], [[0, 15.1, 0], 0.35]], n);
  if (rich) m.at(0.95).lathe([[0.16, 13.5], [0.2, 13.8], [0, 14.1]], 5, undefined, 0, 1.42); // his nose
}
/** Leaves that lie over each other like shingles, from the hem up. */
function leaf(m: Model, at: V, out: V, long: number, tone: number) {
  const l = Math.hypot(out[0], out[2]) || 1, a = [out[0] / l, out[2] / l], s: V = [a[1] * long * 0.34, 0, -a[0] * long * 0.34], tip = add(add(at, [0, -long, 0]), [a[0], 0, a[1]], long * 0.24), mid = add(add(at, [0, -long * 0.45, 0]), [a[0], 0, a[1]], long * 0.22);
  m.lined((q) => q.at(tone).tri(at, mid, add(mid, s, -1)).tri(add(mid, s, -1), mid, tip).at(tone * 1.14).tri(at, add(mid, s), mid).tri(mid, add(mid, s), tip), 0.6);
}
function clothes(m: Model, rich: boolean) {
  if (!rich) { m.lathe([[0, 4.8], [2.45, 4.7], [2.85, 6], [2.75, 10.2], [1.7, 12]], 8, [0.6, 0.85, 0.95, 1.05]); for (const s of LEGS) m.lathe([[0, 2.6], [1.15, 2.5], [1.5, 5.6]], 6, [0.6, 0.85], s * 1.15, 0.2); return; }
  const rows = 9, per = 13;
  for (let k = 0; k < rows; k++) { const y = 5.4 + (7 * (k + 0.6)) / rows, r = 2.2 + 0.45 * Math.sin((y - 5) * 0.5) - 0.06 * Math.max(0, y - 11) ** 2, n = per; for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (k % 2)) / n) * TAU; leaf(m, [r * Math.cos(a), y, r * 0.96 * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], 1.35, 0.8 + 0.35 * chance(i, k + 50)); } }
  for (const s of LEGS) for (let k = 0; k < 5; k++) { const y = 2.9 + (k * 3.4) / 5, n = 8; for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (k % 2)) / n) * TAU, r = 0.95 + 0.1 * (y - 2.5); leaf(m, [s * 1.15 + r * Math.cos(a), y + 0.5, 0.2 + r * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], 1, 0.72 + 0.3 * chance(i, k + 60)); } }
}
/** Hair of grass, down to his shoulders. */
function hair(m: Model, rich: boolean) {
  const n = rich ? 46 : 13;
  for (let i = 0; i < n; i++) { const a = Math.PI * (0.96 + 1.08 * ((i * 0.618) % 1)), c = Math.cos(a), s = Math.sin(a), from: V = [0.45 * c, 15.15, 0.45 * s], bow: V = [1.38 * c, 14.2, 0.1 + 1.38 * s], tip: V = [(1.7 + 0.5 * chance(i, 31)) * c, 11.9 + 1.1 * chance(i, 32), 0.1 + 1.75 * s], w = rich ? 0.16 : 0.5, u: V = [-s * w, 0, c * w]; m.lined((q) => q.at(0.85 + 0.35 * chance(i, 33)).quad(add(from, u, -1), add(from, u), add(bow, u), add(bow, u, -1)).tri(add(bow, u, -1), add(bow, u), tip), 0.7); }
}
/** Boots of bark, and the old wound that runs up his cheek and over his head. */
function bark(m: Model, rich: boolean) {
  const n = rich ? 10 : 4;
  for (const s of LEGS) { m.at(0.9).lathe([[1.05, 0], [1.1, 0.5], [0.88, 1.5], [1.02, 2.9], [0.9, 2.95]], n, [0.75, 0.9, 1, 1.1], s * 1.15, 0.15); skin(m, [across([s * 1.15, 0.5, 0.6], [0, 0, 1], round(n, 0.8, 0.5)), ...(rich ? [across([s * 1.2, 0.42, 1.7], [0, 0, 1], round(n, 0.72, 0.42))] : []), across([s * 1.22, 0.3, 2.3], [0, 0, 1], round(n, 0.3, 0.26))]); }
  const scar: V[] = [[0.72, 13.15, 1.12], [0.92, 13.7, 1.18], [0.85, 14.3, 1.0], [0.6, 14.85, 0.72], [0.35, 15.2, 0.2]];
  if (!rich) m.at(0.7).beam(scar[0], scar[4], 0.24, 0.3); else for (let i = 1; i < scar.length; i++) m.at(0.7).beam(scar[i - 1], scar[i], 0.24, 0.3);
}
const eyes = (m: Model) => { for (const s of LEGS) m.at(1.15).lathe([[0, 13.72], [0.17, 13.82], [0.2, 13.95], [0.13, 14.08], [0, 14.14]], 7, undefined, s * 0.46, 1.27); };

// ---------- After the fight
/** The ground round a hole that fire came up through: its rim stands up, and its throat goes down out of sight. */
function pit(m: Model, rich: boolean) {
  const n = rich ? 26 : 10, line: [number, number][] = [[23, -1], [17.5, 1.5], [15, 1.2], [13, -3], [9.5, -11], [6.5, -21]], at = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, ragged = 1 + (k > 0 ? 0.13 * Math.sin(a * 3 + 1) + (rich ? 0.12 * (chance(i % n, k + 70) - 0.5) : 0) : 0.05 * Math.sin(a * 3 + 1)); return [line[k][0] * ragged * Math.cos(a) * 1.2, line[k][1] * (k === 1 ? 0.5 + chance(i % n, 71) : 1), line[k][0] * ragged * Math.sin(a)]; };
  const tone = [1.5, 1, 0.55, 0.25, 0.06];
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) m.at(tone[k - 1] * (rich ? 0.85 + 0.3 * chance(i, k + 72) : 1)).quad(at(i, k - 1), at(i, k), at(i + 1, k), at(i + 1, k - 1));
  const low: V = [0, -23, 0]; m.at(0.01); for (let i = 0; i < n; i++) m.tri(low, at(i + 1, 5), at(i, 5));
}
/** How wide the land is left away round it. */
export const PIT = 17;
/** Leaves that the trees have let fall: a low bank of them with single ones on it. */
function drift(m: Model, rich: boolean) {
  const n = rich ? 22 : 11, rings: [number, number][] = [[1, -0.15], [0.84, 0.3], [0.55, 0.8], [0.25, 1.05]], p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, [r, y] = rings[k], w = r * (1 + 0.2 * Math.sin(a * 2 + 2) + 0.13 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5)); return [7.4 * w * Math.cos(a), y * (1 + (k && rich ? 0.35 * (chance(i % n, k + 80) - 0.5) : 0)), 5.6 * w * Math.sin(a)]; };
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.9 + 0.14 * chance(i, 81 + k) : 0.97).quad(p(i, k - 1), p(i, k), p(i + 1, k), p(i + 1, k - 1));
  for (let i = 0; i < n; i++) m.at(1).tri([0, 1.12, 0], p(i + 1, 3), p(i, 3));
  if (rich) for (let i = 0; i < 120; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 120) * 1.12, y = 0.12 + 1.02 * Math.max(0, 1 - r * r), x = 8 * r * Math.cos(a), z = 6 * r * Math.sin(a), t = i * 1.7, c = 0.42 * Math.cos(t), s = 0.42 * Math.sin(t), up = 0.12 + 0.3 * chance(i, 83); m.lined((q) => q.at(0.75 + 0.6 * chance(i, 84)).tri([x - c, y, z - s], [x + s * 0.55, y + up, z - c * 0.55], [x + c, y + 0.1, z + s]).tri([x + c, y + 0.1, z + s], [x - s * 0.55, y + up * 0.7, z + c * 0.55], [x - c, y, z - s])); }
}
/** Loose leaves on flat ground. */
const scatter = (m: Model, rich: boolean) => { const n = rich ? 150 : 26, k = rich ? 0.4 : 0.9; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 9.6 * Math.sqrt((i + 0.5) / n), x = r * Math.cos(a), z = r * Math.sin(a), t = i * 1.3, c = k * Math.cos(t), s = k * Math.sin(t), y = 0.08 + 0.12 * chance(i, 91); m.at(0.75 + 0.5 * chance(i, 92)).tri([x - c, y, z - s], [x - s * 0.6, y + 0.14, z + c * 0.6], [x + c, y, z + s]).tri([x - c, y, z - s], [x + c, y, z + s], [x + s * 0.6, y + 0.1, z - c * 0.6]); } };
/** Caps of every size on a low heap. */
function fungi(m: Model, rich: boolean) {
  m.at(0.8).lathe([[4.6, -0.4], [4.1, 0.6], [2.6, 1.5], [0, 1.9]], rich ? 14 : 8, [0.7, 0.85, 1]);
  const n = rich ? 30 : 5;
  for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 4 * Math.sqrt((i + 0.5) / n), x = r * Math.cos(a), z = r * Math.sin(a), y = 1.75 * (1 - (r / 4.6) ** 2), k = (rich ? 0.35 : 0.7) + 0.5 * chance(i, 95), h = k * (0.9 + chance(i, 96)); m.at(1).lathe([[k * 0.24, y - 0.2], [k * 0.2, y + h], [k, y + h], [k * 0.8, y + h + k * 0.35], [0, y + h + k * 0.55]], rich ? 8 : 5, [1.2, 0.5, 1.05, 0.9 + 0.5 * chance(i, 97)], x, z); }
}
/** A cliff's face, as if cut with a knife: its back is in the hill and its sod hangs over the edge. Its foot is at 0. */
function sheer(m: Model, rich: boolean) {
  const nx = rich ? 16 : 3, ny = rich ? 18 : 3, W = 33, H = 112, at = (i: number, j: number): V => { const x = -W + (2 * W * i) / nx, y = -4 + ((H + 4) * j) / ny, edge = i === 0 || i === nx || j === ny; return [x, y, 4 + (edge || !rich ? 0 : 1.5 * (chance(i, Math.floor(j / 5) + 100) - 0.5) + 0.7 * (chance(i, j + 120) - 0.5))]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) m.at(rich ? 0.86 + 0.16 * chance(i, 140) + 0.12 * chance(Math.floor(i / 2), j + 141) : 0.98).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  for (const s of [-1, 1]) m.at(0.85)[s > 0 ? 'quad' : 'quad']([s * W, -4, s > 0 ? 4 : -44], [s * W, -4, s > 0 ? -44 : 4], [s * W, H, s > 0 ? -44 : 4], [s * W, H, s > 0 ? 4 : -44]);
  m.at(0.9).quad([W, -4, -44], [-W, -4, -44], [-W, H, -44], [W, H, -44]).at(1).quad([-W, H, 4], [W, H, 4], [W, H, -44], [-W, H, -44]);
}
function sod(m: Model, rich: boolean) {
  const n = rich ? 30 : 4, W = 33.5, out = (i: number) => 4.6 + (rich && i % n ? 1.3 * chance(i, 151) : 0.5), low = (i: number) => -0.6 - (rich ? 1.7 * chance(i, 152) : 1);
  for (let i = 0; i < n; i++) { const x = -W + (2 * W * i) / n, u = -W + (2 * W * (i + 1)) / n; m.at(0.98 + 0.08 * chance(i, 153)).quad([x, 1.4, out(i) - 1], [u, 1.4, out(i + 1) - 1], [u, 1.4, -46], [x, 1.4, -46]).at(0.72).quad([x, low(i), out(i)], [u, low(i + 1), out(i + 1)], [u, 1.4, out(i + 1) - 1], [x, 1.4, out(i) - 1]).at(0.5).quad([x, low(i), 0], [u, low(i + 1), 0], [u, low(i + 1), out(i + 1)], [x, low(i), out(i)]); }
  for (const s of [-1, 1]) { const a: V = [s * W, 1.4, out(0) - 1], b: V = [s * W, 1.4, -46], c: V = [s * W, -2, -46], d: V = [s * W, -1, out(0)]; if (s > 0) m.at(0.8).quad(d, c, b, a); else m.at(0.8).quad(c, d, a, b); }
  m.at(0.8).quad([W, -2, -46], [-W, -2, -46], [-W, 1.4, -46], [W, 1.4, -46]);
}

const berries = (m: Model) => { const n = 90, r = 0.15; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 2.39996, y = 0.9 + 3.7 * t, q = 3.35 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (y - 2) / 3) ** 2)); m.at(0.9 + 0.3 * chance(i, 161)).lathe([[0, y - r], [r, y], [0, y + r]], 5, undefined, q * Math.cos(a), q * Math.sin(a)); } };
/** Roses that have climbed a fruit tree: up its trunk, and out among its own blossom. It has the size of the tree. */
const climbing = (m: Model, rich: boolean) => {
  const n = rich ? 330 : 66; for (let i = 0; i < n; i++) { const p = onCrown(i, n); if (p && (!rich || chance(i, 171) < 0.75)) blossom(m, add(p.at, p.out, 0.25), p.out, rich ? 0.75 : 1.7, rich ? 6 : 3, 0.9 + 0.2 * chance(i, 172)); }
  for (let i = 0; i < (rich ? 34 : 8); i++) { const t = i / (rich ? 34 : 8), a = t * 9, r = 1.25 - 0.3 * t, c = Math.cos(a), s = Math.sin(a); blossom(m, [r * c, 0.6 + 7 * t, r * s], [c, 0.3, s], rich ? 0.45 : 0.8, rich ? 6 : 3, 1); }
};
/** Little stars on thin stalks: morningstars, yellowbells and loversknots, by their dye. */
const stars = (m: Model, rich: boolean) => { const n = rich ? 90 : 20; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 5.7 * Math.sqrt((i + 0.5) / n) * (0.85 + 0.3 * chance(i, 181)), x = r * Math.cos(a), z = r * Math.sin(a), y = 0.7 + 0.75 * chance(i, 182); if (rich) m.at(0.9).beam([x, 0, z], [x, y, z], 0.05, 0.05, false); blossom(m, [x, y, z], [0.5 * (chance(i, 183) - 0.5), 1, 0.5 * (chance(i, 184) - 0.5)], rich ? 0.3 : 0.75, 5, 0.9 + 0.2 * chance(i, 185)); } };
const tufts = (m: Model, rich: boolean) => { const n = rich ? 150 : 26; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = 5.9 * Math.sqrt((i + 0.5) / n), x = r * Math.cos(a), z = r * Math.sin(a), t = i * 1.9, w = rich ? 0.12 : 0.5, h = (rich ? 0.9 : 0.8) * (0.7 + 0.6 * chance(i, 191)), c = w * Math.cos(t), s = w * Math.sin(t); m.lined((q) => q.at(0.8 + 0.4 * chance(i, 192)).tri([x - c, 0, z - s], [x + c, 0, z + s], [x + 0.35 * Math.sin(t), h, z + 0.35 * Math.cos(t)]), 0.8); } };

const pick = (...names: (keyof typeof gardenParts & string)[]): Forms => Object.fromEntries(names.map((n) => [n, gardenParts[n]]));
export const parts: Forms = {
  ...pick('bush', 'bush-bloom', 'bed-leaves', 'bed-flowers', 'crown-bloom'),
  'eye-arch': both([16.4, 23.5, 5.7], arch, { stretch: 1.1 }),
  'eye-sign': both([2.7, 2.7, 0.3], sign, { stretch: 1.6, keep: 0.5 }),
  'eye-way': both([21, 25, 46], way, { stretch: 1.1, keep: 1.2 }),
  'eye-bank': both([184, 38, 94], bank, { stretch: 1.15, keep: 3 }),
  'keeper-body': both([8, 15.2, 6], body, { stretch: 1.3 }), 'keeper-leaves': both([5.6, 11, 5.6], clothes, { stretch: 1.3 }), 'keeper-hair': both([4, 4, 4], hair, { stretch: 1.3 }), 'keeper-bark': both([4.4, 15.3, 3.4], bark, { stretch: 1.3 }), 'keeper-eyes': { size: [1.3, 0.5, 0.4], stretch: 1.3, fine: eyes, plain: 'bare', keep: 0.4 },
  'fire-pit': both([56, 26, 46], pit, { stretch: 1.3, keep: 2 }),
  'leaf-drift': both([17, 2, 13], drift, { stretch: 2.4, keep: 0.5 }), 'leaf-scatter': both([20, 0.4, 20], scatter, { stretch: 2.4, keep: 0.5 }),
  'fungus-heap': both([9.4, 4, 9.4], fungi, { stretch: 1.5, keep: 0.5 }),
  'cliff-sheer': both([66, 116, 50], sheer, { stretch: 1.3, keep: 3 }), 'cliff-sod': both([67, 3.8, 52], sod, { stretch: 1.3, keep: 1 }),
  'bush-berries': { size: [7, 5, 7], stretch: 1.7, keep: 0.3, fine: berries, plain: 'bare' }, 'crown-bloom-roses': both([26, 22, 26], climbing, { stretch: 3, keep: 0.8 }),
  'meadow-stars': both([12, 1.6, 12], stars, { stretch: 2, keep: 0.5 }), 'meadow-tufts': both([12, 1.4, 12], tufts, { stretch: 2, keep: 0.4 }),
};
