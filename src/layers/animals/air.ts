// Birds on the wing. Each has a path of its own, worked out from the time alone, so nothing has to be kept of where it was.
// Pure: feet round the middle of their place, x east, z south, and `up` above the ground there.

/** `soar`: wide circles on still wings. `wheel`: small ones, each round a middle of its own that drifts. `flock`: all together, a long way round. */
export type Way = 'soar' | 'wheel' | 'flock';
export interface Air { way: Way; /** Feet above the ground. */ up: readonly [least: number, most: number] }
export interface Bird { /** Numbers of its own, 0 to 1. */ a: number; b: number; c: number; d: number }
export interface Wing { x: number; z: number; up: number; yaw: number; /** With its wings beating, and not held out. */ beats: boolean; /** 0 to 1, in that gait. */ beat: number }
/** Seconds of one round of a gait, and feet gone in it. */
export interface Pace { seconds: number; stride: number }

const TAU = Math.PI * 2;
/** Seconds from one spell of wing beats to the next, and how many beats there are in one. */
const SPELL: Record<Way, readonly [every: number, beats: number]> = { soar: [17, 3], wheel: [8, 7], flock: [7, 9] };
/** Feet across half a circle. */
const ROUND: Record<Way, readonly [least: number, more: number]> = { soar: [110, 130], wheel: [35, 60], flock: [620, 0] };

export const birdOf = (rng: () => number): Bird => ({ a: rng(), b: rng(), c: rng(), d: rng() });
export function wingAt({ way, up }: Air, { a, b, c, d }: Bird, t: number, fly: Pace, glide: Pace): Wing {
  const speed = way === 'flock' ? fly.stride / fly.seconds : glide.stride / glide.seconds, [least, more] = ROUND[way], r = least + more * b, hand = way === 'flock' || c < 0.5 ? 1 : -1;
  // A flock keeps together: everyone is somewhat behind, beside or above the others, and never quite still there.
  const turn = hand * ((t * speed) / r) + (way === 'flock' ? (a * 130) / r : a * TAU), off = way === 'flock' ? (b - 0.5) * 90 + 6 * Math.sin(t * 0.5 + c * TAU) : 0, rr = r + off;
  const far = way === 'flock' ? 0 : way === 'wheel' ? 150 : 60, mx = far * Math.cos(c * 40 + t * 0.02), mz = far * Math.sin(d * 40 + t * 0.017);
  const every = SPELL[way][0], beats = SPELL[way][1] * fly.seconds, at = (t + d * every) % every;
  return {
    x: mx + rr * Math.cos(turn), z: mz + rr * Math.sin(turn), up: up[0] + (up[1] - up[0]) * d + 7 * Math.sin(t * 0.3 + a * TAU), yaw: Math.atan2(-Math.sin(turn) * hand, Math.cos(turn) * hand),
    beats: at < beats, beat: at < beats ? (at / fly.seconds) % 1 : ((at - beats) / glide.seconds) % 1,
  };
}
