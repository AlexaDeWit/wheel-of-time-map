// Fingers and mouse on the map itself. Events only record; frame() does the moving, once a frame.
//   one finger or left button   hold the ground and drag it; from the sky, or while steering, look around
//   two fingers                 pinch to zoom, twist to turn, slide up or down together to tilt
//   double tap                  fly closer, and from low down land there; keep the second tap down and slide to zoom with one hand
//   right button                swing round the middle of the screen
//   wheel                       zoom at the pointer
import { AFOOT, type Grip, type Rig } from './rig';
import type { XY } from '../contracts';
import { ease } from './view';

interface Finger { x: number; y: number; x0: number; y0: number; t0: number; button: number; mouse: boolean }
type Mode = 'grab' | 'look' | 'orbit' | 'slide' | 'pinch' | 'tilt';
const TAP_MS = 300, TAP_PX = 32, TAP_MOVE = 10, TWIST_START = 9;

export class Gestures {
  private readonly fingers = new Map<number, Finger>();
  private mode: Mode | null = null;
  private grip: Grip | null = null;
  private last = { x: 0, y: 0, gap: 1, angle: 0 };
  private twist = 0;        // degrees turned before turning begins
  private speed = { x: 0, y: 0, zoom: 0 };
  private tap = { t: -1e9, x: 0, y: 0 };
  private pair = false;     // two fingers have been down since the first landed
  /** Speed when the first of two fingers left, used if the other follows at once. */
  private parting = { t: -1e9, x: 0, y: 0, zoom: 0 };
  private second = false;   // the finger down now is the second of a double tap
  private wheel = { left: 0, x: 0, y: 0 };
  private on = true;

  constructor(private readonly el: HTMLElement, private readonly rig: Rig, private readonly touched: () => void,
    /** Goes down to stand at a point. */
    private readonly land: (p: XY) => void, signal: AbortSignal) {
    el.addEventListener('pointerdown', (e) => this.down(e), { signal });
    addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId);
      if (f) { f.x = e.clientX; f.y = e.clientY; }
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
    this.speed.x = this.speed.y = this.speed.zoom = 0;
    for (const f of this.fingers.values()) { f.x0 = f.x; f.y0 = f.y; }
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
      x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, button: e.ctrlKey ? 2 : e.button,
      mouse: e.pointerType === 'mouse',
    });
    this.restart();
  }

  private up(e: PointerEvent, finished: boolean) {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const { mode } = this, { x, y, zoom } = this.speed;
    this.fingers.delete(e.pointerId);
    this.tap.t = -1e9;
    const brief = Math.hypot(f.x - f.x0, f.y - f.y0) < TAP_MOVE && e.timeStamp - f.t0 < TAP_MS;
    if (finished && !mode && brief && !this.pair && f.button === 0) {
      const [sx, sy] = this.at(f.x, f.y);
      if (!this.second) this.tap = { t: e.timeStamp, x: f.x, y: f.y };
      else if (!this.rig.isSky(sx, sy)) this.closer(sx, sy);
    }
    const { parting } = this, moving = mode === 'grab' || mode === 'pinch' || mode === 'slide';
    if (this.fingers.size) this.parting = { t: moving && finished ? e.timeStamp : -1e9, x, y, zoom };
    else if (finished && e.timeStamp - parting.t < 150) this.rig.release(parting.x, parting.y, parting.zoom);
    else if (finished && moving) this.rig.release(x, y, zoom);
    this.restart();
  }
  private closer(sx: number, sy: number) {
    const { rig } = this, g = rig.grip(sx, sy), { clear } = rig;
    if (clear < AFOOT) void rig.stepTo(g.p);
    else if (clear < 0.4) this.land(g.p);
    else void rig.flyTo(g.p, { altitudeMiles: rig.y - clear + clear * 0.3, look: true });
  }

  /** `steering` is true while keys, sticks or buttons fly the camera. */
  frame(dt: number, steering: boolean) {
    const { rig, wheel } = this;
    if (wheel.left) {
      const now = Math.abs(wheel.left) < 0.002 ? wheel.left : wheel.left * ease(dt, 0.09);
      wheel.left -= now;
      this.zoomAt(now, ...this.at(wheel.x, wheel.y));
    }
    const all = [...this.fingers.entries()];
    if (!all.length) return;
    const from = rig.pos;
    let zoomed = 0;
    if (all.length === 1) zoomed = this.one(all[0][0], all[0][1], steering);
    else zoomed = this.two(all[0][1], all[1][1]);
    // Remember the speed of the last few frames, for the glide after letting go.
    if (dt <= 0) return;
    const k = ease(dt, 0.05), { speed } = this;
    speed.x += (rig.lapDelta(from[0], rig.pos[0]) / dt - speed.x) * k;
    speed.y += ((rig.pos[1] - from[1]) / dt - speed.y) * k;
    speed.zoom += (zoomed / dt - speed.zoom) * k;
  }

  private zoomAt(amount: number, sx: number, sy: number, g?: Grip) {
    const { rig } = this;
    if (!g && rig.isSky(sx, sy)) { rig.zoom(amount); return; }
    const held = g ?? rig.grip(sx, sy);
    rig.zoom(amount, held.elevFt);
    rig.put(held, sx, sy);
  }
  private get degPerPx() { return (2 * Math.atan(this.rig.lens.tanV) * 180) / Math.PI / Math.max(1, this.el.clientHeight); }

  private one(id: number, f: Finger, steering: boolean): number {
    const { rig, last } = this;
    if (!this.mode) {
      if (Math.hypot(f.x - f.x0, f.y - f.y0) < (f.mouse ? 3 : 7)) return 0;
      try { this.el.setPointerCapture(id); } catch { /* the finger has just left */ }
      const p = this.at(f.x, f.y);
      this.mode = this.second ? 'slide' : f.button === 2 ? 'orbit' : f.button !== 0 || steering || rig.clear < AFOOT || rig.isSky(...p) ? 'look' : 'grab';
      if (this.mode === 'grab') this.grip = rig.grip(...p);
      last.x = f.x;
      last.y = f.y;
      return 0;
    }
    if (steering && this.mode === 'grab') this.mode = 'look';
    const dx = f.x - last.x, dy = f.y - last.y;
    last.x = f.x;
    last.y = f.y;
    if (this.mode === 'grab' && this.grip) rig.put(this.grip, ...this.at(f.x, f.y));
    else if (this.mode === 'slide') {
      this.zoomAt(-dy * 0.009, ...this.at(f.x0, f.y0));
      return -dy * 0.009;
    } else if (this.mode === 'orbit') rig.orbit(dx * 0.3, -dy * 0.25);
    else if (this.mode === 'look') rig.look(-dx * this.degPerPx * 1.3, dy * this.degPerPx * 1.3);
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
      const upright = (m: number[]) => Math.abs(m[1]) > Math.abs(m[0]) * 1.5;
      const together = upright(ma) && upright(mb) && ma[1] * mb[1] > 0 && Math.min(la, lb) > Math.max(la, lb) * 0.35;
      // Side by side fingers tilt. One above the other, moving the same way, is a pan.
      this.mode = together && Math.abs(b.x - a.x) > Math.abs(b.y - a.y) * 0.6 ? 'tilt' : 'pinch';
      this.twist = 0;
      const p = this.at(x, y);
      this.grip = this.mode === 'pinch' && !rig.isSky(...p) ? rig.grip(...p) : null;
      remember();
      return 0;
    }
    if (this.mode === 'tilt') {
      rig.orbit(0, (last.y - y) * 0.22);
      remember();
      return 0;
    }
    let turn = angle - last.angle;
    turn -= Math.round(turn / 360) * 360;
    if (Math.abs(this.twist) < TWIST_START) { this.twist += turn; turn = 0; }
    const amount = Math.log(last.gap / gap), p = this.at(x, y);
    rig.look(-turn, 0);
    if (this.grip) this.zoomAt(amount, ...p, this.grip);
    else rig.zoom(amount);
    remember();
    return amount;
  }
}
