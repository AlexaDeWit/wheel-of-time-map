import { describe, expect, it } from 'vitest';
import { FEET_PER_MILE } from '../../contracts';
import { Course } from '../water/course';
import { Ferry, OFF, Passage } from './ferries';
import { SORTS, type Stand } from './rounds';
import type { Pose } from './trips';

const flat = { elevFt: () => 0 }, LAP = 21900, a = {} as Stand, b = {} as Stand, pose = {} as Pose;
const road = new Course({ id: 'r', name: 'r', type: 'road', importance: 1, confidence: 'high', points: [[0, 0, 0, 0.008], [6, 1, 0, 0.008], [10, -2, 0, 0.008], [30, 0, 0, 0.008]] }, LAP, flat);
const river = new Course({ id: 'w', name: 'w', type: 'river', importance: 1, confidence: 'high', points: [[6, 20, 9, 0.4], [6, -20, 0, 0.4]] }, LAP, flat), m = road.place(6.1);
const ferry = new Ferry({ x: m.x, y: m.y, dx: -m.ny, dy: m.nx, span: 0.4, road, along: 6.1, river, downstream: 20 }, 0.3, LAP, flat);

describe.each([[[20, 0.6]], [[20, 5]], [[1, 0.5]]] as const)('the way over a ferry with %j miles of road', (room) => {
  const way = new Passage(ferry, room, [5.4, 6.8]), { period } = ferry.boat, all = period * way.slots;
  it('has no jump, and nobody goes faster than a horse at its pace', () => {
    for (const aside of [-1.8, 1.8]) for (let t = 0; t < all + 100; t += 5) {
      const p = way.at(way.gone(0, t), aside, a), q = way.at(way.gone(0, t + 5), aside, b), ft = Math.hypot(q.x - p.x, q.y - p.y) * FEET_PER_MILE;
      if (ft > ((SORTS.riders.mph * 5) / 3600) * FEET_PER_MILE * 1.2) throw new Error(`${ft} ft in 5 seconds at ${t} of ${all}`);
    }
  });
  it('is on the boat whenever it is over water', () => {
    let over = 0;
    for (let t = 0; t < all; t += 20) {
      const d = way.gone(0, t), p = way.at(d, 0, a);
      if (p.s < ferry.low + 1e-6 || p.s > ferry.high - 1e-6) continue;
      over++;
      const v = ferry.boat.pose(0, t, pose);
      expect(Math.hypot(v.x - p.x, v.y - p.y) * FEET_PER_MILE).toBeLessThan(1);
      expect(way.aboard(d)).toBe(1);
    }
    expect(over * 20).toBeGreaterThan(ferry.boat.sailing * 1.5);
  });
  it('gives each passage of the boat to one party, and brings them down to the ground', () => {
    for (let t = 0; t < all; t += 97) {
      const where = Array.from({ length: way.slots }, (_, i) => { const d = way.gone(i / way.slots, t); return { ...way.at(d, 0, a), on: way.aboard(d) }; });
      expect(where.filter((p) => p.on === 1 && Math.min(Math.abs(p.s - ferry.low), Math.abs(p.s - ferry.high)) * FEET_PER_MILE > OFF + 5 && p.s > ferry.low && p.s < ferry.high).length).toBeLessThanOrEqual(1);
      for (const p of where) if (p.s < ferry.low - 0.02 || p.s > ferry.high + 0.02) expect(p.on).toBe(0);
    }
  });
  it('stays within its room', () => { expect(way.to - ferry.high).toBeLessThanOrEqual(Math.max(room[0], 0.5)); expect(way.from).toBeGreaterThan(ferry.low - Math.max(room[1], 0.5)); });
});
