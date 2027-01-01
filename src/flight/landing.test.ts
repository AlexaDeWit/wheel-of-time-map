import { afterEach, describe, expect, it } from 'vitest';
import type { Ctx, Place, WorldMeta, XY } from '../contracts';
import { footprints, isBlocked, setFootprint, setWays } from '../layers/settlements/footprint';
import { Landing } from './landing';
import { MIN_CLEAR, Rig } from './rig';

const places = [
  { id: 'white-tower', type: 'monument', pos: [0, 0], importance: 1 }, { id: 'tar-valon', type: 'city', pos: [0, 0], importance: 1 },
  { id: 'tear-city', type: 'city', pos: [100, -1506.3], importance: 1 }, { id: 'stone-of-tear', type: 'fortress', pos: [100, -1505.9], importance: 1 },
  { id: 'hamlet', type: 'village', pos: [300, 0], importance: 4 },
] as unknown as Place[];
const landAt = async (from: XY, p?: XY) => {
  const rig = new Rig({ xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, start: { pos: from, altitudeMiles: 3, headingDeg: 0, pitchDeg: -89 } } as unknown as WorldMeta, () => 0);
  const l = new Landing({ world: { places } } as unknown as Ctx, rig), trip = l.land(p);
  for (let i = 0; i < 900; i++) { l.update(1 / 60, true); rig.step(1 / 60, { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 }); await Promise.resolve(); }
  await trip;
  expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
  return rig.pos;
};
const from = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('landing', () => {
  it('picks the town below', async () => expect(from(await landAt([300.5, 0.5]), [300, 0])).toBeLessThan(0.01));
  it('keeps to the spot where there is no town', async () => expect(from(await landAt([600, 0]), [600, 0])).toBeLessThan(0.2));
  it('stays out of great buildings', async () => {
    expect(from(await landAt([0, 0]), [0, 0])).toBeGreaterThan(0.4);
    expect(from(await landAt([0, 0], [0, -0.15]), [0, 0])).toBeGreaterThan(0.4);
    expect(from(await landAt([100, -1506.3]), [100, -1505.9])).toBeGreaterThan(0.8);
  });
});

describe('streets', () => {
  const rigAt = (pos: XY, altitudeMiles: number, blocked?: (p: XY) => boolean) =>
    new Rig({ xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, start: { pos, altitudeMiles, headingDeg: 0, pitchDeg: -60 } } as unknown as WorldMeta, () => 0, blocked);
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
      await play(rig, l, 6);
      expect(landed).toBe(true);
      expect(rig.clear).toBeCloseTo(MIN_CLEAR, 5);
      setWays('hamlet', null);
    }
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
