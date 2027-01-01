// What Seanchan builds of, by the names of the towns' materials, each with the brightness at which its dye comes out well.
import { Biome } from '../../contracts';
import { TILE, type Mat } from '../../layers/settlements/kits';

const SEA: Mat = `roof|${Biome.Shallows}`, JADE: Mat = `roof|${Biome.Forest}`;
export type Paint = readonly [mat: Mat, shade: number];
/** Smooth white plaster and dressed white stone. */
export const WHITE: Paint = ['whitestone', 1], STONE: Paint = [`stone|${Biome.Snow}`, 0.9], GRAY: Paint = [`stone|${Biome.Ice}`, 0.55], PAVING: Paint = [`stone|${Biome.Snow}`, 0.72];
/** Lacquer. */
export const RED: Paint = ['roof', 1.15], BLACK: Paint = [`roof|${Biome.BlastedLands}`, 0.42], GREEN: Paint = [`roof|${Biome.Jungle}`, 1.05], BLUE: Paint = [`roof|${Biome.Ocean}`, 1.5];
/** Bare wood, pale and dark. */
export const PALE: Paint = [`wood|${Biome.City}`, 1.2], OAK: Paint = [`wood|${Biome.Rock}`, 0.8];
export const GOLD: Paint = ['metal', 1.1], SILVER: Paint = [`metal|${Biome.Ice}`, 1.25], CRYSTAL: Paint = [`metal|${Biome.Ice}`, 1.6];
/** Paper, silk and paint on screens. */
export const PAPER: Paint = [`sail|${Biome.Beach}`, 1], SILK: Paint = [`sail|${Biome.Ice}`, 0.9], ROSE: Paint = [`sail|${Biome.Rock}`, 1.5], INDIGO: Paint = [`sail|${Biome.Ocean}`, 1.1], GILT: Paint = [`sail|${Biome.Beach}`, 1.1];
/** The lanterns that the army carries burn with a steady blue light. */
export const BLUE_GLOW: Mat = `glow|${Biome.Ocean}`;
/** Plates of roof. */
export const ROOFS: Record<string, number> = { [SEA]: 1.65, [JADE]: 1.9, [TILE]: 1.35, [BLUE[0]]: 1.5, [BLACK[0]]: 0.5 };
export const TEAL_ROOF: Mat = SEA, GREEN_ROOF: Mat = JADE, RED_ROOF: Mat = TILE, BLUE_ROOF: Mat = BLUE[0];
export const sheen = (mat: Mat) => ROOFS[mat] ?? 1;
