// The flying beasts of the Seanchan, going round high over the towns they hold: gray, with ribbed wings and a long thin tail. One or
// two are up over Falme (TGH 29, 46). Over Ebou Dar Mat sees four, then more, on the day it is taken (ACoS 39), and later they carry
// messengers in and out (WH 18). How high they fly, how wide their rounds are, and how many are up on a plain day is ours.
import type { Ctx, Layer, StylePack, XY } from '../../contracts';
import { deadline } from '../../core/motion';
import type { Living } from '../../kits/beasts/living';
import type { Crowd, Person } from '../../people/crowd';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import type { When } from '../../story/when';

interface Sky { place: string; /** How many are up at a date. */ up(now: When): number; /** Feet over the town's foot, and from its middle, of the lowest round. */ high: number; wide: number }
const HELD: Partial<Record<string, number>> = { battle: 7, 'as-drawn': 2, return: 3, settled: 2 };
const SKIES: readonly Sky[] = [
  { place: 'falme', high: 1250, wide: 3300, up: (now) => (['battle', 'fog'].includes(stateOf('falme-day', now)) ? 2 : stateOf('falme-held', now) === 'as-drawn' ? 1 : 0) },
  { place: 'ebou-dar', high: 1100, wide: 4200, up: (now) => HELD[stateOf('ebou-dar-held', now)] ?? 0 },
];
/** At most over one town, and the miles from which they can be seen at all. */
export const MOST = 7;
const SEEN = 30;
/** How many are up at a place. */
export const aloft = (place: string, now: When): number => SKIES.find((s) => s.place === place)?.up(now) ?? 0;

let ctx: Ctx, skies: { sky: Sky; at: XY; foot: number }[] = [], flock: { crowd: Crowd; all: Person[]; life: Living } | null = null, asked = false, gone = true;
const spot = { x: 0, y: 0, z: 0 };

/** They are only made once somebody comes near, a little at a time. */
async function make(style: StylePack) {
  const mine = ctx, here = () => !gone && ctx === mine && ctx.style === style;
  const [{ Crowd, clothOf }, living, list] = await Promise.all([import('../../people/crowd'), import('../../kits/beasts/living'), import('../../kits/beasts/list')]), cloth = await clothOf(style.id);
  const beast = list.beastOf('raken'), steps = living.livingSteps(beast, ['fly', 'glide'], ['saddle']);
  let life: Living | undefined;
  while (!life) {
    if (!here()) return;
    for (const until = deadline(1.5); performance.now() < until && !life;) { const s = steps.next(); if (s.done) life = s.value; }
    await new Promise((r) => { setTimeout(r, 8); });
  }
  if (!here()) return;
  const crowd = new Crowd(ctx, style, cloth, life.bones), { id } = life.model, dyes = { ...life.dyes, a: living.dyeOf(beast.coats[0]) };
  // Ninety-four feet from tip to tip, and lower than a horse: by their height alone they would be gone while the wings still show.
  crowd.wide = 48 / beast.high; crowd.sparse = 0.2;
  await crowd.model(life.model);
  if (!here()) { crowd.dispose(); return; }
  flock = { crowd, life, all: Array.from({ length: MOST }, (_, i) => crowd.add({ model: id, x: 0, y: 0, z: 0, yaw: 0, tall: beast.high, girth: 1, move: 0, beat: 0, pace: 0, dyes, seed: 0.2 + i * 0.01, here: 0 })) };
}
function drop() { flock?.crowd.dispose(); flock = null; asked = false; }

const raken: Layer = {
  name: 'raken',
  init(c) {
    ctx = c; gone = false;
    skies = SKIES.flatMap((sky) => { const p = c.world.places.find((q) => q.id === sky.place); return p ? [{ sky, at: p.pos as XY, foot: 0 }] : []; });
  },
  update({ time }) {
    const { camera, space, style } = ctx, away = (at: XY) => { space.toScene(at, 0, spot); return Math.hypot(spot.x - camera.position.x, spot.z - camera.position.z, camera.position.y); };
    const near = skies.find((s) => away(s.at) < SEEN), up = near ? near.sky.up(story.now) : 0;
    if (near && up && !asked) { asked = true; const of = style; make(of).catch((e: unknown) => { console.warn(e); setTimeout(() => { if (ctx.style === of) asked = false; }, 5000); }); }
    if (!flock) return;
    const { crowd, all, life } = flock;
    if (near) {
      const { at, sky } = near;
      if (!near.foot || Math.random() < 0.01) near.foot = Math.max(0, ctx.terrain.elevFt(at));
      space.toScene(at, 0, crowd.at);
      all.forEach((p, i) => {
        // Every other one goes the other way round, and each has a round of its own, so none meets another.
        const r = sky.wide + i * 1000, way = i % 3 === 2 ? -1 : 1, flaps = (time / 14 + i * 0.4) % 1 < 0.35, act = life.acts[flaps ? 'fly' : 'glide'].round, a = (way * time * 46) / r + i * 2.6, y = near.foot + sky.high + ((i * 250) % 900) + 90 * Math.sin(time / 9 + i);
        Object.assign(p, { x: r * Math.cos(a), z: r * Math.sin(a), y: y * space.exaggeration, yaw: -a + (way < 0 ? Math.PI : 0), move: act.row, beat: (time / act.seconds) % 1, here: i < up ? 1 : 0 });
      });
    } else for (const p of all) p.here = 0;
    crowd.update(camera, 0);
  },
  restyle() { drop(); },
  dispose() { gone = true; drop(); skies = []; },
};
export default raken;
