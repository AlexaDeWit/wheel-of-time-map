// The parts of a release that are plain data in, data out. Tests: src/core/release.test.ts.
import { createHash } from 'node:crypto';

export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** The z0 tiles in one pack, since every view needs them. Deeper, the four children of one tile. */
export function packKey(key) {
  const [z, tx, ty] = key.split('/').map(Number);
  return z === 0 ? '0' : `${z}_${Math.floor(tx / 2)}_${Math.floor(ty / 2)}`;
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

/** The notes in news/, newest name first. `files` is { name: text }. */
export const readNews = (files) => Object.keys(files).filter((f) => f.endsWith('.json')).sort().reverse()
  .map((f) => { const { note, at = [], release } = JSON.parse(files[f]); return { release, note, at }; });

/** Numbers the "what's new" notes. A note that the live map already shows keeps its release; any other is new now.
 *  So whoever writes a note needn't know which release it will ship in. Only a note in news/ may name an earlier one. `live` is the live world.json, or null. */
export function numberNotes(meta, live, release) {
  const shown = new Map();
  const each = (m, cb) => {
    for (const a of m.areas) for (const n of a.improved) cb(`area ${a.id} ${n.note}`, n);
    for (const s of m.spots) for (const n of s.improved) cb(`spot ${s.placeId} ${n.note}`, n);
    for (const n of m.news ?? []) cb(`news ${n.note}`, n);
  };
  if (live) each(live.meta, (key, n) => shown.set(key, n.release));
  each(meta, (key, n) => { n.release = shown.get(key) ?? (key.startsWith('news ') && n.release < release ? n.release : release); });
}

/** Only these may be on the public site. Towns are laid out ahead, as packed numbers (tools/towns). Images are baked tiles, files that a style pack imports, the picture a shared link shows, or the one for browsers without WebGPU. */
const ALLOWED = [/^(index|gallery|people|to-build)\.html$/, /^licenses\.txt$/, /^(social-card|still)\.jpg$/, /^assets\/[^/]+\.(js|css|png|svg|woff2)$/, /^world\/world\.json$/, /^world\/packs\/[^/]+\.png$/, /^world\/towns\/[\w-]+\.[0-9a-f]+\.bin$/];
/** Traces of the private repository, the project or a person. */
const PRIVATE = [/alexa\s?-?de\s?-?wit/i, /alexandra/i, /[\w.+-]+@(gmail|outlook|hotmail|icloud|proton\w*|yahoo)\.\w+/i, /claude\.ai/i, /\b(cmsg|chan|session|cse)_\w{12,}/,
  // A folder on someone's computer. Inside a web address, "/home/" follows the site's name or another folder.
  /(?<![\w%~-])\/(home|mnt|root|Users)\/\w+/, /\b(ghp|gho|ghs|github_pat)_\w{20,}/, /sourceMappingURL/];
/** The map's own public addresses, the site and its code, which a shared link and the page have to spell out. They hold the account's name. */
const OWN = ['https://alexadewit.github.io/wheel-of-time-map/', /https:\/\/github\.com\/AlexaDeWit\/wheel-of-time-map(?=["'`\s<)]|$)/g];
/** A quotation this long would be the books' text, not a fact from them. */
const QUOTE_WORDS = 12;
/** Double, curly and single quotes. A curly quote that never closes counts to the end. */
const QUOTES = /"([^"]+)"|\u201c([^\u201d]+)|\u2018(.+?)(?:\u2019(?!\w)|$)|(?<![\w])'(.+?)'(?!\w)/gs;

/** What must not go public. `files` is { path: bytes }. Empty when the site is fine. */
export function findPrivate(files) {
  const problems = [];
  for (const [path, bytes] of Object.entries(files)) {
    if (!ALLOWED.some((r) => r.test(path))) problems.push(`${path}: this kind of file is not published`);
    if (/\.(png|jpg|woff2|bin)$/.test(path) || path === 'licenses.txt') continue; // licence texts name their authors
    const text = OWN.reduce((t, own) => t.replaceAll(own, ''), bytes.toString('utf8'));
    for (const r of PRIVATE) { const m = r.exec(text); if (m) problems.push(`${path}: "${m[0]}"`); }
    if (path === 'world/world.json') JSON.parse(text, (key, v) => {
      if (typeof v === 'string') for (const m of v.matchAll(QUOTES)) {
        const q = m.slice(1).find(Boolean);
        if (q.trim().split(/\s+/).length >= QUOTE_WORDS) problems.push(`${path}: long quotation in "${key}": ${q.slice(0, 80)}`);
      }
      return v;
    });
  }
  return problems;
}
