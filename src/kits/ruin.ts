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
const LOOSE = new Set(['bench', 'barrel', 'firewood', 'table', 'hitchrail', 'lamplight', 'cart', 'awning', 'banner', 'laundry', 'flag', 'jar']);
/** Animals and fires: none of them outlasts the people. A kit names its animals beast-something. */
const GONE = /^(beast-|embers$)/;
/** Solid things on the ground, or arches, that outlast the walls round them. */
const KEPT = new Set(['footing', 'steps', 'flight', 'span', 'quay', 'landing', 'pedestal', 'basin']);
/** Where a piece of wall still stands, for what hung on it. */
interface Standing { x: number; z: number; reach: number; top: number }
/** Walls higher than this come down as masonry does: in long slopes and breaches, not stone by stone. */
const TALL = 24;
function fall(here: Raise, p: Placed, high: number, rng: () => number, state: Decay, standing: Standing[]) {
  const a = rng() * 6, b = rng() * 6, c = rng() * 6, thin = Math.max(p.w, p.d) > 2.5 * Math.min(p.w, p.d); // a town's wall is solid, a tower is hollow
  const top = (x: number, z: number) => high * Math.min(1, Math.max(0.16, 0.66 + 0.3 * Math.sin(x * 0.041 + a) * Math.cos(z * 0.05 + b) + 0.2 * Math.sin(x * 0.11 + z * 0.13 + c)));
  for (const [side, wide, deep, sx, sz] of [['front', p.w, p.d, 1, 0], ['back', p.w, p.d, -1, 0], ['left', p.d, p.w, 0, 1], ['right', p.d, p.w, 0, -1]] as const) {
    if (thin && wide < deep) continue;
    const wall = here.walls(p.w, p.d)[side], n = Math.max(1, Math.round(wide / 9.5)), one = wide / n, t = thin ? deep / 2 : 3.4;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * one - wide / 2, h = Math.max(7, top(p.x + sx * x + (sz ? -sz * p.w / 2 : 0), p.z + sz * x + (sx ? sx * p.d / 2 : 0)) + 3 * (rng() - 0.5));
      if (h > 8) wall.put('block', p.mat, x, 0, -t / 2, { size: [one, h - 6.5, t], seen: 0, shade: 0.9 * p.shade });
      wall.put('broken-wall', p.mat, x, Math.max(0, h - 7.5), -1.25, { size: [one, 8 + 2 * rng(), 2.4], seen: 0, shade: 0.9 * p.shade });
      const at = wall.parts[wall.parts.length - 1];
      standing.push({ x: at.x, z: at.z, reach: one * 0.5 + 1.5, top: p.up + h - 2 });
      if (h < Math.max(8.5, high * 0.42) || rng() < 0.14) wall.put('rubble', p.mat, x, 0, 2 + 3 * rng(), { size: [one * 1.3, 2.5 + 3 * rng(), 11], seen: 0, shade: 0.88 * p.shade });
      else if (rng() < (state === 'fallen' ? 0.2 : 0.5)) wall.put('creeper', 'leaf', x, 0, 0.1, { size: [one, 9 + 7 * rng(), undefined], seen: 0, shade: 0.9 });
      if (state === 'buried' && rng() < 0.16) { const g = 30 + 20 * rng(), y = Math.max(0, h - 1); wall.put('trunk', 'trunk', x, y, -2, { size: [2.2, g * 0.5, 2.2], seen: 0 }).put('crown', 'leaf', x, y + g * 0.3, -2, { size: [g * 0.66, g * 0.66, g * 0.66], seen: 0 }); }
    }
  }
}
const isRoof = (shape: string) => shape.endsWith('-end') || shape === 'gable' || shape === 'hip';
/** One storey of a tower, or any other mass that is a part by itself: see "Stacked shapes" in docs/KITS.md. */
const isTier = (name: string) => /(^|-)tier$/.test(name);

export function ruin(kit: CultureKit, parts: readonly Placed[], state: Decay, seed = 1): Placed[] {
  const rng = seeded(seed), chance = (share: number) => rng() < share, lasts = new Set(kit.lasts), b = Raise.from(kit.id, kit.parts, common, seed), out: Placed[] = [];
  const own = (p: Placed) => p.shape.slice(p.shape.indexOf(':') + 1);
  // A bay of roof has a neighbour that ends like it: "thatch" and "thatch-end".
  const roofs = new Set(parts.filter((p) => isRoof(p.shape)).flatMap((p) => [p.shape, p.shape.replace(/-end$/, '')]));
  // Ground raised on a terrace is still there, and so is what stands on it.
  const terraces = parts.filter((p) => own(p) === 'terrace');
  const under = (p: Placed) => Math.max(0, ...terraces.filter((t) => {
    const x = p.x - t.x, z = p.z - t.z, c = Math.cos(t.turn), s = Math.sin(t.turn);
    return t.up + t.h <= p.up + 1 && Math.abs(x * c + z * s) <= t.w / 2 && Math.abs(z * c - x * s) <= t.d / 2;
  }).map((t) => t.up + t.h));
  const dull = (p: Placed, by: number): Placed => ({ ...p, shade: p.shade * by });

  // What its kit also has as a broken piece, named like it: "column" and "column-broken".
  const twin = (p: Placed) => p.shape.startsWith(`${kit.id}:`) && `${own(p)}-broken` in kit.parts && lasts.has(p.mat);
  const hung: Placed[] = [], standing: Standing[] = [];

  for (const p of parts) {
    const name = own(p), mass = (MASS.has(p.shape) || isTier(name)) && p.w > 6 && p.d > 6, floor = under(p), here = b.from(p.x, floor, p.z, p.turn);
    if (GONE.test(name)) continue;
    if (state === 'empty') {
      if (roofs.has(p.shape) ? chance(0.16) : LOOSE.has(name) && chance(0.8)) continue; // holes in the roof, and the yard is bare
      out.push(dull(p, 0.86));
      if (mass && p.h > 5 && p.up - floor < 1) for (const wall of Object.values(here.walls(p.w, p.d))) if (chance(0.75)) wall.put('creeper', 'leaf', rng() * 10 - 5, 0, 0.3, { size: [11, Math.min(13, p.h), undefined], seen: 0 });
      continue;
    }
    if (name.startsWith('chimney') && lasts.has(p.mat)) { // a hearth's stack runs down to the ground and stands when all else is gone
      if (state === 'fallen' || chance(0.25)) b.put(name, p.mat, p.x, floor - 1, p.z, { size: [p.w, Math.min((p.up + p.h - floor) * 0.62, 23), p.d], turn: p.turn, seen: 0, shade: 0.85 * p.shade });
      continue;
    }
    if (name.startsWith('terrace')) { out.push(dull(p, 0.9)); continue; }
    if (name === 'drum') { // a round tower loses its top, and on one side more than that
      if (!lasts.has(p.mat) || p.up - floor > 1) continue;
      const h = Math.max(8, p.h * (state === 'fallen' ? 0.5 + 0.4 * rng() : 0.25 + 0.35 * rng()));
      b.put('broken-drum', p.mat, p.x, p.up, p.z, { size: [p.w, Math.min(h, 115), p.d], turn: rng() * 6, seen: 0, shade: 0.9 * p.shade });
      for (let i = 0; i < (state === 'fallen' ? 2 : 5); i++) { const a = rng() * 6.283, r = p.w * 0.55, foot = b.from(p.x + r * Math.cos(a), floor, p.z + r * Math.sin(a), a - Math.PI / 2); if (chance(0.5)) foot.put('rubble', p.mat, 0, 0, 1, { seen: 0, shade: 0.9 * p.shade }); else foot.put('creeper', 'leaf', 0, 0, -p.w * 0.1, { seen: 0 }); }
      continue;
    }
    if (/(^|-)arch(way)?$/.test(name) && !twin(p) && lasts.has(p.mat) && p.up - floor < 1) { if (chance(state === 'fallen' ? 0.9 : 0.6)) out.push(dull(p, 0.9)); continue; } // an arch holds itself up
    if (twin(p)) { hung.push(p); continue; }
    if (name === 'buttress' && lasts.has(p.mat)) { // its outer pier is left, and a heap
      const pier = here.from(0, 0, p.d * 0.8), one = Math.min(11, p.w);
      pier.put('broken-wall', p.mat, 0, 0, 0, { size: [one, Math.min(p.h * 0.5, 10 + 30 * rng()), 3.2], seen: 0, shade: 0.9 * p.shade }).put('rubble', p.mat, 0, 0, 3, { size: [one + 3, 4, 12], seen: 0, shade: 0.9 * p.shade });
      continue;
    }
    if (name === 'waygate') { out.push(p); continue; } // nothing harms one
    if (/^steps-/.test(name) && p.up - floor >= 1) continue; // a stair to a storey that is gone
    if (KEPT.has(name) || name.startsWith('steps-') || (name.endsWith('-wall') && name !== 'gable-wall')) { if (chance(state === 'fallen' ? 0.95 : 0.6)) out.push(dull(p, 0.88)); continue; }
    if (MASS.has(p.shape) && !mass && lasts.has(p.mat) && p.up - floor < 1 && p.h > 6 && p.h <= TALL && Math.min(p.w, p.d) > 2 && Math.max(p.w, p.d) > 12) { // a yard's wall
      const along = p.w > p.d, long = along ? p.w : p.d, n = Math.max(1, Math.round(long / 8.5)), wall = b.from(p.x, floor, p.z, p.turn + (along ? 0 : Math.PI / 2));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * (long / n) - long / 2, h = p.h * (state === 'fallen' ? 0.45 + 0.5 * rng() : 0.2 + 0.4 * rng());
        if (chance(state === 'fallen' ? 0.14 : 0.3)) wall.put('rubble', p.mat, x, 0, 2 * rng(), { size: [long / n, 1.5 + rng(), 7], seen: 0, shade: 0.9 * p.shade });
        else wall.put('broken-wall', p.mat, x, 0, 0, { size: [long / n, h, 2.4], seen: 0, shade: 0.9 * p.shade });
        if (chance(state === 'fallen' ? 0.15 : 0.35)) wall.put('creeper', 'leaf', x, 0, 1.3, { size: [long / n, Math.min(16, Math.max(5.2, h)), undefined], seen: 0, shade: 0.9 });
      }
      continue;
    }
    if (!mass || p.up - floor > 1) continue;
    if (p.h < 5) { if (lasts.has(p.mat)) out.push(dull(p, 0.9)); continue; } // a bed or a plinth is no wall
    const stands = lasts.has(p.mat), high = state === 'fallen' ? p.h * (stands ? 1 : 0.16) : Math.min(p.h * (stands ? 0.7 : 0.1), Math.max(16, p.h * 0.4)), mat = stands ? p.mat : kit.lasts[0], tone = stands ? p.shade : 1;
    if (stands && p.h > TALL) { fall(here, p, high, rng, state, standing); continue; }
    for (const [side, wide] of [['front', p.w], ['back', p.w], ['left', p.d], ['right', p.d]] as const) {
      const wall = here.walls(p.w, p.d)[side], n = Math.max(1, Math.round(wide / 8)), one = wide / n, lean = rng() * 6;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * one - wide / 2, h = high > 16 && stands ? high * (0.62 + 0.3 * Math.sin(i * 0.55 + lean) + 0.12 * rng()) : high * (0.55 + 0.6 * rng());
        if (chance(state === 'fallen' ? 0.12 : 0.28)) { wall.put('rubble', mat, x, 0, rng() * 4 - 1, { size: [one, 1.5 + rng(), 7], seen: 0, shade: 0.9 * tone }); continue; }
        // High walls stand in one piece, and only their last few feet are ragged.
        const sound = h > 16 ? h - 9 : 0;
        if (sound) wall.put('box', mat, x, 0, -1, { size: [one, sound, 2.2], seen: 0, shade: 0.86 * tone });
        wall.put('broken-wall', mat, x, sound, -1, { size: [one, Math.max(1.6, h - sound), stands ? 2.4 : 1.8], seen: 0, shade: 0.9 * tone });
        const at = wall.parts[wall.parts.length - 1];
        standing.push({ x: at.x, z: at.z, reach: one * 0.5 + 1.5, top: floor + h * 0.7 + sound * 0.3 });
        if (state === 'buried' && stands && h > 5 && chance(wide > 60 ? 0.16 : 0.3)) { // a tree that has taken the wall
          const t = 34 + 26 * rng();
          wall.put('roots', 'trunk', x, 0, -1, { size: [11, h, 7], seen: 0, shade: 1.15 }).put('trunk', 'trunk', x, h * 0.95, -1, { size: [2.6, t * 0.5, 2.6], seen: 0 }).put('crown', 'leaf', x, h + t * 0.32, -1, { size: [t * 0.7, t * 0.62, t * 0.7], seen: 0 });
        } else if (chance(state === 'fallen' ? 0.3 : 0.6)) wall.put('creeper', 'leaf', x, 0, 0.25, { size: [one, Math.min(16, Math.max(5.2, h)), undefined], seen: 0, shade: 0.9 });
      }
    }
    // Inside: what fell in, and what grew out of it.
    const room = (p.w * p.d) / 400;
    for (let i = 0; i < room; i++) {
      const x = (rng() - 0.5) * (p.w - 9), z = (rng() - 0.5) * (p.d - 9), t = (state === 'fallen' ? 14 : 30) + 22 * rng();
      if (chance(0.5)) here.put('rubble', mat, x, 0, z, { size: [7 + 5 * rng(), 1.3 + 1.6 * rng(), 6 + 4 * rng()], turn: rng() * 6, seen: 0, shade: 0.85 * tone });
      else if (chance(state === 'fallen' ? 0.4 : 0.8)) here.put('trunk', 'trunk', x, 0, z, { size: [t * 0.06, t * 0.5, t * 0.06], seen: 0 }).put('crown', 'leaf', x, t * 0.3, z, { size: [t * 0.66, t * 0.78, t * 0.66], seen: 0, shade: 0.9 + 0.2 * rng() });
    }
  }
  // A dome lies where it came down. What stood on the ground stands there broken. What hung on a wall is left where the wall is.
  for (const p of hung) {
    const name = own(p), fell = name.startsWith('dome'), low = p.up - under(p) < 3, whole = kit.parts[name].size, left = kit.parts[`${name}-broken`].size;
    if (!fell && !low ? !standing.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < w.reach && w.top > p.up + p.h) : !chance(state === 'fallen' ? 0.9 : 0.7)) continue;
    b.from(p.x, fell ? 0 : p.up, p.z, p.turn).put(`${name}-broken`, p.mat, 0, 0, fell ? 0 : 0.25, { size: [(left[0] * p.w) / whole[0], (left[1] * p.h) / whole[1], (left[2] * p.d) / whole[2]], seen: fell || low ? 0 : undefined, shade: p.shade * 0.88 });
  }
  return [...out, ...b.parts];
}
