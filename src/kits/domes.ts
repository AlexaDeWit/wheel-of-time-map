// How domes are turned. Each land's own outline stays with its kit: docs/KITS.md, "Domes", says which land has which, and why.
import type { Model, V } from './model';

type P = readonly [number, number];
const TAU = Math.PI * 2;
export interface Turned { sides: number; /** What a radius is multiplied by, at a corner of the outline and a side of the ring. */ swell?: (row: number, side: number) => number; tone?: (row: number, side: number) => number }
/** Turns an outline round, from the foot up to a point at r = 0. Unlike `lathe`, its rings may be ribbed, folded or scalloped. */
export function turned(m: Model, line: readonly P[], { sides, swell = () => 1, tone = () => 1 }: Turned): Model {
  const was = m.tone, at = (k: number, i: number): V => { const a = (i / sides) * TAU, r = line[k][0] * swell(k, i % sides); return [r * Math.cos(a), line[k][1], -r * Math.sin(a)]; };
  for (let k = 1; k < line.length; k++) for (let i = 0; i < sides; i++) {
    m.at(was * tone(k - 1, i));
    if (line[k][0] > 0) m.quad(at(k - 1, i), at(k - 1, i + 1), at(k, i + 1), at(k, i)); else m.tri(at(k - 1, i), at(k - 1, i + 1), at(k, i));
  }
  return m.at(was);
}
