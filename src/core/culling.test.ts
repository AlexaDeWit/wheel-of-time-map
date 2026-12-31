import { PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { Group, Terrain, WorldMeta, XY } from '../contracts';
import { SkylineCulling } from './culling';
import { MovingSpace } from './space';

/** Flat ground at 600 ft with a ridge running east to west, 5 miles north of the camera. */
let ridgeFt = 9000;
let refined = (..._: [number, number, number, number]) => {};
const terrain = {
  elevFt: ([, y]: XY) => 600 + Math.max(0, ridgeFt * (1 - Math.abs(y - 5) / 2)),
  onRefine: (cb: typeof refined) => { refined = cb; return () => {}; },
} as Terrain;
const lap = 21900, meta = { xMin: -lap / 2, xMax: lap / 2 } as WorldMeta;

function look(from: XY, clearFt = 60) {
  const space = new MovingSpace(meta), camera = new PerspectiveCamera(55, 1.6, 0.002, 400);
  space.origin = from;
  camera.position.set(0, (600 / 6000) * space.exaggeration + clearFt / 6000, 0); // facing north, level
  camera.updateMatrixWorld();
  const culling = new SkylineCulling(space, terrain, lap);
  const frames = (n = 60) => { for (let i = 0; i < n; i++) { culling.update(camera, clearFt / 6000); culling.sees(village([from[0], from[1] + 1])); } culling.update(camera, clearFt / 6000); };
  frames();
  return { culling, frames, camera };
}
const village = (pos: XY): Group => ({ pos, radiusMiles: 0.2, groundFt: [600, 600], sizeFt: 60 });

describe('ctx.culling', () => {
  // The second start puts the village on the far side of the seam.
  it.each<XY>([[0, 0], [lap / 2 - 0.01, 0]])('hides what is behind a ridge, from %s', (...from) => {
    const { culling } = look(from as XY), [x] = from;
    expect(culling.sees(village([x + 0.5, 1.5]))).toBe(true);
    expect(culling.sees(village([x + 0.5, 12]))).toBe(false);
    expect(culling.stats.hidden).toBe(1);
    expect(culling.sees({ ...village([x + 0.5, 12]), sizeFt: 90_000 })).toBe(true); // tall enough to look over it
    expect(culling.sees(village([x, -3]))).toBe(false); // behind the camera
    expect(culling.stats.offScreen).toBe(1);
  });

  it('notices when the ground changes', () => {
    const { culling, frames } = look([0, 0]);
    try {
      ridgeFt = 0;
      refined(-50, -50, 50, 50);
      frames();
      expect(culling.sees(village([0.5, 12]))).toBe(true);
    } finally { ridgeFt = 9000; }
  });

  it('hides a house behind a terrace until the terrace goes', () => {
    const { culling, frames } = look([0, 0], 10), house: Group = { pos: [0, 0.2], radiusMiles: 0.004, groundFt: [600, 600], sizeFt: 25 };
    expect(culling.sees(house)).toBe(true);
    const remove = culling.addSolids([{ pos: [0, 0.03], widthFt: 300, depthFt: 40, turn: 0, groundFt: 600, heightFt: 25 }]);
    frames(1);
    expect(culling.sees(house)).toBe(false);
    remove();
    frames(1);
    expect(culling.sees(house)).toBe(true);
  });

  it('hides nothing from under the ground', () => {
    const { culling } = look([0, 0], -30);
    expect(culling.sees(village([0.5, 12]))).toBe(true);
  });
});
