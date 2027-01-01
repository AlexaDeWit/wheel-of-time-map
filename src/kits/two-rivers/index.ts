// How the Two Rivers build: Emond's Field, Watch Hill, Deven Ride, Taren Ferry and the farms.
import { BRICK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { farm } from './al-thor-farm';
import { houses } from './houses';
import { archers, goose, whiteBoar } from './inns';
import { manor, sickhouse } from './manor';
import { parts } from './parts';
import { footbridge, forge, mill, stoneBridge, wagonBridge } from './village';
import { inn } from './winespring-inn';

const kit: CultureKit = { id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers', lasts: ['stone', BRICK], parts, houses, buildings: [inn, farm, forge, mill, wagonBridge, footbridge, stoneBridge, whiteBoar, goose, archers, manor, sickhouse] };
export default kit;
