import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import woods from '../../world/trees.json';
import { Biome, type Place, type Region } from '../contracts';
import { add, cross, dot, unit, type Level, type Packed, type V } from './sheets';
import { cutClump, cutPlain, cutTree, sizeOf, SPECIES, type Species } from './species';
import { steddingWoods, stunted, woodsOf } from './woods';

const corners = (from: Float32Array, wide: number): V[] => Array.from({ length: from.length / wide }, (_, i) => [from[i * wide], from[i * wide + 1], from[i * wide + 2]]);
const area = (a: V, b: V, c: V) => Math.hypot(...cross(add(b, a, -1), add(c, a, -1))) / 2;
const triangles = (p: V[]) => Array.from({ length: p.length / 3 }, (_, i) => p.slice(i * 3, i * 3 + 3) as [V, V, V]);
/** How far a point is from the flat of a triangle, or Infinity when it is not over it. */
const off = (p: V, [a, b, c]: [V, V, V]) => {
  const whole = area(a, b, c), parts = area(p, b, c) + area(a, p, c) + area(a, b, p);
  return parts > whole + 1e-5 ? Infinity : Math.abs(dot(add(p, a, -1), unit(cross(add(b, a, -1), add(c, a, -1)))));
};

describe('trees', () => {
  it.each(SPECIES)('%s comes near without a jump', (s) => {
    for (const level of [1, 2] as Level[]) {
      const coarse = triangles(corners(cutTree(s, (level - 1) as Level, 0.5).at, 3)), fine = triangles(corners(cutTree(s, level, 0.5).from, 4));
      // What is new grows out of a point. The rest starts out as exactly the coarser tree: each piece of it flat on one of
      // its triangles, and all of them together covering it.
      const old = fine.filter((t) => area(...t) > 1e-9), sum = (of: [V, V, V][]) => of.reduce((n, t) => n + area(...t), 0);
      expect(sum(old) / sum(coarse)).toBeCloseTo(1, 3);
      for (let i = 0; i < old.length; i += 7) expect(coarse.some((c) => old[i].every((p) => off(p, c) < 1e-5))).toBe(true);
    }
  });

  it('are as wide and tall as they say, and lighter from afar', () => {
    const count = (p: Packed) => p.tone.length / 3;
    for (const s of SPECIES) {
      const [far, middle, near] = ([0, 1, 2] as Level[]).map((l) => cutTree(s, l)), all = [far, middle, near, cutPlain(s)];
      expect(count(far) * 2).toBeLessThan(count(middle) + 1); expect(count(middle)).toBeLessThan(count(near));
      expect(count(far)).toBeLessThan(s === 'ancient-oak' ? 300 : 200); // there is one of those expect(count(near)).toBeLessThan(13_000);
      expect(count(cutPlain(s))).toBeLessThan(40); expect(count(cutClump(s))).toBeLessThan(160);
      for (const p of all) {
        expect([...p.at, ...p.from, ...p.out].every(Number.isFinite)).toBe(true);
        const ys = corners(p.at, 3).map((c) => c[1]);
        expect(Math.max(...ys)).toBeGreaterThan(0.75); expect(Math.max(...ys)).toBeLessThan(1.15); expect(Math.min(...ys)).toBeLessThan(0.02);
        for (const [x, , z] of corners(p.at, 3)) expect(Math.hypot(x, z)).toBeLessThan(0.85);
      }
      expect(sizeOf(s).every((n) => n > 0)).toBe(true);
    }
  });
});

describe('woods', () => {
  const square = (id: string, x: number, y: number, r: number): Region => ({ id, rings: [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]] }) as unknown as Region;
  const count = (at: ReturnType<typeof woodsOf>, biome: Biome, x: number, y: number, elev = 500) => {
    const n: Partial<Record<Species, number>> = {};
    for (let i = 0; i < 2000; i++) { const s = SPECIES[at([x + (i % 50) * 0.2, y + Math.floor(i / 50) * 0.2], biome, elev, ((i * 7919) % 2000) / 2000 + 1e-4)]; n[s] = (n[s] ?? 0) + 1; }
    return n;
  };
  it('take the trees of the smallest region round a place', () => {
    const at = woodsOf([square('andor', 0, 0, 400), square('tarabon', 0, 0, 60)]);
    expect(count(at, Biome.Forest, 0, 0).olive).toBeGreaterThan(50);
    expect(count(at, Biome.Forest, 200, 200).olive).toBeUndefined();
  });
  it('find a region of a few miles', () => {
    const n = count(woodsOf([square('andor', 0, 0, 400), square('tarabon', 5, 4, 2)]), Biome.Forest, 3.5, 2.5);
    expect(n.olive ?? 0).toBeGreaterThan(20);
  });
  it('follow the ground', () => {
    const at = woodsOf([]), needles = (n: Partial<Record<Species, number>>) => (n.pine ?? 0) + (n.fir ?? 0);
    expect(count(at, Biome.Blight, 0, 0)).toEqual({ blighted: 2000 });
    expect(count(at, Biome.Jungle, 0, 0).jungle).toBeGreaterThan(1200);
    expect(count(at, Biome.Beach, -4000, -3000).jungle).toBeGreaterThan(1200); // near the equator it grows down to the sea
    expect(count(at, Biome.Beach, 756, -1848).jungle).toBeUndefined(); // but not at Mayene
    expect(needles(count(at, Biome.Forest, 0, 0, 7000))).toBeGreaterThan(needles(count(at, Biome.Forest, 0, 0, 200)) * 1.3);
    expect(stunted(500)).toBe(1); expect(stunted(11_000)).toBe(0.5);
  });
  it('keep a tree its kind', () => {
    const all = [square('andor', 0, 0, 400)], a = woodsOf(all), b = woodsOf(all);
    for (let i = 0; i < 300; i++) b([i * 3, -i], Biome.Forest, 0, 0.5); // another way there
    for (let i = 0; i < 300; i++) { const p: [number, number] = [i * 0.37, i * 0.91]; expect(a(p, Biome.Forest, 300, 0.3)).toBe(b(p, Biome.Forest, 300, 0.3)); }
  });
  it('are oaks alone in a stedding that the Ogier left, and mixed where they live', () => {
    const kinds = (status: string, x = 0) => {
      const at = woodsOf([square('andor', 0, 0, 400), ...steddingWoods([{ type: 'stedding', status, pos: [0, 0] } as unknown as Place])]);
      return new Set(Array.from({ length: 900 }, (_, i) => SPECIES[at([x + (i % 30) * 0.05, Math.floor(i / 30) * 0.05], Biome.Forest, 500, ((i * 7919) % 900) / 900 + 1e-4)]));
    };
    expect([...kinds('abandoned')]).toEqual(['oak']);
    expect(kinds('inhabited').has('leatherleaf')).toBe(false);
    expect(kinds('inhabited').size).toBeGreaterThan(3);
    expect(kinds('inhabited', 30).has('leatherleaf')).toBe(true);
  });
  it('are written down with what they rest on', () => {
    const file = 'world/skeleton/regions.json', ids: string[] = existsSync(file) ? [...readFileSync(file, 'utf8').matchAll(/"id":\s*"([^"]+)"/g)].map((m) => m[1]) : [];
    ids.push('stedding', 'abandoned-stedding', 'eye-of-the-world'); // made by steddingWoods() and gardenWood()
    for (const [id, r] of Object.entries(woods.regions)) {
      expect(ids, id).toContain(id);
      expect(Object.keys(r.trees).filter((s) => !(SPECIES as readonly string[]).includes(s)), id).toEqual([]);
      expect(['book', 'inferred', 'guess'], id).toContain(r.basis);
      if (r.basis === 'book') expect(r.src.length, id).toBeGreaterThan(0);
      expect(r.why.length, id).toBeGreaterThan(0);
    }
  });
});
