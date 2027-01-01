// Chromium with WebGPU drawn in software, for machines with no graphics card. Only the full browser has it, not
// the small "headless shell".
import { chromium } from 'playwright';

const FLAGS = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--ignore-gpu-blocklist'];
export const launch = (...more) => chromium.launch({ channel: 'chromium', args: [...FLAGS, ...more] });
