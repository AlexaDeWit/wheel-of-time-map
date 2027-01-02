// How Illian builds: a city of pale stone and bright tile between canals, in a marsh by the sea.
import type { CultureKit } from '../format';
import { bridge } from './canal';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { badger, dolphin } from './inns';
import { palaces } from './palaces';
import { parts } from './parts';
import { waterfront } from './waterfront';
import { boats, yardParts } from '../ships/yard';
import { grand, grandPlaces } from './square';
import { GRAY, GREENISH, MARBLE, RED_STONE, ROSY, WHITE } from './stuffs';

const kit: CultureKit = { id: 'illianer', name: 'Illian', people: 'illianer', lasts: [WHITE, MARBLE, GRAY, ROSY, GREENISH, RED_STONE], parts: { ...parts, ...grand, ...yardParts, ...boats('squat', 'fisher'), ...ownParts }, houses: [...houses, ...range], buildings: [badger, dolphin, bridge, ...palaces, ...grandPlaces, ...waterfront] };
export default kit;
