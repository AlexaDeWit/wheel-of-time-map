import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BUILT_IN, needsSite, plan } from './changed.mjs';

const runs = (...files) => plan(files).join('; ');

it('runs nothing for notes', () => expect(plan(['docs/KITS.md', 'world/areas/STATUS.json'])).toEqual([]));
it('tests, builds and flies a kit', () => {
  const kit = plan(['src/kits/andor/index.ts', 'research/structures/andor.json', 'docs/KITS.md']);
  expect(kit).toEqual(expect.arrayContaining(['npm run typecheck', 'npx vitest run src/core tools/check src/kits country.test src/layers/journeys', 'npm run build', 'npm run flight', 'python3 tools/check/run.py --skip bake world']));
});
it('flies for anything the map draws', () => {
  for (const f of ['src/layers/water/index.ts', 'src/contracts.ts', 'index.html', 'tools/flight/run.mjs', 'src/styles/woven/index.ts', 'src/main.css']) expect(runs(f), f).toContain('flight');
  expect(runs('src/layers/water/water.test.ts')).not.toContain('flight');
});
it('tests the whole world for its data and tools', () => {
  for (const f of ['world/rivers.json', 'tools/bake/bake.py', 'tools/requirements.txt', 'tools/bake/stands.json']) expect(runs(f), f).toMatch(/run\.py($|;)/);
  expect(runs('src/contracts.ts')).toMatch(/run\.py($|;)/); // test_bake.py reads it
  expect(runs('world/skeleton/places.json')).toContain('src/layers/settlements');
});
it('runs every test when the way things are built or checked changes', () => {
  for (const f of ['package-lock.json', '.github/workflows/check.yml', 'tools/testworld/build.mjs', 'vite.config.ts']) expect(runs(f), f).toMatch(/run\.py;.*npx vitest run;.*flight/);
});
it('tests a news note and the records on the cards', () => {
  expect(runs('news/2027-01-01-x.json')).toContain('vitest run src/core');
  expect(runs('research/peoples/aiel.json')).toMatch(/run\.py --skip.*flight/);
});
it('tests the branch cleanup by itself', () => expect(plan(['tools/branches/prune.sh'])).toEqual(['bash tools/branches/prune.test.sh']));
it('flies for world data that is built into the app', () => {
  const inside = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /(?<!\.test)\.ts$/.test(f))
    .flatMap((f) => [...readFileSync(`src/${f}`, 'utf8').matchAll(/from '(?:\.\.\/)+(world\/[^']+\.json)'/g)].map((m) => m[1]));
  expect(inside.length).toBeGreaterThan(0);
  for (const f of inside) { expect(f).toMatch(BUILT_IN); expect(runs(f), f).toContain('flight'); }
});
it('does not fly for the gallery', () => expect(runs('src/gallery/main.ts')).toMatch(/npm run build$/));
it('may leave out the flight for the gallery because the map does not use it', () => {
  const code = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.ts$/.test(f) && !/^gallery\/|\.test\.ts$/.test(f));
  const users = code.filter((f) => /(from|import|glob)\b[^;'"]*['"][^'"]*\/gallery\//.test(readFileSync(`src/${f}`, 'utf8')));
  expect(users, 'The map uses the gallery now: empty GALLERY in changed.mjs').toEqual([]);
});
it('stages and flies the site for all that can change the map, and for nothing else', () => {
  for (const f of ['src/layers/water/index.ts', 'src/kits/andor/index.ts', 'index.html', 'public/still.jpg', 'world/skeleton/places.json', 'world/trees.json', 'research/peoples/andoran.json', 'tools/bake/bake.py', 'tools/release/build.mjs', '.github/workflows/check.yml', 'package-lock.json']) expect(needsSite(['docs/KITS.md', f]), f).toBe(true);
  for (const f of ['docs/KITS.md', 'news/a.json', 'src/gallery/main.ts', 'gallery.html', 'research/structures/andor.json', 'src/core/globe.test.ts', 'tools/bake/test_bake.py', 'world/areas/STATUS.json']) expect(needsSite([f]), f).toBe(false);
});
