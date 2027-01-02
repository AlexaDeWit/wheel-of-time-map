// Animals on four legs: one skeleton for all of them, and the gaits it can walk in. A species gives its own measures, in feet.
import { bend, carried, type Bone, type Flesh, type Gait, type Pose, type Row, type V } from './rig';

type ZY = readonly [z: number, y: number];
/** A ring of the trunk or the neck: along, up, half width, half height. */
export type Ring = readonly [z: number, y: number, wide: number, high: number, tone?: number];
export interface Leg {
  /** How far out from the middle it stands. */
  x: number;
  /** Hip, knee, hock and fetlock, or shoulder, elbow, knee and fetlock. */
  at: readonly [ZY, ZY, ZY, ZY];
  /** Half width and half depth: the haunch, the thigh, the second joint, the calf, the third joint, the shank, the fetlock, the foot. */
  girth: readonly (readonly [number, number])[];
  foot: 'hoof' | 'cloven' | 'paw' | 'pad';
  /** How far the foot goes before the fetlock, how bright it is, and how many toes a paw has. */
  toe: number; dark?: number; toes?: number;
  /** Long hair over the foot, as on a draft horse. */
  feather?: number;
}
export interface Four {
  trunk: readonly Ring[]; /** Where the trunk bends. */ waist: number; sag?: number;
  neck: readonly Ring[]; head: readonly Ring[];
  fore: Leg; hind: Leg;
  /** Root first, straight back and down. */
  tail: readonly Ring[];
  /** Wool, as a share of the trunk's size. */
  rough?: number;
  sides?: number;
  /** Bones that only this animal has, such as those of a trunk. */
  extra?: readonly { name: string; on: string; at: V }[];
}

/** Root, chest, two for the neck, head, two for the tail, and four for each leg: upper, mid, low and toe. */
export function bonesOf({ trunk, waist, neck, head, fore, hind, tail, extra = [] }: Four): Bone[] {
  const mid = trunk.find((r) => r[0] >= waist)!, back = trunk[Math.floor(trunk.length / 3)], half = neck[Math.ceil(neck.length / 2)], from = neck[0], t2 = tail[Math.floor(tail.length / 2)];
  const out: Bone[] = [
    { name: 'root', parent: -1, at: [0, hind.at[0][1], back[0]] }, { name: 'chest', parent: 0, at: [0, mid[1], waist] },
    { name: 'neck', parent: 1, at: [0, from[1], from[0]] }, { name: 'neck2', parent: 2, at: [0, half[1], half[0]] }, { name: 'head', parent: 3, at: [0, head[0][1], head[0][0]] },
    { name: 'tail', parent: 0, at: [0, tail[0][1], tail[0][0]] }, { name: 'tail2', parent: 5, at: [0, t2[1], t2[0]] },
  ];
  for (const [pair, leg, on] of [['fore', fore, 1], ['hind', hind, 0]] as const) for (const [side, s] of [['L', 1], ['R', -1]] as const)
    (['up', 'mid', 'low', 'toe'] as const).forEach((n, i) => out.push({ name: `${pair}-${n}${side}`, parent: i ? out.length - 1 : on, at: [s * leg.x, leg.at[i][1], leg.at[i][0]] }));
  for (const { name, on, at } of extra) out.push({ name, parent: out.findIndex((b) => b.name === on), at });
  return out;
}

/** The skin of trunk, neck, head, legs and tail. What makes it this animal and no other is added to it. */
export function body(f: Flesh, q: Four): Flesh {
  const row = (bone: string, [z, y, w, h, t]: Ring): Row => [bone, 0, y, z, w, h, t], { sides = 12 } = q, half = Math.ceil(q.neck.length / 2), tail = Math.floor(q.tail.length / 2);
  f.loft(q.trunk.map((r) => row(r[0] < q.waist ? 'root' : 'chest', r)), { sides, few: 6, sag: q.sag ?? 0.1, rough: q.rough ?? 0 });
  f.loft(q.neck.map((r, i) => row(i < 1 ? 'chest' : i < half ? 'neck' : 'neck2', r)), { sides: sides - 2, few: 4, rough: (q.rough ?? 0) * 0.8 });
  f.loft(q.head.map((r) => row('head', r)), { sides: 8, few: 4, ends: 0.35 });
  f.loft(q.tail.map((r, i) => row(i < tail ? 'tail' : 'tail2', r)), { sides: 6, few: 3 });
  for (const [pair, leg] of [['fore', q.fore], ['hind', q.hind]] as const) f.both((s, side) => limb(f, pair, side, s, leg));
  return f;
}
export function limb(f: Flesh, pair: 'fore' | 'hind', side: 'L' | 'R', s: number, { x, at, girth: g, foot, toe, dark = 0.4, feather = 0, toes = 4 }: Leg) {
  const b = (n: string) => `${pair}-${n}${side}`, mix = (i: number, k: number): ZY => [at[i][0] + (at[i + 1][0] - at[i][0]) * k, at[i][1] + (at[i + 1][1] - at[i][1]) * k];
  const ring = (bone: string, [z, y]: ZY, [w, d]: readonly [number, number], t = 1, dx = 0): Row => [bone, s * (x + dx), y, z, w, d, t], [fz, fy] = at[3], low = g[7];
  if (!f.rich) { // the joints, and the foot as the end of the shank
    const d = foot === 'hoof' || foot === 'cloven' ? dark : 0.85;
    f.loft([ring(b('up'), mix(0, 0.1), g[0], 1, -g[0][0] * 0.15), ring(b('mid'), at[1], g[2]), ring(b('low'), at[2], g[4], 0.94), ring(b('toe'), [fz + toe * 0.45, 0], [Math.max(g[6][0], low[0] * 0.85), Math.max(g[6][1], toe * 0.6)], d)], { few: 3 }); return;
  }
  f.loft([
    ring(b('up'), mix(0, -0.15), [g[0][0] * 0.55, g[0][1] * 0.7], 1, -g[0][0] * 0.35), ring(b('up'), mix(0, 0.2), g[0], 1, -g[0][0] * 0.15), ring(b('up'), mix(0, 0.65), g[1]), ring(b('mid'), at[1], g[2]), ring(b('mid'), mix(1, 0.3), g[3], 0.98), ring(b('mid'), mix(1, 0.85), [g[4][0] * 0.95, g[4][1] * 0.95], 0.95),
    ring(b('low'), at[2], g[4], 0.94), ring(b('low'), mix(2, 0.3), g[5], 0.92), ring(b('low'), mix(2, 0.8), g[5], 0.9), ring(b('toe'), at[3], g[6], 0.88),
    ...(foot === 'hoof' || foot === 'cloven' ? [ring(b('toe'), [fz + toe * 0.55, fy * 0.5], [low[0] * 0.8, low[1] * 0.8], 0.8)] : [ring(b('toe'), [fz + toe * 0.1, low[1] * 0.9], g[6], 0.88)]),
  ], { sides: 8, few: 3, ends: 0 });
  if (feather) f.loft([ring(b('low'), mix(2, 0.5), [g[5][0] * 1.1, g[5][1] * 1.1], feather), ring(b('toe'), [fz, fy], [g[6][0] * 1.45, g[6][1] * 1.5], feather), ring(b('toe'), [fz + toe * 0.35, fy * 0.25], [low[0] * 1.25, low[1] * 1.35], feather * 0.94)], { sides: 8, few: 3, ends: 0, rough: 0.12 }, false);
  if (foot === 'hoof') f.loft([ring(b('toe'), [fz + toe * 0.55, fy * 0.55], [low[0] * 0.78, low[1] * 0.78], dark), ring(b('toe'), [fz + toe, 0], low, dark)], { sides: 8, few: 3, ends: 0 }, false);
  else if (foot === 'cloven') for (const k of f.rich ? [-1, 1] : [0]) f.loft([[b('toe'), s * x + k * low[0] * 0.5, fy * 0.6, fz + toe * 0.5, low[0] * (k ? 0.42 : 0.8), low[1] * 0.75, dark], [b('toe'), s * x + k * low[0] * 0.55, 0, fz + toe, low[0] * (k ? 0.45 : 0.9), low[1], dark]], { sides: 5, few: 3, ends: 0 }, false);
  else { // a paw, flat on the ground, with its toes
    const h = low[1];
    f.loft([ring(b('toe'), [fz - low[0] * 0.5, h * 0.9], [low[0] * 0.75, h * 0.85], 0.9), ring(b('toe'), [fz + toe * 0.5, h], [low[0], h], 0.92), ring(b('toe'), [fz + toe, h * 0.7], [low[0] * 0.85, h * 0.68], 0.86)], { sides: 7, few: 4, ends: 0.4 });
    if (foot === 'paw' && f.rich) for (let i = 0; i < toes; i++) { const k = ((i + 0.5) / toes - 0.5) * 1.6; f.loft([[b('toe'), s * x + k * low[0], h * 0.55, fz + toe, h * 0.18, h * 0.22], [b('toe'), s * x + k * low[0] * 1.05, h * 0.12, fz + toe + h * 0.75, h * 0.03, h * 0.03]], { sides: 4, tone: dark, ends: 0 }, false); }
  }
}

// ---------- How it moves ----------
/** When each foot comes down, as shares of a round: left hind, left fore, right hind, right fore. */
export interface Step { id: string; seconds: number; stride: number; falls: readonly [number, number, number, number]; /** Share of the round that a foot is down. */ down: number; /** How high a foot is lifted, and how far the back goes up and down. */ lift: number; bob: number; nod?: number; /** How much the back bends, in a leap. */ arch?: number; /** Turns of the neck, neck2, head, tail and tail2 all along. */ carry?: readonly number[]; /** How much lower it goes, as a cat does when it stalks. */ low?: number; /** How much the toes point down as a foot comes up: 1 if not given. */ peel?: number }
const WALK = [0, 0.25, 0.5, 0.75] as const, TROT = [0, 0.5, 0.5, 0] as const, GALLOP = [0, 0.42, 0.1, 0.54] as const, BOUND = [0, 0.48, 0.04, 0.52] as const;
export const falls = { walk: WALK, trot: TROT, gallop: GALLOP, bound: BOUND };
const LEGS = [['hind', 'L'], ['fore', 'L'], ['hind', 'R'], ['fore', 'R']] as const, turn = ([z, y]: ZY, a: number): ZY => [z * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - z * Math.sin(a)];
const ease = (v: number) => v * v * (3 - 2 * v), angle = (a: ZY, b: ZY) => { const u = Math.atan2(a[1], a[0]), v = Math.atan2(b[1], b[0]); let d = u - v; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Bends one leg so that its fetlock comes to `to`, with the shank turned by `shank` and the foot by `toe` from how they rest.
 *  `hip` is where the joint is now, and `lean` how far what carries it is turned. */
export function reach(turns: Record<string, V>, pair: 'fore' | 'hind', side: string, leg: Leg, hip: ZY, lean: number, to: ZY, shank: number, toe: number) {
  const [H, K, A, F] = leg.at, off = (a: ZY, b: ZY): ZY => [b[0] - a[0], b[1] - a[1]], thigh = off(H, K), calf = off(K, A), low = turn(off(A, F), shank), a: ZY = [to[0] - low[0], to[1] - low[1]];
  const l1 = Math.hypot(...thigh), l2 = Math.hypot(...calf), want = off(hip, a), d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, Math.hypot(...want))), k = Math.hypot(...want) || 1, dir: ZY = [want[0] / k, want[1] / k];
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)), way = Math.sign(thigh[0] * calf[1] - thigh[1] * calf[0]) || 1;
  const knee: ZY = [dir[0] * along + dir[1] * out * way, dir[1] * along - dir[0] * out * way], u = angle(thigh, knee), m = angle(calf, [dir[0] * d - knee[0], dir[1] * d - knee[1]]);
  turns[`${pair}-up${side}`] = [u - lean, 0, 0]; turns[`${pair}-mid${side}`] = [m - u, 0, 0]; turns[`${pair}-low${side}`] = [shank - m, 0, 0]; turns[`${pair}-toe${side}`] = [toe - shank, 0, 0];
}
/** How far a body has to sink for a leg to reach the ground where it is to stand. */
export function sunk(leg: Leg, hip: ZY, to: ZY, shank: number): number {
  const [H, K, A, F] = leg.at, l = (Math.hypot(K[0] - H[0], K[1] - H[1]) + Math.hypot(A[0] - K[0], A[1] - K[1])) * 0.998, low = turn([F[0] - A[0], F[1] - A[1]], shank), x = to[0] - low[0] - hip[0], y = hip[1] - to[1] + low[1];
  return Math.max(0, y - Math.sqrt(Math.max(0, l * l - x * x)));
}
/** All four feet on the ground where they rest, or where `feet` puts them, under a body that has moved. */
function stand(q: Four, bones: readonly Bone[], turns: Record<string, V>, lift: V, feet: (i: number) => { z: number; y: number; shank: number; toe: number }, /** Feet to sink by. As far as the legs need if not given. */ down?: number): Pose {
  const m = bend(bones.slice(0, 2), { turns, lift }), root = turns.root?.[0] ?? 0, chest = root + (turns.chest?.[0] ?? 0);
  const legs = LEGS.map(([pair, side], i) => { const leg = q[pair], hip = carried(m[pair === 'fore' ? 1 : 0], [0, leg.at[0][1], leg.at[0][0]]), f = feet(i); return { pair, side, leg, hip, to: [leg.at[3][0] + f.z, leg.at[3][1] + f.y] as ZY, ...f }; });
  const sink = down ?? Math.max(...legs.map((l) => (l.y ? 0 : sunk(l.leg, [l.hip[2], l.hip[1]], l.to, l.shank))));
  for (const { pair, side, leg, hip, to, shank, toe } of legs) reach(turns, pair, side, leg, [hip[2], hip[1] - sink], pair === 'fore' ? chest : root, to, shank, toe);
  return { turns, lift: [lift[0], lift[1] - sink, lift[2]] };
}
/** What the legs of a walk allow: how much of the stride that was asked for, how far the middle of each leg's step is shifted, and
 *  how far the body sinks all along, which is never more than `most`. Found once, when first asked for. */
export function fitted(most: number, steps: readonly number[], /** The sink that one leg needs over a whole round. */ need: (leg: number, k: number, shift: number) => number): () => { k: number; shifts: readonly number[]; sink: number } {
  let found: { k: number; shifts: readonly number[]; sink: number } | undefined;
  return () => {
    if (found) return found;
    const worst = (k: number, shifts: readonly number[]) => Math.max(...shifts.map((s, i) => need(i, k, s)));
    const shifts = steps.map((step, i) => { let best = 0, least = need(i, 1, 0); for (let j = 1; j < 5; j++) for (const s of [j * step, -j * step]) { const n = need(i, 1, s); if (n < least - 1e-6) { least = n; best = s; } } return best; });
    let k = 1; while (k > 0.5 && worst(k, shifts) > most) k -= 0.04;
    return (found = { k, shifts, sink: worst(k, shifts) });
  };
}
export function stepping(q: Four, bones: readonly Bone[], { id, seconds, stride: asked, falls: when, down, lift, bob, nod = 0.04, arch = 0, carry = [], low = 0, peel = 1 }: Step): Gait {
  const TAU = Math.PI * 2, order = [when[0], when[1], when[2], when[3]], two = bones.slice(0, 2);
  const held = (t: number): { turns: Record<string, V>; lift: V } => {
    const twice = Math.sin(TAU * (arch ? t : 2 * t)), [n1 = 0, n2 = 0, h = 0, t1 = 0, t2 = 0] = carry, sway = Math.sin(TAU * t);
    return { lift: [0, bob * twice - low, 0], turns: {
      root: [arch * 0.5 * Math.sin(TAU * (t + 0.1)), 0, 0.02 * sway], chest: [-arch * Math.sin(TAU * (t + 0.18)), 0, -0.03 * sway],
      neck: [n1 + nod * twice, 0, 0], neck2: [n2, 0, 0], head: [h - nod * twice, 0, 0], tail: [t1, 0.12 * sway, 0], tail2: [t2, 0.16 * Math.sin(TAU * (t - 0.15)), 0],
    } };
  };
  const foot = (i: number, t: number, k: number, shift: number) => {
    const u = (((t - order[i]) % 1) + 1) % 1, half = (asked * k * down) / 2, tall = q[LEGS[i][0]].at[2][1], lean = Math.min(0.75, half / (tall * 2.1));
    if (u < down) { const v = u / down; return { z: shift + half * (1 - 2 * v), y: 0, shank: lean * (2 * v - 1), toe: v > 0.8 ? peel * 0.5 * ease((v - 0.8) / 0.2) : 0 }; }
    const v = (u - down) / (1 - down), up = Math.sin(Math.PI * Math.min(1, v * 1.05)), fold = Math.sin(Math.PI * Math.min(1, v * 1.25)) ** 2;
    return { z: shift + half * (2 * ease(v) - 1), y: lift * Math.max(0, up) + 1e-6, shank: lean * (1 - 2 * ease(v)) + fold * Math.min(1.5, lift * 1.1 / tall * 2), toe: peel * ((1 - v) * 0.5 + fold * Math.min(1.9, lift * 2.6 / tall)) };
  };
  const high = q.hind.at[0][1], fit = fitted(high * 0.045, [high * 0.05, high * 0.05], (pair, k, shift) => {
    let worst = 0;
    for (let j = 0; j < 20; j++) { const t = order[pair] + (j / 19) * down * 0.999, [name] = LEGS[pair], leg = q[name], hip = carried(bend(two, held(t))[pair], [0, leg.at[0][1], leg.at[0][0]]), f = foot(pair, t, k, shift); worst = Math.max(worst, sunk(leg, [hip[2], hip[1]], [leg.at[3][0] + f.z, leg.at[3][1]], f.shank)); }
    return worst;
  });
  return {
    id, seconds, get stride() { return asked * fit().k; },
    at(t) { const { k, shifts, sink } = fit(), { turns, lift: up } = held(t); return stand(q, bones, turns, up, (i) => foot(i, t, k, shifts[i % 2]), sink); },
  };
}
/** Standing, with a breath and a switch of the tail. `down` turns neck, neck2 and head, as a grazing animal does. */
export function resting(q: Four, bones: readonly Bone[], id: string, { down = [0, 0, 0], seconds = 4, chew = 0, dip = 0, spread = 0, tail = [0, 0] }: { /** How the neck bends, or what works that out once somebody asks: with all the beasts there are it takes a tenth of a second. */ down?: readonly number[] | (() => readonly number[]); seconds?: number; chew?: number; dip?: number; /** How far one forefoot stands before the other. */ spread?: number; tail?: readonly number[] } = {}): Gait {
  let bent = typeof down === 'function' ? null : down;
  return { id, seconds, stride: 0, at(t) {
    const a = Math.sin(Math.PI * 2 * t), b = Math.sin(Math.PI * 4 * t), [n1 = 0, n2 = 0, h = 0] = (bent ??= (down as () => readonly number[])()), [t1 = 0, t2 = 0] = tail;
    return stand(q, bones, { chest: [dip, 0, 0], neck: [n1 + 0.015 * a, 0.03 * a, 0], neck2: [n2, 0.04 * a, 0], head: [h + chew * b, 0, 0], tail: [t1, 0.14 * a, 0], tail2: [t2, 0.3 * b, 0] }, [0, 0, 0], (i) => ({ z: i === 1 ? spread : i === 3 ? -spread : 0, y: 0, shank: (i === 1 ? -spread : i === 3 ? spread : 0) * 0.3, toe: 0 }));
  } };
}
/** How far to bend the neck so that the end of the head comes to `high` feet above the ground. */
export function bow(q: Four, bones: readonly Bone[], high: number, shares: readonly [number, number, number] = [0.5, 0.5, -0.72]): [number, number, number] {
  const tip = q.head[q.head.length - 1], head = bones.findIndex((b) => b.name === 'head');
  const above = (k: number) => { const m = bend(bones, { turns: { neck: [shares[0] * k, 0, 0], neck2: [shares[1] * k, 0, 0], head: [shares[2] * k, 0, 0] } }); return carried(m[head], [0, tip[1], tip[0]])[1] - tip[3]; };
  let best = 0, least = Infinity; // in long steps down, and then back over the last one in short ones
  const seek = (from: number, to: number, step: number) => { for (let k = from; k < to; k += step) { const y = above(k); if (y < least) { least = y; best = k; } if (y <= high) break; } };
  seek(0, 3.2, 0.2); const far = best; least = Infinity; seek(Math.max(0, far - 0.2), far + 0.2, 0.02);
  return shares.map((s) => s * best) as [number, number, number];
}
/** Down on its belly with its legs folded, or stretched before it as a dog's and a cat's are. */
export function lying(q: Four, { id = 'lie', paws = false, neck = [0, 0, 0] as readonly number[], tail = null as readonly number[] | null } = {}): Gait {
  const belly = Math.min(...q.trunk.map((r) => r[1] - r[3])), flat = (leg: Leg, i: number) => Math.atan2(leg.at[i][0] - leg.at[i + 1][0], leg.at[i][1] - leg.at[i + 1][1]); // what a part of the leg already leans
  const set = (turns: Record<string, V>, pair: 'fore' | 'hind', leg: Leg, want: readonly number[]) => { const a = want.map((w, i) => w - (i < 3 ? flat(leg, i) : 0)); for (const s of ['L', 'R']) (['up', 'mid', 'low', 'toe'] as const).forEach((n, i) => { turns[`${pair}-${n}${s}`] = [a[i] - (i ? a[i - 1] : 0), 0, i || paws ? 0 : (s === 'L' ? 0.3 : -0.3)]; }); };
  const [root, tip] = [q.tail[0], q.tail[q.tail.length - 1]], long = Math.hypot(tip[0] - root[0], tip[1] - root[1]), rest = Math.atan2(root[0] - tip[0], root[1] - tip[1]), drop = Math.acos(Math.min(0.95, Math.max(-1, (root[1] - belly - 0.1) / long)));
  const back = tail ?? [drop - rest, 0]; // the tail comes to lie on the ground
  return { id, seconds: 5, stride: 0, at(t) {
    const a = Math.sin(Math.PI * 2 * t), turns: Record<string, V> = { neck: [neck[0] + 0.02 * a, 0, 0], neck2: [neck[1], 0.05 * a, 0], head: [neck[2], 0, 0], tail: [back[0], 0.3, 0], tail2: [back[1], 0.5 + 0.1 * a, 0] };
    // Angles from straight down, above 0 to the rear.
    set(turns, 'fore', q.fore, paws ? [0.35, -1.5, -1.55, 0] : [0.5, -1.35, 1.6, 1.6]); set(turns, 'hind', q.hind, paws ? [-1.35, 1.25, -1.5, 0] : [-1.25, 1.35, -1.5, -0.1]);
    return { turns, lift: [0, -belly + 0.02, 0] };
  } };
}
/** Up on its hind legs. The forelegs paw the air. */
export function rearing(q: Four, bones: readonly Bone[], { up = 1.05, neck = [0.5, 0.2, 0.3] as readonly number[], seconds = 2.4 } = {}): Gait {
  return { id: 'rear', seconds, stride: 0, at(t) {
    const a = Math.sin(Math.PI * 2 * t), turns: Record<string, V> = { root: [-up + 0.05 * a, 0, 0], chest: [-0.12, 0, 0], neck: [neck[0], 0.06 * a, 0], neck2: [neck[1], 0, 0], head: [neck[2], 0, 0], tail: [up * 0.7, 0, 0] }, lift: V = [0, q.hind.at[0][1] * -0.1, 0];
    const out = stand(q, bones, turns, lift, () => ({ z: 0.25 * q.hind.at[0][1], y: 0, shank: 0, toe: 0 }), 0);
    for (const [s, b] of [['L', a], ['R', -a]] as const) Object.assign(out.turns, { [`fore-up${s}`]: [-0.35 + 0.25 * b, 0, 0], [`fore-mid${s}`]: [-0.25 + 0.2 * b, 0, 0], [`fore-low${s}`]: [1.1 - 0.3 * b, 0, 0], [`fore-toe${s}`]: [0.5, 0, 0] });
    return out;
  } };
}
/** A gait with something added to it, such as the sway of a trunk. */
export const joined = (g: Gait, more: (t: number) => Record<string, V>): Gait => ({ id: g.id, seconds: g.seconds, get stride() { return g.stride; }, at(t) { const p = g.at(t); return { ...p, turns: { ...p.turns, ...more(t) } }; } });
