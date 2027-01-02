import { expect, test } from 'vitest';
import type { Place } from '../../contracts';
import { PIT, SHAPE } from '../../core/ways';
import type { Pit } from './moat';
import { paintSteps } from './paint';
import { planTown } from './plan';

const reach = ({ a, b, half }: Pit, x: number, z: number) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) - half; };
const TOWNS = [
  { id: 'canluum', culture: 'kandori', gate: 'canluum-gate', gates: 5, roads: [-2.61], river: -Infinity },
  { id: 'chachin', culture: 'kandori', gate: 'chachin-ringwalls', gates: 24, roads: [-3.05, 0.1, 0.71], river: -Infinity },
  { id: 'maradon', culture: 'saldaean', gate: 'maradon-wall', gates: 2, roads: [0.04, 2.6, 0.54], river: -3800 },
];
test.each(TOWNS)('a moat runs round $id, with a bridge at each gate', ({ id, culture, gate, gates, roads, river }) => {
  const t = planTown({ id, name: id, type: 'city', culture, importance: 3, status: 'inhabited', pos: [0, 0] } as unknown as Place, { roads, blocked: (x) => x < river }), pits = t.pits!;
  const within = (x: number, z: number, more = 0) => pits.some((p) => reach(p, x, z) < more);
  const stood = t.named!.filter((p) => p.id === gate);
  expect(stood).toHaveLength(gates);
  for (const { x, z, turn, d } of stood) { // from the city to the country
    const along = Array.from({ length: 41 }, (_, i) => (i / 40 - 0.5) * d).map((k) => within(x - k * Math.sin(turn), z + k * Math.cos(turn)));
    expect([along[0], along.includes(true), along.at(-1)]).toEqual([false, true, false]);
  }
  for (let i = 0; i < 360; i++) { // nobody gets in with dry feet, except from the river
    const a = (i / 180) * Math.PI, ray = Array.from({ length: 400 }, (_, k): [number, number] => [(k / 200) * t.radius * Math.cos(a), (k / 200) * t.radius * Math.sin(a)]);
    expect(ray.some(([x, z]) => x < river || within(x, z))).toBe(true);
  }
  expect(t.homes.filter((h) => within(h.x, h.z, Math.min(h.w, h.d) / 2))).toEqual([]);
  let shapes: Float32Array | undefined;
  for (const steps = paintSteps(t); !shapes;) { const s = steps.next(); if (s.done) shapes = s.value; }
  let dug = 0;
  for (let i = 5; i < shapes.length; i += SHAPE) if (shapes[i] >= PIT) dug++;
  expect(dug).toBe(pits.length);
});
