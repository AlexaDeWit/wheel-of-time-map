// The camps round Caemlyn in the winter when Andor had no queen.
import type { CultureKit } from '../format';
import { STONE } from '../travelers/stuffs';
import { parts } from './parts';
import { buildings } from './scenes';

const kit: CultureKit = { id: 'camp-siege', name: 'The siege of Caemlyn', people: 'andoran', lasts: [STONE[0]], parts, houses: [], buildings };
export default kit;
