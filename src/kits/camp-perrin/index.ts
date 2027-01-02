// The camps of Perrin's army, from the Mountains of Mist to the Jehannah Road.
import type { CultureKit } from '../format';
import { STONE } from '../travelers/stuffs';
import { parts } from './parts';
import { buildings } from './scenes';

const kit: CultureKit = { id: 'camp-perrin', name: 'Perrin’s camps', people: 'two-rivers', lasts: [STONE[0]], parts, houses: [], buildings };
export default kit;
