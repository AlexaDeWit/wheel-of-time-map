import { existsSync, readFileSync, readdirSync } from 'node:fs';
import type { Place, World, XY } from '../../src/contracts';

/** How far each place of a baked world stands from where world/ has it. */
export function movedFrom(from: string, world: World): { was: XY; now: XY }[] {
  const read = (path: string): Place[] => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []), areas = existsSync(`${from}/areas`) ? readdirSync(`${from}/areas`) : [];
  const at = new Map(world.places.map((p) => [p.id, p.pos]));
  return [`${from}/skeleton/places.json`, ...areas.map((a) => `${from}/areas/${a}/places.json`)].flatMap(read).flatMap(({ id, pos }) => {
    const now = at.get(id);
    return now && Math.hypot(now[0] - pos[0], now[1] - pos[1]) > 0.02 ? [{ was: pos, now }] : [];
  });
}
