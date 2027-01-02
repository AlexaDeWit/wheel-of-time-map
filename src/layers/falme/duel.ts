// How the two in the sky over Falme fight: a round of blows, each with the stance that both are in when it ends. The people below saw
// one with a sword and one with a staff, and lightning where they met (TGH 47 and 49). Every blow is ours.
import type { Stance } from '../../people/human';
import type { V } from '../../people/rig';

/** Seconds from one stance to the next, and the stances in a fight, after which it begins again. */
export const BLOW = 1.5;
export type Who = 'sword' | 'staff';
const feet = (ahead: number, lunge = 0): Pick<Stance, 'footL' | 'footR' | 'hips' | 'shift'> => ({ hips: 0.93 - 0.1 * lunge, shift: [0, 0, 0.22 * lunge + ahead], footL: { at: [0.1, 0, 0.3 + 0.34 * lunge + ahead], out: 8 }, footR: { at: [0.14, 0, -0.34 + 0.06 * lunge + ahead], out: 42, heel: 10 + 14 * lunge } });
/** Both hands on a hilt there, the blade so far from upright: forward, and to its own left. */
const hilt = (to: V, nod: number, lean = 0): Pick<Stance, 'left' | 'right' | 'tool'> => ({ right: { to }, left: { to: [-to[0] + 0.02, to[1] - 0.1, to[2] - 0.03] }, tool: { nod, lean } });
/** The staff runs from hand to hand. Both are given to their own side. */
const pole = (left: V, right: V): Pick<Stance, 'left' | 'right' | 'tool'> => ({ left: { to: left }, right: { to: right }, tool: { both: true } });
const body = (waist: V, chest: V, head: V = [0, 0, 0]): Pick<Stance, 'pelvis' | 'waist' | 'chest' | 'head'> => ({ pelvis: [3, 0, 0], waist, chest, head });

/** What each of them does at the same moment. `met`: their weapons touch there. */
const FIGHT: readonly { sword: Stance; staff: Stance; met?: true }[] = [
  { sword: { ...feet(0), ...body([2, 10, 0], [2, 8, 0]), ...hilt([0.16, -0.5, 0.5], 24), cape: [10, 16] }, staff: { ...feet(0), ...body([2, -8, 0], [3, -8, 0]), ...pole([0.34, -0.12, 0.55], [0.3, -0.62, 0.34]), cape: [12, 20] } },
  { sword: { ...feet(0.05), ...body([-6, 0, 0], [-10, 0, 0], [6, 0, 0]), ...hilt([0.12, 0.62, 0.12], -52), cape: [16, 26] }, staff: { ...feet(-0.05), ...body([4, -4, 0], [4, 0, 0], [-6, 0, 0]), ...pole([0.5, 0.0, 0.5], [0.5, -0.2, 0.5]), cape: [8, 14] } },
  { met: true, sword: { ...feet(0.16, 0.9), ...body([8, 0, 0], [12, 0, 0], [-8, 0, 0]), ...hilt([0.1, 0.12, 0.82], 66), cape: [30, 42] }, staff: { ...feet(-0.12, 0.2), ...body([-4, 0, 0], [-8, 0, 0], [0, 0, 0]), ...pole([0.56, 0.5, 0.5], [0.56, 0.42, 0.5]), cape: [6, 10] } },
  { sword: { ...feet(-0.06), ...body([2, 26, 0], [2, 22, 0], [0, -30, 0]), ...hilt([-0.1, -0.2, 0.5], 30, 34), cape: [-4, 4] }, staff: { ...feet(0.05), ...body([4, 30, 0], [4, 28, 0], [0, -40, 0]), ...pole([0.2, -0.1, 0.34], [-0.24, 0.1, 0.72]), cape: [20, 34] } },
  { met: true, sword: { ...feet(-0.14, 0.15), ...body([-2, -14, 0], [-3, -14, 0], [0, 16, 0]), ...hilt([0.34, -0.1, 0.6], 8, -30), cape: [4, 8] }, staff: { ...feet(0.16, 0.8), ...body([8, -22, 0], [10, -24, 0], [-6, 30, 0]), ...pole([-0.06, -0.02, 0.84], [0.36, -0.42, 0.36]), cape: [28, 40] } },
  { sword: { ...feet(0), ...body([4, -30, 0], [4, -24, 0], [0, 40, 0]), ...hilt([0.5, -0.24, 0.3], 58, -60), cape: [12, 18] }, staff: { ...feet(-0.04), ...body([0, 12, 0], [0, 10, 0], [0, -14, 0]), ...pole([0.36, 0.1, 0.5], [0.34, -0.5, 0.5]), cape: [10, 18] } },
  { met: true, sword: { ...feet(0.18, 1), ...body([10, 18, 0], [12, 20, 0], [-10, -24, 0]), ...hilt([-0.06, -0.06, 0.92], 78, 30), cape: [32, 46] }, staff: { ...feet(-0.16, 0.1), ...body([-6, 6, 0], [-10, 4, 0], [4, 0, 0]), ...pole([0.3, 0.22, 0.62], [0.28, -0.5, 0.62]), cape: [4, 8] } },
  { sword: { ...feet(0.02), ...body([0, 4, 0], [-4, 4, 0]), ...hilt([0.24, 0.1, 0.5], -8, -14), cape: [6, 12] }, staff: { ...feet(0.02), ...body([-4, -10, 0], [-10, -10, 0], [6, 8, 0]), ...pole([0.24, 0.62, 0.3], [0.42, 0.2, 0.0]), cape: [18, 30] } },
];
export const BLOWS = FIGHT.length;
/** Seconds since their weapons last met, with the fight at this time. */
export const sinceMet = (time: number): number => { const t = (time / BLOW) % BLOWS; return Math.min(...FIGHT.flatMap(({ met }, i) => (met ? [((t - i + BLOWS) % BLOWS) * BLOW] : []))); };

type Tree = number | readonly unknown[] | { readonly [k: string]: unknown } | boolean | undefined;
/** Between two stances that say the same things. */
function amid<T extends Tree>(a: T, b: T, k: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * k) as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => amid(v as Tree, b[i] as Tree, k)) as unknown as T;
  if (a && b && typeof a === 'object' && typeof b === 'object') return Object.fromEntries(Object.keys(a).map((key) => [key, amid((a as Record<string, Tree>)[key], (b as Record<string, Tree>)[key], k)])) as T;
  return a;
}
/** They gather themselves, and then strike. */
const quick = (t: number) => { const u = Math.min(1, Math.max(0, (t - 0.12) / 0.8)); return u * u * u * (4 - 3 * u); };
export const stanceOf = (who: Who, blow: number, t: number): Stance => amid(FIGHT[blow][who] as unknown as Tree, FIGHT[(blow + 1) % BLOWS][who] as unknown as Tree, quick(t)) as unknown as Stance;
/** Where to look in that table. */
export function rowOf(who: Who, time: number, moments: number): { move: number; beat: number } {
  const t = (time / BLOW) % BLOWS, i = Math.floor(t);
  return { move: i + (who === 'staff' ? BLOWS : 0), beat: ((t - i) * (moments - 1)) / moments };
}
