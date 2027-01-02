// How Tarabon builds: white Tanchico on its steep hills, and the board villages inland.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { plumCourt, silverBreezes } from './inns';
import { carridin, liandrin, panarch } from './palaces';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { circle, fort } from './rounds';
import { PLASTER, STONE } from './stuffs';

const kit: CultureKit = { id: 'taraboner', name: 'Tarabon', people: 'taraboner', lasts: [PLASTER, 'stone', STONE], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [plumCourt, silverBreezes, carridin, liandrin, panarch, circle, fort] };
export default kit;
