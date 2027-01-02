import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { bowlFt, GAP } from '../../core/reshape/alcair-dal';
import { LEDGE } from '../../kits/aiel/bowl';
import { at, START } from '../../story/when';
import { gathered } from './alcair-dal';
import { planTown } from './plan';
import { Guard } from './spot';

const place = (placesJson as unknown as Place[]).find((p) => p.id === 'alcair-dal')!;
const tents = (now: number) => planTown(place, { roads: [], blocked: () => false, now: now as never }).parts.filter((p) => p.shape.endsWith('tent-open')).length;
const posts = (now: number) => { const p = gathered(now as never); return p ? Array.from({ length: p.length / 4 }, (_, i) => [...p.subarray(i * 4, i * 4 + 4)]) : []; };
const inside = (now: number) => posts(now).filter(([, x, z]) => Math.hypot(x, z) < 520);

it('is empty but for its wall and ledge until the clans come, and after they go', () => {
  for (const now of [START, at('TSR', 48), at('TFoH', 3)]) { expect(tents(now)).toBe(0); expect(posts(now)).toEqual([]); }
  const shapes = planTown(place, { roads: [], blocked: () => false, now: START }).parts.map((p) => p.shape);
  expect(shapes.some((s) => s.endsWith('speaking-ledge'))).toBe(true); expect(shapes.filter((s) => s.includes('rock-curl')).length).toBeGreaterThan(15);
});
it('fills for the gathering, and loses a fourth of its crowd afterwards, the Shaido among them', () => {
  const first = tents(at('TSR', 49)), all = tents(at('TSR', 57)), after = tents(at('TSR', 58));
  expect(first).toBeGreaterThan(100); expect(first).toBeLessThan(all / 2); expect(all).toBeGreaterThan(550); expect(all - after).toBe(130);
  const bowl = inside(at('TSR', 57)).length, left = inside(at('TSR', 58)).length;
  expect(bowl).toBeGreaterThan(900); expect(left / bowl).toBeGreaterThan(0.68); expect(left / bowl).toBeLessThan(0.82);
  expect(inside(at('TSR', 49))).toEqual([]);
});
it('has everybody on ground that one can sit on, looking at the ledge, and nobody inside the rock', () => {
  for (const [kind, x, z, yaw] of inside(at('TSR', 57))) {
    const ft = bowlFt(x, z).ft, aloft = kind === Guard.Chief || kind === Guard.Mistress;
    expect(Math.hypot(bowlFt(x + 3, z).ft - ft, bowlFt(x, z + 3).ft - ft) / 3).toBeLessThan(1.5);
    if (aloft) { expect(z).toBeLessThan(-LEDGE.front); expect(z).toBeGreaterThan(-LEDGE.front - LEDGE.deep); expect(Math.abs(x)).toBeLessThan(LEDGE.wide / 2); }
    else { expect(z > -LEDGE.front || Math.abs(x) > LEDGE.wide / 2 + 10).toBe(true); const to = Math.atan2(-x, -LEDGE.front - 12 - z); expect(Math.cos(to - yaw)).toBeGreaterThan(0.8); }
  }
  const wide = posts(at('TSR', 57)).filter(([, x, z]) => z > 2100 && z < 2450 && Math.abs(x) > 500 && Math.abs(x) < 800);
  expect(wide.length).toBe(600); // the Taardad, on level ground
  for (const [, x, z] of wide) expect(Math.abs(bowlFt(x, z).ft - bowlFt(x + 6, z).ft), `${x} ${z}`).toBeLessThan(2);
  const before = posts(at('TSR', 57)).filter(([, x, z]) => Math.abs(z - GAP[1]) < 400 && Math.abs(x) < 120);
  expect(before.length).toBe(120); // the Shaido, with a way left open between them
  for (const [, x] of before) expect(Math.abs(x)).toBeGreaterThan(14);
});
