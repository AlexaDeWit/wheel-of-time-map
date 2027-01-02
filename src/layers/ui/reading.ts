// The novels in the order they came out, and how far this reader has come, so that nothing tells them what happens next.
import type { HistorySource, Source } from '../../contracts';
import { BOOKS } from './facts';

export const NOVELS = ['EotW', 'TGH', 'TDR', 'TSR', 'TFoH', 'LoC', 'ACoS', 'TPoD', 'WH', 'CoT', 'NS', 'KoD', 'TGS', 'ToM', 'AMoL'];
export const titleOf = (book: string) => BOOKS[book] ?? book;
/** May someone who has finished `upTo` see something from this book? A book we don't know stays shut. */
export const mayRead = (book: string, upTo: string | null) => NOVELS.includes(book) && upTo !== null && NOVELS.indexOf(book) <= NOVELS.indexOf(upTo);
/** Only the sources that this reader may see. The chapter a shut novel comes to a place in is already a piece of its story. */
export const openOnly = <S extends Source | HistorySource>(src: readonly S[], upTo = readUpTo()): S[] =>
  src.filter((s) => !('book' in s) || !NOVELS.includes(s.book) || mayRead(s.book, upTo));

const KEY = 'wot-map:read-up-to';
let now: string | null = null; // for when storage is blocked
const ears = new Set<() => void>();
/** Runs whenever that changes. */
export function onReading(cb: () => void) { ears.add(cb); return () => { ears.delete(cb); }; }
/** The last book they say they have finished, or null if they haven't said. */
export function readUpTo(): string | null {
  try { const v = localStorage.getItem(KEY); if (v && NOVELS.includes(v)) return v; } catch { /* blocked */ }
  return now;
}
export function setReadUpTo(book: string | null) {
  now = book;
  try { if (book) localStorage.setItem(KEY, book); else localStorage.removeItem(KEY); } catch { /* blocked */ }
  for (const cb of ears) cb();
}
