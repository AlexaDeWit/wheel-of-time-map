// What the signs of Far Madding show, cut from thin board: up to 2.6 wide and 2.2 high. Each holds the shapes of one
// material. Only the Counsel's Head is told. The drawings are ours.
import type { Forms } from '../format';
import { bar, cut, disc } from '../ghealdanin/emblems';

type P = [number, number];
const flip = (p: P[]): P[] => p.map(([x, y]) => [-x, y]);
const both = (tone: number, p: P[], out?: number): [number, P[], number?][] => [[tone, p, out], [tone, flip(p), out]];
const ladies = (each: (x: number, k: number) => [number, P[], number?][]) => cut(...[[-0.82, 0.94], [0.82, 0.94], [0, 1]].flatMap(([x, k]) => each(x, k)));

export const emblems: Forms = {
  // The Counsel's Head: a stern woman who wears a First Counsel's jewelled coronet.
  'counsel-hair': cut([1, disc(0, 1.22, 0.62, 12, 1.1)], [0.9, disc(0, 1.95, 0.24, 9), 0.08], [0.8, [[-0.95, 0.02], [0.95, 0.02], [0.62, 0.42], [-0.62, 0.42]]]),
  'counsel-face': cut([1, [[-0.3, 0.42], [0.3, 0.42], [0.46, 0.85], [0.47, 1.4], [0.25, 1.55], [-0.25, 1.55], [-0.47, 1.4], [-0.46, 0.85]], 0.14], [0.88, [[-0.2, 0.2], [0.2, 0.2], [0.22, 0.55], [-0.22, 0.55]], 0.13], [0.82, [[-0.07, 0.84], [0.07, 0.84], [0.04, 1.15], [-0.04, 1.15]], 0.17]),
  'counsel-brow': cut(...both(0.6, bar([0.1, 1.18], [0.36, 1.3], 0.07), 0.18), ...both(0.5, disc(0.22, 1.1, 0.055, 6), 0.18), [0.7, bar([-0.15, 0.7], [0.15, 0.7], 0.06), 0.18]),
  'counsel-coronet': cut([1, [[-0.6, 1.4], [0.6, 1.4], [0.62, 1.58], [-0.62, 1.58]], 0.2], [1.1, [[-0.14, 1.56], [0.14, 1.56], [0, 2.1]], 0.19], ...both(1.05, [[0.2, 1.56], [0.46, 1.56], [0.36, 1.9]], 0.19), [0.95, [[-0.5, 0.2], [0.5, 0.2], [0.3, 0.34], [-0.3, 0.34]], 0.15]),
  'counsel-jewels': cut([1, disc(0, 1.5, 0.09, 6), 0.25], ...both(1, disc(0.3, 1.5, 0.07, 6), 0.25), [1, disc(0, 1.76, 0.06, 6), 0.24], [1, disc(0, 0.26, 0.08, 6), 0.2]),
  // The Crown of Maredo: tall, and closed over the top as an old one might be.
  'crown-band': cut([1, [[-0.85, 0.25], [0.85, 0.25], [0.9, 0.68], [-0.9, 0.68]], 0.14], [1.1, [[-0.16, 0.66], [0.16, 0.66], [0.1, 1.9], [-0.1, 1.9]], 0.13], ...both(1, bar([0.74, 0.66], [0.96, 1.5], 0.22, 0.12), 0.13), ...both(0.95, bar([0.42, 0.66], [0.52, 1.3], 0.2, 0.1)), ...both(0.9, bar([0.94, 1.46], [0.06, 1.86], 0.1), 0.12), [1.15, disc(0, 2.02, 0.15, 8), 0.16]),
  'crown-jewels': cut([1, disc(0, 0.46, 0.13, 8), 0.19], ...both(1, disc(0.48, 0.46, 0.1, 6), 0.19), ...both(1, disc(0.52, 1.36, 0.1, 6), 0.16)),
  // The Golden Wheel. The Wheel of Time has seven spokes, and so has this one.
  'wheel-gold': cut(...Array.from({ length: 21 }, (_, i): [number, P[], number?] => { const a = (i / 21) * 6.28319, b = ((i + 1) / 21) * 6.28319, p = (r: number, t: number): P => [r * Math.cos(t), 1.1 + r * Math.sin(t)]; return [i % 3 ? 1 : 1.12, [p(0.8, a), p(1.06, a), p(1.06, b), p(0.8, b)], 0.14]; }), ...Array.from({ length: 7 }, (_, i): [number, P[]] => { const a = Math.PI / 2 + (i / 7) * 6.28319; return [0.95, bar([0.15 * Math.cos(a), 1.1 + 0.15 * Math.sin(a)], [0.84 * Math.cos(a), 1.1 + 0.84 * Math.sin(a)], 0.14, 0.1)]; }), [1.15, disc(0, 1.1, 0.24, 9), 0.17]),
  // The Heart of the Plain: a red heart over grass.
  heart: cut([1, [[0, 0.5], [0.72, 1.25], [0.8, 1.66], [0.55, 1.95], [0.22, 1.92], [0, 1.7], [-0.22, 1.92], [-0.55, 1.95], [-0.8, 1.66], [-0.72, 1.25]], 0.14]),
  grass: cut([0.9, [[-1.2, 0.05], [1.2, 0.05], [1.2, 0.4], [-1.2, 0.4]]], ...Array.from({ length: 9 }, (_, i): [number, P[], number] => { const x = -1.08 + i * 0.27; return [1.05 - 0.15 * (i % 2), [[x - 0.12, 0.36], [x + 0.12, 0.36], [x + 0.1 * ((i % 3) - 1), 0.72 + 0.1 * (i % 2)]], 0.12]; })),
  // The Three Ladies of Maredo, in high collars and wide skirts.
  'ladies-gowns': ladies((x, k) => [[k, [[x - 0.4, 0.05], [x + 0.4, 0.05], [x + 0.13, 0.98], [x - 0.13, 0.98]], x ? 0.1 : 0.15], [k * 0.9, [[x - 0.13, 0.96], [x + 0.13, 0.96], [x + 0.25, 1.45], [x - 0.25, 1.45]], x ? 0.1 : 0.15]]),
  'ladies-skin': ladies((x) => [[1, disc(x, 1.7, 0.16, 8, 1.2), 0.18], [1, bar([x - 0.14, 0.95], [x + 0.14, 0.95], 0.09), 0.18]]),
  'ladies-hair': ladies((x) => [[1, disc(x, 1.78, 0.2, 8, 0.95), 0.16], [0.9, disc(x, 2.02, 0.11, 7), 0.16]]),
  // A candle for the chandler and a needle with its thread for the seamstress.
  'trade-candle': cut([1, [[-0.16, 0.5], [0.16, 0.5], [0.16, 1.45], [-0.16, 1.45]]], [0.7, [[-0.5, 0.3], [0.5, 0.3], [0.4, 0.5], [-0.4, 0.5]], 0.14], [1.3, [[-0.12, 1.55], [0, 1.48], [0.12, 1.55], [0.1, 1.75], [0, 2.05], [-0.1, 1.75]], 0.13]),
  'trade-needle': cut([1, bar([-0.8, 0.3], [0.75, 1.85], 0.05, 0.17)], [0.3, bar([0.56, 1.66], [0.7, 1.8], 0.06), 0.13], [0.7, bar([0.66, 1.72], [0.1, 1.9], 0.06)], [0.7, bar([0.1, 1.9], [-0.5, 1.5], 0.06)], [0.7, bar([-0.5, 1.5], [-0.9, 1.75], 0.06)]),
};
