// How Saldaea builds: Maradon under the Blight, the towns behind the Sea Wall, and the farms on their ditches.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { parts } from './parts';
import { queensLance } from './queens-lance';
import { torkumens } from './torkumens-house';
import { wall } from './maradon-wall';
import { cordamora } from './cordamora';
import { farm } from './farm';
import { COPPER, SILVER, STONE } from './stuffs';

const kit: CultureKit = { id: 'saldaean', name: 'Saldaea', people: 'saldaean', lasts: ['stone', STONE, COPPER, SILVER], parts, houses, buildings: [queensLance, torkumens, wall, cordamora, farm] };
export default kit;
