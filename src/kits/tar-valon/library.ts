// The White Tower's Library. It looks to +z, towards the Tower. library-parts.ts has its waves.
import type { Building, Raise, Say } from '../format';
import { lamp } from '../andor/shell';
import { book } from './build';
import { looks, WAVE, wave } from './library-parts';
import { CAT, WHITE } from './mats';

interface Sea { kind: 0 | 1; x: number; z: number; turn: number; /** Its length, height and depth against the one that was modelled. */ k: readonly [number, number, number]; /** Rows of windows in its back and its face: how far over it, and how many. */ back: readonly (readonly [number, number])[]; face?: readonly (readonly [number, number])[]; foot?: number }
/** From the back of the building to its front. */
const SEAS: readonly Sea[] = [
  { kind: 1, x: 46, z: -104, turn: 0.1, k: [1.2, 0.84, 0.72], back: [[0.14, 13], [0.19, 11], [0.24, 9], [0.29, 6]] },
  { kind: 0, x: -14, z: -34, turn: -0.05, k: [1.5, 1.34, 0.94], back: [[0.24, 13], [0.29, 10], [0.33, 7]], face: [[0.91, 13], [0.87, 9]] },
  { kind: 1, x: -78, z: 40, turn: -0.12, k: [1.1, 0.95, 0.76], back: [[0.26, 9], [0.31, 7]], face: [[0.95, 9], [0.9, 7]] },
  { kind: 0, x: 84, z: 88, turn: 0.07, k: [1.06, 0.9, 0.62], back: [[0.2, 8], [0.28, 6]], face: [] },
];
const DOOR = { x: 78, z: 100 };

/** Everything that stands on a wave stands where its stone is, whatever its size. */
function breaker(b: Raise, { kind, x, z, turn, k, back, face = [] }: Sea) {
  const at = b.from(x, 0, z, turn), size = [(WAVE.long / 3) * k[0], WAVE.high * k[1], WAVE.deep * k[2]] as const;
  for (let cut = 0; cut < 3; cut++) { const mid = ((cut - 1) * WAVE.long * k[0]) / 3; at.put(`terrace-breaker-${kind}${cut}`, WHITE, mid, 0, 0, { size, seen: 0, shade: 0.97 }).put(`streaks-${kind}${cut}`, CAT, mid, 0, 0, { size, seen: 60, shade: 1.5 }); }
  const light = (u: number, v: number, big: number) => { const p = looks(kind, u, v), [px, py, pz] = p.at; if (py * k[1] < 4) return; const w = at.from(px * k[0], py * k[1] - 3.5, pz * k[2], p.turn); w.put('lid-window', WHITE, 0, 0, 1.2, { size: [6.6 * big, 8.3 * big, 12.9], seen: 5, shade: 0.96 }).put('lid-pane', 'wood', 0, 0.5, 1.2, { size: [4.3 * big, 6.8 * big, undefined], seen: 4 }); };
  for (const [v, n] of [...back, ...face]) for (let i = 0; i < n; i++) { const u = 0.5 + ((i + 0.5) / n - 0.5) * 0.78; if (wave(kind, u, 0.4)[1] < 55) continue; light(u, v, v > 0.5 ? 1.15 : 1); }
}
export function theLibrary(b: Raise) {
  for (const s of SEAS) breaker(b, s);
  // The doors, in the hollow of the nearest wave, above a flight of marble.
  const way = b.from(DOOR.x, 0, DOOR.z, 0.07); way.put('box', WHITE, 0, 0, 7, { size: [82, 9, 26], seen: 0 }).put('great-stairs', WHITE, 0, 0, 20, { size: [88, 11, 39], seen: 0 });
  way.put('great-porch', WHITE, 0, 9, -4, { size: [50, 39, 24], seen: 0, shade: 0.97 }).put('great-hall', 'wood', 0, 9, -2.6, { size: [22, 25, undefined], seen: 0, shade: 0.9 });
  for (const s of [-1, 1]) { way.put('great-door', 'wood', s * 5.6, 9, -2.2, { size: [10.9, 24.8, 1.5], turn: s > 0 ? 0 : Math.PI, seen: 8, shade: 1.15 }); for (const y of [13, 21, 29]) way.put('box', 'metal', s * 10, y, -1.3, { size: [2.4, 0.5, 0.5], seen: 2, shade: 0.8 }); way.put('box', WHITE, s * 30, 9, 13.3, { size: [1.8, 11.5, 1.8], seen: 0 }); lamp(way.from(0, 9, 14), s * 30, 9); }
  // Ways down into its cellars, great and small, all round its foot.
  for (const [x, z, t, k] of [[-176, 128, 0.1, 1.5], [-130, 142, -0.1, 0.8], [-216, 76, 1.2, 1], [-228, -20, 1.5, 1.7], [-214, -96, 1.8, 0.8], [-120, -186, 3, 1], [-64, -192, 3.1, 1.6], [30, -196, 3.2, 0.8], [110, -192, 3.1, 1], [212, -128, -1.4, 1.5], [224, -30, -1.6, 0.8], [226, 40, -1.5, 1.1]] as const) b.put('cellar-door', WHITE, x, 0, z, { size: [9 * k, 1.4, 8 * k], turn: t, seen: 4, shade: 0.8 });
  for (const [x, z, h] of [[-190, 168, 96], [-96, 174, 104], [-236, 118, 92], [-240, 24, 110], [-232, -66, 98], [-188, -168, 106], [-20, -202, 100], [74, -202, 92], [176, -190, 108], [240, -84, 100], [238, 84, 104], [206, 176, 92]] as const) b.tree(x, z, h, { kind: 'ash', wide: h * 0.46 });
}
const SAYS: Say[] = [
  { what: 'It is as large as a palace and stands a little apart from the Tower. Its pale stone is heavily streaked with blue.', basis: 'book', src: book('TDR', 26) },
  { what: 'It looks like the sea in a storm, with every wave caught as it breaks.', basis: 'book', src: book('TDR', 26, ['TSR', 47]) },
  { what: 'Marble stairs lead up to tall carved doors that hang on bronze.', basis: 'book', src: book('CoT', 21) },
  { what: 'All round its foundations are doors to the cellars, large and small. They lie flat in the ground under tall pecans.', basis: 'book', src: book('TDR', 26) },
  { what: 'There are four waves, one behind the other, and the tallest is a hundred and thirty feet high.', basis: 'guess', why: 'The books give neither number nor size. This is what it takes to be as large as a palace.' },
  { what: 'Windows look out of the backs of the waves, and the doors are in the hollow under the nearest.', basis: 'guess', why: 'People read in there, so there has to be light.' },
];
export const library: Building = { id: 'tower-library', name: 'The White Tower Library', place: 'white-tower', ground: [520, 440], sign: null, says: SAYS, build(b) { theLibrary(b); } };
