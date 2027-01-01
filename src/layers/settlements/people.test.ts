// The houses drawn should hold about the people that the books, or our own estimates, give a city.
import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import cities from '../../../world/cities.json';
import { planTown } from './plan';

// Tar Valon had 500,000 to 700,000 people before the Last Battle. Its size is in kits.ts, as it fills its island.
const TOLD = { caemlyn: ['andoran', cities.caemlyn.people], 'tear-city': ['tairen', cities['tear-city'].people], falme: ['toman-head', cities.falme.people], 'tar-valon': ['tar-valon', 600_000] } as const;
it.each(Object.entries(TOLD))('has houses enough in %s for its people', (id, [culture, people]) => {
  const place = { id, name: id, type: id === 'falme' ? 'town' : 'city', culture, importance: 1, status: 'inhabited', pos: [0, 0] } as unknown as Place;
  const houses = planTown(place, { roads: [0.3, 2, 4], blocked: () => false }).homes.reduce((n, h) => n + h.count, 0);
  expect(people / houses, 'people to a house').toBeGreaterThan(3.5);
  expect(people / houses, 'people to a house').toBeLessThan(8);
}, 60_000);
