import { describe, expect, it } from 'vitest';
import { asText, beatOf, hitches, sumLegs, sumParts, type Shot, type Work } from './sums';

const none: Work = { bufferKB: 0, textureKB: 0, shaders: 0, arrived: 0 };
const shot = (o: Partial<Shot>): Shot => ({ leg: 0, at: 0, gap: 16.7, script: 5, parts: {}, inside: none, between: none, heapMB: 0, heapEndMB: 0, blocked: 0, missing: 0, ...o });
const run = (gaps: number[], more: (i: number) => Partial<Shot> = () => ({})) => gaps.map((gap, i) => shot({ gap, at: i * 0.5, ...more(i) }));

describe('the recorder', () => {
  it('fits its result into a short message', () => {
    const shots = run([17, 17, 17, 90, 17], () => ({ parts: { settlements: 2 } })), text = asText(['release 1'], sumLegs(['Roofs'], shots, [], 16.7), hitches(shots, 1), sumParts(shots));
    expect(text).toContain('Roofs: ');
    expect(text).toContain('90 ms at');
    expect(text.split('\n')).toHaveLength(5);
  });
  it('finds the beat of the screen', () => {
    expect(beatOf([8.3, 16.7, 8.4, 25, 8.3, 16.6])).toBeCloseTo(1000 / 120);
    expect(beatOf([16.6, 16.7, 33.3, 16.7])).toBeCloseTo(1000 / 60);
    expect(beatOf([])).toBeGreaterThan(0);
  });
  it('tells uneven motion from slow motion', () => {
    const beat = 1000 / 120;
    expect(sumLegs(['slow'], run(Array(40).fill(33.3)), [], beat)[0]).toMatchObject({ fps: 30, uneven: 0, late: 0 });
    expect(sumLegs(['mixed'], run(Array.from({ length: 40 }, (_, i) => (i % 2 ? 8.3 : 16.7))), [], beat)[0].uneven).toBeGreaterThan(90);
    expect(sumLegs(['empty'], [], [], beat)[0]).toMatchObject({ frames: 0, fps: 0 });
  });
  it('puts a long gap down to the frame before it', () => {
    const shots = run([17, 17, 17, 90, 17], (i) => ({ parts: { settlements: i === 2 ? 70 : 2, water: 1 }, inside: { ...none, shaders: i === 3 ? 1 : 0 } }));
    expect(hitches(shots, 1)).toEqual([{ leg: 0, at: 1.5, gap: 90, causes: ['settlements 70 ms'] }]);
    expect(sumParts(shots)[0]).toEqual({ name: 'settlements', ms: [2, 70, 70] });
  });
  it('counts what happened between the two frames, and nothing before or after', () => {
    const shots = run([17, 17, 17, 90, 17], (i) => ({ heapMB: i < 3 ? 100 : 60, heapEndMB: i < 3 ? 100 : 60, between: { ...none, shaders: i === 3 ? 3 : 0 }, blocked: i === 3 ? 60 : 0 }));
    expect(hitches(shots, 1)[0].causes).toEqual(['3 shaders', 'clean-up 40 MB', 'other work 60 ms']);
    expect(hitches(shots.map((s, i) => ({ ...s, gap: i === 4 ? 200 : 17 })), 1)[0].causes).toEqual(['script only 5 ms']);
  });
  it('never blames the jump between two legs', () => {
    expect(hitches([shot({}), shot({ leg: 1, gap: 4000, at: 4 }), shot({ leg: 1, gap: 20, at: 5 })], 3).map((h) => h.gap)).toEqual([20]);
  });
});
