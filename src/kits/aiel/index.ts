// How the Aiel build: roofs of clay and stone under gardens, up the walls of a canyon; lonely stands; and Rhuidean, the
// unfinished city of the Jenn.
import type { CultureKit } from '../format';
import { bowl, speaking } from './bowl';
import { columns } from './columns';
import { climb, lian } from './holds';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { CLAY, CRYSTAL, MARBLE, RED, ROCK, SEA } from './mats';
import { parts } from './parts';
import { maidens, palace } from './rhuidean';
import { stand } from './stand';

const kit: CultureKit = { id: 'aiel', name: 'The Aiel', people: 'aiel', land: 'dry', lasts: [ROCK, CLAY, MARBLE, RED, SEA, CRYSTAL], parts: { ...parts, ...ownParts, ...bowl }, houses: [...houses, ...range], buildings: [climb, lian, stand, maidens, palace, columns, speaking] };
export default kit;
