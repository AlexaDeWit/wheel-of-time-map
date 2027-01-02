import { afterEach, describe, expect, it } from 'vitest';
import type { WorldMeta } from '../contracts';
import { Globe, plainTable } from '../core/globe';
import { into, isInside, open, outOf, type Open } from '../core/rooms';
import { allKits } from '../kits/found';
import { EYE, footing, roomAt } from '../kits/rooms';
import { drawRooms, insideOf } from '../kits/rooms-drawn';
import { seeded } from '../layers/settlements/random';
import { Indoors } from './indoors';
import { Rig, type Steer } from './rig';

const meta = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0, start: { pos: [0, 0], altitudeMiles: 10, headingDeg: 0, pitchDeg: -40 } } as unknown as WorldMeta;
const globe = new Globe(meta, plainTable()), LAND = 640, idle: Steer = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
const inn = (() => { const { kit, building } = insideOf('winespring-inn', allKits)!, steps = drawRooms(kit, building); for (;;) { const s = steps.next(); if (s.done) return s.value; } })();

/** A room forty feet up with a door to a balcony, and behind it a court open to the sky. */
const high = (() => {
  const mat = 'whitestone' as const, box = (id: string, z: [number, number], y: [number, number]) => ({ id, name: id, x: [-10, 10] as [number, number], z, y, floor: { mat }, walls: { mat }, ceiling: { mat } });
  const steps = drawRooms(insideOf('winespring-inn', allKits)!.kit, { name: 'tower', inside: { says: [], build(r) { r.room({ ...box('study', [-10, 10], [40, 50]), spot: [0, 0, 0] }); r.room({ ...box('court', [-60, -11], [0, 60]), sky: true, spot: [-7, -50, 0, 30] }); r.door({ at: [0, 11], turn: 0, w: 5, h: 8, y: 40, out: 1, mat }); r.climb({ x: [-10, -4], z: [-60, -11], y: [30, 30], up: '+z', mat, smooth: true, unseen: true, thick: 0.7 }); } } }, 0);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
})();

/** The inn on a plain, turned as in Emond's Field, its walls 78 by 38 ft solid from outside. */
function stand(turn = Math.PI / 2, house = inn, half = [39, 19]) {
  const o: Open = { name: house.name, house: { id: 'inn', pos: [-1210, -640], turn, elevFt: () => LAND }, plan: house.plan, people: [], lap: 21900, gates: house.gates.map(({ at, turn, w, h }) => ({ at, turn, w, h, open: 1, part: '' })) };
  open.now = o;
  open.indoors = false;
  let rig: Rig | undefined;
  const indoors = new Indoors(() => rig, () => LAND, (p) => { const [x, z] = into(o, p); return Math.abs(x) < half[0] && Math.abs(z) < half[1]; });
  rig = new Rig(meta, globe, indoors.groundFt, indoors.blocked);
  const mine = rig, eye = () => { const [x, z] = into(o, mine.pos); return { x, z, y: mine.y * 6000 - LAND }; };
  const put = (x: number, z: number, y: number, heading: number) => { mine.set({ p: outOf(o, x, z), y: (y + LAND) / 6000, heading, pitch: 0 }); indoors.settle(true); };
  const face = (x: number, z: number) => { const a = mine.way(mine.pos, outOf(o, x, z)); mine.heading = (Math.atan2(a[0], a[1]) * 180) / Math.PI; };
  const go = (s: Partial<Steer>, seconds: number, each: () => void = () => {}, dt = 1 / 60) => { for (let i = 0; i < seconds / dt; i++) { mine.step(dt, { ...idle, ...s }); indoors.settle(); each(); } };
  /** Walks to a point and says if it got there. */
  const walkTo = (x: number, z: number, free = false) => { for (let i = 0; i < 1200; i++) { const at = eye(); if (Math.hypot(at.x - x, at.z - z) < 0.8) break; face(x, z); go({ ahead: 1, free }, 1 / 60); } const at = eye(); return Math.hypot(at.x - x, at.z - z) < 1; };
  return { o, rig: mine, indoors, eye, put, face, go, walkTo, room: () => { const { x, y, z } = eye(); return roomAt(o.plan, x, z, y - EYE)?.id; } };
}
afterEach(() => { open.now = null; open.indoors = false; open.close = 0; });

describe('high over the land', () => {
  it.each([['with the stick', false], ['with the keys', true]])('leaves one in the air past the end of a balcony, and lets one in again, %s', (_, free) => {
    const a = stand(0, high, [12, 12]);
    a.put(0, 0, 40 + EYE, 0);
    expect(a.walkTo(0, 14, free)).toBe(true); expect(open.indoors).toBe(false); expect(a.eye().y).toBeCloseTo(40 + EYE, 0);
    expect(a.walkTo(0, 30, free)).toBe(true); a.go({}, 4); expect(a.eye().y).toBeGreaterThan(42);
    expect(a.indoors.offer).toMatchObject({ in: false });
    const way = a.indoors.enter()!; let at = null, next; while ((next = way(0.1))) at = next;
    a.rig.lead(at!, 0); a.indoors.settle(true); expect(a.room()).toBe('study');
  });
  it('ends at the top of a court, also in line with a door', () => {
    const a = stand(0, high, [12, 12]);
    for (const x of [0, 8]) { a.put(x, -40, 50, 0); expect(open.indoors).toBe(true); a.put(x, -40, 90, 0); expect(open.indoors, `at ${x}`).toBe(false); }
  });
  it('sets one down on the gallery that a room names', () => { const a = stand(0, high, [12, 12]); a.put(0, 0, 40 + EYE, 0); expect(a.indoors.rooms.map((r) => r.id)).toEqual(['study', 'court']); const pose = a.indoors.spotIn('court')!; expect(pose.y * 6000 - LAND).toBeCloseTo(30 + EYE, 1); });
});
describe('indoors', () => {
  it.each([['with the stick', false], ['with the keys', true]])('walks in at the front door and through the house, %s', (_, free) => {
    const a = stand();
    a.put(1, 40, EYE, 0);
    expect(open.indoors).toBe(false);
    expect(a.walkTo(0, 24, free)).toBe(true);
    expect(a.walkTo(0, 13, free)).toBe(true);
    expect(open.indoors).toBe(true);
    expect(a.eye().y).toBeCloseTo(1 + EYE, 1);
    for (const [x, z, room] of [[-3, -7, 'common'], [-13, -9.5, 'common'], [-18, -9.5, 'passage'], [-24, -9.5, 'kitchen'], [-24, -15, 'kitchen']] as const) { expect(a.walkTo(x, z, free), `${x}, ${z}`).toBe(true); expect(a.room()).toBe(room); }
    expect(a.walkTo(-25, -24, free)).toBe(true); // out by the yard
    expect(open.indoors).toBe(false);
  });
  it('climbs the stairs to the guest rooms, and goes down to the cellar', () => {
    const a = stand();
    a.put(0, 10, 1 + EYE, 0);
    for (const [x, z] of [[-1, -8], [0, -15.6], [21, -15.6], [22, -6], [22, -0.5], [-3.4, -0.5], [-3.4, 6]]) expect(a.walkTo(x, z), `${x}, ${z} from ${JSON.stringify(a.eye())}`).toBe(true);
    expect(a.room()).toBe('front-room');
    expect(a.eye().y).toBeCloseTo(12.8 + EYE, 1);
    a.put(-18, -9, 1 + EYE, 0);
    expect(a.walkTo(-18, 7)).toBe(true);
    a.go({}, 0.5);
    expect(a.room()).toBe('cellar');
    expect(a.eye().y).toBeCloseTo(-7.5 + EYE, 1);
  });
  it('never lets anyone through a wall, a floor or a ceiling, however they steer', () => {
    const a = stand(), chance = seeded(5), rooms = new Set<string>();
    for (const r of a.o.plan.rooms) {
      const [x0, x1] = [Math.min(...r.corners.map((c) => c[0])), Math.max(...r.corners.map((c) => c[0]))], [z0, z1] = [Math.min(...r.corners.map((c) => c[1])), Math.max(...r.corners.map((c) => c[1]))];
      for (let tries = 0; tries < 50; tries++) { const x = x0 + (x1 - x0) * chance(), z = z0 + (z1 - z0) * chance(); if (footing(a.o.plan, x, z, r.y[0] + EYE)?.free) { a.put(x, z, r.y[0] + EYE, chance() * 360); break; } }
      let out = false;
      for (let i = 0; i < 24; i++) {
        const s = { ahead: chance() < 0.8 ? 1 : -1, side: chance() * 2 - 1, turn: chance() * 2 - 1, climb: chance() < 0.2 ? chance() * 2 - 1 : 0, free: chance() < 0.5, fast: chance() < 0.3 ? 3 : 1 };
        a.go(s, 1, () => {
          const at = a.eye();
          if (!open.indoors) { // only ever by a door
            if (!out) expect(a.o.gates.some((g) => Math.hypot(at.x - g.at[0], at.z - g.at[2]) < 40), JSON.stringify(at)).toBe(true);
            out = true;
            return;
          }
          const here = roomAt(a.o.plan, at.x, at.z, at.y);
          if (here) rooms.add(here.id);
          expect(isInside(a.o, at.x, at.z, at.y), JSON.stringify(at)).toBe(true);
          const f = footing(a.o.plan, at.x, at.z, at.y)!;
          expect(at.y, JSON.stringify(at)).toBeLessThan(Math.max(f.top, f.floor + EYE + 0.3) + 0.01);
          expect(at.y, JSON.stringify(at)).toBeGreaterThan(f.floor + EYE * 0.55);
        }, chance() < 0.2 ? 0.1 : 1 / 60); // and on a machine that stutters
        if (!open.indoors) break;
      }
    }
    expect(rooms.size).toBe(a.o.plan.rooms.length);
  }, 60_000);
  it('leaves by pushing up against the ceiling, by keys or a pinch, but not by looking in a high corner', () => {
    const a = stand();
    a.put(0, 10, 1 + EYE, 0);
    a.go({ ahead: 1 }, 2);
    expect(a.indoors.pressed).toBe(false);
    a.go({ climb: 1 }, 3);
    expect(a.indoors.pressed).toBe(true);
    a.put(0, 10, 1 + EYE, 0);
    a.rig.bump = 0;
    for (let i = 0; i < 20; i++) a.rig.zoom(0.1);
    expect(a.indoors.pressed).toBe(true);
    for (const r of a.o.plan.rooms) { // and there is a free doorstep from every room
      const [x, z] = r.corners.reduce((s, c) => [s[0] + c[0] / r.corners.length, s[1] + c[1] / r.corners.length], [0, 0]);
      a.put(x, z, r.y[0] + EYE, 0);
      expect(open.indoors, r.id).toBe(true);
      const step = a.indoors.doorstep()!, [u, v] = into(a.o, step.p);
      expect(Math.abs(u) < 39 && Math.abs(v) < 19).toBe(false);
      a.rig.place(step.p, 0, step.heading, 0); a.indoors.settle(true);
      expect(open.indoors).toBe(false);
      expect(a.eye().y).toBeCloseTo(EYE, 1);
      a.go({ ahead: 1 }, 1); // one looks away from the house
      const [u1, v1] = into(a.o, a.rig.pos);
      expect(Math.hypot(u1, v1)).toBeGreaterThan(Math.hypot(u, v));
    }
  });
  it('lets no hand, wheel, compass or double tap carry one through a wall', () => {
    const a = stand(), chance = seeded(9);
    for (const r of a.o.plan.rooms) for (let tries = 0; tries < 30; tries++) {
      const [x, z] = r.corners.reduce((s, c, _, { length }) => [s[0] + c[0] / length, s[1] + c[1] / length], [0, 0]), u = x + (chance() - 0.5) * 8, v = z + (chance() - 0.5) * 6, f = footing(a.o.plan, u, v, r.y[0] + EYE);
      if (!f?.free || f.floor > r.y[0] + 1 || roomAt(a.o.plan, u, v, r.y[0] + EYE)?.id !== r.id) continue;
      a.put(u, v, r.y[0] + EYE, chance() * 360);
      a.rig.pitch = -40 * chance();
      const here = a.eye(), at = [chance() * 2 - 1, -chance()] as const, g = a.rig.grip(...at);
      a.rig.zoom(0.1, g.elevFt); a.rig.put(g, ...at); a.rig.orbit(90, 0); a.indoors.settle();
      expect(Math.hypot(a.eye().x - here.x, a.eye().z - here.z)).toBeLessThan(0.01);
      expect(a.rig.holds(...at)).toBe(false);
      void a.rig.stepTo(g.p);
      for (let i = 0; i < 240; i++) { const was = a.eye(); a.rig.step(1 / 60, idle); a.indoors.settle(); const to = a.eye(), n = 20; // no wall between two frames, though a table’s corner may be
        for (let k = 0; k <= n; k++) { const q = footing(a.o.plan, was.x + ((to.x - was.x) * k) / n, was.z + ((to.z - was.z) * k) / n, to.y, f.floor); expect(!open.indoors || q, `${r.id} ${JSON.stringify([here, to])}`).toBeTruthy(); } }
      a.rig.stop();
    }
  });
  it('knows who is in there when the rooms come to be round them, and keeps them in while in the thickness of a wall', () => {
    const a = stand(), o = a.o;
    a.put(5, 0, 1 + EYE, 0);
    open.now = null; a.indoors.settle();
    expect(open.indoors).toBe(false);
    open.now = o; a.indoors.settle();
    expect(open.indoors).toBe(true);
    expect(a.indoors.offer).toMatchObject({ in: true });
    a.rig.set({ p: outOf(o, 19.5, 8), y: a.rig.y, heading: 0, pitch: 0 }); a.indoors.settle(); // between the common room and the dining room
    expect(open.indoors).toBe(true);
    a.face(5, 8); a.go({ ahead: 1 }, 0.5);
    expect(a.room()).toBe('common');
  });
  it('offers the door to whoever stands before it, and takes them in', () => {
    const a = stand(0.7);
    a.put(12, 45, EYE, 77);
    expect(a.indoors.offer).toEqual({ in: false, house: 'The Winespring Inn' });
    const ride = a.indoors.enter()!;
    let n = 0, was = a.eye();
    for (let next = ride(1 / 60); next; next = ride(1 / 60)) { a.rig.lead(next, 1 / 60); a.indoors.settle(); const at = a.eye(); expect(Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z)).toBeLessThan(1.4); was = at; expect(++n).toBeLessThan(600); }
    expect(open.indoors).toBe(true);
    expect(a.room()).toBe('common');
    expect(a.indoors.offer).toMatchObject({ in: true, room: 'The common room' });
    const ahead = a.eye(); a.go({ ahead: 1 }, 0.5); // looking into the room
    expect(a.eye().z).toBeLessThan(ahead.z);
    a.put(0, 200, EYE, 0);
    expect(a.indoors.offer).toBe(null);
    a.put(0, 40, 80, 0);
    expect(a.indoors.offer).toBe(null);
  });
  it.each([['with the stick', false], ['with the keys', true]])('walks round people and not through them, %s, and always gets away', (_, free) => {
    const a = stand(), body = { x: 0, y: 1, z: 4 };
    a.o.people.push(body);
    a.put(0, 12, 1 + EYE, 0); a.face(0, -8);
    let near = Infinity; const away = () => { const { x, z } = a.eye(); near = Math.min(near, Math.hypot(x - body.x, z - body.z)); };
    a.go({ ahead: 1, free }, 4, away);
    expect(near).toBeGreaterThan(1.2); expect(near).toBeLessThan(4);
    const { x, z } = a.eye(); body.x = x; body.z = z - 0.5; // somebody has come right up, which they shouldn't
    a.face(x, z + 20); a.go({ ahead: 1, free }, 1.5);
    expect(a.eye().z).toBeGreaterThan(z + 1.5);
    body.y = -7.5; body.x = 0; body.z = 4; // in the cellar below they are in nobody's way
    a.put(0, 12, 1 + EYE, 0); expect(a.walkTo(0, 0, free)).toBe(true);
  });
  it('stays out where no door is open, and above the roof', () => {
    const a = stand();
    a.put(-15, 30, EYE, 0);
    a.face(-15, 0); a.go({ ahead: 1 }, 5, () => { const { x, z } = a.eye(); expect(open.indoors || (Math.abs(x) < 38.9 && Math.abs(z) < 18.9)).toBe(false); }); // one slides along the wall, and round the corner
    a.put(0, 30, 60, 0);
    a.face(0, 0); a.go({ ahead: 1, free: true }, 2);
    expect(open.indoors).toBe(false);
    expect(a.eye().y).toBeGreaterThan(30);
  });
});
