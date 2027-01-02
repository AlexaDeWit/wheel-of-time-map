// How Tear builds: the city, the Maule outside its wall, and the manors and farms of the plain.
import type { CultureKit } from '../format';
import { manor } from './algarins-manor';
import { waterside } from './docks';
import { great } from './great-parts';
import { houses } from './houses';
import { inns } from './inns';
import { guenna, potter, smithy } from './maule';
import { greatHouses } from './palace';
import { parts } from './parts';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { shipyards } from './shipyard';
import { boats, yardParts } from '../ships/yard';
import { DARK } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';

const kit: CultureKit = { id: 'tear', name: 'Tear', people: 'tairen', lasts: ['stone', `stone|${Biome.Snow}`, DARK, 'whitestone'], parts: { ...parts, ...ownParts, ...great, ...yardParts, ...boats('raker', 'spray', 'runner', 'tub') }, houses: [...houses, ...range], buildings: [...inns, guenna, potter, smithy, manor, ...greatHouses, ...waterside, ...shipyards] };
export default kit;
