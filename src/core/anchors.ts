import type { Object3D } from 'three/webgpu';
import type { Space, XY } from '../contracts';

interface Anchored { object: Object3D; pos: XY; elevFt: () => number; propSized: boolean }

/** Keeps objects at their place in the world as the origin, exaggeration and prop scale change. */
export class Anchors {
  private items: Anchored[] = [];

  /** `propSized` objects are modelled in miles and grow with space.propScale. */
  add(object: Object3D, pos: XY, elevFt: () => number, propSized: boolean) {
    this.items.push({ object, pos, elevFt, propSized });
  }
  clear() { this.items = []; }
  update(space: Space) {
    for (const { object, pos, elevFt, propSized } of this.items) {
      space.toScene(pos, elevFt(), object.position);
      if (propSized) object.scale.setScalar(space.propScale);
    }
  }
}
