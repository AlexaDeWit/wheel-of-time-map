import { expect, it } from 'vitest';
import { FEET_PER_MILE, type Region, type World } from '../../contracts';
import { BEASTS, type Beast } from '../../farmland/crops';
import { plotAt, plotsOf } from '../../farmland/plots';
import { fieldsOf, standingIn } from '../../farmland/standing';
import { living } from '../../kits/beasts/living';
import { beastOf } from '../../kits/beasts/list';
import { seeded } from '../settlements/random';
import { kept } from './fields';
import { gather, live } from './mind';

it('keeps the beasts of every field inside it, nearly all of those that the field has', () => {
  const regions = [{ id: 'two-rivers', rings: [[[-200, -200], [200, -200], [200, 200], [-200, 200]]] }] as unknown as Region[], f = fieldsOf({ meta: { xMin: -1000, xMax: 1000, yMin: -500, yMax: 500 }, regions } as unknown as World);
  const lives = new Map<string, ReturnType<typeof living>>();
  let want = 0, got = 0, moved = 0;
  for (const plot of plotsOf(3, 5)) {
    const all = standingIn(f, plot, 3, 5, () => true, false).filter((s) => (BEASTS as readonly string[]).includes(s.kind)).map((s) => ({ ...s, kind: s.kind as Beast, ft: 0 }));
    if (!all.length) continue;
    const { home, pos, seed } = kept(all), life = lives.get(home.beast) ?? living(beastOf(home.beast), ['graze', 'walk', 'lie'], home.bare), h = gather(home.many, { ...home, acts: life.acts, rng: seeded(seed) });
    lives.set(home.beast, life);
    want += all.length; got += h.animals.length;
    const from = h.animals.map((a) => [a.x, a.z]);
    for (let s = 0; s < 2400; s++) live(h, 0.1);
    h.animals.forEach((a, i) => { moved += +(Math.hypot(a.x - from[i][0], a.z - from[i][1]) > 3); expect(plotAt(pos[0] + a.x / FEET_PER_MILE, pos[1] - a.z / FEET_PER_MILE).plot.node).toBe(plot.node); });
  }
  expect(want).toBeGreaterThan(50);
  expect(got / want).toBeGreaterThan(0.9); expect(moved / got).toBeGreaterThan(0.5);
});
