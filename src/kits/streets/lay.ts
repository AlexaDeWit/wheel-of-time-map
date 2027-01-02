// Puts paving down along a street, in bends too, or over a square. Feet, in the frame of the recipe that calls it.
//
// A street is a line and a width, just as the land's own roads are (core/ways.ts), and the stones stand in that road. They
// keep a little inside its edge, which wanders.
import type { Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { KINDS, type Paving } from './paving';

export type P2 = readonly [x: number, z: number];
export interface Stones {
  kind: Paving; mat: Mat; shade?: number;
  /** 0 new, 1 broken all over. */
  wear?: number;
  /** Kerbstones along both edges, and of what, if not of the same stone. */
  kerb?: true | readonly [Mat, shade: number];
  /** A drain down the middle. */
  drain?: true;
  /** Ground left open down the middle, in feet, as for a row of trees. It gets kerbs if the street has them. */
  open?: number;
  /** Grass in the joints, 0 to 1. */
  weeds?: number;
}
/** How much room a street leaves between its own edge and its stones, in feet: the land's roads have edges that wander. A kerb
 *  hides that, and a lane is too narrow to give much away. */
export const inside = (width: number, kerb: boolean) => Math.min(kerb ? 1.5 : 3, width * 0.11);
/** Courses that run in waves reach this far over the ends of their bed. */
const WAVE = 1;
/** How large a detail a bed is, in feet, by how large its stones are, and kerbs: it is gone long before its stones would be too fine to see, and then the land's own road shows. */
const seenOf = (k: { w: number; per: number }) => 0.85 + (0.35 * k.w) / k.per, SEEN = 1.1;
/** Most that a bed may gape on the outside of a bend, in feet. More than that, and courses are laid one by one. */
const GAPE = 0.16;

/** A point of a street: where, which way it runs (0 is along +x, a quarter turn is +z), and how far along. */
export interface Spot { x: number; z: number; way: number; s: number }
/** The line of a street with its corners rounded, so that it can be paved. `way` never jumps by a whole turn. */
export class Line {
  private readonly pts: Spot[] = [];
  readonly length: number;
  /** `round` is the least radius of its bends, in feet, where its stretches are long enough for that. */
  constructor(line: readonly P2[], width: number, round = width * 1.25) {
    const put = (x: number, z: number, way: number) => {
      const p = this.pts[this.pts.length - 1], turn = p ? way - p.way : 0, w = p ? p.way + turn - Math.round(turn / (2 * Math.PI)) * 2 * Math.PI : way;
      this.pts.push({ x, z, way: w, s: p ? p.s + Math.hypot(x - p.x, z - p.z) : 0 });
    };
    const way = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]), n = line.length;
    put(...line[0], way(line[0], line[1]));
    for (let i = 1; i < n - 1; i++) {
      const [a, b, c] = [line[i - 1], line[i], line[i + 1]], u = way(a, b), v0 = way(b, c), bend = v0 - u - Math.round((v0 - u) / (2 * Math.PI)) * 2 * Math.PI;
      if (Math.abs(bend) < 1e-4) { put(...b, u); continue; }
      const half = Math.tan(Math.abs(bend) / 2), cut = Math.min(round * half, 0.5 * Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5 * Math.hypot(c[0] - b[0], c[1] - b[1])), r = cut / half, side = Math.sign(bend);
      const x0 = b[0] - cut * Math.cos(u), z0 = b[1] - cut * Math.sin(u), mx = x0 - side * r * Math.sin(u), mz = z0 + side * r * Math.cos(u), steps = Math.max(2, Math.ceil(Math.abs(bend) / 0.02));
      for (let k = 0; k <= steps; k++) { const t = u + (bend * k) / steps; put(mx + side * r * Math.sin(t), mz - side * r * Math.cos(t), t); }
    }
    put(...line[n - 1], way(line[n - 2], line[n - 1]));
    this.length = this.pts[this.pts.length - 1].s;
  }
  /** Whether it is anything but one straight line. */
  get bends(): boolean { return this.pts.some((p) => Math.abs(p.way - this.pts[0].way) > 1e-3); }
  /** Only what lies between two of its points. */
  part(from: number, to: number): Line {
    const pts = [this.at(from), ...this.pts.filter((p) => p.s > from + 1e-6 && p.s < to - 1e-6), this.at(to)].map((p) => ({ ...p, s: p.s - from }));
    return Object.assign(Object.create(Line.prototype) as Line, { pts, length: to - from });
  }
  at(s: number): Spot {
    const p = this.pts;
    let i = 1, last = p.length - 1;
    while (i < last) { const mid = (i + last) >> 1; if (p[mid].s < s) i = mid + 1; else last = mid; }
    const a = p[i - 1], b = p[i], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, way: a.way + (b.way - a.way) * Math.min(1, Math.max(0, t)), s };
  }
  /** Points along it, no more than `step` feet apart, with both ends. */
  *steps(step: number): Generator<number> { const n = Math.max(1, Math.ceil(this.length / step)); for (let i = 0; i <= n; i++) yield (i / n) * this.length; }
  /** How many pieces it is made of. */
  get pieces(): number { return this.pts.length - 1; }
  /** The ends of one. */
  piece(i: number): readonly [Spot, Spot] { return [this.pts[i], this.pts[i + 1]]; }
  /** How far a point is from it, or from the nearest of some of its pieces. */
  off(x: number, z: number, from = 0, to = this.pieces): number {
    let least = Infinity;
    for (let i = from + 1; i <= to; i++) {
      const a = this.pts[i - 1], b = this.pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      least = Math.min(least, (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2);
    }
    return Math.sqrt(least);
  }
  /** The corners of what it takes with so much on either side. */
  box(more: number): [x0: number, z0: number, x1: number, z1: number] {
    const out: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { x, z } of this.pts) { out[0] = Math.min(out[0], x - more); out[1] = Math.min(out[1], z - more); out[2] = Math.max(out[2], x + more); out[3] = Math.max(out[3], z + more); }
    return out;
  }
  /** How far one has come in a lane `right` feet to the right of the line: less on the inside of a bend. */
  inLane(s: number, right: number): number { return s - this.at(s).way * right; }
  /** Cuts it where it starts and stops bending by more than `most` a foot. No straight piece is shorter than `least`. */
  runs(from: number, to: number, least: number, most: number): { from: number; to: number; bent: boolean }[] {
    const out: { from: number; to: number; bent: boolean }[] = [], add = (b: number, bent: boolean) => { const l = out[out.length - 1]; if (l?.bent === bent) l.to = b; else out.push({ from: l ? l.to : from, to: b, bent }); };
    for (let i = 1; i < this.pts.length; i++) { const [a, b] = [this.pts[i - 1], this.pts[i]], end = Math.min(b.s, to); if (b.s <= from || a.s >= to || b.s - a.s < 1e-6) continue; add(end, Math.abs(b.way - a.way) / (b.s - a.s) > most); }
    const all = out.map((r) => ({ ...r, bent: r.bent || (r.to - r.from < least && out.length > 1) }));
    return all.reduce<typeof out>((l, r) => { const p = l[l.length - 1]; if (p?.bent === r.bent) p.to = r.to; else l.push(r); return l; }, []);
  }
  /** A point `right` feet to the right of the line there, and the turn that faces something's front towards the line. */
  beside(s: number, right: number): { x: number; z: number; turn: number } {
    const q = this.at(s);
    return { x: q.x - Math.sin(q.way) * right, z: q.z + Math.cos(q.way) * right, turn: q.way + (right > 0 ? Math.PI : 0) };
  }
}
/** Which bed to lay, by how worn the street is. */
const bedOf = (b: Raise, wear: number) => { const t = b.rng(); return t < wear * wear * 0.75 ? 'broken' : t < wear * 1.15 ? (b.rng() < 0.5 ? 'worn' : 'worn-b') : b.rng() < 0.5 ? 'a' : 'b'; };
const grow = (b: Raise, x: number, z: number, w: number, d: number, turn: number) => b.put('weeds', 'leaf', x, 0, z, { size: [Math.min(16, Math.max(6.3, w)), undefined, Math.min(12.8, Math.max(5, d))], turn, seen: 0.6, shade: 0.9 });
/** One piece laid: its corners on the ground, for whoever checks that none lie over each other. */
export type Laid = readonly P2[];

/** Is this left out: a piece whose middle is here? */
export type Left = (x: number, z: number, kerb: boolean) => boolean;
/** Paves a street. Gives back the pieces. What `left` leaves out changes nothing about the rest. */
export function pave(b: Raise, line: readonly P2[] | Line, width: number, stones: Stones, left?: Left): Laid[] {
  const way = line instanceof Line ? line : new Line(line, width);
  // Waves only fit one another on a straight street. In a bend the same stones lie in plain courses.
  if (stones.kind === 'fan' && way.bends) return pave(b, way, width, { ...stones, kind: 'sett' }, left);
  const { kind, mat, shade = 1, wear = 0.2, kerb, drain, open = drain ? 1.8 : 0, weeds = 0 } = stones, k = KINDS[kind], full = width - 2 * inside(width, !!kerb), ends = kind === 'fan' ? WAVE : 0;
  const out: Laid[] = [], side = open ? (full - open) / 2 : full, rim = kerb ? 0.95 : 0;
  // Lanes of beds side by side. An open middle has lanes on both sides, and its own kerbs.
  const inner = open && kerb && !drain ? rim : 0, room = side - rim - inner, lanes = Math.max(1, Math.round(room / k.w)), one = room / lanes, mids: number[] = [];
  if (open) for (const s of [-1, 1]) for (let i = 0; i < lanes; i++) mids.push(s * (open / 2 + inner + (i + 0.5) * one));
  else for (let i = 0; i < lanes; i++) mids.push((i + 0.5) * one - room / 2);

  let n = 0;
  const put = (name: string, s0: number, s1: number, to: number, long: number, half: number) => {
    const a = way.at(s0), e = way.at(s1), turn = (a.way + e.way) / 2, bend = e.way - a.way, chord = Math.hypot(e.x - a.x, e.z - a.z);
    // To the left of the way it runs, a bend to the right is longer. Each piece is as long as its shorter side, so that none reach over the next.
    // Rounded stones may lean on each other a little, and close the gap on the outside.
    const deep = name.startsWith('course') && 'round' in k ? chord - bend * to : Math.min(chord - bend * (to - one / 2), chord - bend * (to + one / 2));
    if (deep < long / 1.45) return; // too tight a bend for stones on its inside
    const d = Math.min(deep, long * 1.45), x = (a.x + e.x) / 2 - Math.sin(turn) * to, z = (a.z + e.z) / 2 + Math.cos(turn) * to, tone = shade * (0.96 + 0.08 * b.rng()), green = !name.startsWith('course') && b.rng() < weeds;
    n++;
    if (left?.(x, z, false)) return;
    b.put(`${kind}-${name}`, mat, x, 0, z, { size: [one, undefined, d], turn: turn - Math.PI / 2 + half, seen: seenOf(k), shade: tone });
    const c = Math.cos(turn - Math.PI / 2), q = Math.sin(turn - Math.PI / 2);
    out.push(([[-one, -d], [one, -d], [one, d], [-one, d]] as const).map(([u, v]): P2 => [x + (u * c - v * q) / 2, z + (u * q + v * c) / 2]));
    if (green) grow(b, x, z, one, d, turn + half);
  };
  const last = way.length - ends, short = k.d / k.rows;
  for (const { from, to: till, bent } of way.runs(ends, last, k.d * 0.72, GAPE / (k.d * one))) {
    // Whole beds side by side where it runs straight enough. In a bend each lane has as many courses as it has room for.
    if (!bent) { const many = Math.max(1, Math.round((till - from) / k.d)), step = (till - from) / many; for (let i = 0; i < many; i++) for (const to of mids) put(bedOf(b, wear), from + i * step, from + (i + 1) * step, to, k.d, !('swing' in k) && b.rng() < 0.5 ? Math.PI : 0); continue; }
    for (const to of mids) {
      const room = way.inLane(till, to) - way.inLane(from, to), many = Math.max(1, Math.round(room / short)), ends: number[] = [from];
      for (let i = 1; i < many; i++) { let lo = ends[i - 1], hi = till; for (let j = 0; j < 26; j++) { const mid = (lo + hi) / 2; if (way.inLane(mid, to) - way.inLane(from, to) < (i * room) / many) lo = mid; else hi = mid; } ends.push(hi); }
      ends.push(till);
      for (let i = 0; i < many; i++) put(i % 2 ? 'course-b' : 'course', ends[i], ends[i + 1], to, short, b.rng() < 0.5 ? Math.PI : 0);
    }
  }
  if (n === 0 && !left) throw new Error('A street too narrow or too short to pave');
  const along = (name: string, [m, tone]: readonly [Mat, number], rights: readonly number[], wide: number) => {
    for (let s = 0; s < way.length - 0.01;) {
      const most = Math.min(6, way.length - s), bend = Math.abs(way.at(s + most).way - way.at(s).way), d = Math.min(most, bend > 0.04 ? Math.max(1.9, (0.04 / bend) * most) : most), last = way.length - s - d < 1.9 ? way.length - s : d, a = way.at(s), e = way.at(s + last), turn = (a.way + e.way) / 2, long = Math.hypot(e.x - a.x, e.z - a.z);
      for (const r of rights) { const x = (a.x + e.x) / 2 - Math.sin(turn) * r, z = (a.z + e.z) / 2 + Math.cos(turn) * r; if (!left?.(x, z, true)) b.put(name, m, x, 0, z, { size: [wide, undefined, Math.max(1.9, long - Math.abs(e.way - a.way) * wide * 0.5 - (e.way - a.way) * r)], turn: turn - Math.PI / 2, seen: SEEN, shade: tone }); }
      s += last;
    }
  };
  if (kerb) along('kerb', kerb === true ? [mat, shade * 1.04] : kerb, [-1, 1].flatMap((s) => [s * (full / 2 - 0.45), ...(inner ? [s * (open / 2 + 0.45)] : [])]), 0.9);
  if (drain) along('drain', [mat, shade * 0.9], [0], 1.8);
  return out;
}
/** Kerbstones round a square of w by d, just outside it. */
export function rim(b: Raise, x: number, z: number, w: number, d: number, mat: Mat, shade = 1) {
  for (const [at, turn, long] of [[d / 2, 0, w + 1.8], [-d / 2, 0, w + 1.8], [w / 2, 1, d], [-w / 2, 1, d]] as const) { const n = Math.round(long / 6), one = long / n, out = at + Math.sign(at) * 0.45; for (let i = 0; i < n; i++) { const s = (i + 0.5) * one - long / 2; b.put('kerb', mat, x + (turn ? out : s), 0, z + (turn ? s : out), { size: [0.9, undefined, one], turn: turn ? 0 : Math.PI / 2, seen: SEEN, shade }); } }
}
/** Paves a square or a yard, w along x by d along z. `but` says what stays open, such as the foot of a fountain. */
export function field(b: Raise, x: number, z: number, w: number, d: number, { kind, mat, shade = 1, wear = 0.2, weeds = 0 }: Stones, but: (x: number, z: number, w: number, d: number) => boolean = () => false): Laid[] {
  if (kind === 'fan') d -= 2 * WAVE;
  const k = KINDS[kind], nx = Math.max(1, Math.round(w / k.w)), nz = Math.max(1, Math.round(d / k.d)), one = w / nx, deep = d / nz, out: Laid[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const px = x - w / 2 + (i + 0.5) * one, pz = z - d / 2 + (j + 0.5) * deep, half = !('swing' in k) && b.rng() < 0.5 ? Math.PI : 0, bed = bedOf(b, wear), tone = shade * (0.96 + 0.08 * b.rng()), green = b.rng() < weeds;
    if (but(px, pz, one, deep)) continue; // and nothing changes about the rest
    b.put(`${kind}-${bed}`, mat, px, 0, pz, { size: [one, undefined, deep], turn: half, seen: seenOf(k), shade: tone });
    if (green) grow(b, px, pz, one, deep, half);
    out.push([[px - one / 2, pz - deep / 2], [px + one / 2, pz - deep / 2], [px + one / 2, pz + deep / 2], [px - one / 2, pz + deep / 2]]);
  }
  return out;
}
