// The parts of a release that are plain data in, data out. Tests: src/core/release.test.ts.
import { createHash } from 'node:crypto';

export const MAX_FILES = 250;          // one publish call takes 256
export const MAX_BYTES = 60_000_000;   // the limit is 64 MiB; leave room
/** Always sent last: they make everything else visible. */
const LAST = ['index.html', 'world/world.json'];

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Tiles z0 to z2 in one pack, since every view needs them. Deeper, the four children of one tile. */
export function packKey(key) {
  const [z, tx, ty] = key.split('/').map(Number);
  return z <= 2 ? '0' : `${z}_${Math.floor(tx / 2)}_${Math.floor(ty / 2)}`;
}

/** Joins tiles into packs. `read(key, hash)` gives a tile's bytes.
 *  Returns the new `meta.tiles` and the pack files. The same tiles always give the same names. */
export function packTiles(tiles, read) {
  const groups = new Map();
  for (const key of Object.keys(tiles).sort()) {
    const name = packKey(key);
    groups.set(name, [...(groups.get(name) ?? []), key]);
  }
  const out = {}, files = new Map();
  for (const [group, keys] of groups) {
    const parts = keys.map((k) => read(k, tiles[k]));
    const body = Buffer.concat(parts), name = `${group}.${sha256(body).slice(0, 10)}`;
    files.set(`packs/${name}.png`, body);
    let at = 0;
    keys.forEach((k, i) => { out[k] = `${name}@${at}-${at += parts[i].length}`; });
  }
  return { tiles: out, files };
}

/** What to send to turn the live files into the new ones. Both are { path: { size, sha256 } }.
 *  Calls come in order: new files, then the page and the world, then removals. */
export function planPublish(live, next) {
  const changed = Object.keys(next).filter((p) => live[p]?.sha256 !== next[p].sha256).sort();
  const calls = [];
  let call = { files: [], bytes: 0 };
  const flush = () => { if (call.files.length) calls.push(call); call = { files: [], bytes: 0 }; };
  for (const p of changed.filter((p) => !LAST.includes(p))) {
    if (call.files.length === MAX_FILES || call.bytes + next[p].size > MAX_BYTES) flush();
    call.files.push(p);
    call.bytes += next[p].size;
  }
  const last = LAST.filter((p) => changed.includes(p)), lastBytes = last.reduce((n, p) => n + next[p].size, 0);
  if (call.files.length + last.length > MAX_FILES || call.bytes + lastBytes > MAX_BYTES) flush();
  call.files.push(...last);
  call.bytes += lastBytes;
  flush();
  // A new artifact needs its page in the first call.
  if (!Object.keys(live).length && calls.length > 1) calls[0].files.push(calls.at(-1).files.splice(calls.at(-1).files.indexOf('index.html'), 1)[0]);
  const remove = Object.keys(live).filter((p) => !(p in next)).sort();
  return { calls: calls.map((c) => c.files), remove };
}

/** Differences between what is served and the manifest. Empty when the live map is exactly this release. */
export function compareServed(served, manifest) {
  const problems = [];
  for (const [p, f] of Object.entries(manifest)) {
    if (!served[p]) problems.push(`missing: ${p}`);
    else if (served[p] !== f.sha256) problems.push(`different: ${p}`);
  }
  for (const p of Object.keys(served)) if (!manifest[p]) problems.push(`left over: ${p}`);
  return problems;
}
