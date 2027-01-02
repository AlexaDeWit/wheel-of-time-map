// What a tick in the list of books does. Pure.
/** How many books are ticked after a press on one of them: each goes with all those before it. */
export const ticked = (row: number, now: number) => (row < now ? row : row + 1);
export interface Offer { /** What the button under the list says. */ press: string; /** What it does, for someone who ticked one by mistake. */ says: string }
/** Books that are ticked and not open yet are only offered, so that one stray press gives nothing away. */
export function offer(ticks: number, open: number, title: (i: number) => string): Offer | null {
  const more = ticks - open;
  if (more <= 0) return null;
  return more === 1 ? { press: `Open ${title(open)}`, says: 'Its story will then show all over the map.' } : { press: `Open these ${more} books`, says: 'Their stories will then show all over the map.' };
}
