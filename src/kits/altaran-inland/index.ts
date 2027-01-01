// How Altara builds away from Ebou Dar: Salidar in its forest, the stone salt town of Jurador, brick Maderin, So Habor.
import { BRICK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { goldenBarge } from './golden-barge';
import { houses } from './houses';
import { littleTower } from './little-tower';
import { parts } from './parts';
import { saltHouse } from './salt-house';
import { whiteRing } from './white-ring';

const kit: CultureKit = { id: 'altaran-inland', name: 'Inland Altara', people: 'altaran', lasts: ['stone', 'whitestone', BRICK], parts, houses, buildings: [littleTower, saltHouse, whiteRing, goldenBarge] };
export default kit;
