// STUB, owned by the Settlements and plants piece. A few cones in each forest. The real layer follows tree cover in the tiles.
import { ConeGeometry } from 'three';
import type { Layer } from '../../contracts';
import { scatter } from '../../core/scatter';

let trees: ReturnType<typeof scatter>;
const vegetation: Layer = {
  name: 'vegetation',
  init(ctx) {
    const spots = ctx.world.regions.filter((r) => r.type === 'forest').slice(0, 20).flatMap((r) =>
      Array.from({ length: 40 }, (_, i) => ({
        pos: [r.labelAt[0] + 4 * Math.sqrt(i) * Math.cos(i * 2.4), r.labelAt[1] + 4 * Math.sqrt(i) * Math.sin(i * 2.4)] as const, size: 0.2,
      })));
    trees = scatter(ctx, new ConeGeometry(0.4, 1, 6).translate(0, 0.5, 0), ctx.style.material('leaf', { instanced: true }), spots);
  },
  update() { trees.update(); },
  restyle(style) { trees.mesh.material = style.material('leaf', { instanced: true }); },
  dispose() { trees.dispose(); },
};
export default vegetation;
