/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
// @ts-expect-error plain JavaScript tool
import { opening } from './tools/opening.mjs';

// Relative base: the built map must work from any folder. 'mpa' makes a missing file a real 404.
export default defineConfig({
  base: './',
  appType: 'mpa',
  plugins: [opening()],
  test: { testTimeout: 60_000, hookTimeout: 60_000 }, // for a test that hangs: a slow machine must fail nothing
  // gallery.html shows the building kits: see docs/KITS.md. people.html shows how people dress: docs/FIGURES.md.
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, rolldownOptions: { input: ['index.html', 'gallery.html', 'people.html'] } },
});
