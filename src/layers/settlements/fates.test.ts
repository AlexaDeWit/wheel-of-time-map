import { describe, expect, it } from 'vitest';
import { Biome, type Place, type XY } from '../../contracts';
import { Tilth } from '../../farmland/tilth';
import places from '../../../world/skeleton/places.json';
import { RAVAGED, ravagedAt, statusOf } from '../../story/towns';
import { at, type When } from '../../story/when';
import { folkOf } from '../townsfolk/who';
import { COUNTRY, countrySteps } from './country';
import { standing } from './dress';
import { planTown } from './plan';

const lay = (id: string, now: When) => planTown(places.find((p) => p.id === id) as unknown as Place, { roads: [0.3, 2, 4], blocked: () => false, now });
const wall = (id: string, now: When) => lay(id, now).parts.filter((p) => /^(curtain|rampart)$/.test(p.shape) && p.up === 0), long = (parts: ReturnType<typeof wall>) => parts.reduce((s, p) => s + p.w, 0);

it.each([['maradon', at('ToM', 24), at('ToM', 28), 130], ['caemlyn', at('ToM', 'epilogue'), at('AMoL', 1), 60]] as const)('opens one hole in the wall of %s, and nothing else about it', (id, before, after, feet) => {
  const whole = wall(id, before), blown = wall(id, after);
  expect(long(whole) - long(blown)).toBeCloseTo(feet, 0);
  expect(blown.length - whole.length).toBe(3);
  expect(lay(id, after).parts.filter((p) => p.shape === 'common:rubble').length).toBeGreaterThan(10);
});
it('spreads huts round Samara once the Prophet is there, and moves no house in the town', () => {
  const before = lay('samara', at('TFoH', 30)).homes, after = lay('samara', at('TFoH', 33)).homes, huts = after.filter((h) => h.house === 'samara-hut');
  expect(huts.length).toBeGreaterThan(300);
  expect(after.slice(0, before.length)).toEqual(before);
  for (const side of [0, 1, 2, 3]) expect(huts.filter((h) => Math.floor(((Math.atan2(h.z, h.x) + Math.PI) / Math.PI) * 1.999) === side).length).toBeGreaterThan(30);
});
it('changes the banner over the Fortress of the Light when the Seanchan take it', () => {
  const flags = (now?: When) => [...new Set(standing('fortress-of-the-light', now).flatMap((p) => /banner-(?:hung-)?(children|seanchan)/.exec(p.shape)?.[1] ?? []))];
  expect(flags()).toEqual(['children']);
  expect(flags(at('ACoS', 26))).not.toContain('children');
});
describe('country that an army has burned through', () => {
  const half = COUNTRY / 2 / 6000, steadsAt = ([x, y]: XY) => new Tilth({ west: -10_950, lap: 21_900, patches: [], lived: { places: [], lines: [], regions: [] } }, { level: () => 3 }).steadsIn(x - half, y - half, x + half, y + half).map((s) => ({ kind: s.kind, x: (s.x - x) * 6000, z: (y - s.y) * 6000, R: s.r * 6000, turn: s.turn }));
  const square = (pos: XY, now: When) => {
    const steps = countrySteps({ id: `country/${pos}`, name: '', type: 'country', culture: 'cairhienin', region: null, importance: 5, status: 'inhabited', pos } as unknown as Place,
      { roads: [], blocked: () => false, biome: () => Biome.Grassland, now }, { level: 3, once: true, lines: [], near: [], steads: steadsAt(pos) });
    for (;;) { const s = steps.next(); if (s.done) return s.value.homes; }
  };
  const beside = (line: XY): XY[] => [0, 1, 2, 3, 4, 5].map((i) => [line[0] + i * 7, line[1] + 2]);
  it.each([['farms-shaido', [640, -152], at('TFoH', 23), at('TFoH', 24)], ['farms-shienar', [560, 615], at('AMoL', 12), at('AMoL', 13)]] as [string, XY, When, When][])('burns most farms of %s, spares some, and moves none', (_, mid, before, after) => {
    const whole = beside(mid).flatMap((p) => square(p, before)), burned = beside(mid).flatMap((p) => square(p, after)), lost = burned.filter((h) => h.was).length / burned.length;
    expect(whole.length).toBeGreaterThan(60);
    expect(whole.some((h) => h.was)).toBe(false);
    expect(burned.map((h) => [h.x, h.z])).toEqual(whole.map((h) => [h.x, h.z]));
    expect(lost).toBeGreaterThan(0.4);
    expect(lost).toBeLessThan(0.97);
  });
  it('keeps to the way the army took', () => {
    expect(ravagedAt([640, -152], at('TFoH', 23))).toBeNull();
    expect(ravagedAt([640, -152], at('TFoH', 24))?.burnt).toBeCloseTo(0.65);
    expect(ravagedAt([0, 0], at('AMoL', 'epilogue'))).toBeNull();
    for (const { line, from, to } of RAVAGED) for (const [id, at] of [[line[0], from], [line[1], to]] as const) expect(places.find((p) => p.id === id)!.pos, id).toEqual(at);
  });
});
it('takes Natrin’s Barrow away, and leaves its ridge and its lake', () => {
  const now = at('TGS', 37), before = lay('natrins-barrow', at('TGS', 36)), after = lay('natrins-barrow', now), barrow = places.find((p) => p.id === 'natrins-barrow') as unknown as Place;
  expect(before.parts.length).toBeGreaterThan(20);
  expect(before.homes).toEqual([]);
  expect(after.parts).toEqual([]);
  expect([statusOf(barrow, at('TGS', 36)), statusOf(barrow, now)]).toEqual(['inhabited', 'destroyed']);
  expect(folkOf(barrow, now)).toBeUndefined();
});
