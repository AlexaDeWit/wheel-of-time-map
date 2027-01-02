// The weather of the story's date. It draws nothing: it tells the shaders of the ground, of all that grows and of the sky how the
// land fares, and lets that come and go over a few seconds.
import type { Ctx, Layer } from '../../contracts';
import { setWeather, SUMMER, type Patch, type Weather } from '../../core/season';
import { story } from '../../story/date';
import { patchesOn, weatherOn } from '../../story/seasons';

/** Seconds from winter to spring. Any faster and every tree in view would come into leaf at a blow. */
const THAW = 2.5;
const KEYS = Object.keys(SUMMER) as (keyof Weather)[];
let ctx: Ctx, as: Weather = { ...SUMMER };
/** How much of its full size each patch has, so that it spreads from its place and draws back to it. */
const patches = new Map<string, Patch & { full: number }>();

const layer: Layer = {
  name: 'season',
  init(c) { ctx = c; as = weatherOn(story.now); },
  update({ dt, altitudeMiles }) {
    const to = weatherOn(story.now), by = dt / THAW, towards = (from: number, end: number, step: number) => from + Math.max(-step, Math.min(step, end - from));
    // On the way to summer the south stays spared, or it would go brown for a moment.
    if (!to.dead) to.mild = as.mild;
    for (const k of KEYS) as[k] = towards(as[k], to[k], by);
    const now = patchesOn(story.now);
    for (const { place, kind, miles } of now) if (!patches.has(place + kind)) { const at = ctx.world.places.find((p) => p.id === place); if (at) patches.set(place + kind, { pos: at.pos, kind, miles: 0, full: miles }); }
    for (const [id, p] of patches) { p.miles = towards(p.miles, now.some((n) => n.place + n.kind === id) ? p.full : 0, by * p.full); if (!p.miles) patches.delete(id); }
    const here = setWeather(as, ctx.space.origin, ctx.flight.pos, [...patches.values()]), u = ctx.style.uniforms as Partial<Record<string, { value: number }>>;
    // From above the clouds it is a map again.
    if (u.uGloom) u.uGloom.value = here.gloom * (1 - Math.min(1, Math.max(0, (altitudeMiles - 4) / 16)));
  },
  restyle() {},
  dispose() { setWeather(SUMMER, [0, 0], [0, 0]); },
};
export default layer;
