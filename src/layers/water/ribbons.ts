// Draws every river, or every road, as one mesh. Points are picked again as the camera moves, so detail
// is spent where it shows and a whole continent of lines costs one draw call.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, Vector2, type IUniform, type ShaderMaterial } from 'three';
import type { Ctx, Frame, Line, StylePack, XY } from '../../contracts';
import { styledMaterial } from '../../core/shader';
import { stretchesInside } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { Course, eyeOf, type Node } from './course';

/** Points shared out by quality: twice as many triangles. */
const POINTS = { low: 8_000, mid: 16_000, high: 24_000 };
/** Length of a piece as a share of its distance. */
const DETAIL = { low: 0.02, mid: 0.015, high: 0.012 };

export interface RibbonLook {
  chunk: 'water' | 'terrain';
  uniforms: Record<string, IUniform>;
  /** Pixels across at the least, by importance 1 to 5 with [0] unused. CSS pixels. */
  minPixels: number[];
  /** How far off a line can be seen, in miles, by importance as above. */
  reach: number[];
  head: string;
  /** Fills `Surface s` past the basics and sets `vec4 c`. Has vAcross, vHalf (miles), vAlong, vLeft, vNormal. */
  shade: string;
}

const VERTEX = /* glsl */ `
attribute vec4 aAt;     // x, height, z, miles along
attribute vec4 aSide;   // sideways x, z; half width in miles, below 0 for the right-hand edge; miles left to the end
attribute vec4 aLook;   // slope x, slope z, least half width in pixels, reach
uniform vec2 uView; uniform float uPull;
varying vec3 vScene, vNormal;
varying vec4 vEdge;     // pixels across, half width in pixels, miles across, half width in miles
varying float vAlong, vLeft, vReach;
void main() {
  vec4 p = modelMatrix * vec4(aAt.x, 0.0, aAt.z, 1.0);
  p.y = aAt.y * uExaggeration;
  vec4 mid = projectionMatrix * viewMatrix * p;
  float hw = abs(aSide.z), side = aSide.z < 0.0 ? -1.0 : 1.0;
  vec3 out3 = vec3(aSide.x, 0.0, aSide.y);
  // Pixels a mile of width adds to the line's thickness on screen. That is less than its sideways length
  // when the line runs away at an angle. The ground never counts as flatter to the eye than one in twenty.
  float w = max(mid.w, 1e-4), perMile = projectionMatrix[1][1] * uView.y * 0.5 / w;
  vec4 a = projectionMatrix * viewMatrix * vec4(out3, 0.0), b = projectionMatrix * viewMatrix * vec4(out3.z, 0.0, -out3.x, 0.0);
  vec2 across = (a.xy - mid.xy / w * a.w) * uView, ahead = normalize((b.xy - mid.xy / w * b.w) * uView + 1e-6);
  float px = clamp(abs(across.x * ahead.y - across.y * ahead.x) / w * 0.5, perMile * 0.05, perMile);
  float halfPx = max(hw * px, aLook.z), wide = (halfPx + 1.0) / px;
  p.xyz += out3 * wide * side;
  // Tilt with the ground over the true width only: the slope says nothing about ground further out.
  p.y += dot(aSide.xy, aLook.xy) * uExaggeration * min(wide, hw * 1.5) * side;
  // The drawn ground strays from the true height by a little on screen, so stand clear of it by as much:
  // up, for ground seen edge-on, and towards the eye, for ground seen face-on.
  p.y += 0.003 * w;
  vScene = p.xyz; vAlong = aAt.w; vLeft = aSide.w; vReach = aLook.w;
  vNormal = vec3(-aLook.x * uExaggeration, 1.0, -aLook.y * uExaggeration);
  vEdge = vec4(side * (halfPx + 1.0), halfPx, side * wide, halfPx / px);
  gl_Position = projectionMatrix * viewMatrix * p;
  gl_Position.z += projectionMatrix[3][2] * uPull;
}`;

export class Ribbons {
  readonly courses: Course[];
  private readonly mesh = new Mesh<BufferGeometry, ShaderMaterial>();
  private readonly view = { value: new Vector2(1, 1) };
  private readonly scale = { value: 1 };
  private anchor: XY = [0, 0];
  private capacity = 0;
  private coarser = 1;
  private last = { x: Infinity, y: 0, height: 1, wait: 0 };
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
    this.mesh.material = styledMaterial({
      style, chunks: [look.chunk], transparent: true, depthWrite: false, vertex: VERTEX, doubleSided: true,
      uniforms: { ...look.uniforms, uView: this.view, uPixel: this.scale, uPull: { value: 0.012 } },
      fragment: {
        head: `varying vec3 vScene, vNormal; varying vec4 vEdge; varying float vAlong, vLeft, vReach; uniform vec2 uView; uniform float uPixel; uniform mat4 projectionMatrix;\n${look.head}`,
        main: /* glsl */ `
          vec3 toEye = vScene - cameraPosition;
          float vAcross = vEdge.z, vHalf = vEdge.w;
          Surface s;
          s.world = worldAt(vScene); s.normal = normalize(vNormal); s.elevFt = vScene.y / uExaggeration * 6000.0;
          s.slope = 0.0; s.trees = 0.0; s.guess = 0.0; s.viewMiles = length(toEye); s.biomeMix = 0.0;
          s.shore = min(0.0, abs(vAcross) - vHalf);
          float alpha = clamp(vEdge.y + 0.5 - abs(vEdge.x), 0.0, 1.0) * (1.0 - smoothstep(0.6, 1.0, s.viewMiles / vReach));
          vec4 c;
          ${look.shade}
          alpha *= c.a;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), alpha);`,
      },
    });
    this.minPixels = look.minPixels;
    this.reach = look.reach;
    this.last.x = Infinity;
  }
  private minPixels: number[] = [];
  private reach: number[] = [];

  update(f: Frame) {
    const { ctx, last } = this;
    if (!this.courses.length) return;
    ctx.renderer.getDrawingBufferSize(this.view.value);
    this.scale.value = ctx.renderer.getPixelRatio();
    last.wait -= f.dt;
    const eye = eyeOf(ctx.space, ctx.camera.position, ctx.terrain);
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    let dx = eye.pos[0] - last.x;
    dx -= Math.round(dx / lap) * lap;
    const moved = !(Math.hypot(dx, eye.pos[1] - last.y, eye.height - last.height) < 0.12 * last.height);
    if (moved || (this.stale.length && last.wait <= 0)) {
      this.rebuild(eye);
      Object.assign(last, { x: eye.pos[0], y: eye.pos[1], height: eye.height, wait: 0.3 });
    }
    ctx.space.toScene(this.anchor, 0, this.mesh.position);
  }

  private rebuild(eye: ReturnType<typeof eyeOf>) {
    for (const box of this.stale.splice(0)) for (const c of this.courses) c.forget(...box);
    const { quality, world } = this.ctx, limit = POINTS[quality.tier], lap = world.meta.xMax - world.meta.xMin;
    const far = (this.ctx.camera as Ctx['camera'] & { far: number }).far;
    this.anchor = eye.pos;
    if (this.capacity !== limit) this.allocate(limit);
    const g = this.mesh.geometry, at = g.getAttribute('aAt'), side = g.getAttribute('aSide'), look = g.getAttribute('aLook');
    const A = at.array as Float32Array, S = side.array as Float32Array, L = look.array as Float32Array;
    const index = g.index!, I = index.array as Uint32Array;
    let n = 0, k = 0;
    this.coarser = Math.max(1, this.coarser * 0.85);
    for (let tries = 0; tries < 12; tries++, this.coarser *= 1.4) {
      n = k = 0;
      for (const c of this.courses) {
        const reach = this.reach[c.importance], half = this.minPixels[c.importance] / 2 * this.scale.value;
        let shift = 0;
        c.walk(eye, DETAIL[quality.tier] * this.coarser, Math.min(reach, far), (p: Node, starts) => {
          if (n >= limit) { n++; return; }
          // A line long enough to reach the far side of the world breaks there and carries on round the other way.
          if (Math.abs(p.x - shift) > lap / 2) starts = true;
          if (starts) shift = eye.pos[0] + Math.round((p.x - eye.pos[0]) / lap) * lap;
          for (const s of [0, 1]) {
            const o = (n * 2 + s) * 4;
            A[o] = p.x - shift; A[o + 1] = p.h; A[o + 2] = eye.pos[1] - p.y; A[o + 3] = p.along;
            S[o] = p.nx; S[o + 1] = -p.ny; S[o + 2] = (s ? -1 : 1) * Math.max(1e-6, p.halfWidth); S[o + 3] = c.length - p.along;
            L[o] = p.gx; L[o + 1] = -p.gy; L[o + 2] = half; L[o + 3] = reach;
          }
          if (!starts) {
            const v = n * 2;
            I[k++] = v - 2; I[k++] = v - 1; I[k++] = v; I[k++] = v; I[k++] = v - 1; I[k++] = v + 1;
          }
          n++;
        });
      }
      if (n <= limit) break;
    }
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
      a.setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
    }
    g.setIndex(new BufferAttribute(new Uint32Array(points * 6), 1).setUsage(DynamicDrawUsage));
    this.mesh.geometry = g;
  }

  dispose() {
    for (const off of this.unwatch) off();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
