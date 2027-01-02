// How Altara builds away from Ebou Dar: Salidar in its forest, the stone salt town of Jurador, brick Maderin, So Habor.
import { BRICK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { goldenBarge } from './golden-barge';
import { houses } from './houses';
import { littleTower } from './little-tower';
import { fortress } from './malden';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { salidar } from './salidar';
import { saltHouse } from './salt-house';
import { saltWells } from './salt-wells';
import { GRAY, warehouses } from './warehouses';
import { whiteRing } from './white-ring';
import { works } from './works';

const kit: CultureKit = { id: 'altaran-inland', name: 'Inland Altara', people: 'altaran', lasts: ['stone', 'whitestone', BRICK, GRAY], parts: { ...parts, ...works, ...ownParts }, houses: [...houses, ...range], buildings: [littleTower, saltHouse, whiteRing, goldenBarge, saltWells, warehouses, fortress, ...salidar] };
export default kit;
