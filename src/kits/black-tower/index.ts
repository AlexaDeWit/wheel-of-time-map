// The Black Tower, near Caemlyn: a farm that became a village, a wall, a palace, and a tower that nobody in the books sees built.
// docs/KITS.md lists when each part of it stood.
import type { CultureKit } from '../format';
import { craftTown } from './craft-town';
import { before, named } from './farm';
import { foundations, known } from './foundations';
import { finished, unfinished } from './gate';
import { dormitory, storehouse, training, tree } from './grounds';
import { houses } from './houses';
import { palace } from './palace';
import { parts } from './parts';
import { BLACK, BRICK, GRAY, MARBLE } from './stuffs';
import { barracks, cottage, gathering, logains } from './village';

const kit: CultureKit = { id: 'black-tower', name: 'The Black Tower', people: 'andoran', lasts: ['stone', BLACK, GRAY, BRICK, MARBLE], parts, houses, buildings: [before, named, barracks, logains, cottage, gathering, unfinished, finished, palace, foundations, known, storehouse, dormitory, training, tree, ...craftTown] };
export default kit;
