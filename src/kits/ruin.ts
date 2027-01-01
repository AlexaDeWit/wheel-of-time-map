// What becomes of a building that nobody lives in. It works on any building from any kit, after it has been put together:
// what rots goes, what lasts breaks, and the land comes in: forest in most countries, sand and thorn in dry ones, sickly growth in the Blight. The same building and seed give the same ruin.
// For a world with far fewer people than it once had, and for looking at one place at different times.
import { seeded } from '../layers/settlements/random';
import { common } from './common';
import { Biome } from '../contracts';
import { WORN, type Mat } from '../layers/settlements/kits';
import { Raise, type CultureKit, type Land, type Placed } from './format';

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
/** What only lives while somebody waters it. */
const WATERED = /^(crop|fruit)-|-ears$/;

/** What grows without anybody's care, such as a great tree. It is there before the people, and after them. */
const WILD = /^wild-/;
/** Turf heaped over a house: it sinks, by this much. What is under it lasts as long as the stones do. */
const SUNK: Record<Decay, number> = { empty: 1, fallen: 0.8, buried: 0.55 };

/** What a land does to a place that nobody keeps. `at` is the wall or the room, and x and z are in its frame. */
interface Growth {
  /** A wall with its top gone. */
  wall: string;
  /** Against the foot of a wall. */
  climb(at: Raise, x: number, z: number, size: readonly [number | undefined, number | undefined], shade?: number): void;
  /** Over a wall h high that it has taken, `tall` being how high a tree there would grow. */
  seize(at: Raise, x: number, h: number, tall: number): void;
  /** On top of a great wall, from y. */
  crest(at: Raise, x: number, y: number, tall: number): void;
  /** In what was a room. */
  fill(at: Raise, x: number, z: number, tall: number, shade: number): void;
  /** Does a garden live on without its people? */
  gardens: boolean;
}
const SAND: Mat = `road|${Biome.Desert}`;
/** What the Blight grows: leaves of sickly colours, black bark, and pale swellings like fungus. */
const ILL: Mat = 'blighted', BARK: Mat = `trunk|${Biome.BlastedLands}`, ROT: Mat = `leaf|${Biome.Blight}`;
const GROWTH: Record<Land, Growth> = {
  forest: {
    wall: 'broken-wall', gardens: true,
    climb: (at, x, z, [w, h], shade) => at.put('creeper', 'leaf', x, 0, z, { size: [w, h, undefined], seen: 0, shade }),
    seize: (at, x, h, t) => at.put('roots', 'trunk', x, 0, -1, { size: [11, h, 7], seen: 0, shade: 1.15 }).put('trunk', 'trunk', x, h * 0.95, -1, { size: [2.6, t * 0.5, 2.6], seen: 0 }).put('crown', 'leaf', x, h + t * 0.32, -1, { size: [t * 0.7, t * 0.62, t * 0.7], seen: 0 }),
    crest: (at, x, y, t) => at.put('trunk', 'trunk', x, y, -2, { size: [2.2, t * 0.5, 2.2], seen: 0 }).put('crown', 'leaf', x, y + t * 0.3, -2, { size: [t * 0.66, t * 0.66, t * 0.66], seen: 0 }),
    fill: (at, x, z, t, shade) => at.put('trunk', 'trunk', x, 0, z, { size: [t * 0.06, t * 0.5, t * 0.06], seen: 0 }).put('crown', 'leaf', x, t * 0.3, z, { size: [t * 0.66, t * 0.78, t * 0.66], seen: 0, shade }),
  },
  // The wind does here what trees do elsewhere: it heaps sand on whatever stops it, and rounds the stone.
  dry: {
    wall: 'worn-wall', gardens: false,
    climb: (at, x, z, [w = 8, h = 9]) => at.put('drift', SAND, x, 0, z, { size: [w * at.between(1.7, 2.6), h * at.between(0.16, 0.36), at.between(5, 9)], seen: 0 }),
    seize: (at, x, h) => at.put('drift', SAND, x, 0, 0, { size: [20, Math.min(h * 0.75, 11), 13], seen: 0 }),
    crest: (at, x) => at.put('drift', SAND, x, 0, 0, { size: [30, at.between(5, 10), 17], seen: 0 }),
    fill: (at, x, z, t, shade) => {
      if (at.rng() < 0.5) at.put('dune', SAND, x, 0, z, { size: [t * 0.5, t * 0.05, t * 0.36], turn: 0.5, seen: 0 }); // all the same way, as the wind blew
      else at.put('scrub', WORN, x, 0, z, { size: [t * 0.17, t * 0.12, t * 0.17], turn: at.rng() * 6, seen: 0, shade: 0.85 * shade });
    },
  },
  // Everything grows here, and nothing is well: crowns too low and too wide for their trunks, creepers the colour of a bruise.
  blight: {
    wall: 'broken-wall', gardens: false,
    climb: (at, x, z, [w, h], shade) => at.put('creeper', at.rng() < 0.5 ? ILL : ROT, x, 0, z, { size: [w, h, undefined], seen: 0, shade }),
    seize: (at, x, h, t) => at.put('roots', BARK, x, 0, -1, { size: [11, h, 7], seen: 0, shade: 1.1 }).put('trunk', BARK, x, h * 0.95, -1, { size: [3.4, t * 0.3, 3.4], seen: 0 }).put('crown', ILL, x, h + t * 0.16, -1, { size: [t * 0.72, t * 0.3, t * 0.6], seen: 0 }),
    crest: (at, x, y, t) => at.put('scrub', ILL, x, y, -2, { size: [Math.min(14, t * 0.3), Math.min(8.5, t * 0.2), Math.min(14, t * 0.3)], seen: 0 }),
    fill: (at, x, z, t, shade) => {
      if (at.rng() < 0.45) at.put('trunk', BARK, x, 0, z, { size: [t * 0.08, t * 0.3, t * 0.08], seen: 0 }).put('crown', ILL, x, t * 0.17, z, { size: [t * 0.7, t * 0.34, t * 0.58], turn: at.rng() * 6, seen: 0, shade });
      else if (at.rng() < 0.5) at.put('scrub', ILL, x, 0, z, { size: [t * 0.2, t * 0.14, t * 0.2], turn: at.rng() * 6, seen: 0, shade });
      else at.put('crown', ROT, x, -t * 0.06, z, { size: [t * 0.26, t * 0.2, t * 0.22], turn: at.rng() * 6, seen: 0, shade: 1.1 * shade }); // a swelling, half out of the ground
    },
  },
};
/** Where a piece of wall still stands, for what hung on it. */
interface Standing { x: number; z: number; reach: number; top: number }
/** Walls higher than this come down as masonry does: in long slopes and breaches, not stone by stone. */
const TALL = 24;
function fall(grow: Growth, here: Raise, p: Placed, high: number, rng: () => number, state: Decay, standing: Standing[]) {
  const a = rng() * 6, b = rng() * 6, c = rng() * 6, thin = Math.max(p.w, p.d) > 2.5 * Math.min(p.w, p.d); // a town's wall is solid, a tower is hollow
  const top = (x: number, z: number) => high * Math.min(1, Math.max(0.16, 0.66 + 0.3 * Math.sin(x * 0.041 + a) * Math.cos(z * 0.05 + b) + 0.2 * Math.sin(x * 0.11 + z * 0.13 + c)));
  for (const [side, wide, deep, sx, sz] of [['front', p.w, p.d, 1, 0], ['back', p.w, p.d, -1, 0], ['left', p.d, p.w, 0, 1], ['right', p.d, p.w, 0, -1]] as const) {
    if (thin && wide < deep) continue;
    const wall = here.walls(p.w, p.d)[side], n = Math.max(1, Math.round(wide / 9.5)), one = wide / n, t = thin ? deep / 2 : 3.4;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * one - wide / 2, h = Math.max(7, top(p.x + sx * x + (sz ? -sz * p.w / 2 : 0), p.z + sz * x + (sx ? sx * p.d / 2 : 0)) + 3 * (rng() - 0.5));
      if (h > 8) wall.put('block', p.mat, x, 0, -t / 2, { size: [one, h - 6.5, t], seen: 0, shade: 0.9 * p.shade });
      wall.put(grow.wall, p.mat, x, Math.max(0, h - 7.5), -1.25, { size: [one, 8 + 2 * rng(), 2.4], seen: 0, shade: 0.9 * p.shade });
      const at = wall.parts[wall.parts.length - 1];
      standing.push({ x: at.x, z: at.z, reach: one * 0.5 + 1.5, top: p.up + h - 2 });
      if (h < Math.max(8.5, high * 0.42) || rng() < 0.14) wall.put('rubble', p.mat, x, 0, 2 + 3 * rng(), { size: [one * 1.3, 2.5 + 3 * rng(), 11], seen: 0, shade: 0.88 * p.shade });
      else if (rng() < (state === 'fallen' ? 0.2 : 0.5)) grow.climb(wall, x, 0.1, [one, 9 + 7 * rng()], 0.9);
      if (state === 'buried' && rng() < 0.16) grow.crest(wall, x, Math.max(0, h - 1), 30 + 20 * rng());
    }
  }
}
const isRoof = (shape: string) => shape.endsWith('-end') || shape === 'gable' || shape === 'hip';
/** One storey of a tower, or any other mass that is a part by itself: see "Stacked shapes" in docs/KITS.md. */
const isTier = (name: string) => /(^|-)tier$/.test(name);

export function ruin(kit: CultureKit, parts: readonly Placed[], state: Decay, seed = 1): Placed[] {
  const grow = GROWTH[kit.land ?? 'forest'], rng = seeded(seed), chance = (share: number) => rng() < share, lasts = new Set(kit.lasts), b = Raise.from(kit.id, kit.parts, common, seed), out: Placed[] = [];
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
    if (WILD.test(name)) { out.push(p); continue; }
    if (name.startsWith('earth-') && state !== 'empty') {
      const h = p.h * SUNK[state];
      out.push({ ...p, h });
      for (let i = 0; i < (p.w * p.d) / (state === 'fallen' ? 6000 : 2000); i++) { // a dome, near enough: higher in the middle
        const a = rng() * 6.283, r = 0.42 * Math.sqrt(rng()), t = (state === 'fallen' ? 34 : 40) + 24 * rng();
        const at = here.from(0, Math.max(0, h * (1 - 4 * r * r) - 3), 0), x = p.w * r * Math.cos(a), z = p.d * r * Math.sin(a), shade = 0.9 + 0.2 * rng();
        if ('wild-trunk' in kit.parts) at.put('wild-trunk', 'trunk', x, 0, z, { size: [t * 0.11, t * 0.62, t * 0.11], turn: a, seen: 0 }).put('wild-crown', 'leaf', x, t * 0.38, z, { size: [t * 0.66, t * 0.62, t * 0.66], turn: a, seen: 0, shade }); // the kit's own trees
        else grow.fill(at, x, z, t, shade);
      }
      continue;
    }
    if (state === 'empty') {
      if (roofs.has(p.shape) ? chance(0.16) : LOOSE.has(name) && chance(0.8)) continue; // holes in the roof, and the yard is bare
      if (!grow.gardens && WATERED.test(name)) continue;
      out.push(dull(p, 0.86));
      if (mass && p.h > 5 && p.up - floor < 1) for (const wall of Object.values(here.walls(p.w, p.d))) if (chance(0.75)) grow.climb(wall, rng() * 10 - 5, 0.3, [11, Math.min(13, p.h)]);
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
      for (let i = 0; i < (state === 'fallen' ? 2 : 5); i++) { const a = rng() * 6.283, r = p.w * 0.55, foot = b.from(p.x + r * Math.cos(a), floor, p.z + r * Math.sin(a), a - Math.PI / 2); if (chance(0.5)) foot.put('rubble', p.mat, 0, 0, 1, { seen: 0, shade: 0.9 * p.shade }); else grow.climb(foot, 0, -p.w * 0.1, [undefined, undefined]); }
      continue;
    }
    if (/(^|-)arch(way)?$/.test(name) && !twin(p) && lasts.has(p.mat) && p.up - floor < 1) { if (chance(state === 'fallen' ? 0.9 : 0.6)) out.push(dull(p, 0.9)); continue; } // an arch holds itself up
    if (twin(p)) { hung.push(p); continue; }
    if (name === 'buttress' && lasts.has(p.mat)) { // its outer pier is left, and a heap
      const pier = here.from(0, 0, p.d * 0.8), one = Math.min(11, p.w);
      pier.put(grow.wall, p.mat, 0, 0, 0, { size: [one, Math.min(p.h * 0.5, 10 + 30 * rng()), 3.2], seen: 0, shade: 0.9 * p.shade }).put('rubble', p.mat, 0, 0, 3, { size: [one + 3, 4, 12], seen: 0, shade: 0.9 * p.shade });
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
        else wall.put(grow.wall, p.mat, x, 0, 0, { size: [long / n, h, 2.4], seen: 0, shade: 0.9 * p.shade });
        if (chance(state === 'fallen' ? 0.15 : 0.35)) grow.climb(wall, x, 1.3, [long / n, Math.min(16, Math.max(5.2, h))], 0.9);
      }
      continue;
    }
    if (!mass || p.up - floor > 1) continue;
    if (p.h < 5) { if (lasts.has(p.mat)) out.push(dull(p, 0.9)); continue; } // a bed or a plinth is no wall
    const stands = lasts.has(p.mat), high = state === 'fallen' ? p.h * (stands ? 1 : 0.16) : Math.min(p.h * (stands ? 0.7 : 0.1), Math.max(16, p.h * 0.4)), mat = stands ? p.mat : kit.lasts[0], tone = stands ? p.shade : 1;
    if (stands && p.h > TALL) { fall(grow, here, p, high, rng, state, standing); continue; }
    for (const [side, wide] of [['front', p.w], ['back', p.w], ['left', p.d], ['right', p.d]] as const) {
      const wall = here.walls(p.w, p.d)[side], n = Math.max(1, Math.round(wide / 8)), one = wide / n, lean = rng() * 6;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * one - wide / 2, h = high > 16 && stands ? high * (0.62 + 0.3 * Math.sin(i * 0.55 + lean) + 0.12 * rng()) : high * (0.55 + 0.6 * rng());
        if (chance(state === 'fallen' ? 0.12 : 0.28)) { wall.put('rubble', mat, x, 0, rng() * 4 - 1, { size: [one, 1.5 + rng(), 7], seen: 0, shade: 0.9 * tone }); continue; }
        // High walls stand in one piece, and only their last few feet are ragged.
        const sound = h > 16 ? h - 9 : 0;
        if (sound) wall.put('box', mat, x, 0, -1, { size: [one, sound, 2.2], seen: 0, shade: 0.86 * tone });
        wall.put(grow.wall, mat, x, sound, -1, { size: [one, Math.max(1.6, h - sound), stands ? 2.4 : 1.8], seen: 0, shade: 0.9 * tone });
        const at = wall.parts[wall.parts.length - 1];
        standing.push({ x: at.x, z: at.z, reach: one * 0.5 + 1.5, top: floor + h * 0.7 + sound * 0.3 });
        if (state === 'buried' && stands && h > 5 && chance(wide > 60 ? 0.16 : 0.3)) { // it has taken the wall
          grow.seize(wall, x, h, 34 + 26 * rng());
        } else if (chance(state === 'fallen' ? 0.3 : 0.6)) grow.climb(wall, x, 0.25, [one, Math.min(16, Math.max(5.2, h))], 0.9);
      }
    }
    // Inside: what fell in, and what grew out of it.
    const room = (p.w * p.d) / 400;
    for (let i = 0; i < room; i++) {
      const x = (rng() - 0.5) * (p.w - 9), z = (rng() - 0.5) * (p.d - 9), t = (state === 'fallen' ? 14 : 30) + 22 * rng();
      if (chance(0.5)) here.put('rubble', mat, x, 0, z, { size: [7 + 5 * rng(), 1.3 + 1.6 * rng(), 6 + 4 * rng()], turn: rng() * 6, seen: 0, shade: 0.85 * tone });
      else if (chance(state === 'fallen' ? 0.4 : 0.8)) grow.fill(here, x, z, t, 0.9 + 0.2 * rng());
    }
  }
  // A dome lies where it came down. What stood on the ground stands there broken. What hung on a wall is left where the wall is.
  for (const p of hung) {
    const name = own(p), fell = name.startsWith('dome'), low = p.up - under(p) < 3, whole = kit.parts[name].size, left = kit.parts[`${name}-broken`].size;
    if (!fell && !low ? !standing.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < w.reach && w.top > p.up + p.h) : !chance(state === 'fallen' ? 0.9 : 0.7)) continue;
    b.from(p.x, fell ? 0 : p.up, p.z, p.turn).put(`${name}-broken`, p.mat, 0, 0, fell ? 0 : 0.25, { size: [(left[0] * p.w) / whole[0], (left[1] * p.h) / whole[1], (left[2] * p.d) / whole[2]], seen: fell || low ? 0 : undefined, shade: p.shade * 0.88 });
  }
  // Sand on a ledge lies on the ledge: a drift that would hang over its edge is smaller, or has blown away.
  const rests = (p: Placed) => { const c = Math.cos(p.turn), s = Math.sin(p.turn); return [-0.45, 0.45].every((i) => Math.abs(under({ ...p, x: p.x + i * p.w * c - 0.7 * p.d * s, z: p.z + i * p.w * s + 0.7 * p.d * c }) - p.up) < 1); };
  const lain = b.parts.flatMap((p) => {
    if (p.shape !== 'common:drift' || p.up < 1) return [p];
    for (let k = 1; k > 0.3; k -= 0.2) { const q = { ...p, w: p.w * k, h: Math.max(0.8, p.h * k), d: p.d * k }; if (rests(q)) return [q]; }
    return [];
  });
  return [...out, ...lain];
}
