// What Maerone builds with. Brick, stone and its four kinds of roof are from the books, and so are the River Gate's doors:
// carved with suns, and nailed shut behind heavy planks. Andor and Cairhien lend the rest, as they lend the town its people.
import { bar, cut, disc, type Piece } from '../andor/emblems';
import { parts as andor } from '../andor/parts';
import { foregate } from '../cairhien/foregate-parts';
import type { Forms } from '../format';
import { chance, type Model } from '../model';
import { parts as murandy } from '../murandian/parts';

const pick = (from: Forms, ...names: string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
/** A sun with straight rays, each of them split by a groove: the badge of Cairhien, near enough. */
function sun(m: Model, x: number, y: number, r: number, z: number, rays: number, rich: boolean) {
  for (let i = 0; i < rays; i++) { const a = (i / rays) * Math.PI * 2, h = Math.PI / rays, at = (q: number, t: number): [number, number] => [x + q * Math.cos(t), y + q * Math.sin(t)], tip = at(r * (i % 2 ? 0.8 : 1), a), p = at(r * 0.44, a - h), q = at(r * 0.44, a + h), c = at(r * 0.4, a); m.at(1.3).tri([...c, z + 0.14], [...p, z], [...tip, z + 0.02]).at(1).tri([...c, z + 0.14], [...tip, z + 0.02], [...q, z]); }
  if (!rich) return;
  for (let k = 16, i = 0; i < k; i++) { const p = (j: number): [number, number] => [x + r * 0.4 * Math.cos((j / k) * 6.2832), y + r * 0.4 * Math.sin((j / k) * 6.2832)]; m.at(1.35).tri([x, y, z + 0.3], [...p(i), z + 0.1], [...p(i + 1), z + 0.1]); }
}
function sunDoors(m: Model, rich: boolean) {
  for (const s of [-1, 1]) {
    const a = s > 0 ? 0.05 : -4.6, b = a + 4.55;
    m.at(0.95).slab(a, 0, 0, b, 10.4, 0.35);
    if (rich) { for (const [x0, y0, x1, y1] of [[a, 0, b, 0.8], [a, 9.7, b, 10.4], [a, 0, a + 0.5, 10.4], [b - 0.5, 0, b, 10.4], [a, 4.6, b, 5.2]]) m.at(1.08).slab(x0, y0, 0.35, x1, y1, 0.5); for (let i = 0; i < 5; i++) m.at(0.85 + 0.08 * (i % 2)).slab(a + 0.62 + i * 0.67, 0.95, 0.35, a + 1.22 + i * 0.67, 4.45, 0.43); }
  }
  for (const [x0, y0, x1, y1] of [[-5.5, 0, -4.7, 11.2], [4.7, 0, 5.5, 11.2], [-5.5, 10.4, 5.5, 11.5]]) m.at(1.15).slab(x0, y0, 0, x1, y1, 0.75);
}
/** Planks nailed over a door by somebody who was angry. */
const nailed = (m: Model, rich: boolean) => {
  for (const [i, [y0, y1]] of [[1.2, 1.8], [3, 2.5], [4, 4.7], [6.1, 5.4]].entries()) { const s = i % 2 ? 1.02 : 0.92; m.at(s * (0.95 + 0.2 * chance(i, 3))).beam([-5.9 + 0.5 * chance(i, 4), y0, 0.16 + 0.1 * (i % 2)], [5.9 - 0.5 * chance(i, 5), y1, 0.16 + 0.1 * (i % 2)], 1.15, 0.28); if (rich) for (const x of [-5.1, -4.5, 4.5, 5.1]) { const t = (x + 5.9) / 11.8; m.at(0.4).stone(x, y0 + (y1 - y0) * t, 0.13, 0.13, 0.5, 5); } }
};
const wave = (x: number, y: number, t = 1): Piece => [t, [[x - 0.3, y - 0.12], [x + 0.3, y - 0.12], [x + 0.24, y + 0.03], [x, y + 0.11], [x - 0.24, y + 0.03]], 0.13];
export const parts: Forms = {
  ...pick(andor, 'thatch', 'thatch-end', 'tiles', 'tiles-end', 'slates', 'slates-end', 'brick', 'brick-high', 'ashlar', 'ashlar-high', 'quoins', 'band', 'cornice', 'footing', 'window', 'window-small', 'window-tall', 'surround', 'casement', 'portal', 'door-arched', 'door', 'barn-door', 'boards', 'dormer', 'dormer-roof', 'chimney-stack', 'chimney-brick', 'coach-arch', 'coach-doors', 'haystack', 'yard-cart', 'goose'),
  ...pick(foregate, 'shakes', 'shakes-end'), ...pick(murandy, 'wagon', 'wagon-canvas'),
  'sun-doors': { size: [11, 11.5, 0.9], stretch: 1.2, fine: (m) => sunDoors(m, true), plain: (m) => sunDoors(m, false) },
  /** The two suns, in paler wood than the doors. */
  'sun-carvings': { size: [9.2, 9.6, 0.9], stretch: 1.2, fine: (m) => { for (const s of [-1, 1]) sun(m, s * 2.33, 7.55, 2, 0.5, 16, true); }, plain: (m) => { for (const s of [-1, 1]) sun(m, s * 2.33, 7.55, 2, 0.5, 8, false); } },
  'nailed-planks': { size: [12, 6.8, 0.6], stretch: 1.3, fine: (m) => nailed(m, true), plain: (m) => nailed(m, false) },
  // The signs. Only their names are from the books.
  stag: cut([1, [[-0.85, 0.72], [0.35, 0.66], [0.55, 1.05], [0.3, 1.18], [-0.8, 1.12]]], [1.05, bar([0.38, 0.95], [0.66, 1.42], 0.32, 0.2)], [1.1, [[0.52, 1.36], [0.98, 1.26], [1.02, 1.38], [0.7, 1.58], [0.5, 1.54]], 0.13], [0.9, bar([-0.72, 0.85], [-0.8, 0.05], 0.22, 0.09)], [0.78, bar([-0.52, 0.8], [-0.42, 0.05], 0.18, 0.09)], [0.9, bar([0.28, 0.85], [0.34, 0.05], 0.2, 0.09)], [0.78, bar([0.08, 0.8], [0.02, 0.05], 0.18, 0.09)]),
  antlers: cut(...[[0.5, -0.5], [0.74, 0.34]].flatMap(([x, u]): Piece[] => [[1, bar([x, 1.52], [x + u * 0.45, 2.15], 0.09, 0.06), 0.14], [1, bar([x + u * 0.2, 1.78], [x + u * 0.95, 1.95], 0.07, 0.04), 0.14], [1, bar([x + u * 0.1, 1.64], [x + u * 0.8, 1.68], 0.07, 0.04), 0.14]])),
  'water-gate': cut([1, [[-0.95, 0.3], [-0.55, 0.3], [-0.55, 1.75], [-0.95, 1.75]]], [1, [[0.55, 0.3], [0.95, 0.3], [0.95, 1.75], [0.55, 1.75]]], [1.1, [[-1.05, 1.75], [1.05, 1.75], [0.95, 2.08], [-0.95, 2.08]], 0.14], ...[-0.3, 0, 0.3].map((x): Piece => [0.7, bar([x, 0.3], [x, 1.75], 0.08), 0.08]), [0.7, bar([-0.55, 1.1], [0.55, 1.1], 0.08), 0.09]),
  ripples: cut(wave(-0.9, 0.2), wave(-0.3, 0.22, 0.85), wave(0.3, 0.2), wave(0.9, 0.22, 0.85), wave(-0.6, 0.42, 0.9), wave(0.6, 0.42, 0.9)),
  'small-goose': cut([1, [[0.15, 0.42], [0.42, 0.16], [0.92, 0.18], [1.18, 0.55], [0.8, 0.72], [0.3, 0.66]]], [1.05, bar([0.36, 0.55], [0.26, 1.02], 0.17, 0.13)], [1.1, disc(0.22, 1.1, 0.13, 7), 0.13], [0.75, [[0.12, 1.14], [-0.1, 1.06], [0.12, 1.04]], 0.13]),
  fox: cut([1, [[-1.05, 0.42], [-0.62, 0.35], [-0.3, 0.7], [-0.42, 1.25], [-0.72, 1.2]]], [0.9, bar([-0.42, 0.95], [-0.1, 0.42], 0.16, 0.1)], [1.08, [[-0.62, 1.3], [-0.42, 1.08], [-0.02, 1.16], [-0.3, 1.5], [-0.5, 1.56]], 0.13], [0.85, [[-0.58, 1.48], [-0.38, 1.52], [-0.52, 1.84]], 0.14], [0.8, bar([-0.9, 0.5], [-1.15, 1.1], 0.34, 0.14)], [0.9, bar([-0.75, 0.45], [-0.45, 0.08], 0.2, 0.14)]),
  'coiled-whip': cut(...Array.from({ length: 20 }, (_, i): Piece => { const a = i * 0.62, r = 0.86 - i * 0.03, p = (t: number, q: number): [number, number] => [q * Math.cos(t), 1.08 + q * Math.sin(t)]; return [i % 2 ? 0.85 : 1.1, [p(a, r - 0.05), p(a, r + 0.05), p(a + 0.64, r + 0.02), p(a + 0.64, r - 0.08)], 0.1 + i * 0.002]; }), [1.2, bar([0.85, 1.05], [1.15, 0.2], 0.16, 0.2), 0.16], [1, bar([0.02, 1.2], [0.3, 1.5], 0.05), 0.15]),
  'silver-horn': cut([1, bar([-1.05, 1.5], [-0.55, 0.95], 0.12, 0.2)], [1.08, bar([-0.6, 1], [0.05, 0.72], 0.2, 0.32)], [1, bar([0, 0.72], [0.62, 1], 0.32, 0.5)], [1.15, bar([0.56, 0.96], [0.95, 1.5], 0.48, 0.82)], [0.7, bar([0.78, 1.72], [1.28, 1.36], 0.1), 0.14]),
  'horn-cord': cut([1, bar([-0.62, 1.05], [-0.1, 1.85], 0.07), 0.13], [1, bar([-0.1, 1.85], [0.4, 1.02], 0.07), 0.13], [1, bar([-0.1, 1.82], [-0.1, 2.15], 0.07), 0.13]),
  boat: cut([1, [[-0.95, 0.42], [0.8, 0.42], [1.15, 0.85], [-1.1, 0.78]]], [0.7, bar([-0.05, 0.8], [-0.05, 2.1], 0.08), 0.12]), 'boat-sail': cut([1, [[0.05, 0.98], [0.82, 0.98], [0.05, 1.98]], 0.11], [0.88, [[-0.14, 0.98], [-0.14, 1.8], [-0.78, 0.98]], 0.11]),
  'sign-towers': cut(...[[-0.75, 1.35, 1], [0.75, 1.35, 1], [0, 1.72, 1.12]].flatMap(([x, h, t]): Piece[] => [[t, [[x - 0.26, 0.1], [x + 0.26, 0.1], [x + 0.22, h], [x - 0.22, h]]], [t * 1.1, [[x - 0.31, h], [x + 0.31, h], [x + 0.31, h + 0.16], [x - 0.31, h + 0.16]], 0.14], [0.5, [[x - 0.06, h - 0.55], [x + 0.06, h - 0.55], [x + 0.06, h - 0.25], [x - 0.06, h - 0.25]], 0.13]])),
};
