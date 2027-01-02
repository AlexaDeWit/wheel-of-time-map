import { expect, it } from 'vitest';
import { hillsOf, riseFt, terracesOf } from './hills';
import { CELL, halfOf, isBroad, levelAt, PITCH, seated, terraceFt } from './terraces';

const cairhien = terracesOf('cairhien-city')!, half = 10_750, streets = Array.from({ length: 57 }, (_, k) => k - 28);
it('goes up and down one step at a time, and ends inside the walls', () => {
  let most = 0;
  for (let i = -31; i < 31; i++) for (let j = -31; j < 31; j++) {
    const here = levelAt(cairhien, i, j);
    expect(Math.abs(here - levelAt(cairhien, i + 1, j))).toBeLessThan(2);
    expect(Math.abs(here - levelAt(cairhien, i, j + 1))).toBeLessThan(2);
    if (Math.max(Math.abs(i), Math.abs(j)) > 27) expect(here, `${i} ${j}`).toBe(0);
    most = Math.max(most, here);
  }
  expect(levelAt(cairhien, 0, 0)).toBe(most); // nothing is higher than the palace's hill
});
it('has ramps in its broad streets that carts can climb', () => {
  for (const k of streets) if (isBroad(cairhien, k)) for (const off of Array.from({ length: halfOf(k) * 2 }, (_, n) => (n - halfOf(k) + 0.5) * CELL)) for (let n = -230; n < 229; n++) {
    const at = (m: number): [number, number] => [terraceFt(cairhien, k * PITCH + off, (m + 0.5) * CELL), terraceFt(cairhien, (m + 0.5) * CELL, k * PITCH + off)], [a, b] = at(n), [c, d] = at(n + 1);
    expect(Math.max(Math.abs(a - c), Math.abs(b - d)) / CELL, `street ${k} at ${n}`).toBeLessThan(0.16);
  }
});
it('leaves the other hills outside the walls', () => {
  for (let x = -half; x <= half; x += 250) for (let z = -half; z <= half; z += 250) expect(riseFt(hillsOf('cairhien-city'), x, z), `${x} ${z}`).toBe(0);
});
it('puts a town so that each step falls between two samples of the ground', () => {
  for (const miles of [247.905, -303.101, 0, -0.004]) {
    const samples = (seated(miles) * 6000) / CELL;
    expect(samples - Math.floor(samples)).toBeCloseTo(0.5);
    expect(Math.abs(seated(miles) - miles) * 6000).toBeLessThanOrEqual(CELL / 2 + 1e-6);
  }
});
