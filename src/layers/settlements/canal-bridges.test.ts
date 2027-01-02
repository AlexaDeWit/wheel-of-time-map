import { expect, test } from 'vitest';
import type { Place } from '../../contracts';
import { Way } from '../../core/ways';
import type { P2 } from './basics';
import { canalBridges, decksOf, knit, offBridges, SPAN } from './canal-bridges';
import { planTown } from './plan';
import { walkOf } from './spot';

const all = (ways: ReturnType<typeof way>[]) => { for (const _ of knit(ways, () => true)); return canalBridges(ways.filter((w) => w.canal), ways.filter((w) => !w.canal)); };
const way = (width: number, canal: boolean, ...pts: P2[]) => ({ pts, width, canal }), water = (...pts: P2[]) => way(60, true, ...pts), lane = (width: number, ...pts: P2[]) => way(width, false, ...pts);

test('a street over a canal gets a bridge', () => {
  const [over, ...more] = all([water([-1000, 0], [1000, 0]), lane(20, [-500, -300], [-500, 300])]);
  expect(over).toMatchObject({ x: -500, z: 0, width: 20, water: 60 });
  expect(Math.abs(Math.sin(over.turn))).toBeCloseTo(1);
  expect(more).toEqual([]);
});
test('two lanes that end nearly across from each other meet on one', () => {
  const ways = [water([-1000, 0], [1000, 0]), lane(18, [300, -300], [300, -10]), lane(14, [360, 20], [360, 300])], [one, ...more] = all(ways);
  expect(one).toMatchObject({ x: 330 });
  expect(Math.abs(Math.sin(one.turn))).toBeCloseTo(1); // straight over, whatever the lanes do
  expect(ways[1].pts.at(-1)).toEqual([330, 56]);
  expect(ways[2].pts[0]).toEqual([330, 56]); // nothing of it is left on the water
  expect(more).toEqual([]);
});
test('a lane goes on over the water to the next street, but never into another canal', () => {
  const next = lane(26, [-1000, 250], [1000, 250]), ways = [water([-1000, 0], [1000, 0]), lane(18, [0, -300], [0, 0]), next];
  expect(all(ways)).toHaveLength(1);
  expect(ways[1].pts.at(-1)).toEqual([0, 250]);
  expect(all([water([-1000, 0], [1000, 0]), water([-1000, 90], [1000, 90]), lane(18, [0, -300], [0, 0]), next])).toEqual([]);
});
test('a lane between two canals gets a bridge at both ends', () => {
  const ways = [water([-1000, 0], [1000, 0]), water([-1000, 600], [1000, 600]), lane(18, [0, 10], [0, 590]), lane(18, [0, -400], [0, -5]), lane(18, [0, 605], [0, 1000])];
  expect(all(ways).map((b) => b.z).sort((a, b) => a - b)).toEqual([0, 600]);
});
test('a lane with no way over stops at the water’s edge', () => {
  const ways = [water([-1000, 0], [1000, 0]), lane(18, [0, -900], [0, 0])];
  expect(all(ways)).toEqual([]);
  expect(ways[1].pts.at(-1)).toEqual([0, -39]);
});
test('no paving is laid under a bridge', () => {
  expect(offBridges([[0, 0], [1000, 0]], [{ x: 400, z: 0, turn: 0, w: 100, d: 20 }, { x: 700, z: 0, turn: Math.PI / 2, w: 100, d: 20 }])).toEqual([[[0, 0], [362, 0]], [[438, 0], [1000, 0]]]);
});
test('a canal runs on under a street into the next canal', () => {
  const ways = [water([0, 0], [0, 400]), water([-1000, 600], [1000, 600]), lane(26, [-1000, 500], [1000, 500])];
  expect(all(ways)).toMatchObject([{ x: 0, z: 500 }]);
  expect(ways[0].pts.at(-1)).toEqual([0, 600]);
});
test('Illian has many, with one gray and by the port, and whoever goes over one goes up', () => {
  const place = { id: 'illian-city', name: 'Illian', type: 'city', culture: 'illianer', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place;
  const t = planTown(place, { roads: [0.4, 1.6, 3], blocked: (_, z) => z > 9000, shore: { angle: Math.PI / 2, far: 9000 } as never }), spans = t.parts.filter((p) => p.shape === SPAN), gray = spans.filter((p) => p.mat === 'stone');
  expect(spans.length).toBeGreaterThan(60);
  expect(gray.length).toBeGreaterThan(0);
  for (const p of gray) expect(Math.hypot(p.x - gray[0].x, p.z - gray[0].z)).toBeLessThan(40); // side by side, where the street is wide
  const [b] = spans, over = decksOf(walkOf(t).spans!);
  expect(over(b.x, b.z)!.up).toBeGreaterThan(5);
  expect(over(b.x + 0.49 * b.w * Math.cos(b.turn), b.z + 0.49 * b.w * Math.sin(b.turn))!.up).toBeLessThan(0.5);
  // No house on a bridge, and water under each.
  for (const p of spans) { expect(t.homes.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 20)).toBe(false); expect(t.lanes.some((l) => l.way === Way.Water && l.over && Math.abs(l.pts[0][0] + l.pts[1][0] - 2 * p.x) < 60)).toBe(true); }
});
test('no house stands on the road out of Illian', () => {
  const place = { id: 'illian-city', name: 'Illian', type: 'city', culture: 'illianer', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, out = Array.from({ length: 76 }, (_, i): P2 => [0, -i * 200]);
  const t = planTown(place, { roads: [-Math.PI / 2], arms: [{ heading: -Math.PI / 2, pts: out }], blocked: () => false });
  expect(t.homes.filter((h) => Math.abs(h.x) < 20 && h.z < -2000)).toEqual([]);
});
