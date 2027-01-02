// The winter that won't let go (EotW 1 to 52): brown dead grass, bare fields, leafless trees and the last snow in deep shade.
// The same grounds and plants as in palette.ts. What isn't here keeps its dyes, as evergreens do.
import { Biome, type StylePack } from '../../contracts';
import { crops, ground } from './palette';

export const coldGround: typeof ground = {
  ...ground,
  [Biome.Grassland]: ['#988055', '#7d6948'], [Biome.Farmland]: ['#988055', '#7d6948'], [Biome.Forest]: ['#605a42', '#47493a'],
  [Biome.Swamp]: ['#70654a', '#4f4b41'], [Biome.Hills]: ['#92794e', '#756345'], [Biome.Steppe]: ['#b3965c', '#967d4c'],
};
/** Turned earth and old stubble. */
export const coldCrops: typeof crops = {
  ...crops,
  wheat: ['#94714e', '#7c5b42'], barley: ['#9c7e56', '#84664a'], oats: ['#8f6c4c', '#785840'], roots: ['#856247', '#6d4f3c'], tabac: ['#866045', '#6f4d3a'], peppers: ['#86604a', '#704e3d'], flax: ['#8e6d50', '#775843'],
  hay: ['#a38d58', '#8d784b'], pasture: ['#958050', '#7e6b46'], orchard: ['#8d7952', '#776648'], vines: ['#86684c', '#715542'],
};
export const coldBetween = { balk: '#968150', hedge: '#5d5139' } as const;
/** Twigs, where there were leaves, and what is left of the grass. */
export const winter: NonNullable<StylePack['winter']> = {
  oak: ['#85705a', '#786450', '#644d3e'], 'ancient-oak': ['#85705a', '#85705a', '#6b5241'], ash: ['#8f7f6a', '#82715d', '#7e6f5d'], paperbark: ['#a38a76', '#957a6a', '#f5e8cc'],
  sourgum: ['#7a6250', '#866a52', '#5a4439'], willow: ['#a8945a', '#96824f', '#634f40'], fruit: ['#7f6a5a', '#736050', '#634c3d'], scrub: ['#8d7850', '#98804f', '#624c3e'],
  grass: ['#a08a56', '#8d784b', '#b39b63'], tallgrass: ['#b3985d', '#a58b55', '#c4aa6d'], flowers: ['#9a8552', '#88744a', '#a8915c'], fern: ['#8c6842', '#78623e', '#5a4a34'],
  bramble: ['#6c5042', '#615542', '#5c3038'], bush: ['#715e4a', '#7c6852', '#5a4439'], reeds: ['#b09a63', '#a08b59', '#7a5230'], vine: ['#7c624a', '#705844', '#6b4a34'],
  hedge: ['#6c5c44', '#75664c', '#5a4439'],
};
/** Snow, autumn leaves and evergreens that a drought has scorched (LoC 38, TPoD 7), as plants wear them. */
export const weather: NonNullable<StylePack['weather']> = { snow: '#eceef0', gold: '#d9a03c', rust: '#b4532f', sere: '#a08a52', rain: '#c3ccd8' };
/** The same for the land. `parched` is what the heat does to every dye: a multiplier. Mud along a shrunken river is black and yellow (TFoH 49). */
export const land = { snow: ['#f0f0ee', '#c8cfdf'], ice: ['#c9d6dc', '#a9bccb'], mud: ['#8d7350', '#463a34'], parched: '#fff0c8' } as const;
/** The sky under unbroken cloud, from the horizon up, and what its light does to every dye (TGS, ToM and AMoL). */
export const overcast = { sheets: ['#a79d96', '#8d868a', '#9a9294', '#787380', '#89828b', '#67636f'], light: '#c3bfca' } as const;
