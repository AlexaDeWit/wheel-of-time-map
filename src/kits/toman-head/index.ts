// How Toman Head builds: Falme, from its harbour to the top of the town, and the flat-roofed hill villages inland.
import type { CultureKit } from '../format';
import { docks, merchants, towers } from './harbour';
import { houses } from './houses';
import { PALE, STONE } from './mats';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { parts } from './parts';
import { damane, turak } from './seanchan';
import { hornRoom } from './rooms';
import { inn } from './three-plum-blossoms';
import { villageInn } from './village-inn';

const kit: CultureKit = { id: 'toman-head', name: 'Toman Head', people: 'toman-head', lasts: [STONE, PALE], parts: { ...parts, ...ownParts }, houses: [...houses, ...range], buildings: [inn, villageInn, turak, hornRoom, damane, towers, docks, merchants] };
export default kit;
