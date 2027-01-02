import { describe, expect, it } from 'vitest';
import { allKits } from './found';
import { common } from './common';
import { Raise } from './format';
import { raiseBuilding } from './plots';
import { GIRTH, past } from '../core/rooms';
import { allFolk } from '../people/folk';
import { walks, type MoveName } from '../people/moves';
import { POINT, type Somebody } from './rooms-people';
import { EYE, footing, inBox, roomAt, Rooms, type Box, type Plan } from './rooms';
import { drawRooms, type RoomsDrawn } from './rooms-drawn';
import { formOf, modelled } from './shapes';
import { START } from '../story/when';
import { seeded } from '../layers/settlements/random';

/** Great buildings draw only the rooms near somebody, and their tests take longer steps. */
const isGreat = (id: string) => ['white-tower', 'heart-of-the-stone', 'stone-river-gate', 'fal-dara-keep'].includes(id);
const all = allKits.flatMap((kit) => kit.buildings.filter((b) => b.inside).map((building) => ({ kit, building, inside: building.inside! }))), drawn = new Map<string, RoomsDrawn>();
const draw = (i: (typeof all)[number]) => { let d = drawn.get(i.building.id); if (!d) { const steps = drawRooms(i.kit, { name: i.building.name, inside: i.inside }); for (;;) { const s = steps.next(); if (s.done) { d = s.value; break; } } drawn.set(i.building.id, d); } return d; };

/** What nobody does with empty hands. */
const LADEN: readonly MoveName[] = ['guard', 'staff', 'carry', 'hold', 'shoulder', 'hoe', 'hammer'];
const STEP = 0.5;
type Spot = { x: number; z: number; floor: number };
/** Keeps what a question about a spot of a plan gave: every walk comes by the same spots again and again, and the great buildings have a great many. */
function kept<T>(ask: (plan: Plan, x: number, z: number, floor: number) => T) {
  const plans = new WeakMap<Plan, Map<string, { is: T }>>();
  return (plan: Plan, { x, z, floor }: Spot): T => {
    let known = plans.get(plan); if (!known) plans.set(plan, known = new Map());
    const key = `${x},${z},${floor}`; let got = known.get(key); if (!got) known.set(key, got = { is: ask(plan, x, z, floor) });
    return got.is;
  };
}
const tread = kept((plan, x, z, floor) => footing(plan, x, z, floor + EYE)), roomOf = kept((plan, x, z, floor) => roomAt(plan, x, z, floor)?.id);
/** Every spot that somebody can walk to from a point, in steps of half a foot if not told otherwise. */
function walked(plan: Plan, from: Spot, until: (s: Spot, out: boolean) => boolean = () => false, step = STEP): Spot[] {
  const seen = new Map<string, Spot>(), todo: Spot[] = [from];
  while (todo.length) {
    const at = todo.pop()!, f = tread(plan, at);
    if (!f?.free) continue;
    const spot = { ...at, floor: f.floor }, key = `${at.x},${at.z},${Math.round(f.floor / 2)}`;
    if (seen.has(key)) continue;
    seen.set(key, spot);
    if (until(spot, f.out)) return [...seen.values()];
    for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) todo.push({ x: at.x + a, z: at.z + b, floor: f.floor });
  }
  return [...seen.values()];
}
const round = (v: number) => Math.round(v / STEP) * STEP;
const before = ({ at, turn }: RoomsDrawn['gates'][number], out: number): Spot => ({ x: round(at[0] - Math.sin(turn) * out), z: round(at[2] + Math.cos(turn) * out), floor: at[1] });

describe.each(all.map((i) => [i.building.id, i] as const))('the rooms of %s', (_, it_) => {
  const { kit, building, inside } = it_;
  it('can all be walked to from its front door, and out of again', () => {
    const { plan, gates } = draw(it_), step = isGreat(building.id) ? 1 : STEP, spots = walked(plan, before(gates[0], 2), undefined, step);
    const reached = new Map<string | undefined, Spot>(); // in the order in which one comes to them
    for (const s of spots) { const id = roomOf(plan, s); if (!reached.has(id)) reached.set(id, s); }
    for (const r of plan.rooms) expect(reached.has(r.id), `no way into ${r.id}`).toBe(true);
    const good = new Set<string>(); // one gets out of these
    for (const [id, s] of reached) {
      if (!id) continue;
      let out = false;
      walked(plan, s, (at, is) => (out ||= is || good.has(roomOf(plan, at) ?? '')), step);
      expect(out, `no way out of ${id} from ${JSON.stringify(s)}`).toBe(true);
      good.add(id);
    }
    for (const g of gates) expect(spots.some((s) => Math.hypot(s.x - before(g, 1).x, s.z - before(g, 1).z) <= step), 'a door that leads nowhere').toBe(true);
  }, 90_000); // the White Tower takes 20 to 30 s on GitHub's slowest machines
  it('have room for everybody in them, and for whoever comes by', () => {
    const { plan, people, gates } = draw(it_), step = isGreat(building.id) ? 1 : STEP;
    if (!people.length) return;
    const points = (p: Somebody) => Array.from({ length: p.at.length / POINT }, (_, i) => ({ x: p.at[i * POINT], y: p.at[i * POINT + 1], z: p.at[i * POINT + 2], lit: p.at[i * POINT + 3] + p.at[i * POINT + 4] }));
    for (const p of people) {
      const [id, name] = p.look.split('/'), look = allFolk.find((f) => f.id === id)?.looks.find((l) => l.id === name), all = points(p), [{ x, y, z }] = all, who = `${p.look} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
      expect(look, p.look).toBeTruthy();
      if (LADEN.includes(p.does)) expect(look!.moves, `${p.look} has nothing in hand to ${p.does}`).toContain(p.does);
      expect(walks(p.does), `${who}: only those who go about walk`).toBe(all.length > 1);
      for (const q of all) expect(q.lit, `${who} stands in the dark`).toBeGreaterThan(0.06);
      if (p.seat !== undefined) { // on something, and not over it or in it
        const under = plan.solid.filter((s) => { const [u, v] = inBox(s, x, z); return Math.abs(u) <= s.w / 2 && Math.abs(v) <= s.d / 2 && Math.abs(s.y[0] - y) < 1; });
        expect(under.length, `${who} sits on nothing`).toBeGreaterThan(0);
        continue;
      }
      for (const [i, q] of all.entries()) for (const [u, v] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) expect(footing(plan, q.x + u, q.z + v, q.y + EYE)?.free, `${who}: something is in the way at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}, point ${i}`).toBe(true);
    }
    // Those who stay where they are leave a way to every room, with the arm's length that the camera keeps from them. Those at one place at
    // different dates are never there together, but it must hold with all of them.
    const still = people.filter((p) => p.parts.length === 1).map((p): Box => { const [q] = points(p), d = 2 * (GIRTH + 0.5); return { x: q.x, z: q.z, turn: 0, w: d, d, y: [q.y, q.y + 6] }; });
    const full: Plan = { ...plan, solid: [...plan.solid, ...still] }, seen = new Set(walked(full, before(gates[0], 2), undefined, step).map((s) => roomAt(plan, s.x, s.z, s.floor)?.id));
    for (const r of plan.rooms) expect(seen.has(r.id), `somebody stands in the way to ${r.id}`).toBe(true);
    for (const g of gates) for (const b of still) { const { out, off } = past({ ...g, open: 0 }, b.x, b.z); expect(off < 2 && out > -11 && out < 6 && Math.abs(b.y[0] - g.at[1]) < 3, 'somebody stands in the front door').toBe(false); }
    // Nobody walks through anybody who stands.
    for (const p of people) if (p.parts.length > 1) for (const q of points(p)) for (const b of still) expect(Math.abs(q.y - b.y[0]) < 3 && Math.hypot(q.x - b.x, q.z - b.z) < 1.7, `${p.look} walks into somebody at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`).toBe(false);
  }, 90_000); // the White Tower takes 20 to 30 s on GitHub's slowest machines
  it('fit in the room there is on the card', () => {
    const { skins, shells } = draw(it_), bytes = skins.reduce((n, s) => n + s.at.byteLength + s.out.byteLength + s.light.byteLength, shells.reduce((n, s) => n + s.at.byteLength, 0));
    const great = isGreat(building.id);
    expect(bytes / 1e6).toBeLessThan(great ? 32 : 9);
    expect(skins.length).toBeLessThan(great ? 200 : 24);
    for (const s of skins) for (const v of s.at) if (!Number.isFinite(v)) throw new Error(`${s.mat} has a corner nowhere`);
  });
  it('are shut all round, but for their windows and doors', () => {
    const { plan, shells } = draw(it_), rays = isGreat(building.id) ? 10 : 40, near = new Map(Object.entries(plan.sees).map(([part, sees]) => [part, shells.filter((s) => sees.includes(s.part)).map((s) => s.at)])), chance = seeded(7), holes = (() => { const list: { at: readonly [number, number]; turn: number; w: number; h: number; y: number }[] = []; collect(inside, kit, list); return list; })();
    let seen = 0;
    for (const r of plan.rooms) for (let i = 0; i < rays; i++) {
      const xs = r.corners.map((c) => c[0]), zs = r.corners.map((c) => c[1]), mid = (a: number[]) => Math.min(...a) + (Math.max(...a) - Math.min(...a)) * (0.2 + 0.6 * chance());
      const eye = [mid(xs), r.y[0] + 2 + 5 * chance(), mid(zs)], turn = chance() * 6.283, tilt = Math.asin(chance() * 2 - 1), to = [Math.cos(turn) * Math.cos(tilt), Math.sin(tilt), Math.sin(turn) * Math.cos(tilt)];
      const far = Math.min(...near.get(r.part)!.map((at) => firstHit(at, eye, to)));
      if (far < Infinity) continue;
      if (r.sky && to[1] > 0) continue; // a court is open to the sky
      // Then it goes out by a hole.
      const through = holes.some((h) => { const c = Math.cos(h.turn), s = Math.sin(h.turn), fall = -to[0] * s + to[2] * c, t = (-(eye[0] - h.at[0]) * -s - (eye[2] - h.at[1]) * c) / fall; if (!(t > 0)) return false; const [u] = inBox({ x: h.at[0], z: h.at[1], turn: h.turn }, eye[0] + to[0] * t, eye[2] + to[2] * t), y = eye[1] + to[1] * t; return Math.abs(u) < h.w / 2 + 2 && y > h.y - 2 && y < h.y + h.h + 2; });
      expect(through, `a gap in ${r.id}, from ${eye.map((v) => v.toFixed(1))} towards ${to.map((v) => v.toFixed(2))}`).toBe(true);
      seen++;
    }
    expect(seen).toBeLessThan(plan.rooms.length * rays * 0.3);
  }, 30_000);
  it('are not barred by the door that the building shows from afar', () => {
    // Inside one sees the back of the whole outside, which isn't drawn. A plank with sides would hang in the open doorway.
    const { gates } = draw(it_);
    for (const p of raiseBuilding(kit, building)) {
      if (!p.shape.includes(':')) continue;
      for (const g of gates) {
        if (Math.hypot(p.x - g.at[0], p.z - g.at[2]) > 30) continue;
        const form = formOf(p.shape), { pos } = modelled(form.fine), c = Math.cos(p.turn), s = Math.sin(p.turn), k = [p.w / form.size[0], p.h / form.size[1], p.d / form.size[2]];
        for (let i = 0; i < pos.length; i += 9) {
          const v = [0, 3, 6].map((j) => { const x = pos[i + j] * k[0], z = pos[i + j + 2] * k[2]; return [p.x + x * c - z * s, p.up + pos[i + j + 1] * k[1], p.z + x * s + z * c]; }), m = [0, 1, 2].map((a) => (v[0][a] + v[1][a] + v[2][a]) / 3);
          const [u, w] = inBox({ x: g.at[0], z: g.at[2], turn: g.turn }, m[0], m[2]);
          if (Math.abs(u) > g.w / 2 - 0.1 || m[1] < g.at[1] + 0.2 || m[1] > g.at[1] + g.h - 0.1 || w > 2 || w < -2) continue;
          const a = v[1].map((q, j) => q - v[0][j]), b = v[2].map((q, j) => q - v[0][j]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = Math.hypot(n[0], n[1], n[2]) || 1;
          expect((-n[0] * Math.sin(g.turn) + n[2] * Math.cos(g.turn)) / long, `${p.shape} stands in the doorway: use a flat leaf, such as door-to-rooms`).toBeGreaterThan(0.9);
          expect(w, `${p.shape} stands out further than the \`out\` of its door`).toBeLessThan(0.02);
        }
      }
    }
  });
  it('are the same rooms at every date, whatever is in them', () => {
    const at = (now: number) => { const b = Raise.from(kit.id, kit.parts, common, 1), r = new Rooms(b); inside.build(r, now); return r; }, first = at(START), ids = first.rooms.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const now of inside.turns ?? []) { const r = at(now); expect(r.rooms).toEqual(first.rooms); expect(r.doors).toEqual(first.doors); expect(r.b.parts.length).toBeGreaterThan(0); }
    expect([...(inside.turns ?? [])].sort((a, b) => a - b)).toEqual(inside.turns ?? []);
  });
  it('say where they come from', () => {
    expect(inside.says.length).toBeGreaterThan(0);
    for (const s of inside.says) { expect(s.what.split(/\s+/).length).toBeLessThan(60); if (s.basis === 'book') expect(s.src?.length).toBeGreaterThan(0); }
  });
});

/** All windows and doors of a building. */
function collect(inside: (typeof all)[number]['inside'], kit: (typeof all)[number]['kit'], into: object[]) {
  const r = new Rooms(Raise.from(kit.id, kit.parts, common, 1));
  inside.build(r, START);
  into.push(...r.windows, ...r.doors.filter((d) => d.out !== undefined));
}
/** How far a ray goes until it meets the front of a triangle. */
function firstHit(tri: Float32Array, o: number[], d: number[]): number {
  let best = Infinity;
  for (let i = 0; i < tri.length; i += 9) {
    const ax = tri[i], ay = tri[i + 1], az = tri[i + 2], e1x = tri[i + 3] - ax, e1y = tri[i + 4] - ay, e1z = tri[i + 5] - az, e2x = tri[i + 6] - ax, e2y = tri[i + 7] - ay, e2z = tri[i + 8] - az;
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (det < 1e-9) continue;
    const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = (tx * px + ty * py + tz * pz) / det;
    if (u < -1e-5 || u > 1 + 1e-5) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < -1e-5 || u + v > 1 + 1e-5) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (t > 1e-4 && t < best) best = t;
  }
  return best;
}
