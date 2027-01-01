// How Tar Valon builds where the Ogier did not, and one place where they did: the harbor quarter, the towns at the bridges,
// Dorlan, and the farms. The Tower, the walls and the bridges are in src/landmarks/white-tower.
import type { CultureKit } from '../format';
import { cat } from './cat';
import { country } from './country';
import { freeHand, GILT, GREEN } from './free-hand';
import { granary } from './granary';
import { houses } from './houses';
import { inns } from './inns';
import { BRICK, BROWN, CAT, CREAM, GRAY, REDSTONE, WHITE } from './mats';
import { parts } from './parts';

const kit: CultureKit = { id: 'tar-valon', name: 'Tar Valon', people: 'tar-valon', lasts: [WHITE, 'stone', GRAY, BRICK, BROWN, CAT, REDSTONE, CREAM, GREEN, GILT], parts, houses, buildings: [...inns, cat, granary, ...freeHand, ...country] };
export default kit;
