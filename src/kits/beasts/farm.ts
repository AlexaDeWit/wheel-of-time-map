// The beasts of a farm: cattle, sheep, goats, pigs, and the dogs that mind them.
import { Biome } from '../../contracts';
import { chance } from '../model';
import type { Beast } from './beast';
import { body, bonesOf, bow, falls, lying, resting, stepping, type Four, type Leg, type Ring } from './four';
import { CREAM, BLACKS, NOISE, patched, real } from './horses';
import { BAY, BRINDLE, BROWN, DUN, GRAY, TAN, type Paint } from '../travelers/stuffs';
import type { Flesh, Row, V } from './rig';

/** A whole animal made larger or smaller. */
export const sized = (q: Four, k: number, { stout = 1, legs = 1 } = {}): Four => {
  const ring = (w: number) => ([z, y, a, b, t]: Ring): Ring => [z * k, y * k, a * k * w, b * k * (w * 0.5 + 0.5), t], leg = (l: Leg): Leg => ({ ...l, x: l.x * k * stout, at: l.at.map(([z, y]) => [z * k, y * k]) as unknown as Leg['at'], girth: l.girth.map(([w, d]) => [w * k * legs, d * k * legs] as const), toe: l.toe * k });
  return { ...q, trunk: q.trunk.map(ring(stout)), waist: q.waist * k, neck: q.neck.map(ring(stout * 0.5 + 0.5)), head: q.head.map(ring(1)), fore: leg(q.fore), hind: leg(q.hind), tail: q.tail.map(ring(1)) };
};
/** Ears like leaves, one on each side: from the head outwards. `out` and `up` are where the tip is from the root. */
export function ears(f: Flesh, [x, y, z]: V, [out, up, on]: V, wide: number, tone = 0.9, thick = 0.3, dark = false) {
  f.both((s) => f.loft([['head', s * x, y, z, wide * 0.5, wide * thick], ['head', s * (x + out * 0.45), y + up * 0.5, z + on * 0.5, wide, wide * thick], ['head', s * (x + out), y + up, z + on, wide * 0.2, wide * 0.15]], { sides: 5, few: 3, tone }, !dark));
}
/** A horn along a line of points on the left, and its mirror on the right. */
export function horns(f: Flesh, line: readonly V[], thick: number, tone = 1.5, { sides = 6, tip = 0.15, ridges = 0 } = {}) {
  f.both((s) => f.loft(line.map(([x, y, z], i): Row => { const k = 1 - (i / (line.length - 1)) * (1 - tip); return ['head', s * x, y, z, thick * k, thick * k, tone * (ridges && i % 2 ? 1 - ridges : 1)]; }), { sides, few: 3 }, false));
}
/** A line that curls, for a ram: turns round an axis that runs outwards. */
export const curl = ([x, y, z]: V, r: number, round: number, out: number, n = 9, from = 1.5): V[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = from + u * round * Math.PI * 2, k = r * (1 - 0.35 * u); return [x + out * u, y - r * Math.sin(from) + k * Math.sin(a), z - r * Math.cos(from) + k * Math.cos(a)] as const; });
export const eyes = (f: Flesh, p: V, r: number, tone = 0.12) => f.both((s) => f.bead('head', [s * p[0], p[1], p[2]], r, tone));

// ---------- Cattle ----------
/** A cow four and a half feet at the shoulder. */
const COW: Four = {
  trunk: [[-2.75, 3.75, 0.3, 0.4], [-2.55, 3.7, 0.62, 0.72], [-2.1, 3.62, 0.86, 0.86], [-1.4, 3.45, 0.95, 1.02], [-0.5, 3.28, 1.08, 1.16], [0.4, 3.25, 1.04, 1.2], [1.1, 3.35, 0.84, 1.14], [1.7, 3.3, 0.62, 1.02], [2.05, 3.2, 0.42, 0.76], [2.2, 3.15, 0.2, 0.42]], waist: 0.2, sag: 0.16, sides: 14,
  neck: [[1.3, 3.5, 0.5, 0.9], [1.9, 3.7, 0.38, 0.76], [2.45, 3.95, 0.3, 0.58], [2.85, 4.2, 0.26, 0.42]],
  head: [[2.75, 4.42, 0.22, 0.24], [3, 4.36, 0.32, 0.34], [3.3, 4.12, 0.29, 0.36], [3.62, 3.82, 0.21, 0.27], [3.9, 3.54, 0.2, 0.22], [4.05, 3.4, 0.21, 0.19, 0.7], [4.12, 3.32, 0.15, 0.13, 0.6]],
  fore: { x: 0.5, at: [[1.5, 3.3], [1.15, 2.5], [1.3, 1.4], [1.28, 0.4]], girth: [[0.34, 0.66], [0.3, 0.5], [0.25, 0.34], [0.2, 0.25], [0.18, 0.19], [0.125, 0.14], [0.155, 0.165], [0.21, 0.24]], foot: 'cloven', toe: 0.2 },
  hind: { x: 0.52, at: [[-1.95, 3.8], [-1.35, 2.65], [-2.3, 1.62], [-2.15, 0.42]], girth: [[0.42, 0.84], [0.38, 0.7], [0.3, 0.5], [0.23, 0.34], [0.165, 0.24], [0.13, 0.15], [0.16, 0.17], [0.21, 0.23]], foot: 'cloven', toe: 0.2 },
  tail: [[-2.68, 4.25, 0.1, 0.1], [-2.9, 3.9, 0.075, 0.075], [-2.95, 2.5, 0.05, 0.05], [-2.95, 1.9, 0.11, 0.11, 0.7], [-2.95, 1.35, 0.03, 0.03, 0.7]],
};
interface Graze { id: string; name: string; q: Four; high: number; coats: readonly Paint[]; coat?: Beast['coat']; more: (f: Flesh, k: number, q: Four) => void; says: Beast['says']; poses?: Beast['poses']; brisk?: number; also?: Beast['also']; shares?: [number, number, number]; group?: Beast['group']; down?: number; folded?: readonly number[] }
/** What eats grass, walks, trots off when it must, and lies down to chew. */
export function grazer({ id, name, q, high, coats, coat, more, says, poses = [['', 'stand', 0.1], ['graze', 'graze', 0.2], ['lie', 'lie', 0.1]], brisk = 1, also, shares, group = 'farm', down = 0.06, folded = [0, 0, 0] }: Graze): Beast {
  const bones = bonesOf(q), k = high / 5, pace = Math.sqrt(k);
  return {
    id, name, group, bones, high, coats, coat, says, poses, also, skin: (f) => { body(f, q); more(f, k, q); },
    gaits: [
      resting(q, bones, 'stand', { spread: 0.1 * k }), resting(q, bones, 'graze', { down: bow(q, bones, down * k, shares), dip: 0.08, chew: 0.04, seconds: 4.5 * pace + 0.5, spread: 0.3 * k }),
      stepping(q, bones, { id: 'walk', seconds: 1.3 * pace, stride: 4.9 * k * brisk, falls: falls.walk, down: 0.66, lift: 0.3 * k, bob: 0.04 * k, nod: 0.05, carry: [0.1, 0, 0.05] }),
      stepping(q, bones, { id: 'trot', seconds: 0.78 * pace, stride: 7 * k * brisk, falls: falls.trot, down: 0.45, lift: 0.5 * k, bob: 0.1 * k }),
      stepping(q, bones, { id: 'gallop', seconds: 0.5 * pace, stride: 12 * k * brisk, falls: falls.gallop, down: 0.28, lift: 0.9 * k, bob: 0.2 * k, arch: 0.16, carry: [0.25, 0, -0.1, -0.5] }),
      lying(q, { neck: folded }),
    ],
  };
}
/** The face of a cow made `k` times as large. */
const cowHead = (horn: readonly V[], thick = 0.11, tone = 1.5, k = 1) => (f: Flesh) => { const at = (x: number, y: number, z: number): V => [x * k, y * k, z * k]; ears(f, at(0.26, 4.42, 2.92), at(0.52, -0.06, -0.12), 0.15 * k); eyes(f, at(0.285, 4.3, 3.22), 0.06 * k); horns(f, grow(horn, k), thick * k, tone); eyes(f, at(0.1, 3.42, 4.1), 0.04 * k, 0.2); };
const udder = (f: Flesh) => f.loft([['root', 0, 2.5, -1.75, 0.3, 0.4, 1.1], ['root', 0, 2.05, -1.7, 0.34, 0.4, 1.1], ['root', 0, 1.9, -1.68, 0.22, 0.26, 1.05]], { sides: 7, few: 3 }, false);
const grow = (line: readonly V[], k: number): V[] => line.map(([x, y, z]) => [x * k, y * k, z * k]);
const SHORT: V[] = [[0.2, 4.62, 2.82], [0.45, 4.72, 2.85], [0.62, 4.84, 3], [0.64, 4.98, 3.14]], WIDE: V[] = [[0.2, 4.6, 2.82], [0.7, 4.62, 2.8], [1.25, 4.68, 2.95], [1.7, 4.95, 3.15], [1.86, 5.35, 3.25]], LONG: V[] = [[0.2, 4.6, 2.82], [0.8, 4.66, 2.78], [1.55, 4.85, 2.85], [2.2, 5.3, 3], [2.5, 5.95, 3.1]];
/** A heavier neck and chest, for an ox or a bull. */
const OX: Four = { ...COW, trunk: COW.trunk.map(([z, y, w, h]): Ring => [z, y + (z > 0.6 ? 0.1 : 0), w * (z > 0 ? 1.06 : 0.96), h * (z > 0.6 ? 1.12 : 1)]), neck: COW.neck.map(([z, y, w, h]): Ring => [z, y + 0.08, w * 1.2, h * 1.14]) };
const yoke = (f: Flesh, k: number) => { f.loft([['chest', -1.05 * k, 4.72 * k, 1.75 * k, 0.11 * k, 0.11 * k], ['chest', -0.45 * k, 4.86 * k, 1.75 * k, 0.16 * k, 0.16 * k], ['chest', 0.45 * k, 4.86 * k, 1.75 * k, 0.16 * k, 0.16 * k], ['chest', 2.2 * k, 4.78 * k, 1.75 * k, 0.13 * k, 0.13 * k], ['chest', 2.7 * k, 4.78 * k, 1.75 * k, 0.11 * k, 0.11 * k]], { sides: 6, few: 4 }, false).both((s) => f.loft([['chest', s * 0.58 * k, 4.8 * k, 1.75 * k, 0.05 * k, 0.05 * k], ['chest', s * 0.6 * k, 3.6 * k, 1.78 * k, 0.05 * k, 0.05 * k], ['chest', s * 0.3 * k, 2.75 * k, 1.85 * k, 0.05 * k, 0.05 * k], ['chest', 0, 2.55 * k, 1.9 * k, 0.05 * k, 0.05 * k]], { sides: 4, few: 0 }, false)); };
const cattle: Beast[] = [
  grazer({ id: 'cow', name: 'Milk cow', q: COW, high: 4.5, coats: [CREAM, TAN], coat: (p) => (p[2] > 3.95 ? 0.75 : p[2] > 2.9 && Math.abs(p[0]) > 0.12 ? 0.2 : patched(0.2, 0.52, 1.25)(p)), more: (f) => { cowHead(SHORT)(f); udder(f); }, says: [
    { what: 'Milk cows in the Two Rivers have white spots, and some are black and white.', basis: 'book', src: [{ book: 'TSR', ch: 32 }, { book: 'TSR', ch: 42 }] }, real('Short horns, and four and a half feet at the shoulder.', 'The size of an old farm breed.')] }),
  grazer({ id: 'beef', name: 'Beef cattle', q: sized(OX, 0.98, { stout: 1.06, legs: 1.05 }), high: 4.4, coats: [[BLACKS[0], 0.6], [BAY[0], 0.5], BROWN], more: cowHead(SHORT, 0.1, 1.9, 0.98), says: [
    { what: 'Beef cattle in the Two Rivers are black, and kept apart from the milk cows.', basis: 'book', src: [{ book: 'TSR', ch: 32 }] }, real('Low and broad.', 'As cattle bred for meat are.')] }),
  grazer({ id: 'ox', name: 'Ox with wide horns', q: sized(OX, 1.12, { stout: 1, legs: 1.08 }), high: 5.1, coats: [DUN, [TAN[0], 0.95], BROWN], more: cowHead(WIDE, 0.125, 1.5, 1.12), poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['lie', 'lie', 0.1]], also: { yoke: { skin: (f) => yoke(f, 1.12), paint: [`wood|${Biome.City}`, 0.9] } }, brisk: 0.85, says: [
    { what: 'In Tear most carts are drawn by oxen with wide horns, and the carter walks beside them.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] }, real('The yoke, which takes two beasts side by side.', 'Oxen drew in pairs over most of the world.')] }),
  grazer({ id: 'shaggy-cow', name: 'Shaggy cattle', q: { ...sized(OX, 0.95, { stout: 1.1, legs: 1.25 }), rough: 0.1 }, high: 4.3, coats: [[`wood|${Biome.Desert}`, 0.75], BROWN, [BLACKS[0], 0.7]], more: (f) => { cowHead(WIDE, 0.115, 1.5, 0.95)(f); for (let i = 0; i < (f.rich ? 5 : 1); i++) { const x = (i - 2) * 0.11 * (f.rich ? 1 : 0), w = f.rich ? 0.09 : 0.28; f.leaf([['head', x - w, 4.42, 2.9], ['head', x + w, 4.42, 2.9], ['head', x + w * 0.6, 3.95 - 0.1 * chance(i), 3.55]], 0.86 + 0.14 * (i % 2)); } f.loft([['chest', 0, 2.75, 1.5, 0.3, 0.55, 0.86], ['chest', 0, 1.9, 1.45, 0.05, 0.35, 0.8]], { sides: 6, few: 3, rough: 0.2 }); }, says: [
    { what: 'Shienar’s farmers bring shaggy cattle with them when they shelter at Fal Dara.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] }, real('Hair over the eyes and wide horns.', 'Like the hill cattle of cold countries.')] }),
  grazer({ id: 'long-horn', name: 'Long-horned cattle of the Waste', q: sized(COW, 1, { stout: 0.86, legs: 0.95 }), high: 4.5, coats: [[CREAM[0], 0.86], [TAN[0], 1.1]], more: (f) => { cowHead(LONG, 0.13, 0.95)(f); f.loft([['chest', 0, 2.5, 1.9, 0.07, 0.5, 0.95], ['chest', 0, 2.35, 1.2, 0.05, 0.3, 0.95]], { sides: 5, few: 3 }); }, says: [
    { what: 'The Aiel keep pale cattle with long horns, in herds near their holds.', basis: 'book', src: [{ book: 'TSR', ch: 48 }] }, real('Lean, with loose skin at the throat.', 'So are cattle of dry countries.')] }),
];

// ---------- Sheep and goats ----------
const SHEEP: Four = {
  trunk: [[-1.55, 1.95, 0.3, 0.34], [-1.4, 1.92, 0.55, 0.55], [-0.95, 1.88, 0.7, 0.7], [-0.3, 1.82, 0.75, 0.74], [0.4, 1.84, 0.72, 0.74], [0.95, 1.9, 0.58, 0.66], [1.3, 1.95, 0.4, 0.5], [1.42, 1.95, 0.2, 0.3]], waist: 0.05, rough: 0.07, sides: 12,
  neck: [[0.9, 2.1, 0.36, 0.5], [1.3, 2.35, 0.3, 0.4], [1.62, 2.62, 0.24, 0.3], [1.72, 2.72, 0.2, 0.22]],
  head: [[1.55, 2.86, 0.16, 0.16], [1.72, 2.84, 0.19, 0.22], [1.92, 2.7, 0.165, 0.2], [2.14, 2.5, 0.12, 0.145], [2.3, 2.34, 0.11, 0.11]],
  fore: { x: 0.32, at: [[0.85, 1.75], [0.68, 1.35], [0.76, 0.78], [0.75, 0.24]], girth: [[0.16, 0.3], [0.13, 0.2], [0.1, 0.14], [0.085, 0.1], [0.08, 0.085], [0.055, 0.06], [0.07, 0.075], [0.09, 0.11]], foot: 'cloven', toe: 0.1 },
  hind: { x: 0.34, at: [[-1, 1.85], [-0.68, 1.4], [-1.18, 0.9], [-1.1, 0.24]], girth: [[0.22, 0.42], [0.18, 0.32], [0.13, 0.2], [0.1, 0.13], [0.085, 0.11], [0.06, 0.065], [0.07, 0.075], [0.09, 0.11]], foot: 'cloven', toe: 0.1 },
  tail: [[-1.5, 2.15, 0.1, 0.1], [-1.66, 1.95, 0.11, 0.1], [-1.72, 1.6, 0.09, 0.09], [-1.7, 1.35, 0.05, 0.05]],
};
const bare = (dark: number) => ([, y, z]: V) => (z > 1.6 && y > 2.2 ? dark : y < 1.2 ? dark * 1.05 : 1);
const GOAT: Four = {
  ...SHEEP, rough: 0, sides: 10, sag: 0.14,
  trunk: SHEEP.trunk.map(([z, y, w, h]): Ring => [z, y + 0.12, w * 0.74, h * 0.86]),
  neck: [[0.9, 2.3, 0.26, 0.42], [1.25, 2.62, 0.2, 0.32], [1.5, 2.98, 0.16, 0.25], [1.6, 3.14, 0.14, 0.18]], head: SHEEP.head.map(([z, y, w, h]): Ring => [z - 0.06, y + 0.42, w * 0.86, h]),
  tail: [[-1.5, 2.45, 0.07, 0.06], [-1.68, 2.62, 0.08, 0.05], [-1.8, 2.78, 0.05, 0.04], [-1.84, 2.84, 0.02, 0.02]],
};
const goatFace = (f: Flesh, horn = true) => { ears(f, [0.13, 3.22, 1.58], [0.28, -0.1, 0], 0.08); eyes(f, [0.15, 3.2, 1.78], 0.035); if (horn) horns(f, [[0.07, 3.42, 1.58], [0.1, 3.68, 1.48], [0.16, 3.85, 1.28], [0.24, 3.9, 1.05]], 0.06, 0.7); f.loft([['head', 0, 2.78, 2.1, 0.06, 0.05, 0.9], ['head', 0, 2.5, 2.08, 0.015, 0.02, 0.8]], { sides: 4, few: 0 }); };
/** Long hair that hangs from the trunk. */
export const fringe = (f: Flesh, rows: readonly (readonly [bone: string, z: number, y: number, x: number, long: number])[], tone = 0.9) => f.both((s) => { for (let i = 1; i < rows.length; i++) { const [a, z, y, x, l] = rows[i - 1], [b, w, v, u, m] = rows[i], n = f.rich ? 3 : 1; for (let j = 0; j < n; j++) { const p = j / n, q = (j + 1) / n, at = (g: number): V => [s * (x + (u - x) * g), y + (v - y) * g, z + (w - z) * g], long = (l + (m - l) * p) * (f.rich ? 0.75 + 0.5 * chance(i * 5 + j, 9) : 1); f.leaf([[a, ...at(p)], [b, ...at(q)], [p < 0.5 ? a : b, at((p + q) / 2)[0], at((p + q) / 2)[1] - long, at((p + q) / 2)[2] - 0.03]], tone * (0.92 + 0.16 * (j % 2))); } } });
const flock: Beast[] = [
  grazer({ id: 'sheep', name: 'Black-faced sheep', q: SHEEP, high: 2.5, coats: [CREAM, [TAN[0], 1.25]], coat: bare(0.2), more: (f) => { ears(f, [0.16, 2.86, 1.66], [0.3, -0.06, -0.04], 0.085); eyes(f, [0.165, 2.8, 1.84], 0.035, 0.9); f.loft([['neck2', 0, 2.98, 1.5, 0.2, 0.13], ['head', 0, 3, 1.72, 0.14, 0.08]], { sides: 6, few: 3, rough: 0.15 }, false); }, says: [
    { what: 'Sheep in the Two Rivers have black faces.', basis: 'book', src: [{ book: 'TSR', ch: 32 }] }, real('Black legs, and two and a half feet at the shoulder.', 'Black-faced breeds of today have them.')] }),
  grazer({ id: 'ram', name: 'Ram', q: sized(SHEEP, 1.12, { stout: 1.04, legs: 1.1 }), high: 2.8, coats: [CREAM], coat: (p) => bare(0.2)([p[0], p[1] / 1.12, p[2] / 1.12]), more: (f) => { ears(f, [0.18, 3.14, 1.86], [0.3, -0.16, -0.04], 0.09); eyes(f, [0.185, 3.13, 2.06], 0.038, 0.9); horns(f, curl([0.13, 3.32, 1.86], 0.3, 1.05, 0.34, f.rich ? 11 : 6, 1.4), 0.12, 0.72, { tip: 0.3, ridges: 0.14 }); }, poses: [['', 'stand', 0.1], ['graze', 'graze', 0.2]], says: [
    { what: 'Rams have curling horns, which everyone knows by sight.', basis: 'inferred', src: [{ book: 'TGH', ch: 19 }], why: 'The same curling horns mark out a kind of Trolloc.' }, real('The size.', 'A tenth larger than a ewe.')] }),
  grazer({ id: 'lamb', name: 'Lamb', q: { ...sized(SHEEP, 0.52, { stout: 0.72, legs: 1.1 }), rough: 0.04 }, high: 1.3, coats: [CREAM], coat: (p) => bare(0.25)([p[0], p[1] / 0.52, p[2] / 0.52]), more: (f) => { ears(f, [0.085, 1.49, 0.86], [0.17, -0.03, 0], 0.055); eyes(f, [0.088, 1.46, 0.96], 0.022, 0.9); }, poses: [['', 'stand', 0.1], ['lie', 'lie', 0.1]], says: [{ what: 'Lambs are born on the farms of the Two Rivers in spring.', basis: 'book', src: [{ book: 'EotW', ch: 1 }] }, real('The size.', 'A lamb of a few weeks.')] }),
  grazer({ id: 'goat', name: 'Long-haired goat', q: GOAT, high: 2.75, coats: [CREAM, [BLACKS[0], 0.8], BRINDLE], coat: patched(0.34, 0.5, 0.95, 3), more: (f) => { goatFace(f); fringe(f, [['root', -1.45, 1.95, 0.36, 0.5], ['root', -0.9, 1.75, 0.5, 0.62], ['root', -0.3, 1.66, 0.52, 0.66], ['chest', 0.35, 1.68, 0.5, 0.66], ['chest', 0.95, 1.85, 0.4, 0.6], ['chest', 1.3, 2, 0.24, 0.5]]); }, says: [
    { what: 'Long-haired goats may be brown and white: Elyas wears trousers made of the hide of one.', basis: 'book', src: [{ book: 'EotW', ch: 23 }] }, real('Short horns that sweep back, and a beard.', 'So have most goats.')] }),
];

// ---------- Pigs and dogs ----------
const PIG: Four = {
  trunk: [[-1.75, 1.75, 0.25, 0.3], [-1.6, 1.72, 0.48, 0.55], [-1.1, 1.62, 0.62, 0.7], [-0.3, 1.52, 0.68, 0.76], [0.5, 1.5, 0.66, 0.75], [1.1, 1.55, 0.58, 0.7], [1.5, 1.6, 0.4, 0.52]], waist: 0, sides: 12,
  neck: [[1, 1.65, 0.52, 0.62], [1.4, 1.66, 0.44, 0.52], [1.65, 1.68, 0.38, 0.42]], head: [[1.6, 1.78, 0.3, 0.32], [1.85, 1.72, 0.31, 0.36], [2.1, 1.55, 0.23, 0.28], [2.32, 1.38, 0.15, 0.17], [2.5, 1.3, 0.14, 0.15, 0.9], [2.53, 1.29, 0.13, 0.14, 0.75]],
  fore: { x: 0.34, at: [[1.1, 1.35], [0.9, 1], [1, 0.58], [1, 0.2]], girth: [[0.2, 0.34], [0.18, 0.26], [0.15, 0.18], [0.12, 0.14], [0.105, 0.11], [0.085, 0.09], [0.09, 0.095], [0.11, 0.13]], foot: 'cloven', toe: 0.1 },
  hind: { x: 0.34, at: [[-1.2, 1.5], [-0.85, 1.05], [-1.35, 0.68], [-1.28, 0.2]], girth: [[0.26, 0.48], [0.24, 0.36], [0.17, 0.24], [0.13, 0.16], [0.11, 0.13], [0.085, 0.09], [0.09, 0.095], [0.11, 0.13]], foot: 'cloven', toe: 0.1 },
  tail: [[-1.72, 1.95, 0.05, 0.05], [-1.85, 1.9, 0.045, 0.045], [-1.95, 2, 0.04, 0.04], [-1.9, 2.1, 0.035, 0.035], [-1.98, 2.08, 0.02, 0.02]],
};
/** A dog of two and a half feet at the shoulder. */
export const DOG: Four = {
  trunk: [[-1.45, 1.95, 0.16, 0.2], [-1.3, 1.95, 0.27, 0.34], [-0.85, 1.93, 0.33, 0.38], [-0.3, 1.88, 0.35, 0.42], [0.25, 1.82, 0.4, 0.56], [0.75, 1.85, 0.38, 0.6], [1.1, 1.9, 0.3, 0.48], [1.28, 1.92, 0.16, 0.28]], waist: 0, sides: 10,
  neck: [[0.85, 2.05, 0.3, 0.42], [1.15, 2.35, 0.25, 0.32], [1.4, 2.62, 0.22, 0.26], [1.5, 2.72, 0.2, 0.2]], head: [[1.38, 2.84, 0.18, 0.18], [1.55, 2.86, 0.23, 0.24], [1.76, 2.78, 0.2, 0.22], [1.92, 2.68, 0.13, 0.15], [2.12, 2.6, 0.11, 0.12], [2.2, 2.58, 0.08, 0.09, 0.3]],
  fore: { x: 0.24, at: [[0.85, 1.85], [0.6, 1.45], [0.68, 0.8], [0.66, 0.22]], girth: [[0.13, 0.3], [0.12, 0.2], [0.095, 0.13], [0.08, 0.095], [0.075, 0.08], [0.06, 0.065], [0.065, 0.07], [0.1, 0.08]], foot: 'paw', toe: 0.12 },
  hind: { x: 0.24, at: [[-1.05, 1.95], [-0.72, 1.45], [-1.22, 0.78], [-1.1, 0.22]], girth: [[0.17, 0.38], [0.15, 0.3], [0.115, 0.19], [0.085, 0.12], [0.07, 0.1], [0.06, 0.065], [0.065, 0.07], [0.1, 0.08]], foot: 'paw', toe: 0.12 },
  tail: [[-1.4, 2.12, 0.075, 0.075], [-1.7, 2.02, 0.07, 0.07], [-2, 1.72, 0.06, 0.06], [-2.2, 1.45, 0.02, 0.02]],
};
interface Prowl { id: string; name: string; q: Four; high: number; coats: readonly Paint[]; coat?: Beast['coat']; more: (f: Flesh, k: number, q: Four) => void; says: Beast['says']; poses?: Beast['poses']; group: Beast['group']; carry?: number[]; also?: Beast['also']; neck?: readonly number[]; seat?: Beast['seat']; slack?: number; low?: number }
/** What hunts, or guards: it walks, runs in leaps, stalks, and lies with its paws before it. */
export function hunter({ q, high, more, poses = [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['lie', 'lie', 0.1]], carry = [], neck = [0, 0, 0], low = 0.16, ...rest }: Prowl): Beast {
  const bones = bonesOf(q), k = high / 2.5, pace = Math.sqrt(k), tail = carry.slice(3);
  return {
    ...rest, high, bones, poses, skin: (f) => { body(f, q); more(f, k, q); },
    gaits: [
      resting(q, bones, 'stand', { spread: 0.08 * k, down: carry, tail }),
      stepping(q, bones, { id: 'walk', seconds: 0.85 * pace, stride: 2.9 * k, falls: falls.walk, down: 0.62, lift: 0.22 * k, bob: 0.03 * k, carry }),
      stepping(q, bones, { id: 'trot', seconds: 0.5 * pace, stride: 4 * k, falls: falls.trot, down: 0.45, lift: 0.32 * k, bob: 0.06 * k, carry }),
      stepping(q, bones, { id: 'gallop', seconds: 0.36 * pace, stride: 7.5 * k, falls: falls.bound, down: 0.26, lift: 0.5 * k, bob: 0.14 * k, arch: 0.34, carry: [0.3, 0, -0.25, 0.75, 0.1] }),
      stepping(q, bones, { id: 'stalk', seconds: 1.7 * pace, stride: 2.2 * k, falls: falls.walk, down: 0.72, lift: 0.16 * k, bob: 0.01 * k, low: low * high, carry: [0.55, 0.1, -0.5, ...tail] }),
      lying(q, { paws: true, neck }),
    ],
  };
}
const yard: Beast[] = [
  grazer({ id: 'pig', name: 'Black-spotted pig', q: PIG, high: 2.3, coats: [[`sail|${Biome.Rock}`, 1.25], [TAN[0], 1.15]], coat: patched(0.22, 0.34, 0.7, 2), more: (f) => { ears(f, [0.2, 2.02, 1.72], [0.16, 0.06, 0.34], 0.15, 0.85); eyes(f, [0.265, 1.84, 2.0], 0.03); }, down: 0.05, shares: [0.5, 0.3, 0.2], poses: [['', 'stand', 0.1], ['graze', 'graze', 0.2], ['lie', 'lie', 0.1]], says: [
    { what: 'Shienar’s pigs are spotted with black.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] }, real('Ears that fall over the eyes.', 'Common in old farm breeds.')] }),
  hunter({ id: 'mastiff', name: 'Tinkers’ mastiff', group: 'road', q: sized({ ...DOG, neck: DOG.neck.map(([z, y, w, h]): Ring => [z, y, w * 1.25, h * 1.2]), head: [[1.38, 2.84, 0.24, 0.22], [1.55, 2.86, 0.32, 0.3], [1.76, 2.78, 0.3, 0.3], [1.92, 2.7, 0.23, 0.24, 0.7], [2.08, 2.64, 0.21, 0.21, 0.5], [2.14, 2.62, 0.15, 0.15, 0.3]] }, 1.08, { stout: 1.25, legs: 1.3 }), high: 2.7, coats: [BRINDLE, DUN, [BROWN[0], 0.8]], more: (f) => { ears(f, [0.27, 3.2, 1.6], [0.14, -0.28, 0.1], 0.11, 0.6); eyes(f, [0.2, 3.14, 1.93], 0.035); }, carry: [0, 0, 0, 0.1], says: [
    { what: 'Mastiffs guard the Tuatha’an. They are as tall as wolves and heavier, with broad muzzles and broad heads, and they let children climb on them.', basis: 'book', src: [{ book: 'EotW', ch: 25 }] }, real('Folded ears and a dark face.', 'Mastiffs of today have them.')] }),
  hunter({ id: 'sheepdog', name: 'Sheepdog', group: 'farm', q: { ...sized(DOG, 0.76, { stout: 1.05 }), rough: 0.08, tail: [[-1.06, 1.6, 0.08, 0.08], [-1.35, 1.4, 0.13, 0.13], [-1.55, 1.1, 0.12, 0.12], [-1.68, 0.85, 0.05, 0.05, 2.4]] }, high: 1.9, coats: [[BLACKS[0], 0.75], BROWN], coat: ([x, y, z]) => (Math.abs(x) < 0.07 && z > 1.15 && y > 1.9 ? 3 : z > 0.7 && y < 1.75 && y > 1.1 && Math.abs(x) < 0.25 ? 3 : y < 0.35 ? 3 : 1), more: (f) => { ears(f, [0.12, 2.3, 1.1], [0.06, 0.2, 0.06], 0.065, 0.9); eyes(f, [0.12, 2.17, 1.34], 0.024, 0.3); }, poses: [['', 'stand', 0.1], ['run', 'gallop', 0.1], ['lie', 'lie', 0.1]], says: [
    { what: 'Farms and villages keep dogs.', basis: 'book', src: [{ book: 'EotW', ch: 2 }] }, real('Black and white, and quick.', 'A land of sheep needs such a dog.')] }),
  hunter({ id: 'cat', name: 'Gray-striped cat', group: 'farm', q: cat(0.38), high: 0.85, coats: [[GRAY[0], 0.8], [`wood|${Biome.Desert}`, 0.9], [BLACKS[0], 0.6]], coat: ([, y, z]) => (Math.sin(z * 34 + y * 5) > 0.35 ? 0.62 : 1), more: (f) => catFace(f, 0.38), carry: [0, 0, 0, -0.9, -0.7], poses: [['', 'stand', 0.1], ['walk', 'walk', 0.1], ['lie', 'lie', 0.1]], says: [
    { what: 'Gray-striped cats live in Caemlyn’s palace and in its inns.', basis: 'book', src: [{ book: 'EotW', ch: 40 }, { book: 'LoC', ch: 10 }] }] }),
];
/** A great cat of two and a half feet at the shoulder, or a small one. */
export function cat(k: number, { stout = 1, head = 1, tail = 1 } = {}): Four {
  return sized({
    trunk: [[-1.9, 1.98, 0.16, 0.2], [-1.75, 1.98, 0.3, 0.38], [-1.2, 1.95, 0.38, 0.45], [-0.5, 1.84, 0.38, 0.47], [0.2, 1.8, 0.4, 0.52], [0.8, 1.86, 0.4, 0.54], [1.2, 1.92, 0.3, 0.42], [1.36, 1.95, 0.16, 0.26]], waist: -0.1, sides: 10,
    neck: [[0.95, 2, 0.32, 0.4], [1.25, 2.18, 0.28, 0.34], [1.5, 2.36, 0.25, 0.28]], head: ([[1.45, 2.5, 0.2, 0.2], [1.62, 2.52, 0.28, 0.27], [1.85, 2.48, 0.27, 0.27], [2.02, 2.4, 0.18, 0.18, 1.15], [2.15, 2.36, 0.14, 0.13, 1.2]] as Ring[]).map(([z, y, w, h, t]): Ring => [1.45 + (z - 1.45) * head, y, w * head, h * head, t]),
    fore: { x: 0.24, at: [[0.95, 1.8], [0.68, 1.4], [0.78, 0.75], [0.76, 0.18]], girth: [[0.15, 0.34], [0.14, 0.24], [0.125, 0.17], [0.115, 0.13], [0.1, 0.105], [0.09, 0.095], [0.1, 0.1], [0.15, 0.1]], foot: 'paw', toe: 0.16 },
    hind: { x: 0.25, at: [[-1.45, 1.95], [-1, 1.45], [-1.6, 0.72], [-1.42, 0.18]], girth: [[0.2, 0.44], [0.18, 0.36], [0.145, 0.22], [0.11, 0.14], [0.085, 0.12], [0.085, 0.09], [0.09, 0.095], [0.145, 0.1]], foot: 'paw', toe: 0.16 },
    tail: ([[-1.85, 2.12, 0.085, 0.085], [-2.3, 1.85, 0.075, 0.075], [-2.8, 1.35, 0.075, 0.075], [-3.3, 1.05, 0.08, 0.08], [-3.7, 1.1, 0.05, 0.05]] as Ring[]).map(([z, y, w, h]): Ring => [-1.85 + (z + 1.85) * tail, y, w, h]),
  }, k, { stout });
}
export const catFace = (f: Flesh, k: number, eye = 0.15) => { ears(f, [0.17 * k, 2.68 * k, 1.64 * k], [0.05 * k, 0.17 * k, 0.02 * k], 0.085 * k, 0.9, 0.35); eyes(f, [0.16 * k, 2.55 * k, 1.98 * k], 0.035 * k, eye); f.bead('head', [0, 2.42 * k, 2.16 * k], 0.045 * k, 0.3, 4); };
export const farm: Beast[] = [...cattle, ...flock, ...yard];
export { NOISE };
