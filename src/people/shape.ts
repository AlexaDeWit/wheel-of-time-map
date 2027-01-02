// Builds the skin of a figure: a mesh whose corners each know which bones carry them and which dye they take.
import { cross, sub, unit, add, type V } from './rig';
import { inkIndex, type Ink } from './dyes';

/** Bones with their shares. At most four count. */
export type Hold = readonly (readonly [bone: number, share: number])[];
export type Weigh = (p: V) => Hold;
export type Paint = Ink | readonly [Ink, tone: number];
export interface Skin { pos: Float32Array; normal: Float32Array; bones: Float32Array; shares: Float32Array; /** Dye and brightness. */ paint: Float32Array; index: Uint32Array }

export interface Net {
  weigh: Weigh;
  /** One paint, or one for each patch by its middle column and row, as shares of the net. Null leaves a hole. */
  paint: Paint | ((u: number, v: number, c: number, r: number) => Paint | null);
  /** The last column joins the first. */
  round?: boolean;
  /** Turn it inside out. */
  flip?: boolean;
  /** Cloth that hangs open, which one sees from inside too. */
  lined?: boolean;
  /** Each patch keeps its own flat face, for armor and boxes. */
  flat?: boolean;
}

export class Shape {
  readonly pos: number[] = []; readonly normal: number[] = []; readonly bones: number[] = []; readonly shares: number[] = []; readonly paint: number[] = []; readonly index: number[] = [];
  private corner(p: V, n: V, hold: Hold, [ink, tone]: readonly [Ink, number]): number {
    const k = this.pos.length / 3, best = [...hold].filter(([, w]) => w > 0.01).sort((a, b) => b[1] - a[1]).slice(0, 4), all = best.reduce((s, [, w]) => s + w, 0) || 1;
    this.pos.push(...p); this.normal.push(...n); this.paint.push(inkIndex(ink), tone);
    for (let i = 0; i < 4; i++) { this.bones.push(best[i]?.[0] ?? 0); this.shares.push(best[i] ? best[i][1] / all : 0); }
    return k;
  }
  /** A net of points, rows from the bottom up and columns anticlockwise from above, drawn smooth. */
  net(rows: readonly (readonly V[])[], { weigh, paint, round = false, flip = false, flat = false, lined = false }: Net): this {
    if (lined) this.net(rows, { weigh, round, flat, flip: !flip, paint: (...at) => { const p = typeof paint === 'function' ? paint(...at) : paint; return p && (typeof p === 'string' ? [p, 0.72] : [p[0], p[1] * 0.72]); } });
    const R = rows.length, C = rows[0].length, last = round ? C : C - 1, normals = rows.map((r) => r.map((): V => [0, 0, 0]));
    const at = (c: number) => (round ? c % C : c);
    const faces: [number, number, V][] = [];
    for (let r = 0; r + 1 < R; r++) for (let c = 0; c < last; c++) {
      const a = rows[r][at(c)], b = rows[r][at(c + 1)], d = rows[r + 1][at(c)], e = rows[r + 1][at(c + 1)];
      let n = cross(sub(e, a), sub(d, b)); // both diagonals, so that a patch may close to a point
      if (flip) n = [-n[0], -n[1], -n[2]];
      faces.push([r, c, n]);
      for (const [i, j] of [[r, at(c)], [r, at(c + 1)], [r + 1, at(c)], [r + 1, at(c + 1)]]) normals[i][j] = add(normals[i][j], n);
    }
    // Rows that close to a point share one normal.
    rows.forEach((row, r) => { if (row.every((p) => Math.hypot(...sub(p, row[0])) < 1e-6)) { const all = normals[r].reduce((s, n) => add(s, n), [0, 0, 0] as V); normals[r] = row.map(() => all); } });
    const made = new Map<string, number>();
    for (const [r, c, n] of faces) {
      const p = typeof paint === 'function' ? paint((c + 0.5) / last, (r + 0.5) / (R - 1), c, r) : paint;
      if (!p) continue;
      const ink = (typeof p === 'string' ? [p, 1] : p) as readonly [Ink, number];
      const of = (i: number, j: number) => {
        const key = flat ? `${r},${c},${i},${j}` : `${i},${j},${ink[0]},${ink[1].toFixed(2)}`;
        let k = made.get(key);
        if (k === undefined) made.set(key, (k = this.corner(rows[i][j], unit(flat ? n : normals[i][j]), weigh(rows[i][j]), ink)));
        return k;
      };
      const q = [of(r, at(c)), of(r, at(c + 1)), of(r + 1, at(c + 1)), of(r + 1, at(c))], f = flip ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]];
      for (let i = 0; i < 6; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => f[i + k]), P = (k: number): V => [this.pos[k * 3], this.pos[k * 3 + 1], this.pos[k * 3 + 2]]; if (Math.hypot(...cross(sub(P(y), P(x)), sub(P(z), P(x)))) > 1e-9) this.index.push(x, y, z); }
    }
    return this;
  }
  /** Rings along a path: for limbs, braids, shafts and sashes. `size` gives half the width and half the depth at a share of the way. */
  tube(path: readonly V[], size: (s: number) => number | readonly [number, number], sides: number, net: Omit<Net, 'round'> & { across?: V; /** Closed ends. */ caps?: boolean }): this {
    const n = path.length, rows: V[][] = [], across = net.across ?? [1, 0, 0];
    path.forEach((p, i) => {
      const d = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])), side = unit(add(across, d, -(across[0] * d[0] + across[1] * d[1] + across[2] * d[2]))), out = cross(side, d), s = size(i / (n - 1)), [w, h] = typeof s === 'number' ? [s, s] : s;
      rows.push(Array.from({ length: sides }, (_, k) => { const a = (k / sides) * Math.PI * 2; return add(add(p, side, Math.sin(a) * w), out, Math.cos(a) * h); }));
    });
    if (net.caps ?? true) { rows.unshift(rows[0].map(() => path[0])); rows.push(rows[0].map(() => path[n - 1])); }
    return this.net(rows, { ...net, round: true });
  }
  /** Turned on a lathe round a line up through `at`: half width and height, from the bottom up. */
  turned(at: V, profile: readonly (readonly [number, number])[], sides: number, net: Omit<Net, 'round'> & { /** Wider one way than the other. */ squash?: readonly [number, number]; /** Moves each ring by its height. */ lean?: (y: number) => V }): this {
    const [sx, sz] = net.squash ?? [1, 1];
    return this.net(profile.map(([r, y]) => { const l = net.lean?.(y) ?? [0, 0, 0]; return Array.from({ length: sides }, (_, k): V => { const a = (k / sides) * Math.PI * 2; return [at[0] + Math.sin(a) * r * sx + l[0], at[1] + y + l[1], at[2] + Math.cos(a) * r * sz + l[2]]; }); }), { ...net, round: true });
  }
  box(a: V, b: V, weigh: Weigh, paint: Paint): this {
    const [x0, y0, z0] = a, [x1, y1, z1] = b, ring = (y: number): V[] => [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], cap = (y: number): V[] => ring(y).map(() => [(x0 + x1) / 2, y, (z0 + z1) / 2]);
    return this.net([cap(y0), ring(y0), ring(y1), cap(y1)], { weigh, paint, round: true, flat: true });
  }
  get triangles(): number { return this.index.length / 3; }
  done(): Skin {
    const f = (a: number[]) => Float32Array.from(a);
    return { pos: f(this.pos), normal: f(this.normal), bones: f(this.bones), shares: f(this.shares), paint: f(this.paint), index: Uint32Array.from(this.index) };
  }
}
