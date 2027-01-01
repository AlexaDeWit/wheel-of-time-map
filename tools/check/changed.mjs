// Runs only the checks that a pull request's files can break. `npm run check` runs them all, and so does every publish.
//   node tools/check/changed.mjs [--since origin/main] [--plan]
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { argv, env, exit } from 'node:process';
import { pathToFileURL } from 'node:url';

const RESEARCH = 'python3 tools/check/run.py --skip bake world';
/** Files that say how everything is built or checked. */
const ALL = /^(package(-lock)?\.json|tsconfig.*\.json|vite\.config\.ts|\.github\/|tools\/(check\/changed|testworld\/))/;
/** The galleries are pages of their own. The building kits are also on the map. */
const GALLERY = /^(src\/gallery\/|(gallery|people)\.html$)/;
/** Data built into the app itself. changed.test.mjs fails if one is missing here. */
export const BUILT_IN = /^(world\/(cities|country|trade|trees|undergrowth|skeleton\/globe)|research\/peoples\/[^/]+)\.json$/;

/** The commands to run for these files, and what they need installed. */
export function plan(files, since = 'origin/main') {
  files = files.filter((f) => !f.endsWith('.md') && f !== 'world/areas/STATUS.json');
  const any = (...kinds) => files.some((f) => ALL.test(f) || kinds.some((k) => k.test(f)));
  const run = [];
  if (any(/^world\//, /^tools\/.*\.(py|json|txt)$/, /^src\/contracts\.ts$/)) run.push('python3 tools/check/run.py');
  else if (any(/^research\//)) run.push(RESEARCH);
  if (files.some((f) => /^tools\/branches\/.*\.sh$/.test(f)) && !any()) run.push('bash tools/branches/prune.test.sh');
  const code = (f) => /^(src\/|public\/|[^/]+\.html$|tools\/.*\.(m?js|ts)$)/.test(f) || BUILT_IN.test(f);
  if (files.some(code) || any(/^world\//, /^research\//, /^news\//, /^tools\/.*\.json$/)) {
    run.push('npm run typecheck', 'npm run testworld');
    if (any()) run.push('npx vitest run');
    else {
      // --changed follows imports. These read files too: the rules for all code and for these checks, the research, and the real places.
      const also = ['src/core', 'tools/check', ...(any(/^research\//) ? ['src/kits', 'country.test', 'src/layers/journeys'] : []), ...(any(/^world\//) ? ['src/layers/settlements', 'src/layers/journeys'] : [])];
      run.push(`npx vitest run ${also.join(' ')}`, `npx vitest run --changed ${since} --passWithNoTests`);
    }
  }
  const app = files.filter((f) => code(f) || ALL.test(f));
  // The desktop flight takes three times as long, so it waits for the publish and for `npm run check`.
  if (app.some((f) => !GALLERY.test(f) && !/\.test\.\w+$/.test(f))) run.push('npm run build', 'npm run flight -- --screen phone');
  else if (app.length) run.push('npm run build');
  const needs = (word) => run.some((c) => c.startsWith(word));
  return { run, python: needs('python3'), node: needs('np'), browser: needs('npm run flight') };
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  const at = argv.indexOf('--since'), since = at > 0 ? argv[at + 1] : 'origin/main';
  const files = execFileSync('git', ['diff', '--name-only', '--no-renames', `${since}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const { run, ...needs } = plan(files, since);
  console.log(`${files.length} files changed. ${run.length ? `Checks:\n  ${run.join('\n  ')}` : 'Nothing to check.'}`);
  if (argv.includes('--plan')) { if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, Object.entries(needs).map(([k, v]) => `${k}=${v || ''}\n`).join('')); }
  else for (const command of run) {
    console.log(`\n> ${command}`);
    const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
    if (status) exit(status);
  }
}
