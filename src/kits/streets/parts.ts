// All the parts of a street: paving, its edges, what is sold, what stands about, and things borrowed from other peoples' kits.
import { borderland } from '../borderland/parts';
import type { Forms } from '../format';
import { still } from '../beasts/still';
import { beasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { parts as house } from '../two-rivers/parts';
import { villageParts } from '../two-rivers/village-parts';
import { furniture } from './furniture';
import { edges, paving } from './paving';
import { stalls } from './stalls';
import { water } from './water';

const lent = (from: Forms, of: string): Forms => Object.fromEntries(Object.entries(from).map(([n, f]) => [n, { ...f, of }]));
const pick = (from: Forms, ...names: string[]): Forms => Object.fromEntries(names.map((n) => { if (!from[n]) throw new Error(`No part "${n}" to borrow`); return [n, from[n]]; }));
export const parts: Forms = {
  ...paving, ...edges, ...stalls, ...furniture, ...water,
  'beast-sheep': still('sheep', [4.2, 3.2, 1.6]), 'beast-goat': still('goat', [4.2, 3.4, 1.3]), 'beast-pig': still('pig', [4.2, 2.4, 1.5]),
  ...pick(villageParts, 'cart', 'cart-wheel'), ...pick(camp, 'crates', 'casks', 'hay', 'sacks'), ...pick(beasts, 'beast-horse'), ...pick(borderland, 'lamp-post'), ...pick(house, 'door', 'window-small'), ...lent(pick(villageParts, 'grave', 'headpiece'), 'two-rivers'),
};
