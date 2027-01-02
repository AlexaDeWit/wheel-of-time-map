// Smoke over towns that burn: a few vents for smoke.ts at each place that src/story/towns.ts says is burning.
import { Group, Object3D } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { fateOf, SMOKING } from '../../story/towns';
import { story } from '../../story/date';
import { hashText, seeded } from '../settlements/random';
import { radiusFt } from '../settlements/size';

let ctx: Ctx, anchors = new Anchors(), stop = () => {};
const group = new Group();

function light() {
  group.clear(); anchors = new Anchors();
  for (const id of SMOKING) {
    const { smoke } = fateOf(id, story.now), place = smoke && ctx.world.places.find((p) => p.id === id);
    if (!place) continue;
    const rng = seeded(hashText(id)), R = radiusFt(place) / MILE, [count, feet] = smoke, turn = rng() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2, r = R * (0.25 + 0.4 * rng()), vent = new Object3D(), pos = [place.pos[0] + r * Math.cos(a), place.pos[1] + r * Math.sin(a)] as const;
      vent.name = 'smoke-vent';
      vent.scale.setScalar((feet * (0.7 + 0.6 * rng())) / MILE);
      group.add(vent);
      anchors.add(vent, [pos[0], pos[1]], () => ctx.terrain.elevFt([pos[0], pos[1]]));
    }
  }
}
export const fires = {
  init(c: Ctx) { ctx = c; c.scene.add(group); light(); stop = story.on((_, settled) => { if (settled) light(); }); },
  update() { anchors.update(ctx.space); },
  dispose() { stop(); group.clear(); group.removeFromParent(); },
};
