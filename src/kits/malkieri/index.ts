// How Malkier built, before the Blight took it: the Seven Towers, a Borderfort, the Crowning Stone and houses by the lakes.
import type { CultureKit } from '../format';
import { fort } from './borderfort';
import { crowning } from './crowning-hall';
import { houses } from './houses';
import { parts } from './parts';
import { broken, tower } from './seven-towers';
import { STONE } from './stuffs';

const kit: CultureKit = { id: 'malkieri', name: 'Malkier', people: 'malkieri', land: 'blight', lasts: ['stone', STONE], parts, houses, buildings: [tower, broken, crowning, fort] };
export default kit;
