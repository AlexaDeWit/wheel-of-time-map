// Chooses what publish.yml sends out: the newest version of main that check.yml has passed, so a publish never finds out late that it can't go.
//   ASKED=<tag or commit, or empty> REPO=<owner/name> node tools/release/pick.mjs    writes sha, run, go and last to GITHUB_OUTPUT
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { argv, env, exit } from 'node:process';
import { pathToFileURL } from 'node:url';

/** `commits` is main, newest first. `proven` is { commit: run id }. `releases` is { commit: tag }, of releases that came out whole.
 *  Returns { sha, run } to publish, { sha } to build again, { none: why } or { error: why }. */
export function choose({ asked, commits, proven, releases }) {
  if (asked) {
    if (!commits.includes(asked)) return { error: `${asked} is not on main.` };
    if (proven[asked]) return { sha: asked, run: proven[asked] };
    return releases[asked] ? { sha: asked } : { error: `${asked} has not passed check.yml and was never released.` };
  }
  const at = commits.findIndex((c) => proven[c]), live = commits.findIndex((c) => releases[c]);
  if (at < 0) return { none: 'No version has passed check.yml yet.' };
  const waiting = at ? ` ${at} newer commit${at > 1 ? 's have' : ' has'} not passed yet.` : '';
  if (live >= 0 && at >= live) return { none: `${releases[commits[live]]} is the newest version that has passed.${waiting}` };
  return { sha: commits[at], run: proven[commits[at]], waiting };
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  const lines = (cmd, ...a) => execFileSync(cmd, a, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const { REPO, ASKED } = env, asked = ASKED && lines('git', 'rev-parse', '--verify', `${ASKED}^{commit}`)[0];
  // Runs started by a push to main of this repository, never one of a pull request or a fork.
  const passed = lines('gh', 'api', `repos/${REPO}/actions/workflows/check.yml/runs?branch=main&event=push&status=success&per_page=100`,
    '--jq', `.workflow_runs[] | select(.event == "push" and .head_branch == "main" and .head_repository.full_name == .repository.full_name) | "\\(.head_sha) \\(.id)"`).map((l) => l.split(' '));
  const commits = lines('git', 'rev-list', 'origin/main'), proven = {};
  // The staged site is kept for 30 days. The newest run that still has it is enough.
  for (const [sha, id] of passed.sort(([a], [b]) => commits.indexOf(a) - commits.indexOf(b))) {
    if (!commits.includes(sha) || (asked && sha !== asked)) continue;
    if (!lines('gh', 'api', `repos/${REPO}/actions/runs/${id}/artifacts?name=staged`, '--jq', '.artifacts[] | select(.expired | not) | .id').length) continue;
    proven[sha] = id;
    break;
  }
  const out = new Set(lines('gh', 'api', `repos/${REPO}/releases?per_page=100`, '--jq', '.[] | select(.draft | not) | .tag_name'));
  const tags = lines('git', 'tag', '--list', 'release-*', '--sort=v:refname');
  // A rollback may name any release, also one whose download failed.
  const releases = Object.fromEntries(tags.filter((t) => asked || out.has(t)).map((t) => [lines('git', 'rev-parse', `${t}^{commit}`)[0], t]));
  const { sha, run = '', none, error, waiting = '' } = choose({ asked, commits, proven, releases });
  if (error) { console.error(error); exit(1); }
  console.log(none ?? `Publishing ${sha}${run ? `, which passed in run ${run}` : ', built again'}.${waiting}`);
  const last = tags.at(-1)?.slice('release-'.length) ?? '';
  appendFileSync(env.GITHUB_OUTPUT ?? '/dev/stdout', `last=${last}\n${none ? '' : `go=true\nsha=${sha}\nrun=${run}\n`}`);
}
