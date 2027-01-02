// Where people are in a street. It is cut into stretches, and in each stretch they walk in lanes: out on one side, round,
// and back on the other. Everybody in a lane keeps one pace, so nobody walks through the one in front. Others stand about
// along the walls, alone or in talk. Pure, in feet from the middle of the town, x east and z south.
import { LEDGE } from '../../kits/aiel/bowl';
import { LAP } from '../../people/moves';
import { SHARED } from '../settlements/spot';
import { Guard, type Act } from '../settlements/acts';
import { seeded, type Rng } from '../settlements/random';

/** Streets in pieces. Each is a line of points, `pts` holding x and z in turn. */
export interface Stretch { pts: number[]; width: number; x: number; z: number; long: number; seed: number; /** Is it paved with stones? */ stony?: boolean }
/** Feet of a stretch, from a short one to a long one, and the least in which it is worth walking to and fro. */
const LONG = [260, 640] as const, LEAST = 60;

/** Cuts the ways of a town (see Walk in settlements/spot.ts) into stretches, some at a time. */
export function* stretchSteps(ways: Float32Array, seed: number, paved?: Uint8Array): Generator<void, Stretch[]> {
  const out: Stretch[] = [], rng = seeded(seed);
  let pts: number[] = [], long = 0, goal = 0, width = 0, stony = false;
  const end = () => {
    if (pts.length > 2) { const m = Math.floor(pts.length / 4) * 2; out.push({ pts, width, x: (pts[0] + pts.at(-2)! + pts[m]) / 3, z: (pts[1] + pts.at(-1)! + pts[m + 1]) / 3, long, seed: Math.floor(rng() * 1e9), stony }); }
    pts = []; long = 0; goal = LONG[0] + (LONG[1] - LONG[0]) * rng();
  };
  end();
  for (let i = 0; i < ways.length; i += 5) {
    if (i % 1000 === 995) yield;
    let ax = ways[i], az = ways[i + 1];
    const bx = ways[i + 2], bz = ways[i + 3];
    if (pts.length && (pts.at(-2) !== ax || pts.at(-1) !== az || width !== ways[i + 4] || stony !== !!paved?.[i / 5])) end();
    width = ways[i + 4]; stony = !!paved?.[i / 5];
    if (!pts.length) pts.push(ax, az);
    for (let left = Math.hypot(bx - ax, bz - az); left > 0;) {
      const go = Math.min(left, goal - long), k = go / left;
      ax += (bx - ax) * k; az += (bz - az) * k; left -= go; long += go;
      pts.push(ax, az);
      if (long >= goal - 0.01) { end(); if (left > 0.01) pts.push(ax, az); else left = 0; }
    }
  }
  end();
  return out;
}

/** The same in one go. */
export function stretches(...of: Parameters<typeof stretchSteps>): Stretch[] { for (const steps = stretchSteps(...of);;) { const step = steps.next(); if (step.done) return step.value; } }

/** A way that closes on itself, with a point every `step` feet. One point only for somebody who stays there. */
export class Loop {
  /** Feet above the sea at each point, and the `grounds` (see index.ts) for which that was read. */
  readonly feet: Float32Array; readonly read: Int32Array;
  readonly n: number; readonly long: number;
  constructor(readonly at: Float32Array, readonly step: number) { this.n = at.length / 2; this.long = this.n * step; this.feet = new Float32Array(this.n); this.read = new Int32Array(this.n).fill(-1); }
}
/** Somebody on a loop. `go`: they walk, so many feet a second, and were `from` feet along it at the start of time. */
export interface Walker { loop: Loop; from: number; go: number; yaw: number; does: Does; /** 0 to 1: who goes home first at night, the highest. Those who talk together share it. */ order: number; seed: number; /** Somebody who isn't of the town: their people and look. */ as?: readonly [folk: string, look: string] }
export type Does = 'walk' | 'stand' | 'talk' | 'listen' | 'work' | 'sell' | 'shop' | 'sit' | 'dance' | 'pipe' | 'guard' | 'juggle' | 'balance' | 'prop' | 'teeter' | 'draw' | 'squat' | 'wash' | 'crank';

/** Feet between two lanes, from the middle to the first, and from the walls to the last. */
const APART = 2.7, FIRST = 2, EDGE = 3.4;
/** The paces of people who are not in a hurry. */
const PACE = [2.3, 3.5] as const, STEP = 3;

/** The points of a line every few feet, each with its heading. */
function along(pts: readonly number[], step: number): [x: number, z: number, dx: number, dz: number][] {
  const out: [number, number, number, number][] = [];
  let next = 0, gone = 0;
  for (let i = 2; i < pts.length; i += 2) {
    const ax = pts[i - 2], az = pts[i - 1], dx = pts[i] - ax, dz = pts[i + 1] - az, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    for (; next <= gone + len; next += step) { const k = (next - gone) / len; out.push([ax + dx * k, az + dz * k, dx / len, dz / len]); }
    gone += len;
  }
  return out;
}
/** Evenly spaced points on a closed line. */
function even(ring: readonly [number, number][]): Loop {
  let long = 0;
  const ends = ring.map(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return (long += Math.hypot(u - x, v - z)); }), n = Math.max(3, Math.round(long / STEP)), step = long / n, at = new Float32Array(n * 2);
  for (let k = 0, i = 0; k < n; k++) {
    while (ends[i] < k * step) i++;
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % ring.length], from = i ? ends[i - 1] : 0, t = (k * step - from) / (ends[i] - from || 1);
    at[k * 2] = x + (u - x) * t; at[k * 2 + 1] = z + (v - z) * t;
  }
  return new Loop(at, step);
}
/** Feet from the middle of a tank to somebody on their knees at it, from the middle of a well to the handle of its crank, and from the middle of one
 *  with a long pole to where the bucket hangs. */
export const KNEES = 4.25, CRANK = 3.15, BUCKET = 4.7;
const AHEAD = LAP;
export const spot = (x: number, z: number): Loop => new Loop(new Float32Array([x, z]), 1);

/** Everybody in one stretch: `much` people to a foot. `solid` says if something stands within so many feet. */
export function peopled({ pts, width, long, seed }: Stretch, much: number, solid: (x: number, z: number, room: number) => boolean): Walker[] {
  const rng = seeded(seed), out: Walker[] = [], half = width / 2, line = along(pts, STEP), want = much * long, n = Math.floor(want + rng());
  if (!n) return out;
  const sides: number[] = [];
  for (let o = FIRST; o <= Math.max(FIRST, half - EDGE); o += APART) sides.push(o);
  const walking = Math.round(n * (0.6 + 0.2 * rng())), rings: Loop[] = [];
  for (const off of sides) {
    // The longest part of it that is free on both sides.
    const free = line.map(([x, z, dx, dz]) => !solid(x - dz * off, z + dx * off, 1.2) && !solid(x + dz * off, z - dx * off, 1.2));
    let a = 0, b = 0;
    for (let i = 0, from = 0; i <= free.length; i++) if (!free[i]) { if (i - from > b - a) { a = from; b = i; } from = i + 1; }
    const round = Math.ceil((off + 1) / STEP); // room to turn in
    a += round; b -= round;
    if ((b - a) * STEP < LEAST) continue;
    const ring: [number, number][] = [], way = line.slice(a, b);
    for (const [x, z, dx, dz] of way) ring.push([x - dz * off, z + dx * off]);
    const turn = ([x, z, dx, dz]: typeof way[number], s: 1 | -1) => { for (let i = 1; i < 6; i++) { const t = (i / 6) * Math.PI, c = Math.cos(t) * off * s, k = Math.sin(t) * off * s; ring.push([x - dz * c + dx * k, z + dx * c + dz * k]); } };
    turn(way.at(-1)!, 1);
    for (const [x, z, dx, dz] of [...way].reverse()) ring.push([x + dz * off, z - dx * off]);
    turn(way[0], -1);
    const loop = even(ring);
    let clear = true;
    for (let i = 0; i < loop.n && clear; i++) clear = !solid(loop.at[i * 2], loop.at[i * 2 + 1], 0.6);
    if (clear) rings.push(loop);
  }
  // Everybody finds a place in the lanes that are free, so a street with things along its sides keeps its people.
  const rows = rings.map(() => 0);
  if (rings.length) for (let i = 0; i < walking; i++) rows[Math.floor(rng() * rows.length)]++;
  rings.forEach((loop, row) => {
    const count = rows[row], go = PACE[0] + (PACE[1] - PACE[0]) * rng(), fit = Math.min(count, Math.floor(loop.long / 5)), slack = loop.long / fit;
    for (let i = 0; i < fit; i++) out.push({ loop, from: (i + 0.7 * rng() * Math.max(0, 1 - 5 / slack)) * slack, go, yaw: 0, does: 'walk', order: rng(), seed: Math.floor(rng() * 1e6) });
  });
  for (let left = n - walking, tries = 0; left > 0 && tries < n * 3 + 6; tries++) {
    const [x, z, dx, dz] = line[Math.floor(rng() * line.length)], side = rng() < 0.5 ? -1 : 1, off = side * Math.max(0.5, half - 1.3), got = gathered(rng, x - dz * off, z + dx * off, Math.atan2(dz * side, -dx * side), left, solid, out);
    left -= got;
  }
  return out;
}
/** One, two or three who stand together. `yaw` is where somebody alone looks. Gives how many found room. */
function gathered(rng: Rng, x: number, z: number, yaw: number, most: number, solid: (x: number, z: number, room: number) => boolean, out: Walker[]): number {
  const dice = rng(), n = Math.min(most, dice < 0.4 ? 1 : dice < 0.78 ? 2 : 3);
  if (solid(x, z, n > 1 ? 2.6 : 1) || out.some((o) => o.loop.n === 1 && Math.hypot(o.loop.at[0] - x, o.loop.at[1] - z) < 6)) return 0;
  const turn = rng() * 6.28, order = rng();
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 2 * Math.PI, r = n > 1 ? 1.5 + n * 0.15 : 0;
    out.push({ loop: spot(x + Math.sin(a) * r, z + Math.cos(a) * r), from: 0, go: 0, yaw: n > 1 ? a + Math.PI + (rng() - 0.5) * 0.4 : yaw + (rng() - 0.5) * 1.6, does: n === 1 ? 'stand' : i === 0 ? 'talk' : 'listen', order, seed: Math.floor(rng() * 1e6) });
  }
  return n;
}
/** A ring of people who dance round a fire, some of them children, and those who play for them. */
export function dancing(x: number, z: number, seed: number, solid: (x: number, z: number, room: number) => boolean): Walker[] {
  const rng = seeded(seed), r = [12.5, 11.5, 13.5].find((v) => Array.from({ length: 48 }, (_, i) => (i / 48) * 2 * Math.PI).every((a) => !solid(x + v * Math.cos(a), z + v * Math.sin(a), 1)));
  if (!r) return [];
  const loop = even(Array.from({ length: 48 }, (_, i): [number, number] => [x + r * Math.cos((i / 48) * 2 * Math.PI), z + r * Math.sin((i / 48) * 2 * Math.PI)])), n = 9 + Math.floor(rng() * 4), from = rng() * 9;
  const out = Array.from({ length: n }, (_, i): Walker => ({ loop, from: from + (i / n) * loop.long, go: 2.5, yaw: 0, does: 'dance', order: 0.05, seed: Math.floor(rng() * 1e6) }));
  for (let i = 0, a = rng() * 6.28; i < 60 && out.length < n + 3; i++, a += 0.11) {
    const px = x + (r + 5) * Math.cos(a), pz = z + (r + 5) * Math.sin(a);
    if (!solid(px, pz, 1.5)) { out.push({ loop: spot(px, pz), from: 0, go: 0, yaw: Math.atan2(x - px, z - pz), does: 'pipe', order: 0.05, seed: Math.floor(rng() * 1e6) }); a += 0.13; }
  }
  return out;
}
/** Who is about at a house in the country: at work or in talk before it, if anybody. `turn` is how its front lies. */
export function atDoor(x: number, z: number, turn: number, seed: number, much: number, solid: (x: number, z: number, room: number) => boolean): Walker[] {
  const rng = seeded(seed), out: Walker[] = [];
  if (rng() > much) return out;
  const far = 7 + 20 * rng(), u = (rng() - 0.5) * 40, px = x + u * Math.cos(turn) - far * Math.sin(turn), pz = z + u * Math.sin(turn) + far * Math.cos(turn);
  if (rng() < 0.45 && !solid(px, pz, 3)) out.push({ loop: spot(px, pz), from: 0, go: 0, yaw: rng() * 6.28, does: 'work', order: rng(), seed: Math.floor(rng() * 1e6) });
  else gathered(rng, px, pz, -turn + (rng() - 0.5), 3, solid, out);
  return out;
}

/** Who is at a stall: a seller behind it and up to three people before it. `turn` is how its front lies, and `deep` how far it reaches from
 *  front to back. A stall's table stands under the front of its awning, and there is room behind it. */
export function atStall(x: number, z: number, turn: number, deep: number, seed: number, solid: (x: number, z: number, room: number) => boolean): Walker[] {
  const rng = seeded(seed), out: Walker[] = [], roofed = deep > 6, c = Math.cos(turn), s = Math.sin(turn);
  if (rng() < 0.08) return out; // gone for a moment
  const order = 0.15 + 0.5 * rng(), put = (u: number, v: number, yaw: number, does: Does, order: number, room: number) => {
    const px = x + u * c - v * s, pz = z + u * s + v * c;
    if (room && solid(px, pz, room)) return false;
    return out.push({ loop: spot(px, pz), from: 0, go: 0, yaw: yaw - turn, does, order, seed: Math.floor(rng() * 1e6) }) > 0;
  };
  // Behind a barrow if there is room, else at one of its ends.
  const places: [u: number, v: number][] = roofed ? [[(rng() - 0.5) * 3, -2.35]] : [[(rng() - 0.5) * 3, -deep / 2 - 0.75], [6, 0], [-6, 0]];
  if (!places.some(([u, v]) => put(u, v, (rng() - 0.5) * 0.5, 'sell', order, roofed ? 0 : 0.5))) return out;
  const many = Math.floor(rng() * rng() * 4.4);
  for (let i = 0; i < many; i++) put((i - (many - 1) / 2) * 2.5 + (rng() - 0.5) * 0.7, roofed ? 3.25 : deep / 2 + 0.95, Math.PI + (rng() - 0.5) * 0.7, 'shop', Math.max(order, rng()), 0);
  return out;
}
/** The pieces in the tank of a washing place, by where each hangs along it and on which side: see `rinsed` in kits/streets/water.ts. */
const RINSED = [[-6.4, 1], [-3.2, 1], [3.6, 1], [-5, -1], [4.9, -1]] as const;
/** Who is at a well or a washing place. `sort` is its place in SHARED in settlements/spot.ts, and `turn` how its front lies. Water is
 *  fetched and clothes are washed by day, and those who wait for the bucket stand about and talk. */
export function atWell(sort: number, x: number, z: number, turn: number, seed: number, solid: (x: number, z: number, room: number) => boolean): Walker[] {
  const rng = seeded(seed), out: Walker[] = [], c = Math.cos(turn), s = Math.sin(turn), from = (u: number, v: number): [number, number] => [x + u * c - v * s, z + u * s + v * c];
  const put = (u: number, v: number, yaw: number, does: Does) => out.push({ loop: spot(...from(u, v)), from: 0, go: 0, yaw: yaw - turn, does, order: 0.2 + 0.8 * rng(), seed: Math.floor(rng() * 1e6) });
  const name = SHARED[sort], washes = name === 'washing', middle = name === 'sweep-well' ? BUCKET : 0, [mx, mz] = from(middle, 0);
  if (washes) for (const [u, side] of RINSED) { if (rng() < 0.5) put(u, side * KNEES, side > 0 ? Math.PI : 0, 'wash'); }
  // The crank is at the right end of its roller.
  else if (name === 'well' && rng() < 0.45) put(CRANK + 1.5, 0.3, -Math.PI / 2, 'crank');
  if (rng() < (out.length ? 0.6 : 0.4)) for (let i = 0; i < 4; i++) {
    const a = rng() * 2 * Math.PI, far = washes ? 11 : 6.5 + rng(), [px, pz] = from(middle + far * (washes ? 1.25 : 1) * Math.cos(a), far * Math.sin(a));
    if (gathered(rng, px, pz, Math.atan2(mx - px, mz - pz), 3, solid, out)) break;
  }
  return out;
}
/** One or two old people on a bench of 6 ft, if it isn't empty. They go home early. */
export function onBench(x: number, z: number, turn: number, seed: number): Walker[] {
  const rng = seeded(seed), dice = rng(), at = dice < 0.5 ? [] : dice < 0.8 ? [(rng() - 0.5) * 3] : [-1.3, 1.3], order = 0.4 + 0.6 * rng(), c = Math.cos(turn), s = Math.sin(turn);
  return at.map((u) => ({ loop: spot(x + u * c - AHEAD * s, z + u * s + AHEAD * c), from: 0, go: 0, yaw: -turn - Math.sign(u) * 0.25, does: 'sit', order, seed: Math.floor(rng() * 1e6) }));
}

/** Mixes those who hold a town in with its people. Only those who walk or stand about by themselves are ever strangers: sellers and
 *  people in talk are the town's own. */
export function held(all: Walker[], { folk, looks, share, locals, still }: { folk: string; looks: Readonly<Record<string, number>>; share: number; locals: number; still?: true }): Walker[] {
  const sum = Object.values(looks).reduce((a, b) => a + b, 0);
  return all.flatMap((w): Walker[] => {
    if (w.as) return [w];
    const rng = seeded(w.seed + 77), alone = w.does === 'walk' || w.does === 'stand';
    if (alone && rng() < share / (share + locals)) { let r = rng() * sum; return [{ ...w, as: [folk, Object.entries(looks).find(([, n]) => (r -= n) < 0)?.[0] ?? Object.keys(looks)[0]], order: w.order * 0.3 }]; }
    if (rng() > locals || (still && w.does === 'walk')) return [];
    return [w];
  });
}
/** People in a row who look on at something before them, shoulder to shoulder in places and with gaps in others. `turn` is how the row's front lies. */
export function lookingOn(x: number, z: number, turn: number, long: number, seed: number): Walker[] {
  const rng = seeded(seed), c = Math.cos(turn), s = Math.sin(turn), out: Walker[] = [];
  for (let u = -long / 2 + 1; u < long / 2 - 0.9; u += 2 + 2.2 * rng() ** 2) {
    const v = (rng() - 0.5) * 1.6;
    out.push({ loop: spot(x + u * c - v * s, z + u * s + v * c), from: 0, go: 0, yaw: -turn + (rng() - 0.5) * 0.7, does: rng() < 0.15 ? 'talk' : 'stand', order: 0.1 + 0.85 * rng(), seed: Math.floor(rng() * 1e6) });
  }
  return out;
}
/** Somebody on guard at a spot. */
export const onGuard = (x: number, z: number, yaw: number, seed: number, as: Walker['as']): Walker => ({ loop: spot(x, z), from: 0, go: 0, yaw, does: 'guard', order: 0, seed, as });

/** Who the guests at a gathering are and how they wait there: see Guard. */
const GUESTS: Partial<Record<number, readonly [look: string, does: Does, up?: number]>> = {
  [Guard.Warrior]: ['warrior', 'stand'], [Guard.WarriorSits]: ['warrior', 'squat'], [Guard.Maiden]: ['maiden', 'stand'], [Guard.MaidenSits]: ['maiden', 'squat'], [Guard.Chief]: ['chief', 'stand', LEDGE.ft], [Guard.Mistress]: ['woman', 'stand', LEDGE.ft], [Guard.Trader]: ['craftsman', 'stand'], [Guard.Woman]: ['woman', 'stand'],
};
export const isGuest = (kind: number) => kind in GUESTS;
/** One of them, in the dress of `folk`, and the feet they stand above the ground. The night finds most of them gone. */
export function guest(kind: number, x: number, z: number, yaw: number, seed: number, folk: string): { walker: Walker; up: number } {
  const [look, does, up = 0] = GUESTS[kind]!;
  return { walker: { loop: spot(x, z), from: 0, go: 0, yaw, does, order: seeded(seed)(), seed, as: [folk, look] }, up };
}
/** Somebody with a place of their own in a show: see ACTS in settlements/acts.ts. They all stop together at dusk, and those who watch go home by and by. */
export function acting(x: number, z: number, yaw: number, seed: number, { look, does, rope }: Act): Walker {
  const s = Math.sin(yaw) * (rope ?? 0) / 2, c = Math.cos(yaw) * (rope ?? 0) / 2;
  return { loop: rope ? even([[x - s, z - c], [x + s, z + c]]) : spot(x, z), from: seed % 100, go: rope ? 1.9 : 0, yaw, does, order: look ? 0.5 : 0.1 + 0.9 * ((seed * 0.618034) % 1), seed, ...(look && { as: ['showfolk', look] as const }) };
}

/** Where somebody is at a moment, in seconds. `y` is how far between two points of the loop, for the ground there. */
export interface Stand { x: number; z: number; yaw: number; /** The point before, the one after, and how far between them. */ a: number; b: number; k: number }
export function standOf({ loop, from, go, yaw }: Walker, time: number, out: Stand): Stand {
  const { at, n, step, long } = loop;
  if (n === 1) { out.x = at[0]; out.z = at[1]; out.yaw = yaw; out.a = out.b = out.k = 0; return out; }
  const d = ((from + go * time) % long) / step, a = Math.floor(d) % n, b = (a + 1) % n, c = (a + 2) % n, k = d - Math.floor(d);
  const x0 = at[a * 2], z0 = at[a * 2 + 1], x1 = at[b * 2], z1 = at[b * 2 + 1];
  out.x = x0 + (x1 - x0) * k; out.z = z0 + (z1 - z0) * k; out.a = a; out.b = b; out.k = k;
  const turn = Math.atan2(x1 - x0, z1 - z0), next = Math.atan2(at[c * 2] - x1, at[c * 2 + 1] - z1) - turn;
  out.yaw = turn + Math.atan2(Math.sin(next), Math.cos(next)) * k;
  return out;
}
