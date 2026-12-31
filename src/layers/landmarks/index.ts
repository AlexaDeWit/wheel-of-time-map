// STUB, owned by the Landmarks piece. Finds each model by folder name and stands it on the ground.
// One level only for now: the real layer swaps levels by distance.
import type { Object3D } from 'three';
import { FEET_PER_MILE, type Ctx, type Landmark, type Layer, type StylePack } from '../../contracts';
import { Anchors } from '../../core/anchors';

const found = import.meta.glob<{ default: Landmark }>('../../landmarks/*/index.ts');
const anchors = new Anchors();
let ctx: Ctx;
let models: { landmark: Landmark; object: Object3D }[] = [];
let ready: Landmark[] = [];

function build(style: StylePack) {
  for (const { object } of models) object.removeFromParent();
  anchors.clear();
  models = ready.map((landmark) => {
    const place = ctx.world.places.find((p) => p.landmark === landmark.id)!;
    const object = landmark.build(0, style);
    anchors.add(object, place.pos, () => ctx.terrain.elevFt(place.pos), false);
    ctx.scene.add(object);
    return { landmark, object };
  });
}

const landmarks: Layer = {
  name: 'landmarks',
  async init(c) {
    ctx = c;
    // A place may name a landmark that nobody has modelled yet. That is normal.
    const paths = c.world.places.flatMap((p) => (p.landmark ? [`../../landmarks/${p.landmark}/index.ts`] : [])).filter((p) => p in found);
    ready = await Promise.all(paths.map(async (p) => (await found[p]()).default));
    build(c.style);
  },
  update() {
    anchors.update(ctx.space);
    for (const { object } of models) object.scale.setScalar(ctx.space.propScale / FEET_PER_MILE);
  },
  restyle: build,
  dispose() { for (const { object } of models) object.removeFromParent(); models = []; anchors.clear(); },
};
export default landmarks;
