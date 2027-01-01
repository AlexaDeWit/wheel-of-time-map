// Adds a preview of another branch to the staged site, at /next/, with the same world. It takes the branch's built files and runs none of them.
//   node tools/release/next.mjs <dist>
import { cpSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { findPrivate } from './stage.mjs';

const from = resolve(process.argv[2]), site = resolve('out/release/site'), out = resolve('out/release/next');

rmSync(out, { recursive: true, force: true });
cpSync(from, out, { recursive: true, filter: (p) => !['world', 'test-world'].includes(relative(from, p)) });
for (const p of ['world', 'licenses.txt']) cpSync(join(site, p), join(out, p), { recursive: true });

const files = {};
for (const e of readdirSync(out, { recursive: true, withFileTypes: true })) if (e.isFile()) {
  const p = join(e.parentPath, e.name);
  files[relative(out, p).replaceAll('\\', '/')] = readFileSync(p);
}
const found = findPrivate(files);
if (found.length) { console.error(`This must not go public:\n${found.join('\n')}`); process.exit(1); }
cpSync(out, join(site, 'next'), { recursive: true });
console.log(`The preview is staged at next/: ${Object.keys(files).length} files.`);
