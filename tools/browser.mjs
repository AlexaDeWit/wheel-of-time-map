// Chromium with WebGPU drawn in software, for machines with no graphics card. Only the full browser has it, not
// the small "headless shell". The watchdog would stop it on a slow machine, taking it for a hung card.
import { chromium } from 'playwright';

const FLAGS = ['--disable-gpu-watchdog', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'];
/** `trouble` hears what Chromium says when its graphics process stops. */
export const launch = ({ args = [], trouble } = {}) => chromium.launch({
  channel: 'chromium', args: [...FLAGS, ...args],
  ...(trouble && { logger: {
    isEnabled: (name) => name === 'browser',
    log: (_, __, text) => { if (/GPU process|FATAL|Check failed|signal \d|out of memory/i.test(String(text))) trouble(String(text)); },
  } }),
});

/** Has each frame wait until the last is drawn. Software draws more slowly than frames are asked for, and new shaders would wait
 *  behind them all. Call it before the page opens. tools/flight/run.mjs does the same and can hold frames too. */
export const paced = (page) => page.addInitScript(() => {
  const draw = window.requestAnimationFrame.bind(window), device = GPUAdapter.prototype.requestDevice;
  let drawnUp = () => Promise.resolve();
  window.requestAnimationFrame = (cb) => (drawnUp().then(() => draw(cb)), 0);
  GPUAdapter.prototype.requestDevice = async function (...a) { const d = await device.apply(this, a); drawnUp = () => d.queue.onSubmittedWorkDone(); return d; };
});

/** The next frame as a PNG. A screenshot misses what WebGPU drew. */
export async function picture(page) {
  const url = await page.evaluate(() => new Promise((done) => {
    const { renderer } = window.__map.ctx, { backend } = renderer, finish = backend.finishRender;
    backend.finishRender = function (...a) { // the canvas can be read only right after it is drawn
      finish.apply(this, a);
      if (renderer.getRenderTarget()) return;
      backend.finishRender = finish;
      done(renderer.domElement.toDataURL());
    };
  }));
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}
