import { expect, it } from 'vitest';
import table from '../../../world/skeleton/globe.json';
import meta from '../../../world/skeleton/meta.json';
import type { XY } from '../../contracts';
import { Globe, type Dir } from '../../core/globe';
import { heavens } from './heavens';

const g = new Globe(meta as any, table), dot = (a: Dir, b: Dir) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a: Dir, b: Dir) => Math.acos(Math.min(1, Math.max(-1, dot(a, b))));

it('turns little by little as one climbs', () => {
  for (let y = 0.001; y < 12_500; y *= 1.01) {
    const a = heavens(g, y, -0.5), b = heavens(g, y * 1.01, -0.5);
    expect(angle(a.to, b.to), `${y} miles up`).toBeLessThan(0.02);
    for (const [u, v] of [[a.to, a.up], [a.to, a.right], [a.up, a.right]]) expect(dot(u, v)).toBeCloseTo(0);
  }
});
it('has the Wheel where the light comes from all over the Westlands, and at the edge of the world from orbit', () => {
  const { to } = heavens(g, 0, -0.5);
  for (const p of [[0, 0], [-2000, -600], [300, -1900], [-1400, -1700], [300, 500]] as XY[]) {
    const f = g.footing(p), high = Math.asin(dot(to, f.n));
    expect(high, `${p}`).toBeGreaterThan(0.05);
    expect(high, `${p}`).toBeLessThan(0.8);
    expect(Math.abs(Math.atan2(dot(to, f.east), dot(to, f.north)) + 0.5), `${p}`).toBeLessThan(0.7);
  }
  const edge = Math.PI / 2 + Math.acos(g.radius / (g.radius + 11_500));
  expect(edge - angle(heavens(g, 11_500, -0.5).to, g.at(-500, -750))).toBeCloseTo(0.07);
});
