// How Far Madding builds: an island city of bankers, all gray stone and slate, with blind alleys behind its streets.
import type { CultureKit } from '../format';
import { avharinParts, onTheSquares } from './avharin';
import { bootShop } from './blue-carp-street';
import { bridge, bridgeFort, cityGate } from './bridge';
import { MARBLE, STONE } from './build';
import { barsalla, theHall } from './counsels';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { inns } from './inns';
import { stand, statue } from './market';
import { palaces } from './palaces';
import { parts } from './parts';

const kit: CultureKit = { id: 'far-madding', name: 'Far Madding', people: 'far-madding', lasts: [STONE, MARBLE, 'stone'], parts: { ...parts, ...avharinParts, ...ownParts }, houses: [...houses, ...range], buildings: [...inns, bootShop, theHall, barsalla, ...palaces, statue, stand, bridge, cityGate, bridgeFort, ...onTheSquares] };
export default kit;
