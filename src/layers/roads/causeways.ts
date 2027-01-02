// The causeways of Illian: roads of packed dirt on a bank above the marsh, broken by flat bridges of stone.
//
// Told: the Causeway of the Northern Star is wide and dead straight, of hard-packed dirt, through miles of marsh, and flat stone bridges
// break it (TPoD 21). The Maredo Causeway is wide and of packed dirt, about two miles of it (TDR 44).
// Inferred: that the second is straight and has such bridges too, and that both stand above the marsh, as causeways do.
// Ours: sixty feet of width, five of height, how often there is a bridge, and where the streams and pools lie.
import { BoxGeometry, BufferGeometry, ExtrudeGeometry, type Material, Matrix4, Shape } from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { float } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type Placing, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { frameAt, putMesh } from '../../core/hull';
import { Instances, seated } from '../../core/shader';
import type { Source } from '../../core/solids';
import { codeOf, Way, type Sheet } from '../../core/ways';
import { radiusFt } from '../settlements/size';
import { hashText, seeded } from '../settlements/random';
import type { Course } from '../water/course';

const isCauseway = (c: Course) => /causeway/.test(c.line.id);
const FT = 1 / FEET_PER_MILE;
/** Feet of causeway in a length of it, half the road on top, and how high that is above the marsh. */
const LONG = 60, HALF = 29;
export const HIGH = 5;
/** Lengths in a mile of it, which is set down as one piece, and those at each end that climb from the land. */
const PIECE = 88, CLIMB = 4;
/** Lengths from one bridge to the next, and miles from which a mile of it is seen. */
const APART = [14, 30] as const, NEAR = 7;

/** Packed dirt has no seams: every length takes the same dye. */
const onePiece: Placing = (p) => ({ ...seated(p), seed: float(0.3) });

/** Which lengths are bridges. Never two together, and none where the road climbs. */
export function bridgesOn(id: string, lengths: number): number[] {
  const rng = seeded(hashText(id)), out: number[] = [], step = () => Math.round(APART[0] + rng() * (APART[1] - APART[0]));
  for (let i = CLIMB + 4 + Math.round(rng() * 8); i < lengths - CLIMB - 4; i += step()) out.push(i);
  return out;
}
/** Feet above the sea of the road at the ends of lengths from the nth on, out of the highest ground under it there. `ground` has one more
 *  at either side, so that a mile of it meets the next. */
export const levels = (ground: readonly number[], nth: number, all: number): number[] => ground.slice(1, -1).map((ft, k) =>
  Math.max(ft, (ground[k] + 2 * ft + ground[k + 2]) / 4) + HIGH * Math.min(1, Math.min(nth + k, all - nth - k) / CLIMB));

/** A length of the bank, its road at y = 0 and its foot well in the ground. */
function bank(): BufferGeometry {
  const s = new Shape([[-HALF, 0], [-HALF - 5, -2.4], [-HALF - 10, -5.5], [-HALF - 15, -14], [HALF + 15, -14], [HALF + 10, -5.5], [HALF + 5, -2.4], [HALF, 0]].map(([x, y]) => ({ x, y })) as never);
  return new ExtrudeGeometry(s, { depth: LONG + 0.2, bevelEnabled: false }).translate(0, 0, -LONG / 2 - 0.1).rotateY(Math.PI / 2).scale(FT, FT, FT);
}
/** A bridge of slabs on low piers, its roadway at y = 0. */
function slabs(): BufferGeometry {
  const box = (w: number, h: number, d: number, x: number, top: number, z: number) => new BoxGeometry(w, h, d).translate(x, top - h / 2, z), parts: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) parts.push(box(21.2, 1.7, 2 * HALF, (i - 1) * 21.4, 0, 0));
  for (const s of [-1, 1]) { parts.push(box(6, 14, 2 * HALF + 8, s * 30, -0.5, 0), box(4, 14, 2 * HALF + 3, s * 10.7, -1.7, 0)); parts.push(box(64, 1.6, 1.6, 0, 1.5, s * (HALF - 0.9))); }
  const all = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return all.scale(FT, FT, FT);
}

/** The streams under the bridges, and pools beside the road: water in the ground, wherever there is no bank. */
function marsh(c: Course, from: number, bridges: readonly number[], first: number, last: number): Sheet {
  const mid = c.place(from + ((first + last) / 2) * LONG * FT), pos: XY = [mid.x, mid.y];
  return { pos, reach: ((last - first) * LONG * FT) / 2 + 0.2, shapes: () => {
    const rng = seeded(hashText(`${c.line.id} ${first}`)), out: number[] = [], water = codeOf(Way.Water, { over: true }), between = (a: number, b: number) => a + (b - a) * rng();
    const at = (s: number, aside: number): XY => { const p = c.place(from + s * FT); return [(p.x + p.nx * aside * FT - pos[0]) * FEET_PER_MILE, (pos[1] - p.y - p.ny * aside * FT) * FEET_PER_MILE]; };
    const run = (pts: XY[], half: number) => { for (let i = 1; i < pts.length; i++) out.push(...pts[i - 1], ...pts[i], half, water); };
    for (const b of bridges) if (b >= first && b < last) {
      const s = (b + 0.5) * LONG, far = between(260, 620), pts: XY[] = [];
      for (let z = -far, off = between(-90, 90); z <= far; z += 40) pts.push(at(s + (Math.abs(z) < 50 ? 0 : off * Math.sin(((Math.abs(z) - 50) / 200) * Math.sign(z))), z));
      run(pts, between(20, 25));
    }
    // None near the last houses of the city.
    for (let s = Math.max(first, 14) * LONG; s < last * LONG; s += between(90, 260)) {
      const side = rng() < 0.5 ? -1 : 1, half = between(9, 34), z = side * (HALF + 24 + half + between(0, 260)), turn = between(-60, 60);
      run([at(s, z), at(s + between(30, 110), z + side * Math.abs(turn) * 0.5)], half);
    }
    return new Float32Array(out);
  } };
}

interface Mile { at: XY; c: Course; /** Miles along at its first length, and how far up from the start of the causeway. */ from: number; first: number; lengths: number; bridges: Set<number>; all: number; bank: Instances; slabs: Instances; /** Along the road. */ dx: number; dy: number; ft: number[] }

export class Causeways {
  private readonly miles: Mile[] = [];
  readonly sheets: Sheet[] = [];
  private readonly anchors = new Anchors();
  private readonly shapes = { bank: bank(), slabs: slabs() };
  private made: { dirt: Material; stone: Material };
  private stale = true;
  private wait = 0;
  private readonly unwatch: () => void;

  constructor(private readonly ctx: Ctx, roads: readonly Course[]) {
    this.made = this.materials(ctx.style);
    const { places, meta } = ctx.world, lap = meta.xMax - meta.xMin;
    for (const c of roads) if (isCauseway(c)) {
      // It begins where the streets of its city end.
      const start = c.place(0), town = places.find(({ pos: [x, y] }) => Math.hypot(x - start.x - Math.round((x - start.x) / lap) * lap, y - start.y) < 0.1);
      const from = town ? radiusFt(town) * 1.04 * FT : 0, all = Math.floor((c.length - from) / (LONG * FT)), bridges = bridgesOn(c.line.id, all);
      for (let first = 0; first < all; first += PIECE) {
        const lengths = Math.min(PIECE, all - first), mid = c.place(from + (first + lengths / 2) * LONG * FT), here = new Set(bridges.filter((b) => b >= first && b < first + lengths));
        const mile: Mile = { at: [mid.x - Math.floor((mid.x - meta.xMin) / lap) * lap, mid.y], c, from, first, lengths, bridges: here, all, dx: mid.ny, dy: -mid.nx, ft: [],
          bank: new Instances(this.shapes.bank, this.made.dirt, lengths - here.size), slabs: new Instances(this.shapes.slabs, this.made.stone, here.size) };
        for (const mesh of [mile.bank, mile.slabs]) { mesh.visible = false; this.anchors.add(mesh, mile.at, () => 0); ctx.scene.add(mesh); }
        this.miles.push(mile);
        this.sheets.push(marsh(c, from, bridges, first, first + lengths));
      }
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }
  private materials(style: StylePack) { return { dirt: style.material('road', { place: onePiece, snowy: true }), stone: style.material('stone', { place: seated, snowy: true }) }; }

  private seat(mile: Mile) {
    const { c, from, first, lengths, all, bridges, at } = mile, m = new Matrix4(), { terrain } = this.ctx, ground: number[] = [];
    for (let i = first - 1; i <= first + lengths + 1; i++) {
      const p = c.place(from + Math.min(all, Math.max(0, i)) * LONG * FT);
      ground.push(Math.max(0, ...[-HALF, 0, HALF].map((z) => terrain.elevFt([p.x + p.nx * z * FT, p.y + p.ny * z * FT]))));
    }
    mile.ft = levels(ground, first, all);
    const counts = { bank: 0, slabs: 0 };
    for (let k = 0; k < lengths; k++) {
      const p = c.place(from + (first + k + 0.5) * LONG * FT), dx = p.ny, dy = -p.nx, kind = bridges.has(first + k) ? 'slabs' as const : 'bank' as const, lap = this.ctx.world.meta.xMax - this.ctx.world.meta.xMin, ex = p.x - at[0];
      const a = mile.ft[k], b = mile.ft[k + 1], tilt = (b - a) / LONG;
      m.set(
        dx, 0, dy, ex - Math.round(ex / lap) * lap,
        tilt, 1, 0, ((a + b) / 2) * FT,
        -dy, 0, dx, at[1] - p.y,
        0, 0, 0, 1);
      mile[kind].setMatrixAt(counts[kind]++, m);
    }
    mile.bank.show(counts.bank);
    mile.slabs.show(counts.slabs);
  }

  /** For laySolids(). */
  readonly solids: Source = (a, put) => {
    const { xMin, xMax } = this.ctx.world.meta;
    for (const { at, bank, slabs } of this.miles) if (bank.visible) for (const mesh of [bank, slabs]) putMesh(mesh, frameAt(a, at, 0, xMax - xMin, FEET_PER_MILE), a, put);
  };
  /** Height for layGround(): the road at a point, or null off every causeway. */
  deckFt = ([x, y]: XY): number | null => {
    const { xMin, xMax } = this.ctx.world.meta, lap = xMax - xMin;
    for (const { at, dx, dy, ft, lengths } of this.miles) {
      if (!ft.length || Math.abs(y - at[1]) > 0.6) continue;
      let ex = x - at[0];
      ex -= Math.round(ex / lap) * lap;
      const ey = y - at[1], along = ((ex * dx + ey * dy) * FEET_PER_MILE) / LONG + lengths / 2;
      if (along < 0 || along > lengths || Math.abs(ex * dy - ey * dx) * FEET_PER_MILE > HALF) continue;
      const k = Math.min(lengths - 1, Math.floor(along));
      return ft[k] + (ft[k + 1] - ft[k]) * (along - k);
    }
    return null;
  };

  update(dt: number) {
    if (!this.miles.length) return;
    this.anchors.update(this.ctx.space);
    const cam = this.ctx.camera.position, fresh: Mile[] = [];
    for (const mile of this.miles) {
      const { bank, slabs } = mile, near = Math.hypot(bank.position.x - cam.x, bank.position.z - cam.z, cam.y) < NEAR;
      if (near && !mile.ft.length) fresh.push(mile);
      bank.visible = slabs.visible = near && mile.ft.length > 0;
      if (!near) mile.ft = [];
    }
    this.wait -= dt;
    if (this.stale && this.wait <= 0) { for (const mile of this.miles) if (mile.ft.length) this.seat(mile); this.stale = false; this.wait = 0.5; }
    for (const mile of fresh) this.seat(mile);
  }
  restyle(style: StylePack) {
    const old = this.made;
    this.made = this.materials(style);
    for (const { bank, slabs } of this.miles) { bank.material = this.made.dirt; slabs.material = this.made.stone; }
    old.dirt.dispose(); old.stone.dispose();
  }
  dispose() {
    this.unwatch();
    for (const { bank, slabs } of this.miles) for (const mesh of [bank, slabs]) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.shapes.bank.dispose(); this.shapes.slabs.dispose();
    this.made.dirt.dispose(); this.made.stone.dispose();
    this.anchors.clear();
  }
}
