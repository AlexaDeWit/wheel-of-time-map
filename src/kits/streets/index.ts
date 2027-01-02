// Paving and what stands in streets, for every people. Not how anyone builds houses, so it has none.
import type { CultureKit } from '../format';
import { parts } from './parts';
import { scenes } from './scenes';

const kit: CultureKit = { id: 'streets', name: 'Streets', people: 'westlands', samples: true, lasts: ['stone', 'whitestone'], parts, houses: [], buildings: scenes };
export default kit;
