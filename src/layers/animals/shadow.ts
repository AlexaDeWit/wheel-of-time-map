// Where the creatures of the Shadow walk, and when. The books say at which place and in which chapter people met them. How many of
// them are drawn, how they stand about and how far off they are is ours: a fist is 100 to 200 Trollocs, and where the books have
// thousands we show some of the nearest. They come and go with the map's date, so that nobody meets them before the story does.
import { at, type When } from '../../story/when';
import { hashText, seeded } from '../settlements/random';
import type { Kept } from './homes';
import type { Habits, Patch } from './mind';

/** Trollocs, by the beast that shows in their faces. Those of one kind keep together, as their bands do. */
export const TROLLOCS = ['trolloc-wolf', 'trolloc-ram', 'trolloc-goat', 'trolloc-boar', 'trolloc-eagle', 'trolloc-bear'] as const;
/** Restless, and never in step. By night they hunt. */
const LOITER: Habits = { stand: [6, 1, 5], walk: [4, 4, 14] }, HUNT: Habits = { stand: [2, 1, 2], walk: [6, 6, 20], run: [2, 8, 20] };
/** A Fade stands still and watches. */
const WATCH: Habits = { stand: [7, 2, 8], walk: [2, 4, 12] }, COURSE: Habits = { trot: [6, 10, 30], gallop: [3, 10, 24], stand: [1, 1, 2] };

/** Feet from the middle of a place on the map, x east and z south. */
type Off = readonly [x: number, z: number];
interface Met { /** A place on the map. */ at: string; off: readonly Off[]; from: When; /** The last chapter in which they are there. */ until: When; /** Only after dark. */ night?: boolean }
interface Band extends Met { /** Trollocs to each band, and how many Fades drive it. */ many: number; fades: number }
interface Sky extends Met { beast: 'draghkar' | 'raven'; many: number; up: readonly [least: number, most: number] }

/** So many points on part of a circle round a place, from one bearing to another: 0 is north, and a quarter of a turn is east. */
const arc = (far: number, from: number, to: number, n: number): Off[] => Array.from({ length: n }, (_, i): Off => { const a = (from + ((to - from) * (i + 0.5)) / n) * Math.PI * 2, r = far * (1 + 0.16 * Math.sin(i * 2.4)); return [r * Math.sin(a), -r * Math.cos(a)]; });

export const BANDS: readonly Band[] = [
  // Winternight. They broke in and went, and others came back to search the woods round the farm (EotW 5, 6).
  { at: 'al-thor-farm', off: [[190, -250]], from: at('EotW', 5), until: at('EotW', 6), night: true, many: 16, fades: 1 },
  // Three to five fists close in on the Caemlyn Road, and are driven into the dead city that they fear (EotW 18 to 20).
  { at: 'shadar-logoth', off: arc(8200, 0.1, 0.45, 5), from: at('EotW', 18), until: at('EotW', 20), many: 40, fades: 1 },
  // Out of the night into the camp in the mountains (TDR 5).
  { at: 'mist-camp', off: [[520, 380], [-560, 300]], from: at('TDR', 5), until: at('TDR', 5), night: true, many: 24, fades: 1 },
  // Far into the Waste, where Trollocs are never seen (TSR 37).
  { at: 'imre-stand', off: [[620, 180], [-480, 520]], from: at('TSR', 37), until: at('TSR', 37), night: true, many: 30, fades: 1 },
  // Five hundred come out of the Westwood, and at the last thousands from north and south (TSR 44, 56).
  { at: 'emonds-field', off: [[-3300, -300], [-3200, 500], [-3500, 1200]], from: at('TSR', 44), until: at('TSR', 45), many: 44, fades: 1 },
  { at: 'emonds-field', off: [...arc(3300, -0.1, 0.1, 5), ...arc(3300, 0.4, 0.6, 5)], from: at('TSR', 56), until: at('TSR', 56), many: 44, fades: 1 },
  // A hundred thousand against a manor in Tear (KoD 19, 20).
  { at: 'algarins-manor', off: [...arc(1150, 0, 1, 10), ...arc(1750, 0.04, 1.04, 14)], from: at('KoD', 19), until: at('KoD', 19), many: 44, fades: 1 },
  // The Shadow comes down over the Borderlands: a tower in Kandor, and the hills and plain before Maradon (ToM prologue, 18, 21, 28, 32).
  { at: 'heeth-tower', off: arc(2300, -0.16, 0.16, 8), from: at('ToM', 0), until: at('ToM', 0), many: 44, fades: 1 },
  { at: 'maradon', off: [...arc(9500, -0.14, 0.14, 9), ...arc(12_000, -0.12, 0.12, 9)], from: at('ToM', 18), until: at('ToM', 32), many: 44, fades: 1 },
  // Down the Jehannah Road, onto the Whitecloaks' camp (ToM 41).
  { at: 'jehannah-road-camp', off: arc(6800, 0.05, 0.3, 7), from: at('ToM', 41), until: at('ToM', 41), night: true, many: 44, fades: 1 },
];
/** A pack went by near Perrin's camp in the snow, an hour before anyone found its tracks (CoT 6). The side it ran on is ours. */
const PACKS: readonly Met[] = [{ at: 'malden', off: [[-26_000, -9000]], from: at('CoT', 6), until: at('CoT', 7), night: true }];
export const SKIES: readonly Sky[] = [
  // Ravens by the thousand hunt across the hills for whoever walks there (EotW 29).
  { at: 'artur-hawkwing-statue-ruin', off: [...arc(1500, 0, 1, 5), ...arc(3600, 0.1, 1.1, 8)], from: at('EotW', 29), until: at('EotW', 29), beast: 'raven', many: 80, up: [50, 190] },
  // One Draghkar comes singing to a garden at Tifan's Well (TGH 22), and two into Cold Rocks Hold (TSR 50).
  { at: 'tifans-well', off: [[150, -120]], from: at('TGH', 22), until: at('TGH', 22), night: true, beast: 'draghkar', many: 1, up: [120, 200] },
  { at: 'cold-rocks-hold', off: [[0, 0]], from: at('TSR', 50), until: at('TSR', 50), night: true, beast: 'draghkar', many: 2, up: [260, 380] },
  // Over the fighting at Maradon they fly in clouds, and ravens gather on the heights (ToM 32).
  { at: 'maradon', off: arc(8800, -0.1, 0.1, 3), from: at('ToM', 32), until: at('ToM', 32), beast: 'draghkar', many: 14, up: [220, 520] },
  { at: 'maradon', off: arc(9300, -0.12, 0.12, 3), from: at('ToM', 32), until: at('ToM', 32), beast: 'raven', many: 60, up: [60, 160] },
];

/** One kind of them at a place: how long it is there, and where. */
export interface Dark { at: string; off: Off; from: When; until: When; night: boolean; home: Kept; seed: number }
const ring = (far: number): Patch => ({ spot: (rng) => { const a = rng() * Math.PI * 2, r = far * Math.sqrt(rng()); return [r * Math.cos(a), r * Math.sin(a)]; }, free: (x, z) => Math.hypot(x, z) < far * 1.15 });
const GAP = 9;
/** Everything of the Shadow that the map shows at some date. A band is three kinds of Trollocs side by side, with the Fades behind them. */
export function abroad(): Dark[] {
  const out: Dark[] = [], met = ({ at, from, until, night = false }: Met) => ({ at, from, until, night });
  for (const b of BANDS) b.off.forEach((off, i) => {
    const seed = hashText(`band ${b.at} ${b.from} ${i}`), rng = seeded(seed), first = Math.floor(rng() * 6), turn = rng() * Math.PI * 2, each = Math.ceil(b.many / 3), far = GAP * 0.95 * Math.sqrt(each) + 6;
    for (let k = 0; k < 3; k++) { const a = turn + (k * Math.PI * 2) / 3, r = far * 1.35; out.push({ ...met(b), off: [off[0] + r * Math.cos(a), off[1] + r * Math.sin(a)], seed: seed + k, home: { beast: TROLLOCS[(first + k * 2 + (k >> 1)) % 6], many: each, gap: GAP, habits: LOITER, night: HUNT, patch: ring(far) } }); }
    out.push({ ...met(b), off, seed: seed + 3, home: { beast: 'myrddraal', many: b.fades, gap: 6, habits: WATCH, night: WATCH, patch: ring(far * 0.3) } });
  });
  for (const p of PACKS) p.off.forEach((off, i) => out.push({ ...met(p), off, seed: hashText(`pack ${p.at} ${i}`), home: { beast: 'darkhound', many: 11, gap: 9, habits: COURSE, night: COURSE, patch: ring(420) } }));
  for (const s of SKIES) s.off.forEach((off, i) => out.push({ ...met(s), off, seed: hashText(`sky ${s.at} ${s.beast} ${i}`), home: { beast: s.beast, many: s.many, gap: 1, habits: {}, night: {}, air: { way: s.beast === 'raven' ? 'flock' : 'soar', up: s.up }, patch: { spot: () => [0, 0], free: () => true } } }));
  return out;
}
export const isOut = ({ from, until, night }: Pick<Dark, 'from' | 'until' | 'night'>, now: When, dark: boolean) => Math.floor(now) >= from && Math.floor(now) <= until && (dark || !night);

/** The Two Rivers while bands roam there and burn farms, from Perrin's homecoming until the battle (TSR 29 to 56). Miles round Emond's Field. */
const RAIDED = { x: -1225, y: -608, miles: 34, from: at('TSR', 29), until: at('TSR', 56) };
/** How likely a square is to have a band in it, 0 to 1. In the Blight they are at home (EotW 48, 49). */
export function roaming([x, y]: readonly [number, number], blight: boolean, wooded: number, now: When, dark: boolean): number {
  if (blight) return 0.05;
  return now >= RAIDED.from && now <= RAIDED.until && Math.hypot(x - RAIDED.x, y - RAIDED.y) < RAIDED.miles ? (dark ? 0.03 : 0.012) * (0.3 + wooded) : 0;
}
export const PROWLING = { day: LOITER, night: HUNT, fade: WATCH };
