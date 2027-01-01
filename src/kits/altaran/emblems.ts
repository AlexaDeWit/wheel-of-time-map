// What the signs of the inns show. None but the clapping people of the Yearly Brawl is told: the rest are ours, from the names.
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';
import type { Forms } from '../format';

const flip = (p: Piece[]): Piece[] => p.map(([t, points, out]) => [t, points.map(([x, y]): P => [-x, y]).reverse(), out]);
const duck = (x: number, y: number, k: number): Piece[] => [[1, [[x - 0.5 * k, y + 0.12 * k], [x - 0.1 * k, y], [x + 0.35 * k, y + 0.14 * k], [x + 0.3 * k, y + 0.38 * k], [x - 0.2 * k, y + 0.42 * k]]], [1.08, disc(x + 0.36 * k, y + 0.62 * k, 0.17 * k, 8), 0.13], [1, bar([x + 0.24 * k, y + 0.28 * k], [x + 0.34 * k, y + 0.6 * k], 0.2 * k), 0.12], [0.7, [[x + 0.5 * k, y + 0.57 * k], [x + 0.68 * k, y + 0.56 * k], [x + 0.5 * k, y + 0.68 * k]], 0.14]];
const swan: Piece[] = [[1, [[0.15, 0.55], [0.5, 0.35], [1, 0.45], [1.2, 0.85], [0.75, 0.98], [0.3, 0.85]]], [1.1, bar([0.35, 0.75], [0.12, 1.25], 0.17, 0.14), 0.12], [1.1, bar([0.12, 1.2], [0.28, 1.6], 0.14, 0.12), 0.12], [1.12, disc(0.24, 1.66, 0.13, 8), 0.14], [0.7, [[0.03, 1.6], [0.14, 1.58], [0.14, 1.7]], 0.14]];
const star = (x: number, y: number, r: number): Piece[] => [0, 1, 2, 3, 4].map((i): Piece => { const a = Math.PI / 2 + i * 1.2566, e = 0.6283; return [1, [[x, y], [x + 0.42 * r * Math.cos(a - e), y + 0.42 * r * Math.sin(a - e)], [x + r * Math.cos(a), y + r * Math.sin(a)], [x + 0.42 * r * Math.cos(a + e), y + 0.42 * r * Math.sin(a + e)]]]; });
/** Somebody with both hands up in front, about to clap again. */
const clapper = (x: number, s: number, k: number): Piece[] => [[1, [[x - 0.2 * k, 0.62], [x + 0.2 * k, 0.62], [x + 0.15 * k, 1.36], [x - 0.15 * k, 1.36]]], [1, bar([x, 1.3], [x + s * 0.3, 1.14], 0.1), 0.13], [1, bar([x, 1.1], [x + s * 0.3, 1.2], 0.1), 0.15]];

export const emblems: Forms = {
  // The Yearly Brawl: three who clap their hands, and a line of letters below.
  'emblem-clappers': cut(...clapper(-0.82, 1, 1.05), ...clapper(0, 1, 1.15), ...clapper(0.82, -1, 1.05)),
  'emblem-clap-skin': cut(...[-0.82, 0, 0.82].map((x): Piece => [1.1, disc(x, 1.57, 0.17, 9), 0.1]), ...[[-0.5, 1.17], [0.32, 1.17], [0.5, 1.17]].map(([x, y]): Piece => [1.15, disc(x, y, 0.1, 6, 1.5), 0.17])),
  'emblem-letters': cut(...Array.from({ length: 9 }, (_, i): Piece[] => { const x = -1.04 + i * 0.26, h = 0.34; return i === 3 ? [] : i % 3 ? [[1, bar([x - 0.06, 0.1], [x - 0.06, 0.1 + h], 0.07)], [1, bar([x - 0.06, 0.1 + h * 0.5 * (i % 2 + 1) - 0.03], [x + 0.09, 0.1 + h * 0.5 * (i % 2 + 1) - 0.03], 0.07)]] : [[1, bar([x - 0.08, 0.1], [x, 0.1 + h], 0.07)], [1, bar([x, 0.1 + h], [x + 0.08, 0.1], 0.07)]]; }).flat()),
  'emblem-goose': cut([1, [[-0.85, 0.95], [-0.35, 0.55], [0.35, 0.62], [0.5, 1.05], [0, 1.18]]], [1.06, bar([0.34, 0.95], [0.5, 1.75], 0.24, 0.15), 0.12], [1.1, disc(0.56, 1.82, 0.15, 8), 0.14], [0.8, [[-0.6, 0.95], [-0.1, 0.72], [0.2, 0.95], [-0.05, 1.08]], 0.15]),
  'emblem-goose-feet': cut([1, [[0.68, 1.76], [0.96, 1.76], [0.68, 1.9]], 0.13], [1, bar([-0.12, 0.2], [-0.05, 0.6], 0.07)], [1, bar([0.12, 0.2], [0.1, 0.6], 0.07)], [0.9, [[-1.1, 0.08], [1.1, 0.08], [0.6, 0.26], [-0.7, 0.26]], 0.06]),
  'emblem-rays': cut(...Array.from({ length: 9 }, (_, i): Piece => { const a = 0.15 + (i / 8) * 2.84, c = Math.cos(a), s = Math.sin(a); return [1, bar([0.45 * c, 1.35 + 0.4 * s], [1.15 * c, 1.35 + 0.78 * s], 0.05, 0.13), 0.05]; }), [1.15, [[-0.3, 1.6], [0.3, 1.6], [0.36, 1.95], [0.14, 1.78], [0, 2], [-0.14, 1.78], [-0.36, 1.95]], 0.14]),
  'emblem-queen': cut([1, [[-0.75, 0.05], [0.75, 0.05], [0.38, 0.75], [0.3, 1.15], [-0.3, 1.15], [-0.38, 0.75]]]),
  'emblem-swans': cut(...swan, ...flip(swan)),
  'emblem-clouds': cut(...[-0.9, -0.45, 0, 0.45, 0.9].map((x, i): Piece => [0.95 + 0.07 * (i % 2), disc(x, 0.25 + 0.06 * (i % 2), 0.32, 8, 0.7), 0.06])),
  'emblem-ducks': cut(...duck(-0.8, 0.55, 0.9), ...duck(0, 0.95, 0.9), ...duck(0.78, 0.55, 0.9)),
  'emblem-ram': cut(...Array.from({ length: 9 }, (_, i): Piece => [0.92 + 0.14 * ((i * 5) % 3) / 2, disc(-0.72 + (i % 5) * 0.28 + (i > 4 ? 0.14 : 0), i > 4 ? 1.25 : 0.95, 0.26, 7), 0.1 + 0.008 * i]), [0.95, disc(0.78, 1.25, 0.24, 8), 0.15]),
  'emblem-horns': cut(...Array.from({ length: 7 }, (_, i): Piece => { const p = (k: number): P => { const a = 2.2 + k * 0.72, r = 0.3 - k * 0.022; return [0.7 + r * Math.cos(a), 1.38 + r * Math.sin(a)]; }; return [1, bar(p(i), p(i + 1), 0.13), 0.2]; }), ...[-0.65, -0.35, 0.2, 0.45].map((x): Piece => [0.8, bar([x, 0.12], [x, 0.75], 0.12), 0.06])),
  'emblem-flower': cut(...[0, 1, 2, 3, 4, 5].map((i): Piece => { const a = i * 1.047 + 0.3; return [0.95 + 0.08 * (i % 2), disc(0.45 * Math.cos(a), 1.2 + 0.45 * Math.sin(a), 0.32, 8), 0.08 + 0.01 * (i % 2)]; })),
  'emblem-flower-heart': cut([1, disc(0, 1.2, 0.2, 8), 0.14], [0.8, bar([0.02, 0.05], [0, 0.55], 0.09), 0.05]),
  'emblem-stars': cut(...star(-0.82, 0.85, 0.42), ...star(0, 1.35, 0.5), ...star(0.82, 0.85, 0.42)),
  'emblem-hoop': cut(...Array.from({ length: 16 }, (_, i): Piece => { const p = (k: number): P => [0.92 * Math.cos(k * 0.3927), 1.1 + 0.92 * Math.sin(k * 0.3927)]; return [0.95 + 0.1 * (i % 2), bar(p(i), p(i + 1), 0.15), 0.12]; })),
  'emblem-sun': cut([1.1, disc(0, 1.1, 0.34, 10), 0.1], ...Array.from({ length: 8 }, (_, i): Piece => { const a = i * 0.7854 + 0.39; return [1, bar([0.4 * Math.cos(a), 1.1 + 0.4 * Math.sin(a)], [0.7 * Math.cos(a), 1.1 + 0.7 * Math.sin(a)], 0.14, 0.05), 0.07]; })),
  'emblem-sheath': cut([1, [[-0.14, 0.85], [0.16, 0.85], [0.3, 1.4], [0.55, 1.95], [0.2, 1.75], [-0.05, 1.4]]]),
  'emblem-hilt': cut([1, [[-0.3, 0.72], [0.32, 0.72], [0.32, 0.86], [-0.3, 0.86]], 0.13], [0.85, bar([0, 0.2], [0.01, 0.74], 0.15), 0.12], [1.1, disc(0, 0.16, 0.13, 7), 0.14]),
  'emblem-rower': cut([1, [[-0.45, 0.4], [0.3, 0.4], [0.28, 1.3], [-0.3, 1.3]]], [1, bar([0.2, 1.25], [0.55, 1.6], 0.17, 0.12), 0.13], [1, bar([-0.2, 1.25], [0.12, 1.75], 0.17, 0.12), 0.12], [0.8, disc(-0.06, 1.52, 0.17, 8), 0.1]),
  'emblem-oar': cut([1, bar([-0.35, 1.9], [1.1, 1.35], 0.08), 0.18], [1.05, bar([-1.15, 2.15], [-0.35, 1.87], 0.28, 0.16), 0.18]),
  'emblem-boat': cut([1, [[-1.1, 0.5], [-0.8, 0.12], [0.8, 0.12], [1.1, 0.5]], 0.14]),
};
