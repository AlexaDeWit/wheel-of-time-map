// How southern Altara builds: Ebou Dar on both banks of its river, and the white villages round it.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { chelsaine, tarasin } from './palaces';
import { bowlHouse, goldenCrown } from './rahad';
import { bridge } from './shop-bridge';
import { inn } from './wandering-woman';
import { parts } from './parts';

const kit: CultureKit = { id: 'altaran', name: 'Ebou Dar and Altara', people: 'altaran', lasts: ['whitestone', 'stone'], parts, houses, buildings: [inn, tarasin, chelsaine, bridge, bowlHouse, goldenCrown] };
export default kit;
