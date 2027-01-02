// How Cairhien builds: stone and straight lines within the walls, in Tremonsien and in the villages, and the timber Foregate outside.
import { DARK } from '../../layers/settlements/kits';
import type { CultureKit } from '../format';
import { foregateHouses, grapes, hall, tall } from './foregate';
import { foregate } from './foregate-parts';
import { great } from './great-parts';
import { houses } from './houses';
import { defender, eianrod, greatTree, longMan, nineRings } from './inns';
import { arilyn, barthanes, estate, library, sunPalace, toplessTower } from './palaces';
import { palaces } from './palace-parts';
import { city } from './parts';
import { ownParts } from './own/parts';
import { range } from './own/range';
import { docks, illuminators, jangai, walls } from './works';

const kit: CultureKit = {
  id: 'cairhien', name: 'Cairhien', people: 'cairhienin', lasts: ['stone', DARK],
  parts: { ...city, ...great, ...palaces, ...foregate, ...ownParts }, houses: [...houses, ...range, ...foregateHouses], 
  buildings: [sunPalace, toplessTower, barthanes, estate, arilyn, library, jangai, walls, docks, defender, greatTree, longMan, nineRings, eianrod, illuminators, grapes, hall, tall],
};
export default kit;
