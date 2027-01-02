import { describe, expect, it, vi } from 'vitest';
import { Clock, deadline, forget, took, wake } from './motion';

describe('the clock', () => {
  const run = (gaps: number[]) => { const c = new Clock(); return gaps.map((g) => c.step(g)); };
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
  it('passes an even beat on as it is', () => {
    for (const s of run(Array(50).fill(1 / 60))) expect(s).toBeCloseTo(1 / 60, 9);
  });
  it('evens out a beat that changes from frame to frame, and keeps time', () => {
    const gaps = Array.from({ length: 300 }, (_, i) => (i % 3 ? 1 / 120 : 1 / 40)), steps = run(gaps), late = steps.slice(60);
    expect(Math.max(...late) / Math.min(...late)).toBeLessThan(1.35); // 3 before
    expect(Math.abs(sum(steps) - sum(gaps))).toBeLessThan(0.05);
  });
  it('settles on a new beat, and lets a pause go', () => {
    expect(run([...Array(40).fill(1 / 120), ...Array(80).fill(1 / 30)]).at(-1)).toBeCloseTo(1 / 30, 2);
    const after = run([...Array(40).fill(1 / 60), 5, ...Array(60).fill(1 / 60)]);
    expect(after[40]).toBe(0.1);
    expect(Math.min(...after)).toBeGreaterThan(0);
    for (const s of after.slice(41)) expect(s).toBeCloseTo(1 / 60, 3); // no lurch afterwards
    expect(after.at(-1)).toBeCloseTo(1 / 60, 2);
  });
});

describe('time to build in a frame', () => {
  it('shrinks while the layers together take too long, never to nothing, and comes back', () => {
    const given = () => deadline(100) - performance.now();
    expect(given()).toBeGreaterThan(95);
    took(60, 70);
    expect(given()).toBeGreaterThan(85); // one stall hardly counts
    for (let i = 0; i < 60; i++) took(25, 30);
    expect(given()).toBeGreaterThan(30);
    expect(given()).toBeLessThan(40);
    for (let i = 0; i < 60; i++) took(4, 17);
    expect(given()).toBeGreaterThan(95);
  });
  it('stays short when the building itself, or one stall, makes frames late', () => {
    for (let i = 0; i < 60; i++) took(60, 75);
    expect(deadline(100) - performance.now()).toBeLessThan(40);
    for (let i = 0; i < 30; i++) { // now much to build, now little: each gap holds the building of the frame before
      took(100, 17), took(5, 112);
      expect(deadline(100) - performance.now()).toBeLessThan(60);
    }
    took(25, 2000);
    expect(deadline(100) - performance.now()).toBeLessThan(40);
    for (let i = 0; i < 60; i++) took(4, 17);
  });
  it('is whole on a machine that draws only a few frames a second', () => {
    for (let i = 0; i < 60; i++) took(25, 30);
    for (let i = 0; i < 30; i++) took(25, 600);
    expect(deadline(100) - performance.now()).toBeGreaterThan(95);
  });
});

describe('work between frames', () => {
  it('runs until it is done, and others get their turn', async () => {
    let a = 0, b = 0;
    wake(() => ++a < 5);
    wake(() => ++b < 2);
    await expect.poll(() => [a, b]).toEqual([5, 2]);
  });
  it('does not starve when every frame leaves only a moment', async () => {
    let n = 0;
    vi.stubGlobal('requestIdleCallback', (f: (d: unknown) => void) => setTimeout(() => f({ didTimeout: false, timeRemaining: () => 1 }), 2));
    wake(() => ++n < 2);
    await expect.poll(() => n).toBe(2);
    vi.unstubAllGlobals();
  });
  it('can be called off', async () => {
    let n = 0;
    const chore = () => { n++; return true; };
    wake(chore); forget(chore);
    await new Promise((r) => setTimeout(r, 30));
    expect(n).toBe(0);
  });
});
