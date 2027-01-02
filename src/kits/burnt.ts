// What a fire leaves of a building from any kit: blackened stone, chimneys that stand alone, and fallen beams. The novels show
// it so, in Emond's Field after Winternight (EotW 7), at the al'Thor farm (TSR 29) and in Sidon (TDR 33).
import { Biome } from '../contracts';
import { Use } from '../layers/settlements/basics';
import type { Mat } from '../layers/settlements/kits';
import { hashText, seeded } from '../layers/settlements/random';
import { backOf } from './backs';
import type { Placed } from './format';

export const SOOT: Mat = `stone|${Biome.Snow}`; // Woven turns the towns' DARK to wine
/** How much of its brightness a wall keeps under soot. */
export const SOOTY = 0.42;
export const isStony = (mat: string) => mat.includes('stone') || mat.startsWith('wall');
/** The boxes that hold a building up. */
const MASS = new Set(['body', 'block', 'common:box']);
const STAYS = /:(footing|steps|flight|pen|pen-wall|well|trough|quay|pedestal|basin|stone-wall)$/;
const MADE = /:(terrace|terrace-glacis|hill-corner)$/;
const OPENING = /window|door|shutter/;
const isChimney = (shape: string) => /:chimney/.test(shape);

/** `seed` decides where its beams fell. `shell` is how much of their height stone walls keep, 0 to 1, as in the towns that the Shaido
 *  burned (TFoH 20 and 31, CoT 9). At 0 they come down to somebody's waist. */
export function burnt(parts: readonly Placed[], seed = hashText(parts[0]?.shape ?? ''), shell = 0): Placed[] {
  const standing: number[] = [], out: Placed[] = [], rng = seeded(seed), between = (a: number, b: number) => a + (b - a) * rng();
  // A palace on a hill of its own burns down to the hill.
  const hill = Math.max(0, ...parts.filter((p) => MADE.test(p.shape) && p.up < 1).map((p) => p.h));
  for (const p of parts) {
    const stony = isStony(p.mat);
    if (MADE.test(p.shape)) out.push(p);
    else if (isChimney(p.shape)) out.push({ ...p, as: undefined, mat: SOOT, up: hill, h: Math.max(6, (p.up + p.h - hill) * between(0.55, 0.85)), shade: between(0.1, 0.16), seen: 0 }); // down to its hearth
    else if (shell && stony && MASS.has(p.shape) && p.up < hill + 1) {
      const high = p.h * shell;
      out.push({ ...p, shape: 'block', as: undefined, h: high, shade: p.shade * SOOTY, seen: 0 }, { shape: 'block', mat: SOOT, use: p.use, order: 0, x: p.x, z: p.z, up: p.up + high, turn: p.turn, w: Math.max(1, p.w - 3), h: 0.3, d: Math.max(1, p.d - 3), shade: 0.06, seen: 6, seed: p.seed, ...(p.foot && { foot: p.foot }) });
      standing.push(p.up + high);
    } else if (shell && OPENING.test(p.shape) && p.up + p.h < Math.max(0, ...standing)) out.push({ ...p, as: undefined, mat: SOOT, shade: 0.05 }); // black holes where the windows were
    else if (MASS.has(p.shape) && p.up < hill + 1) {
      // Stone walls stand to somebody's waist or shoulder. Wood is a heap of ash.
      const high = Math.min(p.h, stony ? between(3.5, 6) : between(1.2, 2.2)), c = Math.cos(p.turn), s = Math.sin(p.turn);
      out.push({ ...p, shape: 'block', as: undefined, mat: SOOT, h: high, shade: between(0.07, 0.12), seen: 0 });
      for (let i = 0, n = p.w * p.d < 80 ? 0 : Math.min(14, 3 + Math.round((p.w * p.d) / 260)); i < n; i++) {
        const u = between(-0.42, 0.42) * p.w, v = between(-0.42, 0.42) * p.d, long = between(0.25, 0.6) * Math.min(p.w, p.d * 1.5, 40);
        out.push({ shape: 'block', mat: SOOT, use: Use.Wall, order: 0, x: p.x + u * c - v * s, z: p.z + u * s + v * c, up: p.up + high - 0.2, turn: between(0, 3.14), w: long, h: between(0.8, 1.8), d: between(0.7, 1.1), shade: between(0.045, 0.2), seen: 6, seed: p.seed, ...(p.foot && { foot: p.foot }) });
      }
    } else if (STAYS.test(p.shape) && stony && p.up < hill + 4) { const q = { ...p, as: undefined, shade: p.shade * between(0.3, 0.6) }; out.push(q, ...backOf(q)); }
  }
  return out;
}
