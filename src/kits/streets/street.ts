// A whole street for a people: its stones, and what stands along it. Ready for the towns to call with a street of their own.
import type { Quarter, Raise } from '../format';
import { Line, pave, type Laid, type P2, type Stones } from './lay';
import { KINDS } from './paving';
import { stonesOf, WAYS, type People, type Ways } from './people';
import { THINGS, type Thing, type ThingName } from './things';

export interface Street {
  people: People; quarter: Quarter;
  /** Its middle line and its width, as the land's own streets have them. */
  line: readonly P2[]; width: number;
  /** In place of what its people would lay. Null for bare earth. */
  stones?: Stones | null;
  /** What goes on along it: selling or living. */
  life: 'trade' | 'home' | 'none';
  /** How much of its sides is taken, 0 to 1. */
  busy?: number;
  /** Only on its left (-1) or its right (1). */
  only?: -1 | 1;
  /** Keeps free some of its sides: feet along it. */
  but?: (s: number, side: -1 | 1) => boolean;
}
/** Feet: the things along a town's street stand just clear of the ground. */
export const UP = 0.04;
/** What they stand on where the stones are models, as in the gallery: a little lower than the tops, so that none seems to hover. */
export const standing = (stones: Stones | null) => (stones ? KINDS[stones.kind].rise * 0.8 : UP);

/** Puts one thing down at a point, with its front turned to the line. It follows the ground under it. */
export function at(b: Raise, name: ThingName, people: People, x: number, z: number, turn: number, y = 0) { (THINGS[name] as Thing).put(b.apart(x, z, turn).from(0, y, 0), WAYS[people]); }

/** A thing beside a street: where its middle stands, and its turn, which faces it to the street. */
export interface Beside { name: ThingName; s: number; side: -1 | 1; x: number; z: number; turn: number }
export interface Along extends Pick<Street, 'people' | 'width' | 'life' | 'busy' | 'only' | 'but'> {
  way: Line; rng: () => number;
  /** Has it lamps, if its people light their streets? */
  lit: boolean;
  /** Nothing takes more than this much of either side, in feet. */
  most?: number;
}
/** What stands along a street, without putting it there. */
export function along({ people, width, way, rng, life, busy = 0.6, only, but = () => false, lit, most = Infinity }: Along): Beside[] {
  const ways: Ways = WAYS[people], out: Beside[] = [], edge = width / 2 - 0.4, every = ways.lamps, lamp: ThingName = people === 'tar-valon' || people === 'cairhienin' ? 'tall-lamp' : 'lamp', lamps: { s: number; side: -1 | 1 }[] = [];
  const stock = life === 'none' ? [] : ways[life].filter((n) => (THINGS[n] as Thing).deep <= most);
  if (every && lit) { const n = Math.max(1, Math.round(way.length / every)) * 2; for (let i = 0; i < n; i++) lamps.push({ s: ((i + 0.5) * way.length) / n, side: i % 2 ? 1 : -1 }); }
  const put = (name: ThingName, s: number, side: -1 | 1) => out.push({ name, s, side, ...way.beside(s, side * (edge - (THINGS[name] as Thing).deep / 2)) });
  for (const { s, side } of lamps) if (!but(s, side)) put(lamp, s, side);
  if (!stock.length || busy <= 0) return out;
  // How many places stay empty in a row is drawn at once: a city has millions of them.
  const some = new Set(stock).size > 1, skip = Math.log(1 - Math.min(0.999, busy));
  for (const side of only ? [only] : ([-1, 1] as const)) {
    let last = '';
    const empty = () => 4 * Math.floor(Math.log(1 - rng()) / skip);
    for (let s = 1.5 + 6 * rng() + empty(); s < way.length - 3;) {
      const name = stock[Math.floor(rng() * stock.length)], { long } = THINGS[name] as Thing, mid = s + long / 2;
      if (name === last && some) { s += 0.5; last = ''; continue; }
      if (s + long > way.length - 1) break;
      if (but(mid, side) || but(s, side) || but(s + long, side) || lamps.some((l) => l.side === side && Math.abs(l.s - mid) < long / 2 + 2)) { s += 4 + empty(); continue; }
      put(name, mid, side); last = name; s += long + 0.8 + 4.2 * rng() + empty();
    }
  }
  return out;
}
/** Paves a street and puts things along it. Gives back the stones' pieces. */
export function street(b: Raise, { people, quarter, line, width, stones = stonesOf(people, quarter), ...rest }: Street): Laid[] {
  const way = new Line(line, width), laid = stones ? pave(b, way, width, stones) : [], y = standing(stones);
  for (const t of along({ ...rest, people, width, way, rng: b.rng, lit: !!stonesOf(people, quarter) })) at(b, t.name, people, t.x, t.z, t.turn, y);
  return laid;
}
