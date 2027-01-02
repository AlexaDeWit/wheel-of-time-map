import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { wintry } from '../core/season';
import { winterOn } from './seasons';
import { at, START } from './when';

const share = (id: string) => wintry((places as unknown as { id: string; pos: [number, number] }[]).find((p) => p.id === id)!.pos);

it('opens in winter, and spring breaks at the end of the first book', () => {
  expect(winterOn(START)).toBe(1);
  expect(winterOn(at('EotW', 52))).toBe(1);
  expect(winterOn(at('EotW', 53))).toBe(0);
  expect(winterOn(at('AMoL', 49))).toBe(0);
});
it('lies where the first book shows it, is milder in the south and leaves unknown lands alone', () => {
  for (const id of ['emonds-field', 'baerlon', 'caemlyn', 'fal-dara']) expect(share(id), id).toBeGreaterThan(0.99);
  expect(share('tear-city')).toBeLessThan(0.3);
  expect(share('illian-city')).toBe(0);
  for (const id of ['rhuidean', 'seandar']) expect(share(id), id).toBeLessThan(0.3);
});
