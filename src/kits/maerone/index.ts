// How Maerone builds: a river town on Cairhien's bank of the Erinin that belongs to no nation, full of Cairhienin and Andorans.
import type { CultureKit } from '../format';
import { BRICK } from '../andor/mats';
import { houses } from './houses';
import { inns } from './inns';
import { parts } from './parts';

const kit: CultureKit = { id: 'maerone', name: 'Maerone', people: 'cairhienin', lasts: ['stone', 'whitestone', BRICK], parts, houses, buildings: inns };
export default kit;
