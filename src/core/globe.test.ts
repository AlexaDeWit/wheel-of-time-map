import { afterEach, describe, expect, it } from 'vitest';
import type { XY } from '../contracts';
import { Rig } from '../flight/rig';
import table from '../../world/skeleton/globe.json';
import meta from '../../world/skeleton/meta.json';
import places from '../../world/skeleton/places.json';
import { bent, Globe, plainTable, useGlobe } from './globe';

const world = { ...meta, tiles: {}, spots: [], release: 0, minZoom: 0, maxZoom: 4 } as any;
const g = new Globe(world, table), LAP = meta.xMax - meta.xMin;
const pos = (id: string) => (places as { id: string; pos: number[] }[]).find((p) => p.id === id)!.pos as unknown as XY;
const miles = (a: XY, b: XY) => { const [p, q] = [g.at(...a), g.at(...b)]; return g.radius * Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])); };
afterEach(() => useGlobe(null));

describe('the layout on the globe', () => {
  it('keeps the distances of the Westlands', () => {
    for (const [a, b] of [['tar-valon', 'caemlyn'], ['caemlyn', 'illian-city'], ['tar-valon', 'cairhien-city'], ['caemlyn', 'tear-city'], ['falme', 'illian-city'], ['caemlyn', 'emonds-field']]) {
      const [p, q] = [pos(a), pos(b)], flat = Math.hypot(p[0] - q[0], p[1] - q[1]);
      expect(Math.abs(miles(p, q) / flat - 1), `${a} to ${b}`).toBeLessThan(0.035);
    }
  });
  it('closes at the seam and at the poles, and never folds', () => {
    for (let y = -8000; y <= 2300; y += 500) {
      expect(Math.hypot(...[0, 1, 2].map((i) => g.at(meta.xMin, y)[i] - g.at(meta.xMax, y)[i]))).toBeLessThan(1e-7);
      for (let x = meta.xMin; x < meta.xMax; x += 100) {
        const n = g.at(x, y), e = g.at(x + 5, y), s = g.at(x, y + 5), [a, b] = [e, s].map((v) => v.map((c, i) => c - n[i]));
        const area = n[0] * (a[1] * b[2] - a[2] * b[1]) + n[1] * (a[2] * b[0] - a[0] * b[2]) + n[2] * (a[0] * b[1] - a[1] * b[0]);
        expect(area).toBeGreaterThan(0);
      }
    }
    for (const x of [-15000, -4000, 0, 3000]) expect(g.at(x, meta.yMax)[1]).toBeCloseTo(1, 6);
  });
});

describe('moving over the globe', () => {
  it('finds the place of a direction again', () => {
    for (let x = meta.xMin + 50; x < meta.xMax; x += 977) for (let y = -8300; y < 2430; y += 611) {
      const n = g.at(x, y), p = g.find(n, [x + 200, y - 150]), m = g.at(...p);
      expect(Math.hypot(m[0] - n[0], m[1] - n[1], m[2] - n[2]) * g.radius, `${x}, ${y}`).toBeLessThan(0.001);
    }
  });
  it('flies straight over a pole and down the other side', () => {
    let p: XY = [0, 2300], heading = 0;
    for (let i = 0; i < 60; i++) { const h = (heading * Math.PI) / 180, m = g.move(p, 5 * Math.sin(h), 5 * Math.cos(h)); p = m.p; heading += m.turn; }
    expect(p[1]).toBeCloseTo(2 * meta.yMax - 2600, -1);
    expect(Math.abs(p[0])).toBeGreaterThan(LAP / 2 - 60);
    expect(Math.abs((((heading % 360) + 360) % 360) - 180)).toBeLessThan(1);
  });
  it('stays put near a pole, and glides straight on over it', () => {
    for (const y of [meta.yMax - 19, meta.yMax - 3, meta.yMin + 15]) expect(Math.abs(g.find(g.at(300, y), [300, y])[1] - y), `${y}`).toBeLessThan(1e-4);
    const rig = new Rig(world, () => 0, () => false, g), idle = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
    rig.place([0, meta.yMax - 100], 200, 0, -40);
    rig.release(0, 800);
    for (let i = 0; i < 240; i++) rig.step(1 / 60, idle);
    expect(Math.abs(rig.pos[0])).toBeGreaterThan(LAP / 2 - 60);
    expect(rig.pos[1]).toBeLessThan(meta.yMax - 200);
  });
  it('takes long trips the shortest way, without a jolt', async () => {
    const idle = { ahead: 0, side: 0, turn: 0, climb: 0, nod: 0, fast: 1 };
    // The last one goes right by the north pole.
    for (const [a, b, land] of [[pos('caemlyn'), pos('tar-valon')], [pos('falme'), [-13000, -1500]], [pos('tear-city'), pos('seandar'), 90], [[0, 1700], [-10950, 1750]]] as [XY, XY, number?][]) {
      const rig = new Rig(world, () => 0, () => false, g);
      rig.place(a, 5, 40, -40);
      void rig.flyTo(b, { altitudeMiles: 5, land });
      const up = () => { const f = g.footing(rig.pos), h = (rig.heading * Math.PI) / 180; return [0, 1, 2].map((i) => f.east[i] * Math.sin(h) + f.north[i] * Math.cos(h)); };
      let far = 0, sharpest = 0, was = rig.pos, ahead = up();
      for (let i = 0; i < 900 && rig.travelling; i++) {
        rig.step(1 / 60, idle);
        const now = up();
        far += miles(was, rig.pos);
        sharpest = Math.max(sharpest, (Math.acos(Math.min(1, ahead[0] * now[0] + ahead[1] * now[1] + ahead[2] * now[2])) * 180) / Math.PI);
        was = rig.pos; ahead = now;
      }
      expect(rig.travelling).toBe(false);
      expect(miles(rig.pos, b)).toBeLessThan(1e-3);
      expect(Math.abs(rig.heading - (land ?? 40))).toBeLessThan(1e-6);
      expect(far / miles(a, b)).toBeLessThan(1.001);
      expect(sharpest, `${a} to ${b}`).toBeLessThan(6);
    }
  });
  it('sends a step of a foot where it should go', () => {
    const p = pos('caemlyn'), step = 1 / 6000, q = g.move(p, step, 0).p, [east, north] = g.between(p, q);
    expect(east / step).toBeCloseTo(1, 3);
    expect(Math.abs(north / step)).toBeLessThan(1e-3);
  });
  it('finds its way back to a place close to a pole', () => {
    for (const globe of [g, new Globe(world, plainTable())]) for (const pole of [world.equatorY + LAP / 4, world.equatorY - LAP / 4]) for (const d of [300, 60, 21, 15, 5, 1, 0.1]) for (let k = 0; k < 20; k++) {
      const p: XY = [-LAP / 2 + (k + 0.3) * (LAP / 20), pole - Math.sign(pole - world.equatorY) * d], q = globe.find(globe.at(...p), [p[0] + 400, p[1]]);
      const [a, b] = [globe.at(...p), globe.at(...q)];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * globe.radius, `${d} miles from the pole`).toBeLessThan(0.01);
    }
  });
  it('holds the ground under a finger', () => {
    const rig = new Rig(world, () => 0, () => false, g);
    for (const [height, pitch] of [[1, -40], [300, -50], [5000, -75], [12000, -88]]) {
      rig.place([-300, -700], height, 30, pitch);
      const held = rig.grip(0.2, -0.3);
      rig.put(held, -0.1, 0.1);
      const now = rig.grip(-0.1, 0.1);
      expect(miles(held.p, now.p) / height, `${height} miles up`).toBeLessThan(0.002);
    }
  });
});

describe('what is drawn', () => {
  it('moves near things hardly at all, and hides the far side', () => {
    useGlobe(g);
    g.settle([0, 0], { x: 0.5, y: 0.01, z: 0.2 });
    const near = bent({ x: 0.51, y: 0.012, z: 0.19 });
    expect(Math.hypot(near.x - 0.51, near.y - 0.012, near.z - 0.19)).toBeLessThan(0.0005);
    expect(g.behind(g.seen(-13000, -1600, 0, { x: 0, y: 0, z: 0 }))).toBe(true);
    expect(g.behind(g.seen(3, 3, 0, { x: 0, y: 0, z: 0 }))).toBe(false);
  });
  it('has the curve that the same sums near the camera give', () => {
    g.look([-300, -700], 0);
    const u = g.uniforms, at = g.seen(-280, -710, 0, { x: 0, y: 0, z: 0 }), dx = 20, dz = 10;
    for (const k of ['x', 'y', 'z'] as const) {
      const sum = u.uX.value[k] * dx + u.uZ.value[k] * dz + (u.uXX.value[k] * dx * dx + u.uZZ.value[k] * dz * dz) / 2 + u.uXZ.value[k] * dx * dz;
      expect(Math.abs(sum - at[k])).toBeLessThan(0.002);
    }
  });
  it('works without a layout', () => {
    const plain = new Globe(world, plainTable());
    expect(Math.asin(plain.at(0, 0)[1]) * 180 / Math.PI).toBeCloseTo((3040 / LAP) * 360, 0);
  });
});
