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
