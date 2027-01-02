import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { LIFT } from '../../kits/yards/hall';
import { TRADES } from '../../kits/yards/work';
import { closeUp } from './close';
import { inRing } from './grown';
import { planTown, type Home, type Part, type Town } from './plan';

const place = (id: string, type: string, culture: string, more: Partial<Place> = {}) => ({ id, name: id, type, culture, region: null, pos: [0, 0], importance: 2, status: 'inhabited', ...more }) as unknown as Place;
const near = (town: Town, h: Home): Part[] => { const steps = closeUp(town, [h], () => false, { x0: h.x - 1, x1: h.x + 1, z0: h.z - 1, z1: h.z + 1 }); for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const dry = { roads: [0.3, 2, 4], blocked: () => false };
const count = (homes: ReturnType<typeof planTown>['homes']) => { const n: Record<string, number> = {}; for (const h of homes) if (h.trade) n[h.trade] = (n[h.trade] ?? 0) + 1; return n; };
const far = (homes: ReturnType<typeof planTown>['homes'], trade: string) => { const own = homes.filter((h) => h.trade === trade); return own.reduce((s, h) => s + Math.hypot(h.x, h.z), 0) / own.length; };

describe('trades', () => {
  const town = planTown(place('some-andor', 'town', 'andoran'), dry), at = count(town.homes);
  it('gives a town one of each at least, and not one in every house', () => {
    expect(Object.keys(at).sort()).toEqual([...TRADES].sort());
    const all = Object.values(at).reduce((a, b) => a + b, 0), houses = town.homes.reduce((n, h) => n + h.count, 0);
    expect(all / houses).toBeGreaterThan(0.02); expect(all / houses).toBeLessThan(0.08);
  });
  it('keeps the kilns and the tan pits out at the edge, and bread nearer to hand', () => {
    expect(far(town.homes, 'potter')).toBeGreaterThan(far(town.homes, 'baker')); expect(far(town.homes, 'tanner')).toBeGreaterThan(town.radius * 0.5);
  });
  it('puts the guild hall nearer the market than the watch, which looks after the gates', () => { expect(far(town.homes, 'guild')).toBeLessThan(far(town.homes, 'watch')); });
  it('sends tanners to the water', () => {
    const wet = planTown(place('some-andor', 'town', 'andoran'), { ...dry, blocked: (x: number) => x > 900 });
    const own = wet.homes.filter((h) => h.trade === 'tanner');
    expect(own.length).toBeGreaterThan(0); for (const h of own) expect(h.x).toBeGreaterThan(300);
  });
  it('puts the scales by the market, and stores where carts come in', () => {
    const scales = town.homes.filter((h) => h.trade === 'weigher');
    expect(scales.length).toBe(1); expect(Math.hypot(scales[0].x, scales[0].z)).toBeLessThan(town.radius * 0.45);
    const shapes = new Set(town.homes.filter((h) => h.trade === 'storer').flatMap((h) => near(town, h)).map((p) => p.shape));
    expect(shapes.has('yards:sign-sheaf')).toBe(true); expect(shapes.has('yards:granary')).toBe(true); expect(shapes.has('yards:hoist')).toBe(true);
  });
  it('leaves a village its smith and no tannery, and a ruin nobody', () => {
    const village = count(planTown(place('watch-hill', 'village', 'two-rivers'), dry).homes);
    expect(village.smith).toBeGreaterThan(0); expect(village.tanner).toBeUndefined();
    expect(count(planTown(place('some-ruin', 'ruin', 'andoran', { status: 'ruined' }), dry).homes)).toEqual({});
  });
  it('puts a hall up in the market of a town, off its roads, and none in a village or in Far Madding', () => {
    const halls = town.homes.filter((h) => h.hall), ring = town.markets![0].ring;
    expect(halls.length).toBe(1);
    const [h] = halls, c = Math.cos(h.turn), s = Math.sin(h.turn);
    for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) expect(inRing(ring, h.x + u * h.w * c - v * h.d * s, h.z + u * h.w * s + v * h.d * c)).toBe(true);
    const parts = near(town, h);
    expect(parts.some((p) => p.shape === 'yards:bell')).toBe(true);
    const room = parts.find((p) => p.shape === 'common:box' && p.far?.h === h.h)!;
    expect([room.up, room.up + room.h]).toEqual([LIFT, expect.closeTo(h.h, 5)]); // it eases out of the whole block that stood there
    expect(planTown(place('watch-hill', 'village', 'two-rivers'), dry).homes.some((x) => x.hall)).toBe(false);
    expect(planTown(place('far-madding', 'city', 'far-madding'), dry).homes.some((x) => x.hall)).toBe(false);
  });
  it('shows a smith by the sign and by the forge behind', () => {
    const h = town.homes.find((x) => x.trade === 'smith')!, shapes = new Set(near(town, h).map((p) => p.shape));
    expect(shapes.has('yards:forge')).toBe(true); expect(shapes.has('yards:sign-shoe')).toBe(true);
  });
  it('leaves an empty town its walls and fences, and no washing', () => {
    const gone = planTown(place('some-empty-town', 'town', 'cairhienin', { status: 'abandoned' }), dry);
    expect(count(gone.homes)).toEqual({});
    const left = new Set(gone.homes.slice(0, 120).flatMap((h) => near(gone, h)).map((p) => p.shape).filter((s) => s.startsWith('yards:')));
    expect([...left].filter((s) => !/boards|wattle/.test(s))).toEqual([]);
  });
  it.each([['lugard', 'murandian'], ['fal-moran', 'shienaran'], ['jeramel', 'amadician'], ['hinderstap', 'murandian'], ['tear-city', 'tairen']] as const)('keeps the hall of %s out of its great buildings', (id, culture) => {
    for (const roads of [[0.3, 2, 4], [1, 3.5, 5], [0, 1.6, 3.1, 4.7]]) {
      const t = planTown(place(id, id === 'hinderstap' || id === 'jeramel' ? 'town' : 'city', culture, { importance: 3 }), { roads, blocked: () => false }), h = t.homes.find((x) => x.hall);
      if (!h) continue;
      expect(h.house).not.toMatch(/stable/); expect(h.h).toBeLessThan(25);
      for (const p of t.named ?? []) { const c = Math.cos(p.turn), s = Math.sin(p.turn), u = h.x - p.x, v = h.z - p.z; expect(Math.abs(u * c + v * s) < p.w / 2 + 14 && Math.abs(v * c - u * s) < p.d / 2 + 14, p.id).toBe(false); }
    }
  });
  it('gives a whole town of the finest quarter its trades too, and a fort only those that it needs', () => {
    expect(Object.keys(count(planTown(place('amador', 'city', 'amadician'), dry).homes)).length).toBe(TRADES.length);
    expect(Object.keys(count(planTown(place('fal-dara', 'fortress', 'shienaran'), dry).homes)).sort()).toEqual(['baker', 'smith', 'stable']);
  });
});
