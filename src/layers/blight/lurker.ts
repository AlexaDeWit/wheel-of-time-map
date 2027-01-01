// What lives in the Thousand Lakes. After dusk something vast rolls over in the lake nearest to whoever is there.
//
// From the books: a huge body that turns in the water at nightfall and leaves it glowing, a coil as thick as a man, a tail that
// rises some thirty feet and ends like a wasp's, and many fat arms with something like a hand at the end of each (EotW 48).
// Ours: its length, how thick it grows between its ends, its colour, how it swims, and how often it shows itself. It comes up out of the water and goes down into it, and never just appears.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, Vector3, type Material } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type Frame, type StylePack, type XY } from '../../contracts';
import { warm } from '../../core/shader';

const ROUND = 95, UP = 42;            // seconds from one showing to the next, and how long one lasts
const LONG = 520, ALONG = 72, SIDES = 7; // feet of body, and the rings and sides it is drawn with
const ARMS = 7, ARM = 13, ARM_SIDES = 5, FINGERS = 4;
const NEAR = 0.9, FAR = 1.3;          // miles within which it is there at all
const SHORE = 0.05;                   // miles it keeps from land
const TAU = Math.PI * 2;

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How far out of the water it is at a time, 0 to 1, and which showing this is. */
export function showing(time: number): { n: number; up: number } {
  const n = Math.floor(time / ROUND), t = time - n * ROUND;
  return { n, up: ease(0, 9, t) * (1 - ease(UP - 9, UP, t)) };
}
/** Miles from a point to the nearest shore, negative on land. */
export function offShore(ring: readonly XY[], [x, y]: XY): number {
  let odd = false, best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) odd = !odd;
  }
  return odd ? best : -best;
}

const VERTS = ALONG * SIDES + ARMS * (ARM * ARM_SIDES + FINGERS * 4);
/** The triangles of a row of rings, closed round and open at the ends. */
function tube(index: number[], from: number, rings: number, sides: number) {
  for (let i = 0; i < rings - 1; i++) for (let k = 0; k < sides; k++) { const a = from + i * sides + k, b = from + i * sides + ((k + 1) % sides); index.push(a, b, a + sides, b, b + sides, a + sides); }
}
const p = new Vector3(), q = new Vector3(), dir = new Vector3(), side = new Vector3(), over = new Vector3(), UPWARD = new Vector3(0, 1, 0);

/** Where the middle of the body is, `s` 0 at the head to 1 at the sting, in feet round the spot, with the water at 0. */
export function spine(s: number, t: number, up: number, to: Vector3): Vector3 {
  const a = t * 0.11 - s * LONG / 100, tail = ease(0.84, 1, s), r = 95 + 22 * Math.sin(s * 7 + t * 0.2);
  const roll = 15 * Math.sin(s * 17 - t * 0.7) - 8 - 5 * ease(0.15, 0, s);
  return to.set(r * Math.cos(a) * (1 - 0.35 * tail), (roll + tail * (34 + 5 * Math.sin(t * 0.7))) * up - 34 * (1 - up), r * Math.sin(a) * (1 - 0.35 * tail));
}
const girth = (s: number) => 2.8 + 10.5 * Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 1.5 * (1 - ease(0.7, 0.95, s)) - 2.5 * ease(0.96, 1, s);

/** Writes the whole animal into `pos`. */
export function pose(pos: Float32Array, t: number, up: number) {
  let n = 0;
  const ring = (at: Vector3, along: Vector3, r: number, sides: number) => {
    side.crossVectors(along, UPWARD); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); over.crossVectors(side, along).normalize();
    for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU, c = Math.cos(a) * r, d = Math.sin(a) * r; pos[n++] = at.x + side.x * c + over.x * d; pos[n++] = at.y + side.y * c + over.y * d; pos[n++] = at.z + side.z * c + over.z * d; }
  };
  for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1); spine(s, t, up, p); spine(s + 0.004, t, up, q); ring(p, dir.subVectors(q, p).normalize(), girth(s), SIDES); }
  for (let a = 0; a < ARMS; a++) {
    // The arms grow along the fore part, rise out of the water and grope about.
    const s = 0.06 + 0.055 * a, way = a * 2.4 + Math.sin(t * 0.31 + a) * 0.7, tall = (24 + 16 * ((a * 0.618) % 1)) * up, reach = 26 + 16 * ((a * 0.38) % 1);
    spine(s, t, up, q);
    const bx = q.x, by = Math.min(q.y, 0) - 2, bz = q.z;
    const at = (u: number, to: Vector3) => to.set(bx + Math.cos(way + u * 0.8 * Math.sin(t * 0.6 + a * 2)) * reach * u, by + tall * Math.sin(u * 2.3) * 1.25, bz + Math.sin(way + u * 0.8 * Math.sin(t * 0.6 + a * 2)) * reach * u);
    for (let i = 0; i < ARM; i++) { const u = i / (ARM - 1); at(u, p); at(u + 0.02, q); ring(p, dir.subVectors(q, p).normalize(), 2.9 - 1.5 * u, ARM_SIDES); }
    at(1, p); at(0.97, q); dir.subVectors(p, q).normalize(); side.crossVectors(dir, UPWARD).normalize(); over.crossVectors(side, dir);
    for (let f = 0; f < FINGERS; f++) {
      const grip = 0.5 + 0.3 * Math.sin(t * 1.1 + a + f * 0.4), w = (f / (FINGERS - 1) - 0.5) * 1.9, out = (k: number, l: number, h: number) => { pos[n++] = p.x + side.x * (w * k + h) + dir.x * l - over.x * l * grip; pos[n++] = p.y + side.y * (w * k + h) + dir.y * l - over.y * l * grip; pos[n++] = p.z + side.z * (w * k + h) + dir.z * l - over.z * l * grip; };
      out(0.6, -0.4, -0.45); out(0.6, -0.4, 0.45); out(1.7, 4.4, 0); pos[n++] = p.x + over.x * 0.7; pos[n++] = p.y + over.y * 0.7; pos[n++] = p.z + over.z * 0.7;
    }
  }
}
/** The glow in the water beside the body: a strip that is wide where the body breaks the surface. */
function shineOn(pos: Float32Array, t: number, up: number) {
  for (let i = 0, n = 0; i < ALONG; i++) {
    const s = i / (ALONG - 1); spine(s, t, up, p); spine(s + 0.004, t, up, q);
    dir.subVectors(q, p).setY(0).normalize();
    const g = girth(s), wide = (g + 3.5 + 2.5 * Math.sin(i * 2.3 + t)) * ease(-g - 5, -g + 3, p.y) * (1 - ease(8, 15, p.y));
    for (const k of [-1, 1]) { pos[n++] = p.x - dir.z * wide * k; pos[n++] = 0; pos[n++] = p.z + dir.x * wide * k; }
  }
}

export interface Lurker { update(f: Frame, night: number): void; restyle(style: StylePack): void; dispose(): void }
/** Null where the world has no Thousand Lakes. */
export function makeLurker(ctx: Ctx): Lurker | null {
  const lakes = ctx.world.regions.filter((r) => r.type === 'lake' && r.id === 'thousand-lakes').flatMap((r) => r.rings.map((ring, k) => ({ ring, level: r.levelsFt?.[k] ?? null, mid: ring.reduce<XY>((m, c) => [m[0] + c[0] / ring.length, m[1] + c[1] / ring.length], [0, 0]) })));
  if (!lakes.length) return null;
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, near = (dx: number) => dx - Math.round(dx / lap) * lap;
  const shape = (verts: number, index: number[]) => { const a = new BufferAttribute(new Float32Array(verts * 3), 3); a.setUsage(DynamicDrawUsage); const g = new BufferGeometry().setIndex(index).setAttribute('position', a); g.computeVertexNormals(); return g; };
  const index: number[] = [], strip: number[] = [];
  tube(index, 0, ALONG, SIDES);
  for (let a = 0; a < ARMS; a++) {
    const from = ALONG * SIDES + a * (ARM * ARM_SIDES + FINGERS * 4);
    tube(index, from, ARM, ARM_SIDES);
    for (let f = 0; f < FINGERS; f++) { const b = from + ARM * ARM_SIDES + f * 4; index.push(b, b + 1, b + 2, b + 1, b, b + 2, b + 1, b + 3, b + 2, b + 3, b, b + 2); }
  }
  for (let i = 0; i < ALONG - 1; i++) { const b = i * 2; strip.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 1, b, b + 2, b + 3, b + 1); }
  const body = new Mesh<BufferGeometry, Material>(shape(VERTS, index)), glow = new Mesh<BufferGeometry, Material>(shape(ALONG * 2, strip)), both = [body, glow];
  (glow.geometry.attributes.normal.array as Float32Array).forEach((_, i, n) => { n[i] = i % 3 === 1 ? 1 : 0; }); // its two faces share corners, whose own normals would cancel out
  let ready = false, last = -1, spot: XY | null = null, level = 0;
  for (const m of both) { m.frustumCulled = false; m.visible = false; }
  function restyle(style: StylePack) {
    ready = false;
    body.material = style.material('leaf', { tint: style.blight.vine }); glow.material = style.material('glow', { tint: style.blight.gleam });
    const mine = body.material;
    void Promise.all(both.map((m) => warm(m, ctx, () => body.material === mine))).then(() => { if (body.material === mine) ready = true; });
  }
  restyle(ctx.style);
  ctx.scene.add(...both);
  /** A spot in open water, some way from the eye and no farther than need be. */
  function choose(n: number): XY | null {
    const [px, py] = ctx.flight.pos;
    let best: XY | null = null, cost = Infinity;
    for (const { ring, mid, level: ft } of lakes) {
      if (Math.hypot(near(mid[0] - px), mid[1] - py) > 8) continue;
      for (let k = 0; k < 64; k++) {
        const a = k * 2.39996 + n, r = 0.06 + 0.95 * (k / 64), at: XY = [px + r * Math.cos(a), py + r * Math.sin(a)], local: XY = [mid[0] + near(at[0] - mid[0]), at[1]], c = Math.abs(r - 0.085);
        if (c < cost && offShore(ring, local) > SHORE) { cost = c; best = at; level = ft ?? ctx.terrain.elevFt(at); }
      }
    }
    return best;
  }
  return {
    restyle,
    update({ time }, night) {
      const { n, up: rise } = showing(time);
      // It picks a place only while it is under water.
      if (rise === 0 && n !== last) spot = null;
      if (n !== last && night > 0 && rise < 0.02) { spot = choose(n); if (spot) last = n; }
      const away = spot ? Math.hypot(near(spot[0] - ctx.flight.pos[0]), spot[1] - ctx.flight.pos[1], ctx.camera.position.y - level / MILE) : Infinity, up = rise * night * (1 - ease(NEAR, FAR, away));
      body.visible = glow.visible = ready && spot !== null && up > 0.001;
      if (!body.visible) return;
      pose(body.geometry.attributes.position.array as Float32Array, time, up);
      shineOn(glow.geometry.attributes.position.array as Float32Array, time, up);
      for (const m of both) { m.geometry.attributes.position.needsUpdate = true; m.scale.setScalar(1 / MILE); ctx.space.toScene(spot!, level, m.position); }
      glow.position.y += 2 / MILE + 0.008 * (ctx.camera.position.y - glow.position.y); // clear of the water's sheet, which is drawn a little nearer to the eye
      body.geometry.computeVertexNormals();
    },
    dispose() { for (const m of both) { m.removeFromParent(); m.geometry.dispose(); } },
  };
}
