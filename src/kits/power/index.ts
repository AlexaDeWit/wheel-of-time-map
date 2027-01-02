// The things of the One Power that are made of crystal, glass and stranger stuff. docs/KITS.md says how to put one in a room.
import type { CultureKit } from '../format';
import { eye, eyeAfter, hand, merrilor } from './great';
import { parts } from './parts';
import { bowl, bowlAfter, chair, doorway, guardian, hanging, keys, laid, rings, sunk } from './scenes';
import { CLOUDED, CRYSTAL, FLOOR, GILT, GOLD, GRAY, IVORY, LEAF, RED_CRYSTAL, REDSTONE, ROCK, ROSE, SEA, SKY } from './stuffs';

const kit: CultureKit = { id: 'power', name: 'Things of the One Power', people: 'westlands', lasts: [CRYSTAL, RED_CRYSTAL, SKY, SEA, CLOUDED, LEAF, ROSE, IVORY, FLOOR, REDSTONE, GRAY, GOLD, GILT, ROCK], parts, houses: [], buildings: [hanging, sunk, laid, doorway, chair, rings, keys, bowl, bowlAfter, eye, eyeAfter, guardian, hand, merrilor] };
export default kit;
