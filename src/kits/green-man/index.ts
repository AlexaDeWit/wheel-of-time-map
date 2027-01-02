// The garden round the Eye of the World, the one place in the Blight where anything is well.
import type { CultureKit } from '../format';
import { parts } from './parts';
import { garden, greatOak } from './scenes';
import { CHAR, CRAG, ROCK, WHITE } from './stuffs';

const kit: CultureKit = { id: 'green-man', name: 'The Green Man’s garden', people: 'westlands', lasts: [WHITE, ROCK, CRAG, CHAR], parts, houses: [], buildings: [garden, greatOak] };
export default kit;
