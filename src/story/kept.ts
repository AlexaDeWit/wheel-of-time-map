// The map's date, kept in the browser for the next visit, as the opened books are (layers/ui/reading.ts). Written as
// "TGH 12", so that it still holds if dates are ever counted in another way.
import type { StoryDate } from './date';
import { bookAt, chapterAt, dateOf } from './when';

const KEY = 'wot-map:story-date';

/** Goes back to the date of the last visit, and keeps it from here on. Call it before the layers start, so that nothing is built twice. */
export function keepDate(story: StoryDate) {
  try {
    const [book, ch] = (localStorage.getItem(KEY) ?? '').split(' ');
    const when = ch ? dateOf(book, Number(ch)) : null;
    if (when !== null) story.set(when); // never past the last opened book
  } catch { /* blocked */ }
  return story.on((now, settled) => {
    if (settled) try { localStorage.setItem(KEY, `${bookAt(now)} ${chapterAt(now)}`); } catch { /* blocked */ }
  });
}
