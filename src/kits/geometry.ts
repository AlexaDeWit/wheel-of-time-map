// Turns the parts of the kits into shapes for the graphics card.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import type { Brought } from '../layers/settlements/shapes';
import type { Corners, Shaped } from './shapes';

function geometry({ at, shade }: Corners): BufferGeometry {
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('aBand', new BufferAttribute(shade, 1));
  g.computeVertexNormals();
  return g;
}
export const drawable = ({ fine, plain, apart }: Shaped): Brought => ({ fine: geometry(fine), plain: plain && geometry(plain), apart });
