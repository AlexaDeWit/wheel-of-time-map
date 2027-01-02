// How Kandor builds: Canluum and Chachin, and the stone villages between them and the Blight.
import type { CultureKit } from '../format';
import { aesdaishar } from './aesdaishar';
import { gate } from './gate';
import { heeth } from './heeth-tower';
import { ringwalls } from './ringwalls';
import { signals } from '../borderland/signal-parts';
import { signal } from './signal-tower';
import { watch } from './watch-parts';
import { inChachin } from './chachin';
import { houses } from './houses';
import { inns } from './inns';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { BLUE, BRICK, CREAM, GOLD, GREEN, RED, STONE } from './stuffs';

// Walls of glazed tile stand as long as the stone under them.
const kit: CultureKit = { id: 'kandori', name: 'Kandor', people: 'kandori', lasts: ['stone', STONE, 'whitestone', BRICK, GOLD, CREAM, RED, GREEN, BLUE], parts: { ...parts, ...signals, ...watch, ...ownParts }, houses: [...houses, ...range], buildings: [...inns, ...inChachin, gate, aesdaishar, ringwalls, heeth, signal] };
export default kit;
