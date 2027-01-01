// How Shienar builds: Fal Dara, Fal Moran and the towns and towers along the Blight.
import { borderland } from '../borderland/parts';
import type { CultureKit } from '../format';
import { post, tower } from './border-tower';
import { farm, village } from './farms';
import { houses } from './houses';
import { keep } from './keep';
import { mine } from './parts';
import { gate } from './town-gate';

const kit: CultureKit = { id: 'shienar', name: 'Shienar', people: 'shienaran', lasts: ['stone'], parts: { ...borderland, ...mine }, houses, buildings: [keep, gate, tower, post, farm, village] };
export default kit;
