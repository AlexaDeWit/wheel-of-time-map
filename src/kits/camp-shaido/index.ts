// The Shaido's camp round Malden, and the town's water.
import type { CultureKit } from '../format';
import { STONE } from '../travelers/stuffs';
import { parts } from './parts';
import { buildings } from './scenes';

const kit: CultureKit = { id: 'camp-shaido', name: 'The Shaido at Malden', people: 'aiel', lasts: [STONE[0]], parts, houses: [], buildings };
export default kit;
