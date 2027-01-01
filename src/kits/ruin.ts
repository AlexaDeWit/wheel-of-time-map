// What becomes of a building that nobody lives in. It works on any building from any kit, after it has been put together:
// what rots goes, what lasts breaks, and the forest comes in. The same building and seed give the same ruin.
// For a world with far fewer people than it once had, and for looking at one place at different times.
import { seeded } from '../layers/settlements/random';
import { common } from './common';
import { Raise, type CultureKit, type Placed } from './format';

/** `empty`: left a few winters ago. `fallen`: roofless, its walls coming down. `buried`: for centuries, under forest. */
export type Decay = 'empty' | 'fallen' | 'buried';
export const DECAYS: readonly Decay[] = ['empty', 'fallen', 'buried'];

/** Walls that hold a building up: the boxes. */
const MASS = new Set(['body', 'block', 'common:box']);
/** What people take with them, or the weather takes. */
const LOOSE = new Set(['bench', 'barrel', 'firewood', 'table', 'hitchrail', 'lamplight', 'cart', 'awning', 'banner']);
const isRoof = (shape: string) => shape.endsWith('-end') || shape === 'gable' || shape === 'hip';

export function ruin(kit: CultureKit, parts: readonly Placed[], state: Decay, seed = 1): Placed[] {
  const rng = seeded(seed), chance = (share: number) => rng() < share, lasts = new Set(kit.lasts), b = Raise.from(kit.id, kit.parts, common, seed), out: Placed[] = [];
  const own = (p: Placed) => p.shape.slice(p.shape.indexOf(':') + 1);
  // A bay of roof has a neighbour that ends like it: "thatch" and "thatch-end".
  const roofs = new Set(parts.filter((p) => isRoof(p.shape)).flatMap((p) => [p.shape, p.shape.replace(/-end$/, '')]));
  const dull = (p: Placed, by: number): Placed => ({ ...p, shade: p.shade * by });

  for (const p of parts) {
    const mass = MASS.has(p.shape) && p.w > 6 && p.d > 6, name = own(p), here = b.from(p.x, 0, p.z, p.turn);
    if (state === 'empty') {
      if (roofs.has(p.shape) ? chance(0.16) : LOOSE.has(name) && chance(0.8)) continue; // holes in the roof, and the yard is bare
      out.push(dull(p, 0.86));
      if (mass && p.up < 1) for (const wall of Object.values(here.walls(p.w, p.d))) if (chance(0.75)) wall.put('creeper', 'leaf', rng() * 10 - 5, 0, 0.3, { size: [11, Math.min(13, p.h), undefined], seen: 0 });
      continue;
    }
    if (name.startsWith('chimney') && lasts.has(p.mat)) { // a hearth's stack runs down to the ground and stands when all else is gone
      if (state === 'fallen' || chance(0.25)) b.put(name, p.mat, p.x, -1, p.z, { size: [p.w * 1.1, Math.min((p.up + p.h) * 0.62, 23), p.d * 1.1], turn: p.turn, seen: 0, shade: 0.85 });
      continue;
    }
    if (name === 'footing' || name === 'steps' || name === 'stone-wall') { if (chance(state === 'fallen' ? 0.95 : 0.6)) out.push(dull(p, 0.88)); continue; }
    if (!mass || p.up > 1) continue;
    const stands = lasts.has(p.mat), high = state === 'fallen' ? p.h * (stands ? 1 : 0.16) : Math.min(p.h * (stands ? 0.7 : 0.1), 16), mat = stands ? p.mat : kit.lasts[0];
    for (const [side, wide] of [['front', p.w], ['back', p.w], ['left', p.d], ['right', p.d]] as const) {
      const wall = here.walls(p.w, p.d)[side], n = Math.max(1, Math.round(wide / 8)), one = wide / n;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * one - wide / 2, h = high * (0.55 + 0.6 * rng());
        if (chance(state === 'fallen' ? 0.12 : 0.28)) { wall.put('rubble', mat, x, 0, rng() * 4 - 1, { size: [one, 1.5 + rng(), 7], seen: 0, shade: 0.9 }); continue; }
        wall.put('broken-wall', mat, x, 0, -1, { size: [one, Math.max(1.6, h), stands ? 2.4 : 1.8], seen: 0, shade: 0.9 });
        if (state === 'buried' && stands && h > 5 && chance(0.3)) { // a tree that has taken the wall
          const t = 34 + 26 * rng();
          wall.put('roots', 'trunk', x, 0, -1, { size: [11, h, 7], seen: 0, shade: 1.15 }).put('trunk', 'trunk', x, h * 0.95, -1, { size: [2.6, t * 0.5, 2.6], seen: 0 }).put('crown', 'leaf', x, h + t * 0.32, -1, { size: [t * 0.7, t * 0.62, t * 0.7], seen: 0 });
        } else if (chance(state === 'fallen' ? 0.3 : 0.6)) wall.put('creeper', 'leaf', x, 0, 0.25, { size: [one, Math.max(5.2, h), undefined], seen: 0, shade: 0.9 });
      }
    }
    // Inside: what fell in, and what grew out of it.
    const room = (p.w * p.d) / 400;
    for (let i = 0; i < room; i++) {
      const x = (rng() - 0.5) * (p.w - 9), z = (rng() - 0.5) * (p.d - 9), t = (state === 'fallen' ? 14 : 30) + 22 * rng();
      if (chance(0.5)) here.put('rubble', mat, x, 0, z, { size: [7 + 5 * rng(), 1.3 + 1.6 * rng(), 6 + 4 * rng()], turn: rng() * 6, seen: 0, shade: 0.85 });
      else if (chance(state === 'fallen' ? 0.4 : 0.8)) here.put('trunk', 'trunk', x, 0, z, { size: [t * 0.06, t * 0.5, t * 0.06], seen: 0 }).put('crown', 'leaf', x, t * 0.3, z, { size: [t * 0.66, t * 0.78, t * 0.66], seen: 0, shade: 0.9 + 0.2 * rng() });
    }
  }
  return [...out, ...b.parts];
}
