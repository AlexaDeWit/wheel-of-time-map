// How the villages of Almoth Plain build. They share a people with Toman Head, and nothing of its dark stone.
import type { CultureKit } from '../format';
import { PALE } from '../toman-head/mats';
import { houses } from './houses';
import { inn } from './inn';
import { range } from './own/range';
import { parts } from './parts';

const kit: CultureKit = { id: 'almoth-plain', name: 'Almoth Plain', people: 'toman-head', lasts: ['stone', PALE], parts, houses: [...houses, ...range], buildings: [inn] };
export default kit;
