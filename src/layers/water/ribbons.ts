// Draws every river, or every road, as one mesh. Points are picked again as the camera moves, so detail
// is spent where it shows and a whole continent of lines costs one draw call.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Mesh, Vector2, type NodeMaterial } from 'three/webgpu';
import { Discard, abs, attribute, cameraProjectionMatrix, clamp, dot, float, max, min, mix, normalize, renderGroup, select, smoothstep, uniform, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Frame, Line, StylePack, XY } from '../../contracts';
import { columnOf, modelAt, pull, sceneUniforms, sight, styledMaterial, toClip, toClipAlong, warm, type F, type V3, type V4 } from '../../core/shader';
import { stretchesInside } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { Course, eyeOf, type Node } from './course';

/** Points shared out by quality: twice as many triangles. */
const POINTS = { low: 8_000, mid: 16_000, high: 24_000 };
/** Everything keeps its true width on the ground. What would be thinner than this on screen is drawn as a thread
 *  this wide, in CSS pixels, and grows fainter instead. */
const THREAD = 1.7;
/** Time to spend on new lines in a frame. */
const SLICE_MS = 0.7;
/** So many heights along from where the lines were picked, all are picked again within the frame. */
const JUMP = 4;
/** Length of a piece as a share of its distance. */
export const DETAIL = { low: 0.02, mid: 0.015, high: 0.012 };

export interface RibbonLook {
  /** How strongly a line still shows when its true width is far less than THREAD, by importance 1 to 5 with [0] unused. */
  faint: number[];
  /** How far off a line can be seen, in miles, by importance as above. */
  reach: number[];
  /** Width in CSS pixels below which it is drawn as a thread, if not as thin as a river's. */
  thread?: number;
  /** Miles from the eye over which lines of this type come in. Nearer, the ground itself shows them. */
  from?: { type: Line['type']; miles: readonly [number, number] };
  /** Colour and alpha at a point. Called inside the fragment shader. */
  shade(p: RibbonPoint): V4;
}
/** One pixel of a river or road. */
export interface RibbonPoint {
  at: V3; miles: F; normal: V3;
  /** Miles from the middle, half the width, from the source, and to the end. In the mouth of a river `left` is below 0:
   *  it goes from -1, where the tide begins, to 0, where the river is lost in the sea. */
  across: F; half: F; along: F; left: F;
  /** Half the width on screen and the screen's own pixel size, in device pixels; and device pixels to a mile here. */
  halfPx: F; pixel: F; mile: F;
}

export class Ribbons {
  readonly courses: Course[];
  private readonly mesh = new Mesh<BufferGeometry, NodeMaterial>();
  private readonly view = uniform(new Vector2(1, 1)).setGroup(renderGroup);
  private readonly scale = uniform(1).setGroup(renderGroup);
  private anchor: XY = [0, 0];
  private capacity = 0;
  private coarser = 1;
  /** Where the eye was for the lines on screen. */
  private last = { x: Infinity, y: 0, height: 1 };
  private wait = 0;
  /** New lines, worked out a little each frame. The old ones stay on screen until they are done. */
  private draft: Generator<void, void> | null = null;
  private readonly stale: Parameters<Course['forget']>[] = [];
  private readonly unwatch: (() => void)[] = [];

  constructor(private readonly ctx: Ctx, types: Line['type'][], private readonly look: (s: StylePack) => RibbonLook, order: number) {
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    this.courses = ctx.world.lines.filter((l) => types.includes(l.type) && l.points.length > 1)
      .sort((a, b) => b.importance - a.importance) // the greatest are drawn last, on top
      .map((l) => new Course(l, lap, ctx.terrain));
    // A landmark with its own ground draws its own streets and water too.
    const pads = [...padsOf(ctx.world).values()];
    for (const c of this.courses) c.cuts.push(...stretchesInside(pads, c.length, (s) => c.place(s)));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.restyle(ctx.style);
    ctx.scene.add(this.mesh);
    this.unwatch.push(
      ctx.terrain.onRefine((...box) => { if (this.courses.length) this.stale.push(box); }),
      ctx.bus.on('quality', () => { this.coarser = 1; this.last.x = Infinity; }),
    );
  }

  restyle(style: StylePack) {
    const look = this.look(style);
    this.mesh.material?.dispose?.();
    const at = attribute<'vec4'>('aAt', 'vec4');     // x, height, z, miles along
    const side = attribute<'vec4'>('aSide', 'vec4'); // sideways x, z; half width in miles, below 0 for the right-hand edge; RibbonPoint.left
    const form = attribute<'vec4'>('aLook', 'vec4'); // slope x, slope z, how faint it may grow, reach
    const { uExaggeration } = sceneUniforms, view = this.view, flat = modelAt(vec3(at.x, 0, at.z)), p = vec3(flat.x, at.y.mul(uExaggeration), flat.z);
    const mid = toClip(p), halfWidth = abs(side.z), edge = select(side.z.lessThan(0), -1, 1), out = vec3(side.x, 0, side.y);
    // Pixels a mile of width adds to the line's thickness on screen. That is less than its sideways length
    // when the line runs away at an angle. The ground never counts as flatter to the eye than one in twenty.
    const w = max(mid.w, 1e-4), up = columnOf(cameraProjectionMatrix, 1).y, perMile = up.mul(view.y).mul(0.5).div(w);
    const a = toClipAlong(p, out), b = toClipAlong(p, vec3(out.z, 0, out.x.negate()));
    const across = a.xy.sub(mid.xy.div(w).mul(a.w)).mul(view), ahead = normalize(b.xy.sub(mid.xy.div(w).mul(b.w)).mul(view).add(1e-6));
    const px = clamp(abs(across.x.mul(ahead.y).sub(across.y.mul(ahead.x))).div(w).mul(0.5), perMile.mul(0.05), perMile);
    const thread = this.scale.mul((look.thread ?? THREAD) / 2), halfPx = max(halfWidth.mul(px), thread), wide = halfPx.add(1).div(px);
    // Tilt with the ground over the true width only: the slope says nothing about ground further out.
    // The drawn ground strays from the true height by a little on screen, so stand clear of it by as much:
    // up, for ground seen edge-on, and towards the eye, for ground seen face-on.
    const tilt = dot(side.xy, form.xy).mul(uExaggeration).mul(min(wide, halfWidth.mul(1.5))).mul(edge);
    // By its own distance, not the middle's: a mile out from the middle of a river that would drown the boats at the bank.
    // Behind the eye that is below 0, so that the surface stays flat on the way there.
    const own = mid.w.add(a.w.mul(wide).mul(edge));
    const scene = p.add(out.mul(wide).mul(edge)).add(vec3(0, tilt.add(own.mul(0.003)), 0));
    const vStrength = varying(mix(form.z, 1, clamp(halfWidth.mul(px).div(thread), 0, 1)));
    const vScene = varying(scene), vAlong = varying(at.w), vLeft = varying(side.w), vReach = varying(abs(form.w)), vLaid = varying(select(form.w.lessThan(0), 1, 0) as F), vNormal = varying(vec3(form.x.negate().mul(uExaggeration), 1, form.y.negate().mul(uExaggeration)));
    const vEdge = varying(vec4(edge.mul(halfPx.add(1)), halfPx, edge.mul(wide), halfPx.div(px)));
    this.mesh.material = styledMaterial({
      transparent: true, depthWrite: false, doubleSided: true,
      clip: toClip(scene).add(pull(0.012)),
      color: () => {
        const { miles, dir } = sight(scene), mile = up.mul(view.y).mul(0.5).div(miles);
        const c = look.shade({ at: vScene, miles, normal: normalize(vNormal), across: vEdge.z, half: vEdge.w, along: vAlong, left: vLeft, halfPx: vEdge.y, pixel: this.scale, mile }).toVar();
        const alpha = clamp(vEdge.y.add(0.5).sub(abs(vEdge.x)), 0, 1).mul(float(1).sub(smoothstep(0.6, 1, miles.div(vReach)))).mul(c.a).mul(vStrength).toVar();
        if (look.from) alpha.mulAssign(mix(1, smoothstep(...look.from.miles, miles), vLaid));
        Discard(alpha.lessThan(0.004));
        return vec4(style.shade.haze(c.rgb, miles, dir), alpha);
      },
    });
    this.faint = look.faint;
    this.reach = look.reach;
    this.near = look.from?.type;
    this.last.x = Infinity;
    if (this.capacity) this.heat();
  }
  /** Ahead of the first line in view: the map may open where there is none. */
  private heat() {
    const { material } = this.mesh;
    void warm(this.mesh, this.ctx, () => !!this.mesh.parent && this.mesh.material === material);
  }
  private faint: number[] = [];
  private reach: number[] = [];
  private near?: Line['type'];

  update(f: Frame) {
    const { ctx, last } = this;
    if (!this.courses.length) return;
    ctx.renderer.getDrawingBufferSize(this.view.value);
    this.scale.value = ctx.renderer.getPixelRatio();
    this.wait -= f.dt;
    const eye = eyeOf(ctx.space, ctx.camera.position, ctx.terrain);
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    let dx = eye.pos[0] - last.x;
    dx -= Math.round(dx / lap) * lap;
    const moved = Math.hypot(dx, eye.pos[1] - last.y, eye.height - last.height) / last.height;
    // After a jump there is nothing worth keeping on screen. Low and fast flight is none: a few heights along, the old lines are still good.
    const jumped = !(Math.hypot(dx, eye.pos[1] - last.y) < JUMP * last.height && Math.abs(eye.height - last.height) < 0.6 * last.height);
    if (jumped || this.capacity !== POINTS[ctx.quality.tier]) {
      this.draft = this.rebuild(eye);
      while (!this.draft.next().done);
      this.draft = null;
    } else if (!this.draft && (moved > 0.12 || (this.stale.length && this.wait <= 0))) this.draft = this.rebuild(eye);
    for (const until = performance.now() + SLICE_MS; this.draft && performance.now() < until;) if (this.draft.next().done) this.draft = null;
    ctx.space.toScene(this.anchor, 0, this.mesh.position);
  }

  private *rebuild(eye: ReturnType<typeof eyeOf>): Generator<void, void> {
    this.wait = 0.3;
    while (this.stale.length) { // one at a time: what is left stays listed if this draft is given up
      const box = this.stale.shift()!;
      for (const c of this.courses) c.forget(...box);
      yield;
    }
    const { quality, world } = this.ctx, limit = POINTS[quality.tier], lap = world.meta.xMax - world.meta.xMin;
    const far = (this.ctx.camera as Ctx['camera'] & { far: number }).far;
    if (this.capacity !== limit) this.allocate(limit);
    const g = this.mesh.geometry, at = g.getAttribute('aAt'), side = g.getAttribute('aSide'), look = g.getAttribute('aLook');
    const A = at.array as Float32Array, S = side.array as Float32Array, L = look.array as Float32Array;
    const index = g.index!, I = index.array as Uint32Array;
    let n = 0, k = 0;
    this.coarser = Math.max(1, this.coarser * 0.85);
    for (let tries = 0; tries < 12; tries++, this.coarser *= 1.4) {
      n = k = 0;
      for (const c of this.courses) {
        const reach = this.reach[c.importance], faint = this.faint[c.importance], mouth = c.mouth;
        let shift = 0;
        c.walk(eye, DETAIL[quality.tier] * this.coarser, Math.min(reach, far), (p: Node, starts) => {
          if (n >= limit) { n++; return; }
          // A line long enough to reach the far side of the world breaks there and carries on round the other way.
          if (Math.abs(p.x - shift) > lap / 2) starts = true;
          if (starts) shift = eye.pos[0] + Math.round((p.x - eye.pos[0]) / lap) * lap;
          for (const s of [0, 1]) {
            const o = (n * 2 + s) * 4;
            A[o] = p.x - shift; A[o + 1] = p.h; A[o + 2] = eye.pos[1] - p.y; A[o + 3] = p.along;
            S[o] = p.nx; S[o + 1] = -p.ny; S[o + 2] = (s ? -1 : 1) * Math.max(1e-6, p.halfWidth); S[o + 3] = mouth ? -Math.min(1, (c.length - p.along) / mouth) : c.length - p.along;
            L[o] = p.gx; L[o + 1] = -p.gy; L[o + 2] = faint; L[o + 3] = c.type === this.near ? -reach : reach;
          }
          if (!starts) {
            const v = n * 2;
            I[k++] = v - 2; I[k++] = v - 1; I[k++] = v; I[k++] = v; I[k++] = v - 1; I[k++] = v + 1;
          }
          n++;
        });
        yield;
      }
      if (n <= limit) break;
    }
    this.anchor = eye.pos;
    Object.assign(this.last, { x: eye.pos[0], y: eye.pos[1], height: eye.height });
    g.setDrawRange(0, k);
    for (const b of [at, side, look] as Float32BufferAttribute[]) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, Math.min(n, limit) * 8);
      b.needsUpdate = true;
    }
    index.clearUpdateRanges();
    index.addUpdateRange(0, k);
    index.needsUpdate = true;
    this.mesh.visible = k > 0;
  }

  private allocate(points: number) {
    this.capacity = points;
    this.mesh.geometry.dispose();
    const g = new BufferGeometry();
    for (const name of ['aAt', 'aSide', 'aLook']) {
      const a = new Float32BufferAttribute(new Float32Array(points * 8), 4);
      g.setAttribute(name, a);
    }
    g.setIndex(new BufferAttribute(new Uint32Array(points * 6), 1));
    this.mesh.geometry = g;
    this.heat();
  }

  dispose() {
    for (const off of this.unwatch) off();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
