import { expect, it } from 'vitest';
import type { World, XY } from '../../src/contracts';
import { lanes, through, type Bridge } from './doors';
import { stranded } from './roads';

const town: XY = [0, 0], village: XY = [-2.5, 2.4];
const west: Bridge = { outer: [-2.2, 2.4], inner: [-1, 1.5], town, village }, east: Bridge = { outer: [2.7, 0.7], inner: [1.4, 0.2], town, village: [3, 0.7] };

it('leads a road to the nearest bridge, and straight over it into the town', () => {
  const way = through([[-300, 250], [0, 0]], [west, east]);
  expect(way.map((s) => s.at)).toEqual([[-300, 250], village, [expect.closeTo(-2.248, 2), expect.closeTo(2.436, 2)], west.outer, west.inner, town]);
  expect(way.map((s) => !!s.over)).toEqual([false, false, true, true, true, true]);
  // And the same the other way round.
  const back = through([[0, 0], [-300, 250]], [west, east]);
  expect(back.map((s) => s.at)).toEqual(way.map((s) => s.at).reverse());
  expect(back.map((s) => !!s.over)).toEqual([false, true, true, true, true, false]);
});
it('carries a road on from the village at a bridge, and through a town on a river', () => {
  expect(through([[-300, 250], village], [west]).at(-1)).toEqual({ at: west.inner, over: true });
  expect(through([village, [-300, 250]], [west])[0].at).toEqual(west.inner);
  const span: Bridge = { outer: [-0.7, 0], inner: [-0.1, 0], town };
  expect(through([[-90, 5], [0, 0], [80, 0]], [span]).map((s) => s.at)).toEqual([[-90, 5], [expect.closeTo(-0.76, 5), 0], span.outer, span.inner, town, [80, 0]]);
  expect(through([[90, 5], [0, 0], [80, 9]], [span])).toHaveLength(3);
});
it('gives a village that no road reaches a short one to its bridge', () => {
  const places = [{ id: 'a', pos: village }, { id: 'b', pos: east.village }] as World['places'];
  expect(lanes([west, east], [[[-300, 250], village]], places).map((l) => l.id)).toEqual(['b-bridge-road']);
});
it('finds a road that runs into the sea', () => {
  const world = { meta: { xMin: -500, xMax: 500 }, places: [], regions: [], lines: [{ id: 'r', name: '', type: 'road', importance: 3, confidence: 'low', points: [[0, 0, 0, 0.01], [10, 0, 0, 0.01]] }] } as unknown as World;
  expect(stranded(world, [], () => false)).toEqual([]);
  expect(stranded(world, [], ([x]) => x > 6)).toHaveLength(1);
});
