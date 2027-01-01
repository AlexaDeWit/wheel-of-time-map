// Fingers and mouse on the map itself. Events only record; frame() does the moving, once a frame.
//   one finger or left button   look around, wherever it starts: the view turns and tilts with the finger
//   two fingers                 slide the map, pinch to zoom, twist to turn
//   double tap                  fly closer, and from low down land there; keep the second tap down and slide to zoom with one hand
//   right button                slide the map
//   wheel                       zoom at the pointer
import { AFOOT, type Grip, type Rig } from './rig';
import type { XY } from '../contracts';
import { ease } from './view';

/** x and y follow the last reported point, tx and ty, a moment behind: a phone reports fingers and draws at different times. */
interface Finger { x: number; y: number; tx: number; ty: number; x0: number; y0: number; t0: number; button: number; mouse: boolean }
type Mode = 'look' | 'slide' | 'zoom' | 'pinch';
const TAP_MS = 300, TAP_PX = 32, TAP_MOVE = 10, TWIST_START = 9, FOLLOW = 0.035;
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

  constructor(private readonly el: HTMLElement, private readonly rig: Rig, private readonly touched: () => void,
    /** Goes down to stand at a point. */
    private readonly land: (p: XY) => void, signal: AbortSignal) {
    el.addEventListener('pointerdown', (e) => this.down(e), { signal });
    addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId);
      if (f) { f.tx = e.clientX; f.ty = e.clientY; }
    }, { signal });
    addEventListener('pointerup', (e) => this.up(e, true), { signal });
    addEventListener('pointercancel', (e) => this.up(e, false), { signal });
    addEventListener('blur', () => this.clear(), { signal });
    el.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    el.addEventListener('wheel', (e) => {
      if (!this.on) return;
      e.preventDefault();
      this.touched();
      this.rig.stop();
      const px = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1);
      this.wheel.left = Math.max(-2.5, Math.min(2.5, this.wheel.left + px * (e.ctrlKey ? 0.01 : 0.0018)));
      this.wheel.x = e.clientX;
      this.wheel.y = e.clientY;
    }, { signal, passive: false });
  }

  /** Is a finger down, or the wheel still turning? */
  get busy() { return this.fingers.size > 0 || this.wheel.left !== 0; }
  set enabled(on: boolean) { this.on = on; if (!on) this.clear(); }
  clear() {
    this.fingers.clear();
    this.wheel.left = 0;
    this.restart();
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
    this.second = this.fingers.size === 0 && near && e.timeStamp - this.tap.t < TAP_MS;
    this.pair = this.fingers.size > 0;
    this.fingers.set(e.pointerId, {
      x: e.clientX, y: e.clientY, tx: e.clientX, ty: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, button: e.ctrlKey ? 2 : e.button,
      mouse: e.pointerType === 'mouse',
    });
    this.restart();
  }

  private up(e: PointerEvent, finished: boolean) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const { mode } = this, { x, y, zoom, turn, nod } = this.speed;
    this.fingers.delete(e.pointerId);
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
    else if (finished && mode === 'look') this.rig.spin(turn, nod);
    else if (finished && !mode && !still && !this.pair && !this.second && f.button === 0) { // a flick too quick to be drawn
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
    for (const [, f] of all) { const k = ease(dt, FOLLOW); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; }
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
    if (!g && rig.isSky(sx, sy)) { rig.zoom(amount); return; }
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

  private one(id: number, f: Finger): number {
    const { rig, last } = this;
    if (!this.mode) {
      if (Math.hypot(f.x - f.x0, f.y - f.y0) < (f.mouse ? 3 : 7)) return 0;
      try { this.el.setPointerCapture(id); } catch { /* the finger has just left */ }
      this.mode = this.second ? 'zoom' : f.button === 0 ? 'look' : 'slide';
      if (this.mode === 'slide') this.hold(f.x, f.y);
      last.x = f.x;
      last.y = f.y;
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
