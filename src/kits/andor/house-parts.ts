// What every ordinary house of Andor starts from.
import type { Plot, Raise } from '../format';
import { BRICK, TILE } from './mats';
import { clad, corners, type Side, type Walls } from './shell';

export const TILED = 1.55; // the dye of red tile is dark by itself

/** The sides that touch no neighbour. */
export const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
export const many = (p: Plot, each: number) => Math.max(2, Math.round(p.w / each));
export const spot = (p: Plot, n: number, i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.96;
/** One box, and a pitched roof: what the town draws here from afar. */
export function shell(b: Raise, p: Plot, roof: 'tiles' | 'slates' | 'thatch'): Walls {
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' });
  b.roof(roof, p.roof, { ...p, up: p.h, as: 'roof', shade: p.roof === TILE ? TILED : 1 }).gables(p.body, { ...p, up: p.h, as: 'roof' });
  return b.walls(p.w, p.deep);
}
/** Brick or stone on the walls that have it. White plaster is left smooth, with cut stone at its corners. */
export function skin(p: Plot, walls: Walls) {
  const free = open(p);
  if (p.body === BRICK) clad(walls, p, 'brick', BRICK, free); else if (p.body === 'stone') clad(walls, p, 'ashlar', 'stone', free);
  if (p.place === 'alone') corners(walls, p, 'whitestone', ['front']);
}
export const stack = (b: Raise, p: Plot, at: number, big: boolean) => { b.put(big ? 'chimney-stack' : 'chimney-brick', BRICK, at * p.w, p.h + p.rise * 0.66, 0, { size: [undefined, p.rise * 0.34 + (big ? 6.5 : 5.5), undefined], turn: big ? Math.PI / 2 : 0 }); };
