import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { WorldMeta, XY } from '../../contracts';
import { Globe, plainTable } from '../../core/globe';
import { into, open, outOf } from '../../core/rooms';
import { Indoors } from '../../flight/indoors';
import { Rig, type Steer } from '../../flight/rig';
import { at, START } from '../../story/when';
import { hang, LEADS_IN, opensAt, type Gate } from './hang';

const meta = { xMin: -10950, xMax: 10950, yMin: -5000, yMax: 5000, equatorY: 0, start: { pos: [0, 0], altitudeMiles: 10, headingDeg: 0, pitchDeg: -40 } } as unknown as WorldMeta;
const idle: Steer = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
const gate = (place: string, pos: XY, turn: number, land: number): Gate => ({ place, pos, turn, front: 2, w: 12, h: 13, elevFt: () => land });
const A = gate('maradon-waygate', [-900, 1200], -0.9, 640), B = gate('ebou-dar-waygate', [-1500, -2300], 2.2, 80);
const hung = (g: Gate) => { const o = hang(g, 21900, () => undefined, (p) => p); o.gates[0].open = 1; return o; };
let land = 640, rig: Rig, indoors: Indoors;
/** Feet before a gate on the map, and to its side. */
const before = (g: Gate, out: number, side = 0): XY => outOf({ house: { id: '', pos: g.pos, turn: g.turn, elevFt: () => 0 } }, side, out);
const heading = (g: Gate) => (((180 + (g.turn * 180) / Math.PI) % 360) + 360) % 360;
const go = (ahead: number, seconds: number) => { for (let i = 0; i < seconds * 60; i++) { rig.step(1 / 60, { ...idle, ahead }); indoors.settle(); } };
beforeEach(() => {
  open.now = hung(A); open.indoors = false; land = 640;
  let made: Rig | undefined; indoors = new Indoors(() => made, () => land, () => false);
  rig = made = new Rig(meta, new Globe(meta, plainTable()), indoors.groundFt, indoors.blocked);
  rig.set({ p: before(A, 20), y: 645.5 / 6000, heading: heading(A) + 180, pitch: 0 }); indoors.settle(true);
});
afterEach(() => { open.now = open.next = null; open.indoors = false; open.close = 0; });

describe('a Waygate', () => {
  it('opens as the story has it', () => {
    for (const p of LEADS_IN) expect(opensAt(p, 'outside', START), p).toBe(true);
    const m = 'manetheren-waygate', f = 'fal-dara-waygate';
    expect([at('TSR', 26), at('TSR', 27), at('TSR', 42), at('TSR', 53)].map((w) => opensAt(m, 'inside', w))).toEqual([true, false, true, false]);
    expect(opensAt(m, 'outside', at('TSR', 27))).toBe(true); expect([at('EotW', 45), at('EotW', 53)].map((w) => opensAt(f, 'inside', w))).toEqual([true, false]);
  });
  it('lets one in from the front and out again', () => {
    expect(open.indoors).toBe(false); go(1, 6); expect(open.indoors).toBe(true);
    rig.heading += 180; go(1, 14); expect(open.indoors).toBe(false);
    const [x, z] = into({ ...open.now!, house: { id: '', pos: A.pos, turn: A.turn, elevFt: () => 0 } }, rig.pos); expect(z).toBeGreaterThan(2); expect(Math.abs(x)).toBeLessThan(6);
  });
  it('is only a slab from behind, and when it is shut', () => {
    rig.set({ p: before(A, -20), y: 645.5 / 6000, heading: heading(A), pitch: 0 }); indoors.settle(true); go(1, 1); expect(open.indoors).toBe(false);
    open.now!.gates[0].open = 0; rig.set({ p: before(A, 20), y: 645.5 / 6000, heading: heading(A) + 180, pitch: 0 }); indoors.settle(true); go(1, 6); expect(open.indoors).toBe(false);
  });
  it('takes in whoever asks by the button or picks a gate from the list', () => {
    const way = indoors.enter()!; let at = null, next; while ((next = way(0.1))) at = next;
    rig.lead(at!, 0); indoors.settle(true, true); expect(open.indoors).toBe(true);
    for (const { id } of indoors.rooms) { rig.set(indoors.spotIn(id)!); indoors.settle(true, true); expect(open.indoors).toBe(true); expect(indoors.blocked(rig.pos), id).toBe(false); }
    expect(indoors.rooms.length).toBe(9);
  });
  it('can be another one on the way out: nothing round one changes, and the land outside is its own', () => {
    go(1, 6); rig.set(indoors.spotIn('ebou-dar-waygate')!); indoors.settle(true);
    const was = into(open.now!, rig.pos), high = rig.y * 6000 - open.now!.house.elevFt(), to = hung(B);
    open.next = to; land = 80; indoors.settle();
    expect(open.now).toBe(to); expect(open.indoors).toBe(true);
    const is = into(to, rig.pos); for (const k of [0, 1]) expect(is[k]).toBeCloseTo(was[k], 1); expect(rig.y * 6000 - to.house.elevFt()).toBeCloseTo(high, 1);
    expect(Math.cos(((rig.heading - heading(B)) * Math.PI) / 180)).toBeCloseTo(1, 4); // it looks straight out
    go(1, 9); expect(open.indoors).toBe(false); expect(rig.y * 6000).toBeLessThan(100); expect(Math.hypot(rig.pos[0] - B.pos[0], rig.pos[1] - B.pos[1]) * 6000).toBeLessThan(200);
  });
  it('waits for somebody who is on their way by a double tap', () => {
    go(1, 6); void rig.stepTo(before(A, -30)); rig.step(1 / 60, idle); indoors.settle(); expect(open.busy).toBe(true);
    for (let i = 0; i < 1200 && rig.travelling; i++) { rig.step(1 / 60, idle); indoors.settle(); } indoors.settle(); expect(open.busy).toBe(false); expect(open.indoors).toBe(true);
  });
  it('lets one out by pushing up, from anywhere', () => {
    go(1, 12); expect(open.indoors).toBe(true); for (let i = 0; i < 600 && !indoors.pressed; i++) { rig.step(1 / 60, { ...idle, climb: 1 }); indoors.settle(); } expect(indoors.pressed).toBe(true);
    const step = indoors.doorstep()!; rig.place(step.p, 0.00095, step.heading, 0); indoors.settle(true); expect(open.indoors).toBe(false);
  });
});
