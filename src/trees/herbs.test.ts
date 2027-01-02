import { describe, expect, it } from 'vitest';
import undergrowth from '../../world/undergrowth.json';
import { Biome, type Region } from '../contracts';
import { cutHerb, HERBS, sizeOfHerb, type Herb } from './herbs';
import { meadowOf, type Ground } from './meadow';
import { add, cross, type Level, type Packed, type V } from './sheets';

const corners = (from: Float32Array, wide: number): V[] => Array.from({ length: from.length / wide }, (_, i) => [from[i * wide], from[i * wide + 1], from[i * wide + 2]]);
/** The area of its triangles, and the middle of them all, weighed by area. */
function mass(p: V[]) {
  let sum = 0, mid: V = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) { const n = Math.hypot(...cross(add(p[i + 1], p[i], -1), add(p[i + 2], p[i], -1))) / 2; sum += n; for (let k = 0; k < 3; k++) mid = add(mid, p[i + k], n / 3); }
  return [sum, ...mid.map((v) => v / sum)];
}

describe('herbs', () => {
  it.each(HERBS)('%s comes near without a jump', (h) => {
    for (const level of [1, 2] as Level[]) {
      const coarse = mass(corners(cutHerb(h, (level - 1) as Level).at, 3)), fine = mass(corners(cutHerb(h, level).from, 4));
      fine.forEach((v, i) => expect(Math.abs(v - coarse[i]), `level ${level}`).toBeLessThan(0.02 * (i ? 1 : coarse[0])));
    }
  });
  it('are about as wide and tall as they say, and light', () => {
    const count = (p: Packed) => p.tone.length / 3;
    for (const h of HERBS) {
      const all = ([0, 1, 2] as Level[]).map((l) => cutHerb(h, l));
      expect(count(all[0]), h).toBeLessThan(700); expect(count(all[2]), h).toBeLessThan(5000);
      for (const p of all) {
        expect([...p.at, ...p.from, ...p.out].every(Number.isFinite)).toBe(true);
        const at = corners(p.at, 3), high = Math.max(...at.map((c) => c[1]));
        expect(high, h).toBeGreaterThan(0.6); expect(high, h).toBeLessThan(1.35);
        for (const [x, , z] of at) expect(Math.hypot(x, z), h).toBeLessThan(0.85);
      }
      expect(sizeOfHerb(h).every((n) => n > 0)).toBe(true);
    }
  });
});

describe('meadows', () => {
  const square = (id: string, x: number, r: number) => ({ id, rings: [[[x - r, -r], [x + r, -r], [x + r, r], [x - r, r]]] }) as unknown as Region;
  const at = meadowOf([square('caralain-grass', 100, 20)]);
  const count = (ground: Ground, x = 0) => { const n: Partial<Record<Herb | 'none', number>> = {}; for (let i = 0; i < 4000; i++) { const k = at([x + (i % 50) * 0.01, Math.floor(i / 50) * 0.01], ground, ((i * 7919) % 4000) / 4000, ((i * 3571) % 4000) / 4000), h = k < 0 ? 'none' : HERBS[k]; n[h] = (n[h] ?? 0) + 1; } return n; };
  it('have ferns and leaves under trees, grass and flowers in the open, and reeds on a bank', () => {
    const wood = count('Wood'), open = count(Biome.Grassland);
    expect(wood.fern! + wood.leaves!).toBeGreaterThan(wood.grass! + (wood.tallgrass ?? 0));
    expect(open.grass!).toBeGreaterThan(1000); expect(open.flowers!).toBeGreaterThan(20); expect(open.leaves).toBeUndefined();
    expect(count('Bank').reeds!).toBeGreaterThan(500);
  });
  it('leave tilled land, sand and towns alone', () => { for (const b of [Biome.Farmland, Biome.Desert, Biome.Beach, Biome.City, Biome.Ice, Biome.Blight, Biome.BlastedLands]) expect(count(b).none, Biome[b]).toBe(4000); });
  it('are tall grass in the Caralain Grass', () => { expect(count(Biome.Grassland, 100).tallgrass!).toBeGreaterThan(3 * (count(Biome.Grassland).tallgrass ?? 0)); });
  it('name only herbs there are, and say where they come from', () => {
    for (const [name, mix] of Object.entries({ ...undergrowth.ground, ...undergrowth.regions }) as [string, { herbs: object; basis?: string; src?: unknown[] }][]) {
      for (const h of Object.keys(mix.herbs)) expect(HERBS, name).toContain(h);
      if (mix.basis === 'book') expect(mix.src?.length, name).toBeGreaterThan(0);
    }
  });
});
