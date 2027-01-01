// The water that a vessel follows: stretches of rivers, joined where one runs into another. Pure.
import type { XY } from '../../contracts';
import type { Course } from '../water/course';

export interface Leg { course: Course; from: number; to: number }
/** A place on a track. Written over at each call. */
export interface Spot { x: number; y: number; /** Left of the way out, as a unit vector. */ nx: number; ny: number; half: number; course: Course; s: number }

/** Miles on both sides of a join over which one river's line eases into the other's. */
const EASE = 0.6, TAPS = 160, STEP = 0.02;
const JOIN = Math.round((4 * EASE) / STEP);

export class Track {
  readonly length: number;
  private readonly ends: number[] = [];
  /** Roughly where it runs: x and y at every mile, for a quick look at who is near. */
  readonly rough: Float64Array;
  private readonly spot: Spot; private readonly other: Spot;

  constructor(readonly legs: readonly Leg[], private readonly lap: number) {
    let d = 0;
    for (const { from, to } of legs) this.ends.push((d += Math.abs(to - from)));
    this.length = d;
    const blank = (): Spot => ({ x: 0, y: 0, nx: 0, ny: 1, half: 0, course: legs[0].course, s: 0 });
    this.spot = blank(); this.other = blank();
    const n = Math.ceil(d) + 1;
    this.rough = new Float64Array(n * 2);
  }

  private raw(d: number, out: Spot): Spot {
    let i = 0;
    while (i < this.ends.length - 1 && d > this.ends[i]) i++;
    const { course, from, to } = this.legs[i], on = Math.sign(to - from), s = from + on * Math.min(Math.abs(to - from), Math.max(0, d - (this.ends[i - 1] ?? 0)));
    const p = course.place(s);
    out.x = p.x; out.y = p.y; out.nx = p.nx * on; out.ny = p.ny * on; out.half = p.halfWidth; out.course = course; out.s = s;
    return out;
  }
  /** The place `d` miles along. It belongs to the track and is good until the next call. */
  at(d: number): Spot {
    const out = this.raw(d, this.spot);
    for (let i = 0; i < this.ends.length - 1; i++) {
      const from = this.ends[i] - 2 * EASE, k = (d - from) / STEP;
      if (k < 0 || k >= JOIN) continue;
      const o = Math.floor(k) * 5, t = k - Math.floor(k), v = (this.joins[i] ??= this.join(from)), mix = (j: number) => v[o + j] + (v[o + 5 + j] - v[o + j]) * t;
      const nx = mix(2), ny = mix(3), long = Math.hypot(nx, ny) || 1;
      out.x = mix(0); out.y = mix(1); out.nx = nx / long; out.ny = ny / long; out.half = mix(4);
    }
    return out;
  }
  /** The way round one join, worked out once: at each step x, y, the normal and the half width. */
  private readonly joins: Float64Array[] = [];
  private join(from: number): Float64Array { return atOnce(this.joining(from)); }
  /** Works out `rough` and the joins, a little at a time. Call it before the first vessel goes. */
  *ready(): Generator<void> {
    for (let i = 0; i * 2 < this.rough.length; i++) { if (i % 100 === 99) yield; const p = this.raw(Math.min(i, this.length), this.other); this.rough[i * 2] = p.x; this.rough[i * 2 + 1] = p.y; }
    for (let i = 0; i < this.ends.length - 1; i++) this.joins[i] ??= yield* this.joining(this.ends[i] - 2 * EASE);
  }
  private *joining(from: number): Generator<void, Float64Array<ArrayBuffer>> {
    const out = new Float64Array((JOIN + 1) * 5), p = this.other, x0 = this.raw(from, p).x;
    for (let j = 0; j <= JOIN; j++) {
      if (j % 4 === 3) yield;
      // The mean of the line round about, so that the turn from one river into the next is a curve. It looks less far towards both ends.
      const d = from + j * STEP, wide = Math.max(1e-6, Math.min(1, 2 - Math.abs(j / JOIN - 0.5) * 4) * EASE);
      let all = 0;
      for (let k = 0; k < TAPS; k++) {
        const away = ((k + 0.5) / TAPS) * 2 - 1, w = 1 - Math.abs(away);
        this.raw(d + away * wide, p);
        [p.x - Math.round((p.x - x0) / this.lap) * this.lap, p.y, p.nx, p.ny, p.half].forEach((v, n) => { out[j * 5 + n] += w * v; });
        all += w;
      }
      for (let n = 0; n < 5; n++) out[j * 5 + n] /= all;
    }
    return out;
  }
}

/** Miles along a course where it comes nearest to a point, and how near that is. A little at a time. */
export function* nearest(course: Course, [x, y]: XY, lap: number, step = 1.5): Generator<void, { s: number; off: number }> {
  let s = 0, off = Infinity, n = 0;
  const look = function* (from: number, to: number, by: number): Generator<void> {
    for (let t = Math.max(0, from); t <= Math.min(course.length, to); t += by) {
      if (++n % 200 === 0) yield;
      const p = course.place(t), dx = p.x - x, d = Math.hypot(dx - Math.round(dx / lap) * lap, p.y - y);
      if (d < off) { off = d; s = t; }
    }
  };
  yield* look(0, course.length, step);
  yield* look(s - step, s + step, step / 15);
  yield* look(s - step / 15, s + step / 15, step / 150);
  return { s, off };
}

/** From one place to another along rivers that run into each other, whichever way each flows. */
export function* legsOf(rivers: readonly Course[], from: XY, to: XY, lap: number): Generator<void, Leg[]> {
  const end = (c: Course): XY => { const p = c.place(c.length); return [p.x, p.y]; }, legs: Leg[] = [];
  let s = (yield* nearest(rivers[0], from, lap)).s;
  for (const [i, course] of rivers.entries()) {
    const next = rivers[i + 1], start = s;
    if (!next) { legs.push({ course, from: start, to: (yield* nearest(course, to, lap)).s }); break; }
    const down = yield* nearest(next, end(course), lap), up = yield* nearest(course, end(next), lap);
    if (down.off < up.off) { s = down.s; legs.push({ course, from: start, to: course.length }); }
    else { s = next.length; legs.push({ course, from: start, to: up.s }); }
  }
  return legs;
}
/** Runs such work to its end at once. */
export function atOnce<T>(work: Generator<unknown, T>): T { for (;;) { const { value, done } = work.next(); if (done) return value as T; } }
