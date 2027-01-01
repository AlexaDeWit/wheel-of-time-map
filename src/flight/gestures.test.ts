import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Place, WorldMeta, XY } from '../contracts';
import { Globe, plainTable } from '../core/globe';
import { planTown } from '../layers/settlements/plan';
import { Walkable } from '../layers/settlements/spot';
import { Gestures } from './gestures';
import { MIN_CLEAR, Rig } from './rig';

const bounds = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0 }, globe = new Globe(bounds, plainTable());
const idle = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
const DT = 1 / 60;
let el: EventTarget, page: EventTarget, rig: Rig, hands: Gestures, now: number, off: AbortController;

const setup = (pos: XY, altitudeMiles: number, pitchDeg = -60, blocked?: (p: XY) => boolean) => {
  rig = new Rig({ ...bounds, start: { pos, altitudeMiles, headingDeg: 0, pitchDeg } } as unknown as WorldMeta, globe, () => 0, blocked);
  rig.lens.aspect = 0.5;
  hands = new Gestures(el as HTMLElement, rig, () => {}, (p) => void rig.flyTo(p, { land: 0 }), off.signal);
};
const send = (type: string, id: number, x: number, y: number, mouse?: number) => {
  const e = Object.assign(new Event(type), { pointerId: id, clientX: x, clientY: y, button: mouse ?? 0, buttons: type === 'pointerup' ? 0 : [1, 4, 2][mouse ?? 0], pointerType: mouse === undefined ? 'touch' : 'mouse' });
  Object.defineProperty(e, 'timeStamp', { value: now });
  (type === 'pointerdown' ? el : page).dispatchEvent(e);
};
const frames = (n: number, each = (_i: number) => {}) => {
  for (let i = 0; i < n; i++) { each(i); now += DT * 1000; hands.frame(DT); rig.step(DT, idle); }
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
    send('pointerdown', 2, 100, 450);
    send('pointerdown', 3, 100, 550);
    for (let i = 0; i < 60 && rig.pos[0] < 0; i++) frames(1, () => { at += 6; send('pointermove', 2, at, 450); send('pointermove', 3, at, 550); });
    expect(rig.pos[0]).toBeGreaterThan(9000);
    const was = rig.pos[0];
    send('pointerup', 2, at, 450);
    send('pointerup', 3, at, 550);
    frames(200);
    expect(rig.pos[0]).toBeLessThan(was);
    expect(rig.pos[0]).toBeGreaterThan(5000);
  });

  const drag = (id: number) => {
    send('pointerdown', id, 200, 500);
    frames(10, (i) => send('pointermove', id, 200, 500 + i * 8));
  };
  it('looks around, and neither moves nor zooms, when a drag follows a pinch', () => {
    setup([0, 0], 20);
    send('pointerdown', 1, 150, 500);
    send('pointerdown', 2, 250, 500);
    frames(10, (i) => { send('pointermove', 1, 150 - i * 3, 500); send('pointermove', 2, 250 + i * 3, 500); });
    send('pointerup', 1, 123, 500);
    const y = rig.y;
    frames(12);
    expect(rig.y).toBe(y); // still under the finger that is left
    send('pointerup', 2, 200, 500);
    const { y: rest, pos, pitch } = rig;
    drag(3);
    expect(rig.y).toBeCloseTo(rest);
    expect(rig.pos).toEqual(pos);
    expect(rig.pitch).toBeGreaterThan(pitch + 3);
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

  const swipe = (ids: [number, number, number][], dx: number, dy: number, mouse?: number) => {
    for (const [id, x, y] of ids) send('pointerdown', id, x, y, mouse);
    frames(21, (i) => { for (const [id, x, y] of ids) send('pointermove', id, x + (dx * i) / 20, y + (dy * i) / 20, mouse); });
  };
  const ends = (...ids: number[]) => { for (const id of ids) send('pointerup', id, 0, 0); frames(1); };
  it('looks the same way with one finger wherever it starts, at any height and tilt', () => {
    for (const alt of [MIN_CLEAR, 1, 2000]) for (const pitch of [-89, -40, 0, 20]) {
      const seen = new Set<string>();
      for (const y of [20, 400, 600]) {
        setup([0, 0], alt, pitch);
        const from = rig.y;
        swipe([[1, 200, y]], 60, 100);
        expect(rig.pos).toEqual([0, 0]);
        expect(rig.y).toBe(from);
        seen.add(`${rig.heading.toFixed(3)} ${rig.pitch.toFixed(3)}`);
        expect(rig.pitch).toBeGreaterThan(pitch + 5);
        ends(1);
        off.abort(); off = new AbortController();
      }
      expect(seen.size).toBe(1);
    }
  });
  it('looks from the ground to straight up in two swipes', () => {
    setup([0, 0], MIN_CLEAR, -40);
    swipe([[1, 200, 50]], 0, 700);
    ends(1);
    swipe([[1, 200, 50]], 0, 700);
    expect(rig.pitch).toBeGreaterThan(85);
  });
  it('slides the map with two fingers or the left button, whatever they start on', () => {
    for (const pitch of [-89, -40, -10, 0, 40]) for (const y of [60, 700]) for (const mouse of [false, true]) {
      setup([0, 0], 10, pitch);
      if (mouse) swipe([[1, 200, y]], 50, 50, 0); else swipe([[1, 150, y], [2, 250, y]], 50, 50);
      expect(rig.pitch).toBe(pitch);
      expect(rig.heading).toBeCloseTo(0);
      expect(rig.y).toBeCloseTo(10);
      expect(rig.pos[0]).toBeLessThan(-0.2);  // the land follows the hand to the right,
      expect(rig.pos[1]).toBeGreaterThan(0.2); // and towards one
      expect(Math.hypot(...rig.pos)).toBeLessThan(60);
      off.abort(); off = new AbortController();
    }
  });
  it('slides through a street but not through its houses', () => {
    setup([0, 0], MIN_CLEAR, -1, (p) => p[1] > 0.01 && p[1] < 0.014);
    for (let i = 0; i < 6; i++) { swipe([[1, 150, 100], [2, 250, 100]], 0, 600); ends(1, 2); }
    expect(rig.pos[1]).toBeGreaterThan(0.005);
    expect(rig.pos[1]).toBeLessThan(0.01);
  });
  it('does not end up staring at the sky after looking ahead from high up and zooming in', () => {
    setup([0, 0], 500, 0);
    for (let i = 0; i < 12; i++) rig.zoom(-1);
    expect(rig.clear).toBeLessThan(0.01);
    expect(rig.pitch).toBeCloseTo(0);
  });
  it('turns evenly when the finger is reported unevenly, and comes to rest softly', () => {
    setup([0, 0], 1, -20);
    send('pointerdown', 1, 50, 400);
    const turned: number[] = [];
    let was = 0;
    const note = () => { turned.push(Math.abs(((rig.heading - was + 540) % 360) - 180)); was = rig.heading; };
    for (let i = 1; i <= 60; i++) { frames(1, () => { if (i % 5 !== 2) send('pointermove', 1, 50 + i * 4, 400); }); note(); } // every fifth report is missing
    const steady = turned.slice(30);
    expect(Math.max(...steady) / Math.min(...steady)).toBeLessThan(2.2); // 0 to 2 times the step without smoothing
    send('pointerup', 1, 290, 400);
    turned.length = 0;
    for (let i = 0; i < 60; i++) { frames(1); note(); }
    expect(turned[0]).toBeGreaterThan(0.1);
    for (let i = 1; i < 60; i++) expect(turned[i]).toBeLessThanOrEqual(turned[i - 1] + 1e-9);
    expect(turned[59]).toBe(0);
  });
  it('stays put when a look ends at rest', () => {
    setup([0, 0], 1, -20);
    swipe([[1, 200, 400]], 60, 60);
    frames(20);
    const { heading, pitch } = rig;
    ends(1);
    frames(30);
    expect(rig.heading).toBeCloseTo(heading, 5);
    expect(rig.pitch).toBeCloseTo(pitch, 5);
  });
  it('keeps its speed where held ground ends near the horizon, and takes hold again below', () => {
    setup([0, 0], 1, -25);
    send('pointerdown', 1, 150, 700);
    send('pointerdown', 2, 250, 700);
    const steps: number[] = [];
    let was = 0;
    frames(130, (i) => {
      const y = i <= 60 ? 700 - i * 10 : 100 + (i - 60) * 10;
      send('pointermove', 1, 150, y); send('pointermove', 2, 250, y);
      steps.push(Math.abs(rig.pos[1] - was)); was = rig.pos[1];
    });
    for (let i = 8; i < 130; i++) if (steps[i - 1] > 0.004 && Math.abs(i - 62) > 6) expect(steps[i] / steps[i - 1]).toBeLessThan(1.5);
    for (let i = 8; i < 50; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1] * 0.7);
    expect(Math.abs(rig.pos[1])).toBeLessThan(0.3); // back where it began
  });
  it('turns even for a flick that comes and goes between two frames', () => {
    setup([0, 0], 1, -20);
    send('pointerdown', 1, 200, 400);
    send('pointermove', 1, 80, 400);
    send('pointerup', 1, 80, 400);
    frames(60);
    expect(rig.heading).toBeGreaterThan(5);
    expect(rig.heading).toBeLessThan(40);
  });
  it('comes to rest with the fingers when houses are in the way, and does not lurch', () => {
    const town = new Walkable(planTown({ id: 'emonds-field', type: 'village', importance: 1, pos: [0, 0], culture: 'andor' } as unknown as Place, { roads: [0, 2.5], blocked: () => false }));
    const solid = (p: XY) => town.solid(p[0] * 6000, -p[1] * 6000);
    let shaking = 0, lurch = 0;
    for (let k = 0; k < 150; k++) {
      const pos: XY = [(((k * 37) % 100) * 10 - 500) / 6000, (((k * 61 + 7) % 100) * 10 - 500) / 6000];
      if (solid(pos)) continue;
      setup(pos, MIN_CLEAR, -25, solid);
      rig.heading = k * 47;
      let was = rig.pos;
      const step = () => { const d = Math.hypot(rig.pos[0] - was[0], rig.pos[1] - was[1]) * 6000; was = rig.pos; return d; };
      for (const [dx, dy] of [[0, 200], [150, 100], [-150, 100]]) {
        send('pointerdown', 1, 150, 550); send('pointerdown', 2, 250, 550);
        frames(25, (i) => { send('pointermove', 1, 150 + (dx * i) / 24, 550 + (dy * i) / 24); send('pointermove', 2, 250 + (dx * i) / 24, 550 + (dy * i) / 24); lurch = Math.max(lurch, step()); });
        frames(20);
        step();
        frames(10, () => { shaking = Math.max(shaking, step()); });
        ends(1, 2);
        rig.stop();
        step();
      }
      off.abort(); off = new AbortController();
    }
    expect(shaking).toBeLessThan(0.05);
    expect(lurch).toBeLessThan(4);
  });
});
