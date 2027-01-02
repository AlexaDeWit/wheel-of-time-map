import { expect, it } from 'vitest';
import type { World, XY } from '../../src/contracts';
import { Chart, fair, lanes, way } from './lanes';

const box = (x0: number, y0: number, x1: number, y1: number): XY[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const island = box(40, -60, 60, 60), chart = new Chart([island], -100, -150, 200, 150);

it('knows land from water, and how far off it lies', () => {
  expect(chart.clear([50, 0])).toBe(0);
  expect(chart.clear([20, 0])).toBeGreaterThan(16); expect(chart.clear([20, 0])).toBeLessThan(23);
});
it('goes round an island and keeps off it, in a fair curve', () => {
  const line = fair(chart, way(chart, [0, 0], [100, 0])!);
  expect(line[0]).toEqual([0, 0]); expect(line.at(-1)).toEqual([100, 0]);
  for (let i = 1; i < line.length; i++) for (let t = 0; t <= 1; t += 0.1) expect(chart.clear([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t])).toBeGreaterThan(2);
  const turn = (i: number) => { const a = Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]), b = Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]); return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); };
  for (let i = 1; i < line.length - 1; i++) expect(turn(i)).toBeLessThan(0.9);
});
it('finds no way out of a lake', () => {
  const shut = new Chart([box(-50, -50, 50, 50), box(-20, -20, 20, 20)], -100, -100, 100, 100);
  expect(way(shut, [0, 0], [80, 80])).toBeNull();
  expect(shut.open(shut.index([0, 0]))).toBe(false); expect(shut.open(shut.index([80, 80]))).toBe(true);
});
it('lays nothing in a world without the ports', () => expect(lanes({ places: [], lines: [] } as unknown as World)).toEqual([]));
