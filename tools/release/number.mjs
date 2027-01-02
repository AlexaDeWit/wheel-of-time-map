// Writes the staged world.json with its release number and "what's new" notes, and checks it again for anything private.
// Everything else on the site stays as it was flown, so a version that has passed is published without building it again.
//   node tools/release/number.mjs --release 3 [--live <live world.json>]
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { argv, exit } from 'node:process';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { findPrivate, numberNotes } from './stage.mjs';

/** The staged world before it has a number, beside the site and never part of it. */
export const UNNUMBERED = 'unnumbered.json';

export function number(out, release, live) {
  const world = JSON.parse(readFileSync(join(out, UNNUMBERED), 'utf8'));
  world.meta.release = release;
  numberNotes(world.meta, live ? JSON.parse(readFileSync(live, 'utf8')) : null, release);
  const body = Buffer.from(JSON.stringify(world)), found = findPrivate({ 'world/world.json': body });
  if (found.length) { console.error(`This must not go public:\n${found.join('\n')}`); exit(1); }
  writeFileSync(join(out, 'site/world/world.json'), body);
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  const { values: args } = parseArgs({ options: { release: { type: 'string' }, live: { type: 'string' } } }), release = Number(args.release);
  if (!Number.isInteger(release) || release < 1) { console.error('Give --release N, one more than the live map.'); exit(1); }
  number(resolve('out/release'), release, args.live);
  console.log(`Numbered release ${release}.`);
}
