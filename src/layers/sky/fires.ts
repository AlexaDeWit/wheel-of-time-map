// Great fires of the story whose smoke is seen from miles off: where they burn, and when. smoke.ts draws it.
import { Object3D } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { standingFt } from '../../core/ground';
import { LONE } from '../settlements/lone-places';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';

/** `during` is how its place, or the `subject` it names, stands while it burns: see src/story/changes.ts. `at`: feet east and south of what stands there. `wide`: feet from the
 *  middle of the fire to its edge. The smoke rises
 *  14 times as high. At Dumai's Wells it comes from one side of the ring, where many wagons burn. */
interface Fire { place: string; subject?: string; during: string; at: readonly [number, number]; wide: number; up: number }
const FIRES: readonly Fire[] = [
  { place: 'dumais-wells', during: 'battle', at: [-184, -30], wide: 15, up: 10 },
  // At Merrilor the house of command below the Knob, the grass on the slope of the Heights and along the bogs, and the palisade.
  ...([[5990, -4170, 14], [-9700, -6700, 34], [-11_250, -2300, 30], [10_340, -5200, 16]] as const).map(([x, z, wide]): Fire => ({ place: 'field-of-merrilor', subject: 'merrilor-camps', during: 'battle', at: [x, z], wide, up: 6 })),
];
let burning: { vent: Object3D; at: XY; fire: Fire }[] = [], ctx: Ctx;

export const fires = {
  init(c: Ctx) {
    ctx = c;
    burning = FIRES.flatMap((fire) => {
      const place = c.world.places.find((p) => p.id === fire.place);
      if (!place) return [];
      const [e, s] = LONE[fire.place]?.from ?? [0, 0], vent = new Object3D();
      vent.name = 'smoke-vent';
      vent.visible = false;
      vent.scale.setScalar(fire.wide / FEET_PER_MILE);
      c.scene.add(vent);
      return [{ vent, fire, at: [place.pos[0] + (e + fire.at[0]) / FEET_PER_MILE, place.pos[1] - (s + fire.at[1]) / FEET_PER_MILE] as XY }];
    });
  },
  update() {
    for (const { vent, at, fire } of burning) if ((vent.visible = stateOf(fire.subject ?? fire.place, story.now) === fire.during)) ctx.space.toScene(at, standingFt(ctx.terrain, at) + fire.up, vent.position);
  },
  dispose() { for (const { vent } of burning) vent.removeFromParent(); burning = []; },
};
