// How Shienar builds: Fal Dara, Fal Moran and the towns and towers along the Blight.
import { borderland } from '../borderland/parts';
import type { CultureKit } from '../format';
import { post, tower } from './border-tower';
import { farm, village } from './farms';
import { houses } from './houses';
import { keep } from './keep';
import { medo } from './medo';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { mine } from './parts';
import { river } from './river-parts';
import { roomParts } from './room-parts';
import { palace } from './royal-palace';
import { signals } from '../borderland/signal-parts';
import { signal } from './signal-tower';
import { gate } from './town-gate';

const kit: CultureKit = { id: 'shienar', name: 'Shienar', people: 'shienaran', lasts: ['stone'], parts: { ...borderland, ...mine, ...signals, ...river, ...ownParts, ...roomParts }, houses: [...houses, ...range], buildings: [keep, palace, gate, tower, signal, post, farm, village, medo] };
export default kit;
