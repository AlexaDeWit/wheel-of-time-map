// The Green Man's garden, as far as the Blight has to do with it: where nothing of the Blight grows, where the air is clean, and the
// butterflies. Yellow and red ones are all over the garden while the Green Man lives, and on its last morning there are none (EotW 49, 50
// and 53). How many there are, how large, and that they sleep at night is ours.
//
// Each has a home in a square that goes along with whoever looks, so that a few are always near by. Far from the eye they have no size.
import { BufferAttribute, BufferGeometry, Matrix4, Vector3, type Material } from 'three/webgpu';
import { abs, cos, float, fract, renderGroup, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import { Color } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type Frame, type Placing, type StylePack } from '../../contracts';
import { alive, GARDEN, overrun } from '../../core/reshape/eye-of-the-world';
import { Instances, instance, sceneUniforms, warm, type F, type V3 } from '../../core/shader';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';

export const MOST = 130;
/** Feet: half the square that they live in, and how near they have their full size. */
export const ROOM = 78, NEAR = 46;
const BIG = 0.5, TAU = Math.PI * 2; // feet from the body to the tip of a wing

const now = () => stateOf('green-mans-garden', story.now);
const living = (s = now()) => s === 'as-drawn' || s === 'oak' || s === 'shedding';
/** Its place among the numbers from -ROOM to ROOM, as near to `eye` as it gets. */
export const homeBy = (own: number, eye: number) => own + Math.round((eye - own) / (2 * ROOM)) * 2 * ROOM;

/** Two wings that meet along a body, flat on the ground, and wide enough at the tip to be seen from the side. */
function wings(): BufferGeometry {
  const half: [number, number][] = [[0, 0.5], [0.75, 0.95], [1, 0.45], [0.55, 0], [0.8, -0.55], [0.35, -0.8], [0, -0.35]], pos: number[] = [];
  for (const s of [-1, 1]) for (let i = 1; i < half.length - 1; i++) { const t = [half[0], half[i], half[i + 1]].map(([x, z]) => [x * s, 0, -z]); for (const turn of [t, [...t].reverse()]) for (const p of turn) pos.push(...p); }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

export interface Garden {
  /** May a plant of the Blight grow at this point, in miles? */
  overrun(x: number, y: number): boolean;
  /** How clean the air is here, 0 to 1. */
  clean(x: number, y: number): number;
  update(f: Frame, night: number): void; restyle(style: StylePack): void; dispose(): void;
}
/** Null where the world has no such place. */
export function makeGarden(ctx: Ctx): Garden | null {
  const place = ctx.world.places.find((p) => p.id === 'eye-of-the-world');
  if (!place) return null;
  const [mx, my] = ctx.world.meta.relief?.cities?.[place.id] ?? place.pos, lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  const feet = (x: number, y: number): [number, number] => { const dx = x - mx; return [(dx - Math.round(dx / lap) * lap) * MILE, (my - y) * MILE]; };
  /** From the eye to the middle of the garden, and how much of a butterfly there is. */
  const uMiddle = uniform(new Vector3()).setGroup(renderGroup), uMuch = uniform(0).setGroup(renderGroup), uYellow = uniform(new Vector3()), uRed = uniform(new Vector3()), made = new Color();
  const flutter: Placing = (p) => {
    const { at, axes: [own] } = instance(), t = sceneUniforms.uTime, r = (k: number): F => fract(own.y.mul(k * 7.13 + 3.1).add(own.z.mul(k * 1.7))) as F;
    // It wanders round its home and rests on a flower now and then.
    const rest = smoothstep(0.62, 0.72, fract(t.div(r(1).mul(14).add(11)).add(r(2)))).mul(smoothstep(1, 0.93, fract(t.div(r(1).mul(14).add(11)).add(r(2))))).toVar() as F, go = (k: number): F => t.mul(r(k).mul(0.5).add(0.35)).add(r(k + 1).mul(TAU)) as F;
    const a = go(3).toVar(), b = go(5).toVar(), off = vec3(sin(a).mul(6).add(sin(a.mul(2.7)).mul(1.8)), sin(b.mul(1.6)).mul(1.4).add(sin(t.mul(4.1).add(r(7).mul(TAU))).mul(0.25)).add(r(8).mul(4)).add(3).mul(float(1).sub(rest)).add(1.35), cos(b).mul(6).add(sin(b.mul(2.3)).mul(1.6)));
    const way = a.mul(1.3).add(r(9).mul(TAU)), c = cos(way).toVar(), s = sin(way).toVar(), beat = abs(sin(t.mul(r(4).mul(5).add(10)).mul(float(1).sub(rest.mul(0.9))).add(r(6).mul(TAU)))).mul(1.25).add(0.1).toVar() as F;
    const eye = uMiddle.add(at.add(off).div(MILE)).toVar() as unknown as V3, far = smoothstep(ROOM / MILE, NEAR / MILE, eye.length());
    const k = far.mul(smoothstep(2.5 / MILE, 7 / MILE, eye.length())).mul(uMuch).mul(r(10).mul(0.45).add(0.75)).mul(BIG / MILE).toVar() as F;
    const q = vec3(p.x.mul(cos(beat)), abs(p.x).mul(sin(beat)), p.z), axes: [V3, V3, V3] = [vec3(c, 0, s).mul(k), vec3(0, k, 0), vec3(s.negate(), 0, c).mul(k)];
    return { fromEye: eye.add(axes[0].mul(q.x)).add(axes[1].mul(q.y)).add(axes[2].mul(q.z)) as V3, axes, size: vec3(1), seed: r(11), tint: (uYellow as any).mul(float(1).sub(own.x)).add((uRed as any).mul(own.x)) as V3 };
  };
  const mesh = new Instances(wings(), undefined as never, MOST), homes = Array.from({ length: MOST }, (_, i) => ({ x: ((i * 0.7549) % 1) * 2 * ROOM, z: ((i * 0.5698) % 1) * 2 * ROOM, atX: NaN, atZ: NaN })), m = new Matrix4(), at = new Vector3();
  let material: Material | undefined, ready = false, much = 0, asked = 0;
  function restyle(style: StylePack) {
    material?.dispose(); ready = false;
    made.set(style.dyes.gold); uYellow.value.set(made.r, made.g, made.b); made.set(style.dyes.red); uRed.value.set(made.r, made.g, made.b);
    const mine = (mesh.material = material = style.material('leaf', { place: flutter, tint: `#${new Color(1, 1, 1).getHexString()}` }));
    void warm(mesh, ctx, () => material === mine).then(() => { if (material === mine) ready = true; });
  }
  restyle(ctx.style);
  mesh.visible = false;
  ctx.scene.add(mesh);
  return {
    restyle,
    overrun: (x, y) => { const [e, s] = feet(x, y); return Math.hypot(e, s) > GARDEN * 1.3 || overrun(e, s, now()); },
    clean: (x, y) => { const [e, s] = feet(x, y), t = Math.min(1, Math.max(0, (Math.hypot(e, s) - 1900) / 1500)); return living() ? 1 - t * t * (3 - 2 * t) : 0; },
    update({ dt, time }, night) {
      const [e, s] = feet(...ctx.flight.pos), high = ctx.camera.position.y * MILE - ctx.terrain.elevFt(ctx.flight.pos), near = Math.hypot(e, s) < GARDEN + 200 && high < ROOM;
      const there = near && living() ? 1 - night : 0;
      much += Math.max(-dt, Math.min(dt, there - much));
      uMuch.value = much;
      if (!ready || much < 0.01 || !near) { mesh.visible = false; return; }
      // Those that were left behind get a new home on the other side, while they have no size.
      if (time > asked || !mesh.visible) {
        asked = time + 0.2;
        let moved = 0;
        for (const [i, h] of homes.entries()) {
          const x = homeBy(h.x, e), z = homeBy(h.z, s);
          if (x === h.atX && z === h.atZ) continue;
          h.atX = x; h.atZ = z; moved++;
          const ft = ctx.terrain.elevFt([mx + x / MILE, my - z / MILE]), fine = alive(x, z, 'as-drawn') > 0.9;
          // The first axis isn't a direction here: red or yellow, and two numbers of its own.
          m.set(i % 5 < 2 ? 1 : 0, 0, 0, x, (i * 0.618) % 1, 1, 0, fine ? ft : -1e5, (i * 0.414) % 1, 0, 1, z, 0, 0, 0, 1);
          mesh.setMatrixAt(i, m);
        }
        mesh.show(MOST, moved > 0);
      }
      ctx.space.toScene([mx, my], 0, at);
      uMiddle.value.copy(at.sub(ctx.camera.position));
    },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material?.dispose(); },
  };
}
