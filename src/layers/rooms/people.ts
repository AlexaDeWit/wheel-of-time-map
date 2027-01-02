// The people in the rooms that are open. Who is there and where comes with the rooms (kits/rooms-people.ts), and their shapes from
// src/people. They belong to the picture that is drawn before the world, like the walls round them: see index.ts.
import type { Vector3 } from 'three/webgpu';
import type { Ctx, StylePack } from '../../contracts';
import type { Body, Open } from '../../core/rooms';
import { POINT, type Somebody } from '../../kits/rooms-people';
import type { Crowd, Person } from '../../people/crowd';
import { dressed } from '../../people/dresser';
import type { MoveName } from '../../people/moves';
import { isThere } from '../../story/changes';
import { story } from '../../story/date';

type Kit = typeof import('../townsfolk/wardrobe');
/** What those who go about do while they rest. */
const RESTS: Partial<Record<MoveName, MoveName>> = { walk: 'stand', carry: 'hold', staff: 'guard', shoulder: 'stand' };
/** Feet before a visitor at which somebody stops, seconds that they wait there until they go back, and how fast they turn round, in radians a second. */
const STOPS = 4.2, WAITS = 3, TURNS = 3.4;
/** The height of the sun from which it is night to them: lower in the evening than it gets dark outside. */
const NIGHT = -0.05;
const TAU = Math.PI * 2;
/** The short way round from one direction to another. */
const across = (from: number, to: number) => { const d = (((to - from) % TAU) + TAU) % TAU; return d > Math.PI ? d - TAU : d; };

interface Member {
  of: Somebody; who: Person; body: Body;
  /** Where they are along their points, which way they go, seconds of rest and of waiting, and the point that they rested at last. */
  at: number; to: 1 | -1; rest: number; wait: number; rested: number;
  /** Which way they face, in the building's frame, as for Person. */
  yaw: number; speed: number; pace: number;
  /** Whom they go along with, or those who go along with them. */
  first: Member | null; band: Member[];
  walk: number; idle: number; going: boolean; lift: number; there: boolean; known: boolean;
}

export class Household {
  private crowd: Crowd | null = null;
  private members: Member[] = [];
  private gone = false;
  private frame = 0;
  constructor(private readonly people: readonly Somebody[], private readonly turn: number, private readonly ctx: Ctx, private readonly open: Open) {}

  /** They come in once their shapes and shaders are there, and again with each style. */
  dress(style: StylePack) {
    const mine = ++this.frame, old = this.crowd, folk = [...new Set(this.people.map((p) => p.look.split('/')[0]))], looks = new Set(this.people.map((p) => p.look));
    this.crowd = null; this.open.people.length = 0; this.open.peopled = false;
    old?.dispose();
    void Promise.all([import('../townsfolk/wardrobe'), ...folk.map(dressed)] as const).then(async ([kit, ...sewn]) => {
      const cloth = await kit.clothOf(style.id);
      if (this.gone || mine !== this.frame) return;
      const crowd = new kit.Crowd(this.ctx, style, cloth, sewn[0].bones, true);
      await Promise.all(sewn.flatMap((s) => s.models).filter((m) => looks.has(m.id)).map((m) => crowd.model(m)));
      if (this.gone || mine !== this.frame) { crowd.dispose(); return; }
      this.members = this.people.map((p) => member(kit, crowd, p));
      for (const m of this.members) if (m.of.after) {
        const first = this.members[m.of.after.who];
        m.first = first; first.band.push(m);
        m.who.pace = m.pace = first.speed / (m.speed / m.pace); // in step with them
        m.at = along(first, m); m.yaw = headed(m);
      }
      this.shift = kit.shift;
      this.crowd = crowd; this.open.peopled = true;
    });
  }
  private shift: Kit['shift'] | null = null;
  hide() { this.crowd?.hide(); this.open.people.length = 0; }
  /** `near` names the parts of the building that are drawn, and `eye` is a visitor within, in its frame. */
  update(dt: number, at: Vector3, near: readonly string[], eye: readonly [number, number, number] | null) {
    const { crowd, members, turn, open: { people: bodies } } = this;
    if (!crowd) return;
    const c = Math.cos(turn), s = Math.sin(turn), { camera, style } = this.ctx, high = (style.uniforms.uWheelDir?.value as { y: number } | undefined)?.y ?? 1, now = high > NIGHT ? 'day' : 'night', k = Math.min(dt, 0.1);
    const view = camera.matrixWorld.elements; // the camera looks along its own -z
    bodies.length = 0;
    for (const m of members) {
      const { of, who, body } = m;
      if (m.first) this.goAlong(m, m.first, k); else if (of.parts.length > 1) this.goOn(m, k, eye);
      const i = Math.min(of.parts.length - 1, Math.floor(m.at)), j = Math.min(of.parts.length - 1, i + 1), f = m.at - i, v = (o: number) => of.at[i * POINT + o] + (of.at[j * POINT + o] - of.at[i * POINT + o]) * f;
      const x = v(0), y = v(1), z = v(2);
      body.x = x; body.y = y; body.z = z;
      const visible = near.includes(of.parts[f < 0.5 ? i : j]), should = isThere(of.when, story.now) && (!of.hours || of.hours === now);
      // By the hour people only come and go where nobody sees it. The story's date changes the whole room anyway.
      if (should !== m.there) {
        const e = eye ?? [0, 0, 0], dx = x - e[0], dz = z - e[2], wx = dx * c - dz * s, wz = dx * s + dz * c, before = -(wx * view[8] + wz * view[10]) > -4;
        if (!m.known || !of.hours || !isThere(of.when, story.now) || !visible || (eye && !before)) m.there = should;
      }
      m.known = true;
      who.here = visible && m.there ? 1 : 0;
      if (!who.here) continue;
      bodies.push(body);
      who.x = x * c - z * s; who.y = y + m.lift; who.z = x * s + z * c; who.yaw = m.yaw - turn;
      const [lx, lz] = [v(5), v(6)], lit = who.lit!;
      lit[0] = v(3); lit[1] = v(4); lit[2] = lx * c - lz * s; lit[3] = lx * s + lz * c;
    }
    crowd.at.copy(at);
    crowd.update(camera, k);
  }
  private goOn(m: Member, dt: number, eye: readonly [number, number, number] | null) {
    const { of, who } = m, last = of.parts.length - 1, P = (i: number, o: number) => of.at[i * POINT + o];
    const next = Math.min(last, Math.max(0, m.to > 0 ? Math.floor(m.at + 1e-6) + 1 : Math.ceil(m.at - 1e-6) - 1)), dx = P(next, 0) - m.body.x, dz = P(next, 2) - m.body.z, far = Math.hypot(dx, dz);
    const way = far > 1e-3 ? Math.atan2(dx, dz) : m.yaw, off = across(m.yaw, way);
    let go = true;
    if (m.rest > 0) { m.rest -= dt; go = false; }
    else if (eye) {
      if (facesOne(m, eye, way) || m.band.some((b) => facesOne(b, eye, headed(b)))) {
        go = false; m.wait += dt;
        if (m.wait > WAITS && !m.band.length) { m.wait = 0; m.to = m.to > 0 ? -1 : 1; } // those who go together wait until they are let by
      } else m.wait = 0;
    }
    if (go !== m.going) { m.going = go; this.shift!(who, go ? m.walk : m.idle, go ? m.pace : 0.18); }
    if (!go) return;
    m.yaw += Math.sign(off) * Math.min(Math.abs(off), TURNS * dt);
    if (who.was) return; // still setting out
    const back = Math.min(last, Math.max(0, next - m.to)), step = Math.hypot(P(next, 0) - P(back, 0), P(next, 2) - P(back, 2)) || 1;
    m.at += (m.to * m.speed * dt * Math.max(0.12, Math.cos(off))) / step;
    if ((m.at - next) * m.to < 0) return;
    m.at = next;
    const rest = m.rested === next ? undefined : of.rests.find(([i]) => i === next);
    m.rested = next;
    if (rest) m.rest = rest[1] * (0.7 + 0.6 * who.seed);
    if (of.round && (next === last || next === 0)) m.at = m.to > 0 ? 0 : last;
    else if (next === last) m.to = -1;
    else if (next === 0) m.to = 1;
  }
  /** Somebody who goes along with another: they set out and stop with them. */
  private goAlong(m: Member, first: Member, dt: number) {
    if (first.going !== m.going) { m.going = first.going; this.shift!(m.who, m.going ? m.walk : m.idle, m.going ? m.pace : 0.18); }
    m.at = along(first, m);
    const off = across(m.yaw, headed(m));
    m.yaw += Math.sign(off) * Math.min(Math.abs(off), TURNS * dt);
  }
  dispose() { this.gone = true; this.crowd?.dispose(); this.crowd = null; this.open.people.length = 0; }
}

/** Whether a visitor is right before somebody who goes some way. */
function facesOne({ body }: Member, eye: readonly [number, number, number], way: number): boolean {
  const ex = eye[0] - body.x, ez = eye[2] - body.z, near = Math.hypot(ex, ez);
  return near < STOPS && Math.abs(eye[1] - 5.5 - body.y) < 4 && ex * Math.sin(way) + ez * Math.cos(way) > near * 0.55;
}
/** Which way somebody's route leads where they are on it. */
function headed({ of, at }: Member): number {
  const i = Math.min(of.parts.length - 2, Math.floor(at)) * POINT, j = i + POINT;
  return Math.atan2(of.at[j] - of.at[i], of.at[j + 2] - of.at[i + 2]);
}
/** Where on their own route somebody is who goes along with the first: as far on the same stretch of it, but so many feet behind. */
function along(first: Member, m: Member): number {
  const { turns = [], at } = first.of, own = m.of.turns!, far = (k: number) => Math.hypot(at[turns[k + 1] * POINT] - at[turns[k] * POINT], at[turns[k + 1] * POINT + 2] - at[turns[k] * POINT + 2]);
  let k = 0; while (k < turns.length - 2 && first.at >= turns[k + 1]) k++;
  let left = ((first.at - turns[k]) / (turns[k + 1] - turns[k])) * far(k) - m.of.after!.behind;
  while (left < 0) { k = (k + turns.length - 2) % (turns.length - 1); left += far(k); }
  return own[k] + (left / far(k)) * (own[k + 1] - own[k]);
}

function member(kit: Kit, crowd: Crowd, of: Somebody): Member {
  const [id, name] = of.look.split('/'), folk = kit.allFolk.find((f) => f.id === id)!, look = folk.looks.find((l) => l.id === name)!, p = kit.somebody(folk, look, of.seed, of.does), frame = look.build.frame;
  const sits = of.seat !== undefined, yaw = -of.turn, walker = of.parts.length > 1, from = walker ? p.seed * (of.parts.length - 1) : 0;
  if (!walker && sits) { of = { ...of, at: of.at.slice() }; of.at[0] += kit.LAP * Math.sin(yaw); of.at[2] += kit.LAP * Math.cos(yaw); }
  const i = Math.floor(from) * POINT, [ax, , az] = of.at.subarray(i), [bx, , bz] = walker ? of.at.subarray(i + POINT) : [ax, 0, az];
  const who = crowd.add({ ...p, dyes: { ...p.dyes, ...of.dyes }, here: 0, lit: [0, 0, 0, 0] });
  return {
    of, who, first: null, band: [], body: { x: ax, y: of.at[i + 1], z: az }, at: from, to: 1, rest: 0, wait: 0, rested: -1, yaw: walker ? Math.atan2(bx - ax, bz - az) : yaw, pace: p.pace, speed: kit.walks(of.does) ? kit.strideOf(frame, p.tall) * p.pace : 0,
    walk: p.move, idle: kit.placeOf(frame, RESTS[of.does] ?? 'stand'), going: true, lift: sits ? of.seat! - kit.seatOf(frame, of.does) * p.tall : look.lift ?? 0, there: false, known: false,
  };
}
