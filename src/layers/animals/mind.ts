// What a grazing animal does with its day: eats its way along, looks up, walks on a little and lies down. Each goes from one thing to
// the next by way of standing (src/kits/beasts/living.ts). Pure: feet round the herd's own middle, x east, z south.
import type { Living, Row } from '../../kits/beasts/living';

export interface Patch {
  /** A place where one could stand, or null if the throw missed. */
  spot(rng: () => number): readonly [x: number, z: number] | null;
  /** Can it stand here? Asked all along the way. */
  free(x: number, z: number): boolean;
}
/** How often it does each thing, and for how many rounds. */
export type Habits = Readonly<Record<string, readonly [often: number, least: number, most: number]>>;
export interface Animal {
  x: number; z: number; /** 0 is +z, and more is to the left. */ yaw: number; /** Times its full size. */ k: number;
  act: string; phase: 'in' | 'round' | 'out'; /** Rounds still to come. */ left: number; /** 0 to 1 in the row of the table that it is in. */ beat: number;
  goal: readonly [number, number] | null;
}
export interface Herd { animals: Animal[]; patch: Patch; gap: number; habits: Habits; /** What they do at night instead. */ night: Habits; acts: Living['acts']; rng: () => number }

/** Radians in a second. */
const TURN = 1.1;
const turnTo = (from: number, to: number) => { const d = (to - from) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export const rowOf = (h: Pick<Herd, 'acts'>, a: Animal): Row => h.acts[a.act][a.phase];

function choose({ rng, acts }: Herd, habits: Habits, but = ''): [string, number] {
  const can = Object.entries(habits).filter(([id]) => acts[id]), others = can.filter(([id]) => id !== but), all = others.length ? others : can, sum = all.reduce((s, [, [often]]) => s + often, 0);
  let r = rng() * sum;
  const [id, [, least, most]] = all.find(([, [often]]) => (r -= often) < 0) ?? all[all.length - 1];
  return [id, least + Math.floor(rng() * (most - least + 1))];
}
/** A way that is free from end to end, and keeps clear of the others. */
function way(h: Herd, a: Animal): readonly [number, number] | null {
  for (let tries = 0; tries < 8; tries++) {
    const turn = a.yaw + (h.rng() - 0.5) * 3.4, far = h.gap * (1.2 + 3 * h.rng()), dx = Math.sin(turn) * far, dz = Math.cos(turn) * far;
    let free = true;
    for (let t = 0; t <= 1.001 && free; t += 0.125) free = h.patch.free(a.x + dx * t, a.z + dz * t);
    if (!free) continue;
    for (const o of h.animals) {
      if (o === a) continue;
      for (const [x, z] of o.goal ? [[o.x, o.z], o.goal] : [[o.x, o.z]]) {
        const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (far * far))), near = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
        // One that stands close already may walk away from it.
        if (near < h.gap && !(t === 0 && near > h.gap * 0.5)) free = false;
      }
    }
    if (free) return [a.x + dx, a.z + dz];
  }
  return null;
}
function next(h: Herd, a: Animal, habits: Habits) {
  let [act, left] = choose(h, habits, a.act === 'stand' ? 'stand' : '');
  a.goal = null;
  if (act === 'walk' && !(a.goal = way(h, a))) [act, left] = choose(h, habits, 'walk');
  Object.assign(a, { act, left, phase: act === 'stand' ? 'round' : 'in' });
}
/** Puts a herd in its place, in the middle of whatever each of them was doing. */
export function gather(many: number, h: Omit<Herd, 'animals'>, dark = false): Herd {
  const herd: Herd = { ...h, animals: [] }, { rng, patch, gap } = herd;
  for (let tries = many * 30; herd.animals.length < many && tries > 0; tries--) {
    const at = patch.spot(rng);
    if (!at || !patch.free(...at) || herd.animals.some((o) => Math.hypot(o.x - at[0], o.z - at[1]) < gap)) continue;
    const [act, left] = choose(herd, dark ? h.night : h.habits, 'walk');
    herd.animals.push({ x: at[0], z: at[1], yaw: rng() * Math.PI * 2, k: 0.93 + 0.13 * rng(), act, left: Math.floor(left * rng()), phase: 'round', beat: rng(), goal: null });
  }
  return herd;
}
/** A moment later: `dt` in seconds, a tenth at most. */
export function live(h: Herd, dt: number, dark = false): void {
  for (const a of h.animals) {
    const row = rowOf(h, a), pace = 1 / (row.seconds * Math.sqrt(a.k)), stride = h.acts[a.act].round.stride * a.k;
    const before = a.beat;
    a.beat += dt * pace;
    if (stride && a.goal) {
      // It gets up speed on the way into a walk, and loses it on the way out.
      const share = a.phase === 'round' ? 1 : a.phase === 'in' ? before : 1 - Math.min(1, before), speed = (stride / (h.acts[a.act].round.seconds * Math.sqrt(a.k))) * share;
      const off = turnTo(a.yaw, Math.atan2(a.goal[0] - a.x, a.goal[1] - a.z));
      if (Math.hypot(a.goal[0] - a.x, a.goal[1] - a.z) > 1) a.yaw += Math.min(TURN * share * dt, Math.max(-TURN * share * dt, off));
      const x = a.x + Math.sin(a.yaw) * speed * dt, z = a.z + Math.cos(a.yaw) * speed * dt;
      // It stops short of one that has come in its way.
      const close = (near: number) => h.animals.some((o) => o !== a && Math.hypot(o.x - x, o.z - z) < near && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - a.x, o.z - a.z));
      if (close(h.gap * 0.75)) a.left = 0;
      if (h.patch.free(x, z) && !close(h.gap * 0.5)) { a.x = x; a.z = z; } else a.left = 0;
    }
    if (a.beat < 1) continue;
    a.beat %= 1;
    if (a.phase === 'in') a.phase = 'round';
    else if (a.phase === 'out') next(h, a, dark ? h.night : h.habits);
    else if (a.act === 'walk' ? a.goal && a.left > 0 && Math.hypot(a.goal[0] - a.x, a.goal[1] - a.z) > stride : a.left > 0) a.left--;
    else if (a.act === 'stand') next(h, a, dark ? h.night : h.habits);
    else a.phase = 'out';
  }
}
