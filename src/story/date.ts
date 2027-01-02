// The one date that the whole map shows. The time panel moves it, a journey moves it along its road, and it never goes
// past the last book that the visitor has opened (layers/ui/reading.ts). Layers ask `story.now`, and listen with
// `story.on()` if something of theirs has to be drawn anew.
import { NOVELS, onReading, readUpTo } from '../layers/ui/reading';
import { ALL, endOf, isTold, START, type When } from './when';

/** The last date that someone may see who has opened the books up to this one. */
export function limitFor(upTo: string | null): When {
  for (let i = upTo ? NOVELS.indexOf(upTo) : -1; i >= 0; i--) { const b = NOVELS[i]; if (isTold(b)) return endOf(b); }
  return START;
}
/** Where a date is in the row of all chapters. */
export const placeOf = (when: When) => { let i = ALL.length - 1; while (i > 0 && ALL[i] > when) i--; return i; };
const ease = (t: number) => t * t * (3 - 2 * t);

type Listener = (now: When, /** False while time still runs to where it was sent. */ settled: boolean) => void;
export class StoryDate {
  /** A place in the row of chapters, with a fraction on the way to the next. */
  private at = 0;
  private trip: { from: number; to: number; t: number; seconds: number; sky: number; turns: number } | null = null;
  /** How far the sky has turned since it last stood at the hour it should, in days. */
  private sky = 0;
  private readonly ears = new Set<Listener>();
  constructor(private readonly upTo: () => string | null) {}

  get now(): When { return ALL[Math.floor(this.at + 1e-6)]; }
  get limit(): When { return limitFor(this.upTo()); }
  get settled() { return !this.trip; }
  on(cb: Listener) { this.ears.add(cb); return () => { this.ears.delete(cb); }; }

  /** Goes there at once. */
  set(when: When) { this.trip = null; this.move(placeOf(when), true); }
  /** The date a share of the way between two others. */
  along(a: When, b: When, share: number): When { return ALL[Math.floor(placeOf(a) + (placeOf(b) - placeOf(a)) * share + 1e-6)]; }
  /** A share of the way between two dates, for someone who travels from the one to the other. */
  between(a: When, b: When, share: number) {
    const from = placeOf(a), to = placeOf(b);
    this.trip = null;
    this.move(from + (to - from) * Math.min(1, Math.max(0, share)), true);
  }
  /** Rewinds or runs on to a date while the sky turns. */
  glide(when: When, seconds = 3) {
    const to = Math.min(placeOf(when), placeOf(this.limit)), far = Math.abs(to - this.at);
    if (far < 1) { this.set(ALL[to]); return; }
    if (!seconds) { this.set(ALL[to]); return; }
    // A whole number of days, so that the hour is the same again. Two at most in three seconds: more would flicker.
    this.trip = { from: this.at, to, t: 0, seconds, sky: this.sky, turns: Math.round(this.sky) - this.sky + Math.sign(to - this.at) * (far > 12 ? 2 : 1) };
  }
  /** Time passes. Gives the days that the sky has to turn for it. */
  step(dt: number): number {
    const { trip } = this;
    if (!trip) { // the sky finishes its day if the trip was cut short
      const rest = Math.round(this.sky) - this.sky, days = Math.sign(rest) * Math.min(Math.abs(rest), dt / 2);
      this.sky = days === rest ? 0 : this.sky + days;
      return days;
    }
    trip.t = Math.min(1, trip.t + dt / trip.seconds);
    const after = ease(trip.t);
    const days = trip.sky + trip.turns * after - this.sky;
    this.sky += days;
    if (trip.t === 1) { this.trip = null; this.sky = 0; }
    this.move(trip.from + (trip.to - trip.from) * after, !this.trip);
    return days;
  }
  /** After a book has been opened or closed. */
  recheck() { if (this.trip || this.now > this.limit) this.set(Math.min(this.now, this.limit)); else this.tell(true); }

  private told = { now: NaN, settled: true };
  private move(at: number, settled: boolean) {
    this.at = Math.min(at, placeOf(this.limit));
    if (this.now !== this.told.now || settled !== this.told.settled) this.tell(settled);
  }
  private tell(settled: boolean) { this.told = { now: this.now, settled }; for (const cb of this.ears) cb(this.now, settled); }
}
export const story = new StoryDate(readUpTo);
onReading(() => story.recheck());
