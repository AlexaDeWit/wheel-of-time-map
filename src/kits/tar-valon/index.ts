// How Tar Valon builds where the Ogier did not, and one place where they did: the harbor quarter, the towns at the bridges,
// Dorlan, and the farms. Also the bridges, their gates and the two harbors (bridge.ts, harbors.ts), which the map stands in
// settlements/shining-walls.ts. From far off src/landmarks/white-tower draws those, and it always draws the Tower.
import type { CultureKit } from '../format';
import { afloatParts, bridge, gate } from './bridge';
import { bridgeParts } from './bridge-parts';
import { cat } from './cat';
import { country } from './country';
import { freeHand, GILT, GREEN } from './free-hand';
import { granary } from './granary';
import { harborParts } from './harbor-parts';
import { harbors } from './harbors';
import { houses } from './houses';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { inns } from './inns';
import { library } from './library';
import { libraryParts } from './library-parts';
import { BRICK, BROWN, CAT, CREAM, GRAY, REDSTONE, WHITE } from './mats';
import { parts } from './parts';
import { roomParts } from './room-parts';
import { tower, towerHoled } from './tower';
import { towerParts } from './tower-parts';
import { grounds } from './grounds';
import { groundsParts } from './grounds-parts';
import { wonderParts } from './wonder-parts';
import { wonders } from './wonders';

const kit: CultureKit = { id: 'tar-valon', name: 'Tar Valon', people: 'tar-valon', lasts: [WHITE, 'stone', GRAY, BRICK, BROWN, CAT, REDSTONE, CREAM, GREEN, GILT], parts: { ...parts, ...bridgeParts, ...harborParts, ...afloatParts, ...towerParts, ...roomParts, ...libraryParts, ...groundsParts, ...wonderParts, ...ownParts }, houses: [...houses, ...range], buildings: [bridge, gate, ...harbors, ...inns, cat, granary, ...freeHand, ...country, tower, towerHoled, library, ...grounds, ...wonders] };
export default kit;
