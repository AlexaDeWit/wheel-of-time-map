// Ships and boats: the kinds the Sea Folk sail, a great ship of the Seanchan, and what goes up and down the rivers and along
// the coasts. Any harbour can take them: a hull, its masts, and its sails set or rolled up. docs/KITS.md says how.
import type { CultureKit } from '../format';
import { WOODS } from './afloat';
import { harbour } from './harbour';
import { gear } from './parts';
import { sea } from './sea';
import { shore } from './shore';
import { vessels } from './vessels';

const kit: CultureKit = { id: 'ships', name: 'Ships and boats', people: 'westlands', lasts: [...WOODS, 'stone'], parts: { ...vessels, ...gear, ...harbour }, houses: [], buildings: [...sea, ...shore] };
export default kit;
