// Turns recorded frames into a short report. No browser here, so it can be tested alone.
const FRAME = 1000 / 60, LATE = FRAME * 1.5;
const round = (v, d = 1) => Number(v.toFixed(d));

/** A smooth path through keys of [east, north, clear, heading, pitch], t from 0 to 1. Heights ease as ratios. */
export function poseAt(keys, t) {
  const s = Math.min(keys.length - 1.000001, Math.max(0, t * (keys.length - 1))), i = Math.floor(s), u = s - i;
  const key = (k) => keys[Math.min(keys.length - 1, Math.max(0, k))];
  return keys[0].map((_, c) => {
    const v = (k) => (c === 2 ? Math.log(key(k)[2]) : key(k)[c]), [a, b, d, e] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
    const p = b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)));
    return c === 2 ? Math.exp(p) : p;
  });
}

/** Memory freed since the frame before began, in the gap or inside this frame. */
const freedMB = (f, before) => Math.max(before ? before.heapEndMB - f.heapMB : 0, f.heapMB - f.heapEndMB);

/** What a slow frame was doing, most telling first. */
export function causes(f, before, usual) {
  const out = [];
  if (f.shaders) out.push(`${f.shaders} shader${f.shaders > 1 ? 's' : ''} made${f.stalls === 0 ? ' in the background' : ''}`);
  if (f.textureKB > 64) out.push(`${round(f.textureKB, 0)} KB of textures uploaded`);
  if (f.bufferKB > Math.max(64, usual.bufferKB * 2)) out.push(`${round(f.bufferKB, 0)} KB of geometry uploaded`);
  const freed = freedMB(f, before);
  if (freed > 2) out.push(`memory clean-up of ${round(freed, 0)} MB`);
  if (f.fetches) out.push(`${f.fetches} download${f.fetches > 1 ? 's' : ''} arrived`);
  const slow = Object.entries(f.parts).filter(([k, v]) => v > Math.max(2, (usual.parts[k] ?? 0) * 2)).sort((a, b) => b[1] - a[1]).slice(0, 2);
  for (const [k, v] of slow) out.push(`${k} took ${round(v)} ms`);
  if (f.between > LATE) out.push(`${round(f.between)} ms between frames, outside the layers`);
  return out.length ? out : ['no single cause'];
}

export function summarise({ frames, long, memory }, planned) {
  const sorted = (of) => frames.map(of).sort((a, b) => a - b), at = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))] ?? 0;
  const median = (of) => at(sorted(of), 0.5), most = (of) => Math.max(0, ...frames.map(of));
  const usual = { bufferKB: median((f) => f.bufferKB), parts: Object.fromEntries(Object.keys(frames[0]?.parts ?? {}).map((k) => [k, median((f) => f.parts[k] ?? 0)])) };
  const ms = sorted((f) => f.ms), cost = (f) => f.ms + Math.max(0, f.between - FRAME);
  const worst = frames.map((f, i) => ({ f, i })).sort((a, b) => cost(b.f) - cost(a.f)).slice(0, 5)
    .map(({ f, i }) => ({ ms: round(cost(f)), second: round(i / 60), causes: causes(f, frames[i - 1], usual) }));
  const p99Of = (k) => round(at(sorted((f) => f.parts[k] ?? 0), 0.99), 2);
  return {
    frames: frames.length, planned,
    // From the start of one frame to the start of the next, so a single missed beat counts.
    lateFrames: frames.filter((f, i) => i && frames[i - 1].ms + f.between > LATE).length,
    longTasks: long.length,
    ms: { p50: round(at(ms, 0.5)), p95: round(at(ms, 0.95)), p99: round(at(ms, 0.99)), worst: round(at(ms, 1)) },
    most: { drawCalls: most((f) => f.drawCalls), triangles: Math.round(most((f) => f.triangles)), uploadKB: Math.round(most((f) => f.bufferKB + f.textureKB)) },
    uploadMB: round(frames.reduce((n, f) => n + f.bufferKB + f.textureKB, 0) / 1024),
    missing: frames.filter((f) => f.missing).length,
    shaders: frames.reduce((n, f) => n + f.shaders, 0),
    stalls: frames.reduce((n, f) => n + (f.stalls ?? 0), 0),
    heapDrops: frames.filter((f, i) => freedMB(f, frames[i - 1]) > 2).length,
    ...(memory && { memory: { gpuMB: Math.round(memory.gpuMB), pageMB: Math.round(memory.pageMB) } }),
    parts: Object.fromEntries(Object.keys(usual.parts).map((k) => [k, p99Of(k)])),
    worst,
  };
}

/** Megabytes a screen may hold, on the graphics card and in the page together. Counts, so they carry over to real devices. */
export const MEMORY_LIMIT = { phone: 450, desktop: 680 };
/** Lines on flights that end up holding more than that. */
export const overMemory = (run) => Object.entries(run.flights).flatMap(([key, { memory }]) => {
  const limit = MEMORY_LIMIT[key.split('/')[1]], total = memory ? memory.gpuMB + memory.pageMB : 0;
  return total > limit ? [`${key}: holds ${total} MB, limit ${limit}`] : [];
});

/** Lines on what got clearly worse. Counts are compared as they are, and times after allowing for the machine. */
export function compare(last, now) {
  const out = [], speed = now.machineMs / last.machineMs;
  for (const [key, b] of Object.entries(now.flights)) {
    const a = last.flights[key];
    if (!a) continue;
    const count = (what, was, is, slack) => { if (is > was * 1.2 + slack) out.push(`${key}: ${what} ${was} -> ${is}`); };
    count('most draw calls', a.most.drawCalls, b.most.drawCalls, 5);
    count('most triangles', a.most.triangles, b.most.triangles, 10_000);
    count('most KB uploaded in a frame', a.most.uploadKB, b.most.uploadKB, 200);
    if (a.memory && b.memory) {
      count('MB on the graphics card', a.memory.gpuMB, b.memory.gpuMB, 5);
      count('MB in the page', a.memory.pageMB, b.memory.pageMB, 10);
    }
    count('shaders made in flight', a.shaders, b.shaders, 1);
    if (a.stalls !== undefined) count('of them not in the background', a.stalls, b.stalls, 0);
    if (speed < 1.25) count('late frames', a.lateFrames, b.lateFrames, Math.max(5, b.planned * 0.02)); // a slower machine is late more often
    if (b.ms.p99 > a.ms.p99 * speed * 1.5 + 2) out.push(`${key}: script at the 99th percentile ${a.ms.p99} -> ${b.ms.p99} ms (this machine is ${round(speed, 2)} times as slow)`);
  }
  return out;
}
