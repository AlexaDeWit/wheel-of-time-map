// What grows at the foot of the trees and in open country: grass, flowers, ferns, brambles, bushes, reeds and fallen leaves.
// Cut from cloth like the trees (sheets.ts): each of three levels starts out as exactly the one before it, and its blades
// and fronds ease out of that. No three.js here.
import { add, chance, Cloth, mid, TAU, unit, type Level, type Packed, type V } from './sheets';
import { DYES, LEVEL, SPECIES } from './species';

/** Each tuft covers some feet of ground. `HERBS` only ever grows at its end. */
export const HERBS = ['grass', 'tallgrass', 'flowers', 'fern', 'bramble', 'bush', 'reeds', 'leaves', 'corn', 'tabac', 'greens', 'peppers', 'vine', 'flax'] as const;
export type Herb = (typeof HERBS)[number];

/** Width and height in feet. */
const SIZE: Record<Herb, readonly [wide: number, tall: number]> = { grass: [6, 1.3], tallgrass: [5.5, 3.2], flowers: [5.5, 1.5], fern: [5.5, 2.3], bramble: [8, 3.4], bush: [6.5, 5.4], reeds: [5, 7], leaves: [7, 0.5], corn: [6.4, 3.6], tabac: [4.6, 4.6], greens: [4, 1.3], peppers: [3.6, 2.2], vine: [6.5, 4.6], flax: [6, 2.5] };
export const sizeOfHerb = (h: Herb) => SIZE[h];

/** A blade, or a tooth of cloth that is several blades from afar. It bends over at its tip. */
interface Blade { foot: V; /** Half its foot, along the sheet it is cut from. */ side: V; tip: V; tone: number }
function blades(c: Cloth, { foot, side, tip, tone }: Blade, seed: number, each: number) {
  const a = add(foot, side, -1), b = add(foot, side), up: V = unit([(tip[0] - foot[0]) * 0.3 + side[2] * 0.4, 1, (tip[2] - foot[2]) * 0.3 - side[0] * 0.4]), tall = tip[1] - foot[1];
  if (c.level === 0) { c.sheet([a, b, tip], [a, b, tip], up, tone, tone); return; }
  for (let k = 0; k < each; k++) {
    const p = mid(a, b, k / each), q = mid(a, b, (k + 1) / each), r = chance(seed, k + 11), out = (k - (each - 1) / 2) / each;
    const end: V = [tip[0] + side[0] * out * 3.2 + (r - 0.5) * tall * 0.3, foot[1] + tall * (0.66 + 0.4 * r), tip[2] + side[2] * out * 3.2 + (chance(seed, k + 23) - 0.5) * tall * 0.3], own = tone * (0.84 + 0.34 * chance(seed, k + 37));
    if (c.level === 1) { c.sheet([p, q, end], [p, q, tip], up, own, tone); continue; }
    // Under one's eyes each blade keeps its width halfway up, and then bends.
    const l = mid(p, end, 0.5), m = mid(q, end, 0.5), lift = tall * 0.14, L: V = add([l[0], l[1] + lift, l[2]], side, -0.05), M: V = add([m[0], m[1] + lift, m[2]], side, 0.05), low = own * 0.8;
    c.sheet([p, q, M], [p, q, m], up, low, own).sheet([p, M, L], [p, m, l], up, low, own).sheet([L, M, end], [l, m, end], up, own * 1.16, own);
  }
}
/** Rows of teeth over a round patch, each row a sheet of its own, one behind the other at every angle. */
function patch(c: Cloth, n: number, r: number, tall: number, wide: number, lean: number, each: number, seed = 0) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed, d = r * Math.sqrt((i + 0.4) / n), turn = chance(i, seed + 1) * TAU, h = tall * (0.68 + 0.42 * chance(i, seed + 2)) * (1 - 0.3 * (d / r) ** 2);
    const foot: V = [d * Math.cos(a), -0.25, d * Math.sin(a)], side: V = [wide * Math.cos(turn), 0, wide * Math.sin(turn)], out = lean * h * (0.35 + 0.8 * (d / r));
    blades(c, { foot, side, tip: [foot[0] + out * Math.cos(a) + 0.15 * h * Math.sin(turn), h, foot[2] + out * Math.sin(a) - 0.15 * h * Math.cos(turn)], tone: 0.82 + 0.3 * chance(i, seed + 3) }, i * 7 + seed, each);
  }
}
/** A flower on its stalk. From afar it is a fleck among the blades. */
function flower(c: Cloth, i: number, r: number, tall: number) {
  const a = i * 2.39996 + 1, d = r * Math.sqrt((i + 0.5) / 11), at: V = [d * Math.cos(a), tall * (0.72 + 0.28 * chance(i, 5)), d * Math.sin(a)], big = 0.13 + 0.07 * chance(i, 6), up = unit([Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5]), n = 5;
  const edge = (k: number, o: number): V => { const t = ((k % n) / n) * TAU + i; return [at[0] + o * Math.cos(t), at[1], at[2] + o * Math.sin(t)]; };
  for (let k = 0; k < n; k++) {
    // Five petals that leave gaps between them, out of a plain fleck of five sides.
    const a = edge(k, big), b = edge(k + 1, big), petal: [V, V, V] = [add(at, [0, -0.04, 0]), edge(k, big * 0.8), add(mid(a, b, 0.5), add(mid(a, b, 0.5), at, -1), 0.6)], from: [V, V, V] = [at, a, b], tone = 0.94 + 0.14 * (k % 2);
    if (c.level === 0) { if (k % 5 < 3) { const fan: [V, V, V] = [edge(0, big), edge(k + 1, big), edge(k + 2, big)]; c.sheet(fan, fan, up, 1, 1, true); } } else c.sheet(petal, c.level === 2 ? petal : from, up, tone, c.level === 2 ? tone : 1, true);
  }
}
/** A frond that arches out from the middle, folded along its rib. Near by its edge is cut into leaflets. */
function frond(c: Cloth, i: number, n: number, r: number, tall: number) {
  const a = ((i + 0.5 * chance(i, 7)) / n) * TAU, far = r * (0.78 + 0.3 * chance(i, 8)), high = tall * (0.72 + 0.36 * chance(i, 9)), way: V = [Math.cos(a), 0, Math.sin(a)], side: V = [-Math.sin(a), 0, Math.cos(a)], tone = 0.84 + 0.3 * chance(i, 10), up = unit([way[0] * 0.5, 1, way[2] * 0.5]);
  const rib = (t: number): V => [way[0] * far * t, -0.2 + high * 1.25 * Math.sin(Math.min(1, t * 1.02) * 2.35) * (1 - 0.12 * t), way[2] * far * t], half = (t: number) => 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.8;
  const steps = 4, cut = c.level === 0 ? 1 : 3;
  for (let s = 0; s < steps; s++) for (const k of [-1, 1]) for (let j = 0; j < cut; j++) {
    const t0 = s / steps, t1 = (s + 1) / steps, u0 = j / cut, u1 = (j + 1) / cut, out = (t: number): V => add(add(rib(t), side, k * half(t)), [0, -0.16, 0]), flat = (f: (t: number) => V, u: number) => mid(f(t0), f(t1), u), own = tone * (k > 0 ? 1.08 : 0.9);
    const A = flat(rib, u0), B = flat(rib, u1), O0 = flat(out, u0), O1 = flat(out, u1);
    if (c.level === 0) { c.sheet([A, B, O1], [A, B, O1], up, own, own).sheet([A, O1, O0], [A, O1, O0], up, own, own); continue; }
    // Between two leaflets the edge draws back almost to the rib, and their points reach out past it.
    const gap = mid(A, O0, 0.3), point = add(O1, add(O1, B, -1), 0.25);
    const near: [V, V, V][] = [[A, B, point], [A, point, gap]], same = c.level === 2; // no finer form under one's eyes
    c.sheet(near[0], same ? near[0] : [A, B, O1], up, own * 1.04, same ? own * 1.04 : own).sheet(near[1], same ? near[1] : [A, O1, O0], up, own * 0.92, same ? own * 0.92 : own);
  }
}
/** A leaf, or from afar a tatter of cloth that is several: it hangs from `at` along `way`. */
export function leaf(c: Cloth, at: V, way: V, side: V, out: V, long: number, wide: number, tone: number, seed: number) {
  const tip = add(at, way, long), l = add(add(at, way, long * 0.42), side, -wide), r = add(add(at, way, long * 0.42), side, wide);
  if (c.level === 0) { c.sheet([l, r, tip], [l, r, tip], out, tone, tone); return; }
  // Near by it is three leaves on one twig, each folded along its middle.
  for (let k = -1; k < 2; k++) {
    const turn = k * 0.75, w = add([way[0] * Math.cos(turn), way[1] * Math.cos(turn), way[2] * Math.cos(turn)], side, Math.sin(turn)), s = add([side[0] * Math.cos(turn), side[1] * Math.cos(turn), side[2] * Math.cos(turn)], way, -Math.sin(turn)), far = long * (k ? 0.86 : 1.08) * (0.86 + 0.28 * chance(seed, k + 40));
    const end = add(at, w, far), a = add(add(at, w, far * 0.5), s, -wide * 0.5), b = add(add(at, w, far * 0.5), s, wide * 0.5), own = tone * (0.9 + 0.24 * chance(seed, k + 50)), cut = [mid(l, r, (k + 1) / 3), mid(l, r, (k + 2) / 3), tip] as const;
    if (c.level === 1) { c.sheet([a, b, end], cut, out, own, tone); continue; }
    const fold = add(add(at, w, far * 0.5), out, -wide * 0.16);
    c.sheet([at, fold, a], [a, mid(a, b, 0.5), a], out, own * 0.9, own).sheet([at, b, fold], [b, b, mid(a, b, 0.5)], out, own * 1.06, own).sheet([a, fold, end], [a, mid(a, b, 0.5), end], out, own * 0.94, own).sheet([fold, b, end], [mid(a, b, 0.5), b, end], out, own * 1.1, own);
  }
}
/** Cloth over a few low boughs, with leaves sewn on in rows, each over the one below: dark low down, light at the crown. */
function bush(c: Cloth, n: number, r: number, tall: number) {
  const boughs: readonly (readonly [x: number, y: number, z: number, wide: number])[] = [[0.08, 0.5, 0.04, 0.52], [0.5, 0.3, 0.2, 0.44], [-0.34, 0.36, 0.42, 0.46], [-0.42, 0.26, -0.34, 0.42], [0.2, 0.34, -0.48, 0.44]], sides = 6, each = Math.ceil(n / 5);
  boughs.forEach(([x, y, z, w], b) => {
    const on = (a: number, up: number, k = 1): V => { const flat = Math.sqrt(Math.max(0, 1 - up * up)) * w * k; return [(x + flat * Math.cos(a)) * r, tall * Math.max(0, y + w * 0.78 * up * k), (z + flat * Math.sin(a)) * r]; };
    const shade = (up: number) => (b ? 0.72 : 0.84) + 0.26 * up, rows = [-0.75, 0.05, 0.68];
    for (let k = 0; k < sides; k++) {
      const a0 = ((k + b * 0.3) / sides) * TAU, a1 = a0 + TAU / sides, out = (up: number): V => unit([Math.cos((a0 + a1) / 2), up + 0.3, Math.sin((a0 + a1) / 2)]), put = (t: readonly [V, V, V], up: number) => c.sheet(t, t, out(up), shade(up), shade(up), false, true);
      for (let q = 0; q < 2; q++) { const [u, v] = [rows[q], rows[q + 1]]; put([on(a0, u, 0.76), on(a1, u, 0.76), on(a1, v, 0.76)], u); put([on(a0, u, 0.76), on(a1, v, 0.76), on(a0, v, 0.76)], u); }
      put([on(a0, 0.68, 0.76), on(a1, 0.68, 0.76), on(0, 1, 0.76)], 1);
    }
    for (let k = 0; k < each; k++) {
      const up = 1 - 1.55 * ((k + 0.5) / each), a = k * 2.39996 + b, out = unit([Math.cos(a), up + 0.3, Math.sin(a)]), side: V = [-Math.sin(a), 0, Math.cos(a)], flat = Math.sqrt(1 - up * up);
      leaf(c, on(a, up, 0.9), unit([Math.cos(a) * (0.4 + 0.5 * up), 0.12 - flat * 0.75, Math.sin(a) * (0.4 + 0.5 * up)]), side, out, 1 * (0.8 + 0.4 * chance(k, b + 61)), 0.56, (shade(up) + 0.12) * (0.86 + 0.28 * chance(k, b + 65)), b * 97 + k);
    }
  });
}
/** Canes that arch over and come down to the ground again, with leaves all along them. */
function bramble(c: Cloth, n: number, r: number, tall: number) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, from = 0.35 * chance(i, 71) * r, far = r * (0.7 + 0.35 * chance(i, 72)), high = tall * (0.6 + 0.44 * chance(i, 73)), b = a + 2 + chance(i, 74), way: V = [Math.cos(a), 0, Math.sin(a)], side: V = [-Math.sin(a), 0, Math.cos(a)], steps = 5;
    const at = (t: number): V => [from * Math.cos(b) + way[0] * far * t, -0.2 + (high + 0.2) * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)) ** 0.8, from * Math.sin(b) + way[2] * far * t];
    for (let s = 0; s < steps; s++) {
      const p = at(s / steps), q = at((s + 1) / steps), one: readonly [V, V, V] = [add(p, side, -0.05), add(p, side, 0.05), q];
      c.sheet(one, one, unit([way[0] * 0.4, 1, way[2] * 0.4]), 1, 1, true);
      for (const k of [-1, 1]) leaf(c, mid(p, q, 0.5 + 0.2 * k), unit([way[0] * 0.5 + side[0] * k, -0.12, way[2] * 0.5 + side[2] * k]), unit([way[0] - side[0] * k * 0.5, 0, way[2] - side[2] * k * 0.5]), unit([way[0] * 0.3 + side[0] * k * 0.3, 1, way[2] * 0.3 + side[2] * k * 0.3]), 0.85 * (0.8 + 0.4 * chance(i * 9 + s, k + 75)), 0.48, 0.8 + 0.22 * (q[1] / tall) + 0.16 * chance(i, s + 76), i * 11 + s * 2 + k);
    }
  }
}

/** An ear of grain on its stalk. */
function ear(c: Cloth, i: number, r: number, tall: number) {
  const a = i * 2.39996 + 0.7, d = r * Math.sqrt((i + 0.5) / 26), foot: V = [d * Math.cos(a), tall * 0.62, d * Math.sin(a)], turn = chance(i, 84) * TAU, side: V = [0.13 * Math.cos(turn), 0, 0.13 * Math.sin(turn)], tip: V = [foot[0] + 0.22 * Math.sin(turn), tall * (0.94 + 0.12 * chance(i, 85)), foot[2] - 0.22 * Math.cos(turn)], up = unit([side[2] * 3, 1, -side[0] * 3]);
  const wide = mid(foot, tip, 0.62), low: [V, V, V] = [foot, add(wide, side), add(wide, side, -1)], top: [V, V, V] = [add(wide, side, -1), add(wide, side), tip];
  c.sheet(low, low, up, 1, 1, true).sheet(top, top, up, 1.1, 1.1, true);
}
/** A plant of broad leaves that stand out from one stalk, `each` in a round, the lowest the longest. */
function plant(c: Cloth, r: number, tall: number, rounds: number, each: number, wide: number) {
  for (let k = 0; k < rounds; k++) for (let i = 0; i < each; i++) {
    const a = ((i + 0.5 * (k % 2) + 0.35 * chance(i, k + 86)) / each) * TAU, up = (k + 0.25) / rounds, far = r * (1 - 0.5 * up) * (0.84 + 0.26 * chance(i, k + 87)), way: V = [Math.cos(a), 0, Math.sin(a)], side: V = [-way[2], 0, way[0]], y = tall * up * 0.8, lift = tall * 0.24, out = unit([way[0] * 0.5, 1, way[2] * 0.5]), tone = 0.8 + 0.22 * up + 0.14 * chance(i, k + 88);
    const at = (t: number, s: number): V => add(add([0, y + lift * Math.sin(t * 2.5), 0], way, far * t), side, s * wide * r * Math.sin(Math.PI * Math.min(0.94, 0.16 + t * 0.78)));
    const A = at(0, 0), B = at(0.55, 1), C = at(0.55, -1), D = at(1, 0), rib = add(mid(B, C, 0.5), [0, c.level ? -0.06 * tall : 0, 0]), flat = mid(B, C, 0.5);
    if (c.level === 0) { c.sheet([A, B, C], [A, B, C], out, tone, tone).sheet([B, D, C], [B, D, C], out, tone, tone); continue; }
    for (const [p, q, s] of [[A, B, 1], [C, A, -1], [B, D, 1], [D, C, -1]] as const) c.sheet([p, q, rib], c.level === 1 ? [p, q, flat] : [p, q, rib], out, tone * (1 + 0.1 * s), c.level === 1 ? tone : tone * (1 + 0.1 * s));
  }
}

/** A herb at one level, one unit wide and tall. `lush` is its share of leaves and blades. */
export function cutHerb(h: Herb, level: Level, lush = 1): Packed {
  const dye = (SPECIES.length + HERBS.indexOf(h)) * DYES + level * LEVEL, c = new Cloth(level), some = (n: number) => Math.max(3, Math.round(n * lush)), [wide, tall] = SIZE[h];
  if (h === 'bramble') bramble(c, some(14), wide * 0.5, tall);
  else if (h === 'bush') bush(c, some(150), wide * 0.5, tall);
  else if (h === 'grass') patch(c, some(26), wide * 0.5, tall, 0.34, 0.5, 4);
  else if (h === 'tallgrass') patch(c, some(24), wide * 0.36, tall, 0.3, 0.34, 4);
  else if (h === 'reeds') patch(c, some(18), wide * 0.42, tall, 0.26, 0.1, 3);
  else if (h === 'flowers') { patch(c, some(20), wide * 0.48, tall * 0.8, 0.32, 0.45, 4, 50); for (let i = 0; i < 11; i++) flower(c, i, wide * 0.42, tall); }
  else if (h === 'fern') for (let i = 0; i < 9; i++) frond(c, i, 9, wide * 0.5, tall);
  else if (h === 'corn') { patch(c, some(44), wide * 0.48, tall * 0.86, 0.38, 0.1, 4); for (let i = 0; i < 26; i++) ear(c, i, wide * 0.44, tall); }
  else if (h === 'flax') { patch(c, some(24), wide * 0.46, tall * 0.9, 0.24, 0.1, 4, 20); for (let i = 0; i < 11; i++) flower(c, i, wide * 0.44, tall); }
  else if (h === 'tabac') plant(c, wide * 0.5, tall, 4, 6, 0.42);
  else if (h === 'greens') plant(c, wide * 0.5, tall, 3, 8, 0.34);
  else if (h === 'peppers') { plant(c, wide * 0.46, tall, 4, 6, 0.3); for (let i = 0; i < 9; i++) { const a = i * 2.39996, at: V = [wide * 0.34 * Math.cos(a), tall * (0.45 + 0.3 * chance(i, 81)), wide * 0.34 * Math.sin(a)], side: V = [-0.09 * Math.sin(a), 0, 0.09 * Math.cos(a)], pod: [V, V, V] = [add(at, side), add(at, side, -1), add(at, [0.05 * Math.cos(a), -0.42, 0.05 * Math.sin(a)])]; c.sheet(pod, pod, unit([Math.cos(a), 0.4, Math.sin(a)]), 1.1, 1.1, true); } }
  else if (h === 'vine') { // tied to a stake
    const stake: [V, V, V] = [[-0.12, -0.3, 0], [0.12, -0.3, 0], [0, tall, 0]], turned = stake.map(([x, y]): V => [0, y, x]) as [V, V, V];
    c.sheet(stake, stake, [0, 0.3, 1], 1, 1, true).sheet(turned, turned, [1, 0.3, 0], 1, 1, true);
    for (let i = 0; i < some(54); i++) { const a = i * 2.39996, up = 0.24 + 0.7 * ((i + 0.5) / some(54)), r = wide * (0.16 + 0.2 * Math.sin(up * 2.6)) * (0.7 + 0.5 * chance(i, 82)); leaf(c, [r * Math.cos(a), up * tall, r * Math.sin(a)], unit([Math.cos(a) * 0.5, -0.7, Math.sin(a) * 0.5]), [-Math.sin(a), 0, Math.cos(a)], unit([Math.cos(a), 0.6, Math.sin(a)]), 0.95, 0.5, 0.76 + 0.3 * up + 0.14 * chance(i, 83), i); }
  } else for (let i = 0; i < some(22); i++) { // fallen leaves, in sheets that lie over each other
    const a = i * 2.39996, d = wide * 0.46 * Math.sqrt((i + 0.3) / 22), at: V = [d * Math.cos(a), 0.1 + 0.3 * (1 - (2 * d) / wide) + 0.1 * chance(i, 3), d * Math.sin(a)], r = 0.55 + 0.35 * chance(i, 4), tilt = chance(i, 5) * TAU, up: V = unit([0.25 * Math.cos(tilt), 1, 0.25 * Math.sin(tilt)]), tone = 0.78 + 0.44 * chance(i, 6);
    const p = (k: number, o: number): V => { const t = tilt + (k / 6) * TAU; return [at[0] + o * Math.cos(t), at[1] - 0.16 * Math.cos(t - tilt), at[2] + o * Math.sin(t)]; };
    for (let k = 0; k < 6; k += 2) { // a hexagon from afar, and a lobed leaf of cloth near by
      const q = [p(k, r), p(k + 1, r), p(k + 2, r)], lobe = p(k + 1, level ? r * 1.35 : r), in0 = level ? p(k, r * 0.72) : q[0], in2 = level ? p(k + 2, r * 0.72) : q[2], top: V = level ? add(at, [0, 0.07, 0]) : at;
      const two: [V, V, V][] = [[top, in0, lobe], [top, lobe, in2]], same = c.level === 2;
      c.sheet(two[0], same ? two[0] : [at, q[0], q[1]], up, tone * 1.06, same ? tone * 1.06 : tone, false, true).sheet(two[1], same ? two[1] : [at, q[1], q[2]], up, tone * 0.94, same ? tone * 0.94 : tone, false, true);
    }
  }
  return c.pack([wide, tall], dye);
}
