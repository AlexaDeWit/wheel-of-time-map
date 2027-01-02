// How settled the land is at any point. The books describe some stretches, and those win: world/country.json says
// where each lies, and research/countryside.json what the books say of it. Elsewhere this follows from nations,
// towns and roads, and is a guess for this map.
import { LONE } from './lone-places';
import country from '../../../world/country.json';
import cities from '../../../world/cities.json';
import type { Line, Place, Region, World, XY } from '../../contracts';

/** In the words of research/countryside.json. The numbers are a scale: nobody, then up to fields without a gap. */
export const LEVELS = { none: 0, rare: 0.7, scattered: 1.8, regular: 3, dense: 4 } as const;
type Farms = keyof typeof LEVELS;
interface Zone { id: string; farms: string; region?: string; place?: string; road?: string[]; miles?: number }

export const inRing = (ring: readonly XY[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};
const toLine = (x: number, y: number, [ax, ay]: readonly number[], [bx, by]: readonly number[]) => {
  const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** 0 to 1, smooth over about a dozen miles: some valleys filled up again after the wars, and others never did. */
function drift(x: number, y: number): number {
  const at = (i: number, j: number) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const u = x / 12, v = y / 12, i = Math.floor(u), j = Math.floor(v), s = ease(u - i), t = ease(v - j);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}

/** What nobody farms, by the type or the id of its region; and the most there is in others. */
const EMPTY = new Set(['desert', 'blight', 'great-blight', 'lesser-blight', 'malkier', 'northern-ice-cap', 'southern-ice-cap', 'shadow-coast']);
const MOST: Record<string, number> = { mountains: 0.3, forest: 0.7, swamp: 0.3, 'former-nation': 0.7 };
/** What a region's people come to, where no town or road is near. Regions not named here belong to nobody. */
const HOME: Record<string, number> = { nation: 1.7, 'seanchan-north': 2, 'seanchan-south': 2, shara: 1.5, 'toman-head': 1, 'two-rivers': 0.5, 'sea-folk-islands': 1.2 };
/** How far a town's own farms reach, in miles, and how settled the land is beside it. */
const DRAW: Record<string, [miles: number, level: number]> = { city: [30, 4], town: [11, 3.1], village: [7, 2.7], fortress: [5, 1.8], inn: [3, 1.5] };

/** Miles round a wild island that belong to it, so that a square of country whose middle is at sea counts too. */
const SHORE = 3;

export interface Lived {
  /** 0 where nobody lives, up to 4 where farm touches farm. */
  level(p: XY): number;
  /** Were there ever people here, to leave ruins? */
  once(p: XY): boolean;
  /** The nearest town whose people build as the people here would. */
  kin(p: XY): Place | undefined;
}

type Land = Pick<World, 'places' | 'lines' | 'regions'>;
let last: { of: Land; lived: Lived } | undefined;
/** Several layers ask the same of one world, and it takes some milliseconds to work out. */
export function livedIn(of: Land): Lived {
  if (last?.of.places !== of.places || last.of.lines !== of.lines || last.of.regions !== of.regions) last = { of, lived: living(of) };
  return last.lived;
}
function living({ places, lines, regions }: Land): Lived {
  const place = new Map(places.map((p) => [p.id, p])), region = new Map(regions.map((r) => [r.id, r]));
  const boxed = (r: Region) => r.rings.map((ring) => ({ ring, x0: Math.min(...ring.map((p) => p[0])), x1: Math.max(...ring.map((p) => p[0])), y0: Math.min(...ring.map((p) => p[1])), y1: Math.max(...ring.map((p) => p[1])) }));
  const within = (r: Region | undefined) => { const rings = r ? boxed(r) : []; return ([x, y]: XY) => rings.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && inRing(b.ring, x, y)); };
  const empty = regions.filter((r) => EMPTY.has(r.id) || EMPTY.has(r.type)).map(within);
  const capped = regions.filter((r) => r.type in MOST).map((r) => ({ most: MOST[r.type], is: within(r) })), homes = regions.filter((r) => r.id in HOME || r.type in HOME).map((r) => ({ level: HOME[r.id] ?? HOME[r.type], is: within(r) }));
  // The small islands of the open sea have outlines and nothing else: nobody ever lived there.
  const wild = lines.filter((l) => l.type === 'coast' && l.id.startsWith('coast-wild-')).map((l) => {
    const ring = l.points.map((p): XY => [p[0], p[1]]), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    return { ring, x0: Math.min(...xs) - SHORE, x1: Math.max(...xs) + SHORE, y0: Math.min(...ys) - SHORE, y1: Math.max(...ys) + SHORE };
  });
  const nobody = ([x, y]: XY) => wild.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  const live = places.filter((p) => p.status === 'inhabited' && p.type in DRAW).map((p) => {
    const [miles, level] = DRAW[p.type], people = (cities as Record<string, { people: number }>)[p.id]?.people;
    return { p, miles: people ? miles * Math.sqrt(people / 150_000) : miles, level };
  });
  const roads = lines.filter((l: Line) => l.type === 'road');
  const zones = (country.zones as Zone[]).map((z) => {
    const level = LEVELS[z.farms as Farms], miles = z.miles ?? 0;
    if (z.region) return { level, is: within(region.get(z.region)) };
    const ends = (z.road ?? [z.place!]).map((id) => place.get(id)?.pos);
    return { level, is: ([x, y]: XY) => !ends.includes(undefined) && toLine(x, y, ends[0]!, ends[ends.length - 1]!) < miles };
  });
  return {
    level(at) {
      const [x, y] = at;
      if (nobody(at) || empty.some((is) => is(at))) return 0;
      const told = zones.find((z) => z.is(at));
      if (told) return Math.min(4, told.level * (0.8 + 0.4 * drift(x, y)));
      let level = homes.reduce((n, h) => (h.level > n && h.is(at) ? h.level : n), 0.35);
      const nation = level > 1;
      level *= 0.45 + 1.1 * drift(x, y);
      for (const c of capped) if (c.most < level && c.is(at)) level = c.most;
      // Towns feed on the farms round them, so these reach as far as a cart goes in a day or two.
      for (const { p, miles, level: near } of live) { const far = Math.hypot(p.pos[0] - x, p.pos[1] - y); if (far < miles * 2.5) level = Math.max(level, near * (1 - ease((far / miles - 0.4) / 2.1))); }
      let road = Infinity;
      for (const l of roads) for (let i = 1; i < l.points.length; i++) { const a = l.points[i - 1], b = l.points[i]; if (Math.min(a[0], b[0]) < x + 4 && Math.max(a[0], b[0]) > x - 4 && Math.min(a[1], b[1]) < y + 4 && Math.max(a[1], b[1]) > y - 4) road = Math.min(road, toLine(x, y, a, b)); }
      return Math.min(4, level + (1 - ease(road / 4)) * (nation ? 0.9 : 0.35));
    },
    once: (at) => !nobody(at) && !empty.some((is) => is(at)) || region.has('malkier') && within(region.get('malkier'))(at),
    kin(at) {
      let best: Place | undefined, least = Infinity;
      for (const { p } of live) { const far = Math.hypot(p.pos[0] - at[0], p.pos[1] - at[1]); if (far < least) { least = far; best = p; } }
      return least < 900 ? best : undefined;
    },
  };
}
/** Ground round a town's wall that its people keep bare, in feet: no fields, no houses, nothing to hide behind. */
export const bareFt = (id: string): number => (country.bareFt as Record<string, number>)[id] ?? (id.startsWith('stedding-') ? WOOD_FT : id.startsWith('abandoned-stedding-') ? WOOD_FT / 3 : id in LONE ? 100 + (LONE[id].open ?? LONE[id].radius) - LONE[id].radius : 0); // nobody ploughs among the ruins that stand alone
/** Nobody farms in the wood of a stedding. */
const WOOD_FT = 20_000;
/** How far a town's houses run on along its roads, as a share of its radius. None where nobody lives. */
export const suburbs = (p: Place): number => p.status !== 'inhabited' ? 0 : (country.suburbs as Record<string, number>)[p.id] ?? ({ city: 0.45, town: 0.35, village: 0.3 } as Record<string, number>)[p.type] ?? 0;
