import { Mesh, type Object3D } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Line } from '../../contracts';
import { Instances } from '../../core/shader';
import { frameAt, putModel } from '../../core/hull';
import { slide, Soup, type V } from '../../core/solids';
import { buildNow, deckUnder, groundData, isSolid, seatNow, type PlacedLandmark } from '../../landmarks/kit';
import neutral from '../../styles/neutral';
import { Footing, levelFor, modelToWorld, standAt, worldToModel } from './place';

const models = import.meta.glob<{ default: PlacedLandmark }>('../../landmarks/*/index.ts', { eager: true });
const flatLand = { levelFt: 500, at: () => 500 };
function count(root: Object3D) {
  let calls = 0, triangles = 0, bad = 0;
  root.traverse((o) => {
    seatNow(o, flatLand);
    if (!(o instanceof Mesh)) return;
    calls++;
    const { index, attributes: { position, normal } } = o.geometry;
    triangles += ((index ?? position).count / 3) * (o instanceof Instances ? o.geometry.instanceCount : 1);
    for (const v of [...position.array, ...(normal?.array ?? []), ...(o instanceof Instances ? o.matrices : [])]) if (!Number.isFinite(v)) bad++;
  });
  return { calls, triangles, bad };
}

describe('landmark models', () => {
  it.each(Object.values(models).map((m) => [m.default.id, m.default] as const))('%s stays within its share', (_id, l) => {
    for (const [level, most] of [[0, 30_000], [1, 12_000], [2, 2_500]] as const) {
      const { calls, triangles, bad } = count(buildNow(l, level, neutral, false));
      expect(bad).toBe(0);
      // One with rooms brings the buildings round their doors from the kits, each stuff by itself.
      expect(calls).toBeLessThanOrEqual((l as PlacedLandmark).rooms ? [24, 8, 8][level] : 6);
      expect(triangles).toBeLessThanOrEqual(most);
    }
    console.log(l.id, count(buildNow(l, 0, neutral, true)));
    expect(count(buildNow(l, 0, neutral, true)).triangles).toBeLessThanOrEqual((l as PlacedLandmark).rooms ? 270_000 : 200_000);
  });
  it('gives Dragonmount a vent for the style to smoke from, at every level', () => {
    const l = models['../../landmarks/dragonmount/index.ts'].default;
    for (const level of [0, 1, 2] as const) {
      const vent = buildNow(l, level, neutral).getObjectByName('smoke-vent')!;
      seatNow(vent, flatLand);
      expect(vent.scale.x).toBeGreaterThan(0);
      expect(groundData(vent).rideFt).toBeGreaterThan(15_000);
    }
  });
});

describe('placing', () => {
  const river: Line = { id: 'r', name: 'r', type: 'river', importance: 1, confidence: 'high', points: [[0, 10, 9, 0.5], [0, -10, 1, 1.5]] };
  const bridge = models['../../landmarks/white-bridge/index.ts'].default, stone = models['../../landmarks/stone-of-tear/index.ts'].default;
  it('sets a bridge across the river with its near end on the town side', () => {
    for (const side of [1, -1]) {
      const s = standAt(bridge, [side * 2, 0], [river], 21900), foot = modelToWorld(s, 6000, 0);
      expect(s.pos).toEqual([0, 0]);
      expect(foot[0] * side).toBeGreaterThan(0.9);
      expect(foot[1]).toBeCloseTo(0);
      expect(s.grow).toBeGreaterThan(1);
    }
  });
  it('keeps a bridge at its place when no river is near', () => expect(standAt(bridge, [50, 0], [river], 21900).pos).toEqual([50, 0]));
  it('follows a river over the seam and never across the whole world', () => {
    const over: Line = { ...river, points: [[10949, 0, 9, 0.5], [-10949, 0, 1, 0.5]] };
    expect(standAt(stone, [0, 3], [over], 21900).turn).toBe(0);
    expect(standAt(bridge, [-10949.5, 1], [over], 21900).pos[1]).toBeCloseTo(0);
  });
  it('turns the docks of the Stone to the river', () => {
    const s = standAt(stone, [2, 1], [river], 21900);
    expect(modelToWorld(s, -6000, 0)[0]).toBeCloseTo(1);
    expect(s.pos).toEqual([2, 1]);
  });
  it('swaps levels without flicker', () => {
    expect(levelFor(1, 1, null)).toBe(0);
    expect(levelFor(4.6, 1, null)).toBe(1);
    expect(levelFor(4.6, 1, 0)).toBe(0);
    expect(levelFor(500, 1, 1)).toBe(2);
  });
});

describe('ground laid by a model', () => {
  it('goes from the world to the model and back, also across the seam', () => {
    const stand = { pos: [100, -20] as const, turn: 0.7, grow: 1.5 }, [x, y] = modelToWorld(stand, 900, -400);
    for (const lap of [0, 21900]) {
      const back = worldToModel(stand, [x + lap, y], 21900);
      expect(back[0]).toBeCloseTo(900, 3);
      expect(back[1]).toBeCloseTo(-400, 3);
    }
  });
  it('reads the height of a slope, and nothing beside it', () => {
    const pos = [0, 0, 0, 100, 50, 0, 0, 0, 100, 100, 50, 100], ground = new Footing(pos, [0, 2, 1, 1, 2, 3]);
    expect(ground.at(20, 30)).toBeCloseTo(10);
    expect(ground.at(90, 80)).toBeCloseTo(45);
    expect(ground.at(101, 50)).toBeNull();
  });
  it.each(Object.entries(models))('answers in the middle of %s', (_path, { default: l }) => {
    buildNow(l, 0, neutral).traverse((o) => {
      const g = (o as Mesh).geometry;
      if (!g?.index) return;
      const h = new Footing(g.attributes.position.array, g.index.array).at(0, 0);
      expect(h === null || Number.isFinite(h)).toBe(true);
    });
  });
});

it('lets one stand on a terrace, and keeps people on foot from stepping off it', () => {
  const deck = { x: [0, 200], z: [-100, 100], y: 750, open: '-z', gaps: [{ x: 0, z: 0, r: 9 }] } as const, on = (x: number, z: number, ft: number) => deckUnder(deck, x, z, ft);
  expect(on(50, 0, 756)).toEqual({ floorFt: 750, roofFt: Infinity });
  expect(on(50, 0, 300)).toBeNull(); // far below, in the town
  expect(on(50, 0, 2_000)).toBeNull(); // high above
  expect(on(205, 0, 756)?.wall).toBe(true);
  expect(on(205, 0, 775)).toBeNull(); // who flies goes over
  expect(on(-4, 0, 756)).toBeNull(); // the doorway
  expect(on(50, -105, 756)).toBeNull(); // the open side
});

describe('what is solid of a model', () => {
  const turn = 0.7, c = Math.cos(turn), s = Math.sin(turn);
  /** Flies a model that stands turned at 500 ft above the sea, from one point of its own axes towards another, in feet. Gives where that ends. */
  function fly(id: string, from: V, to: V, seconds: number): V {
    const l = models[`../../landmarks/${id}/index.ts`].default, top = buildNow(l, 0, neutral, true), world = ([x, y, z]: V): V => [x * c + z * s, y, z * c - x * s], far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), [vx, vy, vz] = world([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
    top.traverse((o) => seatNow(o, flatLand));
    let p = world(from);
    for (let i = 0, n = Math.round(seconds * 60); i < n; i += 30) { // what is near is asked for twice a second
      const soup = new Soup(), a = { p: [p[0] / 6000, -p[2] / 6000] as [number, number], ft: 500 + p[1], reach: 60 + (far / seconds) * 0.5 };
      putModel(top, frameAt(a, [0, 0], 500, 100, 1, turn), a, soup.put(a.reach), isSolid);
      let q: V = [0, 0, 0];
      for (let k = 0; k < 30; k++) q = slide(soup, q, [vx / n, vy / n, vz / n], 1 / 60);
      p = [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
    }
    return [p[0] * c - p[2] * s, p[1], p[2] * c + p[0] * s];
  }
  it('lets nobody through the White Bridge from above, and everybody under it', () => {
    expect(fly('white-bridge', [300, 500, 3], [300, 0, 3], 6)[1]).toBeGreaterThan(250);
    const [, y, z] = fly('white-bridge', [60, 120, 400], [60, 120, -400], 8);
    expect(z).toBeLessThan(-300); expect(y).toBeCloseTo(120, -1);
  });
  it('stops whoever flies at the White Tower or the Stone', () => {
    expect(fly('white-tower', [700, 300, 0], [-100, 300, 0], 8)[0]).toBeGreaterThan(40);
    expect(fly('stone-of-tear', [3000, 150, 0], [0, 150, 0], 12)[0]).toBeGreaterThan(200);
  });
  it('is all but its ground, its air and its caves', () => {
    for (const { default: l } of Object.values(models)) {
      let solid = 0, rest = 0;
      buildNow(l, 0, neutral, true).traverse((o) => { if (!(o instanceof Mesh)) return; if (isSolid(o)) solid++; else if (!groundData(o).soft) rest++; });
      expect(solid + rest, l.id).toBeGreaterThan(0);
      if (l.id !== 'dragonmount') expect(solid, l.id).toBeGreaterThan(0); // that is all ground
    }
  });
});
