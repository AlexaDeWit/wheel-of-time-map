// What stands in the middle of Ebou Dar's squares, of which each has a fountain or a statue larger than life (LoC 47, ACoS 14). Whom they show is ours to guess,
// so no card speaks of them.
import { common } from '../common';
import { Raise, type Placed } from '../format';
import { parts as street } from '../streets/parts';
import { parts } from './parts';
import { GREEN, PLASTER, TILE, WATER } from './stuffs';

const KINDS = 6;
/** One of them, on ground about 30 feet across. `n` is the square's number, and so neighbours differ. */
export function figure(n: number, seed: number): Placed[] {
  const b = Raise.from('altaran', parts, common, seed), s = Raise.from('streets', street, common, seed), kind = n % KINDS, pale = [PLASTER, 'whitestone', 'stone'][Math.floor(seed * 3) % 3] as typeof PLASTER;
  const step = (w: number, y = 0) => b.put('block', pale, 0, y, 0, { size: [w, 0.7, w], seen: 0, shade: 0.9 }), pool = (w: number, y = 0) => b.put('basin', pale, 0, y, 0, { size: [w, 3, w], seen: 0 }).put('water', WATER, 0, y + 2.1, 0, { size: [w * 0.86, undefined, w * 0.86], seen: 0 });
  if (kind === 0) { step(28); pool(23, 0.6); b.put('pedestal', pale, 0, 0.8, 0, { size: [5.4, 9, 5.4], seen: 0 }).put('statue', pale, 0, 9.8, 0, { size: [4.9, 10.6, 4.9], seen: 0 }); }
  // Water from a bowl, ringed in the colours of the domes.
  else if (kind === 1) { pool(28); s.put('bowl-stem', pale, 0, 1, 0, { seen: 0 }).put('bowl-water', WATER, 0, 1.9, 0, { size: [undefined, 4.6, undefined], shade: 1.25, seen: 4 }); }
  else if (kind === 2) { step(17); step(13, 0.7); s.put('pedestal-round', pale, 0, 1.4, 0, { seen: 0 }).put('figure-guard', pale, 0, 6.8, 0, { size: [5.2, 11, 5.2], seen: 0 }); }
  else if (kind === 3) { pool(24); s.put('plinth', pale, 0, 0.7, 0, { seen: 0 }).put('figure-hand', pale, 0, 7.2, 0, { size: [5.4, 11.5, 5.4], seen: 0 }); }
  else if (kind === 4) { step(15); b.put('pedestal', pale, 0, 0.7, 0, { size: [5.6, 8.6, 5.6], seen: 0 }); s.put('figure-point', pale, 0, 9.3, 0, { size: [5, 10.8, 5], seen: 0 }); }
  // A well-house: water under a little dome on four columns.
  else { step(21); pool(17.5, 0.6); for (const x of [-1, 1]) for (const z of [-1, 1]) b.put('column', pale, x * 7.4, 0.7, z * 7.4, { size: [2, 11.6, 2], seen: 0 }); b.put('box', pale, 0, 12.2, 0, { size: [17.4, 1.5, 17.4], seen: 0 }).put('dome', pale, 0, 13.7, 0, { size: b.sizeOf('dome').map((v) => (v * 15.5) / b.sizeOf('dome')[0]) as [number, number, number], seen: 0 }).put('dome-rings', [TILE, GREEN][n % 2], 0, 13.7, 0, { size: b.sizeOf('dome').map((v) => (v * 15.5) / b.sizeOf('dome')[0]) as [number, number, number], seen: 0, shade: 1.1 }); }
  return [...b.parts, ...s.parts];
}
/** How wide each is, in feet. */
export const figureWide = (n: number) => [28, 28, 17, 24, 15, 21][n % KINDS];
