// The camera among solid things: what its controls are held by, and what goes through. How the sliding itself works is in core/solids.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import type { WorldMeta } from '../contracts';
import { Globe, plainTable } from '../core/globe';
import { into, open, outOf, type Open } from '../core/rooms';
import { laySolids, solidity, Surroundings, type Source } from '../core/solids';
import { allKits } from '../kits/found';
import { drawRooms, insideOf } from '../kits/rooms-drawn';
import { Indoors } from './indoors';
import { Rig, type Steer } from './rig';

const meta = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0, start: { pos: [0, 0], altitudeMiles: 10, headingDeg: 0, pitchDeg: -40 } } as unknown as WorldMeta;
const globe = new Globe(meta, plainTable()), LAND = 640, FT = 1 / 6000, idle: Steer = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
/** A house 80 ft wide, 40 deep and 30 high, in feet from its middle on the ground: x to the right and z to the front. */
const walls = ([a, b, c, d, e, f] = [-40, 0, -20, 40, 30, 20]) => {
  const q = (...p: number[][]) => [p[0], p[1], p[2], p[0], p[2], p[3]].flat();
  return [q([a, b, f], [d, b, f], [d, e, f], [a, e, f]), q([d, b, c], [a, b, c], [a, e, c], [d, e, c]), q([d, b, f], [d, b, c], [d, e, c], [d, e, f]), q([a, b, c], [a, b, f], [a, e, f], [a, e, c]), q([a, e, f], [d, e, f], [d, e, c], [a, e, c])].flat();
};
let lift: (() => void) | null = null;
/** A rig in front of a house at 0, 0 that looks north at its front. */
function stand(o: Open | null = null, pos: [number, number] = o ? [...o.house.pos] as [number, number] : [0, 0]) {
  const turn = o?.house.turn ?? 0, c = Math.cos(turn), s = Math.sin(turn);
  const source: Source = (a, put) => put(walls(), [c, 0, s], [0, 1, 0], [-s, 0, c], [(pos[0] - a.p[0]) * 6000, LAND - a.ft, (a.p[1] - pos[1]) * 6000]);
  lift = laySolids(source);
  let rig: Rig | undefined;
  const indoors = new Indoors(() => rig, () => LAND, () => false), mine = (rig = new Rig(meta, globe, indoors.groundFt, indoors.blocked));
  mine.solids = new Surroundings((a, b) => mine.way(a, b)); mine.gap = indoors.gap;
  const eye = () => [(mine.pos[0] - pos[0]) * 6000, mine.y * 6000 - LAND, (pos[1] - mine.pos[1]) * 6000];
  const set = (x: number, y: number, z: number, heading = 0, pitch = 0) => { mine.set({ p: [pos[0] + x * FT, pos[1] - z * FT], y: (y + LAND) * FT, heading, pitch }); indoors.settle(true); };
  const go = (st: Partial<Steer>, seconds: number, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { const from = mine.pos; mine.step(1 / 60, { ...idle, ...st }); if (st.ahead || st.side) indoors.usher(...mine.way(from, mine.pos)); indoors.settle(); each(); } };
  return { rig: mine, eye, set, go };
}
afterEach(() => { lift?.(); lift = null; solidity.on = true; open.now = null; open.indoors = false; });

describe('the camera among solid things', () => {
  it('stops at a wall on foot and in the air, and flies over the roof', () => {
    const a = stand();
    for (const y of [5.5, 20]) { a.set(0, y, 70); a.go({ ahead: 1 }, 8); expect(a.eye()[2], `at ${y} ft`).toBeGreaterThan(21); expect(a.eye()[2]).toBeLessThan(25); expect(a.eye()[1]).toBeCloseTo(y, 0); }
    a.set(0, 40, 70); a.go({ ahead: 1 }, 8); expect(a.eye()[2]).toBeLessThan(-25);
  });
  it('is stopped by a hand that drags the land, zooms or slides, and goes back the way it came', () => {
    const a = stand();
    a.set(0, 12, 60);
    a.rig.slide(0, 0, 0, 1e-4); const pull = 5e-4 / (60 - a.eye()[2]); // five feet of land
    for (let i = 0; i < 60; i++) { a.rig.slide(0, 0, 0, pull); expect(a.eye()[2]).toBeGreaterThan(21); }
    expect(a.eye()[2]).toBeLessThan(25);
    for (let i = 0; i < 8; i++) a.rig.slide(0, 0, 0, -pull);
    expect(a.eye()[2]).toBeGreaterThan(55);
  });
  it('lets every trip through, and one switch lets through everything', async () => {
    const a = stand();
    a.set(0, 8, 60);
    const trip = a.rig.flyTo([0, 60 * FT], { altitudeMiles: (LAND + 8) * FT }); a.go({}, 20); await trip;
    expect(a.eye()[2]).toBeCloseTo(-60, 0);
    solidity.on = false; a.set(0, 8, 60); a.go({ ahead: 1 }, 8);
    expect(a.eye()[2]).toBeLessThan(-25);
  });
  it('rests on a roof, and knows when somebody presses on to get down from it', () => {
    const a = stand();
    a.set(0, 70, 0); a.go({ climb: -1 }, 6);
    expect(a.eye()[1]).toBeCloseTo(35.5, 0); expect(a.rig.sunk).toBeGreaterThan(0.7);
    a.go({}, 6); expect(a.rig.sunk).toBeLessThan(0.1); expect(a.eye()[1]).toBeCloseTo(35.5, 0);
  });
  it('keeps nobody in who finds themselves inside', () => {
    const a = stand();
    for (const st of [{ ahead: 1 }, { side: 1 }, { climb: 1 }]) { a.set(5, 10, 3); a.go(st, 8); const [x, y, z] = a.eye(); expect(Math.abs(x) > 40 || Math.abs(z) > 20 || y > 30).toBe(true); }
  });
});

describe('a door with rooms behind it, in a solid wall', () => {
  const inn = (() => { const { kit, building } = insideOf('winespring-inn', allKits)!, steps = drawRooms(kit, building); for (;;) { const s = steps.next(); if (s.done) return s.value; } })();
  const opened = (): Open => (open.now = { name: inn.name, house: { id: 'inn', pos: [-1210, -640], turn: 0.6, elevFt: () => LAND }, plan: inn.plan, people: [], lap: 21900, gates: inn.gates.map(({ at, turn, w, h }) => ({ at, turn, w, h, open: 1, part: '' })) });
  it.each([[0, 5.5, 0], [4, 5.5, 0], [0, 18, -6], [-5, 20, -12], [8, 9, 0]])('takes in whoever comes at it from %s ft aside and %s ft up', (side, up, pitch) => {
    const o = opened(), a = stand(o), g = o.gates[0], far = 60, from = outOf(o, g.at[0] - Math.sin(g.turn) * far + Math.cos(g.turn) * side, g.at[2] + Math.cos(g.turn) * far + Math.sin(g.turn) * side);
    a.rig.set({ p: from, y: (LAND + up) * FT, heading: 0, pitch });
    const way = a.rig.way(from, outOf(o, g.at[0], g.at[2])); a.rig.heading = (Math.atan2(way[0], way[1]) * 180) / Math.PI;
    a.go({ ahead: 1 }, 10);
    expect(open.indoors, into(o, a.rig.pos).join()).toBe(true);
  });
  it('and the wall beside it takes in nobody', () => {
    const o = opened(), a = stand(o), from = outOf(o, 25, 70);
    a.rig.set({ p: from, y: (LAND + 6) * FT, heading: 0, pitch: 0 });
    const way = a.rig.way(from, outOf(o, 25, 20)); a.rig.heading = (Math.atan2(way[0], way[1]) * 180) / Math.PI;
    a.go({ ahead: 1 }, 6);
    expect(open.indoors).toBe(false); expect(into(o, a.rig.pos)[1]).toBeGreaterThan(20);
  });
});
