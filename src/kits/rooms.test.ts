import { describe, expect, it } from 'vitest';
import { allKits } from './found';
import { common } from './common';
import { Raise } from './format';
import { raiseBuilding } from './plots';
import { EYE, footing, inBox, roomAt, Rooms, type Plan } from './rooms';
import { drawRooms, type RoomsDrawn } from './rooms-drawn';
import { formOf, modelled } from './shapes';
import { START } from '../story/when';
import { seeded } from '../layers/settlements/random';

const all = allKits.flatMap((kit) => kit.buildings.filter((b) => b.inside).map((building) => ({ kit, building, inside: building.inside! }))), drawn = new Map<string, RoomsDrawn>();
const draw = (i: (typeof all)[number]) => { let d = drawn.get(i.building.id); if (!d) { const steps = drawRooms(i.kit, { name: i.building.name, inside: i.inside }); for (;;) { const s = steps.next(); if (s.done) { d = s.value; break; } } drawn.set(i.building.id, d); } return d; };

const STEP = 0.5;
type Spot = { x: number; z: number; floor: number };
/** Every spot that somebody can walk to from a point, in steps of half a foot. */
function walked(plan: Plan, from: Spot, until: (s: Spot, out: boolean) => boolean = () => false): Spot[] {
  const seen = new Map<string, Spot>(), todo: Spot[] = [from];
  while (todo.length) {
    const at = todo.pop()!, f = footing(plan, at.x, at.z, at.floor + EYE);
    if (!f?.free) continue;
    const spot = { ...at, floor: f.floor }, key = `${at.x},${at.z},${Math.round(f.floor / 2)}`;
    if (seen.has(key)) continue;
    seen.set(key, spot);
    if (until(spot, f.out)) return [...seen.values()];
    for (const [a, b] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) todo.push({ x: at.x + a, z: at.z + b, floor: f.floor });
  }
  return [...seen.values()];
}
const round = (v: number) => Math.round(v / STEP) * STEP;
const before = ({ at, turn }: RoomsDrawn['gates'][number], out: number): Spot => ({ x: round(at[0] - Math.sin(turn) * out), z: round(at[2] + Math.cos(turn) * out), floor: at[1] });

describe.each(all.map((i) => [i.building.id, i] as const))('the rooms of %s', (_, it_) => {
  const { kit, building, inside } = it_;
  it('can all be walked to from its front door, and out of again', () => {
    const { plan, gates } = draw(it_), spots = walked(plan, before(gates[0], 2));
    const reached = new Map(spots.map((s) => [roomAt(plan, s.x, s.z, s.floor)?.id, s]));
    for (const r of plan.rooms) {
      const s = reached.get(r.id);
      expect(s, `no way into ${r.id}`).toBeTruthy();
      let out = false;
      walked(plan, s!, (_, is) => (out ||= is));
      expect(out, `no way out of ${r.id} from ${JSON.stringify(s)}`).toBe(true);
    }
    for (const g of gates) expect(spots.some((s) => Math.hypot(s.x - before(g, 1).x, s.z - before(g, 1).z) < 1), 'a door that leads nowhere').toBe(true);
  }, 30_000);
  it('fit in the room there is on the card', () => {
    const { skins, shells, plan } = draw(it_), bytes = skins.reduce((n, s) => n + s.at.byteLength + s.out.byteLength + s.light.byteLength, shells.reduce((n, s) => n + s.at.byteLength, 0));
    expect(bytes / 1e6).toBeLessThan(12);
    // What one sees at once: with a building in parts, only those within two doors.
    for (const near of Object.values(plan.sees)) {
      const drawn = skins.filter((s) => near.includes(s.part));
      expect(drawn.length).toBeLessThan(48);
      expect(drawn.reduce((n, s) => n + s.at.length / 9, 0)).toBeLessThan(130_000);
    }
    for (const s of skins) for (const v of s.at) if (!Number.isFinite(v)) throw new Error(`${s.mat} has a corner nowhere`);
  });
  it('are shut all round, but for their windows and doors', () => {
    const { plan, shells } = draw(it_), shell = Float32Array.from(shells.flatMap((s) => [...s.at])), chance = seeded(7), holes = (() => { const list: { at: readonly [number, number]; turn: number; w: number; h: number; y: number }[] = []; collect(inside, kit, list); return list; })();
    let seen = 0;
    for (const r of plan.rooms) for (let i = 0; i < 40; i++) {
      const xs = r.corners.map((c) => c[0]), zs = r.corners.map((c) => c[1]), mid = (a: number[]) => Math.min(...a) + (Math.max(...a) - Math.min(...a)) * (0.2 + 0.6 * chance());
      const eye = [mid(xs), r.y[0] + 2 + 5 * chance(), mid(zs)], turn = chance() * 6.283, tilt = Math.asin(chance() * 2 - 1), to = [Math.cos(turn) * Math.cos(tilt), Math.sin(tilt), Math.sin(turn) * Math.cos(tilt)];
      const far = firstHit(shell, eye, to);
      if (far < Infinity) continue;
      // Then it goes out by a hole.
      const through = holes.some((h) => { const c = Math.cos(h.turn), s = Math.sin(h.turn), fall = -to[0] * s + to[2] * c, t = (-(eye[0] - h.at[0]) * -s - (eye[2] - h.at[1]) * c) / fall; if (!(t > 0)) return false; const [u] = inBox({ x: h.at[0], z: h.at[1], turn: h.turn }, eye[0] + to[0] * t, eye[2] + to[2] * t), y = eye[1] + to[1] * t; return Math.abs(u) < h.w / 2 + 2 && y > h.y - 2 && y < h.y + h.h + 2; });
      expect(through, `a gap in ${r.id}, from ${eye.map((v) => v.toFixed(1))} towards ${to.map((v) => v.toFixed(2))}`).toBe(true);
      seen++;
    }
    expect(seen).toBeLessThan(plan.rooms.length * 12);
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
