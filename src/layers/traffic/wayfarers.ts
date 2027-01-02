// Merchants' trains, farm carts and riders on the roads, at their true size and pace. stretches.ts says who goes where, rounds.ts
// where each one is at this moment, and teams.ts what it looks like.
import { BufferAttribute, Vector2, BufferGeometry, Color, Vector3, type Material } from 'three/webgpu';
import { attribute, clamp, cos, max, sin, tan, vec3 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type Layer, type Placing, type XY } from '../../contracts';
import { standingFt } from '../../core/ground';
import { forget, wake } from '../../core/motion';
import { instance, Instances, turned, warm, type F, type V3 } from '../../core/shader';
import { LIGHT, dotFt, dyed, ease, lampAt, lampShape, nightNow, own, spreadOf } from './light';
import type { Passage } from './ferries';
import { gone, type Party, type Stand } from './rounds';
import { wayfarers } from './stretches';
import { LAMP, LONG, TEAMS, WHEEL, type Team, type teamsOf } from './teams';
import TeamWorker from './teams.worker?worker&inline';

type Forms = ReturnType<typeof teamsOf>;
const FT = 1 / FEET_PER_MILE;
/** Pixels at which a team begins to show. At twice that it is all there. */
const SEEN = 2;
/** The simple form stands in once about this many feet are less than a pixel. */
const FINE = 0.45;
const MOST = 140, ALL = 420;
/** Bridges, and the road lines seen from high up, are drawn a little above the ground and nearer the eye (roads/bridges.ts,
 *  water/ribbons.ts). On those, these do slightly more, to stay above them. Shares of the distance. */
const PULL = 0.022, LIFT = 0.003;
/** Miles above the ground between which that comes in for all, just before the road lines do: see roads/index.ts. */
const HIGH = [0.9, 1.3] as const;
/** Nearer than this, in miles, they lean with the ground to both sides too. */
const LEAN = 0.3;
/** Seconds for what arrives late to come in. */
const COME = 0.35;
/** How far a leg swings either way, and how high it lifts on the way forward. */
const SWING = 0.27, STEP = 0.3;

/** All legs and wheels go by one angle, that of a wagon's wheel: see `Move` in teams.ts. */
const moved = (p: V3): V3 => {
  const move = attribute<'vec3'>('aMove', 'vec3'), turn = own().z, stride = turn.mul(3) as F, down = max(0, move.y.sub(p.y)) as F;
  const swing = tan(sin(stride).mul(move.z).mul(SWING)), share = clamp(down.div(move.y.max(0.1)), 0, 1);
  const leg = vec3(p.x.add(swing.mul(down)), p.y.add(max(0, cos(stride).mul(move.z)).mul(STEP).mul(share)), p.z);
  const a = turn.mul(WHEEL).div(move.z.max(0.1)).negate(), x = p.x.sub(move.y), y = p.y.sub(move.z);
  const wheel = vec3(move.y.add(x.mul(cos(a))).sub(y.mul(sin(a))), move.z.add(x.mul(sin(a))).add(y.mul(cos(a))), p.z);
  return move.x.lessThan(0.5).select(p, move.x.lessThan(1.5).select(leg, wheel)) as V3;
};
const placing: Placing = (p) => {
  const { axes, at } = instance(), o = own();
  return { fromEye: at.add(turned(axes, moved(p))), axes, seed: o.x, tint: attribute<'vec3'>('aDye', 'vec3').mul(attribute<'float'>('aBand', 'float')).mul(o.w) };
};

interface Crowd { meshes: [Instances, Instances]; forms: Forms; ready: boolean; come: number }
/** All parties on one round, and the box that holds them, in miles. */
interface Group { parties: Party[]; x: number; y: number; w: number; h: number; come: number }
let ctx: Ctx, groups: Group[] = [], crowds = new Map<Team, Crowd>(), lamps: Instances | undefined, mat: Material, worker: Worker | null = null, making: ReturnType<typeof wayfarers> | null = null, now = 0;
const size = new Vector2(), a = {} as Stand, b = {} as Stand, c = {} as Stand, m = {} as Stand, ahead3 = new Vector3(), at = { x: 0, y: 0, z: 0 }, counts = new Map<Instances, number>();

const onShow = () => { if (!document.hidden) now = Date.now() / 1000; };
const white = () => `#${new Color(1, 1, 1).getHexString()}`;
const material = () => ctx.style.material('wall', { tint: white(), place: placing });
const made = (mesh: Instances) => warm(mesh, ctx, () => !!mesh.parent);
function add(mesh: Instances) { mesh.frustumCulled = false; mesh.visible = false; ctx.scene.add(mesh); return mesh; }
function launch({ kind, forms }: { kind: Team; forms: Forms }) {
  const meshes = forms.map((cut) => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(cut.at, 3)).setAttribute('normal', new BufferAttribute(cut.normal, 3)).setAttribute('aBand', new BufferAttribute(cut.shade, 1)), mesh = new Instances(g, mat, MOST, { aOwn: 4 });
    mesh.geometry.setAttribute('aMove', new BufferAttribute(cut.move, 3)); mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(cut, ctx.style), 3));
    return add(mesh);
  }) as Crowd['meshes'], crowd: Crowd = { meshes, forms, ready: false, come: 0 };
  crowds.set(kind, crowd);
  void Promise.all(meshes.map(made)).then(() => { crowd.ready = true; });
}
function group(parties: Party[]): Group {
  const { road, from, to } = parties[0].round, far = { lo: [Infinity, Infinity], hi: [-Infinity, -Infinity] };
  for (let s = from; ; s = Math.min(to, s + 2)) { const p = road.place(s); [p.x, p.y].forEach((v, i) => { far.lo[i] = Math.min(far.lo[i], v); far.hi[i] = Math.max(far.hi[i], v); }); if (s >= to) break; }
  const [x, y, w, h] = [far.lo[0] + far.hi[0], far.lo[1] + far.hi[1], far.hi[0] - far.lo[0], far.hi[1] - far.lo[1]].map((v) => v / 2);
  return { parties, x, y, w: w + 1, h: h + 1, come: 0 };
}
function plan(until: number): boolean {
  while (making && performance.now() < until) { const { value, done } = making.next(); if (done) making = null; else if (value?.length) groups.push(group(value)); }
  return !!making;
}
function write(mesh: Instances, m: readonly number[], own: readonly number[]) {
  const n = counts.get(mesh) ?? 0;
  if (n >= mesh.most) return;
  mesh.matrices.set(m, n * 16); mesh.extra.aOwn.set(own, n * 4);
  counts.set(mesh, n + 1);
}

const layer: Layer = {
  name: 'wayfarers',
  init(given) {
    ctx = given;
    now = Date.now() / 1000;
    mat = material();
    lamps = new Instances(lampShape(), ctx.style.material('glow', { place: lampAt }), ALL, { aOwn: 4 });
    void made(add(lamps));
    document.addEventListener('visibilitychange', onShow);
    making = wayfarers(ctx.world, ctx.terrain);
    wake(plan);
    const mine = lamps, onPage = () => { void import('./teams').then((m) => { for (const kind of TEAMS) if (!crowds.has(kind) && lamps === mine) launch({ kind, forms: m.teamsOf(kind) }); }); };
    try {
      worker = new TeamWorker();
      worker.onmessage = ({ data }: MessageEvent<{ kind: Team; forms: Forms } | null>) => { if (data) launch(data); else { worker?.terminate(); worker = null; } };
      worker.onerror = () => { worker?.terminate(); worker = null; onPage(); };
    } catch { onPage(); }
  },
  update({ dt, altitudeMiles }) {
    now += dt;
    counts.clear();
    const { camera, renderer, space, terrain } = ctx, eye = camera.position, pixels = (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y) / 2;
    const [ex, ey] = space.toWorld(eye.x, eye.z), look = camera.getWorldDirection(ahead3), lap = ctx.world.meta.xMax - ctx.world.meta.xMin, night = nightNow(ctx.style), dot = dotFt(size.y, pixels), off = (x: number) => x - ex - Math.round((x - ex) / lap) * lap;
    for (const o of crowds.values()) if (o.ready) o.come = Math.min(1, o.come + dt / COME);
    const high = ease((altitudeMiles - HIGH[0]) / (HIGH[1] - HIGH[0]));
    const reachOf = (team: Team) => (LONG[team] * pixels * FT) / SEEN, most = Math.max(reachOf('wagon'), night > 0 ? LIGHT.far : 0);
    if (altitudeMiles < most + 4) for (const g of groups) {
      if (Math.abs(off(g.x)) > g.w + most || Math.abs(ey - g.y) > g.h + most) continue;
      g.come = Math.min(1, g.come + dt / COME);
      for (const party of g.parties) {
        const { round, members, long } = party, d = gone(party, now), mid = round.at(d - (long / 2) * FT, 0, a);
        if (Math.hypot(off(mid.x), mid.y - ey) > most + long * FT) continue;
        for (const { team, behind, aside, seed } of members) {
          const crowd = crowds.get(team);
          if (!crowd?.ready) continue;
          const s = d - behind * FT, p = round.at(s, aside, a), at0: XY = [p.x, p.y];
          // Over a bridge all go by what lies under the middle of the road, so that nobody hangs over its edge.
          const mid = round.middle(s, m), boards = round.onBoards?.(s), aboard = boards?.much ?? 0, deck = standingFt(terrain, [mid.x, mid.y]), over = Math.min(1, Math.max(0, (deck - Math.max(0, terrain.elevFt([mid.x, mid.y]))) / 8)), feet = over ? (d: number) => { const q = round.middle(s + d * FT, c); return standingFt(terrain, [q.x, q.y]); } : aboard > 0 ? () => ft : null;
          const on = aboard > 0 ? (round as Passage).ferry.land.c : undefined, ground = over ? deck : terrain.elevFt(at0), ft = on ? ground + Math.max(0, on.river.waterFt(on.downstream) + boards!.ft - ground) * aboard : ground;
          space.toScene([p.x, p.y], ft, at);
          const x = at.x - eye.x, y = at.y - eye.y, z = at.z - eye.z, far = Math.hypot(x, y, z), come = Math.min(crowd.come, g.come), grown = come * ease(reachOf(team) / far - 1), spread = come * night * spreadOf(far, dot);
          if ((grown <= 0.01 && spread <= 0.01) || x * look.x + y * look.y + z * look.z < -LONG[team] * FT) continue; // too far, or behind the eye
          const half = LONG[team] * 0.32, f = round.at(s + half * FT, aside, b), r = round.at(s - half * FT, aside, c), run = Math.hypot(f.x - r.x, f.y - r.y) || 1, cx = (f.x - r.x) / run, cy = (f.y - r.y) / run;
          const fore = feet ? feet(half) : terrain.elevFt([f.x, f.y]), rear = feet ? feet(-half) : terrain.elevFt([r.x, r.y]), pitch = (fore - rear) / (2 * half), sit = ((fore + rear) / 2 + ft) / 2 - ft; // half way between the middle and both ends, so neither floats much
          const roll = far < LEAN && !over && !aboard ? (terrain.elevFt([p.x - cy * 3 * FT, p.y + cx * 3 * FT]) - terrain.elevFt([p.x + cy * 3 * FT, p.y - cx * 3 * FT])) / 6 : 0;
          const ahead = [cx, pitch, -cy], up = [-pitch * cx + roll * cy, 1, pitch * cy + roll * cx], side = [cy, -roll, cx], Y = y + sit * FT;
          const turn = (((round.walked ? round.walked(d - (long / 2) * FT) + (long / 2 - behind) * FT : s) * FEET_PER_MILE) / WHEEL + seed * 40) % (6 * Math.PI), extra = [seed, 1, turn, 0.82 + 0.34 * ((seed * 7.7) % 1)];
          const above = Math.max(over, high, aboard), near = 1 - PULL * above, rise = LIFT * above * far;
          const put = (size: number, [X, H]: readonly [number, number] = [0, 0]) => { const k = size * near; return [...ahead.map((v) => v * k), 0, ...up.map((v) => v * k), 0, ...side.map((v) => v * k), 0, (x + (ahead[0] * X + up[0] * H) * FT) * near, (Y + rise + (ahead[1] * X + up[1] * H) * FT) * near, (z + (ahead[2] * X + up[2] * H) * FT) * near, 1]; };
          if (grown > 0.01) write(crowd.meshes[far > FINE * (0.75 + seed / 2) * pixels * FT ? 1 : 0], put(FT * grown), extra);
          const light = Math.max(grown * 0.6 * Math.min(1, night * 3), spread);
          // Not every guard carries one.
          if (night > 0.01 && light > 0.01 && (team !== 'rider' || seed < 0.5)) write(lamps!, put(FT * light, LAMP[team]), extra);
        }
      }
    }
    for (const { meshes } of crowds.values()) for (const mesh of meshes) mesh.show(counts.get(mesh) ?? 0);
    lamps?.show(counts.get(lamps) ?? 0);
  },
  restyle(style) {
    const old = [mat, lamps!.material as Material];
    mat = material(); lamps!.material = style.material('glow', { place: lampAt });
    for (const { meshes, forms } of crowds.values()) meshes.forEach((mesh, i) => { mesh.material = mat; mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(forms[i], style), 3)); });
    for (const mesh of [lamps!, ...[...crowds.values()].flatMap((o) => o.meshes)]) void made(mesh);
    for (const m of old) m.dispose();
  },
  dispose() {
    forget(plan); making = null; document.removeEventListener('visibilitychange', onShow); worker?.terminate(); worker = null;
    for (const mesh of [...[...crowds.values()].flatMap((o) => o.meshes), lamps]) { mesh?.removeFromParent(); mesh?.geometry.dispose(); }
    for (const m of [mat, lamps?.material]) (m as Material | undefined)?.dispose();
    crowds = new Map(); groups = []; lamps = undefined;
  },
};
export default layer;
