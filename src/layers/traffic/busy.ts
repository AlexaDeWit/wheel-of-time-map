// How many people are on the roads, worked out from where they live. Round every town go those who live by its market, and
// between towns those who have business farther off: the more people at both ends, and the nearer they are, the more of them.
// The books tell of a few roads, and the numbers in world/trade.json are set so that those come out as told. Pure.
import type { Place } from '../../contracts';
import cities from '../../../world/cities.json';
import farming from '../../../world/farming.json';
import trade from '../../../world/trade.json';
import type { Course } from '../water/course';

const { busy } = trade, KIN = farming.people as unknown as Record<string, number[]>;
/** Everybody who lives in a place, by world/cities.json or world/farming.json. */
export function peopleOf(p: Place): number {
  if (p.status !== 'inhabited') return 0;
  return (cities as Record<string, { people?: number }>)[p.id]?.people ?? (KIN[p.type] ?? (p.type === 'city' ? busy.city.people : undefined))?.[p.importance - 1] ?? 0;
}
/** Parties on foot, and carts, that leave a place in a day. A village sends out a larger share of its people than a city does. */
export const walkersOf = (people: number) => busy.walkers.of * people ** busy.walkers.power;
export const cartsOf = (people: number) => busy.carts.of * people ** busy.carts.power;
/** Fishing boats of a place on the water. */
export const boatsOf = (people: number) => busy.boats.of * people ** busy.boats.power;
/** How far they go, as shares of each turn of the timetable: people from a village go to the next, and a great city is fed from far. */
export function reachOf(people: number, turns: number): number[] {
  const wide = Math.min(1, Math.max(0, (Math.log10(Math.max(people, 1)) - 2.5) / 3)), fall = 0.5 + 0.65 * wide, all = Array.from({ length: turns }, (_, j) => fall ** j), sum = all.reduce((n, v) => n + v, 0);
  return all.map((v) => v / sum);
}

/** A place on a road: miles along it, and its people. */
export interface Stop { at: number; people: number; id: string }
interface Link { to: number; miles: number; road: number; leg: number }
/** Travellers a day both ways on each leg of each road, between one stop and the next. Stops with one id on two roads join them. */
export function* flows(roads: readonly { road: Course; stops: readonly Stop[] }[]): Generator<void, number[][]> {
  const ids = new Map<string, number>(), people: number[] = [], links: Link[][] = [];
  const node = (s: Stop) => { let n = ids.get(s.id); if (n === undefined) { ids.set(s.id, (n = people.length)); people.push(0); links.push([]); } people[n] = Math.max(people[n], s.people); return n; };
  const out = roads.map(({ stops }, road) => stops.slice(1).map((b, leg) => {
    const a = node(stops[leg]), to = node(b), miles = Math.max(0.5, b.at - stops[leg].at);
    links[a].push({ to, miles, road, leg }); links[to].push({ to: a, miles, road, leg });
    return 0;
  }));
  // From each place by the shortest way to all others.
  for (let from = 0; from < people.length; from++) {
    if (!people[from]) continue;
    yield;
    const far = people.map(() => Infinity), by: ({ from: number } & Link | undefined)[] = people.map(() => undefined), open = new Set([from]);
    far[from] = 0;
    while (open.size) {
      let at = -1;
      for (const n of open) if (at < 0 || far[n] < far[at]) at = n;
      open.delete(at);
      for (const l of links[at]) if (far[at] + l.miles < far[l.to]) { far[l.to] = far[at] + l.miles; by[l.to] = { from: at, ...l }; open.add(l.to); }
    }
    for (let to = 0; to < from; to++) {
      if (!people[to] || far[to] === Infinity) continue;
      const a_day = (busy.journeys.of * (people[from] * people[to]) ** busy.journeys.power) / (far[to] + busy.journeys.near) ** busy.journeys.fall;
      for (let n = to, l = by[n]; l; n = l.from, l = by[n]) out[l.road][l.leg] += a_day;
    }
  }
  return out;
}

/** The places on each road, and where it starts, ends and meets another road. */
export function* stopsOf(roads: readonly Course[], places: readonly Place[], lap: number): Generator<void, Stop[][]> {
  const off = (a: number, b: number) => a - b - Math.round((a - b) / lap) * lap, out: Stop[][] = [], settled = places.map((p) => ({ p, people: peopleOf(p) })).filter((o) => o.people);
  for (const road of roads) {
    const best = settled.map(() => ({ far: BESIDE, at: 0 }));
    let n = 0;
    for (let s = 0; s <= road.length; s += 0.5) {
      if (++n % 100 === 0) yield;
      const q = road.place(s);
      settled.forEach(({ p }, i) => { if (Math.abs(q.y - p.pos[1]) > BESIDE) return; const far = Math.hypot(off(q.x, p.pos[0]), q.y - p.pos[1]); if (far < best[i].far) best[i] = { far, at: s }; });
    }
    out.push(best.flatMap((b, i) => (b.far < BESIDE ? [{ at: b.at, people: settled[i].people, id: settled[i].p.id }] : [])));
  }
  for (const [i, road] of roads.entries()) for (const at of [0, road.length]) {
    const q = road.place(at), known = out[i].find((o) => Math.abs(o.at - at) < BESIDE);
    if (known) continue;
    const id = `${road.line.id} ${at ? 'end' : 'start'}`;
    out[i].push({ at, people: 0, id });
    for (const [j, other] of roads.entries()) {
      if (j === i) continue;
      yield;
      let far = JOINS, s = -1;
      for (let t = 0; t <= other.length; t += 0.5) { const p = other.place(t), d = Math.abs(p.y - q.y) < far ? Math.hypot(off(p.x, q.x), p.y - q.y) : Infinity; if (d < far) { far = d; s = t; } }
      if (s >= 0) out[j].push({ at: s, people: 0, id });
    }
  }
  for (const stops of out) stops.sort((a, b) => a.at - b.at);
  return out;
}
/** Miles from a road within which a place lies on it, and a road's end joins another. */
const BESIDE = 4, JOINS = 2;
