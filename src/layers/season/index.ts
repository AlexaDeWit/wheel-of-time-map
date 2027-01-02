// The weather of the story's date. Of its own it draws only falling rain and snow, and lightning: it tells the shaders of the ground, of all that grows and of the sky how the
// land fares, and lets that come and go over a few seconds.
import { FEET_PER_MILE, type Ctx, type Layer } from '../../contracts';
import { setWeather, SUMMER, type Patch, type Weather } from '../../core/season';
import { story } from '../../story/date';
import { patchesOn, weatherOn } from '../../story/seasons';
import { makeFalling, shower, type Falling } from './falling';
import { makeThunder, type Thunder } from './thunder';

/** Seconds from winter to spring. Any faster and every tree in view would come into leaf at a blow. */
const THAW = 2.5;
const KEYS = Object.keys(SUMMER) as (keyof Weather)[];
const ease = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** Who asks for less motion gets the grey sky without the drops. */
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
/** How grey the sky is while it pours. */
const POURS = 0.85;
let falling: Falling | undefined, thunder: Thunder | undefined, raining = 0;
let ctx: Ctx, as: Weather = { ...SUMMER };
/** How much of its full size each patch has, so that it spreads from its place and draws back to it. */
const patches = new Map<string, Patch & { full: number; over?: number }>();

const layer: Layer = {
  name: 'season',
  init(c) { ctx = c; as = weatherOn(story.now); raining = 0; falling = makeFalling(c); thunder = makeThunder(c); },
  update({ dt, time, altitudeMiles }) {
    const to = weatherOn(story.now), by = dt / THAW, towards = (from: number, end: number, step: number) => from + Math.max(-step, Math.min(step, end - from));
    // On the way to summer the south stays spared, or it would go brown for a moment.
    if (!to.dead) to.mild = as.mild;
    for (const k of KEYS) as[k] = towards(as[k], to[k], by);
    const now = patchesOn(story.now);
    for (const { place, kind, miles, over, by: [east, north] = [0, 0] } of now) if (!patches.has(place + kind)) { const at = ctx.world.places.find((p) => p.id === place); if (at) patches.set(place + kind, { pos: [at.pos[0] + east, at.pos[1] + north], kind, miles: 0, full: miles, over }); }
    for (const [id, p] of patches) { p.miles = towards(p.miles, now.some((n) => n.place + n.kind === id) ? p.full : 0, by * p.full); if (!p.miles) patches.delete(id); if (p.over) p.above = (ctx.terrain.elevFt(p.pos) + p.over) / FEET_PER_MILE; }
    const here = setWeather(as, ctx.space.origin, ctx.flight.pos, [...patches.values()]), u = ctx.style.uniforms as Partial<Record<string, { value: number }>>;
    // Each time it starts to rain, it starts with a shower.
    raining = here.fall > 0.01 ? raining + dt : 0;
    const falls = here.fall * shower(raining), up = Math.max(0, ctx.camera.position.y - ctx.terrain.elevFt(ctx.flight.pos) / FEET_PER_MILE);
    // From above the clouds it is a map again, and sooner for a shower, which comes and goes.
    if (u.uGloom) u.uGloom.value = Math.max(here.gloom * (1 - ease(4, 20, altitudeMiles)), falls * POURS * (1 - ease(1, 5, up)));
    if (u.uFall) u.uFall.value = falls * (1 - ease(0.35, 2, up));
    // Snow falls wherever snow lies, and rain where it doesn't.
    falling?.update(dt, calm?.matches ? 0 : falls, ease(0.25, 0.5, here.snow), up, here.gale);
    // Between two showers it only mutters, and the sky is lighter.
    thunder?.update(time, here.thunder * (here.fall > 0.01 ? 0.3 + 0.7 * shower(raining) : 1), falls, up);
  },
  restyle(style) { falling?.restyle(style); thunder?.restyle(style); },
  dispose() { falling?.dispose(); thunder?.dispose(); falling = thunder = undefined; setWeather(SUMMER, [0, 0], [0, 0]); },
};
export default layer;
