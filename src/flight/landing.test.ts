import { afterEach, describe, expect, it } from 'vitest';
import type { Ctx, Place, WorldMeta, XY } from '../contracts';
import { footprints, setWays } from '../layers/settlements/footprint';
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
  it('stops walkers at a wall, slides along it, and lets them out of a house', async () => {
    const wall = (p: XY) => p[1] - p[0] * 0.4 > 0.01 && p[1] - p[0] * 0.4 < 0.03;
    const rig = rigAt([0, 0], MIN_CLEAR, wall), l = new Landing({ world: { places: [] } } as unknown as Ctx, rig);
    await play(rig, l, 15, { ...still, ahead: 1 });
    expect(wall(rig.pos)).toBe(false);
    expect(rig.pos[1] - rig.pos[0] * 0.4).toBeLessThan(0.01);
    expect(rig.pos[0]).toBeGreaterThan(0.005);
    void rig.stepTo([rig.pos[0], rig.pos[1] + 0.1]);
    await play(rig, l, 3);
    expect(rig.pos[1] - rig.pos[0] * 0.4).toBeLessThan(0.01);
    rig.place([0, 0.02], MIN_CLEAR, 0, 0);
    await play(rig, l, 8, { ...still, ahead: 1 });
    expect(wall(rig.pos)).toBe(false);
  });
  it('puts someone who came down through a roof into the street', async () => {
    setWays('hamlet', { blocked: (p) => from(p, [300, 0]) < 0.02, spot: ways.spot });
    const rig = rigAt([300, 0], MIN_CLEAR), l = new Landing({ world: { places } } as unknown as Ctx, rig);
    await play(rig, l, 2);
    expect(from(rig.pos, [300.1, 0.05])).toBeLessThan(1e-6);
  });
});
