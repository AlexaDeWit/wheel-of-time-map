// The ground exactly as the grid in index.ts draws it near the camera: flat triangles between its vertices.
import { TILE_SAMPLES } from '../../contracts';
import { heightAt, sampleHeightFt, tileSize, type Heights, type TileId } from '../../core/tiles';
import type { Patch } from './tree';

/** Height at a world point inside the tile, which is drawn as 2 x 2 patches of `cells` x `cells`. */
export function drawnFt(id: TileId, d: Heights, cells: number, x: number, y: number): number {
  const size = tileSize(id.z), cell = size / (2 * cells), west = id.tx * size, north = (id.ty + 1) * size, last = 2 * cells - 1;
  const u = (x - west) / cell, v = (north - y) / cell;
  const c = Math.min(last, Math.max(0, Math.floor(u))), r = Math.min(last, Math.max(0, Math.floor(v))), fu = u - c, fv = v - r;
  // Each cell is split from its south-west to its north-east corner. It is `wide` samples across.
  const wide = (TILE_SAMPLES - 1) / (2 * cells), x0 = c * wide + 1, x1 = x0 + wide, y0 = r * wide + 1, y1 = y0 + wide;
  const ne = heightAt(d, x1, y0), sw = heightAt(d, x0, y1);
  if (fu + fv <= 1) { const nw = heightAt(d, x0, y0); return nw + fu * (ne - nw) + fv * (sw - nw); }
  const se = heightAt(d, x1, y1);
  return se + (1 - fu) * (sw - se) + (1 - fv) * (ne - se);
}

/** What the vertex shader in material.ts makes of a patch at a point of the scene, blend to the parent's shape
 *  included. Only for checks: null outside the patch. */
export function shownFt({ node: n, x0, z0, size, quarter }: Patch, cells: number, reach: number, eye: { x: number; y: number; z: number }, x: number, z: number): number | null {
  const cell = size / cells, u = (x - x0) / cell, v = (z - z0) / cell, s = tileSize(n.id.z), p = n.parent;
  if (u < 0 || v < 0 || u > cells || v > cells) return null;
  const west = n.id.tx * s + (quarter & 1) * size, north = n.id.ty * s + (quarter >> 1) * size + size;
  const toward = (gx: number, gz: number) => Math.min(1, Math.max(0, (Math.hypot(x0 + gx * cell - eye.x, eye.y, z0 + gz * cell - eye.z) / (reach * s) - 0.78) / 0.2));
  const vertex = (c: number, r: number) => {
    const slide = toward(c, r), gx = c - (c % 2) * slide, gz = r - (r % 2) * slide, m = p ? toward(gx, gz) : 0;
    const wx = west + gx * cell, wy = north - gz * cell;
    return [gx, gz, sampleHeightFt(n.id, n.data!, wx, wy) * (1 - m) + (m && p ? sampleHeightFt(p.id, p.data!, wx, wy) * m : 0)];
  };
  // Vertices slide by up to a cell, so the triangle over the point may come from the next one.
  for (const dr of [0, 1, -1]) for (const dc of [0, 1, -1]) {
    const c = Math.min(cells - 1, Math.floor(u)) + dc, r = Math.min(cells - 1, Math.floor(v)) + dr;
    if (c < 0 || r < 0 || c >= cells || r >= cells) continue;
    const ne = vertex(c + 1, r), sw = vertex(c, r + 1);
    for (const third of [vertex(c, r), vertex(c + 1, r + 1)]) {
      const ax = ne[0] - third[0], az = ne[1] - third[1], bx = sw[0] - third[0], bz = sw[1] - third[1], area = ax * bz - az * bx;
      if (Math.abs(area) < 1e-9) continue;
      const px = u - third[0], pz = v - third[1], a = (px * bz - pz * bx) / area, b = (ax * pz - az * px) / area;
      if (a >= -1e-6 && b >= -1e-6 && a + b <= 1 + 1e-6) return third[2] + a * (ne[2] - third[2]) + b * (sw[2] - third[2]);
    }
  }
  return null;
}
