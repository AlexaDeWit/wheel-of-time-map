import type { Object3D } from 'three/webgpu';
import type { Space, XY } from '../contracts';

interface Anchored { object: Object3D; pos: XY; elevFt: () => number }

/** Keeps objects at their place in the world as the origin and exaggeration change. */
export class Anchors {
  private items: Anchored[] = [];

  add(object: Object3D, pos: XY, elevFt: () => number) {
    this.items.push({ object, pos, elevFt });
  }
  clear() { this.items = []; }
  update(space: Space) {
    for (const { object, pos, elevFt } of this.items) {
      space.toScene(pos, elevFt(), object.position);
    }
  }
}
