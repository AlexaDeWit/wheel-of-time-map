import { expect, it } from 'vitest';
import { START, at } from '../../story/when';
import { aloft, MOST } from './index';

it('sends up flying beasts only while the Seanchan hold a town', () => {
  expect([START, at('TGH', 29), at('TGH', 46), at('TGH', 48)].map((w) => aloft('falme', w))).toEqual([0, 1, 2, 0]);
  const dar = [START, at('ACoS', 38), at('ACoS', 39), at('TPoD', 7), at('WH', 16), at('CoT', 1)].map((w) => aloft('ebou-dar', w));
  expect(dar.slice(0, 2)).toEqual([0, 0]);
  for (const n of dar.slice(2)) { expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(MOST); }
  expect(aloft('caemlyn', at('CoT', 1))).toBe(0);
});
