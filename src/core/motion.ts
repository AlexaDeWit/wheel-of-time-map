// What keeps the picture moving evenly, shared by all layers.

/** What is late this frame: things in view that should have been there and have not loaded. Layers keep their own up to date. */
export const late = { ground: 0 };

/** The longest step, in seconds. */
const MOST = 0.1;

/** Turns the uneven beat of a busy screen into even steps. A frame asked for after 8 ms and the next after 25 are
 *  not shown after 8 and 25, so a camera that moves by what the clock says trembles. This one moves by the usual
 *  time of a frame, and makes up what it owes a little at a time. */
export class Clock {
  private usual = 0; private owed = 0;
  /** Seconds since the last frame, as measured, to seconds to move by. */
  step(dt: number): number {
    if (!this.usual || dt > 0.25) { // just started, or back from a pause, which says nothing about the beat
      this.usual ||= Math.min(dt, 1 / 30);
      this.owed = 0;
      return Math.min(dt, MOST);
    }
    this.usual += (dt - this.usual) * 0.12;
    this.owed += dt - this.usual;
    const more = Math.max(-this.usual * 0.25, Math.min(this.usual * 0.25, this.owed * 0.15));
    this.owed -= more;
    if (Math.abs(this.owed) > 0.1) this.owed = Math.sign(this.owed) * 0.1; // one long stall is let go, not chased
    return Math.min(MOST, this.usual + more);
  }
}

/** What the layers may take in a frame together, in ms, and the least share of its own time that each keeps. */
const ALL_MS = 9, LEAST = 0.35;
/** ms a frame takes without the layers, from which there is no smooth flight to save. Then a layer's own time is little
 *  beside the frame, and with less of it towns and trees would take minutes to come. */
const SLOW = 45;
let share = 1, usual = 0, rest = 0, before = 0;
/** When to stop building in this frame, by performance.now(): after `ms`, or sooner while the layers together take too long.
 *  Low and fast over a rich country all of them have things to build at once, and each alone would keep to its time. */
export const deadline = (ms: number): number => performance.now() + ms * share;
/** Hears once a frame how long the layers took, and how long ago the last frame was by a real clock, both in ms. */
export function took(ms: number, gap: number) {
  usual += (Math.min(ms, 4 * ALL_MS) - usual) * 0.2; // one stall says little
  rest += (Math.min(Math.max(0, gap - before), 2 * SLOW) - rest) * 0.2; // the gap holds the last frame's building
  before = ms;
  share = rest > SLOW ? 1 : Math.min(1, Math.max(LEAST, share * Math.min(1.05, Math.max(0.9, ALL_MS / (usual || 1)))));
}

/** Work that can wait, such as building things that will be needed soon. It may take until `until`, by
 *  performance.now(), in pieces of a millisecond or so. True if there is more to do. */
export type Chore = (until: number) => boolean;
/** The most time a turn takes, and the least that is worth starting for. ms. */
const TURN = 8, WORTH = 1.5;
/** Waits no longer than this for the page to have nothing better to do. ms. */
const PATIENCE = 60;
const chores = new Set<Chore>();
let asked = false, worked = 0; // when work was last done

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
  if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => turn(d.didTimeout || performance.now() - worked > PATIENCE ? Math.max(3, Math.min(TURN, d.timeRemaining() - 0.5)) : Math.min(TURN, d.timeRemaining() - 0.5)), { timeout: PATIENCE });
  else setTimeout(() => turn(3), 4); // Safari doesn't tell when it is idle
}
function turn(ms: number) {
  asked = false;
  const until = performance.now() + ms;
  if (ms >= WORTH) worked = performance.now();
  if (ms >= WORTH) for (const chore of [...chores]) {
    if (performance.now() >= until) break;
    chores.delete(chore); // to the back of the queue
    try { if (chore(until)) chores.add(chore); } catch (e) { console.error('Work between frames failed', e); }
  }
  ask();
}

/** Lets the page see to frames, clicks and downloads before the work goes on. Unlike a timer it isn't held back in a tab out of sight. */
export const breath = () => new Promise<void>((done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); done(); }; port2.postMessage(0); });
/** Waits until the next frame is drawn, or a tenth of a second where none comes, as in a tab out of sight. */
export const afterFrame = () => new Promise<void>((done) => { globalThis.requestAnimationFrame?.(() => setTimeout(done, 0)); setTimeout(done, 100); });
