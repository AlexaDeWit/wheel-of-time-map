import { describe, expect, it } from 'vitest';
import { FEET_PER_MILE } from '../../contracts';
import { Course } from '../water/course';
import { SWING, type Skirt } from './rounds';
import { PACES, Timetable, type Spot, type Trip } from './timetable';
import { atOnce } from './track';

const road = new Course({ id: 'r', name: 'r', type: 'road', importance: 1, confidence: 'high', points: [[0, 0, 0, 0.008], [6, 1, 0, 0.008], [10, -2, 0, 0.008], [30, 0, 0, 0.008]] }, 21900, { elevFt: () => 0 });
const a = {} as Spot, b = {} as Spot;
describe.each([
  ['near', 1, { gate: 2, way: 1, room: 11, daily: [900, 700, 500, 300, 100] }], ['near', 1, { gate: 20, way: -1, room: 4, daily: [90, 70, 50, 30] }],
  ['carts', 20, { gate: 2, way: 1, room: 11, daily: [120, 100, 80, 60] }], ['far', 3, { gate: 3, way: 1, room: 20, daily: [200] }],
] as const)('%s', (sort, long, where) => {
  const t = atOnce(new Timetable({ road, pace: PACES[sort], skirts: [{ s: 5, busy: (time: number) => +!Number.isNaN(time) } as unknown as Skirt], seed: 0.37, ...where }).fill()), all: Trip[] = [], gap = sort === 'carts' ? 14 : 2.6;
  const now = (time: number) => { all.length = 0; t.visit(time, -1, 99, 0, (p) => all.push({ ...p })); return all; };
  it('has as many on the road as it should, each once', () => {
    for (const time of [1.8e9, 1.8e9 + 777]) { const ids = now(time).map((p) => `${p.slot} ${p.turn}`); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBe(t.count); }
    const day = where.daily.reduce((n: number, v) => n + v, 0), slots = (day * t.tick * t.slots) / 43_200;
    expect(t.count).toBeGreaterThan(slots * 0.7);
  });
  it('has no jump, and nobody hurries', () => {
    for (const p of now(1.8e9).slice(0, 60)) { // through a whole turn each
      const { mph } = PACES[sort], step = 2;
      for (let d = 0; d < 9000; d += step) { t.at({ ...p, age: p.age + d }, 0, 0, a); t.at({ ...p, age: p.age + d + step }, 0, 0, b); const ft = Math.hypot(a.x - b.x, a.y - b.y) * FEET_PER_MILE; if (ft > ((mph * FEET_PER_MILE * step) / 3600) * 1.35 + 0.1) throw new Error(`${ft} ft at age ${p.age + d}, ${a.s}`); }
    }
  });
  it('sees in a stretch just those who are there', () => {
    for (const [lo, hi] of [[2.5, 3.2], [6, 9], [17, 19.9]]) {
      const inside = new Set(now(1.8e9).filter((p) => { const { s } = t.at(p, 0, 0, a); return s > lo && s < hi; }).map((p) => `${p.slot} ${p.turn}`)), seen = new Set<string>();
      t.visit(1.8e9, lo, hi, 0, (p) => seen.add(`${p.slot} ${p.turn}`));
      for (const id of inside) expect(seen.has(id), id).toBe(true);
      expect(seen.size).toBeLessThan(inside.size * 1.6 + 30);
    }
  });
  it('keeps them apart', () => {
    let least = Infinity;
    for (let time = 1.8e9; time < 1.8e9 + 4000; time += 97) {
      const at = now(time).flatMap((p) => [0, long].map((behind) => ({ ...t.at(p, behind, 0, {} as Spot), id: p.slot + p.turn * 1e5 }))).sort((p, q) => p.s - q.s);
      at.forEach((p, i) => { for (let j = i + 1; j < at.length && (at[j].s - p.s) * FEET_PER_MILE < gap; j++) if (at[j].id !== p.id) least = Math.min(least, Math.hypot(p.x - at[j].x, p.y - at[j].y) * FEET_PER_MILE); });
    }
    expect(least).toBeGreaterThan(sort === 'carts' ? 5.3 : 2.3);
  });
  it('keeps on the road when nobody needs the room, and rests beside it', () => {
    for (const half of [15, 24, 30]) {
      const narrow = new Course({ id: 'r', name: 'r', type: 'road', importance: 1, confidence: 'high', points: [[0, 0, 0, (2 * half) / FEET_PER_MILE], [30, 0, 0, (2 * half) / FEET_PER_MILE]] }, 21900, { elevFt: () => 0 }), on = atOnce(new Timetable({ road: narrow, pace: PACES[sort], skirts: [], seed: 0.37, ...where }).fill());
      on.visit(1.8e9, -1, 99, 0, (p) => {
        on.at(p, 0, 0, a, { time: 0, by: 0, rate: 0 });
        const off = Math.abs(a.y) * FEET_PER_MILE;
        // While they cross over to where they rest, they leave it.
        if (a.leg !== 'rest' && Math.abs(a.dx) > 0.999 && Math.abs(a.s - where.gate) < where.room - 0.05) { on.at({ ...p, age: p.age - 60 }, 0, 0, b, { time: 0, by: 0, rate: 0 }); if (b.leg === a.leg) expect(off).toBeLessThan(half - 1); }
      });
    }
  });
  it('swings out round a field while trains turn there', () => {
    for (const p of now(1.8e9)) { t.at(p, 0, 0, a, { time: 0, by: 1, rate: 0 }); if (Math.abs(a.s - 5) < SWING.flat) { const m = road.place(a.s); expect(Math.hypot(a.x - m.x, a.y - m.y) * FEET_PER_MILE).toBeGreaterThan(64); } }
  });
});
