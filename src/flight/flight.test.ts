import { describe, expect, it } from 'vitest';
import type { WorldMeta, XY } from '../contracts';
import { Globe, plainTable } from '../core/globe';
import { AFOOT, MIN_CLEAR, Rig, type Steer } from './rig';
import { comfortPitch, ray, reach, zoomPath } from './view';

const meta = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0, start: { pos: [0, 0], altitudeMiles: 10, headingDeg: 30, pitchDeg: -40 } } as unknown as WorldMeta;
const globe = new Globe(meta, plainTable());
const flat = () => 0;
const ridge = ([x, y]: XY) => 18_000 * Math.exp(-((y - 20) ** 2) / 8) + 1000 * Math.sin(x);
const idle: Steer = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
const make = (elev: (p: XY) => number = flat) => { const r = new Rig(meta, globe, elev); r.lens.aspect = 0.5; return r; };
const run = (r: Rig, s: Partial<Steer>, seconds: number, each = () => {}, dt = 1 / 60) => {
  for (let i = 0; i < seconds / dt; i++) { r.step(dt, { ...idle, ...s }); each(); }
};
const height = (r: Rig, elev: (p: XY) => number) => r.y - (Math.max(0, elev(r.pos)) / 6000);

describe('view', () => {
  it('looks along the heading', () => {
    const d = ray({ tanV: 0.5, aspect: 1 }, 90, 0, 0, 0);
    expect(d.east).toBeCloseTo(1);
    expect(d.north).toBeCloseTo(0);
    expect(ray({ tanV: 0.5, aspect: 1 }, 0, 0, 1, 0).east).toBeGreaterThan(0);
  });
  it('reaches further towards the horizon, without a jump', () => {
    for (let up = -1; up < 0.3; up += 0.01) {
      expect(reach(up + 0.01)).toBeGreaterThan(reach(up));
      expect(reach(up + 0.01) - reach(up)).toBeLessThan(0.5);
    }
  });
  it('plans trips that start and end where asked, and climbs on long ones', () => {
    for (const [d, a, b] of [[2000, 5, 8], [0.5, 10, 2], [0, 3, 90], [40, 900, 1]]) {
      const p = zoomPath(d, a, b);
      expect(p.at(0).along).toBeCloseTo(0);
      expect(p.at(0).span).toBeCloseTo(a);
      expect(p.at(1).along).toBeCloseTo(1);
      expect(p.at(1).span).toBeCloseTo(b);
    }
    expect(zoomPath(2000, 5, 8).at(0.5).span).toBeGreaterThan(500);
  });
});

describe('hands', () => {
  it.each([[flat], [ridge]])('keeps the held ground under the finger', (elev) => {
    const r = make(elev), g = r.grip(0.3, -0.2);
    const before = r.pos;
    r.put(g, 0.3, -0.2);
    expect(r.pos[0]).toBeCloseTo(before[0]);
    expect(r.pos[1]).toBeCloseTo(before[1]);
    r.put(g, -0.5, -0.6);
    const there = r.grip(-0.5, -0.6);
    if (elev === flat) {
      expect(there.p[0]).toBeCloseTo(g.p[0]);
      expect(there.p[1]).toBeCloseTo(g.p[1]);
    }
    expect(r.pos).not.toEqual(before);
  });
  it('zooms in and back out to the same height and tilt', () => {
    const r = make();
    r.zoom(-2);
    expect(r.y).toBeCloseTo(10 * Math.exp(-2));
    expect(r.pitch).toBeGreaterThan(-40);
    r.zoom(2);
    expect(r.y).toBeCloseTo(10);
    expect(r.pitch).toBeCloseTo(-40);
  });
  it('swings round the middle of the screen', () => {
    const r = make(), g = r.grip(0, 0);
    r.orbit(70, 15);
    expect(r.pitch).toBeCloseTo(-25);
    expect(r.y).toBeLessThan(10);
    const after = r.grip(0, 0);
    expect(after.p[0]).toBeCloseTo(g.p[0]);
    expect(after.p[1]).toBeCloseTo(g.p[1]);
  });
  it('glides after a flick and comes to rest', () => {
    const r = make();
    r.release(20, 0);
    run(r, {}, 6);
    expect(r.pos[0]).toBeGreaterThan(5);
    const rest = r.pos;
    run(r, {}, 1);
    expect(r.pos).toEqual(rest);
  });
});

describe('flying', () => {
  it('goes where it points, at a pace set by height, whatever the frame rate', () => {
    const ends = [1 / 60, 1 / 20].map((dt) => { const r = make(); r.heading = 90; run(r, { ahead: 1 }, 4, undefined, dt); return r.pos; });
    expect(ends[0][0]).toBeGreaterThan(25);
    expect(ends[0][1]).toBeCloseTo(0);
    expect(Math.abs(ends[1][0] / ends[0][0] - 1)).toBeLessThan(0.05);
  });
  it('rides over a ridge without touching it or jerking', () => {
    const r = make(ridge);
    r.heading = 0;
    r.y = 1.2;
    let low = Infinity, jerk = 0, y = r.y, rise = 0, top = 0;
    run(r, { ahead: 1 }, 60, () => {
      low = Math.min(low, height(r, ridge));
      jerk = Math.max(jerk, Math.abs(r.y - y - rise));
      rise = r.y - y;
      y = r.y;
      top = Math.max(top, y);
    });
    expect(r.pos[1]).toBeGreaterThan(30);
    expect(top).toBeGreaterThan(3.5);
    expect(low).toBeGreaterThan(0.3);
    expect(jerk).toBeLessThan(0.01);
    expect(r.y).toBeLessThan(1.8);
  });
  it('never goes below ground, however hard it is pushed', () => {
    const r = make(ridge);
    run(r, { climb: -1, ahead: 1, fast: 3 }, 60, () => expect(height(r, ridge)).toBeGreaterThan(MIN_CLEAR * 0.99));
    r.zoom(-20);
    expect(height(r, ridge)).toBeGreaterThan(MIN_CLEAR * 0.99);
  });
  it('slows down near the ground without stalling', () => {
    const pace = (y: number) => { const r = make(); r.y = y; run(r, { ahead: 1 }, 2); const a = r.pos; run(r, { ahead: 1 }, 1); return Math.hypot(r.pos[0] - a[0], r.pos[1] - a[1]) * 6000; };
    expect(pace(MIN_CLEAR)).toBeGreaterThan(20); // feet a second
    expect(pace(MIN_CLEAR)).toBeLessThan(40);
    expect(pace(0.1)).toBeGreaterThan(400);
  });
  it('comes down from a mile to eye height in a few pinches, and stops there', () => {
    const r = make();
    r.y = 1;
    let pinches = 0;
    while (r.clear > MIN_CLEAR * 1.01 && ++pinches < 20) r.zoom(-Math.log(3));
    expect(pinches).toBeLessThan(7);
    r.zoom(-3);
    expect(r.clear).toBeCloseTo(MIN_CLEAR);
  });
  it('stays with the ground on foot, and keeps still from higher up, when its detail arrives', () => {
    for (const [clear, follows] of [[MIN_CLEAR, true], [1, false]] as const) {
      let ft = 1000;
      const r = make(() => ft);
      r.place([0, 0], clear, 0, 0);
      run(r, {}, 1);
      const { y } = r;
      ft = 900;
      run(r, {}, 5);
      if (follows) expect(r.clear).toBeCloseTo(clear, 4); else expect(r.y).toBe(y);
    }
  });
  it('banks into a turn and levels out', () => {
    const r = make();
    run(r, { ahead: 1, turn: 1 }, 1);
    expect(r.roll).toBeLessThan(-8);
    run(r, {}, 4);
    expect(r.roll).toBeCloseTo(0);
  });
});

describe('trips', () => {
  it('arrives exactly, the short way round the world', async () => {
    const r = make(ridge);
    r.pos = [10900, 0];
    expect(r.destination).toBe(null);
    const trip = r.flyTo([-10900, 20], { altitudeMiles: 8 });
    expect(r.destination).toEqual({ pos: [-10900, 20], up: 8 });
    run(r, {}, 8, () => { expect(Math.abs(r.pos[0])).toBeGreaterThan(10800); expect(height(r, ridge)).toBeGreaterThan(MIN_CLEAR * 0.99); });
    await trip;
    expect(r.pos).toEqual([-10900, 20]);
    expect(r.y).toBe(8);
    expect(r.destination).toBe(null);
  });
  it('can end looking at the place', async () => {
    const r = make(), trip = r.flyTo([200, 100], { altitudeMiles: 4, look: true });
    run(r, {}, 8);
    await trip;
    const mid = r.grip(0, 0);
    expect(mid.p[0]).toBeCloseTo(200, 1);
    expect(mid.p[1]).toBeCloseTo(100, 1);
    expect(r.pitch).toBeCloseTo(comfortPitch(4));
  });
  it('lands at eye height on ground that sharpened on the way', async () => {
    let extra = 0;
    const elev = (p: XY) => ridge(p) + extra, r = make(elev), trip = r.flyTo([3, 18], { land: 90 });
    run(r, {}, 0.5);
    extra = 400;
    run(r, {}, 8);
    await trip;
    expect(r.pos[0]).toBeCloseTo(3);
    expect(height(r, elev)).toBeCloseTo(MIN_CLEAR, 4);
    expect(r.clear).toBeLessThan(AFOOT);
    expect(r.heading).toBeCloseTo(90);
  });
  it.each([[0, 1.2], [1500, 1.2], [1500, 0.02], [1500, MIN_CLEAR], [300, MIN_CLEAR]])('settles gently on ground %i ft up, from %f miles', async (ft, clear) => {
    const r = make(() => ft);
    r.place([0, 0], clear, 0, -20);
    const trip = clear < AFOOT ? r.stepTo([0, 0.008]) : r.flyTo([0, 0.1], { land: 0 });
    let y = r.y, most = 0, top = 0;
    run(r, {}, 8, () => { if (r.clear < 0.002) most = Math.max(most, Math.abs(r.y - y)); y = r.y; top = Math.max(top, r.clear); });
    await trip;
    expect(r.clear).toBeCloseTo(MIN_CLEAR, 5);
    expect(most * 6000).toBeLessThan(3);
    if (clear < AFOOT) expect(top).toBeLessThan(0.003);
  });
  it('gives way to a hand, and its promise still resolves', async () => {
    const r = make(), trip = r.flyTo([500, 0]);
    run(r, {}, 0.5);
    run(r, { ahead: 1 }, 0.1);
    await trip;
    expect(r.travelling).toBe(false);
    expect(r.pos[0]).toBeLessThan(400);
  });
  it('rises without a jolt when finer ground comes in underfoot', () => {
    let ft = 0;
    const r = make(() => ft);
    r.place([0, 0], MIN_CLEAR, 0, 0);
    run(r, {}, 0.5);
    ft = 2;
    let was = r.y, most = 0;
    const rise = (2 / 6000);
    run(r, {}, 1, () => { most = Math.max(most, r.y - was); was = r.y; });
    expect(most).toBeLessThan(rise * 0.3);
    expect(r.clear).toBeCloseTo(MIN_CLEAR, 5);
  });
});
