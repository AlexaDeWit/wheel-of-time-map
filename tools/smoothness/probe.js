// Runs in the page before the map. Counts what each frame asks of the browser, and skips the drawing itself,
// so that this machine's software renderer doesn't hide what the script costs.
(() => {
  const now = performance.now.bind(performance);
  const work = { drawCalls: 0, triangles: 0, bufferKB: 0, textureKB: 0, shaders: 0, buffers: 0, fetches: 0 };
  const probe = { frames: [], on: false, step: null, work };
  window.__probe = probe;
  const gl = WebGL2RenderingContext.prototype;
  const wrap = (name, fn) => { const was = gl[name]; gl[name] = function (...a) { return fn.call(this, was, a); }; };
  const tris = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0);
  const count = (mode, n, copies) => { work.drawCalls++; work.triangles += tris(mode, n) * copies; };
  wrap('drawElements', (_, a) => count(a[0], a[1], 1));
  wrap('drawArrays', (_, a) => count(a[0], a[2], 1));
  wrap('drawElementsInstanced', (_, a) => count(a[0], a[1], a[4]));
  wrap('drawArraysInstanced', (_, a) => count(a[0], a[2], a[3]));
  const bytes = (v) => (typeof v === 'number' ? v : v?.byteLength ?? 0) / 1024;
  wrap('bufferData', function (was, a) { work.bufferKB += bytes(a[1]); work.buffers++; return was.apply(this, a); });
  wrap('bufferSubData', function (was, a) { work.bufferKB += a[4] ? (a[4] * a[2].BYTES_PER_ELEMENT) / 1024 : bytes(a[2]); return was.apply(this, a); });
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) {
    wrap(n, function (was, a) { const v = a.findLast((x) => x?.byteLength); if (v) work.textureKB += v.byteLength / 1024; return was.apply(this, a); });
  }
  wrap('linkProgram', function (was, a) { work.shaders++; return was.apply(this, a); });

  // What the page holds on the graphics card. Textures get their room with texStorage, buffers with bufferData.
  const SIZE = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822f: 4, 0x822e: 4, 0x8230: 8, 0x8051: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8c3a: 4 };
  const bound = new Map(), held = new Map();
  probe.unknown = new Set();
  const room = (o, format, texels) => {
    if (!SIZE[format]) probe.unknown.add(format.toString(16));
    held.set(o, (SIZE[format] ?? 4) * texels);
  };
  for (const n of ['bindTexture', 'bindBuffer', 'bindRenderbuffer']) wrap(n, function (was, a) { bound.set(a[0], a[1]); return was.apply(this, a); });
  for (const n of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer']) wrap(n, function (was, a) { held.delete(a[0]); return was.apply(this, a); });
  const mips = (levels) => (levels > 1 ? 4 / 3 : 1);
  wrap('texStorage2D', function (was, a) { room(bound.get(a[0]), a[2], a[3] * a[4] * mips(a[1]) * (a[0] === 0x8513 ? 6 : 1)); return was.apply(this, a); });
  wrap('texStorage3D', function (was, a) { room(bound.get(a[0]), a[2], a[3] * a[4] * a[5] * mips(a[1])); return was.apply(this, a); });
  wrap('renderbufferStorage', function (was, a) { room(bound.get(a[0]), a[1], a[2] * a[3]); return was.apply(this, a); });
  wrap('renderbufferStorageMultisample', function (was, a) { room(bound.get(a[0]), a[2], a[3] * a[4] * a[1]); return was.apply(this, a); });
  const sized = gl.bufferData;
  gl.bufferData = function (...a) { held.set(bound.get(a[0]), bytes(a[1]) * 1024); return sized.apply(this, a); };
  probe.gpuMB = () => [...held.values()].reduce((a, b) => a + b, 0) / 1048576;

  const fetched = window.fetch;
  window.fetch = (...a) => fetched(...a).finally(() => { work.fetches++; });

  // The map's clock moves a sixtieth of a second a frame, however long the frame took, so every run draws
  // the same frames along the route.
  const raf = window.requestAnimationFrame.bind(window);
  let clock = 0, stamp = -1, ended = 0;
  window.requestAnimationFrame = (cb) => raf((t) => {
    if (t !== stamp) { stamp = t; clock += 1000 / 60; }
    const start = now(), before = { ...work }, heap = performance.memory?.usedJSHeapSize ?? 0;
    probe.step?.();
    cb(clock);
    const end = now();
    if (!probe.on || !window.__map) { ended = 0; return; }
    const f = { ms: end - start, between: ended ? start - ended : 0, start, heapMB: heap / 1048576, heapEndMB: (performance.memory?.usedJSHeapSize ?? 0) / 1048576, parts: { ...window.__map.stats.parts } };
    for (const k in work) f[k] = work[k] - (probe.last?.[k] ?? before[k]); // with what came in since the last frame
    probe.last = { ...work };
    probe.frames.push(f);
    ended = end;
  });
  // Work outside frames: decoding, unpacking and set-up that blocks the page.
  probe.long = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) probe.long.push({ start: e.startTime, ms: e.duration }); }).observe({ entryTypes: ['longtask'] });
})();
