// How Tarabon builds: white Tanchico on its steep hills, and the board villages inland.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { plumCourt, silverBreezes } from './inns';
import { carridin, liandrin, panarch } from './palaces';
import { parts } from './parts';
import { PLASTER, STONE } from './stuffs';

const kit: CultureKit = { id: 'taraboner', name: 'Tarabon', people: 'taraboner', lasts: [PLASTER, 'stone', STONE], parts, houses, buildings: [plumCourt, silverBreezes, carridin, liandrin, panarch] };
export default kit;
