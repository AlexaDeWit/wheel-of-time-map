// The houses drawn should hold about the people that the books, or our own estimates, give a city.
import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import cities from '../../../world/cities.json';
import { emptied, fill, WINDOWS, MOST } from '../../core/ways';
import { paintSteps } from './paint';
import { planTown } from './plan';

// Tar Valon had 500,000 to 700,000 people before the Last Battle. Its size is in kits.ts, as it fills its island.
const TOLD = { caemlyn: ['andoran', cities.caemlyn.people], 'tear-city': ['tairen', cities['tear-city'].people], falme: ['toman-head', cities.falme.people], 'tar-valon': ['tar-valon', 600_000] } as const;
it.each(Object.entries(TOLD))('has houses enough in %s for its people', (id, [culture, people]) => {
  const place = { id, name: id, type: id === 'falme' ? 'town' : 'city', culture, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place;
  const houses = planTown(place, { roads: [0.3, 2, 4], blocked: () => false }).homes.reduce((n, h) => n + h.count, 0);
  expect(people / houses, 'people to a house').toBeGreaterThan(3.5);
  expect(people / houses, 'people to a house').toBeLessThan(8);
});

it.each([['seandar', 'seanchan'], ['chachin', 'kandori'], ['caemlyn', 'andoran'], ['tanchico', 'taraboner']])('has room in the ground for every street of %s', (id, culture) => {
  const place = { id, name: id, type: 'city', culture, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place, steps = paintSteps(planTown(place, { roads: [0.3, 2, 4], blocked: () => false }));
  let made = steps.next();
  while (!made.done) made = steps.next();
  const [near] = WINDOWS, side = (near.cell * 128) / 6000, out = emptied(near);
  for (const s = fill(out, [-side / 2, side / 2], near, [{ pos: [0, 0], reach: 5, shapes: made.value }], 21_900); !s.next().done;);
  // With a quarter to spare for the country round it.
  expect(out.n).toBeLessThan(near.room * 0.75);
  expect(out.refs).toBeLessThan(near.refs * 0.75);
  expect(out.most).toBeLessThanOrEqual(MOST);
  // From afar too: where a cell has more than it can list, its lowest ground is left out, and shows as a square.
  const far = WINDOWS[1], wide = (far.cell * 128) / 6000, seen = emptied(far);
  for (const s = fill(seen, [-wide / 2, wide / 2], far, [{ pos: [0, 0], reach: 5, shapes: made.value }], 21_900); !s.next().done;);
  expect(seen.most, 'in a far cell').toBeLessThanOrEqual(MOST);
  expect(seen.n).toBeLessThan(far.room * 0.75);
  expect(seen.refs).toBeLessThan(far.refs * 0.75);
});
