// The inside of the Stone of Tear, and the parts of its outside that one comes close to. Its great masses are in src/landmarks/stone-of-tear.
import { DARK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { citadel } from './citadel';
import { parts } from './parts';
import { riverGate } from './river-gate';
import { COLUMN, FLOOR, STONE } from './stuffs';

const kit: CultureKit = { id: 'stone-of-tear', name: 'The Stone of Tear', people: 'tairen', lasts: [STONE, COLUMN, FLOOR, DARK, 'road'], parts, houses: [], buildings: [citadel, riverGate] };
export default kit;
