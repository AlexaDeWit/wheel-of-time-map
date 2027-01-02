import { defineConfig } from 'vite';

// Relative base: the built map must work from any folder. 'mpa' makes a missing file a real 404.
export default defineConfig({
  base: './',
  appType: 'mpa',
  // gallery.html shows the building kits: see docs/KITS.md. people.html shows how people dress: docs/FIGURES.md.
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, rolldownOptions: { input: ['index.html', 'gallery.html', 'people.html'] } },
});
