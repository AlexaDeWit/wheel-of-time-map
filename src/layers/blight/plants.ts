// What grows underfoot in the Blight, cut from cloth, in feet. Each corner's `aBand` holds which of the style's dyes it
// wears times 4, plus its brightness, and `aFrom` how much of each way to move it has: sway, throb and crawl.
//
// From the books: broad-bladed grass and squat brush with spots on them (TGS 22), knife-grass (ToM epilogue), brown
// sawleaf and short, coiling chokevine (ToM epilogue), and pale, pulpy, waxen flowers that hang on weeds and seem to rot
// as one looks (EotW 48). Their sizes and exact shapes are ours.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';

/** In the order of StylePack.blight. */
export const DYES = ['blade', 'sawleaf', 'leaf', 'yellow', 'black', 'bloom', 'heart', 'vine'] as const;
type Dye = (typeof DYES)[number];
type V = [number, number, number];
/** How far a corner gives: with the wind, with the throb of something alive, and crawling. */
type Give = [sway: number, throb: number, crawl: number];

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const chance = (i: number, k: number) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;

class Cut {
  private at: number[] = []; private out: number[] = []; private band: number[] = []; private give: number[] = [];
  /** A triangle with light from `out`, its corners in any order. */
  tri(p: [V, V, V], out: [V, V, V], dye: Dye, tone: number, give: [Give, Give, Give]) {
    const face = cross(add(p[1], p[0], -1), add(p[2], p[0], -1)), mid = add(add(out[0], out[1]), out[2]), turn = face[0] * mid[0] + face[1] * mid[1] + face[2] * mid[2] < 0;
    for (const i of turn ? [0, 2, 1] : [0, 1, 2]) { this.at.push(...p[i]); this.out.push(...unit(out[i])); this.band.push(DYES.indexOf(dye) * 4 + Math.min(3.9, tone)); this.give.push(...give[i], 0); }
    return this;
  }
  /** A leaf or blade along a bent line, seen from both sides. */
  blade(foot: V, way: V, long: number, wide: number, droop: number, dye: Dye, tone: number, spot: Dye | null, steps = 2) {
    const side = unit(cross(way, [0, 1, 0.01])), up: V = [way[0] * 0.5, 0.85, way[2] * 0.5];
    const on = (t: number): V => add(add(foot, way, long * t), [0, -1, 0], long * droop * t * t), w = (t: number) => wide * Math.sin(Math.PI * (0.18 + 0.82 * t)) * 0.5;
    for (let k = 0; k < steps; k++) {
      const s = k / steps, t = (k + 1) / steps, a = add(on(s), side, -w(s)), b = add(on(s), side, w(s)), c = add(on(t), side, w(t)), d = add(on(t), side, -w(t)), last = k === steps - 1;
      const gs: Give = [s * s * long, 0, 0], gt: Give = [t * t * long, 0, 0], wears = spot && k === steps - 1 ? spot : dye, lit = tone * (0.72 + 0.5 * t);
      for (const o of [up, [-up[0], -up[1] * 0.4, -up[2]] as V]) {
        const e = o === up ? lit : lit * 0.7;
        if (last) this.tri([a, b, on(t)], [o, o, o], wears, e, [gs, gs, gt]); else this.tri([a, b, c], [o, o, o], wears, e, [gs, gs, gt]).tri([a, c, d], [o, o, o], wears, e, [gs, gt, gt]);
      }
    }
    return this;
  }
  /** A swollen thing on a lathe round a point: [radius, height]. */
  bulb(at: V, rings: [number, number][], sides: number, dye: (k: number, i: number) => Dye, tone: number, sway: number, throb: number) {
    const p = (k: number, i: number): V => { const a = ((i + 0.5 * (k % 2)) / sides) * TAU, r = rings[k][0]; return [at[0] + r * Math.cos(a), at[1] + rings[k][1], at[2] + r * Math.sin(a)]; };
    const o = (k: number, i: number): V => { const a = ((i + 0.5 * (k % 2)) / sides) * TAU; return [Math.cos(a), 0.3 + k * 0.35, Math.sin(a)]; }, g: Give = [sway, throb, 0];
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
      const q = k % 2 ? [[k - 1, i], [k - 1, i + 1], [k, i], [k, i + 1]] : [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]], [a, b, c, d] = q as [number, number][], t = tone * (0.7 + (0.5 * k) / rings.length);
      const three = (x: [number, number], y: [number, number], z: [number, number]) => this.tri([p(...x), p(...y), p(...z)], [o(...x), o(...y), o(...z)], dye(k, i), t, [g, g, g]);
      if (k % 2) { three(a, b, c); if (rings[k][0] > 0) three(b, d, c); } else { three(a, c, d); if (rings[k][0] > 0 || rings[k - 1][0] > 0) three(a, b, c); }
    }
    return this;
  }
  /** A vine of three sides along a line. */
  cord(on: (t: number) => V, thick: (t: number) => number, steps: number, dye: Dye, crawl: number) {
    const ring = (k: number, i: number): [V, V] => { const t = k / steps, p = on(t), way = unit(add(on(Math.min(1, t + 0.02)), on(Math.max(0, t - 0.02)), -1)), s = unit(cross(way, [0.1, 1, 0])), u = cross(s, way), a = (i / 3) * TAU + 0.5, o = add([s[0] * Math.cos(a), s[1] * Math.cos(a), s[2] * Math.cos(a)], u, Math.sin(a)); return [add(p, o, thick(t)), o]; };
    for (let k = 0; k < steps; k++) for (let i = 0; i < 3; i++) {
      const a = ring(k, i), b = ring(k, i + 1), c = ring(k + 1, i + 1), d = ring(k + 1, i), ga: Give = [0, 0, (crawl * k) / steps], gb: Give = [0, 0, (crawl * (k + 1)) / steps], tone = 0.8 + 0.4 * chance(k, i);
      this.tri([a[0], b[0], c[0]], [a[1], b[1], c[1]], dye, tone, [ga, ga, gb]).tri([a[0], c[0], d[0]], [a[1], c[1], d[1]], dye, tone, [ga, gb, gb]);
    }
    return this;
  }
  build() {
    const f = (a: number[], n: number) => new BufferAttribute(new Float32Array(a), n);
    return new BufferGeometry().setAttribute('position', f(this.at, 3)).setAttribute('normal', f(this.out, 3)).setAttribute('aBand', f(this.band, 1)).setAttribute('aFrom', f(this.give, 4));
  }
}
const round = (i: number, n: number, k: number, lean: number): V => { const a = ((i + 0.7 * chance(i, k)) / n) * TAU; return unit([Math.cos(a) * lean, 1, Math.sin(a) * lean]); };

const tuft = (dye: Dye, n: number, long: number, wide: number, k: number, droop: number) => {
  const c = new Cut();
  for (let i = 0; i < n; i++) {
    const way = round(i, n, k, 0.35 + 0.5 * chance(i, k + 1)), sick = chance(i, k + 2);
    c.blade([way[0] * 1.3, -0.15, way[2] * 1.3], way, long * (0.65 + 0.5 * chance(i, k + 3)), wide, droop * (0.5 + chance(i, k + 4)), dye, 0.85 + 0.3 * chance(i, k + 5), sick < 0.3 ? 'black' : sick < 0.5 ? 'yellow' : null);
  }
  return c.build();
};
/** Knee-high and broad in the blade. */
const knifegrass = () => tuft('blade', 9, 2.5, 0.26, 1, 0.35);
const sawleaf = () => tuft('sawleaf', 7, 1.7, 0.42, 20, 0.6);
/** A low heap of bloated leaves. */
const brush = () => {
  const c = new Cut();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, y = (i / 26) ** 0.8, r = 1.5 * Math.sqrt(1 - y * y * 0.9), way = unit([Math.cos(a) * r, 0.35 + y, Math.sin(a) * r]), dye = chance(i, 31);
    c.blade([way[0] * 0.25, 0.1 + y * 0.9, way[2] * 0.25], way, 1.15 + 0.5 * chance(i, 32), 0.62, 0.5, dye < 0.14 ? 'yellow' : 'leaf', 0.65 + 0.6 * y, dye > 0.72 ? 'black' : dye > 0.6 ? 'yellow' : null);
  }
  return c.build();
};
/** A weed with waxen flowers, heavy enough to hang. */
const bloom = () => {
  const c = new Cut();
  for (let n = 0; n < 3; n++) {
    const a = n * 2.3, tall = 2.5 - n * 0.5, lean: V = [Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7], on = (t: number): V => [lean[0] * t * t * 1.4, tall * Math.sin(t * 1.9) * 0.95, lean[2] * t * t * 1.4], head = on(1), sway = 0.8;
    c.cord(on, (t) => 0.07 - 0.02 * t, 4, 'leaf', 0);
    c.bulb([head[0], head[1] - 0.34, head[2]], [[0.03, 0.42], [0.2, 0.3], [0.24, 0.08], [0.1, -0.06]], 5, () => 'heart', 0.9, sway, 0.5);
    for (let i = 0; i < 6; i++) { const w = unit([Math.cos(i * 1.05 + n), -0.35, Math.sin(i * 1.05 + n)]); c.blade([head[0] + w[0] * 0.12, head[1] - 0.12, head[2] + w[2] * 0.12], w, 0.66, 0.42, 0.5, 'bloom', 0.95 + 0.2 * (i % 2), chance(i, n + 40) < 0.3 ? 'heart' : null); }
  }
  for (let i = 0; i < 5; i++) { const w = round(i, 5, 60, 1.3); c.blade([0, 0, 0], w, 1.2, 0.5, 0.7, 'leaf', 0.8, i % 2 ? 'black' : 'yellow'); }
  return c.build();
};
/** Coils that lie over the ground and never quite lie still. */
const chokevine = () => {
  const c = new Cut();
  for (let n = 0; n < 3; n++) {
    const a = n * 2.1 + 0.4, turns = 2.4 + n * 0.5;
    c.cord((t) => { const r = 0.34 * (1 - 0.5 * t), s = t * turns * TAU, far = 0.3 + 3.2 * t; return [Math.cos(a) * far + Math.cos(s) * r * Math.cos(a), 0.1 + r * (1 + Math.sin(s)) * 0.8, Math.sin(a) * far + Math.cos(s) * r * Math.sin(a)]; }, (t) => 0.09 * (1 - 0.75 * t), 16, 'vine', 1);
    for (let i = 0; i < 3; i++) { const t = 0.25 + i * 0.28, far = 0.3 + 3.2 * t; c.blade([Math.cos(a) * far, 0.35, Math.sin(a) * far], round(i, 3, 70 + n, 1), 0.55, 0.3, 0.6, 'leaf', 0.9, i ? 'black' : 'yellow', 1); }
  }
  return c.build();
};
export const PLANTS = ['knifegrass', 'sawleaf', 'brush', 'bloom', 'chokevine'] as const;
export const plantShapes = () => [knifegrass(), sawleaf(), brush(), bloom(), chokevine()];
/** One of the lights. */
export const spark = () => new Cut().bulb([0, 0, 0], [[0, -0.5], [0.5, 0], [0, 0.5]], 4, () => 'bloom', 1, 0, 0).build();
