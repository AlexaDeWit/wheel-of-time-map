// What keeps the picture moving evenly, shared by all layers.

/** What is late this frame: things in view that should have been there and have not loaded. Layers keep their own up to date. */
export const late = { ground: 0 };

/** Turns the uneven beat of a busy screen into even steps. A frame asked for after 8 ms and the next after 25 are
 *  not shown after 8 and 25, so a camera that moves by what the clock says trembles. This one moves by the usual
 *  time of a frame, and makes up what it owes a little at a time. */
export class Clock {
  private usual = 0; private owed = 0;
  /** Seconds since the last frame, as measured, to seconds to move by. */
  step(dt: number): number {
    if (!this.usual || dt > 0.25) { this.usual = Math.min(dt, 0.1); this.owed = 0; return this.usual; } // just started, or back from a pause
    this.usual += (dt - this.usual) * 0.12;
    this.owed += dt - this.usual;
    const more = Math.max(-this.usual * 0.25, Math.min(this.usual * 0.25, this.owed * 0.15));
    this.owed -= more;
    if (Math.abs(this.owed) > 0.1) this.owed = Math.sign(this.owed) * 0.1; // one long stall is let go, not chased
    return this.usual + more;
  }
}

/** Work that can wait, such as building things that will be needed soon. It may take until `until`, by
 *  performance.now(), in pieces of a millisecond or so. True if there is more to do. */
export type Chore = (until: number) => boolean;
/** The most time a turn takes, and the least that is worth starting for. ms. */
const TURN = 8, WORTH = 1.5;
/** Waits no longer than this for the page to have nothing better to do. ms. */
const PATIENCE = 60;
const chores = new Set<Chore>();
let asked = false;

/** Does work between frames, while the page waits for the screen or the graphics card, so that no frame has to
 *  carry it. Layers take turns. Call wake() with the same function whenever there is something to do. */
export function wake(chore: Chore) {
  chores.add(chore);
  ask();
}
export function forget(chore: Chore) { chores.delete(chore); }

function ask() {
  if (asked || !chores.size) return;
  asked = true;
  if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => turn(d.didTimeout ? 3 : Math.min(TURN, d.timeRemaining() - 0.5)), { timeout: PATIENCE });
  else setTimeout(() => turn(3), 4); // Safari doesn't tell when it is idle
}
function turn(ms: number) {
  asked = false;
  const until = performance.now() + ms;
  if (ms >= WORTH) for (const chore of [...chores]) {
    if (performance.now() >= until) break;
    chores.delete(chore); // to the back of the queue
    try { if (chore(until)) chores.add(chore); } catch (e) { console.error('Work between frames failed', e); }
  }
  ask();
}
