import { describe, expect, it } from 'vitest';
import type { XY } from '../../src/contracts';
import { broadWay, closeWay, ease, grade, thin, type Land, type Point } from './route';
import { faults } from './roads';

const flat = (step: number, ft: (x: number, y: number) => number, toll: (x: number, y: number) => number = () => 1): Land =>
  ({ step, ft: (i, j) => ft(i * step, j * step), toll: (i, j) => toll(i * step, j * step) });
const miles = (line: XY[]) => line.reduce((sum, p, n) => sum + (n ? Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1]) : 0), 0);

describe('the way of a road', () => {
  it('crosses a ridge at its lowest gap', () => {
    // 6,000 ft high along x = 10, but for a gap at y = 6.
    const ridge = (x: number, y: number) => 6000 * Math.exp(-(((x - 10) / 2) ** 2)) * (1 - 0.9 * Math.exp(-(((y - 6) / 1.5) ** 2)));
    const way = broadWay(flat(0.25, ridge), [[0, 0], [20, 0]], 10);
    expect(way.find(([x]) => x === 10)![1]).toBeGreaterThan(4.5);
    expect(way[0]).toEqual([0, 0]);
    expect(way.at(-1)).toEqual([20, 0]);
  });

  it('goes back and forth up a steep slope, in long arms', () => {
    const slope = (x: number) => 6000 * 0.35 * Math.min(2, Math.max(0, x - 1)), land = flat(0.0625, slope), { points, headings } = closeWay(land, [[0, 0], [4, 0]], 1.5);
    const steepest = Math.max(...points.slice(1).map(([x, y], n) => Math.abs(slope(x) - slope(points[n][0])) / 6000 / Math.hypot(x - points[n][0], y - points[n][1])));
    expect(steepest).toBeLessThan(0.18);
    expect(miles(points)).toBeGreaterThan(6);
    const turns = headings.slice(1).filter((d, n) => { const t = Math.abs(d - headings[n]); return Math.min(t, 16 - t) > 3; }).length;
    expect(turns).toBeGreaterThan(0);
    expect(turns).toBeLessThan(12);
  });

  it('crosses a river once, and straight', () => {
    const wet = (x: number) => (Math.abs(x - 5) < 0.3 ? 8 : 1), { points } = closeWay(flat(0.125, () => 0, wet), [[0, 0], [10, 4]], 3);
    expect(miles(points.filter(([x]) => wet(x) > 1))).toBeLessThan(0.65);
  });

  it('wears off corners and spare points but keeps the ends', () => {
    const line = ease([[0, 0], [3, 0], [3, 3]], 0.25, 3);
    expect([line[0], line.at(-1)]).toEqual([[0, 0], [3, 3]]);
    const all = line.map(([x, y], n): Point => [x, y, n === 6 ? 90 : 0]), some = thin(all, all.map(() => 0.03));
    expect(some.length).toBeLessThan(all.length / 2);
    expect(some).toContainEqual(all[6]); // too high to leave out
  });

  it('digs through a bump and fills a dip', () => {
    const line = Array.from({ length: 41 }, (_, n): XY => [n * 0.05, 0]), ft = grade(line, line.map((_, n) => (n === 20 ? 300 : 0)), 0.1);
    for (let n = 1; n < ft.length; n++) expect(Math.abs(ft[n] - ft[n - 1])).toBeLessThanOrEqual(30.001);
    expect(Math.abs(ft[20] - 150)).toBeLessThan(20);
    expect([ft[0], ft[40]]).toEqual([0, 0]);
  });

  it('notices a road that misses a town, is too long or too steep', () => {
    const given: XY[] = [[0, 0], [50, 0], [100, 0]], way: Point[] = [[0, 0, 0], [50, 0, 0], [100, 0, 0]], all = (w: Point[]) => faults('r', given, w, () => true).join();
    expect(all(way)).toBe('');
    expect(all([way[0], way[2]])).toMatch(/misses/);
    expect(all([way[0], [25, 60, 0], ...way.slice(1)])).toMatch(/times as long/);
    expect(all([way[0], [0.1, 0, 900], ...way.slice(1)])).toMatch(/too steep/);
    expect(all([[0, 0, 0], [0.1, 0.1, 0], ...way.slice(1)])).toMatch(/off its way/); // a curve out of a short bend into a long stretch
  });
});
