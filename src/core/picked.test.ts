// Shapes that come after the first frame must reach the card, each without touching the numbers the card writes.
import { BoxGeometry, type IndirectStorageBufferAttribute } from 'three/webgpu';
import { int } from 'three/tsl';
import { expect, it, vi } from 'vitest';
import { Picked } from './picked';

it('tells the card about every shape that is added later', async () => {
  const pool = new Picked({ slots: 1, perSlot: 4, own: 1, slot: 1, shapes: [], most: 3, pick: () => int(0) as any });
  const renderer = { compute: vi.fn(), getArrayBufferAsync: async () => new Uint32Array([2, 0, 0]).buffer } as any;
  pool.flush(renderer);
  const [a] = [pool.add(new BoxGeometry().toNonIndexed()), pool.add(new BoxGeometry().toNonIndexed())], args = a.geometry.indirect as IndirectStorageBufferAttribute;
  expect(args.updateRanges).toEqual([{ start: 0, count: 1 }, { start: 4, count: 1 }]);
  expect([args.array[0], args.array[4]]).toEqual([36, 36]);
  a.visible = false; // whoever owns the pool may hide a shape that nothing near by uses
  await pool.counted(renderer);
  expect(pool.triangles).toBe(24);
  pool.rest();
  expect(await pool.counted(renderer)).toEqual([0, 0, 0]);
  expect(pool.triangles).toBe(0);
});
it('makes room as it is asked for, keeps what it holds, and gives the room back', () => {
  const pool = new Picked({ slots: 10, perSlot: 2, own: 1, slot: 1, start: 4, shapes: [], most: 1, pick: () => int(0) as any }), renderer = { compute: vi.fn() } as any;
  expect([0, 1, 2, 3, 4].map(() => pool.take())).toEqual([0, 1, 2, 3, -1]);
  pool.send(3, new Float32Array(8).fill(7)); pool.rows.set([1, 2, 3, 4], 12);
  expect(pool.grow(renderer)).toBe(true);
  expect([pool.room, pool.rows.length, pool.things!.length]).toEqual([7, 28, 56]);
  expect([...pool.rows.subarray(12, 16), ...pool.things!.subarray(24, 32)]).toEqual([1, 2, 3, 4, 7, 7, 7, 7, 7, 7, 7, 7]);
  pool.give(1);
  expect([pool.take(), pool.take()]).toEqual([1, 4]); // the lowest first, so that the card has little to look through
  while (pool.grow(renderer)) { /* up to the most there can be */ }
  expect(pool.room).toBe(10);
  pool.clear(renderer);
  expect([pool.room, pool.take(), pool.rows.some((v) => v)]).toEqual([4, 0, false]);
});
