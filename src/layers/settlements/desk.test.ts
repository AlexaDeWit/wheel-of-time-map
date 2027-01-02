import { expect, it, vi } from 'vitest';
import type { FromWorker, ToWorker } from './orders';

const workers = vi.hoisted(() => [] as { sent: unknown[]; onmessage: ((e: { data: unknown }) => void) | null }[]);
vi.mock('./worker?worker&inline', () => ({ default: class { sent: unknown[] = []; onmessage = null; constructor() { workers.push(this); } postMessage(m: unknown) { this.sent.push(m); } terminate() {} } }));
const { Desk } = await import('./desk');

/** An answer that uses the first of two shapes, and only lists the second. */
const answer = { keys: ['two-rivers:door/wood', 'two-rivers:roof/thatch', 'box/wall'], mats: [], stock: { uses: Uint16Array.of(0, 2) } };

it('keeps a shape while an answer that needs it waits to be claimed', () => {
  const desk = new Desk(), worker = workers.at(-1)!, says = (data: FromWorker) => worker.onmessage!({ data }), gone = vi.fn();
  desk.forgot = gone;
  const job = desk.close({ key: 1, district: 0 }), names = ['two-rivers:door', 'two-rivers:roof'];
  desk.forget(names);
  expect(worker.sent.at(-1)).toEqual({ forget: names } satisfies ToWorker);
  expect(gone).not.toHaveBeenCalled(); // the answer may have been written before the worker heard of it
  says({ n: job.n, done: answer });
  says({ forgot: names });
  expect(gone).toHaveBeenLastCalledWith(['two-rivers:roof']);
  desk.taken(job);
  says({ forgot: names });
  expect(gone).toHaveBeenLastCalledWith(names);
  const left = desk.close({ key: 1, district: 1 });
  says({ n: left.n, done: answer });
  desk.cancel(left);
  says({ forgot: names });
  expect(gone).toHaveBeenLastCalledWith(names);
  desk.dispose();
});
