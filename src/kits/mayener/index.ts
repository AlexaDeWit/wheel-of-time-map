// How Mayene builds: a small, rich port of shipwrights, glassblowers and oilfishers, and the palace of the First on the rocks.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { range } from './own/range';
import { palace } from './palace';
import { parts } from './parts';
import { PINK, PLASTER, ROCK, SAND, STONE } from './stuffs';
import { works } from './works';

const kit: CultureKit = { id: 'mayener', name: 'Mayene', people: 'mayener', lasts: [STONE, ROCK, PLASTER, PINK, SAND], parts, houses: [...houses, ...range], buildings: [palace, ...works] };
export default kit;
