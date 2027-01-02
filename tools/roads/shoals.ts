// Finds where the boats of the coasts lie at their nets: npm run roads -- --lanes. See docs/WORLD.md, "Fishing grounds".
import { FEET_PER_MILE, type World, type XY } from '../../src/contracts';
import { boatsOf, peopleOf } from '../../src/layers/traffic/busy';
import { chance } from '../../src/layers/traffic/rounds';
import { livedIn } from '../../src/layers/settlements/lived';
import { busy } from '../../world/trade.json';

/** Miles from a town to the shore that its boats work from, at the most. */
const TOWN = 16;
/** Miles from the shore that boats go, for so few that nobody crowds anybody, and for each boat more. */
const REACH = { least: 0.8, more: 0.015 };
/** Feet of water they want under them, and miles on every side where it has to be so. */
const DEEP = 6, ROOM = 0.06;
/** Miles between two boats: more than both of them drift. And how far from the middle of their group they lie at the most, as the fish do not keep to one distance from each other. */
const APART = 190 / FEET_PER_MILE, GROUP = 0.16;
/** Miles from a ship's lane to the nearest boat. */
const LANE = 1;
/** Miles that the ground is looked at inland of the shore, to tell whether anybody lives there. */
const INLAND = 3;

/** One place on a shore and the boats off it. The first two numbers are the shore, the rest pairs of hundredths of a mile from there. */
export type Shoal = number[];

/** Where `many` boats lie off a shore, clear of the boats and ships' ways near it. It may look at nothing but what it is given and the ground: see kept.ts. */
function cast(spot: XY, many: number, seed: number, boats: XY[], ways: XY[], ft: (p: XY) => number): Shoal {
  const out: Shoal = [...spot], reach = reachOf(many), taken = [...boats], any = (list: XY[], [x, y]: XY, far: number) => list.some((p) => Math.hypot(p[0] - x, p[1] - y) < far);
  // In groups of one to five. Those lie as often near the shore as farther out.
  for (let i = 0, n = 0, tries = 0, left = 0, mx = 0, my = 0; n < many && i < many * 24; i++) {
    if (!left || tries++ > 10) { const far = reach * chance(i, seed), a = 2 * Math.PI * chance(i, seed + 0.37); left = 1 + Math.floor(5 * chance(i, seed + 0.53) ** 1.5); tries = 0; mx = far * Math.cos(a); my = far * Math.sin(a); }
    const off = GROUP * Math.sqrt(chance(i, seed + 0.61)), b = 2 * Math.PI * chance(i, seed + 0.83), dx = Math.round((mx + off * Math.cos(b)) * 100), dy = Math.round((my + off * Math.sin(b)) * 100), p: XY = [spot[0] + dx / 100, spot[1] + dy / 100];
    if (any(taken, p, APART) || any(ways, p, LANE) || ![[0, 0], [ROOM, 0], [-ROOM, 0], [0, ROOM], [0, -ROOM]].every(([x, y]) => ft([p[0] + x, p[1] + y]) < -DEEP)) continue;
    taken.push(p); out.push(dx, dy); n++; left--;
  }
  return out;
}
const reachOf = (many: number) => REACH.least + REACH.more * many;

/** `ft` is the height of the land, or the sea's bed below 0. `keep` may answer with what was worked out before from the same. */
export function shoals(world: World, ft: (p: XY) => number, keep = (_name: string, _given: unknown, work: () => Shoal) => work()): Shoal[] {
  const { xMin, xMax } = world.meta, lap = xMax - xMin, lived = livedIn(world), { market: { people }, shore: { miles, settled } } = busy, out: Shoal[] = [];
  const coast = world.lines.filter((l) => l.type === 'coast' && !l.id.startsWith('coast-wild-')).flatMap((l) => l.points.map(([x, y]): XY => [x, y]));
  const lanes = (world.lanes ?? []).flatMap((l) => l.points.slice(1).flatMap(([x, y], i) => { const [a, b] = l.points[i], n = Math.ceil(Math.hypot(x - a, y - b) / LANE); return Array.from({ length: n }, (_, k): XY => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); }));
  /** Keeps points apart: is any within `far` of this one? */
  const near = (far: number) => {
    const cells = new Map<string, XY[]>();
    return {
      any: ([x, y]: XY) => { const i = Math.floor(x / far), j = Math.floor(y / far); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (cells.get(`${i + a},${j + b}`)?.some((p) => Math.hypot(p[0] - x, p[1] - y) < far)) return true; return false; },
      /** All within some miles of a point, cell by cell. */
      round: ([x, y]: XY, miles: number) => { const out: XY[] = []; for (let i = Math.floor((x - miles) / far); i <= (x + miles) / far; i++) for (let j = Math.floor((y - miles) / far); j <= (y + miles) / far; j++) for (const p of cells.get(`${i},${j}`) ?? []) if (Math.hypot(p[0] - x, p[1] - y) < miles) out.push(p); return out; },
      add: (p: XY) => { const k = `${Math.floor(p[0] / far)},${Math.floor(p[1] / far)}`, c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]); },
    };
  };
  const ways = near(LANE), boats = near(APART), villages = near(miles);
  for (const p of lanes) ways.add(p);
  const launch = (at: XY, many: number) => {
    const spot: XY = [Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100], reach = reachOf(many) + GROUP + 0.02; // boats lie on hundredths
    const seed = chance(...spot); // from the place itself, so that a new village moves only the boats near it
    const given = [spot, many, seed, boats.round(spot, reach + APART), ways.round(spot, reach + LANE)] as const, shoal = keep(`shoal ${spot}`, given, () => cast(...given, ft));
    for (let i = 2; i < shoal.length; i += 2) boats.add([spot[0] + shoal[i] / 100, spot[1] + shoal[i + 1] / 100]);
    if (shoal.length > 2) out.push(shoal);
  };
  for (const p of world.places) {
    const many = Math.round(boatsOf(peopleOf(p)));
    if (!many) continue;
    let best: XY | undefined, least = TOWN;
    for (const q of coast) { const far = Math.hypot(q[0] - p.pos[0], q[1] - p.pos[1]); if (far < least) { least = far; best = q; } }
    if (best) { villages.add(best); launch(best, many); }
  }
  for (const q of coast) {
    if (villages.any(q)) continue;
    villages.add(q);
    let level = 0;
    for (let k = 0; k < 6; k++) level = Math.max(level, lived.level([q[0] + INLAND * Math.cos((k * Math.PI) / 3), q[1] + INLAND * Math.sin((k * Math.PI) / 3)]));
    // One village has many boats, the next hardly any, and some none.
    const many = Math.round(boatsOf(people) * Math.max(0, 1.9 * chance(...q) - 0.35));
    if (level >= settled && many) launch(q, many);
  }
  return out.map((s) => [s[0] - Math.floor((s[0] - xMin) / lap) * lap, ...s.slice(1)]);
}
