// Where the signal towers of the Borderlands stand. The books give the chains and hardly a distance: towers line the Blight and
// pass their warnings from hill to hill to the fortresses and the capital (EotW 48, ToM prologue). Which hills, and how far apart,
// is ours. Each tower here stands on one that the next can see.
import { readFileSync, writeFileSync } from 'node:fs';
import { type World, type XY } from '../../src/contracts';
import { inRing } from '../../src/layers/settlements/lived';
import { Ground } from '../roads/ground';

/** Miles between towers. A heliograph carries farther, but not through a Borderland winter. */
const APART = 9;
/** Miles that a tower may stand from its even place in the chain. */
const ROOM = 1.9;
/** Feet from the ground to the mirror. */
const EYE = 60;
/** From the towers on the Border to those who send the lances. Names are places that stand already. */
const INLAND: readonly (readonly [land: string, ...by: string[]])[] = [
  ['saldaea', 'border:-819', 'maradon'],
  ['kandor', 'heeth-tower', 'barklan-tower', 'chachin'],
  ['arafel', 'border:60', 'shol-arbela'],
  ['shienar', 'blight-border-towers', 'fal-dara', 'camron-caan', 'fal-moran'],
];
const LANDS = ['saldaea', 'kandor', 'arafel', 'shienar'] as const;
type Site = { at: XY; ft: number };
/** A point of a line: a tower of its own, or the place that stands there. `border` is a tower that the line along the Blight has already. */
type Point = [x: number, y: number, is?: string];

export function run(root: string, out: string) {
  const world = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World, listed = JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as World['places'], ground = new Ground(root, world);
  const place = new Map(listed.map((p) => [p.id, p.pos])), edge = world.lines.find((l) => l.id === 'blightborder')!.points.map(([x, y]): XY => [x, y]);
  const nextTo = (p: XY, q: XY) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const onBorder = (x: number): XY => { const i = edge.findIndex((p) => p[0] >= x), a = edge[i - 1], b = edge[i]; return [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - 1.6]; };
  const landAt = ([x, y]: XY) => LANDS.find((id) => world.regions.find((r) => r.id === id)!.rings.some((ring) => inRing(ring, x, y - 6)));
  const roads = world.lines.filter((l) => l.type === 'road').flatMap((l) => l.points.slice(1).map((b, i) => [l.points[i], b] as const));
  const offRoad = ([x, y]: XY) => Math.min(...roads.filter(([a, b]) => Math.min(a[0], b[0]) < x + 1 && Math.max(a[0], b[0]) > x - 1 && Math.min(a[1], b[1]) < y + 1 && Math.max(a[1], b[1]) > y - 1).map(([a, b]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  }));
  const towns = listed.filter((p) => ['city', 'town', 'village', 'fortress', 'inn', 'ruin', 'stedding'].includes(p.type));
  /** Good hills near a point, the best first. */
  const hills = (near: XY): Site[] => {
    const all: Site[] = [], n = 15;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const at: XY = [near[0] + (i / n) * ROOM, near[1] + (j / n) * ROOM];
      if (nextTo(at, near) > ROOM || ground.isSea(at) || towns.some((p) => nextTo(p.pos, at) < 1.6) || offRoad(at) < 0.12) continue;
      if (ground.land(9).toll(Math.round(at[0] / ground.land(9).step), Math.round(at[1] / ground.land(9).step)) > 2.4) continue; // a river bank, or a bog
      all.push({ at, ft: ground.ft(at) });
    }
    all.sort((p, q) => q.ft - p.ft);
    const best: Site[] = [];
    for (const s of all) if (best.length < 9 && best.every((b) => nextTo(b.at, s.at) > 0.35)) best.push(s);
    return best;
  };
  /** How many feet the line from one mirror to the other clears the ground by, at its lowest. */
  const clears = (p: Site, q: Site) => {
    let least = Infinity;
    for (let k = 1; k < 36; k++) { const t = k / 36; least = Math.min(least, p.ft + EYE + (q.ft - p.ft) * t - ground.ft([p.at[0] + (q.at[0] - p.at[0]) * t, p.at[1] + (q.at[1] - p.at[1]) * t])); }
    return least;
  };
  let blind = 0;
  const chain = (from: XY | undefined, line: XY[], to: XY | undefined): XY[] => {
    const ends = (p: XY | undefined): Site[] => (p ? [{ at: p, ft: ground.ft(p) + 40 }] : []);
    const steps = [ends(from), ...line.map(hills), ends(to)].filter((s) => s.length);
    let paths = steps[0].map((s) => ({ score: 0, way: [s] }));
    for (const step of steps.slice(1)) paths = step.map((s) => {
      const top = paths.map((p) => { const over = clears(p.way[p.way.length - 1], s); return { score: p.score + s.ft / 250 + Math.min(1, over / 60) - (over < 0 ? 6 - over / 100 : 0), p }; }).sort((a, b) => b.score - a.score)[0];
      return { score: top.score, way: [...top.p.way, s] };
    });
    const { way } = paths.sort((a, b) => b.score - a.score)[0];
    way.forEach((s, i) => { if (i && clears(way[i - 1], s) < 0) blind++; });
    return way.slice(from ? 1 : 0, to ? -1 : undefined).map((s) => s.at);
  };
  const between = (a: XY, b: XY): XY[] => { const n = Math.max(1, Math.round(nextTo(a, b) / APART)); return Array.from({ length: n - 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]); };

  // Along the Border, from the west of Saldaea to Mos Shirare.
  const watch = ['farmay-tower', 'heeth-tower', 'rena-tower', 'blight-border-towers', 'fal-sion'], line: XY[] = [];
  for (let x = -1160; x < 700; x += APART) { const p = onBorder(x); if (watch.every((w) => nextTo(place.get(w)!, p) > 4.5)) line.push(p); }
  const chains: { id: string; land: string; at: Point[] }[] = [];
  const round = (p: XY, is?: string): Point => [Number(p[0].toFixed(2)), Number(p[1].toFixed(2)), ...(is ? [is] : [])] as Point;
  const all = chain(undefined, line, undefined);
  const border = [...all.map((p) => round(p)), ...watch.map((id) => round(place.get(id)!, id))].sort((p, q) => p[0] - q[0]);
  for (const land of LANDS) chains.push({ id: `border-${land}`, land, at: border.filter(([x, y]) => (landAt([x, y]) ?? landAt([x, y - 10]) ?? 'shienar') === land) });
  for (const [land, ...by] of INLAND) {
    const stops = by.map((id): [XY, string] => { if (!id.startsWith('border:')) return [place.get(id)!, id]; const x = Number(id.slice(7)); return [all.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)), 'border']; });
    chains.push({ id: `inland-${land}`, land, at: [round(...stops[0]), ...stops.slice(1).flatMap(([to, id], i) => [...chain(stops[i][0], between(stops[i][0], to), to).map((p) => round(p)), round(to, id)])] });
  }
  writeFileSync(out, `{\n${chains.map((c) => `  ${JSON.stringify(c.id)}: ${JSON.stringify({ land: c.land, at: c.at })}`).join(',\n')}\n}\n`);
  console.log(chains.map((c) => `${c.id} ${c.at.length}`).join(', '), `| ${blind} cannot see the next`);
}
