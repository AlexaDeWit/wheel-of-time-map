// How Andor builds outside the Two Rivers: Caemlyn and its outer town, and the towns and farms along the Caemlyn Road.
import type { CultureKit } from '../format';
import { inCaemlyn } from './caemlyn';
import { country } from './country';
import { gate } from './gate';
import { houses } from './houses';
import { BRICK } from './mats';
import { palace } from './palace';
import { parts } from './parts';
import { road } from './road';

const kit: CultureKit = { id: 'andor', name: 'Andor', people: 'andoran', lasts: ['stone', 'whitestone', BRICK], parts, houses, buildings: [...inCaemlyn, ...road, ...country, gate, palace] };
export default kit;
