import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (name) => readFileSync(`.github/workflows/${name}.yml`, 'utf8');
const check = read('check'), publish = read('publish');
/** The commands of a workflow that build or test the map, without what differs between the two. */
const commands = (text) => [...text.matchAll(/^(?:\s*- |\s*)(?:run: )?((?:npm (?:run \S+|test)|python3 |node tools\/)[^#\n]*)/gm)]
  .map((m) => m[1].replace(/ --release .*| -- --screen \w+/, '').trim()).filter((c) => !c.includes('/next.mjs'));

it('checks on a pull request all that a publish runs before the map goes out', () => {
  const build = publish.slice(publish.indexOf('\n  build:'), publish.indexOf('\n  deploy:'));
  expect(commands(build).length).toBeGreaterThan(6);
  expect(commands(check)).toEqual(expect.arrayContaining(commands(build)));
});
it('leaves the phone out, here and in the publish: it holds nothing up', () => expect(check + publish).not.toContain('--screen'));
it('keeps the baked world for the publish', () => {
  const key = (text) => /key: (world-.*)/.exec(text)[1];
  expect(key(check)).toBe(key(publish));
});
