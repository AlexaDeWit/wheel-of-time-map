// Compares what the live page serves with a release, byte for byte.
//   node tools/release/verify.mjs <file holding the list_files answer> [manifest]
import { readFileSync } from 'node:fs';
import { compareServed } from './stage.mjs';

const [answer, manifestPath = 'out/release/manifest.json'] = process.argv.slice(2);
const { files } = JSON.parse(readFileSync(manifestPath, 'utf8'));
// The answer may have notes around its JSON, or be wrapped by the client: take each file's record wherever it is.
const text = readFileSync(answer, 'utf8').replaceAll('\\"', '"');
const served = {};
for (const [record] of text.matchAll(/\{[^{}]*"path"[^{}]*\}/g)) {
  const path = /"path"\s*:\s*"([^"]+)"/.exec(record)[1].replace(/<[^>]*>/g, ''), sha = /"sha256"\s*:\s*"([0-9a-f]{64})"/.exec(record)?.[1];
  served[path] = sha ?? 'none';
}
const problems = compareServed(served, files);
for (const p of problems) console.error(p);
console.log(problems.length ? `${problems.length} difference(s).` : `The live map is exactly this release: ${Object.keys(files).length} files.`);
process.exit(problems.length ? 1 : 0);
