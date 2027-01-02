// What stands behind houses, for every people, and the ways a house grows. Not how anyone builds, so it has no houses.
import type { CultureKit } from '../format';
import { parts } from './parts';
import { scenes } from './scenes';

const kit: CultureKit = { id: 'yards', name: 'Yards', people: 'westlands', samples: true, borrows: true, lasts: ['stone', 'whitestone'], parts, houses: [], buildings: scenes };
export default kit;
