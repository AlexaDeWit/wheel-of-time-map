// Builds the shape of one part, in feet: x along the wall, y up, z out towards whoever looks at it. Plain numbers
// only, with no three.js and no colours, so that a worker can use it as well.
export type V = readonly [number, number, number];
const TAU = Math.PI * 2;

/** The same for everyone: a part's own small irregularities, 0 to 1. */
export const chance = (i: number, j = 0): number => { const v = Math.sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };

export class Model {
  /** Three numbers a corner, three corners a triangle, anticlockwise as seen from outside. */
  readonly pos: number[] = [];
  /** Brightness of each corner. */
  readonly shade: number[] = [];
  /** Brightness of what is added next. 1 is the material itself. */
  tone = 1;
  at(tone: number): this { this.tone = tone; return this; }
  tri(a: V, b: V, c: V): this { this.pos.push(...a, ...b, ...c); this.shade.push(this.tone, this.tone, this.tone); return this; }
  quad(a: V, b: V, c: V, d: V): this { return this.tri(a, b, c).tri(a, c, d); }
  /** A box between two corners. Leave out the faces nobody can see: l r (x), b t (y), k f (back and front, z). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, without = ''): this {
    const has = (f: string) => !without.includes(f);
    if (has('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (has('k')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (has('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (has('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (has('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (has('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    return this;
  }
  /** A box on a wall: everything but its back. */
  slab(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): this { return this.box(x0, y0, z0, x1, y1, z1, 'k'); }
  /** A straight piece of wood or iron from a to b: `high` up and down, `wide` across. */
  beam(a: V, b: V, high: number, wide = high, ends = true): this {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], n = Math.hypot(dx, dy, dz) || 1, level = Math.hypot(dx, dz);
    // across, and the way that is up for a level one
    const s: V = level < 1e-4 ? [1, 0, 0] : [-dz / level, 0, dx / level], d: V = [dx / n, dy / n, dz / n];
    const u: V = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const ring = (p: V): V[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => [0, 1, 2].map((k) => p[k] + (s[k] * i * wide + u[k] * j * high) / 2) as unknown as V);
    const p = ring(a), q = ring(b), flip = (u[0] * (s[1] * d[2] - s[2] * d[1]) + u[1] * (s[2] * d[0] - s[0] * d[2]) + u[2] * (s[0] * d[1] - s[1] * d[0])) > 0;
    const face = (e: V, f: V, g: V, h: V) => (flip ? this.quad(e, f, g, h) : this.quad(h, g, f, e));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(p[j], p[i], q[i], q[j]); }
    if (ends) { face(p[0], p[1], p[2], p[3]); face(q[3], q[2], q[1], q[0]); }
    return this;
  }
  /** Turned on a lathe round the y axis: [radius, height] from the bottom up, each step with a brightness of its own. */
  lathe(profile: readonly (readonly [number, number])[], sides: number, tones?: readonly number[], x = 0, z = 0): this {
    const was = this.tone, p = (k: number, i: number): V => { const a = ((i % sides) / sides) * TAU; return [x + profile[k][0] * Math.cos(a), profile[k][1], z + profile[k][0] * Math.sin(a)]; };
    for (let k = 1; k < profile.length; k++) for (let i = 0; i < sides; i++) {
      this.tone = tones?.[k - 1] ?? was;
      const a = p(k - 1, i), b = p(k - 1, i + 1), c = p(k, i + 1), d = p(k, i);
      if (profile[k][0] > 0) this.tri(a, d, c);
      if (profile[k - 1][0] > 0) this.tri(a, c, b);
    }
    this.tone = was;
    return this;
  }
  /** A flat shape cut from a board that stands on the wall: corners anticlockwise, all in sight of their middle. With `back` it may stand free. */
  plate(points: readonly (readonly [number, number])[], z0: number, z1: number, back = false): this {
    const n = points.length, mx = points.reduce((s, p) => s + p[0], 0) / n, my = points.reduce((s, p) => s + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = points[i], [bx, by] = points[(i + 1) % n];
      this.tri([mx, my, z1], [ax, ay, z1], [bx, by, z1]);
      if (back) this.tri([mx, my, z0], [bx, by, z0], [ax, ay, z0]);
      if (z1 > z0) this.quad([ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]);
    }
    return this;
  }
  /** A rounded stone set in a wall, `out` proud of it. */
  stone(x: number, y: number, rx: number, ry: number, out: number, sides = 6, turn = 0): this {
    const p = (i: number, r: number, z: number): V => { const a = turn + ((i % sides) / sides) * TAU; return [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a), z]; };
    for (let i = 0; i < sides; i++) this.quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0.72, out * 0.8), p(i, 0.72, out * 0.8)).tri([x, y, out], p(i, 0.72, out * 0.8), p(i + 1, 0.72, out * 0.8));
    return this;
  }
  /** Gives what `draw` adds a back as well, darker, for things with no thickness: cloth, leaves, the inside of a hull.
   *  A surface is seen only from the side it faces, so without this it is a hole from behind. A solid thing wants its own faces instead. */
  lined(draw: (m: this) => void, back = 0.75): this {
    const from = this.pos.length; draw(this);
    for (let i = from, to = this.pos.length; i < to; i += 9) for (const k of [0, 6, 3]) { this.pos.push(this.pos[i + k], this.pos[i + k + 1], this.pos[i + k + 2]); this.shade.push(this.shade[(i + k) / 3] * back); }
    return this;
  }
  /** What is truly round in what `draw` adds: `out` gives the direction that its skin faces at a point. Anything else has flat
   *  faces. Only worth it for what shines, such as a ball of crystal, as on cloth nobody can tell. */
  curved(out: (at: V) => V, draw: (m: this) => void): this { const from = this.pos.length; draw(this); this.curves.push({ from, to: this.pos.length, out }); return this; }
  readonly curves: { from: number; to: number; out: (at: V) => V }[] = [];
  /** A smooth ball round a point. */
  ball(x: number, y: number, z: number, r: number, sides = 32, rows = 16): this {
    return this.curved((p) => [p[0] - x, p[1] - y, p[2] - z], (m) => m.lathe(Array.from({ length: rows + 1 }, (_, i): [number, number] => [i % rows ? r * Math.sin((i / rows) * Math.PI) : 0, y - r * Math.cos((i / rows) * Math.PI)]), sides, undefined, x, z));
  }
  get triangles(): number { return this.pos.length / 9; }
}
