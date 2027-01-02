// The season of the story's date. It draws nothing: it tells the shaders of the ground and of all that grows how deep the
// winter is, and lets it come and go over a few seconds.
import type { Ctx, Layer } from '../../contracts';
import { setWinter } from '../../core/season';
import { story } from '../../story/date';
import { winterOn } from '../../story/seasons';

/** Seconds from winter to spring. Any faster and every tree in view would come into leaf at a blow. */
const THAW = 2.5;
let ctx: Ctx, deep = 0;

const layer: Layer = {
  name: 'season',
  init(c) { ctx = c; deep = winterOn(story.now); },
  update({ dt }) {
    const to = winterOn(story.now), by = dt / THAW;
    deep += Math.max(-by, Math.min(by, to - deep));
    setWinter(deep, ctx.space.origin, ctx.flight.pos);
  },
  restyle() {},
  dispose() { setWinter(0, [0, 0], [0, 0]); },
};
export default layer;
