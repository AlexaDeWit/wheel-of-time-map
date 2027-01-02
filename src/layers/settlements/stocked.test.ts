import { expect, it } from 'vitest';
import neutral from '../../styles/neutral';
import { Use, type Part } from './plan';
import { roomOn, stockedNow } from './pool';
import { AT, kindIn, LOST, Names, numberSteps, PART, SEEDS, STEPS, useIn, whatOf, WHATS } from './stock';

it('gives a part no size when there is no room for its shape, so that no other shows in its place', () => {
  const part = (shape: 'block' | 'dome'): Part => ({ shape, mat: 'stone', use: Use.Mark, x: 5, z: 7, turn: 0.3, w: 20, h: 30, d: 10, up: 0, shade: 1, order: 0 });
  const keys = new Names(), mats = new Names(), work = numberSteps([part('block'), part('dome')], keys, mats);
  let step = work.next();
  while (!step.done) step = work.next();
  const { data, n } = stockedNow(step.value, keys.list.map((k) => (k.startsWith('dome') ? -1 : 3)), mats.list, neutral);
  expect(n).toBe(2);
  const tall = [0, 1].map((i) => data[i * PART + AT.tall]), at = [0, 1].map((i) => data.slice(i * PART, i * PART + AT.what));
  const lost = tall.indexOf(0), kept = 1 - lost;
  expect([...at[lost]]).toEqual(Array(AT.what).fill(0));
  expect(kindIn(data[lost * PART + AT.what])).toBe(0);
  expect(tall[kept]).toBeGreaterThan(0);
  expect(kindIn(data[kept * PART + AT.what])).toBe(3);
});

it.each(['low', 'mid', 'high'] as const)('keeps every buffer on the card within what a browser allows on %s', (tier) => {
  const { slots, perSlot, own } = roomOn(tier);
  expect(slots * perSlot * own * 16).toBeLessThanOrEqual(2 ** 27);
});
it('has the smaller of two parts come first where they share a plane, and never leaves two of one size level', () => {
  const part = (w: number, h: number, d: number, x = 0, mat: Part['mat'] = 'wood', late = 0): Part => ({ shape: 'block', mat, use: Use.Wall, x, z: 0, turn: 0, w, h, d, up: 0, shade: 1, order: 0, seed: 0.5, late });
  const steps = numberSteps([part(20, 10, 1), part(3, 4, 0.5), part(3, 4, 0.5, 0, 'stone', 0.15), part(3, 4, 0.5, 2)], new Names(), new Names());
  let made = steps.next();
  while (!made.done) made = steps.next();
  const { data } = made.value, of = (i: number, k: number) => data[i * PART + k], [wall, ...small] = [0, 1, 2, 3].map((i) => of(i, AT.first));
  for (const s of small) expect(s).toBeGreaterThan(wall);
  expect(small[0]).toBe(small[2]); // alike in all, and a yard apart
  expect(small[1]).toBeGreaterThan(small[0] + 0.1); // put there later
});
it('keeps the place of a part to a few hundred-thousandths of a foot', () => {
  const parts = [[10_431.2371, -5_210.0093], [-3.1, 23_417.77]].map(([x, z]): Part => ({ shape: 'block', mat: 'wood', use: Use.Wall, x, z, turn: 0, w: 3, h: 4, d: 1, up: 0, shade: 1, order: 0 }));
  const steps = numberSteps(parts, new Names(), new Names());
  let made = steps.next();
  while (!made.done) made = steps.next();
  const { data } = made.value;
  parts.forEach((p, i) => { // as standing() in pool.ts does it
    const lost = data[i * PART + AT.lost], rest = [Math.floor(lost / STEPS), lost % STEPS].map((v) => (v / STEPS - 0.5) * LOST);
    expect(Math.abs((data[i * PART + AT.x] + rest[0]) * 6000 - p.x)).toBeLessThan(2e-6);
    expect(Math.abs((data[i * PART + AT.z] + rest[1]) * 6000 - p.z)).toBeLessThan(2e-6);
  });
});
it('keeps the kind, use and seed of a part whole in one number, for all the kinds that towns can name', () => {
  for (const kind of [0, 1, 777, roomOn('high').most - 1, 3_600]) for (let use = 0; use < WHATS; use++) for (const seed of [0, 0.37, 1]) {
    const what = Math.fround(whatOf(kind, use, seed));
    expect([kindIn(what), useIn(what)]).toEqual([kind, use]);
    expect(Math.abs((what % 1) - seed)).toBeLessThanOrEqual(2 / SEEDS);
  }
});
