// Which houses from the building kits (src/kits) stand in which town. Pure, like plan.ts.
// A house is chosen when its town is laid out, so that what stands there from afar has its shape, size and materials. Near
// by, close.ts has the kit build it in full.
import type { Place } from '../../contracts';
import { allKits, kitOf } from '../../kits/found';
import type { Building, CultureKit, House, Placed, Plot, Quarter } from '../../kits/format';
import { plotFor, raiseBuilding, raiseHouse } from '../../kits/plots';
import { wayInto } from '../../kits/rooms-drawn';
import type { Inside } from '../../kits/rooms';
import type { WayIn } from '../../core/doors';
import { burnt } from '../../kits/burnt';
import { scrawl } from '../../kits/scrawl';
import { BLUE, BRICK, TILE } from '../../kits/tar-valon/mats';
import { wing, type Grown } from '../../kits/yards/wing';
import { isDated, isThere, stateOf } from '../../story/changes';
import { burnsWith } from '../../story/towns';
import type { When } from '../../story/when';
import { cultureOf, own, SLATE, type Culture, type Kit, type Mat } from './kits';
import { Use } from './basics';
import { hashText, seeded, type Rng } from './random';

export interface Dress {
  kit: string; quarter: Quarter;
  /** Only these recipes, and only these materials where a recipe has them. */
  houses?: readonly string[]; bodies?: readonly Mat[]; roofs?: readonly Mat[];
  /** How much of a long front is one row of houses, if it isn't 0.7. */
  rows?: number;
  /** The kit whose people keep its yards, if it isn't the one that builds its houses. */
  yards?: string;
  /** The share of doors with the Dragon's Fang on them. */
  scrawled?: number;
}
/** The kit that builds for a people. Those without one keep the towns' plain houses. `town` is the quarter that their
 *  lesser towns look like: the kits' `outer` houses are often those of one city's suburb. */
const KIT: Partial<Record<Culture, { kit: string; town?: Quarter }>> = {
  'two-rivers': { kit: 'two-rivers' }, andoran: { kit: 'andor' }, shienaran: { kit: 'shienar' }, arafellin: { kit: 'arafellin' }, kandori: { kit: 'kandori', town: 'city' }, saldaean: { kit: 'saldaean' },
  cairhienin: { kit: 'cairhien', town: 'city' }, 'tar-valon': { kit: 'tar-valon' }, domani: { kit: 'domani', town: 'city' }, taraboner: { kit: 'taraboner' }, amadician: { kit: 'amadician' }, ghealdanin: { kit: 'ghealdanin', town: 'city' },
  altaran: { kit: 'altaran-inland', town: 'city' }, murandian: { kit: 'murandian' }, illianer: { kit: 'illianer' }, tairen: { kit: 'tear' }, mayener: { kit: 'mayener', town: 'city' }, 'toman-head': { kit: 'toman-head' },
  seanchan: { kit: 'seanchan-home' },
};
const AT_A_BRIDGE = ['bridge-town-brick-maker', 'bridge-town-carter'];
/** Places that the books describe otherwise than their people's habit, by the houses that come nearest. null: none do. */
const PLACE: Record<string, Partial<Dress> | null> = {
  'far-madding': { kit: 'far-madding' },
  // Logs and timber under slate or shingles, unlike Andor's brick.
  baerlon: { houses: ['baerlon-house', 'baerlon-tall-house', 'baerlon-cabin', 'baerlon-work-house', 'baerlon-brewhouse'], scrawled: 1 / 25 }, 'four-kings': { houses: ['four-kings-house', 'four-kings-store'] },
  // New ones every night (EotW 39 and 40). The books give no count, here or in Baerlon (EotW 13).
  caemlyn: { scrawled: 1 / 40 },
  // Tall brick and stone houses.
  whitebridge: { quarter: 'city', houses: ['caemlyn-house', 'narrow-shop', 'court-house', 'timbered-house'] },
  'taren-ferry': { houses: ['timbered', 'boarded'] },
  // The towns at Tar Valon's bridges. Two are told of, and the others are a mixture of those.
  alindaer: { houses: ['alindaer-house', ...AT_A_BRIDGE, 'bridge-town-cheese-shop'], bodies: [BRICK], roofs: [BLUE] }, darein: { houses: ['darein-house', ...AT_A_BRIDGE], roofs: [TILE, SLATE] },
  jualdhe: { quarter: 'outer' }, luagde: { quarter: 'outer' }, daghain: { quarter: 'outer' }, osenrein: { quarter: 'outer' },
  dorlan: { houses: ['dorlan-cottage'] },
  amador: { quarter: 'inner' }, abila: { quarter: 'city' },
  // Streets like rulers (TGH 25): long even rows, and few houses that keep to themselves.
  'cairhien-city': { rows: 0.93 },
  // White plaster, as on Altara's coast.
  'ebou-dar': { kit: 'altaran' }, 'so-tehar': { kit: 'altaran' }, maderin: { houses: ['maderin-house', 'altara-shop', 'altara-gate-house'] }, jurador: { houses: ['jurador-house', 'altara-gate-house'] },
  malden: { houses: ['malden-house'], bodies: undefined }, 'so-habor': { kit: 'ghealdanin', houses: ['jarra-house', 'samara-house'], roofs: [SLATE] },
  alkindar: { houses: ['jurador-house'] }, coramen: { houses: ['jurador-house'] },
  'tar-valon': { houses: ['harbor-house', 'avenue-house', 'avenue-row', 'tar-valon-loft-house', 'tar-valon-scribes', 'tar-valon-saddler', 'tar-valon-bakehouse', 'tar-valon-baths'] },
  // Gray stone under tiles of many colours.
  remen: { kit: 'murandian', houses: ['lugard-house', 'lugard-shop', 'lugard-wagon-builder'] },
  // One storey: timber in the one, brick and stone in the other.
  jurene: { kit: 'two-rivers', houses: ['boarded'], yards: 'maerone' }, maerone: { kit: 'andor', houses: ['low-caemlyn-house'] },
  // Deep gray stone with one great chimney (TGS 27), though it is as large as a town.
  hinderstap: { quarter: 'village' },
  serana: { quarter: 'village' },
};

/** Are there marks on the doors of a town just now? */
const marked = (place: string, now?: When) => stateOf(`fang-${place}`, now) === 'as-drawn';
/** `place` is a town or a stretch of open country. */
export function dressOf(place: Pick<Place, 'culture' | 'region' | 'type' | 'id'>, now?: When): Dress | undefined {
  const mine = PLACE[place.id], kit = place.region === 'almoth-plain' ? { kit: 'almoth-plain' } : KIT[cultureOf(place)], look = own[place.id]?.kit;
  if (mine === null || !(mine?.kit ?? kit)) return undefined;
  const quarter: Quarter = place.type === 'city' ? 'city' : place.type === 'town' || place.type === 'fortress' ? kit?.town ?? 'outer' : 'village';
  return { kit: kit?.kit ?? '', quarter, bodies: look?.body, roofs: look?.roof, ...mine, scrawled: marked(place.id, now) ? mine?.scrawled : undefined };
}

/** Another quarter of the same town, with houses of its own. */
export const within = ({ kit, scrawled }: Dress, quarter: Quarter): Dress => ({ kit, quarter, scrawled: quarter === 'inner' ? undefined : scrawled });

const looks = new Map<string, Pick<Kit, 'body' | 'roof' | 'pitch'>>();
/** What a people's finished houses are made of, for the plain things that stand among them: farm sheds, the houses round a
 *  keep, a shell without a roof. So a kit that learns better from the books puts these right as well. */
export function lookOf(dress?: Dress): Partial<Kit> {
  if (!dress) return {};
  const key = `${dress.kit}/${dress.quarter}`, known = looks.get(key);
  if (known) return known;
  const all = kitOf(dress.kit)!.houses, here = all.filter((h) => !h.quarter || h.quarter.includes(dress.quarter)), of = here.length ? here : all, slopes = of.flatMap((h) => (kindOf(h) === 'flat' ? [] : [h.pitch ?? [0.72, 0.88]]));
  // Each house counts alike, however many materials it may be built of.
  const even = (list: (h: House) => readonly Mat[]) => of.flatMap((h) => Array.from({ length: 6 }, (_, i) => list(h)[i % list(h).length]));
  const look = { body: even((h) => h.bodies), roof: even((h) => h.roofs), ...(slopes.length && { pitch: slopes.reduce((s, [a, b]) => s + (a + b) / 2, 0) / slopes.length }) } as Pick<Kit, 'body' | 'roof' | 'pitch'>;
  looks.set(key, look);
  return look;
}

/** What is asked of a house. */
interface Want { storeys: number; /** Wall to wall with others. */ row?: boolean; /** Width, of one house or, with `many`, of some side by side. */ w?: number; many?: boolean; deep?: number; body?: Mat; roof?: Mat; kind?: string }
export const kindOf = (h: House) => h.shape ?? 'gable';
/** Houses whose roof slopes on all sides stand by themselves. */
export const isAlone = (h: House) => kindOf(h) === 'hip' || kindOf(h) === 'cone';
const over = (v: number, [lo, hi]: readonly [number, number]) => Math.max(0, lo / v - 1, v / hi - 1);

const some = (has: readonly Mat[], only?: readonly Mat[]) => !only || has.some((m) => only.includes(m));
/** What a recipe has of the materials a place keeps to, or all it has if that is nothing. */
export const keep = (has: readonly Mat[], only?: readonly Mat[]): readonly Mat[] => (only && some(has, only) ? has.filter((m) => only.includes(m)) : has);
/** A house that fits, by how common each is. */
export function choose(rng: Rng, { kit, quarter, houses, bodies, roofs }: Dress, want: Want): House {
  const all = kitOf(kit)!.houses, here = all.filter((h) => (houses ? houses.includes(h.id) : !h.quarter || h.quarter.includes(quarter))), mine = here.filter((h) => some(h.bodies, bodies) && some(h.roofs, roofs)), there = mine.length ? mine : here, fits = (h: House) => (want.row ? !isAlone(h) : true)
    && (!want.body || h.bodies.includes(want.body)) && (!want.roof || h.roofs.includes(want.roof) || kindOf(h) === 'flat') && (!want.kind || kindOf(h) === want.kind);
  const list = there.filter(fits), from = list.length ? list : there.length ? there : all;
  // As many storeys as were asked for, or as near to that as there are. The same for its width. It must
  // not be too deep, and a shallower one leaves room for a yard.
  const wide = (h: House, w: number) => (want.many ? Math.ceil(w / h.w[1] / 1.12) * h.w[0] * 0.9 > w && over(w, h.w) > 0.12 : over(w, h.w) > 0.12);
  const off = (h: House) => (over(want.storeys, h.storeys) > 0 ? Math.min(...h.storeys.map((s) => Math.abs(s - want.storeys))) : 0) + (want.w && wide(h, want.w) ? 1 : 0) + (want.deep && h.deep[0] / want.deep > 1.12 ? 1 : 0);
  const least = Math.min(...from.map(off)), best = from.filter((h) => off(h) === least);
  let t = rng() * best.reduce((n, h) => n + h.weight, 0);
  return best.find((h) => (t -= h.weight) < 0) ?? best[0];
}
export const houseOf = ({ kit }: Dress, id: string): House => kitOf(kit)!.houses.find((h) => h.id === id)!;

/** The brightness that a recipe gives its walls and its roof, which the far house has to share. */
const tones = new Map<string, [walls: number, roof: number]>();
export function tonesOf({ kit }: Dress, house: House, body: Mat, roof: Mat): [walls: number, roof: number] {
  const key = `${kit}/${house.id}/${body}/${roof}`;
  let t = tones.get(key);
  if (!t) {
    const parts = raiseHouse(kitOf(kit)!, house, { ...plotFor(house, 5), body, roof }, 5), of = (as: 'walls' | 'roof') => parts.find((p) => p.as === as && !p.shape.endsWith(':gable-wall'))?.shade ?? 1;
    tones.set(key, (t = [of('walls'), of('roof')]));
  }
  return t;
}
export function raised({ kit, scrawled = 0 }: Dress, house: House, plot: Plot, seed: number): Placed[] {
  const parts = raiseHouse(kitOf(kit) as CultureKit, house, plot, seed);
  // Chance of its own, so that a mark changes nothing else about the house.
  return scrawled && seeded(seed + 1)() < scrawled ? scrawl(parts) : parts;
}

/** What a house has grown at its back, and what of its yard that takes. */
export const added = ({ kit }: Dress, parts: readonly Placed[], plot: Plot, yard: number, seed: number): Grown => wing(kitOf(kit)!, parts, plot, yard, seed);

/** Parts that only raise the ground in the gallery. */
const MADE = /:(yard|terrace|terrace-glacis)$/;
/** The yards, lanes and ditches that a building of the kits has on the ground in the gallery. */
export function floorsOf(id: string): Placed[] {
  const kit = allKits.find((k) => k.buildings.some((b) => b.id === id))!;
  return raiseBuilding(kit, kit.buildings.find((b) => b.id === id)!).filter(onFloor);
}
/** Flat, broad and on the ground. */
export const onFloor = (p: Placed): boolean => p.up < 0.9 && (p.shape.endsWith('yard') || p.shape === 'strip' || p.shape.endsWith(':box') && p.h < 1.2 && p.w * p.d > 330 && /^(road|leaf|metal)/.test(p.mat));

/** Has it burned, by itself or with its town? */
const fateOf = (it: Building, now?: When) => (it.place && !isDated(it.id) ? burnsWith(it.id, it.place, now, seeded(hashText(it.id))()) : null);
/** Every building with rooms that are there to walk into at a date. */
export function* waysInto(now: When): Generator<void, WayIn[]> {
  const list: WayIn[] = [];
  for (const kit of allKits) for (const it of kit.buildings) {
    if (!it.inside || now < (it.inside.opens ?? -Infinity) || ['gone', 'burnt'].includes(stateOf(it.id, now)) || fateOf(it, now)) continue;
    const way = wayInto(kit, it as typeof it & { inside: Inside }, now);
    if (way) list.push(way);
    yield;
  }
  return list;
}

/** A named building as it stands at a date, for `Builder.build()`. Its yards are left out: a flat sheet would part from a slope, so towns lay their own. */
export function standing(id: string, now?: When): Placed[] {
  const is = stateOf(id, now);
  for (const kit of allKits) {
    const it = kit.buildings.find((k) => k.id === id), moat = it?.moat;
    if (!it) continue;
    let parts = is === 'gone' ? [] : raiseBuilding(kit, it).filter((p) => isThere(p.when, now) && p.shape !== 'common:yard' && !p.shape.endsWith(':yard'));
    if (moat) {
      const middle = moat.back === undefined ? 0 : (it.ground[1] / 2 + moat.back) / 2;
      parts = parts.filter((p) => p.z > (moat.back ?? -Infinity) && !MADE.test(p.shape) && !(p.shape.endsWith('strip') && p.z + p.d / 2 > moat.far + 1) && !(p.shape.endsWith('strip') && p.z - p.d / 2 < moat.near - 1)).map((p) => ({ ...p, z: p.z - middle, up: p.up - moat.deep }));
    }
    // It shares its town's fate, unless the story says something of its own about it.
    const fate = fateOf(it, now);
    if (is === 'burnt' || fate) return burnt(parts, undefined, fate?.walls ? 0.8 : 0);
    return it.inside && parts.length ? [...parts, { shape: 'block', mat: 'stone', use: Use.Wall, x: 0, z: 0, turn: 0, w: 0, h: 0, d: 0, up: 0, shade: 1, order: 0, rooms: id }] : parts; // its rooms, for Builder.build
  }
  throw new Error(`No kit has ${id}`);
}
