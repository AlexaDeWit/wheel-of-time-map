// How the Two Rivers build: Emond's Field, Watch Hill, Deven Ride, Taren Ferry and the farms.
import { BRICK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { farm } from './al-thor-farm';
import { burntWagon, peddlersWagon, rugLine, springPole } from './bel-tine';
import { alSeenFarm, aybaraFarm, aybaraGraves } from './farms';
import { foundation } from './foundation';
import { houses } from './houses';
import { archers, goose, whiteBoar } from './inns';
import { manor, sickhouse } from './manor';
import { range } from './own/range';
import { parts } from './parts';
import { catapult, foundry, frameHouse, nameStone, roadBlock, stakes, townHouses, wallWorks, wolfPole } from './town';
import { ferryInn, landing, REDSTONE } from './taren-ferry';
import { footbridge, forge, mill, stoneBridge, wagonBridge } from './village';
import { inn } from './winespring-inn';

const kit: CultureKit = {
  id: 'two-rivers', name: 'The Two Rivers', people: 'two-rivers', lasts: ['stone', BRICK, REDSTONE], parts, houses: [...houses, ...range, ...townHouses],
  buildings: [inn, foundation, farm, forge, mill, wagonBridge, footbridge, stoneBridge, archers, manor, sickhouse, whiteBoar, goose, landing, ferryInn, stakes, catapult, roadBlock, wolfPole, nameStone, frameHouse, foundry, wallWorks, aybaraFarm, aybaraGraves, alSeenFarm, springPole, peddlersWagon, burntWagon, rugLine],
};
export default kit;
