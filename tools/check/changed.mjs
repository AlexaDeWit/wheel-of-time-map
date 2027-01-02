// Runs only the checks that a branch's files can break, for a quick answer while working.
//   node tools/check/changed.mjs [--since origin/main]
//   node tools/check/changed.mjs --plan    in check.yml: does this change need the world and the flights?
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
export const BUILT_IN = /^(world\/(cities|hills|isles|country|farming|trade|trees|undergrowth|skeleton\/globe)|research\/peoples\/[^/]+)\.json$/;

/** The commands to run for these files. */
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
  if (app.some((f) => !GALLERY.test(f) && !/\.test\.\w+$/.test(f))) run.push('npm run build', 'npm run flight');
  else if (app.length) run.push('npm run build');
  return run;
}

/** Can these files change the map that visitors see, or how it is made? The gallery, research, notes and tests can't, and check.yml then
 *  doesn't fly. */
export const needsSite = (files) => files.some((f) => !/\.md$|\.test\.\w+$|\/test_\w+\.py$|^(news|docs)\/|^world\/areas\/STATUS\.json$/.test(f) && !GALLERY.test(f) && (BUILT_IN.test(f) || !/^research\//.test(f)));

if (argv.includes('--plan')) {
  // GitHub's merge of a pull request and main has main as its first parent.
  const files = execFileSync('git', ['diff', '--name-only', '--no-renames', 'HEAD^1', 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const site = needsSite(files), python = plan(files).find((c) => c.startsWith('python3')) ?? '';
  console.log(`${site ? 'Flies.' : 'These files change nothing on the map, so it is not flown.'} ${python}`);
  appendFileSync(env.GITHUB_OUTPUT, `site=${site || ''}\npython=${python}\nworld=${files.some((f) => f.startsWith('world/')) || ''}\nshapes=${python && !python.includes('--skip') || ''}\n`);
} else if (import.meta.url === pathToFileURL(argv[1]).href) {
  const at = argv.indexOf('--since'), since = at > 0 ? argv[at + 1] : 'origin/main';
  const files = execFileSync('git', ['diff', '--name-only', '--no-renames', `${since}...HEAD`], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const run = plan(files, since);
  console.log(`${files.length} files changed. ${run.length ? `Checks:\n  ${run.join('\n  ')}` : 'Nothing to check.'}`);
  for (const command of run) {
    console.log(`\n> ${command}`);
    const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
    if (status) exit(status);
  }
}
