import { expect, test } from 'vitest';
import type { Place } from '../../contracts';
import places from '../../../world/skeleton/places.json';
import { planTown } from './plan';
import { radiusFt } from './size';

const holds = ((places as unknown as { places?: Place[] }).places ?? (places as unknown as Place[])).filter((p) => p.culture === 'aiel' && p.type === 'town');
test.each(holds.map((p) => [p.id, p] as const))('%s has a canyon that one can walk into', (id, place) => {
  const t = planTown(place, { roads: [], blocked: () => false }), [way] = t.streets;
  const rocks = t.parts.filter((p) => /terrace|butte|block/.test(p.shape) && p.h > 6);
  const inRock = (x: number, z: number) => rocks.some((p) => { const c = Math.cos(p.turn), s = Math.sin(p.turn), dx = x - p.x, dz = z - p.z; return p.up < 6 && Math.abs(dx * c + dz * s) < p.w / 2 && Math.abs(dz * c - dx * s) < p.d / 2; });
  expect(way.pts.filter(([x, z]) => inRock(x, z))).toEqual([]);
  expect(inRock(...t.stand!)).toBe(false);
  expect(t.parts.length).toBeLessThan(6000);
  for (const p of t.parts) expect(Math.hypot(p.x, p.z)).toBeLessThan(radiusFt(place) * 1.45);
  expect(t.parts.filter((p) => p.shape === 'aiel:gong').length + t.details.filter((p) => p.shape === 'aiel:gong').length).toBe(id === 'cold-rocks-hold' ? 1 : 0);
});
