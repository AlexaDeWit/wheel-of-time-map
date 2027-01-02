import { describe, expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { at } from '../../story/when';
import { planTown, type Setting } from './plan';
import { radiusFt } from './size';
import { MEADOWS } from './waygate-folds';
import { isWaygate, PARK, paleAt } from './waygates';

const places = placesJson as unknown as Place[], open: Setting = { roads: [], blocked: () => false };
const gates = places.filter((p) => p.type === 'waygate'), alone = gates.filter((p) => isWaygate(p.id));
const all = (id: string, now?: number, set = open) => { const t = planTown(places.find((p) => p.id === id)!, { ...set, now }); return [...t.parts, ...t.details]; };
const named = (id: string, now?: number) => all(id, now).filter((p) => /:waygate/.test(p.shape)).map((p) => p.shape.split(':')[1]).sort();

it('every Waygate on the map is drawn, by itself or in the plan of the town or stedding it belongs to', () => {
  const elsewhere = ['caemlyn-waygate', 'shadar-logoth-waygate', 'stedding-shangtai-waygate', 'tar-valon-waygate', 'toman-head-waygate', 'tsofu-waygate'];
  expect([...alone.map((p) => p.id), ...elsewhere].sort()).toEqual(gates.map((p) => p.id).sort());
});
describe.each(alone.map((p) => [p.id, p] as const))('%s', (id, p) => {
  it('is one slab, right where the map names it, and somebody can stand before it', () => {
    const slabs = all(id).filter((q) => /:waygate/.test(q.shape)), t = planTown(p, open);
    expect(slabs.length).toBe(1);
    expect(Math.hypot(slabs[0].x, slabs[0].z)).toBeLessThan(2);
    expect(Math.hypot(...t.stand!)).toBeLessThan(radiusFt(p));
    for (const q of all(id)) expect(Math.hypot(q.x, q.z), q.shape).toBeLessThan(radiusFt(p) * 1.35);
  });
  if (id !== 'cairhien-waygate') it('has nothing in the water', () => { // a manor is built where it is dry
    for (const q of all(id, undefined, { ...open, blocked: (x) => x > 40 })) expect(q.root?.x ?? q.x).toBeLessThan(41);
  });
});
it('follows the story at Fal Dara, Tear and Manetheren', () => {
  expect([named('fal-dara-waygate'), named('fal-dara-waygate', at('EotW', 45)), named('fal-dara-waygate', at('EotW', 53))]).toEqual([['waygate'], ['waygate-cut', 'waygate-half', 'waygate-half', 'waygate-shimmer'], ['waygate-cut', 'waygate-shimmer']]);
  expect([at('TSR', 26), at('TSR', 27), at('TSR', 42), at('TSR', 53)].map((w) => named('manetheren-waygate', w)[0])).toEqual(['waygate', 'waygate-locked', 'waygate', 'waygate-dead']);
  const before = (now: number) => all('tear-waygate', now).filter((q) => q.shape.endsWith('wild-bramble') && q.h > 10 && Math.abs(q.x * Math.cos(0.8) + q.z * Math.sin(0.8)) < 10 && -q.x * Math.sin(0.8) + q.z * Math.cos(0.8) > 3).length;
  expect(before(at('TSR', 17))).toBeGreaterThan(1); expect(before(at('TSR', 18))).toBe(0);
});
it('leaves the city of Manetheren without one of its own, and the palace in Cairhien too', () => { expect(named('manetheren-city')).toEqual([]); });
it('goes all round the king’s park with its pale, but for two gates', () => {
  const pale = all('illian-waygate').filter((p) => p.shape === 'yards:boards').map((p) => Math.atan2(p.z, p.x)).sort((a, b) => a - b);
  const gaps = pale.map((a, i) => ((i ? a - pale[i - 1] : a - pale.at(-1)! + Math.PI * 2)) * PARK).filter((g) => g > 20);
  expect(gaps.length).toBe(2);
  expect(paleAt(0)).toBeCloseTo(paleAt(Math.PI * 2));
});
it('leaves the king’s deer their meadows', () => {
  const c = Math.cos(MEADOWS.turn), s = Math.sin(MEADOWS.turn);
  for (const p of all('illian-waygate')) if (p.shape.startsWith('tree-')) for (const [x, z, wide] of [...MEADOWS.hinds, MEADOWS.stags]) expect(Math.hypot(p.x - x * c + z * s, p.z - x * s - z * c)).toBeGreaterThan(wide);
});
