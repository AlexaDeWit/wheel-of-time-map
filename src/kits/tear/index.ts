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
import { DARK } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';

const kit: CultureKit = { id: 'tear', name: 'Tear', people: 'tairen', lasts: ['stone', `stone|${Biome.Snow}`, DARK, 'whitestone'], parts: { ...parts, ...great }, houses, buildings: [...inns, guenna, potter, smithy, manor, ...greatHouses, ...waterside] };
export default kit;
