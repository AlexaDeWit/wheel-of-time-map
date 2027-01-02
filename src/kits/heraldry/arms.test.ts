import { describe, expect, it } from 'vitest';
import { ARMS, armsOf, type Bearer } from './arms';

describe.each(Object.keys(ARMS) as Bearer[])('the banner of %s', (id) => {
  const [w, h] = armsOf(id).size ?? [18, 12];
  it.each([[w, h], [8, 15]])('has its whole drawing on a cloth of %d by %d feet', (wide, high) => {
    for (const [dye, shapes] of armsOf(id).layers(wide, high)) for (const { at } of shapes) for (const [x, y] of at) {
      expect(Math.min(x, y, wide - x, high - y), `${dye} at ${x}, ${y}`).toBeGreaterThan(-0.02);
    }
  });
});
