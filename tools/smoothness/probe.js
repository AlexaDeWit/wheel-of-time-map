// Runs in the page before the map. Counts what each frame asks of the browser, and skips the drawing itself,
// so that this machine's software renderer doesn't hide what the script costs.
(() => {
  const now = performance.now.bind(performance);
  const work = { drawCalls: 0, triangles: 0, bufferKB: 0, textureKB: 0, shaders: 0, buffers: 0, fetches: 0 };
  const probe = { frames: [], on: false, step: null, work };
  window.__probe = probe;
  const wrap = (type, name, fn) => { const was = type.prototype[name]; type.prototype[name] = function (...a) { return fn.call(this, was, a); }; };
  const lists = new WeakSet(); // pipelines that draw triangles, not strips, lines or points
  const passes = new WeakMap();
  const draw = (pass, n, copies) => { work.drawCalls++; if (passes.get(pass)) work.triangles += (n / 3) * copies; };
  wrap(GPURenderPassEncoder, 'setPipeline', function (was, a) { passes.set(this, lists.has(a[0])); return was.apply(this, a); });
  wrap(GPURenderPassEncoder, 'draw', function (_, [n, copies = 1]) { draw(this, n, copies); });
  wrap(GPURenderPassEncoder, 'drawIndexed', function (_, [n, copies = 1]) { draw(this, n, copies); });
  // What the graphics card decides to draw isn't known here, so only the call is counted.
  wrap(GPURenderPassEncoder, 'drawIndirect', () => { work.drawCalls++; });
  wrap(GPURenderPassEncoder, 'drawIndexedIndirect', () => { work.drawCalls++; });
  for (const name of ['createRenderPipeline', 'createRenderPipelineAsync']) {
    wrap(GPUDevice, name, function (was, a) {
      work.shaders++;
      const made = was.apply(this, a), keep = (p) => { if ((a[0].primitive?.topology ?? 'triangle-list') === 'triangle-list') lists.add(p); return p; };
      return made instanceof Promise ? made.then(keep) : keep(made);
    });
  }
  wrap(GPUDevice, 'createBuffer', function (was, a) { work.buffers++; if (a[0].mappedAtCreation) work.bufferKB += a[0].size / 1024; return was.apply(this, a); });
  wrap(GPUQueue, 'writeBuffer', function (was, a) { // the last two count elements of a typed array, and bytes otherwise
    const [, , data, from = 0, n] = a, each = data.BYTES_PER_ELEMENT ?? 1;
    work.bufferKB += (n === undefined ? data.byteLength - from * each : n * each) / 1024;
    return was.apply(this, a);
  });
  wrap(GPUQueue, 'writeTexture', function (was, a) { work.textureKB += a[1].byteLength / 1024; return was.apply(this, a); });
  wrap(GPUQueue, 'copyExternalImageToTexture', function (was, a) { const s = a[2]; work.textureKB += ((s.width ?? s[0]) * (s.height ?? s[1] ?? 1) * 4) / 1024; return was.apply(this, a); });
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
