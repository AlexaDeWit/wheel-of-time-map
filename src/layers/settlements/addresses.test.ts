import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { addressed, ADDRESS, APART, GATES, gatesOf, LEFT_OUT } from './addresses';
import { Use } from './basics';
import { inCraft } from './black-tower-ground';
import { at } from '../../story/when';
import { onStreet } from '../../landmarks/white-tower/plan';
import { built } from './tar-valon';
import { planTown, type Plot, type Setting, type Town } from './plan';

const buildings = allKits.filter((k) => !APART.includes(k.id)).flatMap((k) => k.buildings), ids = new Set(buildings.map((b) => b.id));
const place = (id: string, culture: string, type: Place['type'], importance = 1): Place => ({ id, name: id, type, culture, importance, status: 'inhabited', region: null, pos: [0, 0] }) as unknown as Place;
const wet: Setting = { roads: [0.4, 2.5, 4.4], blocked: (_, z) => z > 11_000, shore: { angle: Math.PI / 2, distance: 11_000 } };
const open: Setting = { roads: [0.4, 2.5], blocked: () => false };
const within = (p: Plot, x: number, z: number, less = 0) => {
  const c = Math.cos(p.turn), s = Math.sin(p.turn);
  return Math.abs((x - p.x) * c + (z - p.z) * s) < p.w / 2 - less && Math.abs((z - p.z) * c - (x - p.x) * s) < p.d / 2 - less;
};

const gateIds = Object.values(GATES).flatMap((g) => [...g.outer ?? [], ...g.inner ?? []]).map((g) => g.id);

describe('the addresses of named buildings', () => {
  it('name buildings that the kits have', () => {
    const left = Object.values(LEFT_OUT).flat();
    expect([...Object.keys(ADDRESS), ...left].filter((id) => !ids.has(id))).toEqual([]);
    expect(left.filter((id) => ADDRESS[id])).toEqual([]);
    expect(Object.values(ADDRESS).flatMap((a) => (a.by && a.by !== 'water' && a.by !== 'market' && !ids.has(a.by) ? [a.by] : []))).toEqual([]);
  });
  it('put a building after the one that it stands beside', () => {
    const order = addressed({ id: 'chachin' }).map((a) => a.id);
    expect(order.indexOf('ruffled-goose')).toBeLessThan(order.indexOf('blind-pig'));
    expect(order.indexOf('blind-pig')).toBeLessThan(order.indexOf('silver-penny'));
  });
});

describe.each([['cairhien-city', 'cairhienin', 'city', open], ['tear-city', 'tairen', 'city', wet], ['ebou-dar', 'altaran', 'city', wet], ['chachin', 'kandori', 'city', open], ['fal-dara', 'shienaran', 'fortress', open], ['samara', 'ghealdanin', 'town', open], ['sienda', 'amadician', 'village', open], ['watch-hill', 'two-rivers', 'village', open], ['tar-valon', 'tar-valon', 'city', open]] as const)('%s', (id, culture, type, set) => {
  const town = planTown(place(id, culture, type), set), plots = town.named!.filter((p) => !gateIds.includes(p.id)), all = addressed({ id });
  it('shows every one of its named buildings once, on dry ground', () => {
    expect(plots.map((p) => p.id).sort()).toEqual(all.map((a) => a.id).sort());
    expect(plots.filter((p) => set.blocked(p.x, p.z))).toEqual([]);
  });
  it('keeps houses and streets out of them', () => {
    expect(town.homes.filter((h) => plots.some((p) => within(p, h.x, h.z)))).toEqual([]);
    expect(town.streets.flatMap((s) => s.pts).filter(([x, z]) => plots.some((p) => within(p, x, z, 1)))).toEqual([]);
  });
});

it('stand beside what the books put them beside, and at the front of a street', () => {
  const { named, streets } = planTown(place('tear-city', 'tairen', 'city'), wet), at = (id: string) => named!.find((p) => p.id === id)!;
  for (const [a, b] of [['tear-potter', 'mother-guennas-house'], ['ajalas-smithy', 'star-inn'], ['tear-weavers-shop', 'star-inn']]) expect(Math.hypot(at(a).x - at(b).x, at(a).z - at(b).z)).toBeLessThan(450);
  const p = at('star-inn'), x = p.x - (p.d / 2 + 15) * Math.sin(p.turn), z = p.z + (p.d / 2 + 15) * Math.cos(p.turn);
  const near = Math.min(...streets.flatMap((s) => s.pts.slice(1).map(([bx, bz], i) => { const [ax, az] = s.pts[i], l = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)); return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)); })));
  expect(near).toBeLessThan(40);
});

describe('the Black Tower', () => {
  const stand = (now?: number): Town => planTown(place('black-tower', 'andoran', 'fortress', 2), { ...open, now }), town = stand(at('AMoL', 3)), walls = town.parts.filter((p) => p.shape === 'curtain' && p.use === Use.Wall);
  it('has a square wall two miles on a side', () => {
    expect(Math.max(...walls.map((p) => p.x))).toBeCloseTo(5280);
    expect(Math.min(...walls.map((p) => p.x))).toBeCloseTo(-5280);
    expect(new Set(walls.map((p) => p.h))).toEqual(new Set([50]));
  });
  it('grows from nothing by way of a farm', () => {
    const [start, farm, named, village] = [undefined, at('LoC', 3), at('LoC', 42), at('WH', 0)].map(stand), wall = (t: Town) => Math.max(0, ...t.parts.filter((p) => p.shape === 'curtain').map((p) => p.h));
    expect(start.parts).toEqual([]);
    expect([farm.parts.length > 10, named.parts.length > farm.parts.length, farm.homes.length, wall(named)]).toEqual([true, true, 0, 0]);
    expect(village.homes.length).toBe(town.homes.length);
    expect(wall(village)).toBeLessThan(16);
  });
  it('has nearly two hundred houses, and the huts to the south', () => {
    const village = town.homes.filter((h) => h.house !== 'craft-house'), craft = town.homes.filter((h) => h.house === 'craft-house');
    expect(village.length).toBeGreaterThan(160);
    expect(village.length).toBeLessThan(240);
    expect(craft.length).toBeGreaterThan(village.length); // and the Craft Town is larger
    expect(craft.every((h) => inCraft(h.x, h.z))).toBe(true);
    const huts = town.homes.filter((h) => h.house === 'bleached-hut');
    expect(huts.length).toBeGreaterThan(8);
    expect(huts.every((h) => h.z > 900)).toBe(true);
  });
});

describe.each([['cairhien-city', 'cairhienin', 'city'], ['caemlyn', 'andoran', 'city'], ['ebou-dar', 'altaran', 'city'], ['lugard', 'murandian', 'city'], ['baerlon', 'andoran', 'town'], ['fal-dara', 'shienaran', 'fortress'], ['samara', 'ghealdanin', 'town']] as const)('the walls of %s', (id, culture, type) => {
  const { named, parts, streets } = planTown(place(id, culture, type), open), { outer, inner } = gatesOf(id), gates = named!.filter((p) => gateIds.includes(p.id));
  it('have their gates from the kits, facing out', () => {
    for (const g of [...outer, ...inner]) expect(gates.filter((p) => p.id === g.id).length).toBeGreaterThan(g.faces === undefined ? 1 : 0);
    for (const p of gates) if (outer.some((g) => g.id === p.id)) expect(-Math.sin(p.turn) * p.x + Math.cos(p.turn) * p.z).toBeGreaterThan(0.5 * Math.hypot(p.x, p.z));
  });
  it('run up to each gate, and not across it', () => {
    const runs = parts.filter((p) => p.use === Use.Wall && (p.shape === 'curtain' || (p.shape === 'rampart' && !p.up)));
    for (const p of gates) {
      const { half, line } = [...outer, ...inner].find((g) => g.id === p.id)!, c = Math.cos(p.turn), s = Math.sin(p.turn), x = p.x - line * s, z = p.z + line * c;
      const ends = runs.flatMap((r) => [-0.5, 0.5].map((k) => [r.x + k * r.w * Math.cos(r.turn), r.z + k * r.w * Math.sin(r.turn)]));
      for (const k of [-1, 1]) expect(Math.min(...ends.map(([a, b]) => Math.hypot(a - x - k * half * c, b - z - k * half * s)))).toBeLessThan(1);
      expect(runs.filter((r) => Math.hypot(r.x - x, r.z - z) < half * 0.9)).toEqual([]);
    }
  });
  it('have a street behind each', () => {
    for (const p of gates) expect(Math.min(...streets.flatMap((t) => t.pts).map(([x, z]) => Math.hypot(x - p.x, z - p.z)))).toBeLessThan(p.d / 2 + 100);
  });
});

it('leave the avenues, gardens and towers of Tar Valon clear', () => {
  const { named, solid } = planTown(place('tar-valon', 'tar-valon', 'city'), open);
  expect(named!.length).toBeGreaterThan(6);
  for (const p of named!) for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]]) {
    const c = Math.cos(p.turn), s = Math.sin(p.turn), x = p.x + u * p.w * c - v * p.d * s, z = p.z + u * p.w * s + v * p.d * c;
    expect([p.id, built(x, z), onStreet(x / 6000, z / 6000, 0.01)]).toEqual([p.id, true, false]);
    for (const g of solid!) expect(Math.hypot(g.x - x, g.z - z)).toBeGreaterThan(g.w / 2);
  }
});
