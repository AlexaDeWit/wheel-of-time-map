import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { planTown } from '../layers/settlements/plan';
import { folkOf } from '../layers/townsfolk/who';
import type { Place } from '../contracts';
import { SUBJECTS } from './changes';
import { burnsAt, burnsWith, fateOf, fates, statusOf } from './towns';
import { at, START } from './when';

const place = (id: string) => (places as unknown as Place[]).find((p) => p.id === id)!;
const homes = (id: string, now: number) => planTown(place(id), { roads: [0, 2, 4], blocked: () => false, now }).homes;

it('knows each state of a town that the story gives it, and no other', () => {
  for (const [id, by] of Object.entries(fates)) {
    const given = new Set<string>([SUBJECTS[id].first ?? 'as-drawn', ...SUBJECTS[id].turns.map((t) => t.is)]);
    expect(place(id), id).toBeDefined();
    for (const is of Object.keys(by)) expect(given.has(is), `${id} ${is}`).toBe(true);
    for (const is of given) if (is !== 'as-drawn') expect(by[is], `${id} ${is}`).toBeDefined();
  }
});
it('has every town whole at the opening, and Eianrod still lived in', () => {
  for (const id of Object.keys(fates)) { expect(fateOf(id, START).burnt ?? 0, id).toBe(0); expect(fateOf(id, START).smoke, id).toBeUndefined(); }
  expect(statusOf(place('eianrod'), START)).toBe('inhabited');
});
it('leaves the walls of stone houses standing in Taien, without roofs', () => {
  const before = homes('taien', START), after = homes('taien', at('TFoH', 20));
  expect(before.some((h) => h.was)).toBe(false);
  expect(after.length).toBe(before.length);
  expect(after.every((h) => h.was)).toBe(true);
  const shells = after.filter((h) => h.was!.shell);
  expect(shells.length).toBeGreaterThan(0);
  for (const h of shells) { expect(h.h / h.was!.h).toBeGreaterThan(0.6); expect(h.kind).toBe('flat'); }
});
it('burns the south of Malden and spares the north', () => {
  const after = homes('malden', at('CoT', 9)), south = after.filter((h) => h.z > 250), north = after.filter((h) => h.z < -160);
  expect(south.filter((h) => h.was).length / south.length).toBeGreaterThan(0.8);
  expect(north.filter((h) => h.was).length).toBe(0);
  expect(burnsAt({ burnt: 1, where: 'square' }, [0.5, 0.5], 0.3)).toBe(0);
  expect(burnsAt({ burnt: 1, where: 'square' }, [0.5, 0.5], 0.01)).toBe(1);
});
it('empties the streets of lost towns, and fills those of Salidar for a while', () => {
  expect(folkOf(place('caemlyn'), START)).toBe('andor');
  expect(folkOf(place('caemlyn'), at('AMoL', 2))).toBeUndefined();
  expect([at('TFoH', 20), at('LoC', 10), at('LoC', 53)].map((w) => !!folkOf(place('salidar'), w))).toEqual([false, true, false]);
});
it('burns named buildings with their town, but not its keeps and walls', () => {
  const then = at('AMoL', 13);
  expect(burnsWith('some-inn', 'fal-dara', then, 0.5)).not.toBeNull();
  for (const id of ['fal-dara-keep', 'fal-dara-gate']) expect(burnsWith(id, 'fal-dara', then, 0), id).toBeNull();
});
