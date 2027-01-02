// Search by name. The books' names are hard to spell, so near misses count.
import type { WayIn } from '../../core/doors';
import { typeName, type Feature } from './feature';

/** Lower case, no accents, no apostrophes, and hyphens as spaces: "al'Thor" and "althor" are the same. */
export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f'\u2018\u2019\u02bc`]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Fewest single-letter edits that turn `q` into the start of `word`; swapping two neighbours is one edit. */
export function editsToPrefix(q: string, word: string): number {
  let before: number[] = [], row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= q.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (q[i - 1] === word[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && q[i - 1] === word[j - 2] && q[i - 2] === word[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return Math.min(...row);
}

export interface Entry { feature: Feature; /** A building or cave within it that one can go into, and that the names are of. */ way?: WayIn; names: string[]; type: string }
export interface Match { feature: Feature; way?: WayIn; /** Set when an alias matched, not the name. */ alias?: string }

export const indexOf = (features: Feature[]): Entry[] => features.map((feature) => ({
  feature, type: plain(typeName(feature.data.type)),
  names: [feature.data.name, ...(feature.kind === 'place' ? feature.data.aliases : [])].map((n) => plain(n).replace(/^the /, '')),
}));

export const entryOf = (feature: Feature, way: WayIn): Entry => ({ feature, way, type: '', names: [plain(way.name).replace(/^the /, '')] });

/** Lower is better. */
function score(q: string, name: string): number {
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(` ${q}`)) return 2;
  if (q.length >= 3 && name.replace(/ /g, '').includes(q.replace(/ /g, ''))) return 3;
  const allowed = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
  if (allowed) {
    const best = Math.min(editsToPrefix(q, name), ...name.split(' ').map((w) => editsToPrefix(q, w)));
    if (best <= allowed) return 4 + best;
  }
  return Infinity;
}

/** People leave out the "River" in River Erinin. */
const bare = (name: string) => name.replace(/^(river|lake|mount|stedding|sea of|plains? of|mountains of) (?=.)/, '');

export function find(index: Entry[], query: string, most = 30): Match[] {
  const q = plain(query).replace(/^the (?=.)/, '');
  if (!q) return [];
  return index.flatMap((e) => {
    let best = Infinity, which = 0;
    e.names.forEach((n, i) => { const s = Math.min(score(q, n), score(q, bare(n))) + (i ? 0.5 : 0); if (s < best) { best = s; which = i; } });
    if (q.length >= 4 && e.type.startsWith(q)) best = Math.min(best, 3.8); // "stedding" lists them all
    if (best === Infinity) return [];
    const alias = which > 0 && e.feature.kind === 'place' ? e.feature.data.aliases[which - 1] : undefined;
    return [{ feature: e.feature, way: e.way, alias: e.way ? undefined : alias, best }];
  }).sort((a, b) => a.best - b.best || a.feature.data.importance - b.feature.data.importance || a.feature.data.name.localeCompare(b.feature.data.name))
    .slice(0, most).map(({ feature, way, alias }) => ({ feature, alias, ...(way && { way }) }));
}
