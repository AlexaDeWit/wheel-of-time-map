import { expect, it } from 'vitest';
import { choose } from './pick.mjs';

const commits = ['e', 'd', 'c', 'b', 'a'], pick = (o) => choose({ commits, proven: {}, releases: {}, ...o });

it('publishes the newest version that has passed', () => {
  expect(pick({ proven: { d: 4, c: 3 }, releases: { b: 'release-1' } })).toMatchObject({ sha: 'd', run: 4, waiting: ' 1 newer commit has not passed yet.' });
  expect(pick({ proven: { e: 5 } })).toMatchObject({ sha: 'e', run: 5, waiting: '' });
});
it('never goes back, or sends the same version out twice', () => {
  expect(pick({ proven: { c: 3 }, releases: { c: 'release-2' } }).none).toMatch('release-2');
  expect(pick({ proven: { b: 2 }, releases: { c: 'release-2', a: 'release-1' } }).none).toMatch('release-2');
  expect(pick({ releases: { c: 'release-2' } }).none).toBeTruthy();
});
it('rolls back to what has passed or was released, and to nothing else', () => {
  expect(pick({ asked: 'b', proven: { b: 2 }, releases: { c: 'release-2' } })).toMatchObject({ sha: 'b', run: 2 });
  expect(pick({ asked: 'a', releases: { a: 'release-1' } })).toEqual({ sha: 'a' });
  expect(pick({ asked: 'b' }).error).toBeTruthy();
  expect(pick({ asked: 'x', releases: { x: 'release-9' } }).error).toMatch('not on main');
});
