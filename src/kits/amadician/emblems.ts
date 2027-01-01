// What Amadicia's signs show, as in andor/emblems.ts. The drawings are ours.
import type { Form, Forms } from '../format';
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';
import { Model, type V } from '../model';

const ray = (i: number, n: number, x: number, y: number, r: number, R: number, w: number): P[] => { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [[x + r * c + w * s, y + r * s - w * c], [x + R * c, y + R * s], [x + r * c - w * s, y + r * s + w * c]]; };
/** The same picture on a board that leans back against a wall, its foot `out` from it. */
const leant = (f: Form, out: number, high: number): Form => {
  const lean = (draw: (m: Model) => void) => (m: Model) => {
    const t = new Model(); draw(t);
    const run = Math.hypot(out, high), c = high / run, s = out / run;
    for (let i = 0; i < t.pos.length; i += 9) { const [a, b, d] = [0, 3, 6].map((k): V => { const [x, y, z] = t.pos.slice(i + k, i + k + 3); return [x, y * c + z * s, out - y * s + z * c]; }); m.at(t.shade[i / 3]).tri(a, b, d); }
  };
  return { ...f, size: [f.size[0], f.size[1], out + f.size[2]], fine: lean(f.fine), plain: f.plain === 'bare' ? 'bare' : lean(f.plain) };
};

const HORSE: Piece[] = [
  [1, [[-0.85, 0.72], [-0.4, 0.6], [0.35, 0.68], [0.5, 1.02], [0.1, 1.12], [-0.7, 1.12]]], [1.05, [[0.25, 0.85], [0.55, 0.85], [0.92, 1.42], [0.72, 1.62], [0.5, 1.5]]], [1.1, [[0.72, 1.36], [0.9, 1.28], [1.2, 1.18], [1.22, 1.3], [0.86, 1.62], [0.7, 1.6]], 0.13],
  [0.9, bar([0.35, 0.82], [0.88, 0.62], 0.2, 0.12)], [0.9, bar([0.86, 0.66], [0.7, 0.34], 0.12, 0.09)], [0.8, bar([0.2, 0.78], [0.55, 0.36], 0.18, 0.1)], [0.9, bar([-0.65, 0.85], [-1.05, 0.42], 0.24, 0.12)], [0.9, bar([-1.03, 0.45], [-1.22, 0.12], 0.12, 0.08)], [0.8, bar([-0.45, 0.8], [-0.75, 0.3], 0.2, 0.1)], [0.75, bar([-0.8, 1.04], [-1.25, 0.82], 0.17, 0.05)],
];
const RIDER: Piece[] = [[1, [[-0.32, 1.02], [0.08, 1.02], [0.22, 1.56], [-0.14, 1.62]], 0.14], [0.85, bar([-0.06, 1.1], [0.1, 0.58], 0.22, 0.14), 0.15], [1.1, bar([0.06, 1.48], [0.4, 1.3], 0.14), 0.16]];
const LANCE: Piece[] = [[1, bar([-0.75, 1.5], [1.28, 1.12], 0.07), 0.18], [1.2, [[1.18, 1.06], [1.3, 1.11], [1.2, 1.22]], 0.18], [1.05, [[-0.04, 1.64], [0.22, 1.62], [0.24, 1.82], [0.1, 2.05], [-0.06, 1.86]], 0.15]];

export const emblems: Forms = {
  // The sunburst of the Children of the Light.
  sunburst: cut(...Array.from({ length: 16 }, (_, i): Piece => [i % 2 ? 0.88 : 1, ray(i, 16, 0, 1.08, 0.42, i % 2 ? 0.82 : 1.06, 0.13)]), [1.14, disc(0, 1.08, 0.5, 14), 0.14]),
  // A lancer who charges. The board leans on the wall, so the pictures do too.
  'lancer-horse': leant(cut(...HORSE), 0.8, 3), 'lancer-rider': leant(cut(...RIDER), 0.8, 3), 'lancer-steel': leant(cut(...LANCE), 0.8, 3),
  'board-leaning': leant({ size: [3.4, 3.1, 0.3], stretch: 1.2, fine: (m) => m.at(1).box(-1.6, 0.1, -0.1, 1.6, 2.9, 0).at(0.5).box(-1.72, 0, -0.14, 1.72, 0.18, 0.07).box(-1.72, 2.85, -0.14, 1.72, 3.02, 0.07).box(-1.72, 0.18, -0.14, -1.56, 2.85, 0.07).box(1.56, 0.18, -0.14, 1.72, 2.85, 0.07), plain: (m) => m.at(0.95).box(-1.7, 0, -0.1, 1.7, 3, 0) }, 0.8, 3),
  // A carving knife cut into the wood.
  'knife-cut': cut([1, [[-0.2, 0.92], [1.12, 1.02], [0.9, 1.32], [0.3, 1.42], [-0.2, 1.38]], 0.03], [0.8, [[-1.15, 0.94], [-0.26, 0.98], [-0.26, 1.34], [-1.1, 1.36], [-1.2, 1.15]], 0.03], [1.3, disc(-0.95, 1.15, 0.05, 5), 0.05], [1.3, disc(-0.5, 1.16, 0.05, 5), 0.05]),
  // A needle, and thread on its spool.
  spool: cut([1, [[-0.85, 0.25], [0.15, 0.25], [0.15, 0.45], [-0.85, 0.45]]], [1, [[-0.85, 1.35], [0.15, 1.35], [0.15, 1.55], [-0.85, 1.55]]]),
  thread: cut(...[0, 1, 2, 3, 4].map((i): Piece => [i % 2 ? 0.88 : 1.08, [[-0.7, 0.45 + i * 0.18], [0, 0.45 + i * 0.18], [0, 0.63 + i * 0.18], [-0.7, 0.63 + i * 0.18]], 0.12]), [1, bar([-0.02, 0.6], [0.5, 0.35], 0.06)], [1, bar([0.5, 0.35], [0.95, 0.6], 0.06)], [1, bar([0.95, 0.6], [0.86, 1.72], 0.06), 0.16]),
  needle: cut([1, bar([0.55, 0.15], [0.86, 1.78], 0.06, 0.13), 0.14], [1, disc(0.88, 1.84, 0.12, 7), 0.14]),
  // An oak leaf, and a thorn across its stalk.
  'oak-leaf': cut([1, [[-0.2, 0.55], [0.2, 0.55], [0.3, 1.95], [0, 2.12], [-0.3, 1.95]]], ...[0.72, 1.16, 1.58].flatMap((y, i): Piece[] => { const r = 0.34 - i * 0.05; return [[0.95, disc(-0.42 + i * 0.05, y + 0.08, r, 7)], [1.05, disc(0.42 - i * 0.05, y, r, 7)]]; }), [0.7, bar([0, 0.1], [0, 1.9], 0.07, 0.03), 0.13]),
  thorn: cut([1, bar([-1.1, 0.18], [1.1, 0.42], 0.13, 0.08), 0.15], ...[-0.75, -0.1, 0.6].map((x, i): Piece => [1.1, [[x - 0.1, 0.25 + i * 0.07], [x + 0.14, 0.26 + i * 0.07], [x + 0.16, 0.72 + i * 0.05]], 0.15])),
  // A head seen from the side.
  'head-side': cut([1, [[-0.5, 0.5], [0.3, 0.62], [0.5, 0.95], [0.66, 1.18], [0.5, 1.3], [0.48, 1.7], [0.1, 1.95], [-0.45, 1.85], [-0.72, 1.4]]], [0.9, [[-0.55, 0.1], [0.35, 0.1], [0.12, 0.35], [0.15, 0.8], [-0.5, 0.9]]], [0.8, [[-0.95, 0.7], [-0.45, 0.75], [-0.1, 1.5], [0.4, 1.72], [0.05, 2.08], [-0.55, 2], [-0.9, 1.5]], 0.13], [0.5, disc(0.28, 1.42, 0.06, 5), 0.13]),
  // A rider up to the stirrups in a ford.
  'ford-horse': cut(...HORSE.slice(0, 3), [0.75, bar([-0.8, 1.04], [-1.15, 0.72], 0.17, 0.08)], [0.9, [[-0.8, 0.35], [0.45, 0.35], [0.45, 0.8], [-0.8, 0.8]], 0.08]), 'ford-rider': cut(...RIDER, [1.2, disc(0.08, 1.8, 0.18, 8), 0.15]),
  'ford-water': cut(...[0, 1, 2, 3, 4].flatMap((i): Piece[] => { const x = -1.2 + i * 0.48; return [[1, [[x, 0.05], [x + 0.48, 0.05], [x + 0.48, 0.45], [x + 0.24, 0.62], [x, 0.45]], 0.17], [1.25, [[x, 0.25], [x + 0.24, 0.36], [x + 0.48, 0.25], [x + 0.24, 0.45]], 0.19]]; })),
};
