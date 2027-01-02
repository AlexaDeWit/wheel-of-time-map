// Animals and creatures as parts, each in a few of its poses. They belong to no people. What each can do beyond that, and the
// skeletons for a shader that moves them, is in `beasts` of list.ts. See docs/BEASTS.md.
import type { CultureKit } from '../format';
import { partsOf } from './beast';
import { beasts } from './list';

const kit: CultureKit = { id: 'beasts', name: 'Animals and creatures', people: 'westlands', lasts: [], parts: Object.assign({}, ...beasts.map(partsOf)), houses: [], buildings: [] };
export default kit;
