import { expect, it } from 'vitest';
import { at, START } from '../../story/when';
import { LINES, TOWERS } from '../settlements/signal-places';
import { flashAt, HAND, LETTER, LETTERS, QUIET, standingRuns, WAR } from './relay';

const apart = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
it('has a tower within reach of the next on every line', () => {
  expect(TOWERS.length).toBeGreaterThan(230);
  expect(new Set(TOWERS.map((t) => t.id)).size).toBe(TOWERS.length);
  for (const { id, posts } of LINES) posts.slice(1).forEach((p, i) => expect(apart(p.pos, posts[i].pos), `${id} ${i}`).toBeLessThan(20));
  for (const a of TOWERS) for (const b of TOWERS) if (a !== b) expect(apart(a.pos, b.pos), `${a.id} and ${b.id}`).toBeGreaterThan(0.35);
});
it('hands a message from each tower to the next, both ways', () => {
  const n = 20, lit = (i: number, t: number) => flashAt(i, n, t, QUIET) > 0.5;
  for (const i of [0, 5, 19]) { expect(lit(i, QUIET * 200 + i * HAND + LETTER / 2)).toBe(true); expect(lit(i, QUIET * 201 + (n - 1 - i) * HAND + LETTER / 2)).toBe(true); }
  // What the first tower said, the sixth says a little later.
  for (let t = 0; t < LETTERS * LETTER; t += 0.07) expect(flashAt(5, n, QUIET * 200 + 5 * HAND + t, QUIET)).toBeCloseTo(flashAt(0, n, QUIET * 200 + t, QUIET), 5);
  const spoken = Array.from({ length: 4000 }, (_, k) => flashAt(3, n, k * 0.1, QUIET)), busy = Array.from({ length: 4000 }, (_, k) => flashAt(3, n, k * 0.1, WAR));
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  expect(sum(spoken) / 4000).toBeLessThan(0.1);
  expect(sum(busy)).toBeGreaterThan(sum(spoken) * 2.5);
});
it('never blinks faster than is safe to look at, and not at all for whoever asks for less motion', () => {
  let turns = 0, was = 0;
  for (let t = 0; t < 3; t += 0.01) { const now = flashAt(0, 9, QUIET * 40 + t, QUIET) > 0.5 ? 1 : 0; if (now > was) turns++; was = now; }
  expect(turns / 3).toBeLessThan(3);
  turns = was = 0;
  for (let t = 0; t < 4; t += 0.01) { const now = flashAt(0, 9, QUIET * 40 + t, QUIET, true) > 0.5 ? 1 : 0; if (now > was) turns++; was = now; }
  expect(turns).toBe(1);
});
it('falls silent from the Blight inland as the story has it', () => {
  const left = (when: number) => LINES.reduce((n, l) => n + standingRuns(l, when).flat().length, 0), all = LINES.reduce((n, l) => n + l.posts.length, 0);
  expect(left(START)).toBe(all);
  expect(left(at('TGS', 50))).toBe(all);
  expect(left(at('ToM', 26))).toBe(all - 2); // Rena and Farmay
  expect(left(at('ToM', 27))).toBeLessThan(all);
  const border = (when: number) => standingRuns(LINES[0], when).flat();
  expect(border(at('ToM', 'epilogue')).every((p) => p.land === 'shienar')).toBe(true);
  expect(border(at('AMoL', 13))).toEqual([]);
});
