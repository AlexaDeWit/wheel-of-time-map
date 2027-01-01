// Ports that the plan puts a little way from their water move to it. The plan is only good to some miles, and the bake
// draws a river's bends and a coast's coves by itself, so no place can know beforehand where its bank will be.
// Comes before the roads, which then run to where the town stands. See docs/WORLD.md, "Harbours".
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Biome, FEET_PER_MILE, type Place, type World, type XY } from '../../src/contracts';
import { radiusFt } from '../../src/layers/settlements/size';
import { Ground } from '../roads/roads';
import { coursesOf, type Port, type Ports } from './harbours';

/** Miles a town may move: to a river, where the plan already knows the bank, and to the sea. */
const RIVER = 2, SEA = 12;

/** Where a river port stands so that its edge is on the bank, or null if no river is near. */
export function toBank(world: World, { pos }: Place, R: number, river?: string): XY | null {
  const lap = world.meta.xMax - world.meta.xMin;
  let best: { x: number; y: number; half: number; gap: number } | undefined;
  for (const c of coursesOf(world.lines, lap, river)) for (const { from, to, minX, minY, maxX, maxY } of c.pieces()) {
    const shift = Math.round((pos[0] - minX) / lap) * lap;
    if (pos[0] < minX + shift - RIVER - 1 || pos[0] > maxX + shift + RIVER + 1 || pos[1] < minY - RIVER - 1 || pos[1] > maxY + RIVER + 1) continue;
    for (let n = Math.max(1, Math.ceil((to - from) / 0.01)), i = 0; i <= n; i++) {
      const { x, y, halfWidth } = c.place(from + ((to - from) * i) / n), gap = Math.hypot(pos[0] - x - shift, pos[1] - y) - halfWidth;
      if (halfWidth * FEET_PER_MILE >= 70 && gap < RIVER && (!best || gap < best.gap)) best = { x: x + shift, y, half: halfWidth, gap };
    }
  }
  if (!best) return null;
  const want = best.half + R * 0.9, d = best.half + best.gap;
  if (d <= best.half + R + 300 / FEET_PER_MILE) return pos;
  return [best.x + ((pos[0] - best.x) * want) / d, best.y + ((pos[1] - best.y) * want) / d];
}

/** Where a seaport stands: behind the nearest shore with open water before it. */
export function toShore(ground: Pick<Ground, 'ft' | 'biome'>, { pos }: Place, R: number): XY | null {
  const wet = (x: number, y: number) => ground.biome([x, y]) === Biome.Lake || ground.ft([x, y], 9) < -1.5;
  for (let d = 0; d <= SEA; d += 0.05) {
    const n = Math.max(8, Math.ceil(d * 2 * Math.PI / 0.15));
    let way: { a: number; open: number } | undefined;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      if (!wet(pos[0] + c * d, pos[1] + s * d)) continue;
      let open = 0;
      for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) for (let e = 0.06; e <= 0.9; e += 0.06) if (wet(pos[0] + c * d + e * Math.cos(a + b), pos[1] + s * d + e * Math.sin(a + b))) open++;
      if (open >= 65 && (!way || open > way.open)) way = { a, open };
    }
    if (!way) continue;
    // Shores bend, so it stands back until hardly any of the town is in the water.
    const { a } = way, at = (back: number): XY => [pos[0] + Math.cos(a) * (d - back), pos[1] + Math.sin(a) * (d - back)];
    const share = ([x, y]: XY) => { let n = 0; for (let i = 0; i < 200; i++) { const r = 1.04 * R * Math.sqrt((i + 0.5) / 200); if (wet(x + r * Math.cos(i * 2.4), y + r * Math.sin(i * 2.4))) n++; } return n / 200; };
    if (d <= R * 1.25 && share(pos) < 0.005) return pos;
    let best = at(R), least = share(best);
    for (let back = 1.05; back <= 1.6 && least >= 0.005; back += 0.05) { const to = at(R * back), s = share(to); if (s < least) { least = s; best = to; } }
    return best;
  }
  return null;
}

/** How far each place of a baked world stands from where world/ has it. */
export function movedFrom(from: string, world: World): { was: XY; now: XY }[] {
  const read = (path: string): Place[] => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []), areas = existsSync(`${from}/areas`) ? readdirSync(`${from}/areas`) : [];
  const at = new Map(world.places.map((p) => [p.id, p.pos]));
  return [`${from}/skeleton/places.json`, ...areas.map((a) => `${from}/areas/${a}/places.json`)].flatMap(read).flatMap(({ id, pos }) => {
    const now = at.get(id);
    return now && Math.hypot(now[0] - pos[0], now[1] - pos[1]) > 0.02 ? [{ was: pos, now }] : [];
  });
}

export function run(from: string, root: string) {
  const file = `${root}/world.json`, world = JSON.parse(readFileSync(file, 'utf8')) as World;
  if (world.meta.maxZoom < 4) return;
  const ports = JSON.parse(readFileSync(`${from}/harbours.json`, 'utf8')) as Ports, ground = new Ground(root, world), went: [Place, XY][] = [];
  for (const place of world.places) {
    const port = ports[place.id] as Port | undefined;
    if (!port || port.ring) continue;
    const R = radiusFt(place) / FEET_PER_MILE, to = toBank(world, place, R, port.river) ?? toShore(ground, place, R);
    if (!to) console.log(`Warning: ${place.id} is a port too far from any water to move to it`);
    if (to && to !== place.pos) went.push([place, to]);
  }
  for (const [place, [x, y]] of went) {
    const dx = x - place.pos[0], dy = y - place.pos[1], city = world.meta.relief?.cities?.[place.id];
    if (city) { city[0] += dx; city[1] += dy; }
    place.pos = [+x.toFixed(3), +y.toFixed(3)];
    console.log(`${place.id} moves ${Math.hypot(dx, dy).toFixed(2)} miles to its water`);
  }
  // The land is smoothed where towns stand, so it is asked only now.
  const now = new Ground(root, world);
  for (const [place] of went) place.elevFt = Math.round(now.ft(place.pos));
  writeFileSync(file, JSON.stringify(world));
}
