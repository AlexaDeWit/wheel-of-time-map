// Who goes on which road: cuts the roads of world/trade.json into stretches, and puts trains, riders and farm carts on them. Pure.
import { LONE } from '../settlements/lone-places';
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { isFilled } from '../../core/pad';
import { padsOf } from '../../core/pads';
import trade from '../../../world/trade.json';
import { WIDEST } from '../roads/span';
import { crossing } from '../roads/crossings';
import { isTown, radiusFt } from '../settlements/size';
import { Course } from '../water/course';
import { landings, toldOf, type Landing } from '../roads/landings';
import { Ferry, Passage } from './ferries';
import { Round, SORTS, spread, train, type Party } from './rounds';

/** Miles past the edge of a town, and of a village, where its traffic turns round. */
const EDGE = { town: 1.2, village: 0.3 };
/** Miles that carts turn short of whatever ends their stretch, and how far out farmers come from. */
const SHORT = 0.35, MARKET = 11;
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
/** Farm carts out of a place at any time, by importance from 1 to 5. */
const CARTS = { town: [14, 10, 7, 5, 4], village: [3, 3, 2, 2, 1] };

type Cut = { from: number; to: number; carts: number };
/** All who travel, one round at a time, in small pieces of work. */
export function* wayfarers(world: Ctx['world'], flat: { elevFt(p: XY): number }): Generator<Party[] | void> {
  const { xMin, xMax } = world.meta, lap = xMax - xMin, apart = (a: number, b: number) => a - b - Math.round((a - b) / lap) * lap;
  const course = (id: string) => { const l = world.lines.find((o) => o.id === id && o.type === 'road'); return l && l.points.length > 1 ? new Course(l, lap, flat) : undefined; };
  const rivers: Course[] = [];
  for (const l of world.lines) if (l.type === 'river' && l.points.length > 1) { rivers.push(new Course(l, lap, flat)); yield; }
  const pads = [...padsOf(world).values()], towns = world.places.filter((p) => isTown(p) && !(p.id in LONE));
  yield;
  const spans = world.places.filter((p) => p.landmark?.includes('bridge') || /\bferry\b/i.test(`${p.name} ${p.look} ${p.terrain}`));
  const cells = new Map<string, XY[]>(), cell = (x: number, y: number) => `${Math.round((x - Math.floor((x - xMin) / lap) * lap) / 0.25)},${Math.round(y / 0.25)}`;
  const all = yield* landings(world, flat);
  let seed = 0;
  for (const r of trade.roads) {
    const road = course(r.id);
    yield;
    if (!road) continue;
    const cuts: Cut[] = [{ from: -1, to: 0, carts: 0 }, { from: road.length, to: road.length + 1, carts: 0 }], taken: XY[] = [];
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
      if (near || isFilled(pads, q.x, q.y)) cuts.push({ from: Math.max(0, s - 0.3), to: s + 0.3, carts: 0 }); else taken.push([q.x, q.y]);
    }
    // Those who cross a river ride on to the houses, as many ferries lie just outside a town.
    const stops: { from: number; to: number; land?: Landing }[] = [...cuts, ...reach.filter((o) => o.last >= o.first).map((o) => ({ from: o.first, to: o.last }))];
    for (const { p, from, to } of reach) if (to >= from) cuts.push({ from, to, carts: CARTS[p.type === 'city' || p.type === 'town' ? 'town' : 'village'][p.importance - 1] });
    for (const [x, y] of taken) { const k = cell(x, y), all = cells.get(k); if (all) all.push([x, y]); else cells.set(k, [[x, y]]); }
    // Water. One goes over it only where there is a bridge to go over.
    yield;
    const bridges: number[] = [], ferries: Ferry[] = [];
    for (const c of yield* crossing([road], rivers, lap)) {
      const none = !!toldOf(c) || c.span > WIDEST || trade.unbridged.some((u) => u.river === c.river.line.id && u.road === r.id) || spans.some(({ pos: [x, y] }) => Math.hypot(apart(c.x, x), c.y - y) < 3);
      const land = all.find((o) => o.c.road.line.id === r.id && o.c.river.line.id === c.river.line.id && Math.abs(o.c.along - c.along) < 0.1);
      if (land) ferries.push(new Ferry(land, lap, flat));
      const from = (land?.banks[0] ?? c.along - c.span / 2) - BANK, to = (land?.banks[1] ?? c.along + c.span / 2) + BANK;
      if (none) { cuts.push({ from, to, carts: 0 }); stops.push({ from, to, land }); } else bridges.push(c.along);
    }
    cuts.sort((a, b) => a.from - b.from);
    // The ferries' own riders. They go as far as the next town or ferry, or as far as they get in a day's errand, and have the lane to themselves.
    const own: { from: number; to: number }[] = [];
    for (const ferry of ferries) {
      yield;
      const others = stops.filter((o) => o.land !== ferry.land);
      const { banks: [low, high] } = ferry.land, far = others.reduce((n, o) => (o.to > high ? Math.min(n, Math.max(high, o.from)) : n), road.length), near = others.filter((o) => o.from < low).map((o) => ({ to: Math.min(low, o.to) })).reduce((n, o) => Math.max(n, o.to), 0);
      if (Math.min(far - high, low - near) < ROOM) continue; // a town at the landing
      const p = new Passage(ferry, [far - high, low - near], [low - BANK, high + BANK]);
      own.push(p);
      yield Array.from({ length: p.slots }, (_, i): Party => { const mine = (seed += 0.137) % 1; return { sort: 'riders', round: p, phase: i / p.slots, seed: mine, ...train(0, 1 + Math.floor(mine * 3.6), mine) }; });
    }
    let last = cuts[0];
    for (const next of cuts.slice(1)) {
      if (next.from > last.to) {
        yield;
        const a = last.to, b = next.from, long = b - a, some = (per: number) => Math.max(1, Math.round((per * long) / 100));
        if (long >= LEAST) {
          if (r.trains) yield spread(new Round(road, a, b, SORTS.trains), 'trains', some(r.trains), (seed += 0.137) % 1, (v) => train(Math.round(r.wagons[0] + v * (r.wagons[1] - r.wagons[0])), r.guards, v));
          const from = own.reduce((n, o) => (o.from < a && o.to > a ? Math.max(n, o.to + CLEAR) : n), a), to = own.reduce((n, o) => (o.to > b && o.from < b ? Math.min(n, o.from - CLEAR) : n), b);
          if (r.riders && to - from > LEAST) yield spread(new Round(road, from, to, SORTS.riders), 'riders', some(r.riders), (seed += 0.137) % 1, (v) => train(0, 1 + Math.floor(v * 2.6), v));
          bridges.sort((u, v) => u - v);
          const first = bridges.find((s) => s > a), before = bridges.filter((s) => s < b).at(-1);
          for (const [count, lo, hi] of [[last.carts, a + SHORT, Math.min(a + MARKET, a + long / 2, first ?? Infinity) - SHORT], [next.carts, Math.max(b - MARKET, b - long / 2, before ?? -Infinity) + SHORT, b - SHORT]] as const)
            if (count && hi - lo > 1) yield spread(new Round(road, lo, hi, SORTS.carts), 'carts', Math.max(1, Math.round((count * (hi - lo)) / MARKET)), (seed += 0.137) % 1, (v) => ({ members: [{ team: 'cart', behind: 0, aside: 0, seed: v }], long: 24 }));
        }
        last = next;
      } else last = { from: last.from, to: Math.max(last.to, next.to), carts: next.to > last.to ? next.carts : last.carts };
    }
  }
}
