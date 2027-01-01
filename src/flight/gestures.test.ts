import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorldMeta, XY } from '../contracts';
import { Gestures } from './gestures';
import { Rig } from './rig';

const idle = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
const DT = 1 / 60;
let el: EventTarget, page: EventTarget, rig: Rig, hands: Gestures, now: number, off: AbortController;

const setup = (pos: XY, altitudeMiles: number) => {
  rig = new Rig({ xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, start: { pos, altitudeMiles, headingDeg: 0, pitchDeg: -60 } } as unknown as WorldMeta, () => 0);
  rig.lens.aspect = 0.5;
  hands = new Gestures(el as HTMLElement, rig, () => {}, (p) => void rig.flyTo(p, { land: 0 }), off.signal);
};
const send = (type: string, id: number, x: number, y: number) => {
  const e = Object.assign(new Event(type), { pointerId: id, clientX: x, clientY: y, button: 0, pointerType: 'touch' });
  Object.defineProperty(e, 'timeStamp', { value: now });
  (type === 'pointerdown' ? el : page).dispatchEvent(e);
};
const frames = (n: number, each = (_i: number) => {}) => {
  for (let i = 0; i < n; i++) { each(i); now += DT * 1000; hands.frame(DT, false); rig.step(DT, idle); }
};

beforeEach(() => {
  now = 1000;
  off = new AbortController();
  page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  el = Object.assign(new EventTarget(), {
    clientHeight: 800, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 800 }),
  });
});
afterEach(() => { off.abort(); vi.unstubAllGlobals(); });

describe('gestures', () => {
  it('glides on in the same direction after a drag over the seam', () => {
    setup([-10940, 0], 2000);
    let at = 100;
    send('pointerdown', 2, 100, 500);
    for (let i = 0; i < 60 && rig.pos[0] < 0; i++) frames(1, () => send('pointermove', 2, at += 6, 500));
    expect(rig.pos[0]).toBeGreaterThan(9000);
    const was = rig.pos[0];
    send('pointerup', 2, at, 500);
    frames(200);
    expect(rig.pos[0]).toBeLessThan(was);
    expect(rig.pos[0]).toBeGreaterThan(5000);
  });

  const drag = (id: number) => {
    send('pointerdown', id, 200, 500);
    frames(10, (i) => send('pointermove', id, 200, 500 + i * 8));
  };
  it('pans, not zooms, when a drag follows a pinch', () => {
    setup([0, 0], 20);
    send('pointerdown', 1, 150, 500);
    send('pointerdown', 2, 250, 500);
    frames(10, (i) => { send('pointermove', 1, 150 - i * 3, 500); send('pointermove', 2, 250 + i * 3, 500); });
    send('pointerup', 1, 123, 500);
    const y = rig.y;
    frames(12);
    expect(rig.y).toBe(y); // still under the finger that is left
    send('pointerup', 2, 200, 500);
    const { y: rest, pos } = rig;
    drag(3);
    expect(rig.y).toBeCloseTo(rest);
    expect(rig.pos).not.toEqual(pos);
  });
  it('keeps the zoom gliding when both fingers leave together', () => {
    setup([0, 0], 20);
    send('pointerdown', 1, 150, 500);
    send('pointerdown', 2, 250, 500);
    frames(10, (i) => { send('pointermove', 1, 150 - i * 6, 500); send('pointermove', 2, 250 + i * 6, 500); });
    send('pointerup', 1, 96, 500);
    frames(2);
    send('pointerup', 2, 304, 500);
    const y = rig.y;
    frames(20);
    expect(rig.y).toBeLessThan(y * 0.95);
  });
  it('flies closer on a double tap but not after two quick swipes', async () => {
    setup([0, 0], 20);
    for (const id of [1, 2]) { send('pointerdown', id, 200, 500); send('pointermove', id, 200, 560); send('pointerup', id, 200, 560); frames(3); }
    expect(rig.travelling).toBe(false);
    frames(30);
    for (const id of [3, 4]) { send('pointerdown', id, 200, 500); frames(2); send('pointerup', id, 200, 500); frames(3); }
    expect(rig.travelling).toBe(true);
  });
});
