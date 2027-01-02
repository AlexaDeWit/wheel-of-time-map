// How Arafel builds. Its books tell of bells, roses, yellow brick and one great fortress, and of nobody's house from outside.
import type { CultureKit } from '../format';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { silverwall } from './silverwall';
import { cottage } from './tifans-well';
import { bellTower } from './bell-tower';
import { SILVER, STONE, YELLOW } from './stuffs';

const kit: CultureKit = { id: 'arafellin', name: 'Arafel', people: 'arafellin', lasts: ['stone', STONE, YELLOW, SILVER], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [silverwall, cottage, bellTower] };
export default kit;
