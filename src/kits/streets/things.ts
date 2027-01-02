// What stands along a street, each as one thing put together from parts. Feet: x along the street, z out towards its middle,
// both 0 in the middle of the thing. `y` is how high the stones are that it stands on.
import { GRASS } from '../../layers/settlements/kits';
import type { How, Raise } from '../format';
import type { Ways } from './people';
import * as S from './stuffs';
import type { Dye } from './stuffs';
import { SWEEP } from './water';

export interface Thing {
  /** The ground it takes. */
  long: number; deep: number;
  /** Feet of the opening in front, if this is a piece of ground with a fence or a wall round it. */
  gate?: number;
  put(b: Raise, ways: Ways): void;
}
/** Puts a part down in a dye. */
export const lay = (b: Raise, name: string, [mat, shade]: Dye, x: number, y: number, z: number, how: How = {}) => b.put(name, mat, x, y, z, { ...how, shade: shade * (how.shade ?? 1) });
const COATS: readonly Dye[] = [[S.OAK[0], 0.75], [S.ASH[0], 0.8], [S.OLD[0], 0.35]];

/** A stall: boards on trestles under a striped awning, and its goods. */
function stall(b: Raise, { cloth }: Ways, goods: (b: Raise) => void, roofed = true) {
  const c = b.pick(cloth);
  lay(b, 'counter', S.ASH, 0, 0, 0.4); goods(b.from(0, 2.9, 0.4));
  if (!roofed) return;
  lay(b, 'stall-poles', S.OAK, 0, 0, 0, { seen: 2 }); lay(b, 'stall-cloth', c[0], 0, 6.72, 0, { seen: 7 }); lay(b, 'stall-cloth-b', c[1], 0, 6.72, 0, { seen: 7 });
}
const GREENS: readonly Dye[] = [S.RED, S.LEAF, S.ORANGE, S.OCHRE, S.CREAM];
const fruit = (b: Raise) => { const one = Math.floor(b.rng() * 5); lay(b, 'baskets', S.HEMP, 0, 0, 0); lay(b, 'produce', GREENS[one], 0, 0, 0); lay(b, 'produce-b', GREENS[(one + 2) % 5], 0, 0, 0); };
const bread = (b: Raise) => lay(b, 'loaves', S.ORANGE, 0, 0, 0, { shade: 0.75 });
const fish = (b: Raise) => lay(b, 'fish', S.STEEL, 0, 0, 0);
const bolts = (b: Raise) => { const all = [S.RED, S.BLUE, S.GREEN, S.OCHRE, S.PURPLE, S.LINEN], one = Math.floor(b.rng() * 6); ['a', 'b', 'c'].forEach((k, i) => lay(b, `bolts-${k}`, all[(one + i * (one % 2 ? 1 : 2)) % 6], 0, 0, 0)); };
const pots = (b: Raise) => lay(b, 'pots', b.pick([S.BRICK, S.CREAM, S.BLUE]), 0, 0, 0);
const blades = (b: Raise) => lay(b, 'blades', S.STEEL, 0, 0, 0);
const GOODS = [fruit, bread, bolts, pots, fruit];
const barrow = (b: Raise, load: (b: Raise) => void) => { lay(b, 'barrow', S.ASH, 0, 0, 0); load(b.from(-0.4, 2.3, 0)); };
/** Goods made for a counter of 8 by 3, as many as go on a barrow. */
const few = (name: string, dye: Dye) => (b: Raise) => lay(b, name, dye, 0, 0, 0, { size: [6.2, undefined, 2.35] });
const flame = (b: Raise, x: number, y: number, z: number, k = 1) => b.put('flame', 'glow', x, y, z, { size: [0.8 * k, 1.5 * k, 0.8 * k], seen: 1.5 });
/** A closed chair at rest, its poles beside it in their loops, and the small pennant of a House if it has one. */
export function sedan(b: Raise, dye: Dye, gilt: Dye) { lay(b, 'sedan-chair', dye, 0, 0, 0, { seen: 4 }); lay(b, 'chair-curtains', S.LINEN, 0, 3.15, 0); lay(b, 'chair-poles', gilt, 0, 2, 0); }

const TURF: Dye = [GRASS, 1];
/** Rows of graves inside a fence or a wall, the oldest at the back, with a way in from the front. Each follows the ground. */
function graves(b: Raise, head: Dye | undefined, walled: boolean) {
  const bay = walled ? 8 : 9, side = (x: number, z: number, turn: number, long: number, gate = false) => {
    const n = Math.round(long / bay), one = long / n;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * one - long / 2; if (gate && Math.abs(u) < one * 0.6) continue; const at = b.from(x, 0, z, turn).apart(u, 0); if (walled) lay(at, 'stone-wall', head ?? S.GRAY, 0, 0, 0, { size: [one, 3.5, 1.7], seen: 5 }); else lay(at, 'fence', S.ASH, 0, 0, 0, { size: [one], seen: 5 }); }
  };
  side(0, -26, 0, 75); side(0, 26, 0, 75, true); side(-37.3, 0, Math.PI / 2, 51); side(37.3, 0, Math.PI / 2, 51);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) {
    const age = 1 - r / 3, x = (i - 4.5) * 7.1 + b.between(-0.7, 0.7), z = -18 + r * 11.5 + b.between(-0.6, 0.6);
    if (b.rng() > 0.94 - 0.5 * (r / 3) ** 2 || (r > 1 && (i === 4 || i === 5) && b.rng() < 0.8)) continue;
    const at = b.apart(x, z, b.between(-0.06, 0.06));
    lay(at, 'grave', TURF, 0, 0, 0.6, { size: [2.7, 0.9 - 0.5 * age, 6.6], shade: 1.06, seen: 3 });
    if (head) lay(at, 'headpiece', head, 0, 0, -3.3, { size: [2, b.between(2.9, 3.6) * (1 - 0.2 * age), walled ? 0.4 : 0.3], turn: b.between(-0.1, 0.1), shade: b.between(0.8, 1.05), seen: 2 });
  }
}
const washTank = (b: Raise, { stone }: Ways, dry = false) => { lay(b, 'wash-tank', stone, 0, 0, 0, { seen: 4 }); if (!dry) for (const [x, w] of [[-3.3, 9.3], [5.05, 5.6]] as const) b.put('box', S.WATER[0], x, 0.3, 0, { size: [w, 0.9, 3.96], seen: 3 }); lay(b, 'wash-roof', S.OLD, 0, 0, 0, { seen: 9, shade: b.between(1, 1.2) }); };

const PENNED: readonly (readonly [string, Dye, number])[] = [['beast-sheep', S.CREAM, 6], ['beast-sheep', S.CREAM, 6], ['beast-goat', S.OLD, 5], ['beast-pig', S.SAND, 4]];

export const THINGS = {
  // ---------- To buy ----------
  stall: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, b.pick(GOODS)) },
  fruit: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, fruit) },
  bread: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, bread) },
  cloth: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, bolts) },
  pots: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, pots) },
  blades: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, blades) },
  fish: { long: 12.5, deep: 7.8, put: (b, w) => stall(b, w, fish) },
  /** Goods on a table under the sky. */
  tray: { long: 10, deep: 4, put: (b, w) => stall(b, w, b.pick(GOODS), false) },
  barrow: { long: 10, deep: 4.2, put: (b) => { const d = b.pick(GREENS); barrow(b, (at) => { lay(at, 'produce', d, 0, -0.35, 0, { size: [6.2, undefined, 2.35] }); lay(at, 'produce-b', b.pick(GREENS), 0, -0.35, 0, { size: [6.2, undefined, 2.35] }); }); } },
  /** Hot pies off a charcoal grill. */
  pies: { long: 10, deep: 4.2, put: (b) => barrow(b, (at) => { lay(at, 'grill', S.IRON, -1.1, 0, 0); at.put('flame', 'glow', -1.1, 0.72, 0, { size: [1.15, 1, 1.15], shade: 0.35, seen: 0.6 }); lay(at, 'pie-stack', S.ORANGE, 1.5, 0, 0, { shade: 0.9 }); }) },
  grinder: { long: 10, deep: 4.2, put: (b) => barrow(b, (at) => { few('blades', S.STEEL)(at); }) },
  /** Beasts for sale behind woven hurdles. */
  pen: { long: 17, deep: 11, put: (b) => {
    for (const s of [-1, 1]) { for (const k of [-4, 4]) lay(b, 'hurdle', S.ASH, k, 0, s * 5); lay(b, 'hurdle', S.ASH, s * 8, 0, 0, { size: [9.6, undefined, undefined], turn: Math.PI / 2 }); }
    const [kind, dye, most] = b.pick(PENNED), n = Math.floor(b.between(1, most + 1));
    for (let i = 0; i < n; i++) lay(b, kind, dye, -5.2 + (i % 3) * 5.2, 0, i < 3 ? -2.2 : 2.2, { turn: b.between(-0.4, 0.4) + (b.rng() < 0.5 ? Math.PI : 0), shade: b.between(0.9, 1.1), seen: 3 });
  } },
  coop: { long: 6.5, deep: 3.6, put: (b) => lay(b, 'coop', S.HEMP, 0, 0, 0) },
  // ---------- On its way ----------
  porter: { long: 10, deep: 3.6, put: (b) => { lay(b, 'hand-barrow', S.ASH, 0, 0, 0); lay(b, 'barrel', S.OAK, -0.6, 1.65, 0, { size: [1.9, 2.5, 1.9] }); lay(b, 'barrel', S.OAK, 1.4, 1.85, 0, { size: [1.9, 2.5, 1.9] }); } },
  cart: { long: 18, deep: 8, put: (b) => { lay(b, 'cart', S.ASH, 0, 0, 0); lay(b, 'sacks', S.SAND, -1.8, 3.1, 0, { size: [7, 3.2, 3.9] }); } },
  sledge: { long: 9, deep: 4, put: (b) => { lay(b, 'sledge', S.ASH, 0, 0, 0); lay(b, 'sacks', S.SAND, 0.4, 0.9, 0, { size: [6.2, 3.1, 3.9] }); } },
  sedan: { long: 14, deep: 4.5, put: (b, w) => sedan(b.from(0, 0, 0, Math.PI / 2), b.pick([S.BLUE, S.RED, S.SOOT, w.cloth[0][0]]), S.GOLD) },
  horse: { long: 9, deep: 4, put: (b) => { lay(b, 'hitchrail', S.OAK, 0, 0, -1.3); lay(b, 'beast-horse', b.pick(COATS), 0.6, 0, 1, { seen: 5 }); } },
  // ---------- Kept by the door ----------
  barrels: { long: 7, deep: 5, put: (b) => { for (const [x, z] of [[-2.2, -1], [0.2, -1.1], [-1, 1.1], [2.5, -0.8]] as const) lay(b, 'barrel', S.OAK, x, 0, z, { shade: b.between(0.9, 1.15) }); } },
  barrel: { long: 3, deep: 3, put: (b) => lay(b, 'barrel', S.OAK, 0, 0, 0) },
  /** A barrel under the eaves. */
  rain: { long: 3.4, deep: 3.4, put: (b) => { lay(b, 'barrel', S.OLD, 0, 0, 0, { size: [2.8, 3.8, 2.8] }); } },
  sacks: { long: 9, deep: 6, put: (b) => lay(b, 'sacks', S.SAND, 0, 0, 0) },
  crates: { long: 11, deep: 8.5, put: (b) => lay(b, 'crates', S.ASH, 0, 0, 0) },
  hay: { long: 10, deep: 8, put: (b) => lay(b, 'hay', S.CREAM, 0, 0, 0, { shade: 0.9 }) },
  firewood: { long: 8, deep: 3, put: (b) => lay(b, 'woodpile', S.ASH, 0, 0, 0) },
  bench: { long: 7, deep: 3, put: (b) => lay(b, 'bench', S.ASH, 0, 0, 0) },
  'stone-bench': { long: 8, deep: 3, put: (b, w) => lay(b, 'stone-bench', w.stone, 0, 0, 0) },
  tub: { long: 4.4, deep: 4, put: (b) => { lay(b, 'tub', S.OAK, 0, 0, 0); lay(b, 'bush', ['leaf', 1], 0, 1.3, 0); } },
  /** A great jar with something green in it. */
  'jar-tub': { long: 4.4, deep: 4, put: (b) => { lay(b, 'tub', S.BRICK, 0, 0, 0, { size: [2.6, 2.6, 2.6] }); lay(b, 'bush', ['leaf', 1], 0, 1.7, 0, { size: [2.8, 2.9, 2.8] }); } },
  mounting: { long: 4, deep: 3.5, put: (b) => lay(b, 'mounting-block', S.GRAY, 0, 0, 0, { turn: Math.PI / 2 }) },
  /** A stone post with an iron ring. */
  hitch: { long: 2.4, deep: 2, put: (b) => { lay(b, 'hitching-stone', S.GRAY, 0, 0, 0); lay(b, 'ring', S.IRON, 0, 2.5, 0.5); } },
  rail: { long: 10, deep: 2.5, put: (b) => lay(b, 'hitchrail', S.OAK, 0, 0, 0) },
  trough: { long: 8, deep: 3.5, put: (b, w) => lay(b, 'trough', w.stone, 0, 0, 0) },
  bollard: { long: 2.4, deep: 2, put: (b, w) => lay(b, 'bollard', w.stone, 0, 0, 0) },
  planks: { long: 4, deep: 12.5, put: (b) => lay(b, 'planks', S.OLD, 0, 0, 0) },
  // ---------- For everybody ----------
  lamp: { long: 2.5, deep: 2.2, put: (b) => { lay(b, 'lamp-post', S.IRON, 0, 0, 0, { seen: 5 }); flame(b, 0, 10.25, 0, 0.72); } },
  /** One so tall that it takes a ladder to light it. */
  'tall-lamp': { long: 2.5, deep: 2.2, put: (b) => { lay(b, 'lamp-pole', S.IRON, 0, 0, 0, { seen: 6 }); flame(b, 0, 13.25, 0); } },
  'wall-fountain': { long: 8, deep: 4, put: (b, w) => { const at = b.from(0, 0, -2); lay(at, 'wall-fountain', w.stone, 0, 0, 0); lay(at, 'bronze-fish', S.BRONZE, 0, 3.6, 0.1); lay(at, 'spout', S.WATER, 0, 1.75, 1.95, { size: [undefined, undefined, 0.86], shade: 1.15 }); lay(at, 'basin-water', S.WATER, 0, 1.6, 1.75, { size: [9.9, undefined, 9.9], seen: 2 }); } },
  pump: { long: 4.5, deep: 5, put: (b) => lay(b, 'pump', S.OAK, 0, 0, 0) },
  /** A well under a small roof, with a roller and a crank. */
  well: { long: 7.6, deep: 7, put: (b, w) => { const dye = b.rng() < 0.5 ? S.OLD : S.OAK; lay(b, 'well-ring', w.stone, 0, 0, 0, { seen: 4 }); lay(b, 'well-frame', S.OAK, 0, 2.9, 0, { seen: 3 }); lay(b, 'well-roof', dye, 0, 7.5, 0, { seen: 6, shade: b.between(0.9, 1.1) }); } },
  /** One with a bow of iron over it, in a land where no roof has to keep the snow out. */
  'bow-well': { long: 7, deep: 7, put: (b, w) => { lay(b, 'well-ring', w.stone, 0, 0, 0, { seen: 4 }); lay(b, 'well-bow', S.IRON, 0, 2.9, 0, { seen: 2 }); lay(b, 'well-bucket', S.OAK, 0, 3.05, 0, { seen: 1.4 }); } },
  /** One with a long pole that lifts the bucket. */
  'sweep-well': { long: 16, deep: 7, put: (b, w) => { lay(b, 'well-ring', w.stone, SWEEP - 1.4, 0, 0, { seen: 4 }); lay(b, 'well-sweep', S.OAK, -1.4, 0, 0, { seen: 7 }); } },
  /** A washing place, and the same where nobody is left to wash. */
  washing: { long: 22.4, deep: 12.5, put: (b, w) => { washTank(b, w); lay(b, 'rinsed', b.pick([S.LINEN, S.LINEN, S.SAND, S.BLUE]), 0, 0, 0, { seen: 2.5 }); for (const x of [-9.9, 9.9]) lay(b, 'hamper', S.HEMP, x, 0, b.between(-2, 2), { seen: 2 }); } },
  'dry-tank': { long: 21.5, deep: 12.5, put: (b, w) => washTank(b, w, true) },
  /** The town's own, for whoever doubts a seller's. */
  scales: { long: 9, deep: 7.6, put: (b) => { lay(b, 'balance', S.IRON, 0, 0, 1.9, { seen: 2.5 }); lay(b, 'weights', S.IRON, 2.6, 0, 3, { shade: 0.8 }); lay(b, 'sacks', S.SAND, 0, 0, -1.6, { size: [6.2, 3.1, 3.9] }); } },
  notices: { long: 9, deep: 3, put: (b) => { lay(b, 'notice-board', S.OAK, 0, 0, 0); lay(b, 'notices', S.SNOW, 0, 2.6, 0); } },
  sentry: { long: 6.5, deep: 5.5, put: (b) => lay(b, 'sentry-box', S.ASH, 0, 0, 0) },
  poles: { long: 7, deep: 2.5, put: (b) => lay(b, 'pole-rack', S.OAK, 0, 0, 0) },
  /** Where a town buries its dead: under carved boards, as in the Two Rivers, under stones, or with nothing but grass. */
  graves: { long: 76, deep: 54, gate: 18, put: (b) => graves(b, S.OLD, false) },
  'stone-graves': { long: 76, deep: 54, gate: 8, put: (b, w) => graves(b, w.stone, true) },
  'bare-graves': { long: 76, deep: 54, gate: 18, put: (b) => graves(b, undefined, false) },
} satisfies Record<string, Thing>;
export type ThingName = keyof typeof THINGS;
