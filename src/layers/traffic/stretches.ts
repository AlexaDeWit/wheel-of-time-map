// Who goes on which road: cuts the roads of world/trade.json into stretches, and puts trains, riders and farm carts on them. Pure.
import { LONE } from '../settlements/lone-places';
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { isFilled } from '../../core/pad';
import { padsOf } from '../../core/pads';
import trade from '../../../world/trade.json';
import { WIDEST } from '../roads/span';
import { crossing } from '../roads/crossings';
import { livedIn } from '../settlements/lived';
import { isTown, radiusFt } from '../settlements/size';
import { Course } from '../water/course';
import { landings, toldOf, type Landing } from '../roads/landings';
import { Ferry, Passage } from './ferries';
import { cartsOf, flows, peopleOf, reachOf, stopsOf, walkersOf } from './busy';
import { BEYOND, Round, SORTS, Skirt, caravan, chance, spread, train, type Party } from './rounds';
import { PACES, Timetable, type Office, type Pace } from './timetable';

/** Miles past the edge of a town, and of a village, where its traffic turns round. */
const EDGE = { town: 1.2, village: 0.3 };
/** Miles from a town that its own people go at the most, by the turns of their timetables, and miles between the last of them and the next. */
const TURNS = { near: 5, carts: 4 }, OUTER = 11.2, GAP = 0.15;
/** Miles from a river to where a bridge's ramp has ended. */
const RAMP = 0.06;
/** Miles of road that a turn takes up, where the road itself ends: riders go round beyond the field of the trains. */
const TURN = BEYOND + 0.02;
/** Miles kept from a river that has no bridge. */
const BANK = 0.5;
/** A stretch shorter than this stays empty. */
const LEAST = 2.5;
/** Miles from a town's houses to where those turn who come from a ferry. */
const GATE = 0.06;
/** Miles of road that they need beyond the water. */
const ROOM = 0.45;
/** Miles between the riders of a ferry and the others, where both turn. */
const CLEAR = 0.25;
/** Two roads closer than this, in miles, are one. */
const SAME = 0.06;
/** Hours that people are on the road in a day. */
const DAY = 12;

type Cut = { from: number; to: number };
/** What ends the way of those on foot: a town, with people who come out of it, or something else. */
type End = Cut & { land?: Landing; people?: number };
/** All who travel, one round at a time, in small pieces of work. */
export function* wayfarers(world: Ctx['world'], flat: { elevFt(p: XY): number }): Generator<Party[] | Timetable | void> {
  const { xMin, xMax } = world.meta, lap = xMax - xMin, apart = (a: number, b: number) => a - b - Math.round((a - b) / lap) * lap;
  const course = (id: string) => { const l = world.lines.find((o) => o.id === id && o.type === 'road'); return l && l.points.length > 1 ? new Course(l, lap, flat) : undefined; };
  const rivers: Course[] = [];
  for (const l of world.lines) if (l.type === 'river' && l.points.length > 1) { rivers.push(new Course(l, lap, flat)); yield; }
  const pads = [...padsOf(world).values()], towns = world.places.filter((p) => isTown(p) && !(p.id in LONE));
  yield;
  const spans = world.places.filter((p) => p.landmark?.includes('bridge') || /\bferry\b/i.test(`${p.name} ${p.look} ${p.terrain}`));
  const cells = new Map<string, XY[]>(), cell = (x: number, y: number) => `${Math.round((x - Math.floor((x - xMin) / lap) * lap) / 0.25)},${Math.round(y / 0.25)}`;
  const all = yield* landings(world, flat);
  const { lines } = world, lived = livedIn(world);
  // Who is on the way between which towns: over every road there is, as they lead into each other.
  const roads = [...new Set([...trade.roads.map((r) => r.id), ...lines.filter((l) => l.type === 'road').map((l) => l.id)])].flatMap((id) => course(id) ?? []), places = yield* stopsOf(roads, world.places, lap), busy = yield* flows(roads.map((road, i) => ({ road, stops: places[i] })));
  /** How many roads lead out of a place. */
  const arms = new Map<string, number>();
  places.forEach((list, i) => { for (const { id, at } of list) arms.set(id, (arms.get(id) ?? 0) + +(at > 1) + +(at < roads[i].length - 1)); });
  let seed = 0;
  for (const r of trade.roads) {
    const index = roads.findIndex((c) => c.line.id === r.id), road = roads[index];
    yield;
    if (!road) continue;
    /** Travellers a day, both ways, at a place along it. */
    const travel = (s: number) => { const list = places[index]; let k = 0; while (k < list.length - 2 && list[k + 1].at < s) k++; return Math.max(trade.busy.journeys.least, busy[index][k] ?? 0); };
    const cuts: Cut[] = [{ from: -1, to: TURN }, { from: road.length - TURN, to: road.length + 1 }], taken: XY[] = [];
    // Towns. Their own streets are for those on foot.
    const reach = towns.map((p) => ({ p, far: radiusFt(p) / FEET_PER_MILE + (p.type === 'city' || p.type === 'town' ? EDGE.town : EDGE.village), close: radiusFt(p) / FEET_PER_MILE + GATE, from: Infinity, to: -Infinity, first: Infinity, last: -Infinity }));
    for (let s = 0, n = 0; s <= road.length; s += 0.1) {
      if (++n % 60 === 0) yield;
      const q = road.place(s);
      for (const o of reach) if (Math.abs(q.y - o.p.pos[1]) < o.far) {
        const away = Math.hypot(apart(q.x, o.p.pos[0]), q.y - o.p.pos[1]);
        if (away < o.far) { o.from = Math.min(o.from, s); o.to = Math.max(o.to, s); }
        if (away < o.close) { o.first = Math.min(o.first, s); o.last = Math.max(o.last, s); }
      }
      const near = [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => cells.get(cell(q.x + i * 0.25, q.y + j * 0.25))?.some(([x, y]) => Math.hypot(apart(q.x, x), q.y - y) < SAME + 0.05)));
      if (near || isFilled(pads, q.x, q.y)) cuts.push({ from: Math.max(0, s - 0.3), to: s + 0.3 }); else taken.push([q.x, q.y]);
    }
    // Those who cross a river ride on to the houses, as many ferries lie just outside a town.
    const stops: End[] = [...cuts, ...reach.filter((o) => o.last >= o.first).map((o) => ({ from: o.first, to: o.last, people: peopleOf(o.p) / Math.max(1, arms.get(o.p.id) ?? 1), id: o.p.id }))], skirts: Skirt[] = [];
    for (const { from, to } of reach) if (to >= from) cuts.push({ from, to });
    for (const [x, y] of taken) { const k = cell(x, y), all = cells.get(k); if (all) all.push([x, y]); else cells.set(k, [[x, y]]); }
    // Water. One goes over it only where there is a bridge to go over.
    yield;
    const bridges: End[] = [], ferries: Ferry[] = [];
    for (const c of yield* crossing([road], rivers, lap)) {
      const none = !!toldOf(c) || c.span > WIDEST || trade.unbridged.some((u) => u.river === c.river.line.id && u.road === r.id) || spans.some(({ pos: [x, y] }) => Math.hypot(apart(c.x, x), c.y - y) < 3);
      const land = all.find((o) => o.c.road.line.id === r.id && o.c.river.line.id === c.river.line.id && Math.abs(o.c.along - c.along) < 0.1);
      if (land) ferries.push(new Ferry(land, lap, flat));
      const from = (land?.banks[0] ?? c.along - c.span / 2) - BANK, to = (land?.banks[1] ?? c.along + c.span / 2) + BANK;
      if (none) { cuts.push({ from, to }); stops.push({ from, to, land }); } else bridges.push({ from: c.along - c.span / 2 - RAMP, to: c.along + c.span / 2 + RAMP });
    }
    cuts.sort((a, b) => a.from - b.from);
    // The ferries' own riders. They go as far as the next town or ferry, or as far as they get in a day's errand, and have the lane to themselves.
    const own: { from: number; to: number }[] = [];
    for (const ferry of ferries) {
      yield;
      const others = stops.filter((o) => o.land !== ferry.land);
      const { banks: [low, high] } = ferry.land, far = others.reduce((n, o) => (o.to > high ? Math.min(n, Math.max(high, o.from)) : n), road.length), near = others.filter((o) => o.from < low).map((o) => ({ to: Math.min(low, o.to) })).reduce((n, o) => Math.max(n, o.to), 0);
      if (Math.min(far - high, low - near) < ROOM) continue; // a town at the landing
      const p = new Passage(ferry, [far - high, low - near], skirts, [low - BANK, high + BANK]);
      own.push(p);
      yield Array.from({ length: p.slots }, (_, i): Party => { const mine = (seed += 0.137) % 1; return { sort: 'riders', round: p, phase: i / p.slots, seed: mine, ...train(0, 1 + Math.floor(mine * 3.6), mine) }; });
    }
    let last = cuts[0];
    for (const next of cuts.slice(1)) {
      if (next.from > last.to) {
        yield;
        const a = last.to, b = next.from, { foot: _, ...share } = trade.busy.share, day = travel((a + b) / 2);
        /** How many of them are on a stretch at once. */
        const some = (share: number, mph: number, long: number) => Math.max(1, Math.round((day * share * long) / (mph * DAY)));
        if (b - a >= LEAST) {
          if (r.wagons[1]) {
            // Here and there a caravan of the Tuatha'an is on its way among the merchants.
            const mine = (seed += 0.137) % 1, trains = some(share.trains, SORTS.trains.mph, b - a), [few, many] = trade.busy.tuathaan.wagons, homes = Math.floor((b - a) / trade.busy.tuathaan.miles + chance(Math.round(a * 10), mine)), all = trains + homes, every = homes ? Math.floor(all / homes) : 0, first = Math.floor(chance(3, mine) * every);
            const round = new Round(road, a, b, SORTS.trains), parties = spread(round, 'trains', all, mine, (v, i) => every && i % every === first && i < homes * every ? caravan(Math.round(few + v * (many - few)), v) : train(Math.round(r.wagons[0] + v * (r.wagons[1] - r.wagons[0])), r.guards, v));
            skirts.push(new Skirt(a, round, false, parties), new Skirt(b, round, true, parties));
            yield parties;
          }
          const from = own.reduce((n, o) => (o.from < a && o.to > a ? Math.max(n, o.to + CLEAR) : n), a - BEYOND), to = own.reduce((n, o) => (o.to > b && o.from < b ? Math.min(n, o.from - CLEAR) : n), b + BEYOND);
          if (to - from > LEAST) yield spread(new Round(road, from, to, SORTS.riders, skirts), 'riders', some(share.riders, SORTS.riders.mph, to - from), (seed += 0.137) % 1, (v) => train(0, 1 + Math.floor(v * 2.6), v));
        }
        last = next;
      } else last = { from: last.from, to: Math.max(last.to, next.to) };
    }
    // Those on foot and the carts, from one town's houses to the next. A plain bridge is too narrow for so many lanes.
    const ends = [...stops, ...bridges].sort((p, q) => p.from - q.from);
    let before: End = ends[0];
    for (const after of ends.slice(1)) {
      if (after.from <= before.to) { if (after.to > before.to || (after.people ?? 0) > (before.people ?? 0)) before = { from: before.from, to: Math.max(before.to, after.to), people: Math.max(before.people ?? 0, after.people ?? 0) }; continue; }
      const a = before.to, b = after.from, long = b - a, near = skirts.filter(({ s }) => s > a - 1 && s < b + 1);
      const office = (pace: Pace, gate: number, way: 1 | -1, room: number, daily: readonly number[]): Office => ({ road, pace, gate, way, room, daily, skirts: near.filter(({ s }) => (s - gate) * way > -1 && (s - gate) * way < room + 1), seed: (seed += 0.137) % 1 });
      const far = yield* new Timetable(office(PACES.far, a, 1, long, [(travel((a + b) / 2) * trade.busy.share.foot) / 2])).fill();
      yield;
      if (long > 1 && far.count) yield far;
      const home = function* (gate: number, way: 1 | -1, room: number, people: number) {
        for (const [pace, turns, all] of [[PACES.near, TURNS.near, walkersOf(people)], [PACES.carts, TURNS.carts, cartsOf(people)]] as const) {
          const t = yield* new Timetable(office(pace, gate, way, room, reachOf(people, turns).map((v) => v * all))).fill();
          if (t.count) yield t;
        }
      };
      const both = !!before.people && !!after.people, most = Math.min(OUTER, both ? long / 2 - GAP : long), left = before.people ? most : 0, right = after.people ? most : 0;
      if (left) yield* home(a, 1, left, before.people!);
      if (right) yield* home(b, -1, right, after.people!);
      // Villages that the map does not name.
      const { miles, people, settled } = trade.busy.market, lo = a + left + GAP, hi = b - right - GAP, n = Math.floor((hi - lo) / miles), step = (hi - lo) / Math.max(1, n);
      for (let k = 0; k < n; k++) {
        yield;
        const gate = lo + (k + 0.5) * step, q = road.place(gate), level = lived.level([q.x - Math.floor((q.x - xMin) / lap) * lap, q.y]);
        if (level < settled) continue;
        for (const way of [1, -1] as const) yield* home(gate, way, step / 2 - GAP / 2, people * level / 2);
      }
      before = after;
    }
  }
}
