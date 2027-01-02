// Where animals live that move about: herds at places that are laid out by hand. Feet from the place's middle, x east and z south,
// as in the layouts under src/layers/settlements. The books tell of the flock, the hens and the shaggy mare on the al'Thor
// farm, and of sheep, milk cows and geese round Emond's Field. The rooster is ours, and so are how many there are, where they stand,
// and how each spends its day and night.
import { streamAt } from '../settlements/stream';
import { FOLD, MEADOWS } from '../settlements/waygate-folds';
import type { Air } from './air';
import type { Habits, Patch } from './mind';

export interface Kept { beast: string; many: number; /** Feet between two of them. */ gap: number; patch: Patch; habits: Habits; night: Habits; /** Pieces left off. */ bare?: readonly string[]; /** Which coat, or any. */ coat?: number; /** The way it looks, for one on guard. */ yaw?: number; /** Times its full size. */ size?: number; /** Feet at which it makes off from the camera, and the gait it does that in. */ shy?: readonly [near: number, gait: string]; /** On the wing, and how. */ air?: Air }
export interface Home extends Kept { /** Its place on the map. */ at: string; /** Only for a while: a subject of src/story/changes.ts, as for the parts of a building. */ when?: string }

export const GRAZING: Habits = { graze: [6, 2, 7], stand: [2, 1, 2], walk: [3, 3, 9], lie: [0.5, 5, 14] }, ASLEEP: Habits = { lie: [6, 8, 30], stand: [1, 1, 3], graze: [0.4, 1, 2] };
const PECKING: Habits = { peck: [6, 1, 5], stand: [1, 1, 1], walk: [4, 2, 8] }, ROOSTING: Habits = { stand: [1, 2, 8] };

/** A rectangle round a point. */
const pen = (x: number, z: number, w: number, d: number, but: (x: number, z: number) => boolean = () => false): Patch => ({
  spot: (rng) => [x + (rng() - 0.5) * w, z + (rng() - 0.5) * d], free: (px, pz) => Math.abs(px - x) < w / 2 && Math.abs(pz - z) < d / 2 && !but(px, pz),
});
/** Open ground by a stream, longer from west to east, thickest in the middle. */
const common = (x: number, z: number, wide: number): Patch => ({
  spot: (rng) => { const a = rng() * Math.PI * 2, r = wide * Math.sqrt(rng()); return [x + r * 1.5 * Math.cos(a), z + r * Math.sin(a)]; },
  free: (px, pz) => { const s = streamAt(px); return Math.hypot((px - x) / 1.5, pz - z) < wide && Math.abs(pz - s.z) > s.wide / 2 + 8; },
});

const meadow = (x: number, z: number, wide: number): Patch => ({ spot: (rng) => { const a = rng() * Math.PI * 2, r = wide * Math.sqrt(rng()); return [x + r * Math.cos(a), z + r * Math.sin(a)]; }, free: (px, pz) => Math.hypot(px - x, pz - z) < wide });
/** The same ground, turned round the middle of the place as its scene is. */
const turned = ({ spot, free }: Patch, t: number): Patch => { const c = Math.cos(t), s = Math.sin(t); return { spot: (rng) => { const p = spot(rng); if (!p) return p; const [x, z] = p; return [x * c - z * s, x * s + z * c]; }, free: (x, z) => free(x * c + z * s, z * c - x * s) }; };
/** Deer feed, look up, and move on. */
const WARY: Habits = { graze: [6, 2, 6], stand: [3, 1, 4], walk: [3, 4, 12] };

const farm = { at: 'al-thor-farm', when: 'al-thor-farm' }, aybara = { at: 'aybara-farm', when: 'aybara-farm' }, alSeen = { at: 'al-seen-farm', when: 'al-seen-farm' }, fold = { at: 'ebou-dar-waygate' }, park = { at: 'illian-waygate' }, village = { at: 'emonds-field' };
export const homes: readonly Home[] = [
  { ...farm, beast: 'sheep', many: 16, gap: 4.5, patch: pen(62, 36, 40, 32), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...farm, beast: 'bela', many: 1, gap: 8, patch: pen(-18, 64, 30, 26), habits: GRAZING, night: { stand: [5, 3, 8], lie: [1, 8, 20] }, bare: ['saddle'], coat: 0 },
  { ...farm, beast: 'hen', many: 6, gap: 1.8, patch: pen(-6, 12, 46, 34), habits: PECKING, night: ROOSTING },
  { ...farm, beast: 'rooster', many: 1, gap: 1.8, patch: pen(2, 10, 30, 24), habits: PECKING, night: ROOSTING },
  { ...village, beast: 'sheep', many: 22, gap: 5, patch: common(-430, 96, 58), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...village, beast: 'sheep', many: 46, gap: 5, patch: common(420, 250, 110), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...village, beast: 'cow', many: 9, gap: 10, patch: common(-640, -100, 40), habits: GRAZING, night: ASLEEP },
  { ...village, beast: 'goose', many: 14, gap: 4, patch: common(-190, 48, 23), habits: PECKING, night: ROOSTING },
  // Where the Aybaras keep theirs is a guess, and so is how many.
  { ...aybara, beast: 'sheep', many: 20, gap: 4.5, patch: pen(62, 82, 56, 40), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...aybara, beast: 'hen', many: 9, gap: 1.8, patch: pen(4, 14, 60, 36), habits: PECKING, night: ROOSTING },
  // The books name each of these on the al'Seen farm.
  { ...alSeen, beast: 'sheep', many: 44, gap: 4.4, patch: pen(104, 118, 82, 53), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...alSeen, beast: 'cow', many: 7, gap: 9, patch: pen(-142, 84, 46, 44), habits: GRAZING, night: ASLEEP, coat: 0 },
  { ...alSeen, beast: 'beef', many: 8, gap: 9, patch: pen(-142, 140, 46, 44), habits: GRAZING, night: ASLEEP },
  { ...alSeen, beast: 'pig', many: 9, gap: 4, patch: pen(150, -96, 27, 27), habits: GRAZING, night: ASLEEP },
  { ...alSeen, beast: 'hen', many: 16, gap: 1.8, patch: pen(0, 16, 96, 52), habits: PECKING, night: ROOSTING },
  { ...alSeen, beast: 'goose', many: 12, gap: 3.6, patch: pen(56, 284, 84, 18), habits: PECKING, night: ROOSTING },
  // Shepherds have a fold against the Waygate, and the king has his deer.
  { ...fold, beast: 'sheep', many: 24, gap: 4.5, patch: turned(pen(0, -FOLD.d / 2 - 4, FOLD.w - 14, FOLD.d - 26, (x, z) => z > -24 && Math.abs(x) > 14), FOLD.turn), habits: GRAZING, night: ASLEEP, coat: 0 },
  ...MEADOWS.hinds.map((m, i): Home => ({ ...park, beast: 'hind', many: i ? 9 : 14, gap: 9, patch: turned(meadow(m[0], m[1], m[2]), MEADOWS.turn), habits: WARY, night: WARY })),
  { ...park, beast: 'stag', many: 3, gap: 30, patch: turned(meadow(MEADOWS.stags[0], MEADOWS.stags[1], MEADOWS.stags[2]), MEADOWS.turn), habits: WARY, night: WARY },
];
/** A beast that keeps watch at one spot, and never leaves it. */
export const onWatch = (beast: string, yaw: number, habits: Kept['habits'] = { stand: [1, 4, 9] }): Kept => ({ beast, many: 1, gap: 1, yaw, patch: { spot: () => [0, 0], free: () => true }, habits, night: { stand: [1, 4, 9] } });
