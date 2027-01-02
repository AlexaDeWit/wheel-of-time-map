import { describe, expect, it } from 'vitest';
import harbours from '../../../world/harbours.json';
import { bridgesOfIsle } from '../../core/isles';
import { LEFT_OUT } from './addresses';
import { worksOf } from './port';
import { WORKS } from './works';
import { at } from '../../story/when';

const wanted = Object.values(harbours as unknown as Record<string, { works?: Record<string, number>; ashore?: Record<string, unknown> }>).flatMap((p) => Object.keys({ ...p.works, ...p.ashore }));
describe('the docks and yards of the kits', () => {
  it('each belong to one harbour, and to no town', () => {
    expect([...wanted, ...new Set(bridgesOfIsle('far-madding').map((b) => b.id))].sort()).toEqual(Object.keys(WORKS).sort());
    expect([...LEFT_OUT['is laid out with the harbour: see works.ts']].sort()).toEqual(Object.keys(WORKS).sort());
  });
  it.each(Object.entries(WORKS))('%s stands on the water as one, within the room that is kept for it', (id, { half, back, front, out, ferry }) => {
    const parts = worksOf(ferry === undefined ? [id, 0, 0, 0] : [id, 0, 0, 0, 700]), far = (k: 'x' | 'z') => [Math.min(...parts.map((p) => p[k])), Math.max(...parts.map((p) => p[k]))];
    expect(parts.length).toBeGreaterThan(20);
    expect(new Set(parts.map((p) => p.foot)).size).toBe(1);
    expect(parts.filter((p) => p.w * p.d > 20_000 && p.h < 1 && p.mat.startsWith('metal'))).toEqual([]); // the gallery's own sea
    const [along, over] = (out ? ['z', 'x'] : ['x', 'z']) as ('x' | 'z')[], ropes = ferry === undefined ? 0 : 700;
    expect(Math.max(...far(along).map(Math.abs))).toBeLessThanOrEqual(half);
    expect(far(over)[0]).toBeGreaterThanOrEqual(back);
    expect(far(over)[1]).toBeLessThanOrEqual(front + ropes);
  });
  it('show the ships of the Seanchan at Falme only while they hold it', () => {
    const ships = (now?: Parameters<typeof worksOf>[1]) => worksOf(['falme-docks', 0, 0, 0], now).filter((p) => p.shape.includes('greatship')).length;
    expect(ships()).toBe(0);
    expect(ships(at('TGH', 40))).toBeGreaterThan(0);
  });
});
