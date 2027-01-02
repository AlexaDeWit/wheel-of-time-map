import { describe, expect, it } from 'vitest';
import geometry from '../../world/skeleton/geometry.json';
import places from '../../world/skeleton/places.json';
import { FEET_PER_MILE, type Place, type XY } from '../contracts';
import { radiusFt } from '../layers/settlements/size';
import { rim } from '../layers/settlements/charts';
import { insideBy, seamsOf } from '../layers/water/lakes';
import { FROM_WALL, bridgesOfIsle, isleBridges, isleOf, wallOf } from './isles';

const place = (places as unknown as Place[]).find((p) => p.id === 'far-madding')!, isle = isleOf('far-madding')!;
const ring = (geometry as unknown as { features: { id: string; ring?: XY[] }[] }).features.find((g) => g.id === isle.lake)!.ring!, seams = seamsOf(ring);
/** Miles into the lake, and less than 0 on land, at a point in feet from the middle of town. */
const wet = (x: number, z: number) => insideBy(ring, place.pos[0] + x / FEET_PER_MILE, place.pos[1] - z / FEET_PER_MILE, seams);

describe('the island of Far Madding', () => {
  it('has all of its town inside its own shore, as wide as the plan makes it', () => {
    expect(radiusFt(place)).toBe(isle.radiusFt);
    const edge = rim(wallOf('far-madding')!.outline);
    for (let a = 0; a < 6.28; a += 0.05) {
      const r = isle.radiusFt * edge(a);
      expect(wet(r * Math.cos(a), r * Math.sin(a))).toBeLessThan(0);
      expect(wet((r + 500) * Math.cos(a), (r + 500) * Math.sin(a))).toBeGreaterThan(0);
    }
    expect(wet(0, 0)).toBeLessThan(0);
  });
  it('has no shore along the way that its ring takes to the island', () => {
    expect(seams.size).toBe(2);
    expect(wet(0, -(isle.radiusFt + 2400))).toBeGreaterThan(0.1);
  });
  it('is joined to the land by three bridges, from the strand to the end of a spit, with nothing but water under them', () => {
    const all = bridgesOfIsle('far-madding');
    expect(all).toHaveLength(3);
    for (const { x, z, out, longFt } of all) {
      const at = (s: number) => wet(x + s * Math.cos(out), z + s * Math.sin(out));
      expect(at(-longFt / 2)).toBeLessThan(0);
      expect(at(longFt / 2)).toBeLessThan(0);
      for (let s = -longFt / 2 + 340; s < longFt / 2 - 280; s += 50) expect(at(s)).toBeGreaterThan(0);
      for (let s = longFt / 2; s < longFt / 2 + 2000; s += 50) expect(at(s)).toBeLessThan(0);
      expect(Math.hypot(x, z) - longFt / 2).toBeCloseTo(isle.radiusFt + FROM_WALL);
    }
    for (const { inner, outer, town } of isleBridges({ places: [place] })) expect(Math.hypot(inner[0] - town[0], inner[1] - town[1])).toBeLessThan(Math.hypot(outer[0] - town[0], outer[1] - town[1]));
  });
  it('lies in a lake no more than ten miles long and less than that wide', () => {
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), long = Math.max(...xs) - Math.min(...xs), wide = Math.max(...ys) - Math.min(...ys);
    expect(long).toBeGreaterThan(8);
    expect(long).toBeLessThanOrEqual(10);
    expect(wide).toBeLessThan(long * 0.8);
  });
});
