// How Amadicia builds: plain stone villages, brick and slate towns, and lords' houses of carved wood on old stone.
import type { CultureKit } from '../format';
import { abila } from './abila';
import { fortress } from './fortress';
import { houses } from './houses';
import { inns } from './inns';
import { manors } from './manors';
import { mardecin } from './mardecin';
import { BRICK, GRAY } from './mats';
import { parts } from './parts';

const kit: CultureKit = { id: 'amadician', name: 'Amadicia', people: 'amadician', lasts: ['stone', 'whitestone', BRICK, GRAY], parts, houses, buildings: [...inns, ...mardecin, ...abila, ...manors, ...fortress] };
export default kit;
