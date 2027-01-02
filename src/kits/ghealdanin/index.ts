// How Ghealdan builds: Jarra in its hills, walled Samara on the Eldar, and the goat farms between.
import type { CultureKit } from '../format';
import { farm } from './farm';
import { gate } from './gate';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { inns } from './inns';
import { palaces } from './palaces';
import { parts } from './parts';
import { prophetsHouse } from './prophets-house';

const kit: CultureKit = { id: 'ghealdanin', name: 'Ghealdan', people: 'ghealdanin', lasts: ['stone'], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [...inns, prophetsHouse, farm, gate, ...palaces] };
export default kit;
