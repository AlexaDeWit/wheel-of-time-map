// How Amadicia builds: plain stone villages, brick and slate towns, and lords' houses of carved wood on old stone.
import type { CultureKit } from '../format';
import { abila } from './abila';
import { fortress } from './fortress';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { inns } from './inns';
import { manors } from './manors';
import { mardecin } from './mardecin';
import { BRICK, GRAY } from './mats';
import { parts } from './parts';
import { seranda } from './seranda';
import { works } from './works';

const kit: CultureKit = { id: 'amadician', name: 'Amadicia', people: 'amadician', lasts: ['stone', 'whitestone', BRICK, GRAY], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [...inns, ...mardecin, ...abila, ...manors, ...fortress, ...works, seranda] };
export default kit;
