import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import os from 'node:os';
console.log('cores', os.cpus().length, os.cpus()[0].model, 'mem', os.totalmem() / 2 ** 30);
const F = ['--disable-gpu-watchdog', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'];
const srv = spawn('npx', ['vite', 'preview', '--port', '4199'], { stdio: 'inherit' }); await new Promise((r) => setTimeout(r, 3000));
const pick = (...drop) => F.filter((f) => !drop.some((d) => f.includes(d)));
const L = ['--enable-logging=stderr', '--v=0'], lava = [...pick('use-webgpu-adapter', 'use-angle', 'use-vulkan'), '--use-angle=vulkan', '--use-vulkan=native'];
for (const [name, args, env] of [['as is', [...F, ...L]], ['in process', [...F, ...L, '--in-process-gpu']], ['lavapipe', [...lava, ...L], { VK_DRIVER_FILES: process.env.LVP }], ['lavapipe, gl angle', [...pick('use-webgpu-adapter', 'use-angle', 'use-vulkan'), '--use-angle=swiftshader', '--use-vulkan=native', ...L], { VK_DRIVER_FILES: process.env.LVP }]]) {
  let seen = 0, errs = 0; const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const b = await chromium.launch({ channel: 'chromium', args, env: { ...process.env, ...env }, logger: { isEnabled: (n) => n === 'browser', log: (_, __, t) => { t = String(t); if (!/<launching>|dbus|CONSOLE/.test(t) && seen++ < 40) console.log('   [b]', T(), t.slice(0, 260)); } } });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('console', (m) => errs++ < 24 && console.log('   [c]', T(), m.text().slice(0, 300))); p.on('pageerror', (e) => errs++ < 3 && console.log('   [e]', T(), e.message.slice(0, 200)));
  await p.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; const A = GPUAdapter.prototype, rd = A.requestDevice; A.requestDevice = async function (...a) { console.log('adapter', this.info.architecture, this.info.description); const d = await rd.apply(this, a); console.log('device'); window.__d = d; const s = d.queue.submit; let n = 0; d.queue.submit = function (...x) { const r = s.apply(this, x), k = n++, t = performance.now(); if (k < 12) d.queue.onSubmittedWorkDone().then(() => console.log('submit', k, 'done in', Math.round(performance.now() - t))); return r; }; return d; }; let f = 0; const tick = () => { if (f++ < 4 || f % 60 === 0) console.log('raf', f); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const end = Date.now() + 16000;
  await p.goto('http://localhost:4199/?tier=low&world=test-world').catch((e) => console.log(e.message));
  while (Date.now() < end) { await new Promise((r) => setTimeout(r, 4000)); console.log(name, T(), JSON.stringify(await Promise.race([p.evaluate(() => { const m = window.__map; return m ? [m.stats.frames, m.stats.waiting, m.stats.triangles] : document.querySelector('.fatal')?.textContent ?? 'no map'; }).catch((e) => e.message), new Promise((r) => setTimeout(r, 3000, 'no answer'))]))); }
  await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]);
}
srv.kill(); process.exit();
