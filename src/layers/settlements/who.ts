// Which towns the map has, and how the ground round each is looked at before it is laid out. The map and the bake, which
// lays them out ahead of time (tools/towns), both go by this.
import { FEET_PER_MILE, type Ctx, type Harbour, type Landmark, type Place, type World, type XY } from '../../contracts';
import { terracedAt, terracesOf } from '../../core/hills';
import type { Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import type { PlacedLandmark } from '../../landmarks/kit';
import { standAt } from '../landmarks/place';
import { charts } from './charts';
import { LONE } from './lone-places';
import { survey, surveyPort, type Clear } from './site';
import { isDrawn, isTown, portFt, radiusFt } from './size';

/** A town before it is laid out. `R` is its radius in feet. */
export interface Settled {
  place: Place; R: number; /** Ground that landmarks keep, in feet from the place. */ clear: Clear[]; /** It stays where it is recorded. */ fixed: boolean;
  /** For a town on level ground that a landmark lays: nothing is wet there. */
  level?: boolean;
  /** For the docks and ships beside a town: all stand at the height of the water, whatever ground is there yet. */
  port?: Harbour;
}

const models = import.meta.glob<{ default: Landmark }>('../../landmarks/*/index.ts');
/** The ground each landmark's model keeps to itself. `whole`: it may be all there is of its place. */
async function clearCircles({ places, lines, meta }: World): Promise<Map<string, { sizeFt: number; whole: boolean; /** A mountain, and no building. */ land?: boolean; circles: { pos: XY; r: number }[] }>> {
  const out: Awaited<ReturnType<typeof clearCircles>> = new Map(), rivers = lines.filter((l) => l.type === 'river');
  await Promise.all(places.map(async (p) => {
    const load = p.landmark && models[`../../landmarks/${p.landmark}/index.ts`];
    if (!load) return;
    try {
      const model = (await load()).default as PlacedLandmark, { sizeFt } = model;
      if (model.river !== 'span') { out.set(p.id, { sizeFt, whole: true, land: model.isGround, circles: [{ pos: p.pos, r: sizeFt / 2 + 40 }] }); return; }
      // A bridge: a line across the river, with room for a square at either end.
      const { pos, turn, grow } = standAt(model, p.pos, rivers, meta.xMax - meta.xMin), half = (sizeFt / 2) * grow, n = Math.ceil(half / 250);
      out.set(p.id, { sizeFt, whole: false, circles: Array.from({ length: 2 * n + 1 }, (_, k) => {
        const along = ((k / n - 1) * half) / FEET_PER_MILE;
        return { pos: [pos[0] + along * Math.cos(turn), pos[1] + along * Math.sin(turn)] as XY, r: k === 0 || k === 2 * n ? 440 * grow : 260 };
      }) });
    } catch { /* the landmarks layer reports it */ }
  }));
  return out;
}

/** `circles` is the ground of the landmarks that lay none of their own, in feet round their middles, and `pads` of the others. */
export async function townsOf(world: World): Promise<{ towns: Settled[]; circles: { pos: XY; r: number }[]; pads: Pad[]; lap: number }> {
  const places = world.places, sizes = await clearCircles(world), lap = world.meta.xMax - world.meta.xMin, towns: Settled[] = [], laid = padsOf(world);
  const circles = places.flatMap((p) => (sizes.has(p.id) && !laid.has(p.landmark!) ? sizes.get(p.id)!.circles : []));
  for (const known of places) {
    const { from } = LONE[known.id] ?? {}, place: Place = from ? { ...known, pos: [known.pos[0] + from[0] / FEET_PER_MILE, known.pos[1] - from[1] / FEET_PER_MILE] } : known;
    const R = radiusFt(place), mine = sizes.get(place.id);
    // A model that is the whole place needs no town round it.
    if (!isTown(place) || (mine && (mine.whole && mine.sizeFt / 2 > R * 0.7 || place.type !== 'city' && place.type !== 'town' && place.type !== 'village'))) continue;
    const clear: Clear[] = [];
    for (const o of places) {
      // A landmark with a pad fills only what its ring holds, which is water and wall to a village beside it.
      if (!mine && o.id !== place.id && laid.has(o.landmark!) && place.type === 'village') continue;
      if (place.id in LONE && sizes.get(o.id)?.land) continue; // a camp at the foot of Dragonmount has its paths all the same
      for (const { pos, r } of sizes.get(o.id)?.circles ?? []) {
        const dx = pos[0] - place.pos[0], x = (dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, z = (place.pos[1] - pos[1]) * FEET_PER_MILE;
        if (Math.hypot(x, z) < R * 2 + r * 2) clear.push({ x, z, r });
      }
    }
    towns.push({ place, R, clear, fixed: !!mine || isDrawn(place) });
  }
  for (const port of world.harbours ?? []) {
    const place = places.find((p) => p.id === port.place);
    if (place) towns.push({ place: { ...place, id: `harbour/${place.id}`, landmark: undefined }, R: portFt(port), clear: [], fixed: true, port, level: true });
  }
  // Tar Valon stands on its landmark's island, which is level.
  const island = towns.find((t) => t.place.id === 'tar-valon');
  if (island && models['../../landmarks/white-tower/index.ts']) island.level = true;
  return { towns, circles, pads: [...laid.values()], lap };
}

/** Looks at the ground round a town, a little at a time. */
export const surveyOf = (ctx: Ctx, { place, R, clear, fixed, port }: Settled) => (port ? surveyPort(port) : survey(ctx, place.pos, R, clear, fixed, !!charts[place.id]?.across || !!terracesOf(place.id), terracedAt(ctx.world, place)));
