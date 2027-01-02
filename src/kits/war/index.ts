// What battles leave on the land, for every field of battle in the books to share. Dumai's Wells and Merrilor so far.
import type { CultureKit } from '../format';
import { OAK, STONE } from '../travelers/stuffs';
import { hall, post, wall } from './merrilor';
import { CHAR, parts } from './parts';
import { hill, ring } from './scenes';
import { whitecloaks } from './whitecloaks';

const kit: CultureKit = { id: 'war', name: 'Fields of battle', people: 'westlands', lasts: [STONE, OAK, CHAR].map(([mat]) => mat), parts, houses: [], buildings: [ring, hill, whitecloaks, hall, wall, post] };
export default kit;
