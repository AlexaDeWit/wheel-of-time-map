import { afterEach, describe, expect, it } from 'vitest';
import { closest, laySolids, slide, solidity, Soup, Surroundings, type V } from './solids';
import { FEET_PER_MILE as MILE, type XY } from '../contracts';

const X: V = [1, 0, 0], Y: V = [0, 1, 0], Z: V = [0, 0, 1], O: V = [0, 0, 0];
type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
/** A closed box that shows its outsides. */
function box([a, b, c, d, e, f]: Box): number[] {
  const quad = (...p: V[]) => [p[0], p[1], p[2], p[0], p[2], p[3]].flat();
  return [
    quad([a, b, f], [d, b, f], [d, e, f], [a, e, f]), quad([d, b, c], [a, b, c], [a, e, c], [d, e, c]), quad([d, b, f], [d, b, c], [d, e, c], [d, e, f]),
    quad([a, b, c], [a, b, f], [a, e, f], [a, e, c]), quad([a, e, f], [d, e, f], [d, e, c], [a, e, c]), quad([a, b, c], [d, b, c], [d, b, f], [a, b, f]),
  ].flat();
}
const soupOf = (...boxes: Box[]) => { const s = new Soup(), put = s.put(1e4); for (const b of boxes) put(box(b), X, Y, Z, O); return s; };
/** Flies at so many feet a second until the time is up. Gives every frame. */
function fly(s: Soup, from: V, v: V, seconds: number, fps = 60, clear?: number): V[] {
  const way: V[] = [from];
  for (let i = 0; i < seconds * fps; i++) way.push(slide(s, way[i], [v[0] / fps, v[1] / fps, v[2] / fps], 1 / fps, undefined, clear));
  return way;
}
const last = (w: V[]) => w[w.length - 1];
const inBox = ([a, b, c, d, e, f]: Box, [x, y, z]: V) => x > a && x < d && y > b && y < e && z > c && z < f;

describe('sliding along solid things', () => {
  const house: Box = [-20, 0, -20, 20, 25, 20];
  it('comes softly to rest before a wall, at any speed and frame rate', () => {
    for (const fps of [15, 60, 144]) for (const speed of [5, 40, 400, 3_000]) {
      const way = fly(soupOf(house), [0, 10, 80], [0, 0, -speed], 200 / speed + 1, fps), [x, , z] = last(way);
      expect(z, `${speed} ft/s at ${fps}`).toBeGreaterThan(21.4); expect(z).toBeLessThan(23.5);
      expect(Math.abs(x)).toBeLessThan(0.5);
      expect(Math.min(...way.map((p) => p[2]))).toBeGreaterThan(21.4); // never further in than where one rests, and no spring back
    }
    const way = fly(soupOf(house), [0, 10, 80], [0, 0, -40], 3), steps = way.slice(1).map((p, i) => way[i][2] - p[2]);
    for (let i = 1; i < steps.length; i++) expect(steps[i - 1] - steps[i]).toBeLessThan(0.2); // from 40 feet a second to none, in no frame more than a third of it
  });
  it('goes along a wall that it meets at a slant, and round the corner', () => {
    const way = fly(soupOf(house), [-15, 10, 40], [30, 0, -30], 4), [x, y, z] = last(way);
    expect(x).toBeGreaterThan(60); expect(z).toBeLessThan(0); expect(y).toBeCloseTo(10, 1);
    for (const p of way) expect(inBox(house, p)).toBe(false);
  });
  it('flies over and under things by their real height', () => {
    expect(last(fly(soupOf(house), [0, 32, 80], [0, 0, -40], 4))[2]).toBeCloseTo(-80, 0);
    const arch: Box[] = [[-30, 0, -5, -6, 30, 5], [6, 0, -5, 30, 30, 5], [-30, 18, -5, 30, 30, 5]], [x, y, z] = last(fly(soupOf(...arch), [3.5, 9, 60], [0, 0, -40], 3));
    expect(z).toBeLessThan(-55); expect(Math.abs(x)).toBeLessThan(6); expect(y).toBeCloseTo(9, 0);
  });
  it('steps up on a kerb and a quay, and rests on a roof as somebody who stands there', () => {
    const on = last(fly(soupOf([-50, 0, -200, 50, 1.2, 0]), [0, 5.5, 20], [0, 0, -20], 4, 60, 5.5));
    expect(on[2]).toBeLessThan(-55); expect(on[1]).toBeCloseTo(6.7, 1);
    const down = last(fly(soupOf(house), [0, 60, 0], [0, -30, 0], 4));
    expect(down[1]).toBeCloseTo(30.5, 1); expect(Math.hypot(down[0], down[2])).toBeLessThan(0.1);
  });
  it('climbs a stair to a landing high over the land, and is no less on foot up there', () => {
    const stair = Array.from({ length: 20 }, (_, i): Box => [-10, 0, -i - 1, 10, (i + 1) * 0.9, -i]), landing: Box = [-10, 0, -60, 10, 18.5, -20], stall: Box = [-4, 18.5, -50, 4, 21.5, -42], s = soupOf(...stair, landing, stall);
    const feet = { down: false };
    let p: V = [0, 5.5, 15];
    for (let i = 0; i < 660; i++) { const q = slide(s, p, [0, 0, -8 / 60], 1 / 60, undefined, p[1], feet); expect(q[1] - p[1]).toBeLessThan(0.25); p = q; }
    expect(p[2]).toBeLessThan(-38); expect(p[2]).toBeGreaterThan(-41.5); expect(p[1]).toBeCloseTo(24, 0);
  });
  it('is stopped by a market stall on foot, and goes over it in flight without a lift', () => {
    for (const tall of [2, 2.5, 3, 4]) {
      const s = soupOf([-4, 0, -4, 4, tall, 4]);
      let p: V = [0.3, 5.5, 20];
      for (let i = 0; i < 100; i++) p = slide(s, p, [0, 0, -0.25], 1 / 60, undefined, 5.5);
      expect(p[2], `${tall} ft`).toBeGreaterThan(5); expect(p[1]).toBeLessThan(5.7);
    }
    const way = fly(soupOf([-4, 0, -4, 4, 3, 4]), [0, 7.2, 20], [0, 0, -15], 3);
    expect(last(way)[2]).toBeLessThan(-20); expect(Math.max(...way.map((p) => p[1]))).toBeLessThan(7.5);
  });
  it('bears nobody up or down along a wall that leans', () => {
    for (const lean of [0.3, 0.1, -0.1, -0.3]) { // feet back for each foot up
      const s = new Soup(), at = (x: number, y: number): V => [x, y, -lean * y]; s.put(1e4)([[-90, 0], [90, 0], [90, 200], [-90, 0], [90, 200], [-90, 200]].flatMap(([x, y]) => at(x, y)), X, Y, Z, O);
      const front = ([, y, z]: V) => z + lean * y;
      for (const [vy, tall] of [[0, 100], [-8, 100 - 8 * 8], [8, 100 + 8 * 8]]) {
        const way = fly(s, [0, 100, 40], [5, vy, -30], 8);
        expect(last(way)[1], `${lean} back, ${vy} ft/s up`).toBeCloseTo(tall, -0.5); expect(last(way)[0]).toBeGreaterThan(30);
        for (const p of way) expect(front(p)).toBeGreaterThan(1);
      }
    }
  });
  it('squeezes down an alley, in its middle', () => {
    const [x, , z] = last(fly(soupOf([-30, 0, -100, -2, 20, 0], [2, 0, -100, 30, 20, 0]), [0.4, 6, 20], [0, 0, -20], 7));
    expect(z).toBeLessThan(-100); expect(Math.abs(x)).toBeLessThan(0.6);
  });
  it('lets out whoever is in something', () => {
    for (const v of [[30, 0, 0], [0, 30, 0], [0, 0, -30]] as V[]) expect(inBox(house, last(fly(soupOf(house), [3, 8, 4], v, 2)))).toBe(false);
  });
  it('never goes through anything, nor sticks, however one pushes among a heap of boxes', () => {
    let seed = 7;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const heap = Array.from({ length: 60 }, (): Box => { const x = dice() * 160 - 80, z = dice() * 160 - 80, w = 4 + dice() * 20, d = 4 + dice() * 20; return [x - w / 2, 0, z - d / 2, x + w / 2, 4 + dice() * 30, z + d / 2]; }), s = soupOf(...heap);
    let p: V = [0, 60, 0], stuck = 0;
    for (let k = 0; k < 400; k++) {
      const a = dice() * 6.28, v = 10 + dice() * 60, way = fly(s, p, [Math.cos(a) * v, (0.4 - p[1] / 50 + dice() * 0.4) * 20, Math.sin(a) * v], 0.4, 60);
      for (const q of way) expect(heap.some((b) => inBox(b, q))).toBe(false);
      if (Math.hypot(last(way)[0] - p[0], last(way)[1] - p[1], last(way)[2] - p[2]) < 0.05) stuck++; else stuck = 0;
      expect(stuck).toBeLessThan(6);
      p = last(way).map((q, i) => (i === 1 ? Math.max(5.5, q) : Math.max(-90, Math.min(90, q)))) as unknown as V;
    }
  });
});

describe('what is solid round the camera', () => {
  const stops: (() => void)[] = [];
  afterEach(() => { stops.splice(0).forEach((f) => f()); solidity.on = true; });
  const lay = (b: Box) => stops.push(laySolids((a, put) => put(box(b), X, Y, Z, [-a.p[0] * MILE, -a.ft, a.p[1] * MILE])));
  const round = () => new Surroundings((a: XY, b: XY) => [b[0] - a[0], b[1] - a[1]]);
  it('asks everybody who has something, and can be switched off in one place', () => {
    lay([-20, 0, -20, 20, 25, 20]);
    const s = round(), to = () => s.move([0, -23 / MILE], 10, [0, 0, -10], 1 / 60, 10)[2];
    expect(to()).toBeGreaterThan(-2); expect(closest.ft).toBeLessThan(3.2);
    solidity.on = false;
    expect(to()).toBe(-10); expect(closest.ft).toBe(Infinity);
  });
  it('says what has no room', () => {
    lay([-20, 0, -20, 20, 25, 20]);
    const s = round();
    expect(s.tight([0, -22 / MILE], 6, 3)).toBe(true); expect(s.tight([0, -26 / MILE], 6, 3)).toBe(false); expect(s.tight([500, 0], 6, 3)).toBe(false);
  });
  it('asks nobody high over the land', () => {
    let asked = 0;
    stops.push(laySolids(() => { asked++; }));
    const s = round();
    s.move([0, 0], 9_000, [5, 0, 0], 1 / 60, 9_000); expect(asked).toBe(0);
    for (let i = 0; i < 30; i++) s.move([(i * 0.3) / MILE, 0], 50, [0.3, 0, 0], 1 / 60, 50);
    expect(asked).toBeLessThan(4);
  });
});
