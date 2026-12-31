// Low-polygon parts, one unit across and one unit high, base at y = 0. Walls run on below the ground so
// that nothing floats on a slope. Kits turn them into houses by stretching and stacking them.
import { BufferAttribute, BufferGeometry } from 'three';

const FOOT = -0.6;
type V = [number, number, number];

class Sheet {
  private readonly pos: number[] = [];
  tri(a: V, b: V, c: V) { this.pos.push(...a, ...b, ...c); return this; }
  quad(a: V, b: V, c: V, d: V) { return this.tri(a, b, c).tri(a, c, d); }
  /** Upright box from y0 to y1, with a lid. */
  box(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, lid = true) {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (lid) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    return this;
  }
  /** Turned on a lathe: [radius, height] from the bottom up. */
  lathe(profile: [number, number][], sides: number, wobble = 0) {
    const at = (k: number, i: number): V => {
      const a = ((i % sides) / sides) * 2 * Math.PI, r = profile[k][0] * (1 + wobble * Math.sin((i % sides) * 2.7 + k * 1.9));
      return [r * Math.cos(a), profile[k][1], r * Math.sin(a)];
    };
    for (let k = 1; k < profile.length; k++) for (let i = 0; i < sides; i++) {
      const a = at(k - 1, i), b = at(k - 1, i + 1), c = at(k, i + 1), d = at(k, i);
      if (profile[k][0] > 0) this.tri(a, d, c);
      if (profile[k - 1][0] > 0) this.tri(a, c, b);
    }
    return this;
  }
  build(): BufferGeometry {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    // Two coordinates across each part, for packs that lay a texture or a weave on it.
    const uv = new Float32Array((this.pos.length / 3) * 2);
    for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = this.pos[i * 3] + this.pos[i * 3 + 2] + 0.5; uv[i * 2 + 1] = this.pos[i * 3 + 1]; }
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

const ring = (from: number, to: number, r: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [Math.max(0, r * Math.cos(a)), r * Math.sin(a)]; });

const build = {
  /** House walls. No lid: a roof always covers it. */
  body: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, FOOT, 1, false),
  block: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, FOOT, 1),
  /** Pitched roof, ridge along x, with eaves. */
  gable: () => {
    const x = 0.53, z = 0.6, y = -0.06;
    return new Sheet().quad([-x, y, z], [x, y, z], [x, 1, 0], [-x, 1, 0]).quad([x, y, -z], [-x, y, -z], [-x, 1, 0], [x, 1, 0])
      .tri([x, y, z], [x, y, -z], [x, 1, 0]).tri([-x, y, -z], [-x, y, z], [-x, 1, 0]);
  },
  /** Roof sloping on all four sides. */
  hip: () => {
    const x = 0.56, z = 0.58, y = -0.05, r = 0.2;
    return new Sheet().quad([-x, y, z], [x, y, z], [r, 1, 0], [-r, 1, 0]).quad([x, y, -z], [-x, y, -z], [-r, 1, 0], [r, 1, 0])
      .tri([x, y, z], [x, y, -z], [r, 1, 0]).tri([-x, y, -z], [-x, y, z], [-r, 1, 0]);
  },
  tower: () => new Sheet().lathe([[0.5, FOOT], [0.46, 0.9], [0.54, 0.9], [0.54, 1], [0, 1]], 8),
  cone: () => new Sheet().lathe([[0.58, -0.02], [0, 1]], 8),
  /** The pear or turnip dome of the south, drawn up to a point. */
  onion: () => new Sheet().lathe([[0.42, -0.05], [0.56, 0.16], [0.58, 0.3], [0.46, 0.48], [0.22, 0.64], [0.07, 0.78], [0, 1]], 10),
  dome: () => new Sheet().lathe([[0.52, -0.08], ...ring(0, Math.PI / 2, 0.52, 4).map(([r, y]): [number, number] => [r, y * 1.92])], 10),
  /** Curtain wall along x, with a walk behind the parapet. */
  curtain: () => new Sheet().box(-0.51, -0.5, 0.51, 0.5, FOOT, 0.86).box(-0.51, 0.3, 0.51, 0.62, 0.7, 1),
  /** Tall timber boxes set askew on each other, as in Bandar Eban. */
  stack: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, FOOT, 0.4).box(-0.38, -0.46, 0.5, 0.4, 0.4, 0.72).box(-0.42, -0.34, 0.32, 0.42, 0.72, 1),
  /** An Ogier house: a turf mound with a doorway. */
  mound: () => new Sheet().lathe([[0.54, -0.3], [0.5, 0.1], [0.42, 0.55], [0.24, 0.9], [0, 1]], 9, 0.05).box(-0.1, 0.36, 0.1, 0.55, FOOT, 0.45),
  /** Broken rock: canyon sides and outcrops. */
  crag: () => new Sheet().lathe([[0.56, FOOT], [0.52, 0.45], [0.42, 0.78], [0.36, 1], [0, 0.96]], 7, 0.16),
  /** Leaves of a Great Tree. */
  crown: () => new Sheet().lathe([[0, 0], [0.4, 0.14], [0.52, 0.42], [0.4, 0.76], [0, 1]], 8, 0.12),
  /** Ploughland, in long ridges as ox teams leave it. */
  field: () => {
    const s = new Sheet(), n = 5;
    for (let i = 0; i < n; i++) {
      const a = -0.5 + i / n, b = a + 0.5 / n, c = a + 1 / n;
      s.quad([-0.5, 1, b], [0.5, 1, b], [0.5, 0.5, a], [-0.5, 0.5, a]);
      s.quad([-0.5, 0.5, c], [0.5, 0.5, c], [0.5, 1, b], [-0.5, 1, b]);
    }
    return s;
  },
  /** A flat strip: water in a canal, or paving. */
  strip: () => new Sheet().quad([-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5]),
};
export type Shape = keyof typeof build;

const made = new Map<Shape, BufferGeometry>();
export function shape(name: Shape): BufferGeometry {
  let g = made.get(name);
  if (!g) made.set(name, (g = build[name]().build()));
  return g;
}
