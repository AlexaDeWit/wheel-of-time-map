// How southern Altara builds: Ebou Dar on both banks of its river, and the white villages round it.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { chelsaine, tarasin } from './palaces';
import { greatHouses } from './great-houses';
import { bowlHouse, goldenCrown } from './rahad';
import { bridge } from './shop-bridge';
import { molHara } from './mol-hara';
import { farm } from './kins-farm';
import { gate } from './moldine-gate';
import { circuit } from './silver-circuit';
import { heaven, sun } from './race-courses';
import { inns } from './inns';
import { inn } from './wandering-woman';
import { outdoors } from './outdoors';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';

const kit: CultureKit = { id: 'altaran', name: 'Ebou Dar and Altara', people: 'altaran', lasts: ['whitestone', 'stone'], parts: { ...parts, ...outdoors, ...ownParts }, houses: [...houses, ...range], buildings: [inn, tarasin, molHara, chelsaine, ...greatHouses, bridge, bowlHouse, goldenCrown, ...inns, gate, circuit, heaven, sun, farm] };
export default kit;
