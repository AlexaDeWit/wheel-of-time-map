// How Andor builds outside the Two Rivers: Caemlyn and its outer town, and the towns and farms along the Caemlyn Road.
import type { CultureKit } from '../format';
import { inBaerlon, northHouses } from './baerlon';
import { manor } from './bryne';
import { inCaemlyn } from './caemlyn';
import { cityInns } from './city-inns';
import { country } from './country';
import { gate } from './gate';
import { houses } from './houses';
import { origan } from './inner-gate';
import { BRICK } from './mats';
import { palace } from './palace';
import { parts } from './parts';
import { northRange, range } from './own/range';
import { road } from './road';
import { towns } from './towns';
import { waygateShop } from './waygate-shop';

const kit: CultureKit = { id: 'andor', name: 'Andor', people: 'andoran', lasts: ['stone', 'whitestone', BRICK], parts, houses: [...houses, ...range, ...northHouses, ...northRange], buildings: [...inCaemlyn, ...cityInns, ...road, ...towns, ...country, ...inBaerlon, manor, gate, origan, palace, waygateShop] };
export default kit;
