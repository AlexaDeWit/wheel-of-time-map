// Low-polygon parts, one unit across and one unit high, base at y = 0. Walls run on below the ground so
// that nothing floats on a slope. Kits turn them into houses by stretching and stacking them.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { isBrought } from './brought';

const FOOT = -0.6;
type V = [number, number, number];

/** Packs the middle of a door or window into its brightness, so that each can grow from its own middle. pool.ts reads it back. */
const paneAt = (x: number, y: number) => 2 + Math.floor((x + 0.5) * 64) + Math.min(0.98, y);
/** The doors and windows of a house front `storeys` high, standing just clear of the wall. */
const front = (storeys: number) => () => {
  const s = new Sheet(), z = 0.5, one = 1 / storeys, pane = (x0: number, x1: number, y0: number, y1: number) => {
    s.tone = paneAt((x0 + x1) / 2, (y0 + y1) / 2);
    s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
  };
  pane(-0.34, -0.16, 0, 0.68 * one);
  pane(0.06, 0.36, 0.34 * one, 0.7 * one);
  for (let k = 1; k < storeys; k++) for (const x of [-0.25, 0.21]) pane(x - 0.1, x + 0.1, (k + 0.3) * one, (k + 0.72) * one);
  return s;
};

/** Triangles, each with a brightness of its own, so that one part can show layers like the cloth's. */
export class Sheet {
  private readonly pos: number[] = [];
  private readonly shade: number[] = [];
  tone = 1;
  tri(a: V, b: V, c: V) { this.pos.push(...a, ...b, ...c); this.shade.push(this.tone, this.tone, this.tone); return this; }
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
  /** Turned on a lathe: [radius, height] from the bottom up. `tones` gives the brightness of each step. */
  lathe(profile: [number, number][], sides: number, wobble = 0, tones?: number[]) {
    const at = (k: number, i: number): V => {
      const a = ((i % sides) / sides) * 2 * Math.PI, r = profile[k][0] * (1 + wobble * Math.sin((i % sides) * 2.7 + k * 1.9));
      return [r * Math.cos(a), profile[k][1], r * Math.sin(a)];
    };
    for (let k = 1; k < profile.length; k++) for (let i = 0; i < sides; i++) {
      this.tone = tones?.[k - 1] ?? 1;
      const a = at(k - 1, i), b = at(k - 1, i + 1), c = at(k, i + 1), d = at(k, i);
      if (profile[k][0] > 0) this.tri(a, d, c);
      if (profile[k - 1][0] > 0) this.tri(a, c, b);
    }
    return this;
  }
  /** A beam of square section from a to b. */
  beam(a: V, b: V, thick: number, wide = thick) {
    const [ax, ay, az] = a, [bx, by, bz] = b, t = thick / 2, w = wide / 2;
    const at = (x: number, y: number, z: number): V[] => [[x, y - t, z + w], [x, y + t, z + w], [x, y + t, z - w], [x, y - t, z - w]];
    const p = at(ax, ay, az), q = at(bx, by, bz);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(p[i], q[i], q[j], p[j]); }
    return this.quad(p[3], p[2], p[1], p[0]).quad(q[0], q[1], q[2], q[3]);
  }
  /** `soft` rounds the light round the middle, for leaves, so that each layer reads as one band. */
  build(soft = false): BufferGeometry {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    // Two coordinates across each part, for packs that lay a texture or a weave on it.
    const uv = new Float32Array((this.pos.length / 3) * 2);
    for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = this.pos[i * 3] + this.pos[i * 3 + 2] + 0.5; uv[i * 2 + 1] = this.pos[i * 3 + 1]; }
    g.setAttribute('aBand', new BufferAttribute(new Float32Array(this.shade), 1));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.computeVertexNormals();
    if (soft) {
      const normal = g.getAttribute('normal');
      for (let i = 0; i < normal.count; i++) {
        const x = this.pos[i * 3], z = this.pos[i * 3 + 2], up = 0.42, n = Math.hypot(x, z, up);
        normal.setXYZ(i, x / n, up / n, z / n);
      }
    }
    return g;
  }
}

const ring = (from: number, to: number, r: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [Math.max(0, r * Math.cos(a)), r * Math.sin(a)]; });

/** A tree seen close: a trunk, and boughs in rounded layers, each one shading the next. */
export function treeNear(needles: boolean): BufferGeometry {
  const s = new Sheet().lathe([[0.045, -0.1], [0.035, 0.34]], 4, 0, [0.42]);
  const layers: [number, number, number, number][] = needles // radius, foot, top, brightness
    ? [[0.5, 0.14, 0.44, 0.56], [0.42, 0.34, 0.63, 0.88], [0.32, 0.53, 0.82, 1.26], [0.2, 0.72, 1.05, 1.7]]
    : [[0.48, 0.2, 0.5, 0.54], [0.42, 0.42, 0.7, 0.86], [0.32, 0.62, 0.88, 1.26], [0.19, 0.8, 1.04, 1.74]];
  for (const [r, foot, top, tone] of layers) {
    const tall = top - foot;
    if (needles) s.lathe([[r, foot], [r * 0.52, foot + tall * 0.42], [0, top]], 7, 0.1, [tone, tone]);
    else s.lathe([[r * 0.7, foot], [r, foot + tall * 0.24], [r * 0.6, foot + tall * 0.74], [0, top]], 7, 0.12, [tone * 0.66, tone, tone]);
  }
  return s.build(true);
}
/** The same tree from further off, in few triangles. */
export const treeFar = (needles: boolean) => boughs(needles).build(true);
/** Four crowns in one, for a wood from afar. All stand in the same place, and each brightness has 4, 8, 12 or 16 added,
 *  which tells the trees layer whose corner it is, so that it can move them apart as one tree comes to stand for four. */
export function treeClump(needles: boolean): BufferGeometry {
  const s = new Sheet(), [waist, high] = needles ? [0.3, 0.42] : [0.38, 0.5];
  for (let i = 1; i <= 4; i++) { const tone = 0.88 + i * 0.05, top = 0.92 + ((i * 7) % 5) * 0.04; s.lathe([[0.5, 0.05], [waist, high * top], [0, 1.02 * top]], 4, 0.1, [0.68 * tone + i * 4, 1.3 * tone + i * 4]); }
  return s.build(true);
}
function boughs(needles: boolean): Sheet {
  const s = new Sheet();
  const layers = needles ? [[0.48, 0.2, 0.02, 0.5, 0.62], [0.34, 0.1, 0.4, 0.78, 1.05], [0.2, 0, 0.7, 1.04, 1.6]] : [[0.5, 0.27, 0.04, 0.5, 0.56], [0.42, 0.16, 0.42, 0.8, 1.02], [0.28, 0, 0.72, 1.04, 1.7]];
  for (const [r, over, foot, top, tone] of layers) s.lathe([[r, foot], [over, top]], 5, 0.12, [tone]);
  return s;
}

const build = {
  /** House walls. No lid: a roof always covers it. */
  body: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, FOOT, 1, false),
  block: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, FOOT, 1),
  /** A slab of ground that leans with the slope. */
  floor: () => new Sheet().box(-0.5, -0.5, 0.5, 0.5, -3, 1),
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
  /** A tree's trunk, kept plain because there are so many. */
  trunk: () => new Sheet().lathe([[0.5, FOOT], [0.42, 1]], 4),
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
  /** Leaves of a tree, in three layers that brighten towards the top. */
  crown: () => boughs(false),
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
  /** A plank bridge along x with railings. Its deck humps a little and its ends rest on the banks. */
  bridge: () => {
    const s = new Sheet(), n = 4, deck = (x: number) => 0.52 * (1 - (2 * x) ** 2) + 0.08;
    for (let i = 0; i < n; i++) {
      const a = -0.5 + i / n, b = a + 1 / n, m = (a + b) / 2;
      s.beam([a, deck(a), 0], [b, deck(b), 0], 0.14, 1);
      for (const z of [-0.47, 0.47]) s.beam([a, deck(a) + 0.4, z], [b, deck(b) + 0.4, z], 0.07, 0.06).box(m - 0.012, z - 0.03, m + 0.012, z + 0.03, deck(m), deck(m) + 0.42);
    }
    for (const x of [-0.24, 0.24]) s.box(x - 0.03, -0.4, x + 0.03, 0.4, FOOT, deck(x));
    return s;
  },
  /** Leaves of a willow, hanging close to the ground. */
  willow: () => new Sheet().lathe([[0.4, 0], [0.5, 0.16], [0.5, 0.46], [0.4, 0.74], [0.2, 0.94], [0, 1]], 9, 0.14, [0.66, 0.8, 0.95, 1.12, 1.24]),
  /** Logs laid crosswise, layer on layer, for a bonfire. */
  logs: () => {
    const s = new Sheet(), layers = 7;
    for (let k = 0; k < layers; k++) {
      const half = 0.5 - k * 0.045, y = (k + 0.5) / layers;
      for (const o of [-0.8, -0.27, 0.27, 0.8]) {
        const v = o * half;
        if (k % 2) s.beam([-half, y, v], [half, y, v], 0.92 / layers, 0.13); else s.box(v - 0.065, -half, v + 0.065, half, y - 0.46 / layers, y + 0.46 / layers);
      }
    }
    return s;
  },
  /** A mill's wheel, standing in the plane of x, one unit across, with its foot at 0. */
  wheel: () => {
    const s = new Sheet(), n = 12, at = (i: number, r: number, z: number): V => { const a = (i / n) * 2 * Math.PI; return [r * Math.cos(a), 0.5 + r * Math.sin(a), z]; };
    for (let i = 0; i < n; i++) {
      for (const z of [-0.42, 0.42]) s.quad(at(i, 0.36, z), at(i, 0.44, z), at(i + 1, 0.44, z), at(i + 1, 0.36, z)).quad(at(i + 1, 0.36, z), at(i + 1, 0.44, z), at(i, 0.44, z), at(i, 0.36, z));
      s.quad(at(i, 0.34, -0.5), at(i, 0.5, -0.5), at(i, 0.5, 0.5), at(i, 0.34, 0.5)).quad(at(i, 0.34, 0.5), at(i, 0.5, 0.5), at(i, 0.5, -0.5), at(i, 0.34, -0.5));
      if (i % 3 === 0) s.quad(at(i, 0, 0), at(i, 0.4, 0), at(i + 0.4, 0.4, 0), at(i + 3, 0.03, 0)).quad(at(i + 3, 0.03, 0), at(i + 0.4, 0.4, 0), at(i, 0.4, 0), at(i, 0, 0));
    }
    return s;
  },
  /** A sheep, cow or horse, or a goose if small: a body on legs with its head at the +x end. */
  beast: () => {
    const s = new Sheet().box(-0.42, -0.4, 0.26, 0.4, 0.36, 0.86).box(0.22, -0.24, 0.5, 0.24, 0.56, 1);
    s.quad([-0.42, 0.36, 0.4], [-0.42, 0.36, -0.4], [0.26, 0.36, -0.4], [0.26, 0.36, 0.4]);
    for (const x of [-0.34, 0.16]) for (const z of [-0.26, 0.26]) s.box(x - 0.05, z - 0.1, x + 0.05, z + 0.1, 0, 0.36, false);
    return s;
  },
  front1: front(1), front2: front(2), front3: front(3), front4: front(4),
  /** A flat strip: water in a canal, or paving. */
  strip: () => new Sheet().quad([-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5]),
};
type Own = keyof typeof build;
/** One of these, or one that somebody else brings, named "kit:part". */
export type Shape = Own | `${string}:${string}`;
/** A shape from a kit (src/kits/shapes.ts). `plain` stands in for it once the two differ by less than a pixel, or null if
 *  nothing need stand there then. `apart` is how far they differ along each side, as a share of its size. */
export interface Brought { fine: BufferGeometry; plain: BufferGeometry | null; apart: [number, number, number] }
const known = new Map<string, Brought>();
let make: ((name: string) => Brought) | undefined;
/** Hands over the shape of a name. */
export const arrive = (name: string, it: Brought) => { if (!known.has(name)) known.set(name, it); };
/** Says who makes the shapes that nobody has handed over. */
export const bring = (by: typeof make) => { make = by; };
export function brought(name: Shape): Brought | null {
  if (!isBrought(name)) return null;
  let it = known.get(name);
  if (!it) { if (!make) throw new Error(`Nobody brings ${name}`); known.set(name, (it = make(name))); }
  return it;
}

const SOFT: ReadonlySet<Own> = new Set<Own>(['crown', 'willow']);
const made = new Map<Own, BufferGeometry>();
export function shape(name: Own): BufferGeometry {
  let g = made.get(name);
  if (!g) made.set(name, (g = build[name]().build(SOFT.has(name))));
  return g;
}
