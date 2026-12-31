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
/** Path to give to ctx.asset(). */
export const tilePath = (t: TileId, hash: string) => `tiles/${t.z}/${t.tx}_${t.ty}.${hash}.png`;
export const tileSize = (z: number) => TILE_ROOT / 2 ** z;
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

/** Height at a world point inside the tile, bilinear. */
export function sampleHeightFt(t: TileId, d: TileData, x: number, y: number): number {
  const step = tileSize(t.z) / (TILE_SAMPLES - 1), last = TILE_STRIDE - 2;
  const u = (x - t.tx * tileSize(t.z)) / step + 1, v = ((t.ty + 1) * tileSize(t.z) - y) / step + 1;
  const c = Math.min(last, Math.max(0, Math.floor(u))), r = Math.min(last, Math.max(0, Math.floor(v)));
  const fu = Math.min(1, Math.max(0, u - c)), fv = Math.min(1, Math.max(0, v - r));
  const i = r * TILE_STRIDE + c, h = d.heightFt;
  return (h[i] * (1 - fu) + h[i + 1] * fu) * (1 - fv) + (h[i + TILE_STRIDE] * (1 - fu) + h[i + TILE_STRIDE + 1] * fu) * fv;
}
