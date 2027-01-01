import { PerspectiveCamera } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { WorldMeta } from '../contracts';
import { MovingSpace } from './space';
import { parseTileKey, tileKey, tileParent } from './tiles';

const meta = { xMin: -10950, xMax: 10950 } as WorldMeta;

describe('space', () => {
  it('draws heights at their real size from everywhere', () => {
    const s = new MovingSpace(meta), camera = new PerspectiveCamera();
    for (const y of [0.01, 5, 300, 9000]) {
      camera.position.y = y;
      s.follow(camera);
      expect(s.toScene([0, 0], 30_000).y).toBe(5);
    }
  });
  it('goes to the scene and back, north being -z', () => {
    const s = new MovingSpace(meta);
    s.origin = [100, 50];
    expect(s.toScene([110, 70], 6000)).toEqual({ x: 10, y: 1, z: -20 });
    expect(s.toWorld(10, -20)).toEqual([110, 70]);
  });
  it('sees across the seam', () => {
    const s = new MovingSpace(meta);
    s.origin = [10900, 0];
    expect(s.toScene([-10900, 0]).x).toBe(100);
    expect(s.toWorld(100, 0)[0]).toBe(-10900);
  });
  it('rebases without moving anything relative to the camera, on a full lap', () => {
    const s = new MovingSpace(meta), cam = new PerspectiveCamera();
    let travelled = 0;
    s.onRebase((dx) => { travelled += dx; });
    cam.position.set(0, 10, 0);
    for (let i = 0; i < 219; i++) {
      cam.position.x += 100;
      const before = s.toWorld(cam.position.x, cam.position.z);
      s.follow(cam);
      const after = s.toWorld(cam.position.x, cam.position.z);
      expect(after[0]).toBeCloseTo(before[0], 6);
      expect(Math.abs(cam.position.x)).toBeLessThan(256);
    }
    expect(travelled + cam.position.x).toBeCloseTo(21900, 6);
    expect(s.toWorld(cam.position.x, 0)[0]).toBeCloseTo(0, 6);
  });
  it('keeps the origin close to someone in a street, on whole miles', () => {
    const s = new MovingSpace(meta), cam = new PerspectiveCamera();
    cam.position.set(-100.3, 0.3, 40.8);
    s.follow(cam, 1);
    expect(cam.position.x).toBe(-100.3); // from a mile up that is near enough
    s.follow(cam, 0.001);
    expect(Math.hypot(cam.position.x, cam.position.z)).toBeLessThan(1);
    expect(s.origin.every(Number.isInteger)).toBe(true);
    expect(s.toWorld(cam.position.x, cam.position.z)[0]).toBeCloseTo(-100.3, 6);
  });
});

describe('tile addresses', () => {
  it('handles negative tiles', () => {
    expect(tileParent({ z: 3, tx: -1, ty: -3 })).toEqual({ z: 2, tx: -1, ty: -2 });
    expect(tileKey(parseTileKey('4/-3/2'))).toBe('4/-3/2');
  });
});
