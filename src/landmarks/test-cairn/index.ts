// A small example of the Landmark contract, used by the test world.
import { Group, Mesh, OctahedronGeometry, CylinderGeometry } from 'three/webgpu';
import type { Landmark } from '../../contracts';

const cairn: Landmark = {
  id: 'test-cairn', placeId: 'test-capital', sizeFt: 900,
  build(level, style) {
    const sides = [12, 8, 5][level];
    const tower = new Mesh(new CylinderGeometry(90, 150, 700, sides).translate(0, 350, 0), style.material('whitestone'));
    const top = new Mesh(new OctahedronGeometry(100).translate(0, 800, 0), style.material('glow'));
    return new Group().add(tower, top);
  },
};
export default cairn;
