// How Arad Doman builds: Bandar Eban's square wooden houses under their banners, and a log manor in the pine hills.
import type { CultureKit } from '../format';
import { barrow } from './barrow';
import { chandler, mansion, windsFavor } from './city';
import { docks, library, lodge, palace } from './great';
import { houses } from './houses';
import { tellaen } from './logs';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';

// Wood rots, and the Domani build of little else: a ruin keeps footings and hearths.
const kit: CultureKit = { id: 'domani', name: 'Arad Doman', people: 'domani', lasts: ['stone'], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [barrow, windsFavor, chandler, tellaen, mansion, palace, library, docks, lodge] };
export default kit;
