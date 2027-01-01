// Turns the parts of the kits into shapes for the graphics card.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import type { Brought } from '../layers/settlements/shapes';
import type { Corners, Shaped } from './shapes';

const geometry = ({ at, out, shade }: Corners): BufferGeometry => new BufferGeometry()
  .setAttribute('position', new BufferAttribute(at, 3)).setAttribute('normal', new BufferAttribute(out, 3)).setAttribute('aBand', new BufferAttribute(shade, 1));
export const drawable = ({ fine, plain, apart }: Shaped): Brought => ({ fine: geometry(fine), plain: plain && geometry(plain), apart });
