// Animals on two legs: birds, the Seanchan's flyers, and what the Shadow made of people. They share their legs with the
// animals on four, and may have arms, wings or both.
import { limb, reach, type Leg, type Ring } from './four';
import { bend, carried, type Bone, type Flesh, type Gait, type Pose, type Row, type V } from './rig';

export interface Two {
  /** From the hips to the shoulders, or from the tail to the breast. The first `low` rings follow the root. */
  trunk: readonly Ring[]; low: number;
  neck: readonly Ring[]; head: readonly Ring[]; tail?: readonly Ring[];
  leg: Leg;
  sides?: number; rough?: number; square?: number;
  /** More bones: arms, wings and the like. */
  extra?: readonly { name: string; on: string; at: V }[];
}
export function bonesOfTwo({ trunk, low, neck, head, tail, leg, extra = [] }: Two): Bone[] {
  const half = neck[Math.ceil(neck.length / 2)], out: Bone[] = [
    { name: 'root', parent: -1, at: [0, leg.at[0][1], leg.at[0][0]] }, { name: 'chest', parent: 0, at: [0, trunk[low][1], trunk[low][0]] },
    { name: 'neck', parent: 1, at: [0, neck[0][1], neck[0][0]] }, { name: 'neck2', parent: 2, at: [0, half[1], half[0]] }, { name: 'head', parent: 3, at: [0, head[0][1], head[0][0]] },
  ];
  if (tail) { const m = tail[Math.floor(tail.length / 2)]; out.push({ name: 'tail', parent: 0, at: [0, tail[0][1], tail[0][0]] }, { name: 'tail2', parent: 5, at: [0, m[1], m[0]] }); }
  for (const [side, s] of [['L', 1], ['R', -1]] as const) (['up', 'mid', 'low', 'toe'] as const).forEach((n, i) => out.push({ name: `hind-${n}${side}`, parent: i ? out.length - 1 : 0, at: [s * leg.x, leg.at[i][1], leg.at[i][0]] }));
  for (const { name, on, at } of extra) out.push({ name, parent: out.findIndex((b) => b.name === on), at });
  return out;
}
/** The same bone on both sides, from where it is on the left. */
export const pairs = (list: readonly (readonly [name: string, on: string, at: V, /** Its parent is one of a pair too. */ sided?: boolean])[]) => list.flatMap(([name, on, [x, y, z], sided]) => ([['L', 1], ['R', -1]] as const).map(([side, s]) => ({ name: name + side, on: sided ? on + side : on, at: [s * x, y, z] as V })));

export function bodyOfTwo(f: Flesh, q: Two, legs = true): Flesh {
  const row = (bone: string, [z, y, w, h, t]: Ring): Row => [bone, 0, y, z, w, h, t], { sides = 10, rough = 0, square = 1 } = q, half = Math.ceil(q.neck.length / 2);
  f.loft(q.trunk.map((r, i) => row(i < q.low ? 'root' : 'chest', r)), { sides, few: 5, rough, square });
  f.loft(q.neck.map((r, i) => row(i < 1 ? 'chest' : i < half ? 'neck' : 'neck2', r)), { sides: sides - 2, few: 4, rough });
  f.loft(q.head.map((r) => row('head', r)), { sides: 8, few: 4, ends: 0.35 });
  if (q.tail) { const m = Math.floor(q.tail.length / 2); f.loft(q.tail.map((r, i) => row(i < m ? 'tail' : 'tail2', r)), { sides: 7, few: 3, rough }); }
  if (legs) f.both((s, side) => limb(f, 'hind', side, s, q.leg));
  return f;
}

/** Both feet put down, under a body that has moved. */
export function plant(q: Two, bones: readonly Bone[], turns: Record<string, V>, lift: V, feet: (i: number) => { z: number; y: number; shank: number; toe: number }): Pose {
  const m = bend(bones.slice(0, 1), { turns, lift }), hip = carried(m[0], [0, q.leg.at[0][1], q.leg.at[0][0]]);
  (['L', 'R'] as const).forEach((side, i) => { const { z, y, shank, toe } = feet(i); reach(turns, 'hind', side, q.leg, [hip[2], hip[1]], turns.root?.[0] ?? 0, [q.leg.at[3][0] + z, q.leg.at[3][1] + y], shank, toe); });
  return { turns, lift };
}
const FLAT = () => ({ z: 0, y: 0, shank: 0, toe: 0 }), TAU = Math.PI * 2;
interface Still { id: string; seconds?: number; turns?: Record<string, V>; lift?: number; gone?: readonly string[]; /** What sways as it breathes, and by how much. */ sway?: Record<string, V>; /** How far the feet stand apart, one before the other. */ apart?: number }
/** It stands, crouches or pecks: one posture, with a little life in it. */
export function still(q: Two, bones: readonly Bone[], { id, seconds = 4, turns = {}, lift = 0, gone, sway = {}, apart = 0 }: Still): Gait {
  return { id, seconds, stride: 0, at(t) {
    const a = Math.sin(TAU * t), now: Record<string, V> = { ...turns };
    for (const [k, v] of Object.entries(sway)) { const o = now[k] ?? [0, 0, 0]; now[k] = [o[0] + v[0] * a, o[1] + v[1] * a, o[2] + v[2] * a]; }
    return { ...plant(q, bones, now, [0, lift, 0], apart ? (i) => ({ ...FLAT(), z: i ? -apart : apart }) : FLAT), gone };
  } };
}
interface Stride { id: string; seconds: number; stride: number; down: number; lift: number; bob: number; lean?: number; turns?: Record<string, V>; gone?: readonly string[]; /** What swings with the steps, and by how much. The right side swings the other way if its name ends in R. */ swing?: Record<string, V>; /** How far the head goes forward and back, as a hen's does. */ bobble?: number; sink?: number }
export function striding(q: Two, bones: readonly Bone[], { id, seconds, stride, down, lift, bob, lean = 0, turns = {}, gone, swing = {}, bobble = 0, sink = 0 }: Stride): Gait {
  return { id, seconds, stride, at(t) {
    const a = Math.sin(TAU * t), b = Math.cos(2 * TAU * t), now: Record<string, V> = { ...turns };
    now.root = [(now.root?.[0] ?? 0) + lean, 0, 0.03 * a];
    for (const [k, v] of Object.entries(swing)) { const o = now[k] ?? [0, 0, 0], s = a * (k.endsWith('R') ? -1 : 1); now[k] = [o[0] + v[0] * s, o[1] + v[1] * a, o[2] + v[2] * s]; }
    if (bobble) { const n = now.neck ?? [0, 0, 0], m = now.neck2 ?? [0, 0, 0]; now.neck = [n[0] + bobble * b, n[1], n[2]]; now.neck2 = [m[0] - bobble * 1.6 * b, m[1], m[2]]; }
    const tall = q.leg.at[2][1], half = (stride * down) / 2, tilt = Math.min(0.7, half / (q.leg.at[0][1] * 1.3));
    return { ...plant(q, bones, now, [0, bob * -b - sink, 0], (i) => {
      const u = (((t - i * 0.5) % 1) + 1) % 1;
      if (u < down) { const k = u / down, roll = Math.max(0, (k - 0.55) / 0.45); return { z: half * (1 - 2 * k), y: 0, shank: roll * tilt * 1.3, toe: 0 }; }
      const k = (u - down) / (1 - down), e = k * k * (3 - 2 * k), fold = Math.sin(Math.PI * k);
      return { z: half * (2 * e - 1), y: lift * fold, shank: tilt * 1.3 * (1 - e) + fold * Math.min(0.8, lift / tall), toe: fold * 0.7 };
    }), gone };
  } };
}
/** Wings that beat. `wings` has the bones from the shoulder out, each with how far it swings up and down. */
export function flying(q: Two, { id, seconds, stride, wings, gone, turns = {}, rise = 0, tuck = [1.1, 0.5, 0.4, 0.6], lift = 0 }: { id: string; seconds: number; stride: number; wings: readonly (readonly [name: string, beat: number, /** Held at this. */ hold: number, /** How late it follows, as a share of a beat. */ late?: number])[]; gone: readonly string[]; turns?: Record<string, V>; rise?: number; tuck?: readonly number[]; lift?: number }): Gait {
  void q;
  return { id, seconds, stride, at(t) {
    const now: Record<string, V> = { ...turns };
    for (const s of ['L', 'R']) { (['up', 'mid', 'low', 'toe'] as const).forEach((n, i) => { now[`hind-${n}${s}`] = [tuck[i], 0, 0]; }); for (const [name, beat, hold, late = 0] of wings) now[name + s] = [0.12 * beat * Math.cos(TAU * (t - late)), 0, (hold + beat * Math.sin(TAU * (t - late))) * (s === 'L' ? 1 : -1)]; }
    return { turns: now, lift: [0, lift - rise * Math.sin(TAU * t), 0], gone };
  } };
}
/** A wing of leather on long fingers, on one side: the root, the arm's joints, the finger tips from front to back, and where it
 *  meets the body behind. Each corner has the bone it follows. */
export function webbed(f: Flesh, root: readonly [string, V], arm: readonly (readonly [string, V])[], tips: readonly (readonly [string, V])[], back: readonly [string, V], s: number, thick: number, tone = 0.9) {
  const at = ([b, [x, y, z]]: readonly [string, V]) => [b, s * x, y, z] as const, wrist = arm[arm.length - 1], rim = [...tips, back], n = f.rich ? 4 : 1;
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i], from = i === rim.length - 1 ? arm[0] : wrist, edge = (u: number): readonly [string, V] => { const k = f.rich ? 0.2 * Math.sin(u * Math.PI) : 0.08; return [u < 0.5 ? a[0] : b[0], [0, 1, 2].map((j) => (a[1][j] + (b[1][j] - a[1][j]) * u) * (1 - k) + from[1][j] * k) as unknown as V]; };
    if (from !== wrist) f.leaf([at(wrist), at(a), at(from)], tone);
    for (let j = 0; j < n; j++) f.leaf([at(from), at(j ? edge(j / n) : a), at(j + 1 < n ? edge((j + 1) / n) : b)], tone * (0.94 + 0.1 * Math.abs(j / n - 0.4) + 0.06 * (i % 2)));
  }
  f.leaf([at(root), at(arm[0]), at(back)], tone * 0.98);
  const bone = (p: readonly [string, V], q: readonly [string, V], w: number, e: number) => f.loft([[p[0], s * p[1][0], p[1][1], p[1][2], w, w, 1.1], [q[0], s * q[1][0], q[1][1], q[1][2], e, e, 1.1]], { sides: 5, few: 0 });
  let was = root; for (const p of arm) { bone(was, p, thick, thick * 0.8); was = p; } for (const t of tips) bone(wrist, t, thick * 0.5, thick * 0.15);
}
/** Long toes that grip, before and behind, in place of a paw. */
export function talons(f: Flesh, { x, at, toe, dark = 0.4 }: Leg, before: number, behind: number, thick: number, tone = 0.9) {
  const [z, y] = at[3];
  f.both((s, side) => { for (let i = 0; i < before + behind; i++) { const front = i < before, n = front ? before : behind, a = n > 1 ? ((front ? i : i - before) / (n - 1) - 0.5) * 1.25 : 0, d = front ? 1 : -0.65, l = toe * d, bone = `hind-toe${side}`; f.loft([[bone, s * x, y, z, thick, thick, tone], [bone, s * x + Math.sin(a) * toe * 0.55 * Math.abs(d), y * 0.55 + thick, z + Math.cos(a) * l * 0.55, thick * 0.85, thick * 0.85, tone], [bone, s * x + Math.sin(a) * toe * 0.85 * Math.abs(d), thick * 0.8, z + Math.cos(a) * l * 0.85, thick * 0.7, thick * 0.7, tone], [bone, s * x + Math.sin(a) * toe * Math.abs(d), 0, z + Math.cos(a) * l * 1.08, thick * 0.12, thick * 0.12, dark]], { sides: 5, few: front && i !== 0 && i !== before - 1 ? 0 : 3, ends: 0 }); } });
}
