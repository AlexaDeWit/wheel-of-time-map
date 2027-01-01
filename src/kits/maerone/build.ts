// What Maerone's houses and inns share. The walls and windows are put up by Andor's helpers.
import { THATCH, type Mat } from '../../layers/settlements/kits';
import { BRICK, SLATE, SLATED, TILE } from '../andor/mats';
import type { Say } from '../format';

export const SHINGLE: Mat = 'wood', ROOFS = [SHINGLE, THATCH, SLATE, TILE] as const;
type Cover = 'shakes' | 'thatch' | 'slates' | 'tiles';
export const coverOf = (roof: Mat): readonly [Cover, number] => (roof === SHINGLE ? ['shakes', 1.5] : roof === THATCH ? ['thatch', 1] : roof === SLATE ? ['slates', SLATED] : ['tiles', 1.55]);
export const skinOf = (body: Mat): 'brick' | 'ashlar' => (body === BRICK ? 'brick' : 'ashlar');
export const LOC = [{ book: 'LoC', ch: 5 }];
export const TOWN: Say = { what: 'Maerone has no wall, and is a village that grew large on trade. Most houses are of brick or stone and have one storey, and nothing but an inn has three. All sorts of roofs stand side by side: slate, tile, thatch and wooden shingles.', basis: 'book', src: LOC };
