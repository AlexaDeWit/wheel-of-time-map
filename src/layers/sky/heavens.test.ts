import { expect, it } from 'vitest';
import table from '../../../world/skeleton/globe.json';
import meta from '../../../world/skeleton/meta.json';
import type { XY } from '../../contracts';
import { Globe, type Dir } from '../../core/globe';
import { heavens, moonAge, OPENING, SkyClock } from './heavens';

const g = new Globe(meta as any, table), dot = (a: Dir, b: Dir) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a: Dir, b: Dir) => Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
const WESTLANDS: XY[] = [[0, 0], [-2000, -600], [300, -1900], [-1400, -1700], [300, 500]];
const high = (p: XY, hour: number) => Math.asin(dot(heavens(g, (hour + 12) / 24, 0).wheel.to, g.footing(p).n));

const daysAt = (seconds: number) => { const c = new SkyClock(); c.step(seconds); return c.days; };

it('turns smoothly and only forward, slowest by day', () => {
  let most = 0, least = 1;
  for (let t = 0; t < 4000; t++) {
    const a = heavens(g, daysAt(t), 3), b = heavens(g, daysAt(t + 1), 3), step = daysAt(t + 1) - daysAt(t);
    most = Math.max(most, step); least = Math.min(least, step);
    expect(angle(a.wheel.to, b.wheel.to), `${t} s`).toBeLessThan(0.008);
    for (const h of [a.wheel, a.moon]) for (const [u, v] of [[h.to, h.up], [h.to, h.right], [h.up, h.right]]) expect(dot(u, v)).toBeCloseTo(0);
  }
  expect(least).toBeGreaterThan(0);
  expect(most / least).toBeGreaterThan(3);
  expect((daysAt(0) % 1) * 24).toBeCloseTo(12 + OPENING);
});
it('goes smoothly to an hour that is chosen, stays there, and goes on from it', () => {
  const c = new SkyClock();
  c.hold(15);
  for (let i = 0, last = c.days; i < 240; i++, last = c.days) { c.step(1 / 60); expect(c.days - last).toBeLessThan(0.06); }
  expect(c.hour).toBeCloseTo(15);
  const there = c.days;
  c.step(100);
  expect(c.days).toBeCloseTo(there);
  c.release();
  expect(c.held).toBe(false);
  c.step(1 / 60);
  expect(c.days - there).toBeGreaterThan(0);
  expect(c.days - there).toBeLessThan(0.0001);
});
it('has the Wheel rise in the east, stand in the south at noon and set in the west, all over the Westlands', () => {
  for (const p of WESTLANDS) {
    const f = g.footing(p), bearing = (hour: number) => { const { to } = heavens(g, (hour + 12) / 24, 0).wheel; return [dot(to, f.east), dot(to, f.north)]; };
    expect(high(p, 12), `${p}`).toBeGreaterThan(0.3);
    expect(high(p, 0), `${p}`).toBeLessThan(-0.5);
    expect(bearing(8)[0], `${p}`).toBeGreaterThan(0.5);
    expect(bearing(12)[1], `${p}`).toBeLessThan(-0.4);
    expect(bearing(16)[0], `${p}`).toBeLessThan(-0.5);
  }
});
it('opens with the Wheel beside the world as seen from orbit', () => {
  const edge = Math.PI / 2 + Math.acos(g.radius / (g.radius + 11_500)), off = edge - angle(heavens(g, daysAt(0), 0).wheel.to, g.at(-500, -1100));
  expect(off).toBeGreaterThan(-0.05);
  expect(off).toBeLessThan(0.2);
});
it('has the moon beside the Wheel when new and across from it when full, never before it', () => {
  for (let age = 0; age < 30; age += 0.25) expect(angle(heavens(g, 0, age).wheel.to, heavens(g, 0, age).moon.to)).toBeGreaterThan(0.33);
  const full = heavens(g, 0, 29.53 / 2);
  expect(full.face[0]).toBeCloseTo(-1, 3);
  expect(angle(full.wheel.to, full.moon.to)).toBeGreaterThan(2.9);
  const waxing = heavens(g, 0, 7.4), { wheel, moon, face } = waxing; // the light side looks towards the Wheel
  expect(face[1] * dot(moon.right, wheel.to)).toBeGreaterThan(0.9);
  const waning = heavens(g, 0, 22.1);
  expect(waning.face[1] * dot(waning.moon.right, waning.wheel.to)).toBeGreaterThan(0.9);
});
it('knows the real moon', () => {
  expect(Math.abs(moonAge(Date.UTC(2024, 3, 8, 18, 21)) - 29.53 * Math.round(moonAge(Date.UTC(2024, 3, 8, 18, 21)) / 29.53))).toBeLessThan(0.7); // the eclipse of 8 April 2024
});
