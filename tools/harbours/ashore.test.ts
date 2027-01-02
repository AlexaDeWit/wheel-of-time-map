import { expect, test } from 'vitest';
import { Biome, type Place, type World } from '../../src/contracts';
import { toBank, toShore } from './ashore';

const place = (x: number, y: number) => ({ id: 'port', pos: [x, y] }) as unknown as Place, R = 0.2;
/** A river that runs south along x = 0 and is half a mile wide. */
const world = { meta: { xMin: -1000, xMax: 1000 }, lines: [{ id: 'river', name: '', type: 'river', importance: 1, confidence: 'low', points: [[0, 30, 9, 0.5], [0, 0, 8, 0.5], [0, -30, 7, 0.5]] }] } as unknown as World;

test('a river port moves to its own bank, and no farther than its edge', () => {
  for (const side of [-1, 1]) {
    const [x, y] = toBank(world, place(side * 1.6, 3), R)!;
    expect(Math.abs(x)).toBeCloseTo(0.25 + R * 0.9, 1);
    expect(Math.sign(x)).toBe(side);
    expect(y).toBeCloseTo(3, 1);
  }
  const near = place(0.45, 3);
  expect(toBank(world, near, R)).toBe(near.pos);
  expect(toBank(world, place(9, 3), R)).toBeNull();
  expect(toBank(world, place(1.6, 3), R, 'another')).toBeNull();
});

test('a seaport moves behind open water, passes by a pond, and keeps its houses dry', () => {
  // Sea south of a wavy coast, and a small pool close by.
  const wet = ([x, y]: readonly number[]) => y < Math.sin(x * 4) * 0.08 - 0.02 || Math.hypot(x - 0.5, y - 3.2) < 0.15;
  const ground = { ft: (p: [number, number]) => (wet(p) ? -40 : 30), biome: () => Biome.Farmland }, [x, y] = toShore(ground, place(0, 3), R)!;
  expect(wet([x, y])).toBe(false);
  expect(y).toBeLessThan(0.4);
  let n = 0;
  for (let i = 0; i < 400; i++) { const r = R * Math.sqrt(i / 400); if (wet([x + r * Math.cos(i * 2.4), y + r * Math.sin(i * 2.4)])) n++; }
  expect(n / 400).toBeLessThan(0.12);
  expect(toShore({ ft: () => 30, biome: () => Biome.Farmland }, place(0, 3), R)).toBeNull();
});
