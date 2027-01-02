// Where the ferries land: at which crossings there is one, and where its two jetties and its boat lie. Ours, but for the
// few that the books tell of. The roads draw the jetties, and the traffic layer the boats and those who ride over. Pure.
import { FEET_PER_MILE, type World, type XY } from '../../contracts';
import { isFilled } from '../../core/pad';
import { padsOf } from '../../core/pads';
import trade from '../../../world/trade.json';
import { Course } from '../water/course';
import { crossing, type Crossing } from './crossings';
import { WIDEST } from './span';

const FT = 1 / FEET_PER_MILE;
/** Feet from the water's edge: how far a jetty goes out over wide water, and how far in over the land. */
const HEAD = 190, FOOT = 50, /** The same for a landing out of the kits: see src/layers/settlements/works.ts. */ KIT_HEAD = 62;
/** Feet of water below which a boat has no way to go. */
const NARROW = 250;
/** Feet of its boards above the water. */
export const BOARDS = 5;
/** Feet of ramp at its end on land. */
export const RAMP = 34;

/** Kept without a bridge, so that ships with masts can pass. */
export const isKeptOpen = (c: Crossing) => trade.unbridged.some((u) => u.river === c.river.line.id && u.road === c.road.line.id);
/** What the books tell of a ferry there, in world/trade.json. */
export const toldOf = (c: Crossing) => trade.ferries.find((f) => 'road' in f && f.river === c.river.line.id && f.road === c.road.line.id);
/** The landing of the kits that stands at one end, on the side of the place the ferry is named for. */
export const kitAt = (c: Crossing) => { const told = toldOf(c); return told && 'kit' in told ? told.kit as string : undefined; };
/** Which end of a ferry's way a place lies by. */
export const kitSide = ({ ends }: Pick<Landing, 'ends'>, [x, y]: XY, lap: number): 0 | 1 => {
  const [a, b] = ends.map(([u, v]) => Math.hypot(u - x - Math.round((u - x) / lap) * lap, v - y));
  return a <= b ? 0 : 1;
};
/** Crossings that need a boat: where the books have one, or the water is too wide for a plain bridge or kept open for masts, with no great bridge of its own. */
export function ferriesAt({ world }: { world: World }, all: readonly Crossing[]): Crossing[] {
  const lap = world.meta.xMax - world.meta.xMin, pads = [...padsOf(world).values()], spans = world.places.filter((p) => p.landmark?.includes('bridge'));
  const wide = all.filter((c) => (c.span > WIDEST || isKeptOpen(c) || toldOf(c)) && c.span * FEET_PER_MILE > NARROW && !isFilled(pads, c.x - Math.floor((c.x - world.meta.xMin) / lap) * lap, c.y)
    && !spans.some(({ pos: [x, y] }) => Math.hypot(c.x - x - Math.round((c.x - x) / lap) * lap, c.y - y) < 3));
  // Roads that come to the water together share one landing.
  return wide.filter((c, i) => !wide.slice(0, i).some((d) => d.river === c.river && Math.abs(d.downstream - c.downstream) < 0.1));
}
/** Where the road leaves the water on either side, in miles along it. Near a bend that is not half the span from the middle. */
export function banksOf({ road, along, river, downstream, span }: Crossing, lap: number): [from: number, to: number] {
  const near: { x: number; y: number; half: number }[] = [], reach = span * 2 + 0.2, mid = road.place(along);
  for (let s = Math.max(0, downstream - reach); s <= Math.min(river.length, downstream + reach); s += 0.01) {
    const p = river.place(s);
    near.push({ x: p.x - Math.round((p.x - mid.x) / lap) * lap, y: p.y, half: p.halfWidth });
  }
  const end = (way: 1 | -1) => {
    let s = along;
    for (const last = Math.min(span * 2, way > 0 ? road.length - along : along); Math.abs(s - along) < last; s += way * 0.004) {
      const p = road.place(s);
      if (!near.some((r) => Math.hypot(r.x - p.x, r.y - p.y) < r.half)) break;
    }
    return Math.max(0, Math.min(road.length, s));
  };
  return [end(-1), end(1)];
}

/** Two jetties in one line, from bank to bank. Miles but where it says feet. */
export interface Landing {
  c: Crossing;
  /** Miles along the road to the water's edge, and those points: first the one nearer the road's start. */
  banks: readonly [number, number]; ends: readonly [XY, XY];
  /** From the first to the second, east and north, and how far that is. */
  dir: XY; long: number;
  /** Feet from the water's edge to the head of a jetty, which is shorter where the water is narrow, so that ships can pass, and to its other end on land. */
  head: number; foot: number;
}
export function landingOf(c: Crossing, lap: number): Landing {
  const banks = banksOf(c, lap), [a, b] = banks.map((s) => c.road.place(s)), long = Math.hypot(b.x - a.x, b.y - a.y) || FT;
  const head = Math.min(kitAt(c) ? KIT_HEAD : HEAD, 0.13 * long * FEET_PER_MILE);
  return { c, banks, ends: [[a.x, a.y], [b.x, b.y]], dir: [(b.x - a.x) / long, (b.y - a.y) / long], long, head, foot: FOOT };
}
/** All there are, a little at a time. */
export function* landings(world: World, flat: { elevFt(p: XY): number }): Generator<void, Landing[]> {
  const lap = world.meta.xMax - world.meta.xMin, on: Record<'road' | 'river', Course[]> = { road: [], river: [] };
  for (const l of world.lines) if ((l.type === 'road' || l.type === 'river') && l.points.length > 1) { on[l.type].push(new Course(l, lap, flat)); yield; }
  const met = yield* crossing(on.road, on.river, lap), out: Landing[] = [];
  for (const c of ferriesAt({ world }, met)) { yield; out.push(landingOf(c, lap)); }
  return out;
}
