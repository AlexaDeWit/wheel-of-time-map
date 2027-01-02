// Smoke of the story's great fires, seen from miles off: where it rises, and when. smoke.ts draws it, from every vent in the scene.
import { Group, Object3D } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { standingFt } from '../../core/ground';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import { fateOf, SMOKING } from '../../story/towns';
import { LONE } from '../settlements/lone-places';
import { hashText, seeded } from '../settlements/random';
import { radiusFt } from '../settlements/size';

/** Single fires. `during` is how its place stands while it burns: see src/story/changes.ts. `at`: feet east and south of what
 *  stands there. `wide`: feet from the middle of the fire to its edge. The smoke rises 14 times as high. At Dumai's Wells it
 *  comes from one side of the ring, where many wagons burn. Towns that burn are in src/story/towns.ts instead. */
interface Fire { place: string; /** What to ask for its state, if not the place. */ subject?: string; during: string; at: readonly [number, number]; wide: number; up: number }
const FIRES: readonly Fire[] = [
  { place: 'dumais-wells', during: 'battle', at: [-184, -30], wide: 15, up: 10 },
  // At Merrilor the house of command below the Knob, the grass on the slope of the Heights and along the bogs, and the palisade.
  ...([[7990, -170, 14], [-7700, -2700, 34], [-9250, 1700, 30], [12_340, -1200, 16]] as const).map(([x, z, wide]): Fire => ({ place: 'field-of-merrilor', subject: 'merrilor-camps', during: 'battle', at: [x, z], wide, up: 6 })),
  // Among the tents at Malden, on the side that the fighting came from and north and south of the town.
  ...([[-5100, 300, 20], [-4300, -2100, 15], [-3900, 2300, 24], [-700, -4400, 18], [900, 4700, 22]] as const).map(([x, z, wide]): Fire => ({ place: 'malden-camp', during: 'battle', at: [x, z], wide, up: 4 })),
];
/** Ships on fire in a harbour, and how many of them smoke at most: a plume covers a good part of the sky. In feet, over their decks. */
const SHIPS = 9, SHIP = [34, 48] as const, DECKS = 42;
let ctx: Ctx, anchors = new Anchors(), stop = () => {};
const group = new Group();

function vent(pos: XY, wide: number, up = 0) {
  const o = new Object3D();
  o.name = 'smoke-vent';
  o.scale.setScalar(wide / MILE);
  group.add(o);
  anchors.add(o, pos, () => standingFt(ctx.terrain, pos) + up);
}
function light() {
  group.clear(); anchors = new Anchors();
  const find = (id: string) => ctx.world.places.find((p) => p.id === id);
  for (const { place: id, subject, during, at, wide, up } of FIRES) {
    const place = stateOf(subject ?? id, story.now) === during && find(id), [e, s] = LONE[id]?.from ?? [0, 0];
    if (place) vent([place.pos[0] + (e + at[0]) / MILE, place.pos[1] - (s + at[1]) / MILE], wide, up);
  }
  for (const { place: id, ships } of ctx.world.harbours ?? []) {
    const place = find(id), lit = ships.filter((s) => s[4] === 'burning' && (!s[5] || stateOf(s[5], story.now) !== 'gone')), rng = seeded(hashText(`${id}/ships`)), each = Math.max(1, lit.length / SHIPS);
    for (let i = 0; place && i < lit.length; i += each) { const [, x, z] = lit[Math.floor(i)]; vent([place.pos[0] + x / MILE, place.pos[1] - z / MILE], SHIP[0] + (SHIP[1] - SHIP[0]) * rng(), DECKS); }
  }
  for (const id of SMOKING) {
    const { smoke } = fateOf(id, story.now), place = smoke && find(id);
    if (!place) continue;
    const rng = seeded(hashText(id)), R = radiusFt(place) / MILE, [count, feet] = smoke, turn = rng() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = turn + (i / count) * Math.PI * 2, r = R * (0.25 + 0.4 * rng());
      vent([place.pos[0] + r * Math.cos(a), place.pos[1] + r * Math.sin(a)], feet * (0.7 + 0.6 * rng()));
    }
  }
}
export const fires = {
  init(c: Ctx) { ctx = c; c.scene.add(group); light(); stop = story.on((_, settled) => { if (settled) light(); }); },
  update() { anchors.update(ctx.space); },
  dispose() { stop(); group.clear(); group.removeFromParent(); },
};
