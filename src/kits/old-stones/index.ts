// The ruins and strange survivals that stand alone along the roads, from any Age. Nobody lives in them.
import type { CultureKit } from '../format';
import { parts } from './parts';
import { arch, hillFort, leaning, londaren, manor, merrilor, mist } from './ruins';
import { arm, columns, giant, head, kings, queen, woman } from './statues';
import { BARE, GLAZED, GOLD, STEEL, STONE } from './stuffs';
import { end, fallen, ghenjei, grassland, manetheren, spire, steps, waste } from './survivals';

const kit: CultureKit = { id: 'old-stones', name: 'Older ruins and strange stones', people: 'westlands', lasts: [STONE, BARE, GLAZED, GOLD, STEEL, 'stone', 'whitestone'], parts, houses: [], buildings: [ghenjei, steps, fallen, end, grassland, waste, manetheren, spire, hillFort, leaning, manor, merrilor, arch, londaren, mist, kings, giant, queen, columns, head, arm, woman] };
export default kit;
