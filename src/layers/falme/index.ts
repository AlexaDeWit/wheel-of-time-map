// The day the Seanchan lose Falme, above the roofs: lightning over the town, and two giants who fight in the sky. The flying beasts
// belong to layers/raken, the smoke of the ships to layers/sky, the fog to layers/fog, and what the day does to streets and harbour
// to the settlements. When each comes is in src/story/changes.ts.
//
// From The Great Hunt: lightning falls among the houses (ch. 46), and the sky shows everybody the fight between a man with a sword and one with a staff (ch. 47 and 49). How tall the two look, where they stand, and where each bolt falls is ours.
import { Mesh, Vector3, type BufferGeometry, type Material } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type Layer, type StylePack, type XY } from '../../contracts';
import { warm } from '../../core/shader';
import type { Crowd, Person } from '../../people/crowd';
import { MOMENTS } from '../../people/rig';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import { bolt, dice, type Bolt } from '../blight/storm';
import { BLOW, rowOf, sinceMet } from './duel';

/** How tall the two are, how far apart they stand, how high over the town's foot, and how far inland of its middle, in feet. */
const TALL = 2700, APART = 0.98 * TALL, FOOT = 330, INLAND = 2600;
/** Seconds in which they rise out of the fog, and in which they go once round each other. */
const RISE = 7, ROUND = 240;
/** Miles from which the day can be seen at all. */
const SEEN = 90;
/** Seconds between two bolts, how long one shows, how high it begins in feet, and how far from the middle of the town it may fall. */
const EVERY = 3.6, LAST = 0.65, CLOUDS = 5200, AREA = 2600;
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

interface Flash { mesh: Mesh<BufferGeometry, Material>; ready: boolean }
let ctx: Ctx, at: XY | null = null, foot = 0, shapes: Bolt[] = [], sky: Flash[] = [], giants: { crowd: Crowd; two: [Person, Person] } | null = null, risen = 0, asked = false, gone = true;
const spot = { x: 0, y: 0, z: 0 }, middle = new Vector3();

/** Everything that is only made once somebody comes near on such a day. */
async function make(style: StylePack) {
  const mine = ctx, [{ Crowd, clothOf }, figures] = await Promise.all([import('../../people/crowd'), import('./figures')]);
  const cloth = await clothOf(style.id), here = () => !gone && ctx === mine && ctx.style === style;
  if (!here()) return;
  const two = (['sword', 'staff'] as const).map((who) => figures.model(who)), crowd = new Crowd(ctx, style, cloth, figures.bones());
  await Promise.all(two.map((m) => crowd.model(m)));
  if (!here()) { crowd.dispose(); return; }
  giants = { crowd, two: (['sword', 'staff'] as const).map((who, i) => crowd.add(plain(two[i].id, TALL, figures.DYED[who]))) as [Person, Person] };
}
/** Somebody of this shape and height, who is put in place every frame. */
const plain = (model: string, tall: number, dyes: Person['dyes']): Person => ({ model, x: 0, y: 0, z: 0, yaw: 0, tall, girth: 1, move: 0, beat: 0, pace: 0, dyes, seed: 0.3, here: 0 });
function drop() { giants?.crowd.dispose(); giants = null; asked = false; }

/** One bolt, from `from` down or across to where the mesh is put. Its width is a share of its length, and `light` thins it away. */
function strike(f: Flash, n: number, light: number, wide: number, place: (m: Mesh) => void) {
  f.mesh.visible = f.ready && light > 0;
  if (!f.mesh.visible) return;
  const { shape, path, off } = shapes[Math.floor(dice(n, 6) * shapes.length)], a = shape.attributes.position, to = a.array as Float32Array;
  f.mesh.geometry = shape;
  for (let i = 0; i < to.length; i++) to[i] = path[i] + off[i] * light * wide;
  a.needsUpdate = true;
  place(f.mesh);
}

const falme: Layer = {
  name: 'falme',
  init(c) {
    ctx = c; gone = false;
    const place = c.world.places.find((p) => p.id === 'falme');
    at = (place?.pos as XY | undefined) ?? null;
    if (!at) return;
    shapes = [3, 4, 5, 6].map((i) => bolt(i));
    sky = [0, 1].map(() => { const mesh = new Mesh<BufferGeometry, Material>(shapes[0].shape); mesh.frustumCulled = false; mesh.visible = false; c.scene.add(mesh); return { mesh, ready: false }; });
    falme.restyle(c.style);
  },
  update({ dt, time }) {
    if (!at) return;
    const day = stateOf('falme-day', story.now);
    ctx.space.toScene(at, 0, spot);
    const { camera, style, space } = ctx, high = space.exaggeration, away = Math.hypot(spot.x - camera.position.x, spot.z - camera.position.z, camera.position.y), near = away < SEEN;
    risen = day === 'fog' ? Math.min(1, risen + dt / RISE) : Math.max(0, risen - dt / (RISE / 3));
    if (near && !asked && risen) { asked = true; const of = style; make(of).catch((e: unknown) => { console.warn(e); setTimeout(() => { if (ctx.style === of) asked = false; }, 5000); }); }
    if (!near) { for (const f of sky) f.mesh.visible = false; if (giants) for (const p of giants.two) p.here = 0; giants?.crowd.update(camera, 0); return; }
    if (!foot || Math.random() < 0.01) foot = Math.max(0, ctx.terrain.elevFt(at));

    // ---------- Lightning
    const stormy = day === 'battle' || day === 'fog', n = Math.floor(time / EVERY), t = time - (n + 0.5 * dice(n, 1)) * EVERY, light = stormy && t > 0 && t < LAST ? ease(0, 0.08, t) * (1 - ease(0.12, LAST, t)) ** 1.5 : 0;
    strike(sky[0], n, light, 0.32, (m) => {
      const a = dice(n, 4) * 6.28, r = AREA * Math.sqrt(dice(n, 5)), p: XY = [at![0] + (r * Math.cos(a)) / MILE, at![1] + (r * Math.sin(a)) / MILE], low = Math.max(0, ctx.terrain.elevFt(p));
      space.toScene(p, low - 20, m.position);
      const k = (CLOUDS - low) / MILE;
      m.rotation.set(0, dice(n, 7) * 6, 0); m.scale.set(k, k * high, k);
    });

    // ---------- The two in the sky
    let clash = 0;
    if (giants) {
      const { crowd, two } = giants, turn = 0.5 + (time / ROUND) * 2 * Math.PI, c = Math.cos(turn), s = Math.sin(turn), since = sinceMet(time), y = foot + FOOT;
      const mid: XY = [at[0] + INLAND / MILE, at[1] + 500 / MILE];
      space.toScene(mid, 0, crowd.at);
      two.forEach((p, i) => { const k = i ? 1 : -1; Object.assign(p, rowOf(i ? 'staff' : 'sword', time, MOMENTS), { x: (k * c * APART) / 2, z: (k * s * APART) / 2, y: (y - (1 - ease(0, 1, risen)) * TALL) * high, yaw: Math.atan2(-k * c, -k * s), here: risen ? 1 - ease(SEEN * 0.8, SEEN, away) : 0 }); });
      crowd.update(camera, 0);
      clash = risen === 1 && since < LAST ? ease(0, 0.05, since) * (1 - ease(0.1, LAST, since)) ** 1.5 : 0;
      const blow = Math.floor((time - since) / BLOW);
      middle.copy(crowd.at);
      strike(sky[1], blow, clash, 0.35, (m) => { m.position.copy(middle); m.position.y += ((y + TALL * 0.78) / MILE) * high; const k = (TALL * 0.42) / MILE; m.scale.set(k, k, k); m.rotation.set((dice(blow, 2) - 0.5) * 5, turn, (dice(blow, 3) - 0.5) * 5); });
    } else sky[1].mesh.visible = false;
    const flash = style.uniforms.uFlash?.value as Vector3 | undefined, glow = still?.matches ? 0 : 0.2 * Math.max(light, clash) * (1 - ease(4, 30, away));
    if (flash && glow) flash.addScalar(glow);

  },
  restyle(style) {
    drop();
    for (const f of sky) f.ready = false;
    if (!at) return;
    for (const f of sky) { const mine = (f.mesh.material = style.material('glow', { tint: style.blight.blue })); void warm(f.mesh, ctx, () => f.mesh.material === mine).then(() => { if (f.mesh.material === mine) f.ready = true; }); }
  },
  dispose() {
    gone = true; drop();
    for (const f of sky) f.mesh.removeFromParent();
    for (const { shape } of shapes) shape.dispose();
    sky = []; shapes = []; at = null; risen = 0; foot = 0;
  },
};
export default falme;
