// Dresses a body: each method is one garment, made to fit any frame. Heights are those of a man whose head's top is 1: the
// knee is 0.28, the hip 0.53, the waist 0.61, the shoulder 0.81. Angles are degrees from the front. Dyes are slots or names: see dyes.ts.
import { add, sub, unit, type V } from './rig';
import { B, measures } from './human';
import { gripOf } from './moves';
import { Body, steps, type Build } from './body';
import { Shape, type Paint, type Weigh } from './shape';
import type { Ink } from './dyes';

const RAD = Math.PI / 180;
/** Height of the platforms against the mud of Tear, in feet: two hands. */
export const CLOGS = 0.6;
/** Detail: 0 from a few steps away, 1 across a street, 2 from afar. */
export type Level = 0 | 1 | 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
/** Brightness that goes with a fold. */
const fold = (a: number, k: number, much: number) => 1 + much * Math.cos(a * k);

const mirrored = (half: readonly number[]) => [...half.slice(1).reverse().map((d) => -d), ...half.slice(0, -1)];
const FINE = mirrored(steps(0, 180, 15)), MIDDLE = mirrored([0, 14, 42, 78, 112, 146, 180]), FAR = mirrored([0, 60, 120, 180]), FOLDS = 9;

export interface Stripe { /** Heights it lies between. */ y: readonly [number, number]; ink: Ink; /** Degrees each way from the front. All round if not given. */ wide?: number }
export interface CoatCut {
  /** Where it ends. */ hem: number;
  ink?: Ink; trim?: Ink;
  /** How far the tail stands out at the hem, in feet. */ flare?: number;
  /** Degrees that it stands open at the front, above and below the waist. */ open?: number; split?: number;
  collar?: 'high' | 'long' | 'none'; belt?: Ink; stripes?: readonly Stripe[];
  sleeves?: Sleeves | null;
  /** Loose at the body, in feet. */ loose?: number;
  /** Rows of fastenings down the front. */ buttons?: Ink;
  /** Embroidery up the front edges. */ edge?: Ink;
}
export interface Sleeves { ink?: Ink; /** Where they end, from the shoulder (0) to the wrist (1). */ to?: number; loose?: number; /** Width at the end, in feet over the arm. */ wide?: number; cuff?: Ink; /** Full above, tight below, in two dyes. */ puff?: Ink; slash?: Ink }
export interface DressCut { hem: number; ink?: Ink; flare?: number; /** `oval` is high, with an opening below the throat. */ neck?: 'high' | 'round' | 'square' | 'narrow' | 'oval'; /** Sewn up at the left knee, over a petticoat. */ hitch?: boolean; trim?: Ink; /** A different dye from the waist down. */ skirt?: Ink; belt?: Ink; stripes?: readonly Stripe[]; panels?: Ink; pleats?: boolean; sleeves?: Sleeves; yoke?: Ink; split?: boolean }

type Device = 'bird' | 'horse' | 'disc' | 'flame';

export class Tailor {
  readonly s = new Shape(); readonly b: Body; readonly T: number;
  constructor(build: Build, readonly level: Level) { this.b = new Body(build); this.T = this.b.T; }
  private n(fine: number, mid: number, far = 4): number { return [fine, mid, far][this.level]; }
  /** Trousers hang over the boots, and hide the tops of them. */
  private trousers = false;
  /** How baggy they are, in feet, which what hangs over them has to clear. */
  private full = 0;
  private clear(y: number): number { return (0.02 + this.full * 0.75) * mix(0, 1, (0.57 - y) / 0.07); }
  /** Fine work, left out from afar. */
  private get near(): boolean { return this.level === 0; }
  private angles(n: number, from = -180, to = 180): number[] { const a = steps(from, to, n).map((d) => d * RAD); return to - from >= 360 ? a.slice(0, -1) : a; }

  /** Where cloth round the trunk has its columns and rows. All layers share them, so that one never shows through another. */
  private get ring(): readonly number[] { return [FINE, MIDDLE, FAR][this.level]; }
  private rows(a: number, b: number, cuts: readonly number[] = []): number[] {
    const gap = [0.03, 0.065, 0.15][this.level], out = [a, b, ...(this.level < 2 ? cuts.filter((c) => c > a && c < b) : [])];
    for (let i = Math.ceil(a / gap); i * gap < b; i++) if (out.every((y) => Math.abs(y - i * gap) > gap * 0.3)) out.push(i * gap);
    return [...new Set(out)].sort((p, q) => p - q);
  }

  // ---------- The body ----------
  /** Are the arms there whole, or only the hands? */
  private bare = false;
  /** Do the trousers end above the ankles? */
  private ankles = false;
  /** Face, neck, ears and hands. `bare` adds the trunk, the arms or the feet. */
  flesh({ hands = true, trunk = false, arms = false, fists = false }: { hands?: boolean; trunk?: boolean; arms?: boolean; fists?: boolean } = {}): this {
    const { s, b } = this;
    if (this.level === 2) s.net([0, 0.45, 0.8, 1].map((v) => this.angles(6).map((a) => b.head(v, a))), { round: true, weigh: b.headHold, paint: 'skin' });
    else {
      const cols = (this.near ? [0, 7, 14, 21, 28, 38, 52, 72, 95, 125, 155, 180] : [0, 28, 70, 125, 180]), around = [...cols.slice(1, -1).reverse().map((d) => -d), ...cols].map((d) => d * RAD);
      const rows = this.near ? [0, 0.04, 0.1, 0.16, 0.195, 0.22, 0.25, 0.31, 0.345, 0.38, 0.45, 0.495, 0.545, 0.6, 0.635, 0.7, 0.8, 0.9, 0.96, 1] : [0, 0.15, 0.35, 0.5, 0.58, 0.8, 1];
      s.net([rows[0], ...rows].map((v, i) => around.map((a) => (i ? b.head(v, a) : add(b.head(0, a), [0, 0.012 * this.T, 0]).map((q, k) => (k === 1 ? q : q * 0.5)) as unknown as V))), {
        round: true, weigh: b.headHold,
        paint: (_, __, c, r) => {
          const row = r - 1, j = (c + 0.5) % around.length, here = Math.abs(around[Math.floor(j)] + around[(Math.floor(j) + 1) % around.length]) / 2 / RAD, v = row < 0 ? 0 : (rows[row] + rows[Math.min(rows.length - 1, row + 1)]) / 2;
          if (c >= around.length - 1) return 'skin';
          if (this.near) {
            if (v > 0.495 && v < 0.545) { if (here > 14 && here < 21) return ['eyewhite', 0.82]; if (here > 21 && here < 28) return ['iris', 1]; if (here > 28 && here < 38) return ['eyewhite', 0.78]; }
            if (v > 0.6 && v < 0.635 && here > 7 && here < 38) return b.woman || b.child ? ['skin', 0.66] : ['hair', 0.95];
            if (v > 0.195 && v < 0.25 && here < 21) return ['skin', v < 0.22 ? 0.84 : 0.72];
            if (v > 0.545 && v < 0.6 && here > 14 && here < 38) return ['skin', 0.9];
          } else if (v > 0.5 && v < 0.58 && here > 10 && here < 50) return ['skin', 0.62];
          return 'skin';
        },
      });
      if (this.near) for (const k of [1, -1]) { const at = b.head(0.5, (k * 97 * Math.PI) / 180); s.tube([add(at, [0, -0.021 * this.T, 0]), add(at, [k * 0.006 * this.T, 0, -0.003 * this.T]), add(at, [k * 0.005 * this.T, 0.019 * this.T, -0.004 * this.T])], (t) => [0.004 * this.T * (0.6 + t), 0.01 * this.T * (0.5 + 0.9 * t)], 6, { weigh: b.headHold, paint: ['skin', 0.94] }); }
    }
    // The trunk goes on up into the neck, as one skin.
    const neck = [[0.75, 0.78, 0.81, 0.835, 0.86, 0.885], [0.77, 0.81, 0.845, 0.885], [0.842, 0.885]][this.level], ys = [...(trunk ? this.rows(0.5, neck[0]).slice(0, -1) : []), ...neck];
    s.net(ys.map((y) => this.ring.map((d) => b.trunk(y, d * RAD))), { round: true, weigh: b.trunkHold, paint: (u, _, __, r) => { const y = (ys[r] + ys[r + 1]) / 2; return ['skin', !trunk || y > 0.84 ? 0.95 : this.near && y > 0.62 && y < 0.755 && Math.abs(u - 0.5) < 0.04 ? 0.92 : 1]; } });
    this.bare = arms;
    if (arms) this.limb('arm', 0, 1, 0, 'skin');
    if (hands && this.level < 2) for (const k of [1, -1] as const) this.hand(k, fists);
    else if (hands) for (const k of [1, -1] as const) { const { w, e, hand } = b.arm(k), d = unit(sub(w, e)); s.tube([add(w, d, -0.02 * this.T), add(w, d, 0.1 * this.T)], () => 0.017 * this.T, 3, { weigh: b.only(hand), paint: 'skin' }); }
    return this;
  }
  private hand(k: 1 | -1, fist: boolean) {
    const { s, b, T } = this, { w, e, hand } = b.arm(k), d = unit(sub(w, e)), z: V = [0, 0, 1], weigh = b.only(hand), inward: V = [-k, 0, 0];
    const size = (b.woman || b.child ? 0.9 : 1) * T, palm = add(w, d, 0.05 * size);
    s.tube([add(w, d, -0.01 * size), add(w, d, 0.018 * size), palm], (t) => [0.0105 * size, mix(0.0145, 0.022, t * 1.6) * size], this.n(8, 5), { weigh, paint: 'skin' });
    const curl = fist ? 1 : 0.3, n = this.near ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const at = add(palm, z, (this.near ? (i - 1.5) * 0.0105 : 0) * size), l = (this.near ? [0.04, 0.046, 0.044, 0.035][i] : 0.045) * size, p1 = add(add(at, d, l * (1 - curl * 0.55)), inward, l * curl * 0.5), p2 = add(add(p1, d, l * (0.5 - curl * 0.85)), inward, l * (0.15 + curl * 0.45));
      s.tube([add(at, d, -0.008 * size), p1, p2], (t) => (this.near ? 0.0056 * (1 - t * 0.3) * size : [0.008 * size, 0.018 * size] as const), this.near ? 5 : 4, { weigh, paint: ['skin', i % 2 ? 0.97 : 1] });
    }
    const thumb = add(add(w, d, 0.018 * size), z, 0.016 * size);
    s.tube([thumb, add(add(thumb, d, 0.02 * size), z, 0.012 * size), add(add(add(thumb, d, 0.038 * size), z, (fist ? 0.002 : 0.012) * size), inward, (fist ? 0.02 : 0.006) * size)], (t) => 0.0072 * (1 - 0.3 * t) * size, this.n(5, 3), { weigh, paint: ['skin', 0.97] });
  }
  /** Where the sleeves put on so far end. */
  private readonly ends: number[] = [];
  /** `tuck` keeps the last of it close, as it goes into a boot without coming through.
   *  A sleeve or a hose over part of a limb. `more` is how far it stands off at each share of the way. A whole sleeve is closed
   *  at both ends, and no two may close in one plane, or they flicker: one that goes over another starts higher up by its own
   *  thickness, and ends a little sooner, which lets the cuff under it show. */
  private limb(which: 'arm' | 'leg', from: number, to: number, more: number | ((t: number) => number), paint: Paint | ((u: number, v: number) => Paint), rows = 9, tuck = false) {
    const { s, b } = this, off = typeof more === 'number' ? () => more : more;
    const cap = which === 'arm' && from === 0, start = cap ? (-0.5 * off(0)) / ((b.m.arm + b.m.fore) * this.T) : from;
    if (cap) { while (this.ends.some((e) => Math.abs(e - to) < 0.025)) to -= 0.03; this.ends.push(to); }
    for (const k of [1, -1] as const) {
      const part = which === 'arm' ? b.arm(k) : b.leg(k), n = this.n(rows, 4, 2), along = cap ? [start, 0.035, ...(this.near ? [0.09] : []), ...steps(0.16, to, n).flatMap((t, i) => (i === n && this.level === 1 && to > 0.9 ? [to - 0.09, t] : [t]))] : steps(from, to, n).flatMap((t, i) => (tuck && i === n && this.level === 1 ? [to - 0.04, t] : [t])), path = along.flatMap((t) => (which === 'arm' ? b.armPath(k, t, t, 0) : b.legPath(k, t, t, 0)));
      s.tube(path, (i) => { const at = along[Math.round(i * (along.length - 1))], r = (which === 'arm' ? b.armAt(at) : b.legAt(at)) + off(at); return cap ? r * Math.min(1, 0.5 + 0.5 * Math.sqrt(Math.max(0, at) / 0.13)) : r; }, this.n(12, 6, 3), { weigh: part.hold, caps: cap, paint: typeof paint === 'function' ? (u, _, __, r) => { const i = Math.min(along.length - 1, Math.max(1, r - (cap ? 0 : -1))); return paint(u, ((along[i - 1] + along[i]) / 2 - from) / (to - from)); } : paint });
    }
  }

  // ---------- Cloth ----------
  /** One piece of cloth round the trunk, from a hem up to the neck. `paint` is given the middle of each patch, and how wide that is, in degrees. */
  private wrap(ys: readonly number[], off: (y: number, a: number) => number, paint: (d: number, y: number, wide: number) => Paint | null, { from = -180, to = 180, weigh = this.b.skirtHold, lined }: { from?: number; to?: number; weigh?: Weigh; lined?: boolean } = {}): this {
    const full = to - from >= 360, near = (d: number) => this.ring.reduce((best, e) => (Math.abs(e - d) < Math.abs(best - d) ? e : best)), { b } = this;
    const ds = full ? this.ring : from < 0 ? this.ring.filter((d) => d >= near(from) && d <= near(to)) : [...this.ring, ...this.ring.map((d) => d + 360)].filter((d) => d >= near(from) && d <= 360 - near(360 - to));
    // Below the hips cloth hangs: it keeps the width of the hips and goes straight down, round both legs.
    const hang = b.round(0.53), point = (y: number, a: number): V => {
      const o = off(y, a) * (this.level === 2 ? 1.25 : 1);
      if (y >= 0.53) return b.trunk(y, a, o);
      const t = mix(1, 0, (y - 0.45) / 0.08), p = b.trunk(Math.max(y, 0.5), a, o), w = hang.w + o, d = hang.d * (1 + 0.05 * t) + o;
      return [mix(p[0], Math.sin(a) * w, t), b.y(y), mix(p[2], Math.cos(a) * d + hang.z, t)];
    };
    this.s.net(ys.map((y) => ds.map((d) => point(y, d * RAD))), { round: full, weigh, lined, paint: (_, __, c, r) => { const wide = (ds[c + 1] ?? 180) - ds[c]; return paint(((ds[c] + wide / 2 + 540) % 360) - 180, (ys[r] + ys[r + 1]) / 2, wide); } });
    return this;
  }
  /** Where the shirt's sleeves are in the shape. */
  private shirted: [number, number] = [0, 0];
  /** Takes away what a coat covers of the shirt's sleeves, all but the cuffs, so that none of it shows through when an arm swings. From afar the cuffs go too. */
  private hideSleeves() {
    const { index, pos } = this.s, [from, to] = this.shirted, wrists = ([1, -1] as const).map((k) => this.b.arm(k).w), kept: number[] = [];
    if (this.level < 2) for (let i = from; i < to; i += 3) if (wrists.some((w) => [0, 1, 2].every((c) => { const k = index[i + c] * 3; return Math.hypot(pos[k] - w[0], pos[k + 1] - w[1], pos[k + 2] - w[2]) < 0.05 * this.T; }))) kept.push(...index.slice(i, i + 3));
    index.splice(from, to - from, ...kept);
    this.shirted = [0, 0];
  }
  private sleeves({ ink = 'a', to = 1, loose = 0.03, wide = loose, cuff, puff, slash }: Sleeves, over = 0) {
    const edge = to - 0.09;
    if (to < 0.9 && !this.bare) { this.bare = true; this.limb('arm', to - 0.12, 1, 0, 'skin', 5); }
    this.limb('arm', 0, to, (t) => over + (puff && t < 0.56 ? 0.05 + 0.09 * Math.sin((t / 0.56) * Math.PI) : mix(loose, wide, (t - 0.5) / 0.5)) + (this.near ? 0.006 * Math.sin(t * 40) : 0), (u, v) => {
      const t = v * to;
      if (cuff && t > edge && this.level < 2) return cuff;
      if (puff && t < 0.56) return Math.floor(u * (this.near ? 12 : 6)) % 2 ? puff : ink;
      if (slash && t < 0.7 && Math.floor(u * 12) % 3 === 0) return slash;
      return [ink, 1 + 0.05 * Math.sin(t * 30 + u * 9)];
    }, 11);
  }
  shirt(ink: Ink = 'b', { hem = 0.575, neck = 0.845, loose = 0.03, sleeves = {} as Sleeves | null, open = 0 }: { hem?: number; neck?: number; loose?: number; sleeves?: Sleeves | null; open?: number } = {}): this {
    this.wrap(this.rows(hem, neck, [0.775, 0.835]), (y) => 0.02 + (y < 0.79 ? loose : loose * 0.3) + (hem < 0.53 ? this.clear(y) + 0.05 * mix(0, 1, (0.53 - y) / 0.1) : 0), (d, y) => (y > 0.775 && Math.abs(d) < open ? null : [ink, fold(d * RAD, 7, 0.05)]), { weigh: hem < 0.53 ? this.b.skirtHold : this.b.trunkHold });
    const from = this.s.index.length;
    if (sleeves) this.sleeves({ ink, loose: 0.04, ...sleeves });
    this.shirted = [from, this.s.index.length];
    return this;
  }
  coat({ hem, ink = 'a', trim, flare = 0.12, open = 0, split = 9, collar = 'high', belt, stripes = [], sleeves = {}, loose = 0.05, buttons, edge }: CoatCut): this {
    const { level } = this, flat = level === 2 ? [] : stripes;
    const off = (y: number, a: number) => 0.06 + this.clear(y) + (y > 0.79 ? 0.01 : loose) * (belt && Math.abs(y - 0.588) < 0.03 ? 0.4 : 1) + (y < 0.53 ? flare * ((0.53 - y) / (0.53 - hem)) * (1 + (this.near ? 0.16 * Math.cos(a * FOLDS) : 0)) : 0);
    this.wrap(this.rows(hem, 0.835, [0.56, 0.775, ...(belt ? [0.575, 0.6] : []), ...flat.flatMap((s) => s.y), ...(trim ? [hem + 0.013] : [])]), off, (d0, y, wide) => {
      const d = Math.abs(d0), gap = y < 0.56 ? split : open * mix(0.6, 1, (y - 0.6) / 0.2);
      if (gap && d < gap && level < 2) return null;
      if (belt && y > 0.575 && y < 0.6) return [belt, 0.95];
      for (const s of flat) if (y > s.y[0] && y < s.y[1] && d < (s.wide ?? 999)) return s.ink;
      if (trim && y < hem + 0.013 && level < 2) return trim;
      if (edge && level < 2 && d < gap + wide * (this.near ? 1 : 0.5)) return edge;
      return [ink, (y < 0.55 ? fold(d * RAD, FOLDS, 0.07) : 1) * (d < wide && !open ? 0.93 : 1)];
    });
    if (buttons && this.near) for (let y = 0.6; y < 0.82; y += 0.032) for (const d of open ? [open + 4] : [3]) { const p = this.b.trunk(y, d * RAD, off(y, 0) + 0.005); this.s.net([0.022, 0.016, 0].map((r, i) => this.angles(6).map((a): V => [p[0] + Math.sin(a) * r, p[1] - Math.cos(a) * r, p[2] + i * 0.008])), { round: true, weigh: this.b.trunkHold, paint: buttons }); }
    if (sleeves) { this.hideSleeves(); this.sleeves({ ink, ...(trim && { cuff: trim }), ...sleeves }, 0.045); }
    if (collar !== 'none' && level < 2) this.collar(trim ?? ink, collar);
    return this;
  }
  /** A narrow roll of fur round the neck. */
  furCollar(ink: Ink = 'darkbrown'): this {
    this.s.tube(this.angles(this.n(16, 8, 4), 16, 344).map((a) => this.b.trunk(0.836, a, 0.06)), (t) => 0.06 * (0.75 + Math.sin(t * Math.PI) * 0.5), this.n(8, 5, 3), { weigh: this.b.trunkHold, paint: (u, v) => [ink, 1 + 0.14 * Math.sin(u * 40 + v * 90)] });
    return this;
  }
  /** Small silver bells down the front of a coat and round the tops of the boots, at a height. */
  bells(top?: number): this {
    if (!this.near) return this;
    const bell = (p: V, weigh: Weigh) => this.s.turned(p, [[0, -0.03], [0.03, -0.022], [0.024, 0.012], [0, 0.024]], 7, { weigh, paint: 'silver' });
    for (const d of [-20, 20]) for (const y of [0.64, 0.69, 0.74]) bell(this.b.trunk(y, d * RAD, 0.15), this.b.trunkHold);
    if (top) for (const k of [1, -1] as const) { const { a, hold } = this.b.leg(k); for (const d of [-60, 0, 60, 120, 180, 240]) bell([a[0] + Math.sin(d * RAD) * 0.245, this.b.y(top) - 0.1, a[2] + Math.cos(d * RAD) * 0.245], hold); }
    return this;
  }
  /** A long open robe with wide sleeves, worked in another dye along its edges. */
  robe(ink: Ink, trim: Ink): this {
    this.wrap(this.rows(0.035, 0.84, [0.06]), (y, a) => 0.12 + this.hang(y, 0.035, 0.72) * (1 + (this.near ? 0.1 * Math.cos(a * FOLDS) : 0)), (d, y) => ((Math.abs(d) < 52 || y < 0.06) && this.level < 2 ? trim : this.near && (Math.floor(d / 15) * 7 + Math.floor(y * 30) * 3) % 11 === 0 ? trim : ink), { from: 38, to: 322, lined: this.level < 2 });
    this.sleeves({ ink, loose: 0.07, wide: 0.24, cuff: trim }, 0.04);
    return this;
  }
  /** Long nails, the first two on each hand lacquered. */
  nails(ink: Ink): this {
    if (!this.near) return this;
    const size = 0.9 * this.T;
    for (const k of [1, -1] as const) { const { w, e, hand } = this.b.arm(k), d = unit(sub(w, e)), q = add(add(w, d, 0.1 * size), [-k * 0.014 * size, 0, 0]); for (let i = 0; i < 4; i++) { const p = add(q, [0, 0, (i - 1.5) * 0.0105 * size]); this.s.tube([p, add(p, d, 0.1)], (t) => 0.02 * (1 - 0.6 * t), 4, { weigh: this.b.only(hand), paint: i > 1 ? ink : ['skin', 1.08] }); } }
    return this;
  }
  /** Other shades here and there over a coat, as cloth that hides its wearer has. */
  patches(inks: readonly Ink[]): this {
    if (this.level === 2) return this;
    const seen = (d: number, y: number) => Math.abs(Math.sin(Math.round(d) * 12.9 + Math.round(y * 200) * 78.2)) * 4373 % 1;
    return this.wrap(this.rows(0.42, 0.79, [0.56, 0.575, 0.6]), (y, a) => 0.128 + this.clear(y) + (y < 0.53 ? 0.13 * ((0.53 - y) / 0.11) * (1 + (this.near ? 0.16 * Math.cos(a * FOLDS) : 0)) : 0), (d, y) => { const r = seen(d, y); return (Math.abs(d) < 15 && y < 0.57) || (y > 0.57 && y < 0.605) || r < 0.66 ? null : inks[Math.floor(r * 97) % inks.length]; });
  }
  /** A collar by itself, laid over armor. */
  coatCollar(ink: Ink): this { if (this.level < 2) this.collar(ink, 'long', 0.1); return this; }
  private collar(ink: Ink, kind: 'high' | 'long', over = 0) {
    const { b } = this;
    if (kind === 'high') this.s.net([0.825, 0.845, 0.862].map((y, i) => this.angles(this.n(18, 8), 14, 346).map((a) => b.trunk(y, a, 0.035 + 0.012 * i))), { weigh: b.trunkHold, paint: [ink, 1.04] });
    // Laid flat over the shoulders, with long points down the chest.
    else this.s.net([0, 1, 2].map((i) => this.angles(this.n(18, 8), 12, 348).map((a) => { const f = Math.max(0, Math.cos(a)) ** 4; return b.trunk(mix(0.852, 0.8 - 0.06 * f, i / 2), a, 0.05 + over + 0.03 * i); })).reverse(), { weigh: b.trunkHold, paint: [ink, 1.05] });
  }
  vest(ink: Ink = 'c', { hem = 0.56, open = 16, trim, stripes, level: across = false }: { hem?: number; open?: number; trim?: Ink; /** In a second dye: upright, or `level`. */ stripes?: Ink; level?: boolean } = {}): this {
    return this.wrap(this.rows(hem, 0.825, [0.77]), (y) => 0.08 + (hem < 0.53 ? this.clear(y) + 0.06 * mix(0, 1, (0.53 - y) / 0.08) : 0), (d0, y, wide) => { const d = Math.abs(d0); return (d < open && this.level < 2) || (y > 0.77 && d > 62 && d < 118) ? null : trim && d < open + wide && this.level < 2 ? trim : stripes && Math.floor(across ? y * 33 : d / wide) % 2 ? stripes : ink; }, { weigh: hem < 0.53 ? this.b.skirtHold : this.b.trunkHold });
  }
  breeches(ink: Ink = 'c', { baggy = 0.02, to = 0.96, tied = false, stitch }: { baggy?: number; /** How far down the leg. */ to?: number; tied?: boolean; /** Embroidery down the leg. */ stitch?: Ink } = {}): this {
    const { b, s } = this;
    this.trousers = to > 0.9 && !tied; this.ankles = !this.trousers && to > 0.7; this.full = baggy;
    s.net(this.rows(0.455, 0.62).map((y) => this.ring.map((d) => b.trunk(y, d * RAD, 0.012 + baggy * 0.35))), { round: true, weigh: b.trunkHold, paint: ink });
    this.limb('leg', 0.02, to, (t) => 0.018 + baggy * (t < 0.15 ? 0.5 + t * 3 : tied || to < 0.8 ? Math.min(1, Math.max(0, to - t - 0.035) * 7 + 0.1) : 1), (u, v) => (stitch && this.level < 2 && Math.floor(u * 12) % 6 === (this.near ? 3 : 2) && (v * 14) % 2 < 1.5 ? stitch : [ink, 1 + 0.05 * Math.cos(u * 30) * Math.min(1, baggy * 8)]), 11, to < 0.8);
    return this;
  }
  /** Hose and short leggings are breeches. Boots reach up to `to`, the knee being 0.28, and go on after the breeches. */
  boots(ink: Ink = 'darkleather', { to = 0.24, laced = false, turned, toe = 1 }: { to?: number; laced?: boolean; /** The top folded down, in this dye. */ turned?: Ink; toe?: number } = {}): this {
    const { b, s, T } = this;
    if (this.trousers) to = Math.min(to, 0.08);
    else if (to < 0.1 && (this.level < 2 || this.ankles)) this.limb('leg', 0.78, 1, 0, 'skin', 2);
    for (const k of [1, -1] as const) {
      const { a, hold, foot } = b.leg(k), top = b.y(to), n = this.n(7, 3, 1), low = a[1] * 0.75;
      const shank = (y: number) => b.legAt(Math.min(1, Math.max(0, (b.leg(k).h[1] - y) / (b.leg(k).h[1] - a[1]))));
      if (top > a[1]) s.net(steps(low, top, n).map((y, i) => this.angles(this.n(12, 6, 4)).map((g): V => [a[0] + Math.sin(g) * (shank(y) + 0.028), y, a[2] + Math.cos(g) * (shank(y) + 0.028) + (i === 0 ? 0.008 * T : 0)])), { round: true, weigh: hold, paint: (u, v) => (laced && this.near && Math.abs(u - 0.5) < 0.1 && Math.floor(v * n) % 2 ? [ink, 0.6] : turned && v > 0.8 ? turned : ink) });
      // The foot, from the heel to the toes.
      const L = 0.152 * T * toe, rings = this.n(7, 4, 2);
      s.tube(steps(0, 1, rings).map((t): V => [a[0], mix(0.026, 0.015, t) * T, (-0.036 + 0.152 * toe * t) * T]), (t) => [L * mix(0.145, 0.21, Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.72)) * (t > 0.9 ? 0.72 : 1) * 1.02, mix(0.03, 0.013, t) * T * (t < 0.06 ? 0.75 : 1)], this.n(9, 5, 4), { weigh: b.only(foot), paint: (u, v) => [ink, this.near && Math.abs(u - 0.5) < 0.2 && v > 0 ? 0.75 : 1] });
    }
    return this;
  }
  shoes(ink: Ink = 'leather'): this { return this.boots(ink, { to: 0.06 }); }
  /** Wooden platforms tied under the shoes, against the mud. They reach below the ground: the look's `lift` stands its wearer on them. */
  clogs(ink: Ink = 'wood', high = CLOGS): this {
    const { b, s, T } = this;
    if (this.level === 2) return this;
    for (const k of [1, -1] as const) { const { a, foot } = b.leg(k), w = 0.034 * T; s.box([a[0] - w, -0.1, a[2] - 0.045 * T], [a[0] + w, 0.02, a[2] + 0.12 * T], b.only(foot), ink); for (const z of [-0.025, 0.07]) s.box([a[0] - w * 0.9, -high, a[2] + z * T], [a[0] + w * 0.9, -0.1, a[2] + (z + 0.03) * T], b.only(foot), [ink, 0.85]); }
    return this;
  }
  barefoot(): this {
    this.boots('skin', { to: 0.05, toe: 0.98 });
    return this;
  }
  bareLegs(from = 0.5): this { this.limb('leg', from, 1, 0, 'skin', 5); return this; }
  dress({ hem, ink = 'a', flare = 0.32, neck = 'high', trim, skirt = ink, belt, stripes = [], panels, pleats = false, sleeves = {}, yoke, split = false, hitch = false }: DressCut): this {
    const top = { high: 0.862, round: 0.83, square: 0.825, narrow: 0.84, oval: 0.862 }[neck], low = neck === 'square' ? 0.765 : neck === 'narrow' || neck === 'oval' ? 0.77 : 0.785, k = pleats ? 15 : FOLDS, { near, level } = this, flat = level === 2 ? [] : stripes;
    const off = (y: number, a: number) => 0.04 + (y < 0.6 ? 0.02 + this.hang(y, hem, flare) * (1 + (near ? (pleats ? 0.1 : 0.16) * Math.cos(a * k) : 0)) : 0);
    this.wrap(this.rows(hem, top, [0.6, ...(belt ? [0.617] : []), ...(neck !== 'high' ? [low] : []), ...(neck === 'oval' ? [0.815] : []), ...(hitch ? [0.2, 0.25, 0.3] : []), ...(trim ? [hem + 0.02, top - 0.014] : []), ...(panels ? [0.5, 0.66, 0.775] : []), ...flat.flatMap((s) => s.y)]), off, (d0, y, wide) => {
      const d = Math.abs(d0);
      if (neck !== 'high' && y > low && d < (neck === 'narrow' || neck === 'oval' ? 24 : 40) && (neck !== 'oval' || y < 0.815)) return null;
      if (hitch && d0 > 20 && d0 < 110 && y < 0.3 - 0.14 * Math.abs(d0 - 62) / 48) return null;
      if (belt && y > 0.6 && y < 0.617) return belt;
      if (trim && level < 2 && (y < hem + 0.02 || y > top - 0.014)) return trim;
      for (const s of flat) if (y > s.y[0] && y < s.y[1] && d < (s.wide ?? 999)) return s.ink;
      if (panels && level < 2 && ((y > 0.66 && y < 0.775 && d < 40) || (y < 0.5 && d > 62 && d < 118))) return panels;
      if (yoke && y > 0.77) return yoke;
      if (split && y < 0.5 && d < wide) return [skirt, 0.55];
      return [y < 0.6 ? skirt : ink, y < 0.6 ? fold(d * RAD, k, pleats ? 0.13 : 0.08) : 1];
    });
    if (panels && near) for (const [d, hi, lo] of [[0, 0.768, 0.67], [90, 0.48, hem + 0.05], [-90, 0.48, hem + 0.05]] as const) for (const k of [1, -1]) { // forked lightning
      const at = (v: number, u: number): V => { const y = mix(lo, hi, v), a = (d + u) * RAD, o = off(y, a) + 0.02; if (y > 0.53) return this.b.trunk(y, a, o); const h = this.b.round(0.53); return [Math.sin(a) * (h.w + o), this.b.y(y), Math.cos(a) * (h.d * 1.05 + o) + h.z]; };
      const zig = [[1, 0], [0.72, 7 * k], [0.66, -1 * k], [0.34, 15 * k], [0.28, 6 * k], [0, 20 * k]] as const;
      this.s.net([...zig].reverse().map(([v, u], i) => [-1, 1].map((e) => at(v, u + e * (0.6 + i * 0.55)))), { weigh: this.b.skirtHold, paint: ['silver', 1.1], flat: true });
    }
    this.sleeves({ ink, loose: 0.02, ...(trim && { cuff: trim }), ...sleeves }, 0.015);
    return this;
  }
  /** How far a skirt stands out at a height, in feet. */
  private hang(y: number, hem: number, flare: number): number { return flare * Math.max(0, (0.6 - y) / (0.6 - hem)) ** 0.85; }
  /** Under a dress with a hitched skirt, of the same hem and flare. */
  petticoat(ink: Ink = 'd', { hem = 0.05, flare = 0.44 }: { hem?: number; flare?: number } = {}): this {
    return this.wrap(this.rows(hem + 0.035, 0.45), (y, a) => 0.015 + this.hang(y, hem, flare) * (0.93 + (this.near ? 0.13 * Math.cos(a * FOLDS) : 0)), (d) => [ink, fold(d * RAD, FOLDS, 0.12)]);
  }
  /** A skirt from the waist, to go with a blouse, which is a shirt. */
  skirt(ink: Ink = 'a', { hem = 0.07, flare = 0.4, belt = ink }: { hem?: number; flare?: number; belt?: Ink } = {}): this {
    return this.wrap(this.rows(hem, 0.625, [0.61]), (y, a) => 0.075 + this.hang(y, hem, flare) * (1 + (this.near ? 0.16 * Math.cos(a * FOLDS) : 0)), (d, y) => (y > 0.61 ? belt : [ink, fold(d * RAD, FOLDS, 0.1)]));
  }
  /** Tied on over a skirt as wide as `flare`. `stripes` go down it. */
  apron(ink: Ink = 'b', { hem = 0.14, flare = 0.4, wide = 48, bib = false, stripes, from = 0.625, over = 0, long = 0.07 }: { hem?: number; /** As the skirt under it. */ flare?: number; wide?: number; bib?: boolean; stripes?: Ink; from?: number; over?: number; /** Where the skirt ends. */ long?: number } = {}): this {
    const paint = (d: number, y: number, each: number): Paint => (y < hem + 0.01 && this.near ? [ink, 0.7] : stripes && Math.floor(Math.abs(d) / each) % 2 === 0 ? stripes : [ink, 1 + 0.03 * Math.cos(d * RAD * 9)]);
    this.wrap(this.rows(hem, from, this.near ? [hem + 0.01] : []), (y, a) => 0.1 + over + this.hang(y, long, flare) * (1 + (this.near ? 0.16 * Math.cos(a * FOLDS) : 0)), paint, { from: -wide, to: wide });
    if (bib) this.wrap(this.rows(from, 0.765), () => 0.085 + over, paint, { from: -36, to: 36, weigh: this.b.trunkHold });
    if (this.near) this.wrap([from - 0.012, from], () => 0.1 + over, () => [ink, 0.9], { from: wide, to: 360 - wide, weigh: this.b.trunkHold });
    return this;
  }
  /** Open down the front, from the neck. */
  cloak(ink: Ink = 'd', { hem = 0.12, open = 30, trim, hood = 'back', patches }: { hem?: number; open?: number; trim?: Ink; hood?: 'up' | 'back' | 'none'; patches?: readonly Ink[] } = {}): this {
    const { b, s } = this, cols = this.n(26, 10, 5), ys = this.rows(hem, 0.85, [hem + 0.02]), wide = b.joint(B.armL)[0] + 0.045 * this.T, { near } = this;
    const as = this.angles(cols, open * 0.4, 360 - open * 0.4);
    s.net(ys.map((y) => as.map((a0, c): V => {
      const edge = Math.min(c, cols - c) / cols, t = mix(0, 1, (0.83 - y) / 0.1), low = mix(0, 1, (0.75 - y) / 0.65), a = a0 + (edge < 0.25 ? (c < cols / 2 ? 1 : -1) * low * open * RAD * (1 - edge * 4) : 0);
      const n = b.trunk(Math.max(0.6, y), a, 0.09), rx = mix(Math.hypot(n[0] / (Math.sin(a) || 1)) || 0.2, wide + 0.1 + 0.28 * low, t), f = 1 + (near ? 0.07 * low * Math.cos(a * 9) : 0);
      const x = Math.abs(Math.sin(a)) < 0.05 ? n[0] : mix(n[0], Math.sin(a) * rx * f, t), z = mix(n[2], Math.cos(a) * (0.62 * (wide + 0.1) + (Math.cos(a) < 0 ? 0.3 : 0.1) * low) * f, t);
      return [x, b.y(y), z];
    })), { weigh: b.capeHold, lined: this.level < 2, paint: (_, v, c, r) => (trim && this.level < 2 && (c === 0 || c === cols - 1 || r === 0) ? trim : patches && this.level < 2 ? patches[Math.floor(Math.abs(Math.sin(c * 12.9 + Math.floor(v * 9) * 78.2)) * 4373) % patches.length] : [ink, fold((c / cols) * 6.28, 9, 0.06)]) });
    if (hood === 'up') this.hood(ink, trim);
    else if (hood === 'back' && this.level < 2) s.tube([-100, -60, -25, 0, 25, 60, 100].map((d) => { const p = b.trunk(0.835, (180 - d) * RAD, 0.08); return add(p, [0, -0.012 * this.T * Math.cos(d * RAD), -0.018 * this.T * Math.cos(d * RAD)]); }), (t) => 0.018 * this.T * (0.35 + Math.sin(t * Math.PI)), this.n(8, 5), { weigh: b.trunkHold, paint: [ink, 0.92] });
    return this;
  }
  /** Round the head, open at the face. */
  hood(ink: Ink = 'd', trim?: Ink): this {
    const { b, s } = this, cols = this.n(16, 8, 4);
    s.net([-0.3, -0.12, 0.1, 0.35, 0.6, 0.85, 1.02, 1.07].filter((_, i) => this.level === 0 || i % 2 === 0 || i === 7).map((v, i, all) => this.angles(cols, 52, 308).map((a): V => {
      const p = b.head(Math.min(0.98, Math.max(0.3, v)), a, 0.09), y = this.T * (b.m.chin + (1 - b.m.chin) * v), last = i === all.length - 1 ? 0.1 : v > 1 ? 0.55 : 1;
      return [p[0] * last * (v < 0 ? 1.15 : 1), y, (p[2] + (Math.cos(a) > 0 ? 0.05 : -0.03)) * (v > 1 ? 0.8 : 1)];
    })), { weigh: (p) => (p[1] < b.y(0.865) ? b.trunkHold(p) : b.headHold(p)), paint: (_, __, c) => (trim && (c === 0 || c === cols - 1) ? trim : ink) });
    return this;
  }
  /** Round the shoulders, or, `low`, looped over the elbows. */
  shawl(ink: Ink = 'd', { fringe, hem = 0.6 }: { fringe?: Ink; hem?: number } = {}): this {
    const { b, s } = this, cols = this.n(24, 10, 6), wide = b.joint(B.armL)[0] + 0.062 * this.T, ys = this.rows(hem, 0.845, [hem + 0.02]);
    s.net(ys.map((y) => this.angles(cols, 10, 350).map((a): V => {
      const back = (1 - Math.cos(a)) / 2, yy = mix(y, mix(0.845, y, back * 0.35 + 0.65), 1), t = mix(0, 1, (0.843 - yy) / 0.045), n = b.trunk(Math.max(0.6, yy), a, 0.07), c = Math.cos(a), up = 0.026 * this.T * Math.sin(a) ** 2 * mix(0, 1, (yy - 0.7) / 0.1); // over the shoulders
      return [mix(n[0], Math.sin(a) * (wide + 0.03), t), b.y(yy) + up, mix(n[2], c * (c > 0 ? 0.5 : 0.52) * wide + n[2] * 0.25, t)];
    })), { weigh: (p) => { const k = Math.min(1, Math.max(0, (Math.abs(p[0]) - b.joint(B.armL)[0] * 0.8) / (0.05 * this.T))) * Math.min(1, Math.max(0, (b.y(0.83) - p[1]) / (0.1 * this.T))) * 0.8; return [[B.chest, 1 - k], [p[0] > 0 ? B.armL : B.armR, k]]; }, paint: (_, __, c, r) => (r === 0 && fringe ? fringe : [ink, fold((c / cols) * 6.28, 11, 0.08)]) });
    return this;
  }
  sash(ink: Ink = 'd', { y = 0.6, tail = true }: { y?: number; tail?: boolean } = {}): this {
    this.wrap([y - 0.022, y, y + 0.02], () => 0.085, (d) => [ink, fold(d * RAD, 15, 0.06)], { weigh: this.b.trunkHold });
    if (tail && this.level < 2) { const p = this.b.trunk(y - 0.01, 38 * RAD, 0.11); this.s.tube([p, add(p, [0.01, -0.06 * this.T, 0.03]), add(p, [0.02, -0.13 * this.T, 0.03])], (t) => [0.05 + 0.03 * t, 0.012], this.n(6, 4), { weigh: this.b.skirtHold, paint: ink }); }
    return this;
  }
  belt(ink: Ink = 'leather', { y = 0.59, off = 0.09, knife = false }: { y?: number; off?: number; knife?: boolean } = {}): this {
    if (this.level === 2) return this;
    this.wrap([y - 0.011, y + 0.011], () => off, (d) => (this.near && Math.abs(d) < 12 ? 'brass' : ink), { weigh: this.b.trunkHold });
    if (knife) { const p = this.b.trunk(y, -70 * RAD, off + 0.03); this.s.tube([add(p, [0, 0.03 * this.T, 0.01]), p, add(p, [-0.02, -0.11 * this.T, 0.02])], (t) => [0.012, t < 0.3 ? 0.02 : 0.036 * (1 - t * 0.6)], 5, { weigh: this.b.skirtHold, paint: (_, v) => (v < 0.4 ? 'wood' : 'darkleather') }); }
    return this;
  }
  /** Loops of chain, a string of beads, or medals across the chest. */
  chains(ink: Ink = 'silver', { n = 2, low = 0.7, wide = 46 }: { n?: number; low?: number; wide?: number } = {}): this {
    if (this.level === 2) return this;
    for (let i = 0; i < n; i++) this.s.tube(steps(-1, 1, this.n(14, 6)).map((t) => this.b.trunk(mix(low + i * 0.022, 0.8, t * t), t * wide * RAD, 0.1)), () => 0.011, this.n(5, 3), { weigh: this.b.trunkHold, paint: (_, v) => [ink, this.near && Math.floor(v * 16) % 2 ? 0.8 : 1.05] });
    return this;
  }
  /** Strings of beads close round the neck, and bracelets. */
  beads(inks: readonly Ink[] = ['brass', 'ivory'], { bracelets = true }: { bracelets?: boolean } = {}): this {
    const { b, s } = this;
    if (this.level === 2) return this;
    inks.forEach((ink, i) => s.tube(steps(-1, 1, this.n(16, 6)).map((t) => b.trunk(0.815 - 0.022 * i - (1 - t * t) * 0.035 * (i + 1), t * 75 * RAD, 0.12)), () => 0.02, this.n(5, 3), { weigh: b.trunkHold, paint: (_, v) => [ink, Math.floor(v * 17) % 2 ? 0.82 : 1.05] }));
    if (bracelets && this.near) for (const k of [1, -1] as const) { const { hold } = b.arm(k); inks.forEach((ink, i) => { const p = b.armPath(k, 0.9 - i * 0.05, 0.93 - i * 0.05, 1); s.tube(p, () => b.armAt(0.9) + 0.035, 9, { weigh: hold, paint: ink }); }); }
    return this;
  }
  /** A stiff wheel of lace round the neck. */
  ruff(ink: Ink = 'white', wide = 0.25): this {
    const { b } = this, n = this.n(40, 14, 6);
    this.s.net([0, 1, 2].map((i) => this.angles(n).map((a, c): V => { const p = b.trunk(0.85, a, 0.02 + wide * (i / 2)); return [p[0], p[1] + 0.05 + (this.level === 0 ? (c % 2 ? 0.075 : -0.035) : 0) * i * 0.6 + 0.02 * i, p[2]]; })).reverse(), { round: true, weigh: b.trunkHold, paint: (_, __, c) => [ink, c % 2 ? 0.9 : 1.03] });
    return this;
  }

  // ---------- Armor ----------
  plate(ink: Ink = 'steel', { low = 0.57, trim }: { low?: number; trim?: Ink } = {}): this {
    const ridge = (a: number) => 0.03 * Math.exp(-((a / 0.35) ** 2));
    return this.wrap(this.rows(low, 0.825, [low + 0.02, 0.77, 0.8]), (y, a) => 0.12 + ridge(a) + (y < 0.6 ? 0.03 : 0), (d0, y) => { const d = Math.abs(d0); return y > 0.77 && d > 62 && d < 118 ? null : trim && this.level < 2 && (y < low + 0.02 || y > 0.8) ? trim : [ink, 1 + 0.08 * Math.cos(d * 2 * RAD)]; }, { weigh: this.b.trunkHold });
  }
  /** Overlapping plates all down the trunk, and over the arms and the thighs. */
  segments(inks: readonly [Ink, Ink, Ink?], { low = 0.42 }: { low?: number } = {}): this {
    const { b, s } = this, n = this.n(11, 6, 3);
    for (let i = 0; i < n; i++) {
      const y0 = mix(low, 0.825, i / n), y1 = mix(low, 0.825, (i + 1.25) / n);
      this.wrap([y0, Math.min(0.83, y1)], (y) => (y === y0 ? 0.15 : 0.1) + (y < 0.53 ? 0.1 * ((0.53 - y) / 0.1) : 0), (d) => (y0 > 0.76 && Math.abs(Math.abs(d) - 90) < 28 ? null : inks[Math.abs(d) < 30 && inks[2] ? 2 : i % 2] as Ink));
    }
    if (this.level === 2) this.limb('arm', 0, 0.94, 0.06, inks[1]);
    if (this.level < 2) for (const k of [1, -1] as const) {
      const { hold } = b.arm(k), m = this.n(8, 4);
      for (let i = 0; i < m; i++) s.tube(b.armPath(k, i * (0.92 / m), (i + 1.2) * (0.92 / m), 1), (t) => b.armAt((i / m) * 0.92) + (i < 2 ? 0.1 : 0.05) + 0.035 * t, this.n(10, 6), { weigh: hold, paint: inks[i % 2] as Ink, caps: i === 0 });
    }
    return this;
  }
  /** Rings of mail at the arms and under the hem. */
  mail(ink: Ink = 'darksteel', hem = 0.4): this {
    const grain = (a: number, y: number): Paint => [ink, this.near ? 0.9 + 0.2 * ((Math.floor(a * 9) + Math.floor(y * 90)) % 2) : 1];
    this.wrap(this.rows(hem, 0.845), (y) => 0.05 + (y < 0.53 ? 0.1 : 0), (d, y) => grain(d * RAD, y));
    this.limb('arm', 0, 0.96, 0.03, (u, v) => grain(u * 6, v));
    return this;
  }
  shoulderPlates(ink: Ink = 'steel'): this {
    for (const k of [1, -1] as const) { const { hold } = this.b.arm(k); for (let i = 0; i < this.n(3, 1, 1); i++) this.s.tube(this.b.armPath(k, i ? i * 0.1 : -0.03, 0.17 + i * 0.1, 2), (t) => this.b.armAt(0.1) + 0.085 - 0.012 * i + 0.02 * t, this.n(12, 6, 4), { weigh: hold, paint: [ink, 1 - 0.05 * i], caps: i === 0 }); }
    return this;
  }
  /** A cloth tunic over armor, open at the sides, with a device on the chest. */
  surcoat(ink: Ink = 'a', { hem = 0.32, badge, device = 'bird', trim }: { hem?: number; badge?: Ink; device?: Device | 'none'; trim?: Ink } = {}): this {
    this.wrap(this.rows(hem, 0.825, [hem + 0.014, 0.52, 0.77]), (y, a) => 0.17 + (y < 0.53 ? 0.16 * ((0.53 - y) / (0.53 - hem)) * (1 + (this.near ? 0.15 * Math.cos(a * FOLDS) : 0)) : 0), (d0, y) => { const d = Math.abs(d0); return y > 0.77 && d > 62 && d < 118 ? null : y < 0.52 && d < 8 && this.level < 2 ? null : trim && y < hem + 0.014 && this.level < 2 ? trim : [ink, y < 0.55 ? fold(d * RAD, FOLDS, 0.07) : 1]; });
    if (badge && device !== 'none' && this.level < 2) this.badge(badge, device, 0.19);
    return this;
  }
  /** A small device of cloth stitched on the chest. */
  badge(ink: Ink, device: Device, off = 0.16): this {
    // Half outlines, from the bottom up: a bird with its wings spread, a horse's head, a round patch and a flame, which is a teardrop.
    const rows = { bird: [[0, 0.3], [0.2, 0.1], [0.42, 0.16], [0.52, 0.95], [0.72, 1], [0.8, 0.2], [1, 0.1]], horse: [[0, 0.42], [0.35, 0.3], [0.55, 0.5], [0.75, 0.55], [1, 0.14]], disc: [[0, 0.12], [0.2, 0.42], [0.5, 0.55], [0.8, 0.42], [1, 0.12]], flame: [[0, 0.12], [0.15, 0.42], [0.35, 0.5], [0.6, 0.3], [0.85, 0.1], [1, 0.02]] }[device];
    const at = (u: number, v: number): V => this.b.trunk(0.69 + 0.075 * v, u * 24 * RAD, off);
    this.s.net(rows.map(([v, w]) => [-1, -0.5, 0, 0.5, 1].map((u) => at(u * w, v + (device === 'bird' ? 0.28 * (Math.abs(u) * w) ** 1.5 * v : 0)))), { weigh: this.b.trunkHold, paint: ink });
    return this;
  }

  /** What the men of the Black Tower wear on a high collar: a sword in silver on one side of the throat, and on the other a dragon in gold and red. */
  pins(...which: readonly ('sword' | 'dragon')[]): this {
    if (!this.near) return this;
    const { b } = this, weigh = b.trunkHold, at = (k: number, u: number, v: number): V => b.trunk(0.846 + 0.012 * v, k * (32 + 13 * u) * RAD, 0.075);
    if (which.includes('sword')) this.s.net([[-1, 0.05], [0.25, 0.16], [0.3, 0.5], [0.42, 0.5], [0.48, 0.1], [1, 0.1]].map(([v, w]) => [-w, w].map((u) => at(1, u, v))), { weigh, paint: 'steel' });
    if (which.includes('dragon')) this.s.net([-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => [-0.35, 0, 0.35].map((v) => at(-1, u, v + 0.5 * Math.sin(u * 4.4)))), { weigh, paint: (_, v) => (v < 0.5 ? 'gold' : 'crimson') });
    return this;
  }

  // ---------- The head ----------
  /** Hair close to the head, from a line round it. */
  hair(kind: 'short' | 'cropped' | 'full' | 'bowl' | 'shavedbowl' | 'back' | 'crest' | 'halfshaved' | 'frontshaved' | 'topknot' | 'thin' = 'short', ink: Ink = 'hair'): this {
    const { b, s } = this, cols = this.n(26, 12, 6), thick = { short: 0.05, cropped: 0.022, full: 0.085, bowl: 0.06, shavedbowl: 0.07, back: 0.04, crest: 0.05, halfshaved: 0.055, frontshaved: 0.05, topknot: 0.03, thin: 0.02 }[kind];
    const line = (d: number): number => { // the hairline, from the front to the nape
      if (kind === 'bowl') return d < 55 ? 0.7 : d < 95 ? mix(0.7, 0.44, (d - 55) / 40) : 0.36;
      if (kind === 'shavedbowl') return d < 50 ? 0.72 : 0.62;
      if (kind === 'topknot') return 0.9;
      if (kind === 'thin') return d < 92 ? 0.5 : d < 110 ? 0.55 : 0.14;
      const nape = kind === 'cropped' ? 0.16 : 0.08, front = kind === 'frontshaved' ? 0.93 : 0.77;
      return d < 42 ? front : d < 74 ? mix(front, 0.46, (d - 42) / 32) : d < 86 ? 0.42 : d < 104 ? 0.6 : mix(0.4, nape, (d - 104) / 40);
    };
    const rows = this.n(7, 4, 2);
    s.net(steps(0, 1, rows).map((t) => this.angles(cols).map((a) => { const d = Math.abs(a) / RAD, v = mix(line(d), 1, t), r = this.near ? 1 + 0.25 * Math.sin(a * 13 + t * 5) : 1; return b.head(v, a, (thick + 0.02 * this.level) * (t === 0 && this.near ? 0.25 : t < 0.2 ? 0.8 : 1) * r); })), {
      round: true, weigh: b.headHold, paint: (u, v) => { const d = Math.abs(u - 0.5) * 360; return (kind === 'crest' && d > 38 && d < 152) || (kind === 'halfshaved' && u > 0.53) || (kind === 'thin' && (v > 0.45 || d < 78)) ? null : [ink, 1 + 0.1 * Math.sin(u * 60)]; },
    });
    if (kind === 'topknot' || kind === 'crest') {
      const c = b.head(0.99, 0, 0.02);
      if (kind === 'topknot') this.lock([add(c, [0, -0.01, -0.02]), add(c, [0, 0.13, -0.05]), add(c, [0, 0.13, -0.2]), add(c, [0, -0.08, -0.31]), add(c, [0, -0.28, -0.33])], 0.055, ink, b.headHold);
    }
    return this;
  }
  private lock(path: readonly V[], r: number, ink: Ink, weigh: Weigh, twist = 0) {
    const n = this.n(Math.max(8, twist * 3), 6, 3), at = (t: number): V => { const k = Math.min(path.length - 1.001, t * (path.length - 1)), i = Math.floor(k); return add(path[i], sub(path[i + 1], path[i]), k - i); };
    this.s.tube(steps(0, 1, n).map(at), (t) => r * (1 - 0.5 * t * t) * (twist && this.near ? 1 + 0.22 * Math.sin(t * n * 2.1) : 1), this.n(8, 5, 3), { weigh, paint: (u, v) => [ink, twist ? 0.9 + 0.2 * ((Math.floor(v * n) + Math.floor(u * 2)) % 2) : 1 + 0.08 * Math.sin(u * 25)] });
  }
  private draped: Weigh = (p) => { const k = Math.min(1, Math.max(0, (this.b.y(0.875) - p[1]) / (0.05 * this.T))); return [[B.head, 1 - k], [B.chest, k]]; };
  /** One braid: over the left shoulder, or down the back. */
  braid({ over = true, right = false, to = 0.66, ink = 'hair' as Ink, tie = 'd' as Ink }: { over?: boolean; /** Over the right shoulder. */ right?: boolean; to?: number; ink?: Ink; tie?: Ink } = {}): this {
    const { b } = this, side = right ? -1 : 1, at = (y: number, d: number, off: number) => b.trunk(y, d * side * RAD, off), nape = b.head(0.2, 168 * side * RAD, 0.03);
    const path = over ? [nape, at(0.85, 125, 0.1), at(0.828, 78, 0.09), at(0.8, 42, 0.1), at(0.74, 32, 0.11), at(to, 30, 0.1)] : [nape, at(0.84, 180, 0.09), at(0.77, 180, 0.1), at(to, 180, 0.11)];
    this.lock(path, 0.062, ink, this.draped, 10);
    if (this.near) { const e = path[path.length - 1]; this.s.tube([add(e, [0, 0.07, 0]), add(e, [0, 0.03, 0])], () => 0.045, 7, { weigh: this.draped, paint: tie }); }
    return this;
  }
  /** Many thin braids, all round from a parting. */
  thinBraids({ to = 0.72, beads }: { to?: number; /** Beads at their ends. */ beads?: Ink } = {}): this {
    const { b, s } = this;
    if (this.level === 2) return this.long(to);
    for (const d of this.near ? [62, 82, 102, 122, 142, 162, 180] : [75, 110, 150]) for (const k of d === 180 ? [1] : [1, -1]) {
      const a = k * d * RAD, front = Math.max(0, 1 - Math.abs(d - 62) / 40), low = (k * (d - 30 * front)) * RAD;
      const path: V[] = [b.head(0.7, a, 0.03), b.head(0.4, a, 0.055), add(b.head(0.08, a, 0.06), [0, 0, 0]), b.trunk(0.828, low, 0.09), b.trunk(0.78, low, 0.1), b.trunk(to, low, 0.1)], n = this.n(12, 4);
      s.tube(steps(0, 1, n).map((t): V => { const q = Math.min(4.999, t * 5), i = Math.floor(q); return add(path[i], sub(path[i + 1], path[i]), q - i); }), (t) => (this.near ? 0.021 * (1 + 0.16 * Math.sin(t * n * 3.1)) : 0.06), this.n(4, 3), { weigh: this.draped, paint: (_, v) => (beads && v > 0.86 && this.near ? beads : ['hair', 0.92 + 0.16 * (Math.floor(v * n) % 2)]) });
    }
    return this;
  }
  /** Two braids, one over each ear. */
  braids({ to = 0.74, bells = false, ribbons }: { to?: number; bells?: boolean; ribbons?: Ink } = {}): this {
    const { b, s } = this;
    for (const k of [1, -1]) {
      const p = [b.head(0.5, k * 96 * RAD, 0.05), add(b.head(0.1, k * 90 * RAD, 0.07), [k * 0.02, 0, 0]), b.trunk(0.83, k * 58 * RAD, 0.11), b.trunk(0.78, k * 40 * RAD, 0.11), b.trunk(to, k * 32 * RAD, 0.11)];
      this.lock(p, 0.042, 'hair', this.draped, 10);
      if (this.near) for (let i = 0; i < 3; i++) { const q = add(p[2 + Math.min(2, i)], [0, i ? 0 : 0.03, 0.045]); if (bells) s.turned(q, [[0, -0.03], [0.03, -0.022], [0.024, 0.012], [0, 0.024]], 7, { weigh: this.draped, paint: 'silver' }); else if (ribbons) s.turned(q, [[0, -0.02], [0.05, 0], [0, 0.02]], 5, { weigh: this.draped, paint: ribbons }); }
    }
    return this;
  }
  /** Loose down the back to some height. */
  long(to = 0.68, { ink = 'hair' as Ink, wide = 78 }: { ink?: Ink; wide?: number } = {}): this {
    const { b, s } = this, cols = this.n(18, 7, 3), top = b.head(0.55, Math.PI, 0.04)[1], low = b.y(to);
    s.net(steps(0, 1, this.n(9, 4, 2)).map((t) => this.angles(cols, 180 - wide, 180 + wide).map((a): V => {
      const y = mix(low, top, t), chin = b.y(0.87), h = b.head(Math.max(0.15, (y - chin) / (this.T - chin)), a, 0.06), n = b.trunk(Math.min(0.86, Math.max(0.6, 0.868 - (chin - y) / this.T)), a, 0.1), k = mix(0, 1, (y - b.y(0.84)) / (0.06 * this.T)), r = this.near ? 1 + 0.05 * Math.sin(a * 17) : 1;
      return [mix(n[0] * 0.92, h[0], k) * r, y, mix(n[2], h[2], k) * r];
    })), { weigh: this.draped, paint: (u) => [ink, 1 + 0.1 * Math.sin(u * 40)] });
    return this;
  }
  /** A knot at the nape, on top of the head, or a high tower of curls. */
  bun(where: 'nape' | 'top' | 'tower' = 'nape', ink: Ink = 'hair'): this {
    const { b, s } = this, at = where === 'nape' ? b.head(0.3, Math.PI, 0.07) : add(b.head(0.97, 0, 0), [0, 0, -0.04]), sides = this.n(12, 7, 4), weigh = b.headHold;
    if (where === 'tower') s.turned(add(at, [0, -0.12, 0]), steps(0, 1, this.n(12, 4, 2)).map((t): readonly [number, number] => [t === 1 ? 0 : (0.3 - 0.1 * t) * (1 + (this.near ? 0.1 * Math.sin(t * 26) : 0)), t * 0.86]), sides, { weigh, squash: [0.95, 1], paint: (u, v) => [ink, 1 + 0.12 * Math.sin(u * 44 + v * 22)] });
    else s.turned(add(at, [0, -0.1, 0]), steps(0, 1, this.n(7, 4, 2)).map((t): readonly [number, number] => [0.125 * Math.sin(t * Math.PI), t * 0.2]), sides, { weigh, paint: (u) => [ink, 1 + 0.12 * Math.sin(u * 38)] });
    return this;
  }
  /** White powder over a shaved brow. */
  powder(): this { const { b } = this; if (this.level === 0) this.s.net([0.72, 0.8, 0.88, 0.94].map((v) => this.angles(6, -40, 40).map((a) => b.head(v, a, 0.008))), { weigh: b.headHold, paint: 'white' }); return this; }
  /** A tail at the nape, as Aiel who fight wear it. */
  tail(to = 0.78, thick = 0.036): this { const { b } = this; this.lock([b.head(0.22, Math.PI, 0.02), b.trunk(0.85, Math.PI, 0.07), b.trunk(to, Math.PI, 0.08)], thick, 'hair', this.draped); return this; }
  beard(kind: 'full' | 'pointed' | 'forked' | 'shaven-lip' | 'mustache' | 'thick-mustache' | 'curled' | 'tufted' | 'long-mustache', ink: Ink = 'hair'): this {
    const { b, s } = this;
    if (this.level === 2) return this;
    const lip = kind !== 'shaven-lip', curls = kind === 'curled' || kind === 'tufted', lipOnly = kind.endsWith('mustache') || curls;
    if (!lipOnly) {
      const wide = kind === 'pointed' ? 46 : 92, cols = this.n(18, 8);
      s.net([-0.16, -0.06, 0.04, 0.13, 0.2, 0.3].map((v, i) => this.angles(cols, -wide, wide).map((a): V => { const d = Math.abs(a) / RAD, f = Math.cos(Math.min(1, d / wide) * 1.57), p = b.head(Math.max(0, mix(v, mix(0.12, 0.42, d / 92), i === 0 ? 0 : d / 130)), a, 0.035 * (i === 5 ? 0.3 : 1)); return [p[0] * (v < 0 ? 0.75 : 1), p[1] + Math.min(0, v) * 0.13 * this.T * f * (kind === 'pointed' ? 1.5 : 0.8), p[2] * (v < 0 ? 0.92 : 1)]; })), { weigh: b.headHold, paint: (u, v) => (v > 0.62 && Math.abs(u - 0.5) * wide * 2 < 24 ? null : [ink, 1 + 0.1 * Math.sin(u * 50)]) });
      if (kind !== 'full' && kind !== 'shaven-lip') for (const k of kind === 'forked' ? [1, -1] : [0]) { const c = add(b.head(0.03, 0, 0), [k * 0.045, 0, -0.03]); this.lock([add(c, [0, 0.04, 0]), add(c, [k * 0.03, -0.1, 0.02]), add(c, [k * 0.07, -0.25, 0.03])], 0.055, ink, this.draped); }
    }
    if (lip && this.near) { const big = kind === 'thick-mustache' ? 1.7 : 1; s.tube([-1, -0.6, -0.2, 0, 0.2, 0.6, 1].map((t) => add(b.head(0.268 - 0.05 * t * t * big, t * 34 * RAD, 0.012), [0, 0, 0])), (t) => (0.008 + 0.016 * Math.sin(t * Math.PI)) * big, 6, { weigh: b.headHold, paint: [ink, 1.02] }); }
    // Ends that curl up, with or without a tuft on the chin, or that hang down long and thin.
    if (this.near && (curls || kind === 'long-mustache')) for (const k of [1, -1]) {
      const c = b.head(0.225, k * 34 * RAD, 0.014), to = (x: number, y: number): V => add(c, [k * x, y, -0.01]);
      s.tube(curls ? [c, to(0.045, 0), to(0.075, 0.03), to(0.06, 0.065), to(0.035, 0.05)] : [c, to(0.012, -0.05), to(0.016, -0.12), to(0.012, -0.2)], (t) => 0.014 * (1.1 - t * 0.7), 5, { weigh: b.headHold, paint: ink });
    }
    if (this.near && kind === 'tufted') { const c = b.head(0.08, 0, 0.005); s.tube([c, add(c, [0, -0.05, 0.02]), add(c, [0, -0.11, 0.02])], (t) => 0.032 * (1.1 - t), 6, { weigh: b.headHold, paint: ink }); }
    return this;
  }
  /** A scarf over a hat's brim or crown that comes down by both cheeks and goes round the neck. */
  hatScarf(ink: Ink = 'd'): this {
    const { b, s } = this;
    this.shoufa(ink, { veil: null });
    if (this.level < 2) for (const k of [1, -1]) s.tube([b.head(0.72, k * 88 * RAD, 0.14), b.head(0.4, k * 84 * RAD, 0.09), b.head(0.05, k * 80 * RAD, 0.1), add(b.trunk(0.842, k * 74 * RAD, 0.1), [0, 0, 0])], (t) => [0.02, 0.075 - 0.02 * Math.sin(t * Math.PI)], this.n(7, 4), { weigh: this.draped, paint: [ink, 0.96] });
    return this;
  }
  /** A veil thin enough to see the face through, from below the eyes: threads with gaps between them. */
  veil(ink: Ink = 'white', { whole = false }: { /** From combs on top of the head. */ whole?: boolean } = {}): this {
    const { b, s, near } = this;
    if (this.level === 2) return this;
    const cols = near ? 44 : 8, rows = near ? (whole ? 26 : 16) : 3;
    s.net(steps(0, 1, rows).map((t) => this.angles(cols, -84, 84).map((a): V => { const v = mix(-0.42, whole ? 0.93 : 0.43, t), p = b.head(Math.max(0.12, v), a, (v > 0.5 ? 0.07 : 0.045) + 0.03 * (1 - t)); return [p[0], b.head(Math.max(0, v), a)[1] + Math.min(0, v) * 0.12 * this.T, p[2]]; })), { weigh: this.draped, paint: (_, __, c, r) => (near && r < rows - 1 && (c + r) % 2 || !near && whole && r === 1 ? null : near ? ink : [ink, 0.86]) });
    return this;
  }
  /** Rings in both ears, and in one ear a second when `more`. */
  earrings(ink: Ink = 'gold', { r = 0.055, n = 1 }: { /** Of one ring, in feet. */ r?: number; /** In each ear. */ n?: number } = {}): this {
    const { b, s } = this;
    if (!this.near) return this;
    for (const k of [1, -1]) for (let i = 0; i < n; i++) { const c = add(b.head(0.37 + 0.06 * i, k * (97 + 5 * i) * RAD, 0.014), [0, -r, 0]); s.tube(this.angles(9).concat(-Math.PI).map((a): V => [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r]), () => 0.0075, 4, { weigh: b.headHold, caps: false, paint: ink }); }
    return this;
  }
  /** A ring in the nose, and a fine chain from it to the left ear, hung with small medallions. */
  noseChain(ink: Ink = 'gold', medals = 7): this {
    const { b, s } = this;
    if (!this.near) return this;
    const at = (t: number): V => add(b.head(0.34 - 0.07 * Math.sin(t * Math.PI), mix(12, 92, t) * RAD, 0.016), [0, 0, 0]);
    s.tube(steps(0, 1, 10).map(at), () => 0.0045, 4, { weigh: b.headHold, paint: ink });
    for (let i = 1; i <= medals; i++) { const p = at(i / (medals + 1)); s.turned(add(p, [0, -0.02, 0]), [[0, -0.014], [0.012, 0], [0, 0.014]], 5, { weigh: b.headHold, paint: [ink, 1.1] }); }
    return this;
  }
  /** Curling lines of embroidery on the chest, or lower, as far out as what they are worked on. */
  scrolls(ink: Ink, { low = 0.66, high = 0.79, off = 0.09, wide = 34, n = 2 }: { low?: number; high?: number; off?: number; /** Degrees each way from the front. */ wide?: number; /** Rows. */ n?: number } = {}): this {
    if (!this.near) return this;
    const each = (high - low) / n, { b, s } = this;
    for (let i = 0; i < n; i++) for (const k of [1, -1]) {
      const y0 = low + each * (i + 0.5), a0 = k * wide * 0.55, turn = (i % 2 ? -1 : 1) * k;
      s.tube(steps(0, 1, 15).map((t) => { const g = t * 9.4 * turn, r = 1 - t * 0.85; return b.trunk(y0 + Math.cos(g) * r * each * 0.46, (a0 + Math.sin(g) * r * wide * 0.42) * RAD, off); }), () => [0.012, 0.007], 4, { weigh: b.trunkHold, paint: ink });
    }
    return this;
  }
  /** A knife that hangs hilt down from a close necklace, as married women of Ebou Dar wear it. */
  marriageKnife(ink: Ink = 'silver', hilt: Ink = 'ivory'): this {
    const { b, s } = this;
    if (!this.near) return this;
    s.tube(this.angles(16).concat(-Math.PI).map((a) => b.trunk(0.848, a, 0.02)), () => [0.01, 0.016], 4, { weigh: b.trunkHold, caps: false, paint: ink });
    s.tube([0.835, 0.805, 0.8, 0.765].map((y) => b.trunk(y, 0, 0.045)), (t) => [t < 0.5 ? 0.022 : 0.03, 0.014], 5, { weigh: b.trunkHold, paint: (_, v) => (v > 0.6 ? hilt : ink) });
    return this;
  }
  /** A beauty patch: a small black shape stuck on the cheek. */
  patch(): this { const { b } = this; if (this.near) this.s.turned(b.head(0.34, 44 * RAD, 0.004), [[0, -0.016], [0.016, 0], [0, 0.016]], 6, { weigh: b.headHold, paint: 'black' }); return this; }
  /** Cloth twisted round a helmet or the head, with cords round it and ends down the back. */
  twist(ink: Ink = 'white', cord: Ink = 'green'): this {
    const { b, s } = this, n = this.n(20, 10, 6);
    s.tube(this.angles(n).concat(-Math.PI).map((a) => b.head(0.74, a, 0.1)), () => 0.06, this.n(7, 4, 3), { weigh: b.headHold, caps: false, paint: (_, v) => (this.near && Math.floor(v * n) % 4 === 0 ? cord : [ink, 1 + 0.06 * Math.sin(v * 90)]) });
    if (this.level < 2) for (const k of [1, -1]) { const p = b.head(0.66, (180 - k * 12) * RAD, 0.12); s.tube([p, add(p, [0, -0.4, -0.05]), b.trunk(0.76, (180 - k * 14) * RAD, 0.2)], () => [0.07, 0.014], this.n(6, 4), { weigh: this.draped, paint: ink }); }
    return this;
  }
  /** Flowers stuck in the hair, above one ear. */
  flowers(ink: Ink = 'rose'): this {
    const { b, s } = this;
    if (this.near) for (const [v, d] of [[0.72, 82], [0.8, 64], [0.66, 104]]) { const p = b.head(v, d * RAD, 0.07); s.turned(add(p, [0, -0.02 * this.T / 5.5, 0]), [[0, 0], [0.05, 0.012], [0.058, 0.035], [0.016, 0.03], [0, 0.045]].map(([r, y]) => [r * this.T / 5.5, y * this.T / 5.5] as const), 7, { weigh: b.headHold, paint: (_, __, ___, i) => (i > 2 ? 'yellow' : ink) }); }
    return this;
  }
  /** A band round the brow with a red oval in front. */
  diadem(ink: Ink = 'gold'): this {
    const { b, s } = this;
    if (this.level === 2) return this;
    s.tube(this.angles(this.n(18, 8)).concat(-Math.PI).map((a) => b.head(0.76, a, 0.055)), () => [0.018, 0.008], 4, { weigh: b.headHold, caps: false, paint: ink });
    if (this.near) s.turned(add(b.head(0.76, 0, 0.065), [0, -0.035, 0]), [[0, 0], [0.022, 0.03], [0, 0.07]], 7, { weigh: b.headHold, paint: 'red' });
    return this;
  }
  /** What makes a face an Ogier's: a nose nearly as wide as the face, tufted ears that stand up, and brows that hang down by the cheeks. */
  ogier(): this {
    const { b, s, T } = this, weigh = b.headHold;
    if (this.level === 2) return this;
    s.tube([b.head(0.52, 0, -0.01), b.head(0.42, 0, 0), b.head(0.335, 0, 0.004), b.head(0.28, 0, -0.03)], (t) => [(0.009 + 0.017 * Math.sin(Math.min(1, t * 1.3) * 1.7)) * T, 0.011 * T], this.n(10, 6), { weigh, paint: ['skin', 0.95] });
    for (const k of [1, -1]) {
      const e = b.head(0.5, k * 94 * RAD, 0.005);
      s.tube([e, add(e, [k * 0.014 * T, 0.018 * T, -0.004 * T]), add(e, [k * 0.022 * T, 0.042 * T, -0.008 * T])], (t) => [0.006 * T, (0.014 - 0.011 * t) * T], this.n(7, 4), { weigh, paint: 'skin' });
      if (this.near) for (const d of [-0.006, 0, 0.006]) { const p = add(e, [k * 0.021 * T, 0.038 * T, -0.008 * T]); s.tube([p, add(p, [k * 0.008 * T, 0.018 * T, d * T])], (t) => 0.004 * T * (1.1 - t), 4, { weigh, paint: 'hair' }); }
      const c = b.head(0.62, k * 34 * RAD, 0.012);
      s.tube([b.head(0.62, k * 9 * RAD, 0.01), c, b.head(0.5, k * 56 * RAD, 0.03), b.head(0.26, k * 62 * RAD, 0.035), b.head(0.1, k * 62 * RAD, 0.035)], (t) => 0.0055 * T * (1.15 - t * 0.7), this.n(5, 3), { weigh, paint: 'hair' });
    }
    return this;
  }
  /** Hats, each from the brow up. */
  hat(kind: 'brim' | 'cone' | 'flatstraw' | 'cap' | 'slouch' | 'velvet' | 'close' | 'leather' | 'drum' | 'tall', ink: Ink = 'e', band?: Ink): this {
    const { b, s, T } = this, k = T / 5.75, weigh = b.headHold, sides = this.n(22, 10, 6), c = b.head(0.68, Math.PI / 2, 0), z = (b.head(0.68, 0)[2] + b.head(0.68, Math.PI)[2]) / 2, big = b.child ? 0.92 : 1, r = 0.315 * k * big * (b.child ? 1.1 : 1), at: V = [0, c[1], z], squash = [0.9, 1.04] as const;
    const turned = (p: readonly (readonly [number, number])[], paint: Paint | ((u: number, v: number, c: number, r: number) => Paint), lean?: (y: number) => V) => s.turned(at, p.map(([a, y]) => [a * r, y * r] as const), sides, { weigh, squash, paint, lean });
    if (kind === 'brim') turned([[1.04, -0.1], [1.78, -0.16], [1.81, -0.1], [1.12, 0], [1.12, 0.16], [1.1, 0.8], [0.88, 1.06], [0, 1]], (_, __, ___, i) => (i === 3 || i === 4 ? (i === 3 ? [band ?? ink, 0.9] : ink) : ink));
    if (kind === 'cone') turned([[2.15, -0.28], [1.66, 0.14], [1.16, 0.6], [0.62, 1.04], [0, 1.38]], (u) => [ink, 1 + 0.07 * Math.cos(u * 75)]);
    if (kind === 'flatstraw') turned([[1.04, -0.05], [1.95, -0.1], [1.97, -0.05], [1.13, 0.02], [1.1, 0.96], [1.05, 1], [0, 1.02]], (u, _, __, i) => (i === 3 && band ? band : [ink, 1 + 0.06 * Math.cos(u * 60)]));
    if (kind === 'cap') turned([[1.04, -0.14], [1.12, 0.04], [1.17, 0.5], [0.92, 0.9], [0, 1.02]], (_, v) => (v < 0.25 ? [band ?? ink, 0.9] : ink));
    if (kind === 'slouch') turned([[1.03, -0.12], [1.12, 0.06], [1.3, 0.5], [1.2, 0.86], [0.66, 1.02], [0, 1]], (_, v) => [ink, v < 0.2 ? 0.88 : 1], (y) => { const t = Math.max(0, y / r - 0.06); return [-t * r * 0.85, -t * r * 0.35, 0]; });
    if (kind === 'velvet') turned([[1.02, -0.08], [1.3, -0.04], [1.3, 0.04], [1.06, 0.1], [1.02, 0.4], [0.62, 0.8], [0.25, 1.15], [0, 1.28]], (_, __, ___, i) => (i < 3 ? [band ?? ink, 1] : ink), (y) => [0, 0, -Math.max(0, y - 0.4 * r) * 0.35]);
    if (kind === 'close') s.net([0.45, 0.62, 0.78, 0.9, 1].map((v) => this.angles(sides).map((a) => { const d = Math.abs(a) / RAD; return b.head(mix(d < 60 ? 0.8 : d < 110 ? 0.5 : 0.25, 1, (v - 0.45) / 0.55), a, 0.06); })), { round: true, weigh, paint: (u, v) => (band && this.near && (Math.floor(u * sides) + Math.floor(v * 4)) % 2 ? band : ink) });
    if (kind === 'drum') turned([[1.05, -0.14], [1.07, 0], [0.96, 0.95], [0.9, 1.02], [0, 1.03]], (_, v) => [ink, v < 0.2 ? 0.88 : 1]);
    if (kind === 'tall') turned([[1.04, -0.1], [1.6, -0.14], [1.63, -0.07], [1.1, 0.03], [1.08, 0.2], [1, 1.25], [0.9, 1.34], [0, 1.34]], (_, __, ___, i) => (i === 3 ? (band ?? ink) : ink));
    if (kind === 'leather') turned([[1.04, -0.2], [1.12, 0.2], [0.96, 0.8], [0, 1.04]], ink);
    return this;
  }
  /** A bonnet with a brim so deep that it hides the face from the side. */
  bonnet(ink: Ink = 'b', ties: Ink = ink): this {
    const { b, s } = this, cols = this.n(18, 8, 4), T = this.T;
    // Arches over the head, from the nape forward to the brim.
    const arch = (z: number, w: number, h: number, low: number): V[] => this.angles(cols, -128, 128).map((a): V => [Math.sin(a) * w, b.y(0.938) + Math.cos(a) * h - (Math.cos(a) < 0 ? low : 0), z]);
    const rows = [arch(-0.084 * T, 0.012 * T, 0.014 * T, 0), arch(-0.08 * T, 0.05 * T, 0.056 * T, 0.01), arch(-0.035 * T, 0.064 * T, 0.08 * T, 0.03), arch(0.01 * T, 0.064 * T, 0.08 * T, 0.05), arch(0.06 * T, 0.07 * T, 0.084 * T, 0.05), arch(0.122 * T, 0.08 * T, 0.094 * T, 0.04)];
    s.net(rows, { weigh: b.headHold, flip: true, paint: (u, _, __, r) => (r === 2 && this.level < 2 ? ties : [ink, r === 1 ? 1 + 0.12 * Math.cos(u * 70) : 1]) });
    if (this.near) for (const k of [1, -1]) s.tube([b.head(0.45, k * 80 * RAD, 0.05), b.head(0.1, k * 60 * RAD, 0.04), add(b.head(0, 0, 0), [0, -0.05, 0.01])], () => [0.016, 0.006], 4, { weigh: b.headHold, paint: ties });
    return this;
  }
  /** A scarf folded round the hair, tied at the nape. */
  kerchief(ink: Ink = 'd', { cover = false }: { /** Over the whole head, and not only as a band. */ cover?: boolean } = {}): this {
    const { b, s } = this, cols = this.n(22, 9, 5);
    s.net((cover ? [0, 0.3, 0.6, 0.85, 1] : [0, 0.5, 1]).map((t) => this.angles(cols).map((a) => { const d = Math.abs(a) / RAD, low = d < 50 ? 0.76 : mix(0.76, 0.34, (d - 50) / 90); return b.head(cover ? mix(low, 1, t) : low + 0.11 * t, a, t === 0 || (t === 1 && !cover) ? 0.05 : 0.075); })), { round: true, weigh: b.headHold, paint: (u) => [ink, 1 + 0.07 * Math.sin(u * 44)] });
    if (this.level < 2) { const n = b.head(0.3, Math.PI, 0.08); s.tube([n, add(n, [0, -0.15, -0.05]), add(n, [0.02, -0.36, -0.03])], (t) => [0.04 + 0.05 * t, 0.014], this.n(6, 4), { weigh: this.draped, paint: ink }); }
    return this;
  }
  /** The cloth that Aiel wrap round head and neck, or wear loose round the neck. The veil hangs at the chest until it is needed. */
  shoufa(ink: Ink = 'd', { up = false, veil = 'black' as Ink | null }: { up?: boolean; veil?: Ink | null } = {}): this {
    const { b, s } = this, cols = this.n(20, 8, 5);
    s.net([0.8, 0.825, 0.845, 0.868].map((y, i) => this.angles(cols).map((a) => { const p = b.trunk(Math.min(0.85, y), a, [0.08, 0.13, 0.13, 0.07][i] + (this.near ? 0.015 * Math.sin(a * 5 + i * 2) : 0)); return [p[0], b.y(y), p[2]] as V; })), { round: true, weigh: b.trunkHold, paint: (u, v) => [ink, 1 + 0.08 * Math.sin(u * 30 + v * 8)] });
    if (up) s.net([0, 0.25, 0.5, 0.75, 1].map((t) => this.angles(cols).map((a) => { const d = Math.abs(a) / RAD; return b.head(mix(d < 45 ? 0.74 : mix(0.74, 0, (d - 45) / 45), 1, t), a, 0.07); })), { round: true, weigh: b.headHold, paint: (u, v) => [ink, 1 + 0.08 * Math.sin(u * 26 + v * 11)] });
    if (veil && this.level < 2) s.net([0.72, 0.77, 0.82].map((y, i) => this.angles(this.n(6, 3), -[10, 22, 34][i], [10, 22, 34][i]).map((a) => b.trunk(y, a, 0.16 + 0.01 * i))), { weigh: b.trunkHold, paint: veil });
    return this;
  }
  /** Helmets. `conical` is plain, `barred` has bars over the face, `ridged` a brim and a high comb, `insect` jaws and feelers. */
  helmet(kind: 'conical' | 'barred' | 'ridged' | 'insect' | 'pot', ink: Ink = 'steel', { trim = ink, plume, brim = false }: { trim?: Ink; plume?: Ink; /** A narrow rim all round, and lower at the nape. */ brim?: boolean } = {}): this {
    const { b, s, T } = this, weigh = b.headHold, k = T / 5.75, sides = this.n(20, 10, 6), c = b.head(0.64, Math.PI / 2, 0), at: V = [0, c[1], (b.head(0.68, 0)[2] + b.head(0.68, Math.PI)[2]) / 2], r = 0.335 * k, squash = [0.9, 1.04] as const, wide = this.level === 2 ? 1.16 : 1; // six sides cut the hair's corners
    const turned = (p: readonly (readonly [number, number])[], paint: Paint | ((u: number, v: number, c: number, r: number) => Paint)) => s.turned(at, p.map(([a, y]) => [a * r * wide, y * r * wide] as const), sides, { weigh, squash, paint });
    if (kind === 'conical' || kind === 'barred') turned([[1.02, -0.05], [1.05, 0.02], [1, 0.1], [0.86, 0.45], [0.5, 0.92], [0.1, 1.28], [0, 1.32]], (_, v) => (v < 0.3 ? trim : ink));
    if (kind === 'pot') turned([[1.03, -0.15], [1.07, 0.1], [1.02, 0.5], [0.72, 0.9], [0, 1.05]], (_, v) => (v < 0.25 ? trim : ink));
    if (kind === 'pot' && brim) s.net([0, 1, 2].map((i) => this.angles(sides).map((a) => b.head(0.64 - 0.44 * Math.max(0, -Math.cos(a)) ** 0.7 - i * 0.05, a, [0.09, 0.15, 0.09][i]))).reverse(), { round: true, weigh, paint: [trim, 0.94] }), s.net([0, 1].map((i) => this.angles(this.n(12, 6, 3), 80, 280).map((a) => b.head(mix(0.6 - 0.44 * Math.max(0, -Math.cos(a)) ** 0.7, 0.66, i), a, 0.085))), { weigh, paint: ink });
    if (kind === 'ridged') {
      turned([[1.02, -0.08], [1.5, -0.16], [1.54, -0.08], [1.07, 0.04], [1.04, 0.5], [0.74, 0.88], [0, 1.04]], (_, v) => (v < 0.45 ? trim : ink));
      s.net([0, 1].map((j) => steps(-1, 1, this.n(10, 5, 2)).map((t): V => add(at, [0, (Math.sqrt(Math.max(0, 1 - t * t * 0.9)) + j * 0.34 * (1 - t * t)) * r, -t * r]))), { weigh, paint: trim });
    }
    if (kind === 'insect') {
      // A smooth shell low over the brow and the nape, great brows above the eyes, and jaws that close before the face.
      s.net([0, 0.2, 0.45, 0.7, 0.88, 1].map((t) => this.angles(sides).map((a) => { const d = Math.abs(a) / RAD, low = d < 50 ? 0.66 : mix(0.3, -0.12, (d - 50) / 110); return b.head(mix(low, 1, t), a, 0.085 + 0.03 * Math.sin(t * 9)); })), { round: true, weigh, paint: (u, v) => (Math.abs(u - 0.5) < 0.06 || v < 0.2 ? trim : ink) });
      if (this.level < 2) for (const q of [1, -1]) {
        s.tube([b.head(0.5, q * 78 * RAD, 0.1), b.head(0.22, q * 52 * RAD, 0.14), b.head(0.08, q * 20 * RAD, 0.13), b.head(0.12, q * 5 * RAD, 0.12)], (t) => [0.03, 0.085 * (1 - 0.72 * t)], this.n(7, 4), { weigh, paint: trim });
        s.tube([b.head(0.68, q * 62 * RAD, 0.11), b.head(0.72, q * 30 * RAD, 0.17), b.head(0.66, q * 6 * RAD, 0.13)], (t) => 0.045 * (1 - 0.5 * Math.abs(t - 0.4)), this.n(7, 4), { weigh, paint: ink });
        if (plume) s.tube([b.head(0.86, q * 34 * RAD, 0.1), add(b.head(0.95, q * 40 * RAD, 0.1), [q * 0.06, 0.26, 0.02]), add(b.head(0.95, q * 50 * RAD, 0.1), [q * 0.16, 0.5, -0.16])], (t) => 0.016 * (1.1 - t), 4, { weigh, paint: plume });
      }
    } else if (plume && kind === 'ridged') { // two short ones, side by side behind the ridge
      for (const q of [-1, 1]) { const p = add(at, [q * 0.07, 0.94 * r, -0.12]); this.lock([p, add(p, [q * 0.04, 0.2, -0.03]), add(p, [q * 0.09, 0.3, -0.12]), add(p, [q * 0.11, 0.26, -0.24])], 0.05, plume, weigh); }
    } else if (plume) { const p = add(at, [0, 1.25 * r, 0]); this.lock([p, add(p, [0, 0.16, -0.06]), add(p, [0, 0.14, -0.26]), add(p, [0, -0.1, -0.4])], 0.06, plume, weigh); }
    if (kind === 'barred' && this.level < 2) for (const d of [-36, -12, 12, 36]) s.tube([b.head(0.68, d * RAD, 0.1), b.head(0.35, d * RAD, 0.13), b.head(0.02, d * RAD, 0.07)], () => 0.011, 4, { weigh, paint: 'darksteel' });
    return this;
  }

  // ---------- What they carry ----------
  /** A shaft through the right hand, `grip` feet above its foot: if not given, it stands on the ground. It goes with `guard` and `staff`. */
  shaft(long: number, grip = this.grip, { ink = 'wood' as Ink, thick = 0.045 }: { ink?: Ink; thick?: number } = {}): this {
    this.s.tube([[0, -grip, 0], [0, long - grip, 0]], () => thick, this.n(7, 5, 3), { weigh: this.b.only(B.tool), paint: ink });
    return this;
  }
  /** How high the hand is that holds a shaft upright. */
  private get grip(): number { return gripOf(this.b.build.frame) * this.T; }
  private tool(at: number): { at: V; weigh: Weigh } { return { at: [0, at, 0], weigh: this.b.only(B.tool) }; }
  spear(long = 7, { head = 0.8, tassel }: { head?: number; tassel?: Ink } = {}): this {
    const { at, weigh } = this.tool(long - this.grip);
    this.shaft(long).s.turned(at, [[0.03, -0.02], [0.05, 0.05], [0.075, head * 0.3], [0, head]], this.n(6, 4, 3), { weigh, squash: [1, 0.35], paint: 'steel' });
    if (tassel && this.level < 2) this.s.turned(at, [[0.1, -0.35], [0.07, -0.1], [0.03, 0]], this.n(8, 5), { weigh, paint: tassel });
    return this;
  }
  /** An axe blade and a spike on a long shaft, with streamers. */
  halberd(long = 7, streamers: readonly Ink[] = []): this {
    const { at, weigh } = this.tool(long - this.grip - 0.9), y = at[1];
    this.spear(long, { head: 0.6 }).s.box([-0.03, y, 0.03], [0.03, y + 0.62, 0.5], weigh, 'steel');
    if (this.level < 2) { this.s.box([-0.03, y + 0.2, -0.4], [0.03, y + 0.36, -0.03], weigh, 'steel'); streamers.forEach((ink, i) => this.s.tube([[0.03, y, 0], [0.1 + 0.08 * i, y - 0.5, -0.08], [0.06 + 0.1 * i, y - 1.1, -0.14 - 0.1 * i]], () => [0.05, 0.012], 4, { weigh, paint: ink })); }
    return this;
  }
  /** A sunshade with a fringe, held upright. It goes with `guard`. */
  parasol(ink: Ink, fringe: Ink = ink, tiers = 1): this {
    const { weigh } = this.tool(0), n = this.n(20, 10, 6);
    this.shaft(4.6, 0.9, { thick: 0.025 });
    for (let i = 0; i < tiers; i++) this.s.turned([0, 3.05 + i * 0.42, 0], [[1.42, -0.16], [1.46, 0], [1, 0.24], [0.45, 0.4], [0, 0.46]].map(([r, y]) => [r * (1 - i * 0.35), y] as const), n, { weigh, paint: (u, _, __, r) => (r === 0 ? [fringe, this.near && Math.floor(u * n) % 2 ? 0.8 : 1] : [ink, 1 + 0.06 * Math.cos(Math.floor(u * n) * Math.PI)]) });
    return this;
  }
  hoe(): this { const { at, weigh } = this.tool(-3.1); this.shaft(4.9, 3.1).s.box([-0.22, at[1] - 0.02, -0.02], [0.22, at[1] + 0.02, 0.3], weigh, 'darksteel'); return this; }
  /** A practice sword of bundled laths, held in both hands: see `drill`. */
  laths(): this { const weigh = this.b.only(B.tool); this.s.tube([[0, -0.5, 0], [0, 0.18, 0]], () => 0.045, this.n(6, 4, 3), { weigh, paint: 'leather' }).tube([[0, 0.18, 0], [0, 2.9, 0]], () => [0.06, 0.05], this.n(6, 4, 3), { weigh, paint: 'straw' }); return this; }
  broom(): this { const { at, weigh } = this.tool(-3); this.shaft(4.7, 2.9).s.turned(at, [[0.22, -0.55], [0.15, -0.15], [0.05, 0.12]], this.n(10, 5, 3), { weigh, squash: [1, 0.5], paint: 'straw' }); return this; }
  hammer(): this { const { at, weigh } = this.tool(0.85); this.shaft(1.2, 0.3, { thick: 0.04 }).s.box([-0.09, at[1] - 0.09, -0.2], [0.09, at[1] + 0.09, 0.2], weigh, 'darksteel'); return this; }
  /** A load between both hands. */
  basket(ink: Ink = 'straw', fill: Ink | null = 'rust'): this {
    const n = this.n(18, 9, 5), weigh = this.b.only(B.load), at: V = [0, -0.1, 0.28];
    this.s.turned(at, [[0, -0.35], [0.38, -0.35], [0.5, 0.1], [0.56, 0.34], [0.5, 0.34], [0.44, 0.2]], n, { weigh, squash: [1.05, 0.72], paint: (u, v) => [ink, 1 + (this.near ? 0.12 * (((Math.floor(u * n) + Math.floor(v * 5)) % 2) * 2 - 1) : 0)] });
    if (fill) this.s.turned(at, [[0.46, 0.2], [0.34, 0.34], [0, 0.4]], n, { weigh, squash: [1.05, 0.72], paint: (u, v) => [fill, 0.85 + 0.3 * Math.abs(Math.sin(u * 23 + v * 31))] });
    return this;
  }
  /** Six balls in a ring, for the movement that keeps them in the air. */
  balls(inks: readonly Ink[]): this {
    const weigh = this.b.only(B.load);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.s.turned([1.2 * Math.cos(a), 1.2 * Math.sin(a) - 0.1, 0], [[0, 0], [0.1, 0.04], [0.11, 0.11], [0.1, 0.17], [0, 0.21]], this.n(9, 5, 3), { weigh, paint: inks[i % inks.length] }); }
    return this;
  }
  /** A longbow with its string at the cheek and an arrow on it, for the movement that draws it. It lies along the line between the hands. */
  longbow(ink: Ink = 'darkleather'): this {
    const weigh = this.b.only(B.tool), { arm, fore } = measures[this.b.build.frame], out = -(arm + fore) * this.T * 1.0, tip = 2.55, n = this.n(14, 6, 3), limb = steps(-1, 1, n).map((t): V => [0, out + 1.05 * t * t, t * tip]);
    this.s.tube(limb, (t) => 0.035 * (1.25 - Math.abs(t - 0.5)), this.n(6, 4, 3), { across: [1, 0, 0], weigh, paint: ink }).tube([[0, 0.05, 0], [0, out - 0.45, 0]], () => 0.014, 3, { weigh, paint: 'wood' });
    if (this.level < 2) for (const s of [-1, 1]) this.s.tube([[0, out + 1.05, s * tip], [0, 0, 0]], () => 0.008, 3, { weigh, paint: 'undyed' });
    return this;
  }
  tray(ink: Ink = 'wood', goods: readonly Ink[] = ['cream', 'rust', 'gold']): this {
    const weigh = this.b.only(B.load);
    this.s.box([-0.7, -0.05, 0], [0.7, 0.05, 0.85], weigh, ink);
    if (this.level < 2) for (let i = 0; i < this.n(10, 4); i++) { const x = -0.52 + (i % 5) * 0.26, z = 0.24 + Math.floor(i / 5) * 0.34; this.s.turned([x, 0.05, z], [[0.11, 0], [0.1, 0.1], [0, 0.15]], this.n(7, 4), { weigh, paint: goods[i % goods.length] }); }
    return this;
  }
  /** On the right shoulder, for the movement that holds it there. */
  sack(ink: Ink = 'undyed'): this {
    const c = add(this.b.joint(B.armR), [-0.02, 0.33, -0.12]);
    this.s.tube([add(c, [0, 0.02, 0.72]), add(c, [0, 0.06, 0.3]), add(c, [0, 0.04, -0.3]), add(c, [0, -0.12, -0.75])], (t) => 0.34 * Math.sin(0.55 + t * 2.1) + 0.02, this.n(12, 7, 4), { weigh: this.b.only(B.chest), paint: (u, v) => [ink, 1 + 0.07 * Math.sin(u * 20 + v * 14)] });
    return this;
  }
  /** A bundle or a roll tied on the back. */
  pack(ink: Ink = 'tan'): this {
    const p = this.b.trunk(0.74, Math.PI, 0.27);
    this.s.tube([add(p, [-0.55, 0, 0]), add(p, [-0.3, 0.02, 0]), add(p, [0.3, 0.02, 0]), add(p, [0.55, 0, 0])], (t) => 0.2 + 0.05 * Math.sin(t * 3.14), this.n(10, 6, 4), { across: [0, 1, 0], weigh: this.b.only(B.chest), paint: (_, v) => (this.near && (Math.abs(v - 0.3) < 0.06 || Math.abs(v - 0.7) < 0.06) ? 'leather' : ink) });
    return this;
  }
  /** Slung behind the back: a sword with its hilt at the right shoulder, a bow with its quiver, or an Aiel's bow case and spears. */
  slung(what: 'sword' | 'swords' | 'bow' | 'spears'): this {
    const weigh = this.b.only(B.chest), c = this.b.trunk(0.72, Math.PI, 0.14), { s, T } = this, on = (d: number, x = 0, z = 0, k = 1): V => add(add(c, unit([-0.45 * k, 1, 0]), d), [x, 0, z]);
    if (what === 'sword' || what === 'swords') for (const k of what === 'sword' ? [1] : [1, -1]) s.tube([on(-0.3 * T, 0, k < 0 ? -0.07 : 0, k), on(0.13 * T, 0, k < 0 ? -0.07 : 0, k)], () => [0.07, 0.03], this.n(5, 4, 3), { weigh, paint: 'darkleather' }).tube([on(0.135 * T, 0, 0, k), on(0.145 * T, 0, 0, k)], () => [0.2, 0.05], this.n(5, 4, 3), { weigh, paint: 'steel' }).tube([on(0.145 * T, 0, 0, k), on(0.24 * T, 0, 0, k)], () => 0.035, this.n(5, 4, 3), { weigh, paint: 'leather' });
    if (what === 'bow') { s.tube(steps(-1, 1, this.n(12, 5, 2)).map((t) => on(t * 0.5 * T, 0, -0.06 - 0.28 * t * t)), (t) => 0.03 * (1.15 - Math.abs(t - 0.5)), this.n(5, 4, 3), { weigh, paint: 'wood' }); this.quiver(); }
    if (what === 'spears') { s.tube([on(-0.14 * T, 0.05), on(0.2 * T, 0.05)], () => [0.13, 0.06], 6, { weigh, paint: 'leather' }); this.quiver(); }
    return this;
  }
  /** At the right hip. */
  quiver(): this {
    if (this.level === 2) return this;
    const p = this.b.trunk(0.56, -95 * RAD, 0.17), weigh = this.b.only(B.hips);
    this.s.tube([add(p, [0, -0.6, 0.12]), add(p, [0, 0.42, -0.1])], (t) => 0.075 + 0.025 * t, this.n(8, 5), { weigh, paint: 'leather' });
    if (this.near) for (let i = 0; i < 7; i++) { const q = add(p, [Math.sin(i * 2.4) * 0.055, 0.4, -0.1 + Math.cos(i * 2.4) * 0.055]); this.s.tube([q, add(q, [0, 0.3, -0.05])], (t) => (t > 0.5 ? 0.02 : 0.007), 4, { weigh, paint: (_, v) => (v > 0.5 ? 'palegray' : 'wood') }); }
    return this;
  }
  /** A sword at the left hip. */
  sword(): this {
    const p = this.b.trunk(0.58, 88 * RAD, 0.14), weigh = this.b.only(B.hips), d = unit([0.06, -1, -0.34]);
    this.s.tube([p, add(p, d, 2.5)], (t) => [0.03, 0.06 - 0.02 * t], this.n(5, 4, 3), { weigh, paint: 'darkleather' }).tube([add(p, d, -0.02), add(p, d, -0.07)], () => [0.05, 0.19], this.n(5, 4, 3), { weigh, paint: 'brass' }).tube([add(p, d, -0.07), add(p, d, -0.52)], () => 0.032, this.n(5, 4, 3), { weigh, paint: 'leather' });
    return this;
  }
  /** Three short spears and a round hide shield in the left hand. */
  buckler(ink: Ink = 'leather'): this {
    const { w, e, hand } = this.b.arm(1), d = unit(sub(w, e)), g = add(w, d, 0.05 * this.T), weigh = this.b.only(hand), n = this.n(16, 8, 5);
    this.s.net((this.level === 2 ? [0, 1] : [0, 0.5, 0.94, 1]).map((t) => this.angles(n).map((a): V => add(g, [0.13 + 0.09 * (1 - t * t), Math.cos(a) * 0.74 * t, Math.sin(a) * 0.74 * t]))), { round: true, flip: true, weigh, paint: (_, v) => [ink, v > 0.7 ? 0.7 : 1] });
    this.s.net([1, 0].map((t) => this.angles(n).map((a): V => add(g, [0.125, Math.cos(a) * 0.74 * t, Math.sin(a) * 0.74 * t]))), { round: true, flip: true, weigh, paint: [ink, 0.6] }); // its back
    for (let i = 0; i < this.n(3, 3, 1); i++) { const z = (i - 1) * 0.055, tip = add(g, [0.02, 0.35 + i * 0.1, 1.35]), foot = add(g, [0.02 + z, -0.2, -1.25]); this.s.tube([foot, tip], () => 0.022, this.n(4, 3, 3), { weigh, paint: 'wood' }); const q = unit(sub(tip, foot)); this.s.tube([tip, add(tip, q, 0.18), add(tip, q, 0.85)], (t) => [0.01, t < 0.3 ? 0.055 : 0.065 * (1 - t) + 0.004], this.n(4, 4, 3), { weigh, paint: 'steel' }); }
    return this;
  }
}
