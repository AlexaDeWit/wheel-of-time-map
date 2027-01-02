// Tile addresses and decoding. Pure functions with no DOM, so a worker can import this file.
import { decode } from 'fast-png';
import { HEIGHT_OFFSET_FT, TILE_ROOT, TILE_SAMPLES } from '../contracts';

/** Samples a side including the 1-sample border. */
export const TILE_STRIDE = TILE_SAMPLES + 2;

export interface TileId { z: number; tx: number; ty: number }
export const tileKey = (t: TileId) => `${t.z}/${t.tx}/${t.ty}`;
export function parseTileKey(key: string): TileId {
  const [z, tx, ty] = key.split('/').map(Number);
  return { z, tx, ty };
}
/** Path to give to ctx.asset(). For a published world use tileSource(), which also knows packs. */
export const tilePath = (t: TileId, hash: string) => `tiles/${t.z}/${t.tx}_${t.ty}.${hash}.png`;

/** Where a tile's PNG is: a whole file, or bytes `start` to `end` of a pack.
 *  The bake writes one file a tile and a plain hash in `meta.tiles`. A release joins sibling tiles end to
 *  end into packs, to publish and fetch fewer files, and writes "<pack>@<start>-<end>" there instead. */
export interface TileSource { path: string; start?: number; end?: number }
export function tileSource(t: TileId, value: string): TileSource {
  const m = /^(.+)@(\d+)-(\d+)$/.exec(value);
  return m ? { path: `packs/${m[1]}.png`, start: Number(m[2]), end: Number(m[3]) } : { path: tilePath(t, value) };
}

const fetching = new Map<string, Promise<ArrayBuffer>>();
/** The tile's PNG bytes. `url` is ctx.asset(source.path). Works in a worker. Siblings asked for together
 *  share one request, and later ones come from the browser's cache. */
export async function fetchTile(url: string, { start, end }: Pick<TileSource, 'start' | 'end'> = {}): Promise<Uint8Array> {
  let body = fetching.get(url);
  if (!body) {
    body = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      return res.arrayBuffer();
    }).finally(() => fetching.delete(url));
    fetching.set(url, body);
  }
  return new Uint8Array(await body).slice(start, end);
}
const SIZES = Array.from({ length: 24 }, (_, z) => TILE_ROOT / 2 ** z);
/** Miles along a side. Looked up, since every height asked for needs a dozen of these. */
export const tileSize = (z: number) => SIZES[z] ?? TILE_ROOT / 2 ** z;
export const tileParent = (t: TileId): TileId | null =>
  t.z === 0 ? null : { z: t.z - 1, tx: Math.floor(t.tx / 2), ty: Math.floor(t.ty / 2) };

/** Arrays are TILE_STRIDE squared, row 0 at the north border, column 0 at the west border. */
export interface TileData {
  heightFt: Float32Array;
  biome: Uint8Array; trees: Uint8Array;
  /** Raw byte: 128 = shore, above = land, 16 steps a sample. */
  shore: Uint8Array;
  /** 0 well sourced, 255 guessed. */
  guess: Uint8Array;
}

export function decodeTile(png: Uint8Array): TileData {
  const { width, height, channels, data } = decode(png);
  const n = TILE_STRIDE;
  if (width !== n * 2 || height !== n || channels !== 4) throw new Error(`Bad tile: ${width}x${height}x${channels}`);
  const out: TileData = {
    heightFt: new Float32Array(n * n), biome: new Uint8Array(n * n), trees: new Uint8Array(n * n),
    shore: new Uint8Array(n * n), guess: new Uint8Array(n * n),
  };
  for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
    const i = row * n + col, h = (row * width + col) * 4, m = h + n * 4;
    out.heightFt[i] = data[h] * 256 + data[h + 1] - HEIGHT_OFFSET_FT;
    out.biome[i] = data[m];
    out.trees[i] = data[m + 1];
    out.shore[i] = data[m + 2];
    out.guess[i] = 255 - data[m + 3];
  }
  return out;
}

/** Heights in feet, or as whole steps of `stepFt` above `zeroFt`. */
export type Heights = Pick<TileData, 'heightFt'> | { steps: Uint16Array; zeroFt: number; stepFt: number };
/** Height at a world point inside the tile, bilinear. */
export function sampleHeightFt(t: TileId, d: Heights, x: number, y: number): number {
  const size = tileSize(t.z), step = size / (TILE_SAMPLES - 1);
  return heightAt(d, (x - t.tx * size) / step + 1, ((t.ty + 1) * size - y) / step + 1);
}
/** The same, `u` samples from the western and `v` from the northern rim of the tile's border. */
export function heightAt(d: Heights, u: number, v: number): number {
  const last = TILE_STRIDE - 2, c = Math.min(last, Math.max(0, Math.floor(u))), r = Math.min(last, Math.max(0, Math.floor(v)));
  const fu = Math.min(1, Math.max(0, u - c)), fv = Math.min(1, Math.max(0, v - r));
  const i = r * TILE_STRIDE + c, packed = 'steps' in d, h = packed ? d.steps : d.heightFt;
  const at = (h[i] * (1 - fu) + h[i + 1] * fu) * (1 - fv) + (h[i + TILE_STRIDE] * (1 - fu) + h[i + TILE_STRIDE + 1] * fu) * fv;
  return packed ? d.zeroFt + at * d.stepFt : at;
}
