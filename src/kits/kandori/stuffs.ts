// What Kandor builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GROUND, LANE, PAVING, TILE, type Mat } from '../../layers/settlements/kits';

export { DARK, GROUND, LANE, PAVING };
/** Glazed tile, for roofs and for whole walls. Each dye needs its own brightness: see TONE. */
export const RED: Mat = TILE, GREEN: Mat = `roof|${Biome.Forest}`, BLUE: Mat = `roof|${Biome.Ocean}`, GOLD: Mat = `roof|${Biome.Beach}`, CREAM: Mat = `roof|${Biome.Snow}`;
/** Slate, and the gray stone of Canluum. The pack's own stone is warm. */
export const SLATE: Mat = `stone|${Biome.Ice}`, STONE: Mat = SLATE;
/** The stone of Canluum is this bright. */
export const GRAY = 0.62;
/** Red brick, as in Andor. */
export const BRICK: Mat = `wall|${Biome.Rock}`;
export const TONE: Partial<Record<Mat, number>> = { [RED]: 1.5, [GREEN]: 1.6, [BLUE]: 1.45, [GOLD]: 1.05, [CREAM]: 0.95, [SLATE]: 0.36, [BRICK]: 1 };
export const tone = (m: Mat) => TONE[m] ?? 1;
/** Paint. */
export const YELLOW: Mat = `wall|${Biome.Beach}`, LEAFY: Mat = `wall|${Biome.Grassland}`, ROSE: Mat = `wall|${Biome.Rock}`, SEA: Mat = `wall|${Biome.Shallows}`, BROWN: Mat = `wall|${Biome.Hills}`, WHITE: Mat = `wall|${Biome.Snow}`;
/** The pack's metal is gold. */
export const STEEL: Mat = `metal|${Biome.Ice}`;
/** Cloth. */
export const LINEN: Mat = `sail|${Biome.Snow}`, SCARLET: Mat = `sail|${Biome.Rock}`, SKY: Mat = `sail|${Biome.Shallows}`, SUN: Mat = `sail|${Biome.Beach}`;
