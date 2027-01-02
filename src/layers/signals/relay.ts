// When each tower of a line flashes. Pure, and the same for everybody at the same moment.
//
// The books say that a message goes from tower to tower and is read and repeated by each (EotW 48, ToM prologue). How long that
// takes, how often word is sent, and what the flashes look like is ours: a real signaller would be far slower than this.
import type { Line, Post } from '../settlements/signal-places';
import type { When } from '../../story/when';

/** Seconds that a tower needs to hand a message on, that one letter is lit or dark, and letters to a message. */
export const HAND = 1.15, LETTER = 0.3, LETTERS = 11;
/** Seconds between two messages: on a quiet day, and while the Blight is coming south. */
export const QUIET = 46, WAR = 13;

/** Towers that can still reach each other. One that has fallen cuts its line in two, and nobody answers somebody who is alone. */
export const standingRuns = (line: Line, now: When): Post[][] => {
  const runs: Post[][] = [[]];
  for (const p of line.posts) if (now < p.falls) runs[runs.length - 1].push(p); else runs.push([]);
  return runs.filter((r) => r.length > 1);
};
const dice = (a: number, b: number) => { let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 31, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Is this letter of a message long, short or a gap? The first is always lit, and none goes dark for more than two in a row. */
const lit = (message: number, k: number) => k === 0 || k % 3 === 1 || dice(message, k) < 0.45;
/** 0 to 1: how bright post `i` of `n` is at a time in seconds, with messages every `every`. Every other one runs the other way. */
export function flashAt(i: number, n: number, time: number, every: number, steady = false): number {
  let most = 0;
  for (const way of [0, 1]) {
    const since = time - way * every - (way ? n - 1 - i : i) * HAND, round = every * 2, m = Math.floor(since / round), t = since - m * round;
    if (t >= LETTERS * LETTER) continue;
    if (steady) { most = Math.max(most, Math.min(1, t / 0.6, (LETTERS * LETTER - t) / 0.6)); continue; }
    const k = Math.floor(t / LETTER), into = t / LETTER - k, on = lit(m * 2 + way, k), edge = Math.min(1, into / 0.2);
    const before = k > 0 && lit(m * 2 + way, k - 1);
    most = Math.max(most, on ? (before ? 1 : edge) : before ? 1 - edge : 0);
  }
  return most;
}
