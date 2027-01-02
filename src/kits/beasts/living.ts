// An animal as src/people/crowd.ts draws it: one skin that the graphics card bends, and a table of how it moves. Every animal
// has its own table. Between two gaits it always passes through standing, so the table also has the ways into each gait and
// out of it, and nothing ever jumps from one pose to another. Plain numbers, without three.js.
import type { Bones, Model } from '../../people/crowd';
import { SLOTS, type Dye, type Slot } from '../../people/dyes';
import { MOMENTS } from '../../people/rig';
import type { Skin } from '../../people/shape';
import type { Paint } from '../travelers/stuffs';
import { flesh, gaitOf, type Beast } from './beast';
import { bend, type Gait, type Pose, type V } from './rig';

/** The cloth that comes nearest to a coat. Its brightness is the model's. */
export function dyeOf([mat, shade]: Paint): Dye {
  const near = (...steps: readonly (readonly [least: number, dye: Dye])[]) => steps.find(([least]) => shade >= least)![1];
  switch (mat) {
    case 'sail': return near([0.8, 'undyed'], [0.55, 'palegray'], [0.4, 'gray'], [0, 'charcoal']);
    case 'sail|18': return near([1.2, 'undyed'], [0, 'tan']);
    case 'wood|15': return near([0.9, 'graybrown'], [0, 'darkbrown']);
    case 'wood|13': return near([0.74, 'russet'], [0, 'brown']);
    case 'wood|11': return 'russet';
    case 'wood|18': case 'wood|14': return 'tan';
    case 'wood|10': return 'brown';
    case 'metal|16': return near([1, 'darksteel'], [0.7, 'charcoal'], [0, 'black']);
    case 'wood|16': return 'charcoal';
    case 'roof': return 'red';
    case 'roof|3': return 'mustard';
    case 'roof|16': return 'plum';
    case 'sail|5': return 'olive';
    case 'metal': case 'stone|19': return 'gray';
    default: throw new Error(`No dye for ${mat}`);
  }
}

/** One row of the table: a gait, or the way into it or out of it. */
export interface Row { row: number; /** Of one round, or of the whole way in or out. */ seconds: number; /** Feet gone in a round, at full size. */ stride: number }
export interface Act { in: Row; round: Row; out: Row }
export interface Living { bones: Bones; model: Model; acts: Record<string, Act>; /** What its other pieces are dyed. The coat is slot `a`. */ dyes: Partial<Record<Slot, Dye>> }

const PIECES = SLOTS.slice(2), ease = (t: number) => t * t * (3 - 2 * t), NONE: V = [0, 0, 0];
/** A pose between two. */
export function amid(a: Pose, b: Pose, t: number): Pose {
  const mix = (u: V = NONE, v: V = NONE): V => [0, 1, 2].map((i) => u[i] + (v[i] - u[i]) * t) as unknown as V;
  return { turns: Object.fromEntries([...new Set([...Object.keys(a.turns), ...Object.keys(b.turns)])].map((n) => [n, mix(a.turns[n], b.turns[n])])), lift: mix(a.lift, b.lift), gone: t < 0.5 ? a.gone : b.gone };
}
/** Where the card should look in the table: a way in or out is done at its last moment, as beyond that the card goes on to the first. */
export const beatOf = (beat: number, round: boolean): number => (round ? beat % 1 : (Math.min(1, beat) * (MOMENTS - 1)) / MOMENTS);
/** Seconds that it takes to get into a gait from standing: lying down is slow. */
const into = (g: Gait, size: number) => (g.id === 'lie' ? 2.6 : g.stride ? 0.3 : 0.9) * size;

function skinOf(beast: Beast, pieces: readonly string[], rich: boolean): Skin {
  const pos: number[] = [], normal: number[] = [], bones: number[] = [], shares: number[] = [], paint: number[] = [];
  pieces.forEach((piece, n) => {
    const f = flesh(beast, rich, piece), slot = SLOTS.indexOf(n ? PIECES[n] : 'a');
    for (const v of f.pos) pos.push(v);
    for (let i = 0; i < f.pos.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = f.pos.slice(i, i + 9), u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az];
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1;
      for (let k = 0; k < 3; k++) normal.push(m[0] / l, m[1] / l, m[2] / l);
    }
    f.shade.forEach((tone, i) => { bones.push(f.a[i], f.b[i], 0, 0); shares.push(1 - f.mix[i], f.mix[i], 0, 0); paint.push(slot, tone); });
  });
  const [p, n, b, s, t] = [pos, normal, bones, shares, paint].map((a) => Float32Array.from(a));
  return { pos: p, normal: n, bones: b, shares: s, paint: t, index: Uint32Array.from({ length: pos.length / 3 }, (_, i) => i) };
}
/** Everything a crowd needs of one animal, with only the gaits asked for. `bare` leaves pieces off, such as `saddle`. It takes some
 *  tens of milliseconds the first time, so a page that must stay smooth does it in steps. */
export function living(beast: Beast, gaits: readonly string[], bare: readonly string[] = []): Living {
  const steps = livingSteps(beast, gaits, bare);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
export function* livingSteps(beast: Beast, gaits: readonly string[], bare: readonly string[] = []): Generator<void, Living> {
  const pieces = ['', ...Object.keys(beast.also ?? {}).filter((p) => !bare.includes(p))], count = beast.bones.length, size = Math.sqrt(beast.high / 4), rows: ((t: number) => Pose)[] = [];
  const row = (at: (t: number) => Pose, seconds: number, stride = 0): Row => ({ row: rows.push(at) - 1, seconds, stride });
  const rest = beast.gaits.some((g) => g.id === 'stand') ? 'stand' : beast.gaits[0].id /* a grolm squats */, still = gaitOf(beast, rest).at(0), acts: Record<string, Act> = {};
  for (const id of ['stand', ...gaits.filter((g) => g !== 'stand')]) {
    const g = gaitOf(beast, id === 'stand' ? rest : id), from = g.at(0), take = into(g, size), round = row((t) => g.at(t), g.seconds, g.stride);
    yield;
    // A way in or out ends at its last moment, and must never come round to its first: `beatOf` stops there.
    const way = (a: Pose, b: Pose) => row((t) => amid(a, b, ease((t * MOMENTS) / (MOMENTS - 1))), take);
    acts[id] = id === 'stand' ? { in: round, round, out: round } : { in: way(still, from), round, out: way(from, still) };
  }
  const table = new Float32Array(rows.length * MOMENTS * count * 12);
  for (const [r, at] of rows.entries()) for (let m = 0; m < MOMENTS; m++) {
    bend(beast.bones, at(m / MOMENTS)).forEach((twelve, b) => table.set(twelve, ((r * MOMENTS + m) * count + b) * 12));
    if (m % 6 === 5) yield;
  }
  const fine = skinOf(beast, pieces, true); yield;
  const plain = skinOf(beast, pieces, false), dyes: Living['dyes'] = {};
  pieces.forEach((p, n) => { if (n) dyes[PIECES[n]] = dyeOf(beast.also![p].paint); });
  return { bones: { count, table }, model: { id: [beast.id, ...bare].join('-'), tall: beast.high, levels: [fine, fine, plain] }, acts, dyes };
}
