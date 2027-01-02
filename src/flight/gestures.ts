// Fingers and mouse on the map itself. Events only record; frame() does the moving, once a frame.
//   one finger                  look around, wherever it starts: the view turns and tilts with the finger
//   two fingers                 slide the map, pinch to zoom, twist to turn
//   double tap                  fly closer, and from low down land there; keep the second tap down and slide to zoom with one hand
//   left button                 slide the map
//   right button                look around, as in a first-person game; the wheel then sets the flying speed
//   wheel                       zoom at the pointer
import { AFOOT, type Grip, type Rig } from './rig';
import type { XY } from '../contracts';
import { ease } from './view';

/** x and y follow the last reported point, tx and ty, a moment behind: a phone reports fingers and draws at different times. */
interface Finger { x: number; y: number; tx: number; ty: number; x0: number; y0: number; t0: number; button: number; mouse: boolean; /** Looks around with the mouse. */ aims: boolean; /** Its bit in PointerEvent.buttons. */ bit: number }
type Mode = 'look' | 'slide' | 'zoom' | 'pinch';
const TAP_MS = 300, TAP_PX = 32, TAP_MOVE = 10, TWIST_START = 9, FOLLOW = 0.035;
const AIM = 0.12; // degrees of view for a pixel of mouse
const LOOK = 1.5; // a little faster than the finger, so that one swipe goes from the ground to the sky

export class Gestures {
  private readonly fingers = new Map<number, Finger>();
  private mode: Mode | null = null;
  private grip: Grip | null = null;
  private last = { x: 0, y: 0, gap: 1, angle: 0 };
  private twist = 0;        // degrees turned before turning begins
  private speed = { x: 0, y: 0, zoom: 0, turn: 0, nod: 0 };
  private tap = { t: -1e9, x: 0, y: 0 };
  private pair = false;     // two fingers have been down since the first landed
  /** Speed when the first of two fingers left, used if the other follows at once. */
  private parting = { t: -1e9, x: 0, y: 0, zoom: 0 };
  private second = false;   // the finger down now is the second of a double tap
  private wheel = { left: 0, x: 0, y: 0 };
  private on = true;
  private steering = false;
  private locked = false;   // the pointer is hidden and can't leave the map
  private leaving = false;  // we have asked for the pointer back
  private aimed = -1e9;     // when someone last stopped looking around with the mouse

  constructor(private readonly el: HTMLElement, private readonly rig: Rig, private readonly touched: () => void,
    /** Goes down to stand at a point. */
    private readonly land: (p: XY) => void, signal: AbortSignal,
    /** The flying speed was changed. */
    private readonly geared: (gear: number) => void = () => {}) {
    el.addEventListener('pointerdown', (e) => this.down(e), { signal });
    addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      if (f.mouse && !(e.buttons & f.bit)) { this.up(e, true); return; } // it rose unseen, or another button is still down
      if (!f.aims) { f.tx = e.clientX; f.ty = e.clientY; return; }
      const step = (v: number) => Math.max(-250, Math.min(250, v)); // some systems report a wild leap now and then
      f.tx += step(e.movementX);
      f.ty += step(e.movementY);
    }, { signal });
    this.page?.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = this.page?.pointerLockElement === el;
      if (this.locked) { if (!was) this.leaving = false; if (!this.aiming) this.unlock(); return; } // let go too soon
      const own = this.leaving;
      this.leaving = false;
      if (!was || !this.aiming) return;
      if (!own) this.clear(); // Escape
      else if (this.mode === 'look') this.aim(); // pressed again before the last lock had ended
    }, { signal });
    addEventListener('pointerup', (e) => this.up(e, true), { signal });
    addEventListener('pointercancel', (e) => this.up(e, false), { signal });
    addEventListener('blur', () => this.clear(), { signal });
    addEventListener('contextmenu', (e) => { if (e.target === el || performance.now() - this.aimed < 300) e.preventDefault(); }, { signal });
    el.addEventListener('wheel', (e) => {
      if (!this.on) return;
      e.preventDefault();
      this.touched();
      // With Shift many browsers turn the wheel sideways.
      const px = (e.deltaY || (e.shiftKey ? e.deltaX : 0)) * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1);
      if (this.aiming) {
        this.rig.gear = Math.max(0.125, Math.min(8, this.rig.gear * Math.exp(Math.max(-120, Math.min(120, -px)) * 0.0023)));
        this.geared(this.rig.gear);
        return;
      }
      this.rig.stop();
      this.wheel.left = Math.max(-2.5, Math.min(2.5, this.wheel.left + px * (e.ctrlKey ? 0.01 : 0.0018)));
      this.wheel.x = e.clientX;
      this.wheel.y = e.clientY;
    }, { signal, passive: false });
  }

  private get page(): Document | undefined { return this.el.ownerDocument; }
  private get aiming() { return [...this.fingers.values()].some((f) => f.aims); }
  /** Shows the pointer again, once nobody looks around with it. */
  private free() {
    if (this.aiming) return;
    if (this.el.style?.cursor) { this.el.style.cursor = ''; this.aimed = performance.now(); }
    if (this.locked) this.unlock();
  }
  private unlock() { this.leaving = true; this.page?.exitPointerLock(); }

  /** Is a finger down, or the wheel still turning? */
  get busy() { return this.fingers.size > 0 || this.wheel.left !== 0; }
  set enabled(on: boolean) { this.on = on; if (!on) this.clear(); }
  clear() {
    this.fingers.clear();
    this.wheel.left = 0;
    this.restart();
    this.free();
  }

  private restart() {
    this.mode = this.grip = null;
    this.speed = { x: 0, y: 0, zoom: 0, turn: 0, nod: 0 };
    for (const f of this.fingers.values()) { f.x = f.x0 = f.tx; f.y = f.y0 = f.ty; }
  }
  /** Screen pixels to -1..1. */
  private at(x: number, y: number): [number, number] {
    const r = this.el.getBoundingClientRect();
    return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2];
  }

  private down(e: PointerEvent) {
    if (!this.on || this.fingers.size >= 2) return;
    this.touched();
    this.rig.stop();
    this.wheel.left = 0;
    const near = Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) < TAP_PX;
    this.pair = this.fingers.size > 0;
    const mouse = e.pointerType === 'mouse', button = e.ctrlKey ? 2 : e.button;
    this.second = this.fingers.size === 0 && button === 0 && near && e.timeStamp - this.tap.t < TAP_MS;
    this.fingers.set(e.pointerId, {
      x: e.clientX, y: e.clientY, tx: e.clientX, ty: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, button, mouse,
      aims: mouse && button === 2, bit: [1, 4, 2][e.button] ?? 1,
    });
    this.restart();
  }

  private up(e: PointerEvent, finished: boolean) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const { mode } = this, { x, y, zoom, turn, nod } = this.speed;
    this.fingers.delete(e.pointerId);
    this.free();
    this.tap.t = -1e9;
    const still = Math.hypot(f.tx - f.x0, f.ty - f.y0) < TAP_MOVE, brief = still && e.timeStamp - f.t0 < TAP_MS;
    if (finished && !mode && brief && !this.pair && f.button === 0) {
      const [sx, sy] = this.at(f.x, f.y);
      if (!this.second) this.tap = { t: e.timeStamp, x: f.x, y: f.y };
      else if (!this.rig.isSky(sx, sy)) this.closer(sx, sy);
    }
    const { parting } = this, moving = mode !== null && mode !== 'look';
    if (this.fingers.size) this.parting = { t: moving && finished ? e.timeStamp : -1e9, x, y, zoom };
    else if (finished && e.timeStamp - parting.t < 150) this.rig.release(parting.x, parting.y, parting.zoom);
    else if (finished && moving) this.rig.release(x, y, zoom);
    else if (f.aims) { /* a mouse stops where it stops */ }
    else if (finished && mode === 'look') this.rig.spin(turn, nod);
    else if (finished && !mode && !still && !this.pair && !this.second && !f.mouse) { // a flick too quick to be drawn
      const k = (this.degPerPx * LOOK) / 0.12;
      this.rig.spin((f.x0 - f.tx) * k, (f.ty - f.y0) * k);
    }
    this.restart();
  }
  private closer(sx: number, sy: number) {
    const { rig } = this, g = rig.grip(sx, sy), { clear } = rig;
    if (clear < AFOOT) void rig.stepTo(g.p);
    else if (clear < 0.4) this.land(g.p);
    else void rig.flyTo(g.p, { altitudeMiles: rig.y - clear + clear * 0.3, look: true });
  }

  /** `steering` is true while keys, sticks or buttons fly the camera. */
  frame(dt: number, steering = false) {
    this.steering = steering;
    const { rig, wheel } = this;
    if (wheel.left) {
      const now = Math.abs(wheel.left) < 0.002 ? wheel.left : wheel.left * ease(dt, 0.09);
      wheel.left -= now;
      this.zoomAt(now, ...this.at(wheel.x, wheel.y));
    }
    const all = [...this.fingers.entries()];
    if (!all.length) return;
    for (const [, f] of all) { const k = ease(dt, f.aims ? 0.01 : FOLLOW); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; }
    const from = rig.pos, { heading, pitch } = rig;
    let zoomed = 0;
    if (all.length === 1) zoomed = this.one(all[0][0], all[0][1]);
    else zoomed = this.two(all[0][1], all[1][1]);
    // Remember the speed of the last few frames, for the glide after letting go.
    if (dt <= 0) return;
    const k = ease(dt, 0.05), { speed } = this;
    const [east, north] = rig.way(from, rig.pos);
    speed.x += (east / dt - speed.x) * k;
    speed.y += (north / dt - speed.y) * k;
    speed.zoom += (zoomed / dt - speed.zoom) * k;
    speed.turn += ((((rig.heading - heading + 540) % 360) - 180) / dt - speed.turn) * k;
    speed.nod += ((rig.pitch - pitch) / dt - speed.nod) * k;
  }

  private zoomAt(amount: number, sx: number, sy: number, g?: Grip) {
    const { rig } = this;
    if (rig.within || (!g && rig.isSky(sx, sy))) { rig.zoom(amount); return; }
    const held = g ?? rig.grip(sx, sy);
    rig.zoom(amount, held.elevFt);
    rig.put(held, sx, sy);
  }
  private get degPerPx() { return (2 * Math.atan(this.rig.lens.tanV) * 180) / Math.PI / Math.max(1, this.el.clientHeight); }

  /** Takes hold of the ground at a screen point, if there is any near enough and nothing else moves the camera. */
  private hold(x: number, y: number) {
    const p = this.at(x, y);
    this.grip = !this.steering && this.rig.holds(...p) ? this.rig.grip(...p) : null;
  }
  /** Slides the map by a drag that is now at (x, y), and zooms there. The ground stays under the hand, or moves alike where it can't. */
  private carry(x: number, y: number, dx: number, dy: number, amount = 0) {
    const { rig } = this, p = this.at(x, y);
    if (this.grip && !this.steering && rig.holds(...p)) this.zoomAt(amount, ...p, this.grip);
    else {
      this.grip = null;
      if (amount) this.zoomAt(amount, ...p);
      const k = (this.degPerPx * Math.PI) / 180;
      rig.slide(...p, dx * k, dy * k);
    }
    // On foot a wall may have stopped one. Hold what is under the hand now, or the rest would be made up for later with a lurch.
    if (!this.grip || rig.clear < AFOOT) this.hold(x, y);
  }

  /** Hides the pointer and keeps it from stopping at the edge of the screen. Where that isn't allowed, looking still works. */
  private aim() {
    if (this.el.style) this.el.style.cursor = 'none';
    try { void Promise.resolve(this.el.requestPointerLock?.()).catch(() => {}); } catch { /* not allowed here */ }
  }

  private one(id: number, f: Finger): number {
    const { rig, last } = this;
    if (!this.mode) {
      if (Math.hypot(f.x - f.x0, f.y - f.y0) < (f.mouse ? 3 : 7)) return 0;
      try { this.el.setPointerCapture(id); } catch { /* the finger has just left */ }
      this.mode = this.second ? 'zoom' : (f.mouse ? f.aims : f.button === 0) ? 'look' : 'slide';
      if (this.mode === 'slide') this.hold(f.x, f.y);
      last.x = f.aims ? f.x0 : f.x; // a mouse loses nothing of its first move
      last.y = f.aims ? f.y0 : f.y;
      if (f.aims) this.aim();
      return 0;
    }
    const dx = f.x - last.x, dy = f.y - last.y;
    last.x = f.x;
    last.y = f.y;
    if (this.mode === 'zoom') {
      this.zoomAt(-dy * 0.009, ...this.at(f.x0, f.y0));
      return -dy * 0.009;
    }
    if (this.mode === 'slide') this.carry(f.x, f.y, dx, dy);
    else if (f.aims) rig.look(dx * AIM, -dy * AIM);
    else rig.look(-dx * this.degPerPx * LOOK, dy * this.degPerPx * LOOK);
    return 0;
  }

  private two(a: Finger, b: Finger): number {
    const { rig, last } = this;
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    const gap = Math.max(24, Math.hypot(b.x - a.x, b.y - a.y)), angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    const remember = () => Object.assign(last, { x, y, gap, angle });
    if (!this.mode) {
      const ma = [a.x - a.x0, a.y - a.y0], mb = [b.x - b.x0, b.y - b.y0];
      const la = Math.hypot(...ma), lb = Math.hypot(...mb);
      if (Math.max(la, lb) < 9) return 0;
      // Fingers often start one after the other. Wait a little for the second before calling it a pinch.
      if (Math.min(la, lb) < 3 && Math.max(la, lb) < 22) return 0;
      this.mode = 'pinch';
      this.twist = 0;
      this.hold(x, y);
      remember();
      return 0;
    }
    let turn = angle - last.angle;
    turn -= Math.round(turn / 360) * 360;
    if (Math.abs(this.twist) < TWIST_START) { this.twist += turn; turn = 0; }
    const amount = Math.log(last.gap / gap);
    rig.look(-turn, 0);
    this.carry(x, y, x - last.x, y - last.y, amount);
    remember();
    return amount;
  }
}
