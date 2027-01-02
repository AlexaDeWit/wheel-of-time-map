import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import { beastOf } from '../../kits/beasts/list';
import { at, START } from '../../story/when';
import { abroad, BANDS, isOut, roaming, TROLLOCS } from './shadow';

const places = placesJson as unknown as { id: string; pos: [number, number] }[], all = abroad(), out = (now: number, dark = true) => all.filter((d) => isOut(d, now, dark));
it('knows each place and each creature, and all that it is to do', () => {
  for (const d of all) {
    expect(places.some((p) => p.id === d.at), d.at).toBe(true);
    const gaits = beastOf(d.home.beast).gaits.map((g) => g.id);
    for (const g of [...Object.keys({ ...d.home.habits, ...d.home.night }), ...(d.home.air ? ['fly'] : [])]) expect(gaits, `${d.home.beast} ${g}`).toContain(g);
    expect(d.until).toBeGreaterThanOrEqual(d.from);
  }
  expect(new Set(all.map((d) => d.seed)).size).toBe(all.length);
});
it('shows nobody before the story does, and lets most of them hide by day', () => {
  expect(out(START)).toHaveLength(0); expect(out(at('EotW', 4))).toHaveLength(0); expect(out(at('EotW', 7))).toHaveLength(0);
  expect(out(at('EotW', 5)).length).toBeGreaterThan(0); expect(out(at('EotW', 5), false)).toHaveLength(0);
  expect(out(at('EotW', 29)).every((d) => d.home.beast === 'raven')).toBe(true); expect(out(at('AMoL', 40))).toHaveLength(0);
});
it('makes each band three kinds strong, with a Fade to drive it', () => {
  for (const b of BANDS) { const mine = all.filter((d) => d.at === b.at && d.from === b.from && !d.home.air); expect(mine.filter((d) => d.home.beast === 'myrddraal')).toHaveLength(b.off.length); for (let i = 0; i < mine.length; i += 4) expect(new Set(mine.slice(i, i + 3).map((d) => d.home.beast)).size).toBe(3); }
});
it('lets bands roam in the Blight at any time, and in the Two Rivers only while they burn farms there', () => {
  expect(roaming([0, 900], true, 0, START, false)).toBeGreaterThan(0);
  const home = [-1230, -600] as const, seen = (now: number, dark = true) => roaming(home, false, 0.7, now, dark);
  expect(seen(at('TSR', 28))).toBe(0); expect(seen(at('TSR', 35))).toBeGreaterThan(seen(at('TSR', 35), false)); expect(seen(at('TSR', 57))).toBe(0);
  expect(roaming([-900, -600], false, 0.7, at('TSR', 35), true)).toBe(0); expect(TROLLOCS).toHaveLength(6);
});
