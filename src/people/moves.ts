// What people do: each a movement that comes round again. Shares of a turn in, a stance out. See human.ts for the measures.
import { Joints, bake, type Move, type V } from './rig';
import { FRAMES, bonesOf, measures, pose, type Arm, type Foot, type Frame, type Stance } from './human';

const TAU = Math.PI * 2, wave = (t: number, by = 1, late = 0) => by * Math.sin((t + late) * TAU), ease = (t: number) => t * t * (3 - 2 * t);
const planted = (x = 0, z = 0, out = 8): Foot => ({ at: [x, 0, z], out });

/** Half of a step, in lengths of the leg, and the share of a round that each foot is down. */
const STEP = 0.35, DOWN = 0.6;
function step(t: number): Foot {
  const u = ((t % 1) + 1) % 1;
  if (u < DOWN) { const k = u / DOWN; return { at: [-0.03, 0, STEP * (1 - 2 * k)], heel: k < 0.16 ? -16 * (1 - k / 0.16) : k > 0.62 ? 40 * ease((k - 0.62) / 0.38) : 0 }; }
  const k = (u - DOWN) / (1 - DOWN);
  return { at: [-0.03, 0.05 * Math.sin(k * Math.PI), STEP * (2 * ease(k) - 1)], heel: 40 * (1 - ease(Math.min(1, k * 1.5))) - 16 * ease(Math.max(0, k * 2 - 1)) };
}
/** Feet that a figure of this height covers in one round of walking. */
export const strideOf = (frame: Frame, tall: number): number => ((2 * STEP) / DOWN) * (measures[frame].hip - measures[frame].ankle) * tall;
const walking = (t: number, rest: Partial<Stance> = {}): Stance => {
  const s = wave(t, 1, 0.22);
  return {
    hips: 0.955 + 0.014 * Math.cos((t - 0.3) * 2 * TAU), shift: [wave(t, 0.018, -0.05), 0, 0], pelvis: [2, -4 * s, wave(t, 1.5)], waist: [1, 3 * s, 0], chest: [1, 5 * s, 0], head: [-2, -3 * s, 0],
    left: { fwd: -20 * s, bend: 20 - 8 * s }, right: { fwd: 20 * s, bend: 20 + 8 * s }, footL: step(t), footR: step(t + 0.5), cape: [7, 10 + wave(t, 3, 0.1)], ...rest,
  };
};
const standing = (t: number, rest: Partial<Stance> = {}): Stance => {
  const b = wave(t, 1);
  return { hips: 0.985, shift: [0.03, 0, 0], pelvis: [0, 0, -2], waist: [0.5 * b, 0, 2], chest: [0.8 * b, 0, 1], head: [0, wave(t, 6, 0.3), 0], left: { fwd: 2, out: 3, bend: 12 + b }, right: { fwd: -2, out: 4, bend: 16 + b }, footL: planted(-0.02, 0), footR: planted(0.03, 0.06, 16), ...rest };
};
/** Feet under the shoulders, as on somebody else's. */
const SQUARE: Partial<Stance> = { shift: [0, 0, 0], pelvis: [0, 0, 0], waist: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], footL: planted(0.07, 0, 10), footR: planted(0.07, 0, 10) };
const holding: V = [0.3, -0.56, 0.5];

/** Each with the seconds that one round takes. */
const moves = {
  stand: [5, (t) => standing(t)],
  /** Telling somebody something, with the hands. */
  talk: [4, (t) => standing(t, { head: [2, wave(t, 7), wave(t, 2, 0.2)], right: { to: [0.26, -0.42 + wave(t, 0.06, 0.1), 0.52 + wave(t, 0.05)] }, left: { to: [0.3, -0.58 + Math.max(0, wave(t, 0.14, 0.4)), 0.42] } })],
  /** Arms folded, listening. */
  listen: [6, (t) => standing(t, { left: { to: [0.0, -0.44, 0.33], elbow: [1, -0.6, 0] }, right: { to: [0.02, -0.5, 0.4], elbow: [1, -0.6, 0] }, head: [3, wave(t, 4), 3] })],
  walk: [1.1, (t) => walking(t)],
  /** Going round in a dance, with light steps and the arms out and up. */
  dance: [1, (t) => { const s = wave(t, 1, 0.22), up = wave(t * 2, 0.08); return walking(t, { chest: [-3, 12 * s, 3 * s], head: [-4, -8 * s, 4 * s], left: { to: [0.62, 0.12 + up, 0.24] }, right: { to: [0.62, 0.12 - up, 0.24] } }); }],
  /** Playing a flute that is held before the mouth, with a foot that keeps time. */
  pipe: [1, (t) => standing(t, { chest: [2, wave(t, 3), 0], head: [6, wave(t, 3, 0.1), wave(t, 2)], left: { to: [-0.02, -0.06, 0.42], elbow: [1, -0.7, 0] }, right: { to: [0.0, -0.3, 0.52], elbow: [1, -0.7, 0] }, tool: { both: true } })],
  /** Walking with something in both arms. */
  carry: [1.15, (t) => walking(t, { chest: [-2, 2 * wave(t), 0], left: { to: holding }, right: { to: holding } })],
  /** Walking with a load on the right shoulder, one hand up to hold it. */
  shoulder: [1.15, (t) => walking(t, { chest: [3, 2 * wave(t), -3], neck: [0, 0, 7], right: { to: [0.3, 0.16, 0.3], elbow: [0.7, -0.5, 0.4] } })],
  /** Walking with a shaft upright in the right hand, set down at every second step. */
  staff: [1.15, (t) => walking(t, { right: { to: [0.42, -0.23 + 0.05 * Math.max(0, wave(t)), 0.44 + 0.13 * Math.cos(t * TAU)] }, tool: { nod: 3 + 9 * Math.cos(t * TAU) } })],
  /** One hand on the hip, and the other on the hilt of a sword. */
  proud: [6, (t) => standing(t, { chest: [-3 + 0.6 * wave(t), 0, 0], head: [-2, wave(t, 8, 0.3), 0], left: { to: [0.3, -0.72, 0.16], elbow: [0.6, -0.4, -0.7] }, right: { to: [0.06, -0.66, 0.06], elbow: [1, -0.1, -0.5] }, footR: planted(0.06, 0.02, 18) })],
  /** Standing with something in both arms. */
  hold: [5, (t) => standing(t, { left: { to: holding }, right: { to: holding } })],
  /** Standing at a table or over a pot, both hands at work. */
  knead: [1.7, (t) => standing(t, { hips: 0.97, pelvis: [6, 0, 0], waist: [8, wave(t, 3), 0], chest: [6 + wave(t, 3), 0, 0], neck: [10, 0, 0], head: [6, wave(t, 3, 0.2), 0], left: { to: [0.16 + wave(t, 0.06), -0.6, 0.58 + wave(t, 0.08, 0.25)] }, right: { to: [0.16 + wave(t, 0.06, 0.5), -0.6, 0.58 + wave(t, 0.08, 0.75)] } })],
  /** On guard, with a shaft beside the right foot. */
  guard: [6, (t) => standing(t, { shift: [0, 0, 0], pelvis: [0, 0, 0], waist: [0, 0, 0], chest: [-2 + 0.6 * wave(t), 0, 0], footL: planted(0.05, 0, 12), footR: planted(0.05, 0, 12), head: [0, wave(t, 9), 0], right: { to: [0.48, -0.36, 0.42] }, left: { fwd: -4, out: 6, bend: 18 }, tool: {} })],
  /** On a bench a foot and a half high. */
  sit: [5, (t) => ({ hips: 0.6, shift: [0, 0, -0.35], pelvis: [-4, 0, 0], waist: [5, 0, 0], chest: [3 + wave(t, 0.8), 0, 0], head: [0, wave(t, 8), 0], left: { to: [0.16, -0.7, 0.52] }, right: { to: [0.18, -0.68, 0.5] }, footL: planted(0.03, 0.12), footR: planted(0.05, 0.05), cape: [0, 0] })],
  /** On such a bench with the forearms on a table two and a half feet high, and now and then a word. */
  lean: [7, (t) => ({ hips: 0.6, shift: [0, 0, -0.35], pelvis: [6, 0, 0], waist: [9, 0, 0], chest: [8 + wave(t, 1), wave(t, 3), 0], head: [-4, wave(t, 14, 0.2), 0], left: { to: [0.0, -0.44, 0.6], elbow: [1, -0.5, 0] }, right: { to: [0.06, -0.42 + Math.max(0, wave(t, 0.16)) * 1.1, 0.64], elbow: [1, -0.5, 0] }, footL: planted(0.03, 0.14), footR: planted(0.05, 0.02), cape: [0, 0] })],
  /** Down on the heels, as Aiel do for hours. */
  squat: [5, (t) => ({ hips: 0.31, shift: [0, 0, -0.14], pelvis: [14, 0, 0], waist: [12, 0, 0], chest: [6 + wave(t, 0.8), 0, 0], neck: [-12, 0, 0], head: [-12, wave(t, 9), 0], left: { to: [0.24, -0.5, 0.66] }, right: { to: [0.24, -0.52, 0.64] }, footL: { at: [0.12, 0, 0.06], heel: 22, out: 20 }, footR: { at: [0.12, 0, -0.06], heel: 26, out: 20 }, cape: [-8, -8] })],
  /** Working the ground with a long-handled tool, both hands on it. */
  hoe: [2.1, (t) => { const k = ease(0.5 - 0.5 * Math.cos(t * TAU)), d = 1 - k; return { hips: 0.93 - 0.05 * d, shift: [0, 0, -0.06 * d], pelvis: [10 + 10 * d, -8, 0], waist: [6 + 8 * d, -4, 0], chest: [6 + 8 * d, 0, 0], neck: [6, 0, 0], left: { to: [0.06, -0.62 + 0.3 * k, 0.66] }, right: { to: [0.3, -0.52 + 0.1 * k, 0.26] }, footL: planted(0.03, 0.24), footR: planted(0.06, -0.16, 22), tool: { both: true } }; }],
  /** Striking on an anvil or a stake. The left hand holds the piece. */
  hammer: [1.5, (t) => { const k = t < 0.62 ? ease(t / 0.62) : 1 - ease((t - 0.62) / 0.38) ** 2; return { hips: 0.95, pelvis: [5, 0, 0], waist: [8 - 4 * k, -8 * k, 0], chest: [8 - 6 * k, -10 * k, 0], neck: [8, 6 * k, 0], left: { to: [0.16, -0.6, 0.56] }, right: { to: [0.24 + 0.12 * k, -0.52 + 0.72 * k, 0.6 - 0.24 * k], elbow: [0.8, -0.4, -0.3] }, footL: planted(0.05, 0.14), footR: planted(0.08, -0.12, 20), tool: { nod: 82 - 92 * k } }; }],
  /** What only showfolk do: see SHOW. Keeping six balls in a circle. */
  juggle: [2.4, (t) => standing(t, { head: [-10, 0, 0], left: { to: [0.3, -0.48 + wave(t * 6, 0.07), 0.55] }, right: { to: [0.3, -0.48 + wave(t * 6, 0.07, 0.5), 0.55] }, load: { at: [0, 0.16, 0.62], spin: 360 * t } })],
  /** The arms held out, and swaying a little. */
  balance: [3.5, (t) => standing(t, { ...SQUARE, left: { to: [0.93, 0.06 + wave(t, 0.07), 0.1], elbow: [0, 0, -1] }, right: { to: [0.93, 0.06 - wave(t, 0.07), 0.1], elbow: [0, 0, -1] } })],
  /** With somebody on the shoulders, whose ankles one holds. */
  prop: [5, (t) => standing(t, { ...SQUARE, left: { to: [0.3, 0.27, 0.1], elbow: [1, -0.3, 0.2] }, right: { to: [0.3, 0.27, 0.1], elbow: [1, -0.3, 0.2] } })],
  /** Along a rope, one foot before the other and the arms out. */
  teeter: [1.5, (t) => { const s = wave(t, 0.1), line = (f: Foot): Foot => ({ ...f, at: [-0.1, f.at[1], f.at[2]], out: 0 }); return walking(t, { chest: [0, 0, wave(t, 3)], left: { to: [0.92, 0.08 + s, 0.12], elbow: [0, 0, -1] }, right: { to: [0.92, 0.08 - s, 0.12], elbow: [0, 0, -1] }, footL: line(step(t)), footR: line(step(t + 0.5)) }); }],
  /** Side on to the mark, with a bow drawn. */
  draw: [6, (t) => standing(t, { shift: [0, 0, 0], pelvis: [0, -78, 0], waist: [0, 0, 0], chest: [0, 0, 0], neck: [0, 30, 0], head: [0, 42, 0], left: { to: [0.98, 0.07, 0.08], elbow: [0, -1, 0] }, right: { to: [-0.02, 0.12, 0.3], elbow: [1, 0.1, -0.3] }, footL: { at: [-0.1, 0, 0.3], out: -40 }, footR: { at: [-0.1, 0, -0.3], out: 80 }, tool: { both: true } })],
  /** On the knees at a tank a foot and a half deep, rubbing something up and down the slope of its stone. */
  wash: [1.7, (t) => { const k = 0.5 - 0.5 * Math.cos(t * TAU); return { hips: 0.53, shift: [0, 0, -0.06], pelvis: [12 + 4 * k, 0, 0], waist: [12 + 5 * k, 0, 0], chest: [10 + 4 * k, 0, 0], neck: [4, 0, 0], head: [2, wave(t, 2), 0], left: { to: [0.11, -0.24 + 0.26 * k, 0.56 + 0.3 * k] }, right: { to: [0.11, -0.22 + 0.26 * k, 0.62 + 0.3 * k] }, footL: { at: [0.02, 0, -0.5], heel: 62 }, footR: { at: [0.02, 0, -0.46], heel: 62 }, cape: [0, 0] }; }],
  /** Both hands on the handle of a crank before the chest, leaning into it and back. */
  crank: [2.6, (t) => { const a = t * TAU, lean = wave(t, 1); return standing(t, { hips: 0.96, shift: [0, 0, 0.02 * lean], pelvis: [3 + 2 * lean, 0, 0], waist: [3 + 2 * lean, 0, 0], chest: [3, 0, 0], head: [4, wave(t, 4, 0.2), 0], left: { to: [0.05 + 0.07 * Math.cos(a), 0.1 + 0.07 * Math.sin(a), 0.68], elbow: [0.8, -0.7, 0] }, right: { to: [0.09 - 0.07 * Math.cos(a), 0.1 + 0.07 * Math.sin(a), 0.68], elbow: [0.8, -0.7, 0] }, footL: planted(0.03, 0.22), footR: planted(0.05, -0.14, 20) }); }],
  /** In the saddle, the reins in the hands. The seat is where the hips are. */
  ride: [0.9, (t) => { const b = wave(t * 2, 0.012); return { hips: 1, shift: [0, b, 0], pelvis: [2, 0, 0], waist: [3 + b * 90, 0, 0], chest: [0, 0, 0], left: { to: [0.1, -0.56 - b, 0.52] }, right: { to: [0.14, -0.58 - b, 0.5] }, footL: { at: [0.31, 0.3, 0.16], heel: -8, out: 22 }, footR: { at: [0.31, 0.3, 0.16], heel: -8, out: 22 }, cape: [6, 9] }; }],
} satisfies Record<string, [number, (t: number) => Stance]>;
export type MoveName = keyof typeof moves;
export const MOVES = Object.keys(moves) as MoveName[];
/** Seconds in one round. */
export const roundOf = (m: MoveName): number => moves[m][0];
export const walks = (m: MoveName): boolean => m === 'walk' || m === 'teeter' || m === 'dance' || m === 'carry' || m === 'shoulder' || m === 'staff';
export const stanceAt = (m: MoveName, t: number): Stance => moves[m][1](t);
/** Feet from the middle of a seat to between the feet of whoever sits there. */
export const LAP = 0.85;
/** How high the seat is above the ground under the feet, in heights of the figure: for a bench or a saddle. */
export const seatOf = (frame: Frame, m: MoveName): number => { const { hip, ankle } = measures[frame]; return ankle + (stanceAt(m, 0).hips ?? 1) * (hip - ankle) - 0.055; };

/** How high the right hand holds a shaft that stands on the ground, in heights of the figure: for `guard` and `staff`. */
export const gripOf = (frame: Frame): number => (frame === 'elder' ? 0.632 : frame === 'child' ? 0.675 : 0.707);

/** What showfolk do, and the work at wells and washing places, is only baked for a man and a woman, as every row of the table costs memory on every page with people. Anybody
 *  else does the nearest plain thing. */
const SHOW: Partial<Record<MoveName, MoveName>> = { juggle: 'stand', balance: 'stand', prop: 'stand', draw: 'stand', teeter: 'walk', wash: 'stand', crank: 'stand' };
const PLAIN = MOVES.filter((m) => !(m in SHOW)), ACTS = Object.keys(SHOW) as MoveName[], ACTORS: readonly Frame[] = ['man', 'woman'];

/** Every movement of every frame, one table after another: see placeOf(). */
export function bakeAll(): Float32Array[] {
  const table = (f: Frame, which: readonly MoveName[]) => bake(bonesOf(f), which.map((m): Move => (j: Joints, t) => pose(j, f, stanceAt(m, t))));
  return [...FRAMES.map((f) => table(f, PLAIN)), ...ACTORS.map((f) => table(f, ACTS))];
}
/** Which row of movements in the joined table. */
export const placeOf = (frame: Frame, m: MoveName): number => {
  const plain = SHOW[m];
  if (!plain) return FRAMES.indexOf(frame) * PLAIN.length + PLAIN.indexOf(m);
  return ACTORS.includes(frame) ? FRAMES.length * PLAIN.length + ACTORS.indexOf(frame) * ACTS.length + ACTS.indexOf(m) : placeOf(frame, plain);
};
export type { Arm };
