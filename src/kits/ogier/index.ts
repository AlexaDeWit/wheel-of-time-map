// How the Ogier live: houses under the grass, among trees taller than any tower. They have no streets, so the kit has
// no ordinary houses to fill a street with. `ogier-house` is the one that a stedding repeats.
import type { CultureKit } from '../format';
import { greatStump, greatTreeAlone, guestHouse, ogierHouse, portalStone, stumpHall, waygate } from './alone';
import { giantStatue } from './left';
import { range } from './own/places';
import { parts } from './parts';
import { STONE } from './stuffs';
import { tsofu } from './tsofu';
import { waysIsland } from './ways';

const kit: CultureKit = { id: 'ogier', name: 'The Ogier', people: 'ogier', lasts: [STONE, 'stone'], parts, houses: [], buildings: [tsofu, ogierHouse, guestHouse, stumpHall, greatStump, greatTreeAlone, waygate, portalStone, giantStatue, waysIsland, ...range] };
export default kit;
