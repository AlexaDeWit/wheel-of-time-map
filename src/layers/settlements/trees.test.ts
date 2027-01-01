import { describe, expect, it } from 'vitest';
import { sizeOf, SPECIES } from '../../trees/species';
import { grownTo, kindFor, named, treeOf } from './trees';

describe('trees in towns', () => {
  it('are of the kinds that grow there', () => {
    for (let r = 0; r < 1; r += 0.05) {
      expect(['pine', 'fir']).toContain(kindFor('wild', ['pine', 'fir', 'scrub'], r));
      expect(['olive', 'fruit']).toContain(kindFor('fruit', ['olive', 'pine'], r));
      expect(kindFor('fruit', ['pine'], r)).toBe('fruit');
      for (const sort of ['wild', 'fruit', 'water'] as const) expect(kindFor(sort, ['blighted'], r)).toBe('blighted');
      expect(kindFor('wild', ['scrub'], r)).toBe('scrub'); // nothing else would live there
    }
    expect(kindFor('water', undefined, 0.5)).toBe('willow');
  });
  it('fit their room and are never taller than their kind', () => {
    for (const s of SPECIES) for (const room of [14, 40, 500]) for (const r of [0, 0.5, 1]) {
      const [w, h] = grownTo(s, room, r), [wide, tall] = sizeOf(s);
      expect(w).toBeLessThanOrEqual(room * 1.15 + 1e-6); expect(h).toBeLessThanOrEqual(tall * 1.15 + 1e-6);
      expect(w / h).toBeCloseTo(wide / tall, 5);
    }
  });
  it('have names that tell their kind', () => {
    expect(SPECIES.map((s) => treeOf(`tree-${s}`))).toEqual([...SPECIES]);
    expect(treeOf('tower')).toBeNull();
    expect(named(Uint8Array.from([0, 2]))).toEqual([SPECIES[0], SPECIES[2]]);
  });
});
