import { expect, test } from 'vitest';
import type { Place } from '../../contracts';
import { BLUE } from '../../kits/altaran/stuffs';
import { Walkable } from './spot';
import { planTown } from './plan';

test('the Rahad stands across the river, tall and close, with its canals, bridges and named houses', () => {
  const place = { id: 'ebou-dar', name: 'Ebou Dar', type: 'city', culture: 'altaran', importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place;
  // A river half a mile wide, east of the city.
  const wet = (x: number) => x > 13_000 && x < 16_000, t = planTown(place, { roads: [], blocked: (x) => wet(x) }), over = t.homes.filter((h) => h.x > 16_000 && h.house === 'rahad-house');
  expect(over.length).toBeGreaterThan(250);
  expect(over.every((h) => h.storeys >= 5)).toBe(true);
  const houses = over.reduce((n, h) => n + h.count, 0);
  expect(houses).toBeGreaterThan(1200);
  const spans = t.parts.filter((p) => p.shape === 'altaran:span' && p.x > 16_000);
  expect(spans.length).toBeGreaterThan(20);
  // The tavern is known by its blue door.
  expect(t.details.concat(t.parts).some((p) => p.x > 16_000 && p.shape === 'altaran:door' && p.mat === BLUE)).toBe(true);
  for (const p of t.parts) expect(wet(p.x) && p.shape === 'altaran:span').toBe(false);
});

test('one can stand in the yard of the Kin’s farm, with its barns on the hill', () => {
  const place = { id: 'kins-farm', name: 'The Kin’s farm', type: 'other', culture: 'altaran', importance: 4, status: 'inhabited', pos: [0, 0] } as unknown as Place, t = planTown(place, { roads: [], blocked: () => false });
  expect(t.parts.filter((p) => p.shape.startsWith('altaran:terrace')).length).toBeGreaterThan(5);
  expect(new Walkable(t).solid(...t.stand!)).toBe(false);
});
