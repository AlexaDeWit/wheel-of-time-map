// How Murandy builds: Lugard behind its broken walls, and the stone towns of the hills.
import type { CultureKit } from '../format';
import { inTheHills } from './hills';
import { houses } from './houses';
import { inLugard } from './lugard';
import { gateParts, moreOfMurandy } from './more';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { STONE } from './stuffs';

const kit: CultureKit = { id: 'murandian', name: 'Murandy', people: 'murandian', lasts: [STONE, 'stone', 'whitestone'], parts: { ...parts, ...gateParts, ...ownParts }, houses: [...houses, ...range], buildings: [...inLugard, ...inTheHills, ...moreOfMurandy] };
export default kit;
