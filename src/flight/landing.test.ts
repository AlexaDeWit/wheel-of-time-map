import { afterEach, describe, expect, it } from 'vitest';
import type { Ctx, Place, WorldMeta, XY } from '../contracts';
import { footprints, isBlocked, setFootprint, setWays } from '../layers/settlements/footprint';
import { Globe, plainTable } from '../core/globe';
import { planTown, type Town } from '../layers/settlements/plan';
import { Walkable } from '../layers/settlements/spot';
import { Landing } from './landing';
import { MIN_CLEAR, Rig } from './rig';

const bounds = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0 }, globe = new Globe(bounds, plainTable());
const places = [
  { id: 'white-tower', type: 'monument', pos: [0, 0], importance: 1 }, { id: 'tar-valon', type: 'city', pos: [0, 0], importance: 1 },
  { id: 'tear-city', type: 'city', pos: [100, -1506.3], importance: 1 }, { id: 'stone-of-tear', type: 'fortress', pos: [100, -1505.9], importance: 1 },
  { id: 'hamlet', type: 'village', pos: [300, 0], importance: 4 },
] as unknown as Place[];
const landAt = async (from: XY, p?: XY) => {
  const rig = new Rig({ ...bounds, start: { pos: from, altitudeMiles: 3, headingDeg: 0, pitchDeg: -89 } } as unknown as WorldMeta, globe, () => 0);
  const l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land(p);
  for (let i = 0; i < 2600; i++) { l.update(1 / 60, true); rig.step(1 / 60, { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 }); await Promise.resolve(); }
  await trip;
  expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
  return rig.pos;
};
const from = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('landing', () => {
  it('picks the town below', async () => expect(from(await landAt([300.5, 0.5]), [300, 0])).toBeLessThan(0.01));
  it('keeps to the spot where there is no town', async () => expect(from(await landAt([600, 0]), [600, 0])).toBeLessThan(0.2));
  it('stays out of great buildings', async () => {
    expect(from(await landAt([0, 0]), [0, 0])).toBeGreaterThan(0.2);
    expect(from(await landAt([0, 0], [0, -0.13]), [0, 0])).toBeGreaterThan(0.2);
    expect(from(await landAt([100, -1506.3]), [100, -1505.9])).toBeGreaterThan(0.8);
    expect(from(await landAt([100, -1505.9]), [100, -1505.9])).toBeLessThan(0.03); // on the terrace of the Stone
  });
});

describe('streets', () => {
  const rigAt = (pos: XY, altitudeMiles: number, blocked?: (p: XY) => boolean) =>
    new Rig({ ...bounds, start: { pos, altitudeMiles, headingDeg: 0, pitchDeg: -60 } } as unknown as WorldMeta, globe, () => 0, blocked);
  const still = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
  const play = async (rig: Rig, l: Landing, seconds: number, steer = still) => {
    for (let i = 0; i < seconds * 60; i++) { l.update(1 / 60, steer === still); rig.step(1 / 60, steer); if (i % 10 === 0) await Promise.resolve(); }
  };
  const ways = { blocked: () => false, spot: () => ({ pos: [300.1, 0.05] as XY, headingDeg: 120, miles: 0.1 }) };
  afterEach(() => { setWays('hamlet', null); footprints.clear(); });

  it('lands on the open spot a town names, looking along its street', async () => {
    setWays('hamlet', ways);
    const rig = rigAt([300, -1], 2), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300, 0]);
    await play(rig, l, 6);
    await trip;
    expect(from(rig.pos, [300.1, 0.05])).toBeLessThan(1e-6);
    expect(rig.heading).toBeCloseTo(120);
  });
  it('waits above a town until its streets are known, but not for ever', async () => {
    for (const comes of [true, false]) {
      const rig = rigAt([700, 0], 30), l = new Landing({ world: { places } } as unknown as Ctx, rig);
      let landed = false;
      void l.land([300, 0]).then(() => { landed = true; });
      await play(rig, l, 8);
      expect(from(rig.pos, [300, 0])).toBeLessThan(5);
      if (comes) setWays('hamlet', ways);
      await play(rig, l, comes ? 6 : 34);
      expect(landed).toBe(true);
      expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
      setWays('hamlet', null);
    }
  });
  it('waits for the houses too, and not only for their plan', async () => {
    let stands = false;
    setWays('hamlet', { ...ways, built: () => stands });
    const rig = rigAt([700, 0], 30), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300, 0]);
    await play(rig, l, 12);
    expect(rig.clear).toBeGreaterThan(0.2);
    expect(l.waitsFor?.id).toBe('hamlet');
    stands = true;
    await play(rig, l, 6);
    await trip;
    expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
    expect(l.waitsFor).toBeNull();
  });
  it('remembers where one wanted to go while one looks round up there, and forgets it when one flies off', async () => {
    for (const leaves of [false, true]) {
      const rig = rigAt([700, 0], 30), l = new Landing({ world: { places } } as unknown as Ctx, rig);
      let over = false;
      void l.land([300, 0]).then(() => { over = true; });
      await play(rig, l, 8);
      l.held(); rig.stop(); rig.look(40, 0);
      if (leaves) rig.place([320, 0], 1, 0, -20);
      await play(rig, l, 1);
      setWays('hamlet', ways);
      await play(rig, l, 6);
      expect(over).toBe(true);
      if (leaves) expect(rig.clear).toBeGreaterThan(0.5); else expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
      setWays('hamlet', null);
    }
  });
  it('sets nobody down in the middle of a drag', async () => {
    const rig = rigAt([300, -1], 2), l = new Landing({ world: { places } } as unknown as Ctx, rig), busy = { ...still };
    void l.land([300, 0]);
    await play(rig, l, 1);
    setWays('hamlet', ways);
    await play(rig, l, 3, busy); // any steering but `still` counts as a hand on the map
    expect(rig.clear).toBeGreaterThan(0.2);
    await play(rig, l, 6);
    expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
  });
  it('lets someone out of a house that is built round them', async () => {
    const rig = rigAt([300, 0], MIN_CLEAR, isBlocked), l = new Landing({ world: { places } } as unknown as Ctx, rig);
    await play(rig, l, 1);
    setWays('hamlet', { blocked: (p) => from(p, [300, 0]) < 0.02, spot: ways.spot });
    await play(rig, l, 2);
    expect(from(rig.pos, [300, 0])).toBeGreaterThan(0.02);
  });
  it('lets go when a hand takes over while waiting', async () => {
    const rig = rigAt([300, -1], 2), l = new Landing({ world: { places } } as unknown as Ctx, rig);
    let done = false;
    void l.land([300, 0]).then(() => { done = true; });
    await play(rig, l, 0.3);
    l.cancel(); rig.stop();
    await play(rig, l, 4);
    expect(done).toBe(true);
    expect(rig.clear).toBeGreaterThan(0.1);
  });
  it('faces the White Tower', async () => {
    setWays('tar-valon', { blocked: () => false, spot: () => ({ pos: [0.1, -0.4], headingDeg: 200, miles: 0 }) });
    const rig = rigAt([0, -1], 2), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([0, 0]);
    await play(rig, l, 6);
    await trip;
    setWays('tar-valon', null);
    expect(rig.heading).toBeCloseTo(360 - 14.04, 1);
  });
  it.each([5, 21, 45, 61, 90])('keeps clear of a wall at %i degrees to it, without trembling', async (deg) => {
    const wall = (p: XY) => p[1] > 0.01 && p[1] < 0.03;
    const rig = rigAt([0, 0], MIN_CLEAR, wall), l = new Landing({ world: { places: [] } } as unknown as Ctx, rig);
    rig.heading = 90 - deg;
    let nearest = Infinity, tremble = 0, y = 0;
    await play(rig, l, 8, { ...still, ahead: 1 });
    for (let i = 0; i < 300; i++) { y = rig.pos[1]; rig.step(1 / 60, { ...still, ahead: 1 }); nearest = Math.min(nearest, 0.01 - rig.pos[1]); tremble = Math.max(tremble, Math.abs(rig.pos[1] - y)); }
    if (deg > 5) expect(rig.pos[1]).toBeGreaterThan(0.007);
    expect(nearest * 6000).toBeGreaterThan(6);
    expect(tremble * 6000).toBeLessThan(deg > 5 ? 0.25 : 0.5);
    if (deg < 80) expect(rig.pos[0]).toBeGreaterThan(0.01);
    void rig.stepTo([rig.pos[0], 0.1]);
    await play(rig, l, 3);
    expect(rig.pos[1]).toBeLessThan(0.01);
  });
  it('goes through an alley, stops in a corner and gets out of a house', async () => {
    const alley = (p: XY) => Math.abs(p[0]) > 0.0009 && p[1] > 0.005, corner = (p: XY) => p[1] > 0.01 || p[0] > 0.01;
    const walker = async (blocked: (p: XY) => boolean, pos: XY, heading: number) => {
      const rig = rigAt(pos, MIN_CLEAR, blocked), l = new Landing({ world: { places: [] } } as unknown as Ctx, rig);
      rig.heading = heading;
      await play(rig, l, 8, { ...still, ahead: 1 });
      return rig.pos;
    };
    expect((await walker(alley, [0, 0], 0))[1]).toBeGreaterThan(0.02);
    expect(corner(await walker(corner, [0, 0], 50))).toBe(false);
    expect((await walker((p) => Math.abs(p[1]) < 0.01, [0, 0], 0))[1]).toBeGreaterThan(0.01);
  });
  it('never jumps, sticks or enters a house among scattered houses', async () => {
    const boxes = Array.from({ length: 60 }, (_, i) => ({ x: ((i * 37) % 60) * 0.0025 - 0.075, y: ((i * 23) % 60) * 0.0025 - 0.075, a: i * 0.7, w: 0.002 + (i % 4) * 0.0008 }));
    const solid = (p: XY) => boxes.some((b) => {
      const u = p[0] - b.x, v = p[1] - b.y;
      if (Math.abs(u) + Math.abs(v) > 0.01) return false;
      const c = Math.cos(b.a), s = Math.sin(b.a);
      return Math.abs(u * c + v * s) < b.w && Math.abs(v * c - u * s) < b.w * 0.6;
    });
    let most = 0, stuck = 0, entered = 0;
    for (let k = 0; k < 40; k++) {
      const rig = rigAt([((k * 13) % 80) * 0.0015 - 0.06, ((k * 29) % 80) * 0.0015 - 0.06], MIN_CLEAR, solid);
      let out = !solid(rig.pos);
      for (let i = 0; i < 400; i++) {
        rig.heading = k * 31 + Math.floor(i / 100) * 100;
        const was = rig.pos;
        rig.step(1 / 60, { ...still, ahead: 1 });
        most = Math.max(most, from(rig.pos, was));
        if (solid(rig.pos)) { if (out) entered++; } else out = true;
      }
      const end = rig.pos;
      let moved = 0;
      for (let h = 0; h < 360; h += 30) { rig.heading = h; for (let i = 0; i < 30; i++) rig.step(1 / 60, { ...still, ahead: 1 }); moved = Math.max(moved, from(rig.pos, end)); }
      if (moved < 2 / 6000) stuck++;
    }
    expect({ stuck, entered }).toEqual({ stuck: 0, entered: 0 });
    expect(most * 6000).toBeLessThan(1);
  });
  /** Walks 15 seconds one way from a point in feet, z south. */
  const stroll = (town: Walkable, x: number, z: number, heading: number) => {
    const rig = rigAt([x / 6000, -z / 6000], MIN_CLEAR, (p) => town.solid(p[0] * 6000, -p[1] * 6000)), start = rig.pos, h = (heading * Math.PI) / 180;
    rig.heading = heading;
    let side = 0, turns = 0;
    for (let i = 0; i < 900; i++) {
      const was = rig.pos;
      rig.step(1 / 60, { ...still, ahead: 1 });
      const now = ((rig.pos[0] - was[0]) * Math.cos(h) - (rig.pos[1] - was[1]) * Math.sin(h)) * 6000;
      if (Math.abs(now) > 0.05) { if (now * side < 0) turns++; side = now; }
    }
    return { turns, feet: from(rig.pos, start) * 6000 };
  };
  const plan = (p: object) => new Walkable(planTown({ pos: [0, 0], ...p } as unknown as Place, { roads: [0, 2.5], blocked: () => false }));
  it('stands still in a tight corner of a town instead of trembling', () => {
    const town = plan({ id: 'emonds-field', type: 'village', importance: 1, culture: 'andor' });
    for (let k = 0; k < 9; k++) expect(stroll(town, 462.7 + (k % 3), 19.7 + Math.floor(k / 3), 224.2).turns).toBeLessThan(10);
  });
  it('walks on past a corner that sends one back a step', () => {
    // Houses round two corners of a town: x and z from the start, their turn, width and depth.
    const corners: [number, number, number[][]][] = [
      [195.4, 200, [[-187.2, 418.5, 1.5708, 64.4, 32], [0.6, -85.6, 1.5708, 64.4, 32], [0.6, 214.4, 1.5708, 64.4, 32], [0.6, 376.7, 1.5708, 64.4, 32], [-91.2, 41.8, -1.5708, 64.4, 32], [-91.2, 114.9, -1.5708, 64.4, 32], [-91.2, 266.3, -1.5708, 64.4, 32], [-91.2, 405.3, -1.5708, 64.4, 32], [-145.6, 189.5, 3.1416, 64.4, 32]]],
      [285.6, 250, [[3.5, -1.6, 1.5708, 64.4, 32], [99.5, 28.5, -1.5708, 64.4, 32], [-71.8, -18.8, -1.5708, 56.8, 56.8], [-71.8, -107.8, -1.5708, 56.8, 56.8]]],
    ];
    for (const [heading, feet, houses] of corners) { // most starts nearby get past
      const town = new Walkable({ homes: [], parts: [], streets: [], lanes: [], radius: 1000, solid: houses.map(([x, z, turn, w, d]) => ({ x, z, turn, w, d })) } as unknown as Town);
      const past = Array.from({ length: 9 }, (_, k) => stroll(town, (k % 3) - 1, Math.floor(k / 3) - 1, heading).feet > feet);
      expect(past.filter(Boolean).length).toBeGreaterThan(5);
    }
  });
  it('waits again for a town that was visited before and left', async () => {
    setFootprint('hamlet', { pos: [300, 0], houses: 0.1, fields: 0.1, toward: [] });
    const rig = rigAt([700, 0], 30), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300, 0]);
    await play(rig, l, 7);
    setWays('hamlet', ways);
    await play(rig, l, 6);
    await trip;
    expect(from(rig.pos, [300.1, 0.05])).toBeLessThan(1e-6);
  });
  it('keeps to a point that was picked outside the streets', async () => {
    setWays('hamlet', { blocked: () => false, spot: () => ({ pos: [300, 0], headingDeg: 0, miles: 0.5 }) });
    const rig = rigAt([300.5, -0.1], 0.3), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300.5, 0]);
    await play(rig, l, 5);
    await trip;
    expect(from(rig.pos, [300.5, 0])).toBeLessThan(1e-6);
  });
  it('finds a town that moved off the water while it was being laid out', async () => {
    const rig = rigAt([700, 0], 30), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300, 0]);
    await play(rig, l, 7);
    setWays('hamlet', { blocked: () => false, spot: (p) => from(p, [300.9, 0]) < 0.1 ? { pos: [300.9, 0], headingDeg: 0, miles: 0 } : null });
    setFootprint('hamlet', { pos: [300.9, 0], houses: 0.1, fields: 0.1, toward: [] });
    await play(rig, l, 6);
    await trip;
    expect(from(rig.pos, [300.9, 0])).toBeLessThan(1e-6);
  });
  it('turns from a wall to look down the street', async () => {
    setWays('hamlet', { blocked: (p) => Math.abs(p[1]) > 0.005, spot: () => ({ pos: [300, 0], headingDeg: 10, miles: 0 }) });
    const rig = rigAt([300, -1], 1, isBlocked), l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land([300, 0]);
    await play(rig, l, 8);
    await trip;
    expect(Math.abs(Math.sin((rig.heading * Math.PI) / 180))).toBeGreaterThan(0.97);
  });
  it('puts someone who came down through a roof into the street', async () => {
    setWays('hamlet', { blocked: (p) => from(p, [300, 0]) < 0.02, spot: ways.spot });
    const rig = rigAt([300, 0], MIN_CLEAR, isBlocked), l = new Landing({ world: { places } } as unknown as Ctx, rig);
    await play(rig, l, 2);
    expect(from(rig.pos, [300, 0])).toBeGreaterThan(0.02);
    expect(from(rig.pos, [300, 0])).toBeLessThan(0.03);
  });
});
