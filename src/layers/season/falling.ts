// Rain and snow in the air round the camera. Some thousands of stitches hang in three boxes, one inside the other, that lie still in
// the world: what leaves a box on one side comes in on the other, so flying through them costs nothing but two draw calls.
//
// Ours: how hard it falls and that it comes in showers. Where and when it falls is in story/seasons.ts.
import { BufferAttribute, BufferGeometry, Vector3, type Material } from 'three/webgpu';
import { attribute, cross, float, length, max, mix, mod, normalize, renderGroup, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import { FEET_PER_MILE as MILE, type Ctx, type Placing, type StylePack } from '../../contracts';
import { Instances, sceneUniforms, warm, type F, type V3 } from '../../core/shader';

/** Feet across each box. */
const BOXES = [44, 140, 430] as const;
const MOST = { low: 3000, mid: 7500, high: 15_000 } as const;
/** Feet a second, east, up and south, and the size of a stitch in feet: half its width, and half its length. */
const SORTS = {
  rain: { speed: [5, -27, 2], half: [0.007, 0.6], least: [0.0009, 0.014] },
  snow: { speed: [2.4, -4.2, 1.1], half: [0.05, 0.05], least: [0.0036, 0.0036] },
} as const;
/** How fast rain falls in a gale off the southern sea, which drives it inland. */
const GALE = [-9, -29, -24] as const;
type Sort = keyof typeof SORTS;

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How hard it falls, 0 to 1, so many seconds after it began: showers of a minute and a half or more, each of its own strength, with lulls between. */
export function shower(seconds: number): number {
  const lull = ease(95, 125, seconds % 170) * (1 - ease(150, 170, seconds % 170));
  return (1 - lull) * (0.8 + 0.2 * Math.cos(seconds / 31));
}
/** How much of it is round a camera so many miles above the ground and so many feet a second fast. It comes from clouds a mile up,
 *  and at speed one would see nothing but flicker. */
export const roundCamera = (up: number, speed: number) => (1 - ease(0.35, 1.1, up)) * (1 - ease(220, 1100, speed));

/** An even spread over the box, without a pattern that shows. */
const spread = (i: number, k: number) => { const v = (i + 0.5) * [0.8191725134, 0.6710436067, 0.5497004779, 0.7548776662][k]; return v - Math.floor(v); };

export interface Falling { update(dt: number, strength: number, snowy: number, up: number, gale: number): void; restyle(style: StylePack): void; dispose(): void }
export function makeFalling(ctx: Ctx): Falling {
  const quad = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
    .setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  quad.setIndex([0, 2, 1, 0, 3, 2]);
  const most = MOST[ctx.quality.tier], eye = new Vector3(), last = new Vector3(NaN);
  let speed = 0;

  const make = (sort: Sort) => {
    const { speed: fall, half, least } = SORTS[sort], way = new Vector3(...fall), calm = way.clone(), driven = new Vector3(...GALE), along = uniform(way.clone().normalize()).setGroup(renderGroup);
    /** Where the eye is in each box, and how far the stitches have fallen, taken together and kept small here, where numbers are exact. */
    const shifts = BOXES.map(() => uniform(new Vector3()).setGroup(renderGroup)), fallen = new Vector3();
    const place: Placing = (p) => {
      const own = attribute<'vec4'>('aOwn', 'vec4'), box = attribute<'vec2'>('aBox', 'vec2'), wide = box.x;
      const shift = mix(mix(shifts[0], shifts[1], box.y.clamp(0, 1)), shifts[2], box.y.sub(1).clamp(0, 1)) as unknown as V3;
      const t = sceneUniforms.uTime, turn = own.w.mul(40);
      const sway = sort === 'snow' ? vec3(sin(t.mul(0.9).add(turn)), float(0), sin(t.mul(0.7).add(turn.mul(1.7)))).mul(0.7) : vec3(0);
      const at = mod(own.xyz.mul(wide).sub(shift), wide).sub(wide.mul(0.5)).add(sway).toVar() as V3, far = length(at).toVar() as F;
      // They shrink to nothing at the sides of their box, and close before the eye.
      const shown = smoothstep(0.34, 0.5, far.div(wide)).oneMinus().mul(smoothstep(1.5, 4, far));
      const to = at.div(max(far, 0.01)), up = sort === 'rain' ? (along as unknown as V3).negate() : normalize(vec3(sin(turn), 1.2, sin(turn.mul(1.3)))), side = normalize(cross(up, to)) as V3;
      const big = own.w.mul(0.7).add(0.65).mul(shown), w = max(float(half[0]), far.mul(least[0])).mul(big), h = max(float(half[1]), far.mul(least[1])).mul(big);
      const over = sort === 'rain' ? up : cross(to, side) as V3;
      return { fromEye: at.add(side.mul(p.x).mul(w)).add(over.mul(p.y).mul(h)).div(MILE) as V3, axes: [vec3(1, 0, 0), vec3(0, 1, 0), vec3(0, 0, 1)], seed: own.w };
    };
    const mesh = new Instances(quad, undefined as never, most, { aOwn: 4, aBox: 2 });
    for (let i = 0; i < most; i++) { for (let k = 0; k < 4; k++) mesh.extra.aOwn[i * 4 + k] = spread(i, k); mesh.extra.aBox[i * 2] = BOXES[i % 3]; mesh.extra.aBox[i * 2 + 1] = i % 3; }
    mesh.show(most); mesh.visible = false;
    mesh.renderOrder = 1;
    let sent = false, material: Material | undefined, ready = false;
    return {
      mesh,
      restyle(style: StylePack) {
        const dye = style.weather?.[sort];
        material?.dispose(); material = undefined; ready = false; mesh.visible = false;
        if (!dye) return;
        const mine = (material = mesh.material = style.material('sail', { tint: dye, place }));
        void warm(mesh, ctx, () => material === mine).then(() => { ready = material === mine; });
      },
      update(dt: number, much: number, gale: number) {
        along.value.copy(way.lerpVectors(calm, driven, gale)).normalize();
        fallen.addScaledVector(way, dt);
        // Whole laps of every box fall out, so this stays small however long it rains.
        BOXES.forEach((b, i) => shifts[i].value.set(...(['x', 'y', 'z'] as const).map((k) => { const v = eye[k] - fallen[k]; return v - Math.floor(v / b) * b; }) as [number, number, number]));
        const n = ready ? Math.round(most * much) : 0;
        if (n) { mesh.show(n, !sent); sent = true; } else mesh.visible = false;
      },
      dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); material?.dispose(); material = undefined; },
    };
  };
  const rain = make('rain'), snow = make('snow'), both = [rain, snow];
  const restyle = (style: StylePack) => { for (const s of both) s.restyle(style); };
  ctx.scene.add(rain.mesh, snow.mesh);
  restyle(ctx.style);
  return {
    restyle,
    update(dt, strength, snowy, up, gale) {
      const { origin } = ctx.space, c = ctx.camera.position;
      eye.set((origin[0] + c.x) * MILE, c.y * MILE, (c.z - origin[1]) * MILE);
      const now = Number.isNaN(last.x) || !dt ? 0 : eye.distanceTo(last) / dt;
      speed += (now - speed) * Math.min(1, dt * 4);
      last.copy(eye);
      const much = strength * roundCamera(up, speed);
      rain.update(dt, much * (1 - snowy), gale); snow.update(dt, much * snowy, 0);
    },
    dispose() { for (const s of both) s.dispose(); quad.dispose(); },
  };
}
