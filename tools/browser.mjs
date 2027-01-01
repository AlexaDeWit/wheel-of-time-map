// Chromium with WebGPU drawn in software, for machines with no graphics card. Only the full browser has it, not
// the small "headless shell". The watchdog would stop it on a slow machine, taking it for a hung card.
import { chromium } from 'playwright';

const FLAGS = ['--disable-gpu-watchdog', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'];
export const launch = (...more) => chromium.launch({ channel: 'chromium', args: [...FLAGS, ...more] });
