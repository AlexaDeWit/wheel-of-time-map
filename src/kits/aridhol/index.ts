// Shadar Logoth, where the Shadow waits: the capital of Aridhol, which killed itself in the Trolloc Wars. Nobody lives
// here, so it has no ordinary houses. One palace stands as it was before. Everything else is as the story finds it.
import type { CultureKit } from '../format';
import { fallen, halfDome, roundDome, standing } from './palaces';
import { parts } from './parts';
import { arena, balconies, columnHall, gate, night, shelter, street1, waygateSquare } from './places';
import { BRICK, FLOOR, MARBLE, SHINING } from './stuffs';

const kit: CultureKit = { id: 'aridhol', name: 'Shadar Logoth', people: 'westlands', lasts: [MARBLE, BRICK, FLOOR, 'stone', SHINING], parts, houses: [], buildings: [fallen, standing, roundDome, halfDome, shelter, columnHall, gate, arena, waygateSquare, street1, night, balconies] };
export default kit;
