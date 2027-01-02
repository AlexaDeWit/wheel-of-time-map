// How Saldaea builds: Maradon under the Blight, the towns behind the Sea Wall, and the farms on their ditches.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { queensLance } from './queens-lance';
import { torkumens } from './torkumens-house';
import { wall } from './maradon-wall';
import { cordamora } from './cordamora';
import { farm } from './farm';
import { hillFort } from './hill-fort';
import { avenue } from './avenue';
import { council } from './council-hall';
import { signals } from '../borderland/signal-parts';
import { signal } from './signal-tower';
import { war } from './war-parts';
import { COPPER, SILVER, STONE } from './stuffs';

const kit: CultureKit = { id: 'saldaean', name: 'Saldaea', people: 'saldaean', lasts: ['stone', STONE, COPPER, SILVER], parts: { ...parts, ...war, ...signals, ...ownParts }, houses: [...houses, ...range], buildings: [queensLance, torkumens, wall, cordamora, farm, signal, hillFort, council, avenue] };
export default kit;
