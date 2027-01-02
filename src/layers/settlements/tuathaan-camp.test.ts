import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at, START } from '../../story/when';
import { isNamed, mayTell } from '../../story/changes';
import { CAMPED, folkOf } from '../townsfolk/who';
import { dancing, peopled, stretches } from '../townsfolk/rounds';
import { planTown, type Setting } from './plan';
import { CAMPS, circlesOf } from './camps';
import { isTown, radiusFt } from './size';
import { Walkable } from './spot';

const place = (id: string) => ({ id, name: id, type: 'other', culture: 'tuathaan', region: 'altara', importance: 4, status: 'inhabited', pos: [0, 0] }) as unknown as Place;
const HERE: Record<string, number> = { 'raens-camp': at('EotW', 26), 'two-rivers-camp': at('TSR', 42), 'almizar-camps': at('KoD', 12), 'ebou-dar-camps': at('AMoL', 11) };
const lay = (id: string, now: number) => planTown(place(id), { roads: [], blocked: () => false, now } as unknown as Setting);

it('has a camp only while the story has one there, and no name before or after', () => {
  expect(Object.keys(HERE).sort()).toEqual(Object.keys(CAMPS).sort());
  for (const [id, now] of Object.entries(HERE)) {
    expect(isTown(place(id))).toBe(true);
    expect(lay(id, START).parts).toEqual([]);
    expect([START, now].map((w) => [isNamed(id, w), !!folkOf(place(id), w)])).toEqual([[false, false], [true, true]]);
  }
  expect([at('EotW', 24), at('EotW', 28)].map((w) => isNamed('raens-camp', w))).toEqual([false, false]);
  expect([at('EotW', 26), at('EotW', 53)].map((w) => mayTell('raens-camp', w))).toEqual([false, true]);
});
it('keeps every wagon within the radius, and has room to walk among them', () => {
  for (const [id, now] of Object.entries(HERE)) {
    const town = lay(id, now), R = radiusFt(place(id)), on = new Walkable(town);
    expect(town.parts.length + town.details.length, id).toBeGreaterThan(100 * CAMPS[id]);
    for (const p of town.parts) expect(Math.hypot(p.x, p.z), id).toBeLessThan(R * 1.05);
    expect(on.solid(...town.stand!, 2), `standing in ${id}`).toBe(false);
    const people = stretches(on.walk.ways, 3).flatMap((s) => peopled(s, CAMPED, (x, z, room) => on.solid(x, z, room)));
    const low = [...town.parts, ...town.details].filter((p) => /washing|beast|horse|log-seat|fire-ring|tripod|firewood/.test(p.shape));
    expect(low.length, id).toBeGreaterThan(20 * CAMPS[id]);
    for (const { loop: { at: way, n } } of people) for (let i = 0; i < n; i++) for (const p of low) if (Math.hypot(p.x - way[i * 2], p.z - way[i * 2 + 1]) < 2.5) throw new Error(`${id}: somebody walks through ${p.shape}`);
    expect(people.length, id).toBeGreaterThan(30 * CAMPS[id]);
    for (const { fire: [x, z] } of circlesOf(id)) expect(dancing(x, z, 5, (a, b, room) => on.solid(a, b, room)).filter((w) => w.does === 'dance').length, id).toBeGreaterThan(6);
  }
});
