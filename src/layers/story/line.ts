// Where a date lies on the line of books. Every book is as long as the next, whatever its chapters, so that each can be
// pressed with a thumb.
import { ALL, bookAt, TOLD, type Told, type When } from '../../story/when';

/** The length of one book on the slider. */
export const LONG = 100;
const IN = Object.fromEntries(TOLD.map((b) => [b, ALL.filter((w) => bookAt(w) === b)])) as Record<Told, When[]>;
/** The first date in a book. */
export const startOf = (book: Told): When => IN[book][0];
export function valueOf(when: When): number { const b = bookAt(when), all = IN[b]; return (TOLD.indexOf(b) + (all.indexOf(when) + 0.5) / all.length) * LONG; }
export function whenAt(value: number): When {
  const i = Math.min(TOLD.length - 1, Math.max(0, Math.floor(value / LONG))), all = IN[TOLD[i]];
  return all[Math.min(all.length - 1, Math.floor((value / LONG - i) * all.length))];
}

const WORDS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
/** What can be done with one book when the first `open` of them are open: the words for it, and how many are open after. */
export function offer(book: Told, open: number, title: string): { says: string; press: string; then: number } {
  const i = TOLD.indexOf(book), after = open - i - 1;
  if (i > open) return { says: `${title} is shut, and so is at least one book before it. Opening them gives their stories away.`, press: 'Open all up to this one', then: i + 1 };
  if (i === open) return { says: open ? `${title} is shut, and the map says nothing of what is in it.` : 'The world doesn\u2019t stand still while the story is told. Open a book and its time passes here too, which gives the story away. So every book stays shut until you open it.', press: `Open ${title}`, then: i + 1 };
  if (after) return { says: `${title} is open, and so ${after === 1 ? 'is the book' : `are the ${WORDS[after - 2]} books`} after it.`, press: `Close the ${after === 1 ? 'book' : 'books'} after it`, then: i + 1 };
  return { says: `${title} is the last book you\u2019ve opened.${i + 1 < TOLD.length ? ' To open another, press it on the line.' : ''}`, press: 'Close it again', then: i };
}
