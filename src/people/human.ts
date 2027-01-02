// A person's bones, for each frame: a man, a woman, somebody old and a child. All measures are shares of their height.
import { Joints, add, dot, sub, turn, turnBy, unit, carry, type Bone, type V } from './rig';

export const NAMES = [
  'hips', 'waist', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR',
  // Cloth hangs from bones of its own. A skirt has a front and a back, each in two halves. They go where the legs push them.
  'front', 'back', 'frontLow', 'backLow', 'cape', 'capeLow',
  // What the hands hold: a shaft along y through the right hand, or a load between both. Both are modelled round 0, 0, 0.
  'tool', 'load',
] as const;
export type BoneName = (typeof NAMES)[number];
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<BoneName, number>;
export const BONES = NAMES.length;

export const FRAMES = ['man', 'woman', 'elder', 'child'] as const;
export type Frame = (typeof FRAMES)[number];
/** Heights and half widths of the joints. */
export interface Measures { /** Feet. */ tall: number; chin: number; neck: number; shoulder: number; chest: number; waist: number; hip: number; knee: number; ankle: number; broad: number; hips: number; arm: number; fore: number }
const MAN: Measures = { tall: 5.75, chin: 0.868, neck: 0.832, shoulder: 0.812, chest: 0.69, waist: 0.6, hip: 0.525, knee: 0.283, ankle: 0.045, broad: 0.108, hips: 0.05, arm: 0.178, fore: 0.148 };
export const measures: Record<Frame, Measures> = {
  man: MAN,
  woman: { ...MAN, tall: 5.35, broad: 0.096, hips: 0.053, arm: 0.174, fore: 0.143 },
  elder: { ...MAN, tall: 5.45, broad: 0.1 },
  child: { tall: 4, chin: 0.825, neck: 0.795, shoulder: 0.772, chest: 0.66, waist: 0.57, hip: 0.49, knee: 0.262, ankle: 0.046, broad: 0.098, hips: 0.05, arm: 0.165, fore: 0.138 },
};
/** How far the arms stand off the body as modelled, in degrees. */
const OFF = 9;
export function bonesOf(frame: Frame): Bone[] {
  const m = measures[frame], T = m.tall, s = Math.sin((OFF * Math.PI) / 180), c = Math.cos((OFF * Math.PI) / 180);
  const at = (x: number, y: number, z = 0): V => [x * T, y * T, z * T];
  const arm = (k: 1 | -1): V[] => [at(k * m.broad, m.shoulder), at(k * (m.broad + m.arm * s), m.shoulder - m.arm * c), at(k * (m.broad + (m.arm + m.fore) * s), m.shoulder - (m.arm + m.fore) * c)];
  const leg = (k: 1 | -1): V[] => [at(k * m.hips, m.hip), at(k * m.hips, m.knee), at(k * m.hips, m.ankle)];
  const spots: V[] = [at(0, m.hip), at(0, m.waist), at(0, m.chest), at(0, m.neck), at(0, m.chin), ...arm(1), ...arm(-1), ...leg(1), ...leg(-1), at(0, m.hip), at(0, m.hip), at(0, m.knee), at(0, m.knee), at(0, m.neck), at(0, m.knee + 0.1), [0, 0, 0], [0, 0, 0]];
  const parents: BoneName[] = ['hips', 'hips', 'waist', 'chest', 'neck', 'chest', 'armL', 'foreL', 'chest', 'armR', 'foreR', 'hips', 'thighL', 'shinL', 'hips', 'thighR', 'shinR', 'hips', 'hips', 'front', 'back', 'chest', 'cape', 'chest', 'chest'];
  return NAMES.map((name, i) => ({ name, at: spots[i], parent: i ? B[parents[i]] : -1 }));
}

/** An arm: swung by degrees, or with its hand brought to a place. */
export type Arm =
  | { fwd?: number; out?: number; bend?: number; /** Forearm towards the other side. */ in?: number }
  /** From between the shoulders, in lengths of the arm: to its own side, up, forward. `elbow` is the way that points, in the same order. */
  | { to: V; elbow?: V };
export interface Foot { /** From under the hips, in lengths of the leg: to its own side past its hip, up, forward. */ at: V; /** Degrees the heel is up, or the toes if below 0. */ heel?: number; /** Degrees the knee and the toes point outwards. */ out?: number }
export interface Stance {
  /** How high the hips are, in lengths of the leg. */
  hips?: number; shift?: V;
  /** Nod, yaw and lean, each against the part below. */
  pelvis?: V; waist?: V; chest?: V; neck?: V; head?: V;
  left: Arm; right: Arm; footL: Foot; footR: Foot;
  /** The shaft: upright, nodding so many degrees, or along the line between the hands. */
  tool?: { nod?: number; lean?: number; both?: boolean };
  /** Things in the air before one, turning in a ring: its middle, from between the shoulders in lengths of the arm, and how far round it is. */
  load?: { at: V; spin: number };
  /** Degrees a cloak swings back, above and below. */
  cape?: readonly [number, number];
}

const deg = (r: number) => (r * 180) / Math.PI;
/** Puts all the bones where a stance wants them. */
export function pose(j: Joints, frame: Frame, s: Stance) {
  const m = measures[frame], T = m.tall, leg = (m.hip - m.ankle) * T, arm = (m.arm + m.fore) * T, old = frame === 'elder';
  const [sx, sy, sz] = s.shift ?? [0, 0, 0], high = (s.hips ?? 0.985) - (old ? 0.02 : 0);
  j.set(B.hips, turn(...(s.pelvis ?? [0, 0, 0])), [sx * leg, m.ankle * T + (high + sy) * leg, sz * leg]);
  const bent = ([a, b, c]: V = [0, 0, 0], more = 0) => turn(a + (old ? more : 0), b, c);
  j.bend(B.waist, bent(s.waist, 7)).bend(B.chest, bent(s.chest, 11)).bend(B.neck, bent(s.neck, 6)).bend(B.head, bent(s.head, -16));

  const middle = j.point(B.chest, [0, m.shoulder * T, 0]), chest = j.turnOf(B.chest);
  for (const [k, how, up, fore, hand] of [[1, s.left, B.armL, B.foreL, B.handL], [-1, s.right, B.armR, B.foreR, B.handR]] as const) {
    if ('to' in how) {
      const way = ([x, y, z]: V): V => turnBy(chest, [x * k, y, z]);
      j.reach(up, fore, hand, add(middle, way([how.to[0] * arm, how.to[1] * arm, how.to[2] * arm])), way(how.elbow ?? [0.5, -0.5, -0.7]), [0, 0, -1]);
    } else {
      j.bend(up, turn(-(how.fwd ?? 0), 0, -k * ((how.out ?? 0) - OFF / 2)));
      j.bend(fore, turn(-(how.bend ?? 14), -k * (how.in ?? 6), 0));
    }
  }
  for (const [k, how, up, low, foot] of [[1, s.footL, B.thighL, B.shinL, B.footL], [-1, s.footR, B.thighR, B.shinR, B.footR]] as const) {
    const { at: [x, y, z], heel = 0, out = 5 } = how, yaw = turn(0, k * out, 0), pitch = turn(heel, 0, 0);
    // The foot rolls over its ball or its heel, which stays where it is.
    const pivot: V = [0, -m.ankle * T, (heel > 0 ? 0.085 : -0.03) * T], rolled = turnBy(yaw, add(pivot, sub([0, 0, 0], turnBy(pitch, pivot))));
    const on = add([k * (m.hips * T + x * leg), m.ankle * T + y * leg, z * leg], rolled);
    j.reach(up, low, foot, on, turnBy(yaw, [0, 0.15, 1]), [0, 0, 1]);
    j.set(foot, turn(heel, k * out, 0));
  }

  // Cloth. Each half of a skirt goes as far as the leg that pushes it furthest.
  const swing = (from: number, to: number) => { const d = sub(j.at(to), j.at(from)); return deg(Math.atan2(d[2], -d[1])); };
  const thighs = [swing(B.thighL, B.shinL), swing(B.thighR, B.shinR)], shins = [swing(B.shinL, B.footL), swing(B.shinR, B.footR)];
  const ahead = Math.max(...thighs), behind = Math.min(...thighs, ahead - 2);
  j.set(B.front, turn(-ahead)).set(B.back, turn(-behind));
  j.set(B.frontLow, turn(-Math.max(...shins, Math.min(ahead * 0.5, 12)))).set(B.backLow, turn(-Math.max(-34, Math.min(...shins) * 0.75)));
  const [c0, c1] = s.cape ?? [2, 2]; // from a bent back a cloak hangs out over the hips
  j.set(B.cape, turn(c0 + (old ? 11 : 0))).set(B.capeLow, turn(Math.max(c1, -behind * 0.7)));

  const right = grip(j, B.handR, T), left = grip(j, B.handL, T), t = s.tool ?? {};
  if (t.both) { const y = unit(sub(right, left)), x = unit(add([1, 0, 0], y, -dot([1, 0, 0], y))); j.set(B.tool, carry([0, 1, 0], [1, 0, 0], y, x), right); }
  else j.set(B.tool, turn(t.nod ?? 0, 0, t.lean ?? 0), right);
  if (s.load) { const [x, y, z] = s.load.at; j.set(B.load, turn(0, 0, s.load.spin), add(middle, turnBy(chest, [x * arm, y * arm, z * arm]))); }
  else j.set(B.load, turn(0, 0, 0), [(right[0] + left[0]) / 2, (right[1] + left[1]) / 2, (right[2] + left[2]) / 2]);
}
/** The middle of a closed hand. */
const grip = (j: Joints, hand: number, T: number): V => { const a = j.bones[hand].at; return j.point(hand, [a[0], a[1] - 0.05 * T, a[2] + 0.012 * T]); };
