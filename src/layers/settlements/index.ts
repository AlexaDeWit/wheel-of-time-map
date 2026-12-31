// STUB, owned by the Settlements and plants piece. One box for each settlement, sized by importance.
import { BoxGeometry } from 'three';
import type { Layer } from '../../contracts';
import { scatter } from '../../core/scatter';

const TYPES = new Set(['city', 'town', 'village', 'inn', 'fortress', 'ruin', 'stedding']);
let boxes: ReturnType<typeof scatter>;
const settlements: Layer = {
  name: 'settlements',
  init(ctx) {
    const spots = ctx.world.places.filter((p) => TYPES.has(p.type) && !p.landmark).map((p) => ({ pos: p.pos, size: 0.6 / p.importance }));
    boxes = scatter(ctx, new BoxGeometry(1, 0.4, 1).translate(0, 0.2, 0), ctx.style.material('wall', { instanced: true }), spots);
  },
  update() { boxes.update(); },
  restyle(style) { boxes.mesh.material = style.material('wall', { instanced: true }); },
  dispose() { boxes.dispose(); },
};
export default settlements;
