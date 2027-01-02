// The signals of the Borderlands: mirrors that flash by day from hill to hill, and fires that do so by night. The towers
// belong to the settlements layer (signal-places.ts), and relay.ts says when each one speaks.
//
// From the books: a steel mirror flashes warnings, and a fire burns in the iron cup above it when the sun doesn't shine (EotW 48).
// Heeth Tower speaks east, west and south (ToM prologue). That a small watch fire burns in every cup all night is ours.
import { BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector2, Vector3, type Material } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type Layer } from '../../contracts';
import { Instances, warm } from '../../core/shader';
import { standingFt } from '../../core/ground';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import { at as dateAt } from '../../story/when';
import { LINES, type Post } from '../settlements/signal-places';
import { ease, lampAt, nightNow } from '../traffic/light';
import { flashAt, QUIET, standingRuns, WAR } from './relay';

/** Miles at which the last of a light is gone, and a share of the picture's height that it is never smaller than before. */
const FAR = 42, DOT = 0.0052;
/** Feet above the ground of the mirror's middle and the fire, as src/kits/borderland/signal-tower.ts builds them. */
const MIRROR = 68, CUP = 79;
/** Fortresses that the books or the map give works of their own: feet north of the place, and how high the mirror and the fire are. */
const OWN: Record<string, readonly [north: number, mirror: number, cup: number]> = { 'heeth-tower': [22, 118, 130], 'blight-border-towers': [0, 112, 122] };
/** Feet across a flash close by, and how high a signal fire is and a watch fire. */
const GLINT = 11, FIRE = 6.5, WATCH = 0.5;

/** A star of light with four long points, which looks at +z. */
function glint(): BufferGeometry {
  const at: number[] = [], n = 8;
  for (let i = 0; i < n; i++) {
    const p = (k: number) => { const a = (k / n) * Math.PI * 2, r = k % 2 ? 0.13 : k % 4 ? 0.34 : 0.5; return [r * Math.cos(a), r * Math.sin(a), 0]; };
    at.push(0, 0, 0.02, ...p(i), ...p((i + 1) % n));
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.computeVertexNormals(); return g;
}
/** Five tongues of fire, one foot high in all, standing on y = 0. */
export function flame(): BufferGeometry {
  const at: number[] = [], tongue = (x: number, z: number, r: number, h: number, lean: number) => {
    const ring = (y: number, w: number, k: number, by: number) => { const a = (k / 5) * Math.PI * 2; return [x + x * by + w * Math.cos(a), y, z + z * by - w * Math.sin(a)]; };
    for (let k = 0; k < 5; k++) {
      const a = ring(0, r * 0.6, k, 0), b = ring(0, r * 0.6, k + 1, 0), c = ring(h * 0.35, r, k, lean * 0.4), d = ring(h * 0.35, r, k + 1, lean * 0.4), top = [x * (1 + lean), h, z * (1 + lean)];
      at.push(...a, ...b, ...d, ...a, ...d, ...c, ...c, ...d, ...top);
    }
  };
  tongue(0, 0, 0.2, 1, 0);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; tongue(0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.13, 0.52 + 0.13 * ((i * 3) % 4) / 3, 0.5); }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.computeVertexNormals(); return g;
}

/** Posts that hear each other. `trunk`: on the line along the Blight. A fortress where another line begins is drawn with that one alone. */
interface Run { posts: Post[]; trunk: boolean }
let ctx: Ctx, stars: Instances, fires: Instances, runs: Run[] = [], every = QUIET, dull = false, stop = () => {}, ready = false;
const feet = new Map<string, { ft: number; asked: number }>(), still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const size = new Vector2(), at = new Vector3(), big = new Vector3(), one = new Matrix4(), turn = new Quaternion(), upright = new Quaternion();

/** Which towers stand, how much they have to say, and whether there is sun enough for a mirror: under the clouds of the last spring they burn lamps and fires by day too. */
function read() {
  const sky = stateOf('failed-spring', story.now);
  runs = LINES.flatMap((l, i) => standingRuns(l, story.now).map((posts) => ({ posts, trunk: !i })));
  every = story.now >= dateAt('ToM', 27) ? WAR : QUIET;
  dull = sky !== 'gone' && sky !== 'clear';
}
/** Feet above the sea of the ground there. The ground gets finer as one comes near, so it is asked again now and then. */
function groundAt(p: Post, far: number, time: number): number {
  let g = feet.get(p.id);
  if (!g) feet.set(p.id, (g = { ft: 0, asked: -Infinity }));
  if (time - g.asked > (far < 3 ? 0.5 : 8)) { g.asked = time; g.ft = standingFt(ctx.terrain, p.pos); }
  return g.ft;
}

const signals: Layer = {
  name: 'signals',
  init(c) {
    ctx = c;
    const most = LINES.reduce((n, l) => n + l.posts.length, 0), glow = c.style.material('glow', { place: lampAt });
    stars = new Instances(glint(), glow, most, { aOwn: 4 }); fires = new Instances(flame(), glow, most, { aOwn: 4 });
    c.scene.add(stars, fires);
    signals.restyle(c.style);
    read(); stop = story.on((_, settled) => { if (settled) read(); });
  },
  update({ time, altitudeMiles }) {
    let a = 0, b = 0;
    if (ready && altitudeMiles < FAR) {
      const { camera, renderer, space, style, world: { meta } } = ctx, eye = camera.position, pixels = (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y) / 2;
      const [ex, ey] = space.toWorld(eye.x, eye.z), lap = meta.xMax - meta.xMin, night = nightNow(style), least = (Math.max(3, DOT * size.y) * MILE) / pixels;
      turn.copy(camera.quaternion);
      for (const { posts, trunk } of runs) posts.forEach((p, i) => {
        const own = p.named && trunk ? OWN[p.named] : undefined;
        if (p.named && !own) return; // a town, which only reads what the last tower says
        const dx = p.pos[0] - ex, off = dx - Math.round(dx / lap) * lap;
        if (Math.hypot(off, p.pos[1] - ey) > FAR) return;
        const says = flashAt(i, posts.length, time, every, still?.matches), sun = dull ? 0 : 1 - night, [north, mirror, cup] = own ?? [0, MIRROR, CUP];
        const ground = groundAt(p, Math.hypot(off, p.pos[1] - ey), time);
        if (!ground) return;
        const put = (up: number) => { space.toScene([p.pos[0], p.pos[1] + north / MILE], ground + up, at); at.sub(eye); return at.length(); };
        if (sun > 0.02 && says > 0.02) {
          const far = put(mirror), k = (Math.max(GLINT, least * 4 * far) * says * sun * ease((FAR - far) / 12)) / MILE;
          at.multiplyScalar(Math.max(0, 1 - 4 / MILE / Math.max(far, 1e-4))); // in front of the steel
          at.y += Math.max(0, k * 0.5 - mirror / MILE); // from miles away it is larger than the tower, and the hill would hide half of it
          stars.setMatrixAt(a++, one.compose(at, turn, big.setScalar(k)));
        }
        const fire = Math.max(says * (1 - sun), WATCH * night);
        if (fire > 0.02) {
          const far = put(cup), k = (Math.max(FIRE * fire, least * far * (0.5 + 1.6 * fire)) * ease((FAR - far) / 12)) / MILE, flick = still?.matches ? 0 : Math.sin(time * 9 + i * 2.4) * 0.09 + Math.sin(time * 14.3 + i) * 0.05;
          fires.setMatrixAt(b++, one.compose(at, upright, big.set(k * (1 - flick * 0.5), k * (1 + flick), k * (1 - flick * 0.5))));
        }
      });
    }
    stars.show(a); fires.show(b);
  },
  restyle(style) {
    ready = false;
    const old = new Set<Material>([stars.material as Material, fires.material as Material]), mine = style.material('glow', { place: lampAt });
    stars.material = fires.material = mine;
    for (const m of old) m.dispose();
    void warm(stars, ctx, () => stars.material === mine).then(() => { if (stars.material === mine) ready = true; });
  },
  dispose() { stop(); for (const m of [stars, fires]) { m.removeFromParent(); m.geometry.dispose(); (m.material as Material).dispose(); } feet.clear(); ready = false; },
};
export default signals;
