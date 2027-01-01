import { describe, expect, it } from 'vitest';
import type { Ctx, Place, WorldMeta, XY } from '../contracts';
import { Landing } from './landing';
import { MIN_CLEAR, Rig } from './rig';

const places = [
  { id: 'white-tower', type: 'monument', pos: [0, 0], importance: 1 }, { id: 'tar-valon', type: 'city', pos: [0, 0], importance: 1 },
  { id: 'tear-city', type: 'city', pos: [100, -1506.3], importance: 1 }, { id: 'stone-of-tear', type: 'fortress', pos: [100, -1505.9], importance: 1 },
  { id: 'hamlet', type: 'village', pos: [300, 0], importance: 4 },
] as unknown as Place[];
const landAt = async (from: XY, p?: XY) => {
  const rig = new Rig({ xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, start: { pos: from, altitudeMiles: 3, headingDeg: 0, pitchDeg: -89 } } as unknown as WorldMeta, () => 0);
  const trip = new Landing({ world: { places } } as unknown as Ctx, rig).land(p);
  for (let i = 0; i < 600; i++) rig.step(1 / 60, { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 });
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
