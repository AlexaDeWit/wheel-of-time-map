// The stuffs of the Stone, by the names of the towns' materials, and lamps and hangings that many of its rooms share.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import type { Finish, Rooms } from '../rooms';

export { CRYSTAL, FLOOR, GILT, GOLD, IVORY, REDSTONE } from '../power/stuffs';
import { GILT, GOLD, REDSTONE } from '../power/stuffs';
/** The Stone is gray. This is the whitest stone there is, seen through so much gray. */
export const GREY = 0.54;
export const STONE: Mat = `stone|${Biome.Ice}`, IRON: Mat = `metal|${Biome.BlastedLands}`, SILVER: Mat = `metal|${Biome.Ice}`, MARBLE: Mat = 'whitestone', BLACK: Mat = DARK, CANVAS: Mat = `sail|${Biome.Ice}`, OLD: Mat = `wood|${Biome.BlastedLands}`, STRAW: Mat = `leaf|${Biome.Desert}`, RUSH: Mat = `wood|${Biome.Steppe}`;
export const Q = Math.PI / 2;
/** Which way a thing looks whose back is to that wall, in a building that faces +z. */
export const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;
/** The Stone was made with the Power, in one piece. So its walls have no joints. */
export const seamless = (shade = 0.9, size = 5): Finish => ({ mat: STONE, shade, size });
/** The pale slabs of its floors, worn by feet. */
export const worn = (size = 4, shade = 0.95): Finish => ({ mat: `stone|${Biome.Snow}`, lay: 'slabs', size, shade });

/** Rough stone underfoot, down where nobody but guards walks. */
export const rough = (shade = 0.8): Finish => ({ mat: STONE, lay: 'slabs', size: 3, shade });

/** A golden lamp on a chain from a ceiling `high` over the floor, its bowl `low` over it. */
export const hung = (r: Rooms, b: Raise, x: number, z: number, floor: number, high: number, low: number, strength = 4, big = 1.25) => {
  b.put('hall-lamp', GOLD, x, low, z, { size: [3.2 * big, high - low, 3.2 * big], turn: x * 0.7 + z }).put('hall-lamp-flames', 'glow', x, low + (1.7 * (high - low)) / 24, z, { size: [2.6 * big, 1, 2.6 * big] });
  r.light(x, floor + low + 3, z, strength); r.light(x, floor + low - 1.2, z, strength * 0.35);
};
/** A tall gilded stand with four lamps. */
export const stand = (r: Rooms, b: Raise, x: number, z: number, floor: number, strength = 1.6) => { b.put('stand-lamp', GILT, x, 0, z, { turn: x + z }).put('stand-flames', 'glow', x, 6.3, z, { turn: x + z }); r.light(x, floor + 7.4, z, strength); };
/** A tapestry, its back to a wall and its foot `up` over the floor. */
export const tapestry = (at: Raise, x: number, up: number, field: Mat, woven: Mat, wide = 9, high = 11) => at.put('tapestry-cloth', field, x, up, 0, { size: [wide, high], shade: 0.85 }).put('tapestry-cloth-woven', woven, x, up, 0, { size: [wide, high], shade: 0.9 });
/** A torch of rushes on a wall. `at` has its back to it, and `x` and `z` are where that is in the building. */
export const torch = (r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, strength = 1.3) => { b.from(x, 4.2, z, turn).put('rush-torch', RUSH, 0, 0, 0, { shade: 0.9 }).put('torch-flame', 'glow', 0, 2.75, 1.02); r.light(x - 1.9 * Math.sin(turn), floor + 7.9, z + 1.9 * Math.cos(turn), strength); };
export { REDSTONE as COLUMN };

/** Makes all gray that is of the Stone's own stuff. Call it last, as it changes what is there. */
export function greyed(b: { parts: readonly { mat: Mat; shade: number }[] }): void { for (const p of b.parts) if (p.mat === STONE) p.shade *= GREY; }
export function greyRooms(r: Rooms): void {
  greyed(r.b);
  for (const o of [...r.doors, ...r.windows, ...r.stairs]) if (o.mat === STONE) o.shade = (o.shade ?? 1) * GREY;
  for (const o of r.rooms) for (const f of [o.floor, o.walls, o.ceiling]) if (f.mat === STONE) f.shade = (f.shade ?? 1) * GREY;
}
