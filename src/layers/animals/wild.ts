// Which wild animals live where. The land is cut into squares, and each has its own dice: most are empty, and some hold a few deer, a
// fox or a hawk. Nothing is kept of a square that the camera has left, and the same animals are there when it comes back. What the books
// say of each animal is with its model (src/kits/beasts). Here, where and when they live follows the books as far as those go:
//   - In the winter of the opening no birds sing and the snares stay empty, while wolves and bears come down to the flocks and ravens
//     are everywhere (EotW 1, 8, 13, 14, 23, 29).
//   - Deer, foxes, hares and boar live in the woods of many lands (TDR 1, 7, TSR 28, 31, TPoD 17, CoT 5, KoD 4).
//   - Gulls cry over harbours (TGH 43, ToM 13), cranes and their blue brothers wade in the marsh round Illian (TDR 41, TPoD 21), and
//     vultures and wild goats live in the dry lands beyond the Dragonwall (TFoH 21).
//   - By the last book the howls of the wolves have gone silent (AMoL 1).
// How many there are, and how they share out the land, is ours, after how thick such animals live in woods of today.
import { Biome, FEET_PER_MILE, type Ctx, type Place, type XY } from '../../contracts';
import { weatherOver, type Weather } from '../../core/season';
import { weatherOn } from '../../story/seasons';
import { at, type When } from '../../story/when';
import { hashText, seeded } from '../settlements/random';
import { LONE } from '../settlements/lone-places';
import { isTown, radiusFt } from '../settlements/size';
import { PROWLING, roaming, TROLLOCS } from './shadow';
import { coverAt, distance, isWet, linesNear } from '../settlements/stand';
import type { Air } from './air';
import type { Kept } from './homes';
import type { Habits, Patch } from './mind';

/** Miles on a side of a square. */
export const CELL = 0.16;
const FT = 1 / FEET_PER_MILE;
/** Feet that they may stray from their middle, and keep from the edge of a town or camp, a road and a river. */
const STRAY = 700, TOWN = 500, LINE = 22;
/** More of the ground than this under the plough, and there are people about. */
const TILLED = 0.12;

export interface Site { biome: Biome; trees: number; /** Feet above the sea. */ ft: number; /** Salt water is close by. */ sea: boolean; pos: XY; now: When; weather: Weather; dark: boolean }
interface Wild {
  beast: string; /** How likely a square is to have them, 0 to 1. */ share(s: Site): number;
  many: readonly [least: number, most: number]; gap?: number; day?: Habits; night?: Habits; coat?: number; size?: number;
  /** Feet at which they make off, and the gait they do it in. */ shy?: readonly [near: number, gait: string]; air?: Air; bare?: readonly string[];
  /** One more kind that goes with them, every so often, and what it does if not the same. */ also?: readonly [beast: string, often: number, does?: Habits];
}
const BROWSE: Habits = { graze: [6, 1, 5], stand: [4, 1, 3], walk: [3, 3, 9], lie: [0.3, 4, 9] }, REST: Habits = { lie: [5, 6, 20], stand: [2, 1, 3], graze: [1, 1, 3] };
const PROWL: Habits = { walk: [6, 5, 16], stand: [3, 1, 3], stalk: [1, 2, 5] }, DEN: Habits = { lie: [6, 6, 20], stand: [1, 1, 2], walk: [0.5, 3, 6] }, PACK: Habits = { trot: [5, 10, 30], walk: [3, 5, 14], stand: [3, 1, 3], lie: [1, 3, 8] };
const HOP: Habits = { walk: [3, 2, 7], stand: [6, 1, 4], stalk: [1, 1, 3] }, WADE: Habits = { stand: [7, 2, 8], peck: [3, 1, 3], walk: [3, 2, 5] }, BASK: Habits = { stand: [5, 2, 5], crawl: [2, 2, 6] };

const any = (b: Biome, ...of: Biome[]) => of.includes(b);
const woods = ({ biome, trees }: Site) => (any(biome, Biome.Forest, Biome.Conifer) ? 1 : any(biome, Biome.Hills, Biome.Grassland, Biome.Farmland) ? Math.min(1, trees * 2) : 0), open = ({ biome, trees }: Site) => (any(biome, Biome.Grassland, Biome.Hills, Biome.Farmland, Biome.Steppe) ? 1 - trees * 0.6 : 0);
/** Beyond the Dragonwall, and short of Shara. */
const waste = ({ biome, pos: [x] }: Site) => (x > 800 && x < 2400 && any(biome, Biome.Desert, Biome.Rock, Biome.Hills, Biome.Steppe) ? 1 : 0);
const high = ({ ft }: Site) => Math.min(1, Math.max(0, (ft - 2500) / 2500));
/** The winter that won't end, when the small animals have gone and the large ones are hungry. In an ordinary one there are somewhat fewer. */
const lean = ({ now, weather }: Site) => (weather.dead > 0.3 && now < at('EotW', 53) ? 0.15 : 1 - 0.5 * weather.snow);
const hungry = ({ now, weather }: Site) => (weather.dead > 0.3 && now < at('EotW', 53) ? 3 : 1);
/** Strangely horned deer come from Saldaea, Arafel and Arad Doman (TFoH 37). */
const strange = ({ pos: [x, y] }: Site) => ((y > 250 && (x < -450 || (x > -50 && x < 250))) || (x < -1500 && y > -250) ? 1 : 0);

export const WILD: readonly Wild[] = [
  { beast: 'hind', many: [2, 6], gap: 9, day: BROWSE, night: REST, shy: [85, 'gallop'], also: ['stag', 0.45], share: (s) => 0.13 * woods(s) * lean(s) * (1 - high(s) * 0.6) },
  { beast: 'strange-deer', many: [2, 5], gap: 9, day: BROWSE, night: REST, shy: [85, 'gallop'], share: (s) => 0.05 * strange(s) * woods(s) * lean(s) },
  { beast: 'boar', many: [1, 5], gap: 6, day: BROWSE, night: REST, shy: [50, 'trot'], share: (s) => 0.035 * woods(s) * lean(s) * (1 - high(s)) },
  { beast: 'fox', many: [1, 1], gap: 5, day: PROWL, night: PROWL, shy: [65, 'gallop'], share: (s) => 0.035 * Math.max(woods(s), open(s)) * lean(s) },
  { beast: 'hare', many: [1, 4], gap: 7, day: HOP, night: HOP, shy: [40, 'gallop'], share: (s) => 0.07 * Math.max(open(s), 0.3 * woods(s)) * lean(s) },
  { beast: 'bear', many: [1, 1], gap: 9, day: PROWL, night: DEN, shy: [35, 'trot'], share: (s) => 0.008 * woods(s) * (1 + high(s)) * hungry(s) * (s.weather.snow > 0.4 && hungry(s) === 1 ? 0 : 1) },
  { beast: 'wolf', many: [3, 7], gap: 9, day: PACK, night: PACK, shy: [110, 'trot'], share: (s) => (s.now >= at('AMoL', 1) ? 0 : 0.012 * Math.max(woods(s), open(s) * 0.7) * hungry(s) * (s.dark ? 2 : 1)) },
  { beast: 'mountain-cat', many: [1, 1], gap: 6, day: DEN, night: PROWL, shy: [60, 'gallop'], coat: 0, share: (s) => 0.012 * high(s) * (any(s.biome, Biome.Rock, Biome.Conifer, Biome.Forest, Biome.Hills) ? 1 : 0) },
  { beast: 'wild-goat', many: [3, 8], gap: 6, day: BROWSE, night: REST, shy: [70, 'gallop'], share: (s) => 0.07 * waste(s) },
  { beast: 'capar', many: [1, 3], gap: 6, day: PROWL, night: DEN, shy: [40, 'trot'], share: (s) => 0.02 * waste(s) },
  { beast: 'tawny-cat', many: [1, 1], gap: 6, day: DEN, night: PROWL, shy: [60, 'gallop'], share: (s) => 0.01 * waste(s) },
  { beast: 'heron', many: [1, 3], gap: 22, day: WADE, night: { stand: [1, 3, 9] }, coat: 0, share: (s) => 0.12 * (any(s.biome, Biome.Swamp, Biome.Drowned) ? 1 : 0) * lean(s) },
  { beast: 'heron', many: [4, 12], gap: 12, day: WADE, night: { stand: [1, 3, 9] }, coat: 1, size: 0.7, share: (s) => 0.16 * (any(s.biome, Biome.Swamp, Biome.Drowned) ? 1 : 0) * lean(s) },
  { beast: 'marsh-snake', many: [1, 1], gap: 9, day: BASK, night: BASK, share: (s) => 0.02 * (any(s.biome, Biome.Swamp, Biome.Drowned) && s.pos[1] < -1400 ? 1 : 0) },
  { beast: 'hawk', many: [1, 2], air: { way: 'soar', up: [110, 260] }, share: (s) => (s.dark ? 0 : 0.035 * Math.max(open(s), 0.5 * woods(s)) * lean(s)) },
  { beast: 'eagle', many: [1, 2], air: { way: 'soar', up: [180, 420] }, share: (s) => (s.dark ? 0 : 0.05 * high(s) * (any(s.biome, Biome.Ocean, Biome.Desert) ? 0 : 1)) },
  { beast: 'vulture', many: [1, 4], air: { way: 'soar', up: [150, 360] }, share: (s) => (s.dark ? 0 : 0.06 * waste(s)) },
  { beast: 'raven', many: [6, 22], air: { way: 'flock', up: [70, 130] }, share: (s) => (s.dark ? 0 : 0.014 * Math.max(woods(s), open(s)) * (hungry(s) + 1)) },
  { beast: 'gull', many: [4, 11], air: { way: 'wheel', up: [35, 110] }, share: (s) => (s.dark || any(s.biome, Biome.Ice, Biome.Blight) ? 0 : !s.sea ? 0 : s.biome === Biome.Ocean ? 0.12 : 0.4) },
  { beast: 'owl', many: [1, 1], air: { way: 'soar', up: [45, 80] }, share: (s) => (s.dark ? 0.05 * woods(s) * lean(s) : 0) },
  // Bands of Trollocs, most of them with a Fade: see shadow.ts.
  ...TROLLOCS.map((beast): Wild => ({ beast, many: [7, 22], gap: 9, day: PROWLING.day, night: PROWLING.night, also: ['myrddraal', 0.6, PROWLING.fade], share: (s) => roaming(s.pos, s.biome === Biome.Blight, woods(s), s.now, s.dark) / TROLLOCS.length })),
];

/** What lives at a site, by two throws of its own: one for the ground and one for the air. */
export function among(s: Site, rng: () => number): { on: Wild | null; over: Wild | null } {
  const draw = (all: readonly Wild[]) => { let r = rng(); return all.find((w) => (r -= w.share(s)) < 0) ?? null; };
  return { on: draw(WILD.filter((w) => !w.air)), over: draw(WILD.filter((w) => w.air)) };
}

export interface Lived { pos: XY; home: Kept; seed: number }
const towns = new WeakMap<readonly Place[], { x: number; y: number; r: number }[]>();
function inTown(places: readonly Place[], [x, y]: XY): boolean {
  let all = towns.get(places);
  if (!all) towns.set(places, (all = places.flatMap((p) => {
    const lone = LONE[p.id], [e, n] = lone?.from ?? [0, 0]; // a camp, a ruin or a house by itself
    return lone ? [{ x: p.pos[0] + e * FT, y: p.pos[1] - n * FT, r: (lone.radius + TOWN) * FT }] : isTown(p) ? [{ x: p.pos[0], y: p.pos[1], r: (radiusFt(p) * 1.25 + TOWN) * FT }] : [];
  })));
  return all.some((t) => Math.hypot(t.x - x, t.y - y) < t.r);
}
/** What can be stood on, round a middle: no water, road, river or field. */
function ground(ctx: Ctx, pos: XY, many: number): Patch {
  const lines = linesNear(ctx, pos, STRAY + 200), wide = 22 * Math.sqrt(many + 1);
  return {
    spot: (rng) => { const a = rng() * Math.PI * 2, r = wide * Math.sqrt(rng()); return [r * Math.cos(a), r * Math.sin(a)]; },
    free(x, z) {
      if (Math.hypot(x, z) > STRAY || lines.some((l) => distance(l, x, z) < l.half + LINE)) return false;
      const p: XY = [pos[0] + x * FT, pos[1] - z * FT], c = coverAt(ctx.terrain, p);
      return !!c && c.tilled < TILLED && !isWet(ctx.terrain, p);
    },
  };
}
/** Whether the sea is within a quarter of a mile. */
const byTheSea = (ctx: Ctx, [x, y]: XY) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => coverAt(ctx.terrain, [x + 0.24 * Math.cos(k * 0.785), y + 0.24 * Math.sin(k * 0.785)])?.biome === Biome.Ocean);
/** All that lives in one square, or null while its ground hasn't loaded. */
export function dwellers(ctx: Ctx, i: number, j: number, now: When, dark: boolean): Lived[] | null {
  const seed = hashText(`wild ${i} ${j}`), rng = seeded(seed), pos: XY = [(i + 0.15 + 0.7 * rng()) * CELL, (j + 0.15 + 0.7 * rng()) * CELL], c = coverAt(ctx.terrain, pos);
  if (!c) return null;
  const { on, over } = among({ biome: c.biome, trees: c.trees, sea: byTheSea(ctx, pos), ft: ctx.terrain.elevFt(pos), pos, now, weather: weatherOver(weatherOn(now), pos), dark }, rng), out: Lived[] = [];
  const size = ({ many: [least, most] }: Wild) => least + Math.floor(rng() ** 1.4 * (most - least + 1));
  if (over) out.push({ pos, seed: seed + 1, home: { beast: over.beast, many: size(over), gap: 1, habits: {}, night: {}, air: over.air, patch: { spot: () => [0, 0], free: () => true } } });
  if (!on || c.tilled >= TILLED || isWet(ctx.terrain, pos) || inTown(ctx.world.places, pos)) return out;
  const many = size(on), patch = ground(ctx, pos, many), { beast, gap = 6, day = BROWSE, night = REST, shy, coat, size: big, also, bare } = on, home: Kept = { beast, many, gap, habits: day, night, shy, coat, size: big, bare, patch };
  out.push({ pos, seed: seed + 2, home });
  if (also && rng() < also[1]) out.push({ pos, seed: seed + 3, home: { ...home, beast: also[0], many: 1, habits: also[2] ?? day, night: also[2] ?? night, patch: { ...patch, spot: (r) => { const a = r() * Math.PI * 2, far = 22 * Math.sqrt(many + 1) + 12; return [far * Math.cos(a), far * Math.sin(a)]; } } } });
  return out;
}

/** Lambs are born in spring: after the long winter breaks (EotW 53), in the weeks after Rand leaves the mountains (TDR 7) and in the green
 *  spring of Altara (KoD 10). None live to play in the spring that fails (EotW 1, 34, TGS 0). That every flock has them then is inferred. */
export const lambing = (now: When) => (now >= at('EotW', 53) && now < at('TGH', 20)) || (now >= at('TDR', 7) && now < at('TSR', 30)) || (now >= at('KoD', 10) && now <= at('KoD', 37));
