import { expect, it } from 'vitest';
import neutral from '../../styles/neutral';
import { Use, type Part } from './plan';
import { roomOn, stockedNow } from './pool';
import { AT, Names, numberSteps, PART } from './stock';

it('gives a part no size when there is no room for its shape, so that no other shows in its place', () => {
  const part = (shape: 'block' | 'dome'): Part => ({ shape, mat: 'stone', use: Use.Mark, x: 5, z: 7, turn: 0.3, w: 20, h: 30, d: 10, up: 0, shade: 1, order: 0 });
  const keys = new Names(), mats = new Names(), work = numberSteps([part('block'), part('dome')], keys, mats, new Map());
  let step = work.next();
  while (!step.done) step = work.next();
  const { data, n } = stockedNow(step.value, keys.list.map((k) => (k.startsWith('dome') ? -1 : 3)), mats.list, neutral);
  expect(n).toBe(2);
  const tall = [0, 1].map((i) => data[i * PART + AT.tall]), at = [0, 1].map((i) => data.slice(i * PART, i * PART + AT.up));
  const lost = tall.indexOf(0), kept = 1 - lost;
  expect([...at[lost]]).toEqual(Array(AT.up).fill(0));
  expect(data[lost * PART + AT.kind]).toBe(0);
  expect(tall[kept]).toBeGreaterThan(0);
  expect(data[kept * PART + AT.kind]).toBe(3);
});

it.each(['low', 'mid', 'high'] as const)('keeps every buffer on the card within what a browser allows on %s', (tier) => {
  const { most, room, slots, perSlot, own } = roomOn(tier);
  expect(most * room * 4).toBeLessThanOrEqual(2 ** 27);
  expect(slots * perSlot * own * 16).toBeLessThanOrEqual(2 ** 27);
});
