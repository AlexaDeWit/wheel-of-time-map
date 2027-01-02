import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (name) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');
const check = read('check'), publish = read('publish');
const job = (text, name) => text.slice(text.indexOf(`\n  ${name}:\n`)).split(/\n {2}(?=\S)/)[1];

it('runs on main all that stands between a merge and the live map', () => {
  for (const c of ['npm run typecheck', 'npm test', 'tools/check/run.py --skip world']) expect(job(check, 'tests')).toContain(c);
  for (const c of ['npm run bake', 'npm run release --', '--dir out/release/site --published', 'tools/release/download.mjs', 'name: staged']) expect(job(check, 'site')).toContain(c);
});
it('searches every pull request for what must not go public, and opens the map', () => {
  const pull = job(check, 'check');
  expect(pull).toContain('- run: npm run release --'); // no condition on it
  expect(pull).toContain('--published');
  expect(pull).not.toContain('npm run bake');
});
it('only opens the map on machines without a graphics card, and holds nothing up for a phone', () => {
  for (const [line] of (check + publish).matchAll(/.*tools\/flight.*|.*npm run flight.*/g)) expect(line).toMatch(/--published|--url/); // see OPENS_ONLY in tools/flight/run.mjs
  expect(check + publish).not.toMatch(/--screen|npm run (smoothness|popping|drift|steady)/);
});
it('sends out only what was staged and passed on main, or an earlier release', () => {
  expect(publish).toContain('gh run download "$RUN" -R "$REPO" -n staged');
  expect(readFileSync('tools/release/pick.mjs', 'utf8')).toContain('workflows/check.yml/runs?branch=main&event=push&status=success');
  expect(publish).not.toContain('actions/cache');
});
