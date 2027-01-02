// Draws up towns as numbers: the whole of one as it is seen from afar, district by district, and then single
// districts as they look from their streets. This is most of the work in a town, so desk.ts has it done in a worker.
// The plans stay here. Only numbers leave, because tens of thousands of objects would hold up the page that gets them.
import { LIVES } from './paved';
import { statusOf } from '../../story/towns';
import { FEET_PER_MILE, type Place } from '../../contracts';
import { blocks, loose } from './blocks';
import { closeUp, floorSteps, type Cell, type Floored } from './close';
import { boxes, keepers, laySteps, paves, reached, stonesOfDistrict, thingsIn, type Laying } from './laying';
import { crowdsOf } from './crowds';
import { countrySteps, type Spot } from './country';
import { sector, SECTORS } from './footprint';
import { isGround, paintSteps } from './paint';
import { districtFt, planSteps, Use, type Home, type Inside, type Part, type Town } from './plan';
import { portPlan } from './port';
import { inTheOpen, posted } from './falme';
import { settingOf, type Site } from './site';
import { outlineOf } from './outline';
import { Walkable, walkSteps, type Walk } from './spot';
import { Names, numberSteps, type Numbers } from './stock';
import { formOf, shaped, type Shaped } from '../../kits/shapes';
import { allKits } from '../../kits/found';
import { THINGS } from '../../kits/streets/things';
import { waysInto } from './dress';
import { drawRooms, insideOf, type RoomsDrawn } from '../../kits/rooms-drawn';
import { gistOf } from './gist';
import type { When } from '../../story/when';

/** What is asked for. A town goes by the number in `key`, a new one each time it is laid out. */
export interface TownOrder { key: number; place: Place; site: Site; /** The map's date. */ now?: When; /** From so far off that no house shows, nor the smaller blocks: they stay here. */ distant?: boolean;
  /** Keeps the plan for its districts and sends no numbers of it back: for a town that the page has from elsewhere (`check`), or that another worker sends (`plan`). */ quiet?: 'check' | 'plan';
  /** Its streets will be wanted as soon as it stands, so that other workers should have its plan by then. */ soon?: boolean }
/** `wet` are `n` by `n` points of the district's square, 1 where there is water now. Without it, the plan's own word holds. */
export interface CloseOrder { key: number; district: number; /** Its paving instead: see laying.ts. */ stones?: true; wet?: { n: number; at: Uint8Array } }

/** Feet from the town's centre: the middle of a district, and half its side. */
export interface Square { x: number; z: number; half: number }
export interface DistrictNumbers extends Square {
  far: Numbers; houses: number; others: number; fields: number; ground: number;
  /** Parts of its blocks: for quarters, and for wards. */
  amount: [number, number];
  /** Is there something that close() draws more finely? */
  lived: boolean;
  /** Has it paving? */
  paved: boolean;
}
/** `keys` and `mats` are what the numbers name: a shape with its material, and a material. Each answer counts its own from the
 *  start, so that the same order gives the same numbers whoever draws it up, and after whatever else. */
export interface Named { keys: string[]; mats: string[] }
/** What a quiet order answers with. `gist` tells if it is the same town as one from elsewhere: see gist.ts. */
export interface QuietNumbers { gist?: number; walk?: Walk; insides?: Inside[] }
export interface TownNumbers extends Named {
  urban: boolean; districts: DistrictNumbers[];
  /** Its streets and floors, for core/ways.ts. */
  paint: Float32Array<ArrayBuffer>;
  /** Feet to the last part, and to the last that is no field; and miles to the last part by direction. */
  reach: number; built: number; toward: number[];
  walk: Walk;
  /** Its buildings that one can walk into, in feet from its middle. */
  insides?: Inside[];
  /** For open country: the ground that people keep clear. */
  spots?: Spot[];
}
export interface CloseNumbers extends Named { stock: Numbers }

const cellOf = ({ x, z, half }: Square): Cell => ({ x0: x - half, z0: z - half, x1: x + half, z1: z + half });
interface Kept {
  plan: Town; floored: Floored; laying?: Laying;
  districts: (Square & { homes: Home[]; /** What close.ts doesn't build again: broken walls, banners, and what comes in on great buildings. */ rest: Part[] })[];
}

/** Side of a district in open country, in feet, where houses are few. */
const THIN = 3000;

export class Draughtsman {
  private readonly kept = new Map<number, Kept>();

  /** Shapes from the kits. Modelling one takes from one to a few hundred milliseconds, so the desk asks for each once. */
  *shapes(names: readonly string[]): Generator<void, Record<string, Shaped>> {
    const out: Record<string, Shaped> = {};
    for (const name of names) { out[name] = shaped(formOf(name)); yield; }
    return out;
  }

  *rooms(id: string, now: number): Generator<void, RoomsDrawn> {
    const it = insideOf(id, allKits);
    if (!it) throw new Error(`${id} has no inside`);
    return yield* drawRooms(it.kit, it.building, now);
  }

  doors(now: number) { return waysInto(now); }

  has(key: number) { return this.kept.has(key); }
  drop(key: number) { this.kept.delete(key); }

  town(order: TownOrder & { quiet?: undefined }): Generator<void, TownNumbers>;
  town(order: TownOrder): Generator<void, TownNumbers | QuietNumbers>;
  *town({ key, place, site, now, distant, quiet }: TownOrder): Generator<void, TownNumbers | QuietNumbers> {
    const set = { ...settingOf(site), now }, country = site.country && (yield* countrySteps(place, set, site.country)), plan: Town = country ?? (site.port ? portPlan(site.port, now) : yield* planSteps(place, set));
    yield;
    const floored = plan.floored ?? (yield* floorSteps(plan.parts)), paint = quiet ? undefined : yield* paintSteps(plan), toward = new Array<number>(SECTORS).fill(0), only = quiet === 'plan';
    let built = 0, reach = 0, n = 0;
    if (!quiet) for (const p of plan.parts) {
      if (++n % 2000 === 0) yield;
      const far = Math.hypot(p.x, p.z) + p.w / 2;
      reach = Math.max(reach, far);
      for (const u of [-1, 1]) { const k = sector(Math.atan2(-p.z, p.x) + (u * p.w) / 2 / Math.max(p.w, far)); toward[k] = Math.max(toward[k], far / FEET_PER_MILE); }
      if (p.use !== Use.Field) built = Math.max(built, far);
    }
    // Graveyards lie past the last houses, and nothing may be sown or grow wild on them.
    if (!quiet) for (const c of plan.commons ?? []) { const far = Math.hypot(c.x, c.z) + THINGS[c.name].long / 2 + 6; built = Math.max(built, far); reach = Math.max(reach, far); for (const u of [-1, 0, 1]) { const k = sector(Math.atan2(-c.z, c.x) + (u * THINGS[c.name].long) / 2 / far); toward[k] = Math.max(toward[k], far / FEET_PER_MILE); } }
    let walk = yield* walkSteps(plan, outlineOf);
    yield;
    const open = new Walkable(walk), laying = country || distant ? undefined : yield* laySteps(place, plan, (x, z, room) => open.solid(x, z, room), !LIVES.has(statusOf(place, now)));
    if (!only && laying?.things.length) walk = { ...(yield* walkSteps({ ...plan, solid: [...plan.solid ?? [], ...boxes(laying)] }, outlineOf)), ...keepers(laying) };
    if (!only && !distant) walk.crowds = crowdsOf(plan.named, now);
    if (!only && !distant && plan.dances) walk.dances = new Float32Array(plan.dances.flat());
    if (!only && !distant) walk.posts = plan.posts ? inTheOpen(plan.posts, (x, z) => open.solid(x, z, 0.8)) : posted(place.id, plan.named, now, (x, z) => open.solid(x, z, 1));
    yield;
    const kept: Kept = { plan, floored, laying, districts: [] }, keys = new Names(), mats = new Names(), districts = yield* this.split(kept, country ? THIN : districtFt(plan.radius), distant, only ? null : [keys, mats]);
    plan.parts.length = plan.details.length = 0; // its districts hold what is still needed
    this.kept.set(key, kept);
    if (only) return {};
    if (quiet) return { gist: gistOf(keys.list, districts), walk, insides: plan.insides };
    return { keys: keys.list, mats: mats.list, urban: plan.urban, districts, paint: paint!, reach, built, toward, walk, insides: plan.insides, spots: country?.spots ?? plan.clear };
  }

  /** Sorts a plan's parts into districts, always in the same order. Fields go into larger ones. Without `names` nobody asks for the numbers. */
  private *split({ plan, laying, districts }: Kept, size: number, distant: boolean | undefined, names: [keys: Names, mats: Names] | null): Generator<void, DistrictNumbers[]> {
    const by = new Map<string, Square & { part: Part[]; homes: Home[]; details: Part[]; /** Has it some of the town's floor? */ floor?: true; /** Does anything stand by its streets? */ things?: true }>(), out: DistrictNumbers[] = [];
    const find = (x: number, z: number, step: number) => {
      const i = Math.floor(x / step), j = Math.floor(z / step), key = `${step}/${i}/${j}`;
      let c = by.get(key);
      if (!c) by.set(key, (c = { x: (i + 0.5) * step, z: (j + 0.5) * step, half: step / 2, part: [], homes: [], details: [] }));
      return c;
    };
    let n = 0;
    for (const p of plan.parts) { if (++n % 2000 === 0) yield; const to = find(p.x, p.z, p.use === Use.Field ? size * 6 : size); if (isGround(p)) to.floor = true; else to.part.push(p); }
    for (const h of plan.homes) { if (++n % 2000 === 0) yield; find(h.x, h.z, size).homes.push(h); }
    for (const p of plan.details) { if (++n % 2000 === 0) yield; find(p.x, p.z, size).details.push(p); }
    if (laying) reached(laying, size / 4, (x, z, thing) => { if (plan.blocked(x, z)) return; const c = find(x, z, size); if (thing) c.things = true; });
    for (const { part, homes, details, floor, things, ...square } of by.values()) {
      yield;
      const rest = part.filter((p) => p.use === Use.House && !p.home).map((p): Part => ({ ...p, use: Use.Wall, order: 0 }));
      rest.push(...details);
      districts.push({ ...square, homes, rest });
      if (!names) continue;
      const count = (use: Use) => part.reduce((k, p) => k + (p.use === use ? 1 : 0), 0), houses = distant ? 0 : count(Use.House), fields = count(Use.Field), ground = count(Use.Ground);
      const more = yield* blocks([...homes, ...loose(part)], square.x - square.half, square.z - square.half, square.half * 2, plan.blocked);
      const amount = [Use.Quarter, Use.Ward].map((u) => (distant && u === Use.Quarter ? 0 : more.filter((p) => p.use === u).length)) as [number, number];
      const others = part.length - count(Use.House) - fields - ground;
      part.push(...more);
      const sent = distant ? part.filter((p) => p.use !== Use.House && p.use !== Use.Quarter) : part;
      out.push({ ...square, far: yield* numberSteps(sent, ...names), houses, fields, ground, others, amount, lived: homes.length > 0 || details.length > 0 || !!things || (plan.urban && !!floor), paved: !!laying && square.half === size / 2 /* not the large ones, which hold fields alone */ && paves(laying, cellOf(square)) });
    }
    return out;
  }

  /** One district of a town that has been laid out, as from its streets. */
  *close({ key, district, stones, wet }: CloseOrder): Generator<void, CloseNumbers> {
    const { plan, floored, laying, districts } = this.kept.get(key)!, { x, z, half, homes, rest } = districts[district];
    const cell = (v: number) => Math.min(wet!.n - 1, Math.max(0, Math.floor((v / half + 1) / 2 * wet!.n)));
    const town = wet ? { ...plan, blocked: (px: number, pz: number) => wet.at[cell(pz - z) * wet.n + cell(px - x)] === 1 || plan.blocked(px, pz) } : plan;
    const square = cellOf({ x, z, half }), parts = stones ? yield* stonesOfDistrict(laying!, square, town) : [...yield* closeUp(town, homes, floored, square), ...(laying ? yield* thingsIn(laying, square) : []), ...rest];
    yield;
    const keys = new Names(), mats = new Names(), stock = yield* numberSteps(parts, keys, mats);
    return { keys: keys.list, mats: mats.list, stock };
  }
}
