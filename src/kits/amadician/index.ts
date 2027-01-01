// How Amadicia builds: plain stone villages, brick and slate towns, and lords' houses of carved wood on old stone.
import type { CultureKit } from '../format';
import { abila } from './abila';
import { houses } from './houses';
import { inns } from './inns';
import { manors } from './manors';
import { mardecin } from './mardecin';
import { BRICK } from './mats';
import { parts } from './parts';

const kit: CultureKit = { id: 'amadician', name: 'Amadicia', people: 'amadician', lasts: ['stone', 'whitestone', BRICK], parts, houses, buildings: [...inns, ...mardecin, ...abila, ...manors] };
export default kit;
