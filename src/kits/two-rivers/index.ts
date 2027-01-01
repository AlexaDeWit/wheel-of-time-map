// How the Two Rivers build: Emond's Field, Watch Hill, Deven Ride, Taren Ferry and the farms.
import { BRICK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { farm } from './al-thor-farm';
import { houses } from './houses';
import { parts } from './parts';
import { ferryInn, landing, REDSTONE } from './taren-ferry';
import { inn } from './winespring-inn';

const kit: CultureKit = { id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers', lasts: ['stone', BRICK, REDSTONE], parts, houses, buildings: [inn, farm, landing, ferryInn] };
export default kit;
