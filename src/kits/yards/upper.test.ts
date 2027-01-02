import { describe, expect, it } from 'vitest';
import { common } from '../common';
import type { CultureKit, Form, Placed } from '../format';
import { allKits, kitOf } from '../found';
import { plotFor, raiseHouse } from '../plots';
import { lighter, topped } from './upper';

const form = (shape: string): Form | undefined => { const [kit, name] = shape.split(':'); return (kit === 'common' ? common : kitOf(kit)?.parts)?.[name]; };

it('puts only lighter stuff on top', () => {
  expect(lighter('stone|19', ['stone', 'wall|11', 'whitestone', 'wood'])).toEqual(['wall|11', 'whitestone', 'wood']);
  expect(lighter('wall|11', ['stone', 'wall|12', 'whitestone'])).toEqual(['whitestone']);
  expect(lighter('whitestone', ['stone', 'wall|11', 'wood'])).toEqual([]);
  expect(lighter('roof|6', ['roof|12'])).toEqual([]);
});
const mixed = (k: CultureKit) => k.houses.filter((h) => Math.max(...h.storeys) > 1 && h.bodies.some((m) => lighter(m, h.bodies).length));
describe.each(allKits.filter((k) => mixed(k).length).map((k) => [k.id, k] as const))('%s', (_, kit) => {
  it.each(mixed(kit).map((h) => [h.id, h] as const))('changes %s at one height, and nothing else about it', (_, house) => {
    for (let seed = 1; seed < 5; seed++) for (const storeys of new Set(house.storeys)) for (let floor = Math.max(1, storeys - 2); floor < storeys; floor++) for (const body of new Set(house.bodies)) for (const mat of new Set(lighter(body, house.bodies))) for (const place of ['middle', 'left'] as const) {
      const like = plotFor(house, seed, place), plot = { ...like, body, storeys, h: (like.h * storeys) / like.storeys }, was = raiseHouse(kit, house, plot, seed), is = topped(was, plot, { mat, floor }, 0.9, form);
      if (is === was) continue;
      const [low, high] = is.filter((p) => p.as === 'walls'), line = (plot.h * floor) / storeys;
      expect([low.mat, high.mat, low.up]).toEqual([body, mat, 0]); expect(low.h).toBeCloseTo(line); expect(high.up).toBeCloseTo(line); expect(line + high.h).toBeCloseTo(plot.h);
      expect(is.length).toBeLessThan(111);
      // At a floor, and never through a window or a door.
      for (const p of is) if (/window|casement|sash|shutter|door|surround/.test(p.shape)) expect(p.up > line - 0.51 || p.up + p.h < line + 0.51, `${p.shape} ${p.up} to ${p.up + p.h}, line ${line}`).toBe(true);
      const faced = (m: string) => is.filter((p) => !p.as && p.mat === m && p.d < 0.9 && /:(brick|ashlar|fieldstone|boards|planks|log-wall)(-high)?$/.test(p.shape)), area = (list: readonly Placed[]) => list.reduce((n, p) => n + p.w * p.h, 0);
      for (const p of faced(body)) expect(p.up + p.h).toBeLessThan(line + 0.06);
      for (const p of faced(mat)) expect(p.up).toBeGreaterThan(line - 0.06);
      // As much of the walls has a face as before, unless it is plaster now, and nothing is stretched out of shape.
      const before = was.filter((p) => !p.as && p.mat === body && p.d < 0.6 && /:(brick|ashlar|fieldstone)(-high)?$/.test(p.shape));
      if (mat !== 'whitestone') expect(area(faced(body)) + area(faced(mat))).toBeCloseTo(area(before), 0);
      for (const p of is) if (!was.includes(p) && !p.as) { const { size, stretch = 1.35 } = form(p.shape)!; [p.w, p.h].forEach((v, k) => expect(Math.max(v / size[k], size[k] / v), p.shape).toBeLessThan(typeof stretch === 'number' ? stretch + 0.01 : stretch[k] + 0.01)); }
      // Windows, doors, chimneys and roofs are as they were.
      expect(was.filter((p) => p.mat !== body).every((p) => is.includes(p))).toBe(true);
    }
  });
});
