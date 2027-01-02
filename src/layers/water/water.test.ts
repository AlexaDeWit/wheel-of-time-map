import { DataUtils } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Line, WorldMeta } from '../../contracts';
import { Course, type Node } from './course';
import { Field, shoreDistance } from './field';
import { DETAIL } from './ribbons';
import { MovingSpace } from '../../core/space';
import { insideBy } from './lakes';
import { RiverSurface } from './surface';

const LAP = 21900;
const line = (points: Line['points'], type: Line['type'] = 'river'): Line =>
  ({ id: 'l', name: 'L', type, importance: 1, confidence: 'high', points });
const flat = (ft: number) => ({ elevFt: () => ft });
const walk = (c: Course, x: number, height = 1, reach = 1e5) => {
  const out: (Node & { starts: boolean })[] = [];
  c.walk({ pos: [x, 0], height }, 0.02, reach, (n, starts) => out.push({ ...n, starts }));
  return out;
};

describe('a course', () => {
  const bent = line([[0, 0, 300, 0.1], [40, 0, 200, 0.2], [60, 30, 100, 0.4], [61, 31, 90, 0.4], [200, 0, 0, 1]]);

  it('runs right up to a stretch that a landmark draws, from any distance', () => {
    const c = new Course(line([[0, 0, 0, 1], [100, 0, 0, 1]]), LAP, flat(0));
    c.cuts.push([40, 50]);
    const along = walk(c, 0, 5).map((n) => n.along), near = (s: number) => Math.min(...along.map((a) => Math.abs(a - s)));
    expect(near(40)).toBeLessThan(0.1);
    expect(near(50)).toBeLessThan(0.1);
    expect(along.filter((a) => a > 40.1 && a < 49.9)).toEqual([]);
  });
  it('runs through its points, from first to last, without gaps', () => {
    const c = new Course(bent, LAP, flat(0)), pts = walk(c, 0);
    expect(pts.filter((p) => p.starts)).toHaveLength(1);
    expect([pts[0].x, pts[0].y]).toEqual([0, 0]);
    expect(pts.at(-1)!.x).toBeCloseTo(200);
    for (const [x, y] of bent.points) expect(Math.min(...pts.map((p) => Math.hypot(p.x - x, p.y - y)))).toBeLessThan(1);
    for (let i = 1; i < pts.length; i++) expect(pts[i].along).toBeGreaterThan(pts[i - 1].along);
  });
  it('keeps its full width at both ends', () => {
    const c = new Course(bent, LAP, flat(0));
    for (const i of [0, 1, 2]) { const n = c.node(1, i); expect(Math.hypot(n.nx, n.ny)).toBeCloseTo(1); }
  });
  it('knows how long a river lies level with the sea', () => {
    const c = new Course(line([[0, 0, 9, 1], [10, 0, 0, 1], [13, 4, 0, 1]]), LAP, flat(0));
    expect(c.mouth).toBeCloseTo(5);
    expect(new Course(bent, LAP, flat(0)).mouth).toBe(0);
    expect(new Course(line([[0, 0, 9, 1], [10, 0, 2, 1]]), LAP, flat(0)).mouth).toBe(0); // it joins another river
  });
  it('is finer near the eye', () => {
    const pts = walk(new Course(bent, LAP, flat(0)), 0), step = (i: number) => pts[i].along - pts[i - 1].along;
    expect(step(1)).toBeLessThan(0.05);
    expect(step(pts.length - 1)).toBeGreaterThan(1);
  });
  it('keeps its course from every height, so a town stays on its bank', () => {
    // A bend every few miles, as the baked rivers have, with the eye over the middle.
    const c = new Course(line(Array.from({ length: 300 }, (_, i) => [i, 1.2 * Math.sin(i * 0.9) + 0.5 * Math.sin(i * 2.3), 0, 0.3])), LAP, flat(0));
    for (const height of [0.5, 3, 10, 20, 50]) {
      const pts: Node[] = [];
      c.walk({ pos: [150, 0], height }, DETAIL.low, 1e6, (n) => pts.push(n));
      let worst = 0;
      pts.forEach((b, i) => {
        const a = pts[i - 1];
        if (!a || Math.abs(a.x - 150) > height / 2) return;
        for (let k = 1; k < 8; k++) {
          const p = c.place(a.along + ((b.along - a.along) * k) / 8);
          worst = Math.max(worst, Math.abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y));
        }
      });
      expect((worst / height) * 720, `pixels astray on a phone from ${height} miles up`).toBeLessThan(2.5);
    }
  });
  it('crosses the seam without a jump', () => {
    const pts = walk(new Course(line([[10940, 0, 0, 1], [-10940, 0, 0, 1]]), LAP, flat(0)), -10950, 5);
    expect(pts.at(-1)!.along).toBeCloseTo(20);
    expect(pts.at(-1)!.x).toBeCloseTo(10960);
  });
  it('stops at its reach', () => {
    const pts = walk(new Course(bent, LAP, flat(0)), 0, 1, 50);
    expect(pts.length).toBeGreaterThan(2);
    expect(pts.at(-1)!.x).toBeLessThan(120);
  });
  it('keeps a river on its own surface, never under the ground or far above it', () => {
    const at = (ground: number) => new Course(line([[0, 0, 300, 1], [10, 0, 300, 1]]), LAP, flat(ground)).node(1, 1).h * 6000;
    expect(at(290)).toBeCloseTo(300);
    expect(at(500)).toBeCloseTo(500);
    expect(at(100)).toBeCloseTo(140);
  });
  it('measures the slope under a road, and forgets changed ground', () => {
    let k = 100;
    const c = new Course(line([[0, 0, 0, 0.02], [10, 0, 0, 0.02]], 'road'), LAP, { elevFt: ([, y]) => k * y });
    expect(c.node(1, 1).gy).toBeCloseTo(100 / 6000);
    k = 600;
    c.forget(100, -5, 200, 5);
    expect(c.node(1, 1).gy).toBeCloseTo(100 / 6000);
    c.forget(4 - LAP, -5, 6 - LAP, 5);
    expect(c.node(1, 1).gy).toBeCloseTo(0.1);
  });
});

it('knows the water level at any point of a river, and nowhere else', () => {
  const at: Line['points'] = [[10930, 0, 300, 0.4], [10938, 3, 280, 0.4], [10943, -1, 260, 0.4], [-10946, 0, 240, 0.4], [-10930, 9, 200, 0.4]];
  const river = new Course(line(at), LAP, flat(0)), surface = new RiverSurface([river], LAP);
  for (let s = 0.5; s < river.length - 0.5; s += 0.37) {
    const p = river.place(s), to = (d: number) => surface.feetAt([p.x + p.nx * d, p.y + p.ny * d]);
    expect(to(0)).toBeCloseTo(river.waterFt(s), 3);
    expect(to(0.19)).toBeCloseTo(river.waterFt(s), 0);
    expect(to(-0.25)).toBeNull();
  }
  expect(surface.feetAt([0, 0])).toBeNull();
});

it('finds the water on sharp bends', () => {
  const turns = [0, 75, -70, 80, 10, -80, 60, -75, 0], at: Line['points'] = [[0, 0, 100, 0.3]];
  for (const t of turns) at.push([at.at(-1)![0] + Math.cos(t * Math.PI / 180), at.at(-1)![1] + Math.sin(t * Math.PI / 180), 100, 0.3]);
  const river = new Course(line(at), LAP, flat(0)), surface = new RiverSurface([river], LAP);
  for (let s = 0; s <= river.length; s += 0.01) for (const d of [-0.13, 0, 0.13]) {
    const p = river.place(s);
    expect(surface.feetAt([p.x + p.nx * d, p.y + p.ny * d])).not.toBeNull();
  }
});

it('finds the distance to a slanted shore', () => {
  const n = 32, ft = Float32Array.from({ length: n * n }, (_, i) => ((i % n) + Math.floor(i / n) - 30.5) * 10);
  const work = shoreDistance(ft, n, 2, 1000);
  let step = work.next();
  while (!step.done) step = work.next();
  const d = step.value;
  for (const [c, r] of [[15, 15], [10, 12], [20, 18]]) expect(d[r * n + c]).toBeCloseTo(((c + r - 30.5) / Math.SQRT2) * 2, 0);
});

it('samples the seabed again when it changes part way through', () => {
  const space = new MovingSpace({ xMin: -LAP / 2, xMax: LAP / 2 } as WorldMeta), f = new Field(16, 2), eye = { pos: [0, 0] as const, height: 4 };
  let ft = 0, asked = 0;
  const terrain = { elevFt: () => { if (++asked === 100) { ft = -500; f.touch(space, -1, -1, 1, 1); } return ft; }, onRefine: () => () => {}, cover: () => null };
  f.update(space, terrain, eye, Infinity);
  f.update(space, terrain, eye, Infinity);
  expect(DataUtils.fromHalfFloat((f.texture.image.data as unknown as Uint16Array)[0])).toBe(-500);
});

it('knows inside from outside a lake', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10]] as const;
  expect(insideBy(ring, 5, 4)).toBe(4);
  expect(insideBy(ring, 13, 5)).toBe(-3);
});
