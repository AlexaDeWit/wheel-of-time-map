import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('deletes finished branches and no others', () => {
  const { status, stdout, stderr } = spawnSync('bash', ['tools/branches/prune.test.sh'], { encoding: 'utf8' });
  expect(status, stdout.split('\n').filter((l) => !l.startsWith('ok')).join('\n') + stderr).toBe(0);
}, 120_000);
