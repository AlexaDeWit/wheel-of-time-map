// Shapes that come after the first frame must reach the card, each without touching the numbers the card writes.
import { BoxGeometry, type IndirectStorageBufferAttribute } from 'three/webgpu';
import { int } from 'three/tsl';
import { expect, it, vi } from 'vitest';
import { Picked } from './picked';

it('tells the card about every shape that is added later', async () => {
  const pool = new Picked({ slots: 1, perSlot: 4, own: 1, slot: 1, shapes: [], most: 3, room: 4, pick: () => int(0) as any });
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
