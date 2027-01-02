// Which tree stands where: world/trees.json gives the mix of each region, and the ground does the rest. It depends on the
// place alone, never on the camera or on how finely the ground is drawn, so a tree keeps its kind.
import woods from '../../world/trees.json';
import { Biome, type Place, type Region, type XY } from '../contracts';
import { SPECIES, type Species } from './species';

interface Mix { trees: Partial<Record<Species, number>> }
const NEEDLES: ReadonlySet<Species> = new Set<Species>(['pine', 'fir']), WET: ReadonlySet<Species> = new Set<Species>(['cypress', 'willow']);
const weights = ({ trees }: Mix) => SPECIES.map((s) => trees[s] ?? 0), DEFAULT = weights(woods.default);
const only = (s: Species) => SPECIES.map((o) => +(o === s));
const SCRUB = only('scrub'), BLIGHTED = SPECIES.indexOf('blighted'), CLAWING = SPECIES.indexOf('clawing'), JUNGLE = SPECIES.map((s) => ({ jungle: 5, ash: 0.5, cypress: 0.5 } as Partial<Record<Species, number>>)[s] ?? 0), SWAMP = SPECIES.map((s) => ({ cypress: 3, willow: 1.5 } as Partial<Record<Species, number>>)[s] ?? 0);
/** `equatorY` of world/skeleton/meta.json, and the miles on either side of it where jungle grows down to the beach. The shores of Tear and Illian lie outside. */
const EQUATOR = -3040, WARM = 1020;
/** Miles across a cell for which the region is looked up once. */
const CELL = 0.5;

const hash = (i: number, j: number, k: number) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 11, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** Smooth noise, one swell to a whole number. */
export function swell(x: number, y: number, k: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (hash(i, j, k) * (1 - s) + hash(i + 1, j, k) * s) * (1 - t) + (hash(i, j + 1, k) * (1 - s) + hash(i + 1, j + 1, k) * s) * t;
}
export const inside = (ring: readonly XY[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
};
/** Miles from a place to the nearest edge of a ring. */
const milesIn = (ring: readonly XY[], x: number, y: number) => {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[j], dx = ring[i][0] - ax, dy = ring[i][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy)); }
  return best;
};
export const areaOf = (ring: readonly XY[]) => Math.abs(ring.reduce((sum, [x, y], i) => { const [nx, ny] = ring[(i + 1) % ring.length]; return sum + x * ny - nx * y; }, 0)) / 2;

/** The number in SPECIES of the tree that stands at a place. `r` is an even number of its own, 0 to 1. */
export type Woods = (p: XY, biome: Biome, elevFt: number, r: number) => number;
/** The wood round each stedding, which has a mix of its own and no region on the map. As far out as skeleton.py draws the wood. */
export const steddingWoods = (places: readonly Place[]): Wood[] => places.filter((p) => p.type === 'stedding').map((p) => {
  const lived = p.status === 'inhabited', far = lived ? 4.6 : 3;
  return { id: lived ? 'stedding' : 'abandoned-stedding', rings: [Array.from({ length: 12 }, (_, k): XY => [p.pos[0] + far * Math.cos((k * Math.PI) / 6), p.pos[1] + far * Math.sin((k * Math.PI) / 6)])] };
});
/** The Green Man's garden too has woods and meadows that no land round it has. Wider than it is, as all beyond it is Blight and keeps its own. */
export const gardenWood = (places: readonly Place[]): Wood[] => places.filter((p) => p.id === 'eye-of-the-world').map(({ id, pos: [x, y] }) => ({ id, rings: [Array.from({ length: 12 }, (_, k): XY => [x + 1.4 * Math.cos((k * Math.PI) / 6), y + 1.4 * Math.sin((k * Math.PI) / 6)])] }));
export type Wood = Pick<Region, 'id' | 'rings'>;
export function woodsOf(regions: readonly Wood[] = []): Woods {
  const known = regions.flatMap((r) => { const mix = (woods.regions as Record<string, Mix>)[r.id]; return mix ? r.rings.map((ring) => ({ ring, mix: weights(mix), area: areaOf(ring), x0: Math.min(...ring.map((p) => p[0])), x1: Math.max(...ring.map((p) => p[0])), y0: Math.min(...ring.map((p) => p[1])), y1: Math.max(...ring.map((p) => p[1])) })) : []; }).sort((a, b) => a.area - b.area);
  const cells = new Map<number, number[]>(), now = new Float64Array(SPECIES.length);
  const mixAt = (x: number, y: number): number[] => {
    // Regions run into each other over half a mile, along no line.
    const i = Math.floor(x / CELL + swell(x * 0.9, y * 0.9, 50) - 0.5), j = Math.floor(y / CELL + swell(x * 0.9, y * 0.9, 51) - 0.5), key = (i + 32768) * 65536 + j + 32768;
    let mix = cells.get(key);
    if (!mix) { if (cells.size > 20_000) cells.clear(); const cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL; cells.set(key, (mix = known.find((k) => cx > k.x0 && cx < k.x1 && cy > k.y0 && cy < k.y1 && inside(k.ring, cx, cy))?.mix ?? DEFAULT)); }
    return mix;
  };
  // The farther in, the worse: an hour's ride past the edge leaves are spotted, and a day and a half farther the trees claw at the
  // sky (EotW 48 and 49). The lesser Blight across the ocean is far less virulent, and stays as it is at the edge.
  const worst = regions.filter((r) => r.id === 'great-blight').flatMap((r) => r.rings);
  const gone = (x: number, y: number) => {
    for (const ring of worst) if (inside(ring, x, y)) { const t = Math.min(1, Math.max(0, (milesIn(ring, x, y) + 16 * swell(x * 0.22, y * 0.22, 60) - 16) / 32)); return t * t * (3 - 2 * t); }
    return 0;
  };
  return ([x, y], biome, elevFt, r) => {
    if (biome === Biome.Blight || biome === Biome.BlastedLands) return r < gone(x, y) ? CLAWING : BLIGHTED;
    if (biome === Biome.Desert || biome === Biome.Steppe) return SCRUB.indexOf(1);
    const own = mixAt(x, y), mix = biome === Biome.Jungle || biome === Biome.Beach && own === DEFAULT && Math.abs(y - EQUATOR) < WARM ? JUNGLE : own, soaked = biome === Biome.Swamp;
    // Needles take over up high and towards the Borderlands.
    const cold = biome === Biome.Conifer ? 1 : Math.min(1, Math.max(0, (elevFt - 2500) / 4500) + Math.max(0, (y - 250) / 1400));
    let sum = 0;
    for (let k = 0; k < now.length; k++) {
      let w = soaked ? mix[k] * 0.25 + SWAMP[k] : mix[k];
      if (!w) { now[k] = 0; continue; }
      if (NEEDLES.has(SPECIES[k])) w *= 1 + 5 * cold; else if (SPECIES[k] !== 'blighted') w *= 1 - 0.85 * cold;
      if (!soaked && WET.has(SPECIES[k])) w *= 0.6;
      sum += now[k] = w * Math.exp(4 * swell(x * 9 + k * 7.3, y * 9 - k * 3.1, k)); // trees of a kind keep company, over 600 ft or so
    }
    let left = r * sum;
    for (let k = 0; k < now.length; k++) { left -= now[k]; if (now[k] && left <= 0) return k; }
    return 0;
  };
}
/** How tall trees grow at a height, as a share of their full size: short and bent near the tree line. */
export const stunted = (elevFt: number) => { const t = Math.min(1, Math.max(0, (elevFt - 6000) / 5000)); return 1 - 0.5 * t * t * (3 - 2 * t); };
