// The bodies of riders and drivers: the people of src/people, sewn and bent once into the seat, so that they roll along as part of
// their horse or wagon. Two stances, at the top and at the bottom of a stride, say how far each corner gives with the
// gait. Facing +x, in feet. Plain numbers only, for a worker.
import type { Dye } from '../../people/dyes';
import { DYES, SLOTS, type Slot } from '../../people/dyes';
import { B, BONES, bonesOf, measures, pose, type Stance } from '../../people/human';
import { Joints, turn, type V } from '../../people/rig';
import { Tailor, type Level } from '../../people/tailor';
import type { Build } from '../../people/body';

/** How somebody is dressed. Every dress is ours: the books name no rider of these. */
export interface Dress { build: Build; dyes: Partial<Record<Slot, Dye>>; wear(t: Tailor): void }
/** Where they sit and what they touch, in feet as the team stands: the joint of the hips, the ankles and the wrists, with the right side first. */
export interface Seat { hips: V; feet: readonly [V, V]; hands: readonly [V, V]; astride: boolean }
export interface Seated { at: number[]; shade: number[]; dye: Dye[]; /** Feet that each corner goes forward and up with the stride. */ sway: [number, number][] }

/** At the low point of a stride (-1) the back gives and the shoulders come forward. At the high one (1) they straighten. */
const stance = (k: number, astride: boolean): Stance => {
  const much = astride ? 1 : 0.5;
  return {
    hips: 1, pelvis: [(astride ? 1 : -7) - 2.5 * k * much, 0, 0], waist: [6 - 2.5 * k * much, 0, 0], chest: [5 - 1.5 * k * much, 0, 0], neck: [2 + 1.5 * k * much, 0, 0], head: [-7 + 4 * k * much, 0, 0],
    left: {}, right: {}, footL: { at: [0, 0, 0] }, footR: { at: [0, 0, 0] }, cape: astride ? [9 - 3 * k, 24 - 6 * k] : [3 - k, 4],
  };
};
export function seated({ build, dyes, wear }: Dress, { hips, feet, hands, astride }: Seat, level: Level): Seated {
  const t = new Tailor(build, level), frame = build.frame, bones = bonesOf(frame), m = measures[frame];
  wear(t);
  const skin = t.s.done(), ends = ([-1, 1] as const).map((k) => {
    const j = new Joints(bones), out = new Float32Array(BONES * 12), to = ([x, y, z]: V): V => [-z + hips[2], y - hips[1] + m.hip * m.tall, x - hips[0]];
    pose(j, frame, stance(k, astride));
    // Feet stay in the stirrups and hands on the reins, whatever the back does.
    for (const [i, side, thigh, shin, foot, arm, fore, hand] of [[0, -1, B.thighR, B.shinR, B.footR, B.armR, B.foreR, B.handR], [1, 1, B.thighL, B.shinL, B.footL, B.armL, B.foreL, B.handL]] as const) {
      j.reach(thigh, shin, foot, to(feet[i]), [side * (astride ? 0.55 : 0.12), 0.35, 1], [0, 0, 1]).set(foot, turn(astride ? -8 : 4, side * (astride ? 14 : 6), 0), to(feet[i]));
      j.reach(arm, fore, hand, to(hands[i]), [side * 0.45, -0.7, -0.6], [0, 0, -1]).set(hand, turn(-62, side * -14, 0));
    }
    // Cloth lies over the thighs in front and on the saddle behind.
    const lap = astride ? 46 : 70;
    j.set(B.front, turn(-lap)).set(B.frontLow, turn(astride ? -12 : -8)).set(B.back, turn(astride ? 20 : 4)).set(B.backLow, turn(astride ? 26 : 4));
    j.write(out, 0);
    return out;
  });
  const spot = (o: Float32Array, c: number): V => {
    const p = [0, 1, 2].map((r) => { let v = 0; for (let i = 0; i < 4; i++) { const share = skin.shares[c * 4 + i]; if (!share) continue; const b = skin.bones[c * 4 + i] * 12 + r * 4; v += share * (o[b] * skin.pos[c * 3] + o[b + 1] * skin.pos[c * 3 + 1] + o[b + 2] * skin.pos[c * 3 + 2] + o[b + 3]); } return v; });
    return [p[2] + hips[0], p[1] + hips[1] - m.hip * m.tall, -p[0] + hips[2]];
  };
  const out: Seated = { at: [], shade: [], dye: [], sway: [] };
  for (const c of skin.index) {
    const [low, high] = ends.map((o) => spot(o, c)), ink = skin.paint[c * 2];
    out.at.push(...low.map((v, i) => (v + high[i]) / 2)); out.sway.push([(high[0] - low[0]) / 2, (high[1] - low[1]) / 2]);
    out.shade.push(skin.paint[c * 2 + 1]); out.dye.push(ink < SLOTS.length ? dyes[SLOTS[ink]] ?? 'undyed' : DYES[ink - SLOTS.length]);
  }
  return out;
}
