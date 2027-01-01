// Skeletons, and how they are posed: nothing here knows what a person is, so an animal can use it with bones of its own.
// A pose is worked out once, here, and baked into a table of numbers. The graphics card reads that table to bend a whole
// crowd (crowd.ts). Plain numbers, without three.js. Feet and degrees; y is up and a figure looks along +z, so its left is +x.
export type V = readonly [number, number, number];
/** A turn: three rows of three. */
export type Turn = readonly number[];

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => add(a, b, -1);
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a: V): number => Math.hypot(...a);
export const unit = (a: V): V => { const n = long(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const between = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const STILL: Turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const turnBy = (m: Turn, v: V): V => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/** One turn after another, the second first. Never call this `then`: a module with that name in it can't be imported when needed. */
export const compose = (a: Turn, b: Turn): Turn => [0, 3, 6].flatMap((r) => [0, 1, 2].map((c) => a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]));
/** Nodding forward, turning to the left, and leaning to the left, in degrees. */
export function turn(nod = 0, yaw = 0, lean = 0): Turn {
  const [a, b, c] = [nod, yaw, -lean].map((d) => (d * Math.PI) / 180), [sa, sb, sc] = [a, b, c].map(Math.sin), [ca, cb, cc] = [a, b, c].map(Math.cos);
  return compose(compose([cb, 0, sb, 0, 1, 0, -sb, 0, cb], [1, 0, 0, 0, ca, -sa, 0, sa, ca]), [cc, -sc, 0, sc, cc, 0, 0, 0, 1]);
}
/** The turn that takes one pair of directions at right angles to another. */
export function carry(along: V, across: V, along2: V, across2: V): Turn {
  const a = [along, across, cross(along, across)], b = [along2, across2, cross(along2, across2)];
  return [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => b[0][r] * a[0][c] + b[1][r] * a[1][c] + b[2][r] * a[2][c]));
}

export interface Bone { name: string; /** The bone it hangs from, which comes before it. -1 for the first. */ parent: number; /** The joint it turns about, in the figure as modelled. */ at: V }

/** One moment: how each bone stands. Bones that are never told anything follow the one they hang from. */
export class Joints {
  private readonly turns: (Turn | undefined)[] = [];
  private readonly spots: (V | undefined)[] = [];
  constructor(readonly bones: readonly Bone[]) {}
  /** Puts a bone somewhere, whatever it hangs from. */
  set(b: number, how: Turn, at?: V): this { this.spots[b] = at ?? this.at(b); this.turns[b] = how; return this; }
  /** Turns a bone against the one it hangs from. */
  bend(b: number, how: Turn): this { return this.set(b, compose(this.turnOf(this.bones[b].parent), how)); }
  turnOf(b: number): Turn { return b < 0 ? STILL : this.turns[b] ?? this.turnOf(this.bones[b].parent); }
  /** Where its joint is now. */
  at(b: number): V { const { parent, at } = this.bones[b]; return this.spots[b] ?? (parent < 0 ? at : this.point(parent, at)); }
  /** Where a point of the figure as modelled is now, if it moves with this bone. */
  point(b: number, p: V): V { return add(this.at(b), turnBy(this.turnOf(b), sub(p, this.bones[b].at))); }
  /** Bends a limb of two bones, such as an arm, so that its end comes to `to` and its middle joint points along `out`.
   *  `hinge` is the way that joint points in the figure as modelled. Falls short if `to` is out of reach. */
  reach(upper: number, lower: number, end: number, to: V, out: V, hinge: V): this {
    const { bones } = this, a = this.at(upper), up = sub(bones[lower].at, bones[upper].at), low = sub(bones[end].at, bones[lower].at), l = long(up), m = long(low);
    const way = sub(to, a), far = Math.min(long(way), (l + m) * 0.999), d = unit(way), side = unit(add(out, d, -dot(out, d)));
    const along = (l * l - m * m + far * far) / (2 * far), off = Math.sqrt(Math.max(0, l * l - along * along));
    const middle = add(add(a, d, along), side, off), tip = add(a, d, far), axis = unit(cross(side, d));
    const swing = (b: number, from: V, now: V) => { const f = unit(from); this.set(b, carry(f, unit(cross(add(hinge, f, -dot(hinge, f)), f)), unit(now), axis), b === upper ? a : middle); };
    swing(upper, up, sub(middle, a));
    swing(lower, low, sub(tip, middle));
    return this;
  }
  /** What the card needs: for each bone three rows of a turn and a shift. */
  write(out: Float32Array, o: number) {
    this.bones.forEach(({ at }, b) => {
      const m = this.turnOf(b), p = sub(this.at(b), turnBy(m, at));
      for (let r = 0; r < 3; r++) out.set([m[r * 3], m[r * 3 + 1], m[r * 3 + 2], p[r]], o + b * 12 + r * 4);
    });
  }
}

/** Moments in one round of a movement. The card blends from each to the next. */
export const MOMENTS = 24;
/** A movement that comes round again: `t` runs from 0 to 1. */
export type Move = (j: Joints, t: number) => void;
/** Bakes movements into one table. Movement k at moment i begins at (k * MOMENTS + i) * bones * 3, in groups of four numbers. */
export function bake(bones: readonly Bone[], moves: readonly Move[]): Float32Array {
  const size = bones.length * 12, out = new Float32Array(moves.length * MOMENTS * size);
  moves.forEach((move, k) => { for (let i = 0; i < MOMENTS; i++) { const j = new Joints(bones); move(j, i / MOMENTS); j.write(out, (k * MOMENTS + i) * size); } });
  return out;
}
