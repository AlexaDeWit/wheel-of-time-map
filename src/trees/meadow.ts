// Which herb grows where: world/undergrowth.json gives the mix of each kind of ground and region. It hangs on the place
// alone, as with the trees (woods.ts), so that nothing changes as the camera moves.
import undergrowth from '../../world/undergrowth.json';
import { Biome, type Region, type XY } from '../contracts';
import { HERBS, sizeOfHerb, type Herb } from './herbs';
import { areaOf, inside, swell } from './woods';

interface Mix { herbs: Partial<Record<Herb, number>> }
/** Kinds of ground: a biome, or a wood, its edge, or the bank of a river or lake. */
export type Ground = Biome | 'Wood' | 'Edge' | 'Bank';
/** A share of the ground, as how many of the tufts that stand there by chance have to be of a kind: a few of the wide ones cover as much as many small ones. */
const weights = ({ herbs }: Mix) => HERBS.map((h) => ((herbs[h] ?? 0) * 26) / sizeOfHerb(h)[0] ** 2), GROUNDS = new Map(Object.entries(undergrowth.ground).map(([name, mix]) => [name, weights(mix)]));
const nameOf = (g: Ground) => (typeof g === 'string' ? g : g === Biome.Grassland ? 'Grassland' : Biome[g]);
/** Miles across a cell for which the region is looked up once. */
const CELL = 0.25;

/** The number in HERBS of what grows at a place, or -1. `r` and `s` are even numbers of its own, 0 to 1. */
export type Meadow = (p: XY, ground: Ground, r: number, s: number) => number;
export function meadowOf(regions: readonly Region[] = []): Meadow {
  const known = regions.flatMap((q) => { const mix = (undergrowth.regions as Record<string, Mix>)[q.id]; return mix ? q.rings.map((ring) => ({ ring, mix: weights(mix), area: areaOf(ring) })) : []; }).sort((a, b) => a.area - b.area);
  const cells = new Map<number, number[] | null>(), now = new Float64Array(HERBS.length);
  const own = (x: number, y: number) => {
    const i = Math.floor(x / CELL), j = Math.floor(y / CELL), key = (i + 65536) * 131072 + j + 65536;
    let mix = cells.get(key);
    if (mix === undefined) { if (cells.size > 5000) cells.clear(); cells.set(key, (mix = known.find((k) => inside(k.ring, (i + 0.5) * CELL, (j + 0.5) * CELL))?.mix ?? null)); }
    return mix;
  };
  return ([x, y], ground, r, s) => {
    const base = GROUNDS.get(nameOf(ground));
    if (!base) return -1;
    // A region says what its open country and its woods have. Banks and tilled land stay what they are.
    const mix = (ground !== 'Bank' && ground !== Biome.Farmland && ground !== Biome.Rock && own(x, y)) || base;
    let cover = 0, sum = 0;
    for (const w of mix) cover += w;
    // Thick here and thin there, over a hundred feet or so.
    if (r > cover * (0.55 + 0.9 * swell(x * 47, y * 47, 90))) return -1;
    for (let k = 0; k < now.length; k++) sum += now[k] = mix[k] && mix[k] * Math.exp(3.5 * swell(x * 71 + k * 5.7, y * 71 - k * 9.1, 91 + k)); // herbs of a kind keep company, over eighty feet or so
    let left = s * sum;
    for (let k = 0; k < now.length; k++) { left -= now[k]; if (now[k] && left <= 0) return k; }
    return -1;
  };
}
