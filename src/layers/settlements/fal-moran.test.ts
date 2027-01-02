import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { planTown } from './plan';

const place = { id: 'fal-moran', name: 'Fal Moran', type: 'city', culture: 'shienaran', importance: 2, status: 'inhabited', region: null, pos: [0, 0] } as unknown as Place;
const town = planTown(place, { roads: [0.35, 2.9, -1.1], blocked: () => false });
const palace = town.named!.find((b) => b.id === 'royal-palace-fal-moran')!;

describe('the capital of Shienar', () => {
  it('has its palace within the inner wall', () => {
    expect(palace).toBeDefined();
    expect(Math.hypot(palace.x, palace.z)).toBeLessThan(town.radius * 0.1);
  });
  it('lets no street run straight from a gate to the palace', () => {
    const far = (s: (typeof town.streets)[number]) => s.pts.map((p) => Math.hypot(...p) / town.radius);
    const ways = town.streets.filter((s) => s.width >= 40 && Math.max(...far(s)) > 0.85 && Math.min(...far(s)) < 0.4);
    expect(ways.length).toBeGreaterThanOrEqual(4);
    for (const { pts } of ways) {
      const long = pts.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      const a = pts[0], b = pts[pts.length - 1];
      expect(long / Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(1.15);
    }
  });
  it('ends a road that has no avenue of its own at the inner wall', () => {
    const crowded = planTown(place, { roads: [0.3, 0.9, 1.5, 2.9, -1.1], blocked: () => false });
    for (const { pts, width } of crowded.streets) if (width >= 40) for (const [x, z] of pts) expect(Math.abs(x - palace.x) > 350 || Math.abs(z - palace.z) > 300).toBe(true);
  });
  it('builds no house where the palace stands', () => {
    const inside = town.homes.filter((h) => Math.abs(h.x - palace.x) < 340 && Math.abs(h.z - palace.z) < 290);
    expect(inside).toEqual([]);
  });
});

it('the keep of Fal Dara stands in the middle of its town', () => {
  const keep = planTown({ ...place, id: 'fal-dara', name: 'Fal Dara', type: 'fortress' } as Place, { roads: [0.35, 2.9, -1.1], blocked: () => false }).named!.find((b) => b.id === 'fal-dara-keep')!;
  expect(Math.hypot(keep.x, keep.z)).toBeLessThan(70);
});
