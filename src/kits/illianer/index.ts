// How Illian builds: a city of pale stone and bright tile between canals, in a marsh by the sea.
import type { CultureKit } from '../format';
import { bridge } from './canal';
import { houses } from './houses';
import { badger, dolphin } from './inns';
import { palaces } from './palaces';
import { parts } from './parts';
import { GRAY, GREENISH, MARBLE, RED_STONE, ROSY, WHITE } from './stuffs';

const kit: CultureKit = { id: 'illianer', name: 'Illian', people: 'illianer', lasts: [WHITE, MARBLE, GRAY, ROSY, GREENISH, RED_STONE], parts, houses, buildings: [badger, dolphin, bridge, ...palaces] };
export default kit;
