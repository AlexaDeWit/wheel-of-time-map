import { LEAVES, PERCH } from '../../kits/andor/climbing-tree';
import { inCaemlyn, RANDS_SEAT } from '../../kits/andor/palace-hill';
import type { V } from '../../kits/model';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { type Part, type Town } from './plan';
import { isBedded, SHAPE, Way } from '../../core/ways';
import { walk, YARD, type P2 } from './basics';
import { hillsOf, riseFt } from '../../core/hills';
import { isGround, paintSteps } from './paint';
import { overlaps } from './plotted';
import { streamAt } from './stream';
import { closeUp, floorOf } from './close';
import { Walkable } from './spot';
import { charts, laid, rim } from './charts';
import { cultureOf, kits, own } from './kits';
import { planTown, radiusFt, Use, type Setting } from './plan';
import { AT, Names, numberSteps, PART, upTo } from './stock';
import { roadsOut } from './site';

const place = (o: Partial<Place>): Place => ({
  id: 'somewhere', name: 'Somewhere', aliases: [], type: 'town', region: null, pos: [0, 0], posErr: 0, elevFt: 0, area: 'a', importance: 3,
  status: 'inhabited', culture: 'andoran', look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [], ...o,
});
const open: Setting = { roads: [0, 2.5], blocked: () => false };
const closeUpAll = (town: ReturnType<typeof planTown>, cell: Parameters<typeof closeUp>[3]): Part[] => { const steps = closeUp(town, town.homes, floorOf(town.parts), cell); for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const houses = (p: Place, s = open) => planTown(p, s).parts.filter((q) => q.use === Use.House && q.shape === 'body');

describe('town plans', () => {
  it('are the same every time', () => {
    const { parts, homes } = planTown(place({}), open), again = planTown(place({}), open);
    expect(again.parts).toEqual(parts);
    expect(again.homes).toEqual(homes);
  });
  it.each(Object.keys(kits))('%s builds every size of place', (culture) => {
    for (const type of ['city', 'town', 'village', 'fortress', 'inn', 'ruin']) {
      const { parts, radius } = planTown(place({ id: `${culture}-${type}`, culture, type }), open);
      if (process.env.COUNT) console.log(culture, type, radius, houses(place({ id: `${culture}-${type}`, culture, type })).length, parts.length);
      expect(parts.length).toBeGreaterThan(2);
      expect(parts.length).toBeLessThan(22_000);
      expect(parts.every((p) => [p.x, p.z, p.turn, p.w, p.h, p.d, p.up].every(Number.isFinite) && p.w > 0 && p.h > 0 && p.d > 0)).toBe(true);
    }
  });
  it('fill a great city with houses and keep a village small', () => {
    expect(houses(place({ id: 'caemlyn', type: 'city', importance: 1 })).length).toBeGreaterThan(2500);
    const village = houses(place({ id: 'emonds-field', type: 'village', importance: 2, culture: 'two-rivers' })).length;
    expect(village).toBeGreaterThan(40);
    expect(village).toBeLessThan(160);
  });
  it('find a road that comes from far away', () => {
    const near = (ax: number, bx: number) => roadsOut([{ type: 'road', ax, az: 0, bx, bz: 0, half: 0 }], 1000);
    expect(near(5e6, 0)).toEqual([0]);
    expect(near(-5e6, 5e6)).toHaveLength(2);
    expect(near(5e6, 2000)).toHaveLength(0);
  });
  it('lay no plot of Tar Valon over another', () => {
    expect(overlaps(planTown(place({ id: 'tar-valon', type: 'city', culture: 'tar-valon', importance: 1 }), open).homes, 1.5).map(({ a, feet }) => `${feet.toFixed(1)} ft at ${a.x.toFixed()}, ${a.z.toFixed()}`)).toEqual([]);
  });
  it('have the ground draw a yard behind every row of houses, and no beds at the foot of a wall or on a lawn', () => {
    const painted = (id: string, type: Place['type']) => {
      const town = planTown(place({ id, type, importance: 1 }), open), steps = paintSteps(town);
      let made = steps.next();
      while (!made.done) made = steps.next();
      const all = made.value, shapes = Array.from({ length: all.length / SHAPE }, (_, i) => all.subarray(i * SHAPE, (i + 1) * SHAPE)).filter((s) => s[5] >> 4 < 2 || s[5] >> 4 === 5);
      /** What lies on top at a point, of grass, trodden ground and yards. */
      const top = (x: number, z: number) => [0, 1, 5].reduce((on, rank) => shapes.reduce((on, [ax, az, bx, bz, half, code]) => {
        const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
        return code >> 4 === rank && t >= 0 && t <= 1 && Math.floor(code % 8) !== Way.Green && Math.hypot(x - ax - t * dx, z - az - t * dz) <= half ? code : on;
      }, on), -1);
      return { town, shapes, top };
    };
    const { town, shapes, top } = painted('caemlyn', 'city'), yards = town.homes.filter((h) => h.d - h.deep >= YARD);
    expect(shapes.filter((s) => Math.floor(s[5] % 8) === Way.Plots)).toHaveLength(yards.length + town.lanes.filter((l) => l.way === Way.Plots).length);
    for (const h of [yards[0], yards[yards.length >> 1]]) { const back = h.deep / 2; expect(Math.floor(top(h.x + back * Math.sin(h.turn), h.z - back * Math.cos(h.turn)) % 8)).toBe(Way.Plots); }
    const palace = town.named!.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a)), u = palace.w * 0.42;
    expect(Math.floor(top(palace.x + u * Math.cos(palace.turn), palace.z + u * Math.sin(palace.turn)) % 8)).toBe(Way.Grass); // its lawns
    const walled = painted('baerlon', 'town'), walls = walled.town.parts.filter((p) => p.shape === 'curtain');
    expect(walls.length).toBeGreaterThan(20);
    expect(walls.some((p) => isBedded(walled.top(p.x, p.z)))).toBe(false);
  });
  it('leave blocked ground clear', () => {
    const s: Setting = { ...open, blocked: (x) => x > 300 };
    expect(houses(place({}), s).every((p) => p.x <= 300)).toBe(true);
  });
  it('draw the al\'Thor farm as the book groups it', () => {
    const town = planTown(place({ id: 'al-thor-farm', type: 'farm', culture: 'two-rivers', importance: 3 }), { ...open, roads: [] }), marks = town.parts.filter((p) => p.use === Use.Mark);
    const [house, barn] = marks.filter((p) => p.shape === 'body'), cone = marks.find((p) => p.shape.endsWith(':curing-shed'))!, pen = marks.find((p) => p.shape.endsWith(':stone-wall'))!;
    // A real triangle round the yard, and a cone taller than the house.
    expect(Math.abs((barn.x - house.x) * (pen.z - house.z) - (barn.z - house.z) * (pen.x - house.x)) / 2).toBeGreaterThan(3000);
    expect(cone.up + cone.h).toBeGreaterThan(house.h + 23);
    expect(town.parts.every((p) => Math.hypot(p.x, p.z) < 520)).toBe(true);
    const spot = new Walkable(town);
    expect(spot.solid(...town.stand!)).toBe(false);
    expect(spot.solid(house.x, house.z)).toBe(true);
  });
  it('give Emond\'s Field no wall and Chachin three', () => {
    const walls = (o: Partial<Place>) => planTown(place(o), open).parts.filter((p) => p.shape === 'curtain').map((p) => Math.hypot(p.x, p.z) / radiusFt(place(o)));
    expect(walls({ id: 'emonds-field', type: 'village', culture: 'two-rivers' })).toHaveLength(0);
    const chachin = walls({ id: 'chachin', type: 'city', culture: 'kandori' });
    for (const r of own.chachin.walls!) expect(chachin.some((w) => Math.abs(w - r) < 0.12)).toBe(true);
  });
  it('lay canals on the floor of the town', () => {
    const town = planTown(place({ id: 'illian-city', type: 'city', importance: 1, culture: 'illianer' }), { ...open, blocked: (x) => x > 2000 }), canals = town.lanes.filter((l) => l.way === Way.Water), tiles = town.parts.filter((p) => p.shape === 'floor');
    expect(canals.reduce((n, l) => n + l.pts.length, 0)).toBeGreaterThan(1000);
    expect(tiles.every((t) => t.x + t.w * 0.49 <= 2000)).toBe(true);
    for (const { pts } of canals) for (const [x, z] of pts) expect(tiles.some((t) => Math.abs(t.x - x) < t.w / 2 && Math.abs(t.z - z) < t.d / 2)).toBe(true);
  });
  it('let the stream run through the land, with mud at its edge, and the roads over it', () => {
    const paint = paintNow(planTown(place({ id: 'emonds-field', type: 'village', culture: 'two-rivers' }), open));
    for (const x of [-500, -200, 300, 600]) {
      const { z, wide } = streamAt(x);
      expect(under(paint, x, z)).toBe(Way.Water);
      expect(under(paint, x, z + wide / 2 + 12)).not.toBe(Way.Water);
    }
  });
  it('leave the fields to the land itself', () => {
    for (const culture of ['andoran', 'cairhienin', 'two-rivers']) expect(planTown(place({ id: 'quilt', culture }), open).parts.filter((p) => p.shape === 'field' && p.w > 250)).toHaveLength(0);
  });
  it('sort parts by use and order', () => {
    const { parts } = planTown(place({}), open), steps = numberSteps(parts, new Names(), new Names());
    let step = steps.next();
    while (!step.done) step = steps.next();
    const b = step.value, houses = b.ends[1] - b.ends[0];
    expect(b.n).toBe(parts.length);
    expect(houses).toBeGreaterThan(20);
    expect(upTo(b, Use.House, 1)).toBe(houses);
    expect(upTo(b, Use.House, 0.5)).toBe(parts.filter((p, i) => p.use === Use.House && b.data[i * PART + AT.order] < 0.5).length);
  });
});

describe('recorded city plans', () => {
  const city = (id: string, culture: string, s: Setting = open) => planTown(place({ id, type: 'city', importance: 1, culture }), s).parts;
  it.each(Object.entries(charts))('%s keeps its centre in sight of its wall and its streets inside', (_, c) => {
    const edge = rim(c.outline);
    for (const [x, z] of c.outline) expect(edge(Math.atan2(z, x))).toBeCloseTo(Math.hypot(x, z), 2);
    for (const { pts } of c.avenues) for (const [x, z] of pts) expect(Math.hypot(x, z)).toBeLessThan(edge(Math.atan2(z, x)) * 1.04);
  });
  it.each([['caemlyn', 'andoran'], ['ebou-dar', 'altaran']])('bring the roads of the map to open gates along streets clear of houses in %s', (id, culture) => {
    const roads = [-3.05, -2.52, -1.29, 0.06], R = radiusFt(place({ id })), parts = city(id, culture, { ...open, roads }), chart = laid(charts[id], roads), edge = rim(chart.outline);
    for (const a of roads) {
      const c = Math.cos(a), s = Math.sin(a), far = (p: { x: number; z: number }) => Math.abs(p.z * c - p.x * s), on = (p: { x: number; z: number }) => p.x * c + p.z * s;
      // The banks of a canal are ramparts too, below the street that crosses them.
      expect(parts.filter((p) => (p.shape === 'curtain' || p.shape === 'rampart') && p.up >= 0 && on(p) > 0 && far(p) < 20 && Math.hypot(p.x, p.z) > R * edge(a) * 0.9)).toHaveLength(0);
      const street = chart.avenues.find(({ gate, pts: [[x, z]] }) => gate && Math.abs(Math.atan2(z, x) - a) < 0.01)!.pts.map(([x, z]): P2 => [x * R, z * R]), bodies = parts.filter((p) => p.shape === 'body');
      for (const [x, z] of walk(street, () => 100)) expect(bodies.filter((p) => Math.hypot(p.x - x, p.z - z) < 25)).toHaveLength(0);
    }
    expect(parts.some((p) => p.shape === 'rampart')).toBe(true);
  });
  it.each(Object.keys(charts))('let no tree or grass stand in the way at the gates of %s', (id) => {
    const roads = [-3.05, -2.52, -1.29, 0.06], R = radiusFt(place({ id })), town = planTown(place({ id, type: 'city', importance: 1 }), { ...open, roads });
    for (const { pts: [[x, z]] } of laid(charts[id], roads).avenues.filter((v) => v.gate)) {
      const near = (p: { x: number; z: number }) => Math.hypot(p.x - x * R, p.z - z * R), a = Math.atan2(z, x), aside = (p: { x: number; z: number }) => Math.abs(p.z * Math.cos(a) - p.x * Math.sin(a));
      expect(town.parts.filter((p) => p.shape.startsWith('tree-') && near(p) < 250 && aside(p) < 30)).toEqual([]);
      expect(town.lanes.filter((l) => l.way === Way.Grass && l.over && l.pts.some(([u, v]) => near({ x: u, z: v }) < 200))).toEqual([]);
    }
  });
  it('bring roads that arrive side by side in by one gate', () => {
    const gates = (roads: number[]) => laid(charts.caemlyn, roads).avenues.filter((a) => a.gate);
    expect(gates([-2.38, -2.36, -1.19, 0.03])).toHaveLength(5);
    expect(gates([-2.38, -2.36, -1.19, 0.03])[0].pts).toEqual(gates([-2.38, -1.19, 0.03])[0].pts);
  });
  // EotW 39: Rand sits on the garden wall when Logain is brought in round the last curve before the gates.
  it('let one on the garden wall of the Royal Palace see the last curve of the main street, the plaza and the gate', () => {
    const roads = [-3.05, -2.52, -1.29, 0.06], R = radiusFt(place({ id: 'caemlyn' })), parts = city('caemlyn', 'andoran', { ...open, roads }), hills = hillsOf('caemlyn'), land = (x: number, z: number) => riseFt(hills, x, z), { avenues, inner } = laid(charts.caemlyn, roads);
    const [sx, sz] = inCaemlyn(RANDS_SEAT), seats = parts.filter((p) => p.shape.endsWith(':cliff-wall') && Math.hypot(p.x - sx, p.z - sz) < 24);
    expect(seats.length).toBeGreaterThan(0);
    const great = avenues.filter((v) => !v.planted && !v.gate).sort((p, q) => q.width - p.width)[0].pts.map(([x, z]): P2 => [x * R, z * R]);
    const seen = (seat: Part, x: number, z: number, up: number) => {
      const eye = land(0, 0) + seat.up + seat.h + 2.5, dx = x - seat.x, dz = z - seat.z, far = Math.hypot(dx, dz), top = land(x, z) + up, line = (t: number) => eye + (top - eye) * t;
      for (let t = 0.03; t < 1; t += 0.02) if (land(seat.x + dx * t, seat.z + dz * t) > line(t)) return 'the hill';
      for (const p of parts) {
        const t = ((p.x - seat.x) * dx + (p.z - seat.z) * dz) / (far * far);
        if (t * far < 30 || t > 1 - 12 / far || p.h < 2 || p.use === Use.Ground) continue;
        // Half of what it covers of the line, seen from above.
        const c = Math.abs(Math.cos(p.turn) * dz - Math.sin(p.turn) * dx) / far, s = Math.abs(Math.sin(p.turn) * dz + Math.cos(p.turn) * dx) / far;
        if (Math.abs((p.x - seat.x) * dz - (p.z - seat.z) * dx) / far < (p.w * c + p.d * s) / 2 && land(p.x, p.z) + p.up + p.h > line(t)) return `${p.shape} at ${p.x.toFixed()}, ${p.z.toFixed()}`;
      }
      return 'nothing';
    };
    const last = great.filter(([x, z]) => Math.hypot(x, z) < 1500);
    expect(last.length).toBeGreaterThan(6);
    const hidden = (seat: Part, pts: P2[], up: number) => pts.flatMap(([x, z]) => { const by = seen(seat, x, z, up); return by === 'nothing' ? [] : [`${by} hides ${x.toFixed()}, ${z.toFixed()}`]; });
    const best = seats.map((seat) => [...hidden(seat, [...last, [0, -560]], 6), ...hidden(seat, last.filter(([x]) => x > 700), 0.5)]).sort((a, b) => a.length - b.length); // riders all the way, and the very paving of the curve
    expect(best[0]).toEqual([]);
    // Elayne climbed for the same sight (EotW 40). From her limb nothing hides it either, not even the leaves of her own tree.
    const tree = parts.find((p) => p.shape.endsWith(':climb-trunk'))!, c = Math.cos(tree.turn), s = Math.sin(tree.turn), inTown = ([x, y, z]: V): V => [tree.x + x * c - z * s, tree.up + y, tree.z + x * s + z * c];
    expect(Math.hypot(tree.x - sx, tree.z - sz)).toBeLessThan(16);
    const [ex, ey, ez] = inTown(PERCH), perch = { ...tree, x: ex, z: ez, up: ey - 2.5, h: 0 };
    expect([...hidden(perch, [...last, [0, -560]], 6), ...hidden(perch, last.filter(([x]) => x > 700), 0.5)]).toEqual([]);
    for (const [x, z] of [...last, [0, -560] as P2]) for (const [at, r, h] of LEAVES) {
      const [lx, ly, lz] = inTown(at), d = [x - ex, land(x, z) + 6 - land(0, 0) - ey, z - ez], o = [ex - lx, ey - ly, ez - lz], k = [1 / r, 1 / h, 1 / r];
      const A = d.reduce((n, v, i) => n + (v * k[i]) ** 2, 0), B = d.reduce((n, v, i) => n + v * o[i] * k[i] ** 2, 0), C = o.reduce((n, v, i) => n + (v * k[i]) ** 2, 0) - 1;
      expect(C > 0 && (B > 0 || B * B < A * C), `leaves at ${at} before ${x.toFixed()}, ${z.toFixed()}`).toBe(true);
    }
    // And it is a street that one could be brought in by: from a gate of the city to the one round the Inner City, and in by the gate there.
    const [bx, bz] = avenues[0].pts.at(-1)!, wallAt = great.findIndex(([x, z]) => Math.hypot(x / R / inner!.rx, z / R / inner!.rz) < 1);
    expect(Math.hypot(great[0][0] - bx * R, great[0][1] - bz * R)).toBeLessThan(80);
    expect(inner!.gates.some((g) => Math.abs(Math.atan2(great[wallAt][1], great[wallAt][0]) - g) < 0.01)).toBe(true);
  });
  it('leave the wall open to the harbour', () => {
    const walls = city('tanchico', 'taraboner').filter((p) => p.shape === 'curtain');
    expect(walls.length).toBeGreaterThan(10);
    expect(walls.every((p) => Math.sin(Math.atan2(p.z, p.x)) < Math.cos(1.25))).toBe(true);
  });
});

describe("Emond's Field", () => {
  const parts = (roads: number[]) => planTown(place({ id: 'emonds-field', type: 'village', culture: 'two-rivers' }), { roads, blocked: () => false }).parts;
  it.each([[[-1.35, 1.8, 2.99]], [[-1.93, 1.33, 2.99]], [[]]])('keeps the stream and roads clear for roads at %j', (roads) => {
    const all = parts(roads), bodies = all.filter((p) => (p.shape === 'body' || p.shape === 'tower') && p.x > -760);
    expect(all.length).toBeLessThan(6000);
    for (const p of bodies.filter((q) => q.x < 1900)) expect(Math.abs(p.z - streamAt(p.x).z)).toBeGreaterThan(streamAt(p.x).wide / 2 + 1);
    for (const a of roads) for (const p of bodies) {
      const on = p.x * Math.cos(a) + p.z * Math.sin(a);
      if (on > 0 && on < 1400) expect(Math.abs(p.z * Math.cos(a) - p.x * Math.sin(a))).toBeGreaterThan(p.shape === 'body' ? 20 : 12);
    }
  });
  it('has three bridges at the Green and stands the inn beside the widest, south of the stream', () => {
    const all = parts([-1.8, 1.8, 2.99]), bridges = all.filter((p) => /:(wagon|foot)-deck$/.test(p.shape)).sort((a, b) => b.d - a.d);
    expect(bridges).toHaveLength(3);
    const chimneys = all.filter((p) => p.up > 30 && p.shape.endsWith(':chimney') && Math.hypot(p.x - bridges[0].x, p.z - bridges[0].z) < 160);
    expect(chimneys).toHaveLength(12);
    expect(chimneys.every((c) => c.z > streamAt(c.x).z)).toBe(true);
  });
});

describe('cultures', () => {
  it('fall back from culture to region to a plain kit', () => {
    expect(cultureOf({ culture: 'tairen', region: null, type: 'city' })).toBe('tairen');
    expect(cultureOf({ culture: 'unknown', region: 'illian', type: 'city' })).toBe('illianer');
    expect(cultureOf({ culture: '', region: null, type: 'city' })).toBe('generic');
    expect(cultureOf({ culture: 'andoran', region: null, type: 'stedding' })).toBe('ogier');
  });
});

describe('streets', () => {
  const near = (o: Partial<Place>, x0: number, z0: number) => {
    const town = planTown(place(o), open), steps = closeUp(town, town.homes, town.floored ?? floorOf(town.parts), { x0, z0, x1: x0 + 1000, z1: z0 + 1000 });
    for (;;) { const s = steps.next(); if (s.done) return { town, parts: s.value }; }
  };
  it.each([['baerlon', 'andoran', 'town'], ['caemlyn', 'andoran', 'city'], ['tear-city', 'tairen', 'city'], ['tar-valon', 'tar-valon', 'city']])('show %s with houses of a believable size', (id, culture, type) => {
    const { town, parts } = near({ id, culture, type: type as Place['type'], importance: 1 }, 600, id === 'tar-valon' ? 4000 : 600), own = parts.filter((p) => p.root), walls = parts.filter((p) => (own.length ? p.root && p.seen === 0 && p.up < 1 : p.shape === 'body') && p.h > 9);
    expect(walls.length).toBeGreaterThan(20);
    expect(walls.every((p) => p.w < 90 && p.d <= 44 && p.h < 75)).toBe(true);
    expect(parts.filter((p) => p.shape === 'floor' || p.shape === 'strip').every((p) => p.h < 2 && p.up === 0)).toBe(true);
    // A door for every house, and none of them buried in the next row.
    if (!own.length) expect(parts.filter((p) => p.shape.startsWith('front')).length).toBeGreaterThan(walls.length * 0.5);
    expect(town.streets.length).toBeGreaterThan(4);
  });
  it('start out as just what is seen from afar', () => {
    for (const [id, culture] of [['sharan-port-2', 'sharan'], ['sharan-port-1', 'sharan']]) {
      const z0 = 600, { town, parts } = near({ id, culture, type: 'city', importance: 1 }, 600, z0);
      const mine = new Set(town.homes.filter((h) => h.x >= 600 && h.x < 1600 && h.z >= z0 && h.z < z0 + 1000).map((h) => h.seed)), far = town.parts.filter((p) => p.home && mine.has(p.seed!));
      const sum = (list: Part[], then: boolean) => {
        const out = new Map<string, number>();
        for (const p of list) if (!p.seen && p.seed !== undefined) {
          const q = then && p.far ? p.far : p, key = [p.shape, q.mat, q.h.toFixed(3), q.up.toFixed(3), q.shade.toFixed(4), p.d.toFixed(3), p.seed].join();
          out.set(key, (out.get(key) ?? 0) + p.w);
        }
        return out;
      };
      const a = sum(far, false), b = sum(parts, true);
      expect(mine.size).toBeGreaterThan(8);
      expect([...b.keys()].sort()).toEqual([...a.keys()].sort());
      for (const [k, w] of a) expect(b.get(k)).toBeCloseTo(w, 3);
    }
  });
  it.each(['two-rivers', 'andoran', 'shienaran', 'cairhienin', 'domani', 'taraboner', 'tairen', 'kandori'])('build the houses of a kit out of just what is seen from afar: %s', (culture) => {
    const town = planTown(place({ id: 'watch-hill', type: 'village', culture, importance: 2 }), open), parts = [...closeUpAll(town, { x0: -1e4, z0: -1e4, x1: 1e4, z1: 1e4 })];
    const far = new Map(town.parts.filter((p) => p.home).map((p) => [`${p.seed} ${p.up ? 'roof' : 'walls'}`, p])), dressed = town.homes.filter((h) => h.dress);
    expect(dressed.length).toBeGreaterThan(20);
    for (const h of dressed) {
      const mine = parts.filter((p) => p.seed === h.seed && p.root), walls = far.get(`${h.seed} walls`)!, roof = far.get(`${h.seed} roof`);
      expect(mine.length, h.house).toBeGreaterThan(10);
      const outline = mine.filter((p) => p.seen === 0);
      // Something has the walls' height and dye at first, and something the roof's. Everything stands on the far house's ground.
      expect(outline.some((p) => p.far!.up === 0 && p.far!.h === walls.h && p.far!.mat === walls.mat && p.far!.shade === walls.shade)).toBe(true);
      if (roof) expect(outline.some((p) => Math.abs(p.far!.up - roof.up) < 0.5 && p.far!.mat === roof.mat && p.far!.shade === roof.shade)).toBe(true);
      for (const p of mine) { expect([p.from!.x, p.from!.z]).toEqual([expect.closeTo(walls.x, 3), expect.closeTo(walls.z, 3)]); expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeLessThan(Math.hypot(h.w, h.d) / 2 + 12); }
    }
  });
  it('are part of the land, and no surface lies over them', () => {
    for (const [id, culture, type] of [['caemlyn', 'andoran', 'city'], ['baerlon', 'andoran', 'town'], ['emonds-field', 'two-rivers', 'village']]) {
      const { town, parts } = near({ id, culture, type: type as Place['type'], importance: 1 }, -500, -500);
      expect(parts.filter((p) => isGround(p)).map((p) => `${p.mat} ${p.w} ${p.d}`)).toEqual([]);
      const paint = paintNow(town), ways = town.streets.length ? town.streets.filter((s) => !s.canal) : town.lanes.slice(0, 3);
      const green = town.lanes.some((l) => l.over && l.way === Way.Grass);
      expect(ways.length).toBeGreaterThan(0);
      const flat = parts.filter((p) => p.use === Use.Ground && p.shape === 'strip');
      for (const s of ways) for (const [x, z] of s.pts) {
        if (Math.abs(x) > 450 || Math.abs(z) > 450) continue;
        expect(under(paint, x, z), `${id} ${x} ${z}`).toBeGreaterThanOrEqual(green ? Way.Grass : Way.Dirt); // an avenue may have a strip of green along its middle
        for (const p of flat) expect(Math.max(Math.abs(p.x - x) - p.w / 2, Math.abs(p.z - z) - p.d / 2)).toBeGreaterThan(-30);
      }
    }
  });
  // Past the last house, the country road's own sheet draws it.
  it('follow the road that the map draws, and keep trees and houses off it', () => {
    const road: P2[] = Array.from({ length: 90 }, (_, i) => [160 * Math.sin(i / 14), -i * 20]), at = road.find(([x, z]) => Math.hypot(x, z) >= 900)!, arms = [{ heading: Math.atan2(at[1], at[0]), pts: road }];
    for (const [id, culture] of [['emonds-field', 'two-rivers'], ['watch-hill', 'two-rivers']]) {
      const set: Setting = { ...open, roads: [arms[0].heading], arms }, town = planTown(place({ id, type: 'village', culture, importance: 1 }), set), paint = paintNow(town);
      for (const [x, z] of road) if (Math.hypot(x, z) > 130 && Math.hypot(x, z) < 450) {
        if (id === 'watch-hill') expect(under(paint, x, z)).toBe(Way.Dirt);
        for (const p of town.parts) if (p.shape.startsWith('tree') && p.use === Use.Field || p.shape === 'body' && p.up === 0) expect(Math.hypot(p.x - x, p.z - z), `${id} ${p.shape}`).toBeGreaterThan(12);
      }
    }
  });
  it.each([['baerlon', 'andoran', 'town'], ['caemlyn', 'andoran', 'city'], ['tar-valon', 'tar-valon', 'city'], ['cairhien-city', 'cairhienin', 'city']])('have open places to stand in %s, clear of every wall', (id, culture, type) => {
    const town = planTown(place({ id, culture, type: type as Place['type'], importance: 1 }), open), spot = new Walkable(town).spot(900, 3000)!;
    expect(spot).not.toBeNull();
    expect(Math.hypot(spot.x - 900, spot.z - 3000)).toBeLessThan(2500);
    for (const h of town.homes) if (Math.hypot(h.x - spot.x, h.z - spot.z) < Math.min(h.w, h.d) / 2 + 10) throw new Error(`${id}: a house stands there`);
  });
  it("lead to the Green at Emond's Field", () => {
    const s = new Walkable(planTown(place({ id: 'emonds-field', type: 'village', culture: 'two-rivers' }), open)).spot(500, 500)!;
    expect(Math.hypot(s.x + 420, s.z)).toBeLessThan(300);
  });
});

const paintNow = (town: Town) => { for (const steps = paintSteps(town); ;) { const s = steps.next(); if (s.done) return s.value; } };
/** What lies at a point, or -1 for the land itself. */
function under(paint: Float32Array, x: number, z: number): number {
  let top = -1, rank = -1;
  for (let i = 0; i < paint.length; i += SHAPE) {
    const [ax, az, bx, bz, half, code] = paint.subarray(i, i + SHAPE), dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) < half && code >> 4 >= rank) { rank = code >> 4; top = code & 7; }
  }
  return top;
}
