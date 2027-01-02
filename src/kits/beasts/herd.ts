// Puts animals on the ground out of the kit's parts, one by one or as a herd.
import type { Raise } from '../format';
import { named, type Beast } from './beast';
import { beastOf } from './list';

/** The seed by which undyed canvas is white and not golden. */
const WHITE = 0.2;
export interface Where { pose?: string; /** Which of its coats, or chance. */ coat?: number; /** Radians. At 0 it faces +z. */ turn?: number; /** Times its size, for the young and the small. */ k?: number; y?: number; /** Leaves these off, such as `saddle`. */ bare?: readonly string[] }
export function place(b: Raise, beast: Beast | string, x: number, z: number, { pose = '', coat, turn = 0, k = 1, y = 0, bare = [] }: Where = {}): void {
  const of = typeof beast === 'string' ? beastOf(beast) : beast, [mat, shade] = of.coats[coat ?? Math.min(of.coats.length - 1, Math.floor(b.rng() ** 1.5 * of.coats.length))], tone = b.between(0.93, 1.07), at = b.from(x, y, z, turn);
  const put = (piece: string, dye: typeof mat, bright: number) => { const name = named(of, pose, piece), [w, h, d] = b.sizeOf(name); at.put(name, dye, 0, 0, 0, { size: [w * k, h * k, d * k], shade: bright }); b.parts[b.parts.length - 1].seed = WHITE; };
  put('', mat, shade * tone);
  for (const [piece, { paint }] of Object.entries(of.also ?? {})) if (!bare.includes(piece)) put(piece, paint[0], paint[1]);
}
/** So many of them round a point, none closer than `gap` feet to another, each in one of `poses`. */
export function herd(b: Raise, beast: string, many: number, [x, z]: readonly [number, number], wide: number, gap: number, poses: readonly string[], how: Omit<Where, 'pose' | 'turn'> & { /** All face about this way, if given. */ turn?: number } = {}): void {
  const taken: [number, number][] = [];
  for (let tries = 0; taken.length < many && tries < many * 40; tries++) {
    const a = b.between(0, Math.PI * 2), r = wide * Math.sqrt(b.rng()), p: [number, number] = [x + r * Math.cos(a), z + r * Math.sin(a)];
    if (taken.some(([u, v]) => Math.hypot(u - p[0], v - p[1]) < gap)) continue;
    taken.push(p); place(b, beast, p[0], p[1], { ...how, pose: b.pick(poses), turn: how.turn === undefined ? b.between(0, Math.PI * 2) : how.turn + b.between(-0.25, 0.25), k: (how.k ?? 1) * b.between(0.95, 1.05) });
  }
}
