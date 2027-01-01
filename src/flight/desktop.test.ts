// Flying with a mouse and keys: the right button looks around, and W goes where one looks.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorldMeta, XY } from '../contracts';
import shaped from '../../world/skeleton/globe.json';
import world from '../../world/skeleton/meta.json';
import { Globe, plainTable } from '../core/globe';
import { Gestures } from './gestures';
import { AFOOT, MIN_CLEAR, Rig, type Steer } from './rig';
import { dropKeys, listenForKeys, readSteering } from './steering';
import { ray } from './view';

const meta = { ...world, start: { pos: [0, 0], altitudeMiles: 10, headingDeg: 30, pitchDeg: -40 } } as unknown as WorldMeta;
const globes = [new Globe(meta, shaped), new Globe(meta, plainTable())], [globe] = globes;
const NORTH = meta.equatorY + (meta.xMax - meta.xMin) / 4, SOUTH = 2 * meta.equatorY - NORTH; // the poles
const none: Steer = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1, free: true };
const make = (g = globe, elev: (p: XY) => number = () => 0) => new Rig(meta, g, elev);
const fly = (r: Rig, s: Partial<Steer>, seconds: number, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { r.step(1 / 60, { ...none, ...s }); each(); } };

describe('free flight', () => {
  // place, height, heading, tilt: low, high, from orbit, close by each pole and straight across it
  it.each([[[0, 0], 2, 30, -40], [[300, 2500], 900, 120, -55], [[0, 0], 12000, 0, -80], [[4000, NORTH - 175], 700, 5, -50], [[-3000, SOUTH + 75], 3000, 180, -60], [[100, NORTH - 1], 40, 200, -30]] as [XY, number, number, number][])(
    'goes to what is in the middle of the view: %j, %d miles up', (pos, up, heading, pitch) => { for (const globe of globes) {
      const r = make(globe), middle = () => globe.hit(r.pos, r.y, ray(r.lens, r.heading, r.pitch, 0, 0), 0).n;
      r.place(pos, up, heading, pitch);
      const at = middle(), from = r.y;
      fly(r, { ahead: 1 }, 2);
      const now = middle(), off = Math.hypot(now[0] - at[0], now[1] - at[1], now[2] - at[2]) * globe.radius;
      expect(r.y).toBeLessThan(from * 0.6);
      expect(off).toBeLessThan(r.y * 0.02);
    } });
  it('comes back the same way with S', () => {
    const r = make(globe);
    r.place([300, 2500], 900, 120, -55);
    fly(r, { ahead: 1 }, 1);
    fly(r, {}, 2);
    const low = r.y;
    fly(r, { ahead: -1 }, 1);
    expect(r.y).toBeGreaterThan(low * 1.3);
  });
  it('crosses a pole without the view swinging round, and reaches orbit', () => {
    const r = make(globe);
    r.place([0, NORTH - 75], 60, 0, 0);
    let most = 0, was = globe.footing(r.pos), dir = [0, 1, 0];
    const facing = () => { const f = globe.footing(r.pos), h = (r.heading * Math.PI) / 180; return f.north.map((n, i) => n * Math.cos(h) + f.east[i] * Math.sin(h)); };
    dir = facing();
    fly(r, { ahead: 1 }, 6, () => { const d = facing(), f = globe.footing(r.pos); most = Math.max(most, Math.hypot(...d.map((v, i) => v - dir[i])) - Math.hypot(...f.n.map((v, i) => v - was.n[i]))); dir = d; was = f; });
    expect(most).toBeLessThan(0.005);
    expect(Math.abs(r.heading)).toBeGreaterThan(90); // north lies behind now
    fly(r, { climb: 1 }, 12);
    expect(r.y).toBeCloseTo(12500, 0);
    const middle = ray(r.lens, r.heading, r.pitch, 0, 0), edge = -Math.acos(globe.radius / (globe.radius + r.y));
    expect(Math.asin(middle.up)).toBeLessThan(edge + 0.5); // the world is still in the picture
    fly(r, { climb: -1, fast: 3 }, 12);
    expect(r.clear).toBeLessThan(AFOOT);
  });
  it('keeps its speed and its view at the top of the sky', () => {
    for (const g of globes) for (const [into, out, pitch] of [[{ climb: 1 }, { climb: -1 }, -40], [{ ahead: -1 }, { ahead: 1 }, -70]] as [Partial<Steer>, Partial<Steer>, number][]) {
      const r = make(g), top = 12500;
      r.place([0, 0], top * 0.98, 0, pitch);
      fly(r, { ...into, fast: 3 }, 60);
      expect(r.y).toBeCloseTo(top, 0);
      fly(r, {}, 1);
      let was = r.y, step = 0;
      fly(r, out, 1, () => { step = Math.max(step, Math.abs(r.y - was) / was); was = r.y; });
      expect(r.y).toBeLessThan(top * 0.9);
      expect(r.y).toBeGreaterThan(top * 0.05);
      expect(step).toBeLessThan(0.05);
      expect(r.pitch).toBeLessThan(-30);
    }
  });
  it('finds its view again after going up to orbit and back down', () => {
    for (const pitch of [-89, -40]) {
      const r = make(globe);
      r.place([0, 0], 50, 0, pitch);
      fly(r, { climb: 1 }, 6);
      expect(r.y).toBeGreaterThan(5000);
      let i = 0;
      while (r.y > 50 && i++ < 3000) r.step(1 / 60, { ...none, climb: -1 });
      expect(Math.abs(r.pitch - pitch)).toBeLessThan(5);
    }
  });
  it('goes up and down and sideways without tilting or turning the view', () => {
    for (const g of globes) for (const s of [{ climb: 1 }, { climb: -1 }, { side: 1 }]) {
      const r = make(g);
      r.place([0, 0], 1, 40, -20);
      fly(r, s, 1);
      expect(r.pitch).toBeCloseTo(-20, 1);
      expect(r.heading).toBeCloseTo(40, 1);
      if (s.climb) { expect(Math.sign(r.y - 1)).toBe(s.climb); expect(Math.hypot(...r.pos)).toBeLessThan(0.01); } else { expect(r.y).toBeCloseTo(1, 2); expect(r.pos[1]).toBeLessThan(-0.1); }
    }
  });
  it('comes down to a walk, does not take off by looking up, and rises with Space', () => {
    const r = make(globe);
    r.place([0, 0], 0.5, 0, -45);
    fly(r, { ahead: 1 }, 12);
    expect(r.clear).toBeCloseTo(MIN_CLEAR, 4);
    r.look(0, 85);
    const at = r.pos[1];
    fly(r, { ahead: 1 }, 2);
    expect(r.clear).toBeCloseTo(MIN_CLEAR, 4);
    expect((r.pos[1] - at) * 6000).toBeGreaterThan(20);
    fly(r, { climb: 1 }, 3);
    expect(r.clear).toBeGreaterThan(AFOOT);
    const up = r.y;
    fly(r, { ahead: 1 }, 1);
    expect(r.y).toBeGreaterThan(up * 1.2);
  });
  it('rides over a mountain in the way smoothly, and never through it', () => {
    const hill = ([, y]: XY) => 9000 * Math.exp(-((y - 6) ** 2) / 6);
    const r = make(globe, hill);
    r.place([0, 0], 0.7, 0, 0);
    let was = r.y, rate = 0, jolt = 0, low = Infinity;
    fly(r, { ahead: 1 }, 20, () => { const v = r.y - was; jolt = Math.max(jolt, Math.abs(v - rate)); rate = v; was = r.y; low = Math.min(low, r.clear); });
    expect(r.pos[1]).toBeGreaterThan(9);
    expect(low).toBeGreaterThan(0.1);
    expect(jolt).toBeLessThan(0.004);
  });
  it('goes faster with Shift and with the speed set by the wheel, but not through streets', () => {
    const far = (gear: number, fast: number, up: number) => { const r = make(); r.place([0, 0], up, 0, 0); r.gear = gear; fly(r, { ahead: 1, fast }, 2); return r.pos[1]; };
    expect(far(1, 3, 1) / far(1, 1, 1)).toBeCloseTo(3, 1);
    expect(far(4, 1, 1) / far(1, 1, 1)).toBeCloseTo(4, 1);
    expect(far(8, 1, MIN_CLEAR)).toBeCloseTo(far(1, 1, MIN_CLEAR), 5);
  });
  it('keeps a steady height over the land with the arrows', () => {
    const r = make();
    r.place([0, 0], 1, 0, -40);
    fly(r, { ahead: 1, free: false }, 3);
    expect(r.clear).toBeCloseTo(1, 3);
  });
});

describe('mouse and keys', () => {
  let off = new AbortController();
  afterEach(() => { off.abort(); dropKeys(); vi.unstubAllGlobals(); });
  const setup = (lockable = true) => {
    off = new AbortController();
    const page = new EventTarget(), doc = Object.assign(new EventTarget(), { pointerLockElement: null as unknown, exitPointerLock() { doc.pointerLockElement = null; doc.dispatchEvent(new Event('pointerlockchange')); } });
    vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
    vi.stubGlobal('Element', class {});
    const el = Object.assign(new EventTarget(), {
      clientHeight: 800, style: { cursor: '' }, ownerDocument: doc, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 800 }),
      requestPointerLock() { if (!lockable) return Promise.reject(new Error('no')); doc.pointerLockElement = el; doc.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve(); },
    });
    const rig = make(), hands = new Gestures(el as unknown as HTMLElement, rig, () => {}, () => {}, off.signal);
    rig.place([0, 0], 1, 90, -20);
    const send = (type: string, o: object, to: EventTarget = type === 'pointerdown' || type === 'wheel' ? el : page) => to.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, pointerType: 'mouse', button: 2, buttons: 2, clientX: 600, clientY: 400, movementX: 0, movementY: 0, deltaMode: 0 }, o));
    const frames = (n: number) => { for (let i = 0; i < n; i++) { hands.frame(1 / 60); rig.step(1 / 60, { ...none, free: false }); } };
    const aim = () => { send('pointerdown', {}); send('pointermove', { clientX: 610, movementX: 10 }); frames(3); };
    return { page, doc, el, rig, hands, send, frames, aim };
  };
  it('looks the way the mouse goes, past the edge of the screen, and stops where it stops', () => {
    for (const lockable of [true, false]) {
      const { doc, el, rig, send, frames, aim } = setup(lockable);
      aim();
      expect(doc.pointerLockElement).toBe(lockable ? el : null);
      expect(el.style.cursor).toBe('none');
      const { heading, pitch } = rig;
      for (let i = 1; i <= 10; i++) { send('pointermove', { clientX: lockable ? 610 : 610 + i * 50, clientY: lockable ? 400 : 400 - i * 20, movementX: 50, movementY: -20 }); frames(1); }
      frames(10);
      expect(rig.heading - heading).toBeCloseTo(60, 1);
      expect(rig.pitch - pitch).toBeCloseTo(24, 1);
      expect(rig.pos).toEqual([0, 0]);
      const at = rig.heading;
      send('pointerup', { buttons: 0 });
      frames(20);
      expect(rig.heading).toBe(at);
      expect(doc.pointerLockElement).toBe(null);
      expect(el.style.cursor).toBe('');
    }
  });
  it('sets the speed with the wheel while looking, and zooms with it otherwise', () => {
    const { rig, send, frames, aim } = setup();
    aim();
    const { y } = rig;
    for (let i = 0; i < 3; i++) send('wheel', { deltaY: -100 });
    frames(30);
    expect(rig.y).toBe(y);
    expect(rig.gear).toBeCloseTo(2, 1);
    send('pointerup', { buttons: 0 });
    send('wheel', { deltaY: -100 });
    frames(30);
    expect(rig.y).toBeLessThan(y * 0.95);
    expect(rig.gear).toBeCloseTo(2, 1);
  });
  it('lets go on Escape, when the window loses focus, and when the right button rises while the left stays down', () => {
    for (const end of ['escape', 'blur', 'chord']) {
      const { doc, el, rig, send, frames, aim } = setup();
      const before = rig.heading;
      aim();
      send('pointermove', { movementX: 50 }); frames(5);
      expect(rig.heading - before).toBeGreaterThan(5);
      expect(doc.pointerLockElement).toBe(el);
      if (end === 'escape') doc.exitPointerLock(); else if (end === 'blur') send('blur', {}); else send('pointermove', { buttons: 1 });
      expect(doc.pointerLockElement).toBe(null);
      expect(el.style.cursor).toBe('');
      const { heading } = rig;
      send('pointermove', { clientX: 900, movementX: 300, buttons: end === 'chord' ? 1 : 2 });
      frames(5);
      expect(rig.heading).toBe(heading);
    }
  });
  it('keeps looking when pressed again before the pointer is back, and right after a click', () => {
    const { doc, rig, send, frames, aim } = setup(), exit = doc.exitPointerLock;
    send('pointerdown', { button: 0, buttons: 1 }); send('pointerup', { button: 0, buttons: 0 });
    const { y, heading } = rig;
    aim();
    expect(rig.y).toBe(y);
    doc.exitPointerLock = () => {}; // the browser takes its time
    send('pointerup', { buttons: 0 });
    aim();
    doc.exitPointerLock = exit;
    exit();
    send('pointermove', { movementX: 50 }); frames(5);
    expect(rig.heading - heading).toBeGreaterThan(7);
    send('wheel', { deltaY: 0, deltaX: -100, shiftKey: true });
    expect(rig.gear).toBeGreaterThan(1);
    send('pointermove', { movementX: 50, buttons: 0 }); // the release was never told
    expect(doc.pointerLockElement).toBe(null);
  });
  it('zooms in without springing back after flying with the keys', () => {
    for (const up of [3000, 1]) for (const keys of [{ ahead: 1 }, { ahead: -1 }, { climb: 1 }]) for (const turn of [0, 1]) for (const wait of [1, 20]) {
      const { rig, hands, send } = setup();
      rig.place([0, 0], up, 0, -60);
      fly(rig, keys, 1);
      let low = Infinity;
      for (let i = 0; i < 90; i++) {
        if (i >= wait && i < wait + 8) send('wheel', { deltaY: -100 });
        hands.frame(1 / 60);
        rig.step(1 / 60, { ...none, turn, free: false });
        if (i < wait) continue;
        expect(rig.y).toBeLessThanOrEqual(low * (1 + 1e-9));
        low = rig.y;
      }
    }
  });
  it('zooms while W is held, without being pulled back up', () => {
    const { rig, hands, send } = setup();
    rig.place([0, 0], 30, 0, -5);
    fly(rig, { ahead: 1 }, 1);
    let low = Infinity;
    for (let i = 0; i < 60; i++) {
      if (i < 8) send('wheel', { deltaY: -100 });
      hands.frame(1 / 60, true);
      rig.step(1 / 60, { ...none, ahead: 1 });
      expect(rig.y).toBeLessThanOrEqual(low * (1 + 1e-9));
      low = rig.y;
    }
  });
  it('reads Space as up and C as down, Shift as faster, and the keys at rest as nothing', () => {
    const { page } = setup();
    listenForKeys(() => true, () => {}, () => {}, off.signal);
    const key = (type: string, code: string, k = '') => page.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, key: k }));
    const read = () => readSteering({ ahead: 0, turn: 0, climb: 0 });
    key('keydown', 'KeyW'); key('keydown', 'Space', ' ');
    expect(read()).toMatchObject({ ahead: 1, climb: 1, fast: 1, free: true });
    key('keydown', 'ShiftLeft', 'Shift'); key('keyup', 'Space', ' '); key('keydown', 'KeyC');
    expect(read()).toMatchObject({ ahead: 1, climb: -1, fast: 3, free: true });
    page.dispatchEvent(new Event('blur'));
    expect(read()).toMatchObject({ ahead: 0, climb: 0, fast: 1, free: false });
    key('keydown', 'ArrowUp');
    expect(read()).toMatchObject({ ahead: 1, free: false });
  });
});
