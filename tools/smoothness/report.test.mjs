import { describe, expect, it } from 'vitest';
import flights from './flights.json';
import { compare, overMemory, poseAt, summarise } from './report.mjs';

const frame = (o = {}) => ({ ms: 4, between: 12.7, heapMB: 50, heapEndMB: 50, parts: { terrain: 1, render: 2 }, drawCalls: 40, triangles: 9000, bufferKB: 20, textureKB: 0, shaders: 0, buffers: 0, fetches: 0, ...o });
const calm = () => Array.from({ length: 200 }, () => frame());
const causesOf = (o, at = 100) => { const frames = calm(); frames[at] = frame(o); return summarise({ frames, long: [] }, 200).worst[0].causes.join('; '); };

describe('the smoothness report', () => {
  it('finds nothing late in a calm flight', () => expect(summarise({ frames: calm(), long: [] }, 200).lateFrames).toBe(0));
  it('counts a single missed beat once', () => {
    for (const o of [{ between: 29 }, { ms: 29, between: 12.7 }]) { const frames = calm(); frames[100] = frame(o); expect(summarise({ frames, long: [] }, 200).lateFrames).toBe(1); }
  });
  it.each([
    [{ ms: 60, shaders: 2, stalls: 1 }, '2 shaders made'],
    [{ ms: 60, shaders: 1, stalls: 0 }, '1 shader made in the background'],
    [{ ms: 40, textureKB: 900 }, '900 KB of textures uploaded'],
    [{ ms: 40, bufferKB: 5000 }, '5000 KB of geometry uploaded'],
    [{ ms: 30, heapMB: 20, heapEndMB: 20 }, 'memory clean-up of 30 MB'],
    [{ ms: 45, heapEndMB: 20 }, 'memory clean-up of 30 MB'],
    [{ ms: 45, parts: { terrain: 41, render: 2 } }, 'terrain took 41 ms'],
    [{ between: 80 }, '80 ms between frames'],
  ])('names the cause of %o', (o, cause) => expect(causesOf(o)).toContain(cause));

  it('compares counts as they are, and times after allowing for the machine', () => {
    const run = (o, machineMs = 10) => ({ machineMs, flights: { a: { ...summarise({ frames: calm(), long: [] }, 200), ...o } } });
    expect(compare(run({}), run({}))).toEqual([]);
    expect(compare(run({}), run({ most: { drawCalls: 90, triangles: 9000, uploadKB: 20 } }))).toEqual(['a: most draw calls 40 -> 90']);
    expect(compare(run({ shaders: 2 }), run({ shaders: 2, stalls: 2 }))).toEqual(['a: of them not in the background 0 -> 2']);
    const slow = { ms: { p50: 8, p95: 8, p99: 12, worst: 12 } };
    expect(compare(run({}), run(slow))).toHaveLength(1);
    expect(compare(run({}), run(slow, 30))).toEqual([]);
    expect(compare(run({}), run({ lateFrames: 60 }))).toHaveLength(1);
    expect(compare(run({}), run({ lateFrames: 60 }, 20))).toEqual([]);
  });

  it('fails a phone that holds too much memory, and notices when it grows', () => {
    const run = (gpuMB, pageMB) => ({ machineMs: 10, flights: { 'a/phone': summarise({ frames: calm(), long: [], memory: { gpuMB, pageMB } }, 200) } });
    expect(overMemory(run(160, 150))).toEqual([]);
    expect(overMemory(run(310, 150))).toHaveLength(1);
    expect(compare(run(160, 150), run(220, 150))).toEqual(['a/phone: MB on the graphics card 160 -> 220']);
  });

  it.each(flights)('flight $id starts and ends on its keys and stays above ground', ({ keys }) => {
    expect(poseAt(keys, 0)).toEqual(keys[0].map((v) => expect.closeTo(v, 3)));
    expect(poseAt(keys, 1)).toEqual(keys.at(-1).map((v) => expect.closeTo(v, 2)));
    for (let t = 0; t <= 1; t += 0.01) expect(poseAt(keys, t)[2]).toBeGreaterThan(0);
  });
});
