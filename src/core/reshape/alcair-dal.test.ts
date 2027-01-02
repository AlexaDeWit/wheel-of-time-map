import { expect, it } from 'vitest';
import { Biome } from '../../contracts';
import { alcairDal, bowlFt, FLOOR, GAP, GORGE, HEIGHTS, HOLLOW, LIP_FT } from './alcair-dal';

const ring = (r: number, n = 72) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return bowlFt(r * Math.sin(a), r * Math.cos(a)).ft; });

it('is a bowl with a level floor and one way in', () => {
  for (const r of [0, 80, FLOOR - 1]) for (const ft of ring(r)) expect(ft).toBe(0);
  const low = ring(480, 360).map((ft, i) => [ft, i] as const).filter(([ft]) => ft < LIP_FT * 0.6);
  expect(low.length).toBeGreaterThan(4); expect(low.length).toBeLessThan(60);
  for (const [, i] of low) expect(Math.min(i, 360 - i)).toBeLessThan(30); // all toward the gorge, in the south
});
it('can be ridden into: no step is steeper than a horse climbs, and the walls of the gorge go up beside it', () => {
  for (let i = 1; i < GORGE.length; i++) {
    const [ax, az] = GORGE[i - 1], [bx, bz] = GORGE[i], long = Math.hypot(bx - ax, bz - az), ft = (t: number, side = 0) => bowlFt(ax + (bx - ax) * t + (side * (bz - az)) / long, az + (bz - az) * t - (side * (bx - ax)) / long).ft;
    for (let t = 0.1; t <= 1; t += 0.1) expect(Math.abs(ft(t) - ft(t - 0.1)) / (long * 0.1)).toBeLessThan(0.12);
    if (i > 2 && bz < GAP[1]) for (const side of [-130, 130]) expect(ft(0.5, side) - ft(0.5), `${i} ${side}`).toBeGreaterThan(90);
  }
});
it('has five heights above the hollow where the tents of the fair are', () => {
  const fair = bowlFt(HOLLOW.x, HOLLOW.z).ft;
  for (const h of HEIGHTS) expect(bowlFt(h.x, h.z).ft - fair).toBeGreaterThan(70);
});
it('leaves the land farther off alone', () => {
  const ask = (x: number, z: number) => { const out = { ft: 700, biome: -1 }; alcairDal.shape(x, z, 'as-drawn', 1000, out); return out; };
  expect(ask(0, 0)).toEqual({ ft: 1000, biome: Biome.Desert });
  for (let a = 0; a < 6.28; a += 0.2) expect(ask(alcairDal.reach * Math.cos(a), alcairDal.reach * Math.sin(a))).toEqual({ ft: 700, biome: -1 });
});
