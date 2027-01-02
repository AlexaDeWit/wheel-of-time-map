// Which packs of ground a place needs: see tileSource() in tiles.ts.
import type { XY } from '../contracts';
import { parseTileKey, tileSize, tileSource } from './tiles';

/** The packs that hold the ground a visitor to this spot sees, from coarse to fine. `near` is how many times its own size a tile may be away. */
export function packsNear(tiles: Record<string, string>, [x, y]: XY, near = 0.5): string[] {
  const found = new Set<string>();
  for (const key of Object.keys(tiles)) {
    const t = parseTileKey(key), s = tileSize(t.z), away = (v: number, from: number) => Math.max(0, from - v, v - from - s);
    if (away(x, t.tx * s) <= s * near && away(y, t.ty * s) <= s * near) found.add(tileSource(t, tiles[key]).path);
  }
  return [...found].sort((a, b) => depth(a) - depth(b));
}
const depth = (pack: string) => Number(/^packs\/(\d+)/.exec(pack)?.[1] ?? 0);
