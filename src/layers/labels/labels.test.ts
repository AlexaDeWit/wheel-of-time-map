import { describe, expect, it } from 'vitest';
import { choose, footReach, rankOf, reachMiles, readable, spotsAlong } from './choose';
import { readFileSync } from 'node:fs';
import { at, START } from '../../story/when';
import { CLOSE, isHere } from './close';

const c = (item: string, x: number, y: number, rank: number, group?: string) => ({ item, x, y, w: 80, h: 16, rank, group });
const picked = (...a: Parameters<typeof choose<string>>) => choose(...a).map((k) => k.item);

describe('names on the map', () => {
  it('drops the less important of two that overlap', () => expect(picked([c('town', 10, 0, 3), c('city', 0, 0, 1), c('far', 300, 0, 4)], 9)).toEqual(['city', 'far']));
  it('names a river once', () => expect(picked([c('a', 0, 0, 2, 'erinin'), c('b', 300, 0, 1, 'erinin')], 9)).toEqual(['b']));
  it('keeps to the limit', () => expect(picked([c('a', 0, 0, 1), c('b', 300, 0, 2)], 1)).toEqual(['a']));
  it('shows small places only from close by', () => {
    expect(reachMiles(5, 1800)).toBeLessThan(100);
    expect(reachMiles(1, 1800)).toBeGreaterThan(5000);
  });
  it('names only what is close from a street', () => expect([footReach(0.001), footReach(1)]).toEqual([3, Infinity]));
  it('names things only within places that exist, and only from near by', () => {
    const ids = new Set(JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')).map((p: { id: string }) => p.id));
    for (const [id, all] of Object.entries(CLOSE)) { expect(ids).toContain(id); for (const c of all) expect(c.reach, c.name).toBeLessThan(0.5 * 6000); }
  });
  it('names a thing only while it is there', () => {
    const at2 = (now: number) => CLOSE['emonds-field'].filter((c) => isHere(c, now)).map((c) => c.name);
    expect(at2(START)).toContain('The Spring Pole'); expect(at2(START)).not.toContain('The Archers');
    expect(at2(at('WH', 26))).toContain('The Archers'); expect(at2(at('WH', 26))).not.toContain('The Spring Pole');
  });
  it('lets a village underneath beat a distant town', () => expect(rankOf(4, 3, 2)).toBeLessThan(rankOf(3, 100, 2)));
  it('never turns text upside down', () => expect([readable(170), readable(-100), readable(45), readable(270)]).toEqual([-10, 80, 45, 90]));
  it('spreads river names clear of the ends', () => {
    const pts = Array.from({ length: 101 }, (_, i) => [i * 2, 0]);
    expect(spotsAlong(pts, 100)).toEqual([25, 75]);
    expect(spotsAlong([[0, 0], [1, 0]], 100)).toHaveLength(1);
  });
});
