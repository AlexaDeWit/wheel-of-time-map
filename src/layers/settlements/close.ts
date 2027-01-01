// A piece of a town as it looks from its streets. From afar one big shape stands for a whole terrace. Near
// by, that shape makes way for what it stands for: a row of houses at their true size, each with its own
// front door, roof and chimney, and a walled yard behind it, as on the long narrow plots of medieval towns.
// Floors and paving are thin here, so that people could walk on them. Same rules as plan.ts: pure and repeatable.
import { BRICK, CROPS, DARK, GRASS, GROUND, PAVING, THATCH, WATER } from './kits';
import { Use, walk, type Home, type Part, type Town } from './plan';
import { hashText, seeded } from './random';
import type { Shape } from './shapes';

/** Feet from the town's centre. */
export interface Cell { x0: number; z0: number; x1: number; z1: number }
/** Side of a floor tile: this or a little less, so that whole tiles fill a district. */
const TILE = 125;
/** Parts from this order on are details, for the nearest streets only. */
export const DETAIL = 0.5;
/** Height of the trodden ground, the paving and the water above the land, in feet. */
export const FLOOR_FT = 0.5, PAVED_FT = 0.9, WATER_FT = 1.1;

/** True if a town has a floor at this point. Built once for a town. */
export function floorOf(parts: Part[]): (x: number, z: number) => boolean {
  const STEP = 64, on = new Set<number>(), key = (i: number, j: number) => i * 65536 + j;
  for (const p of parts) if (p.shape === 'floor') {
    for (let i = Math.round((p.x - p.w / 2) / STEP); i <= Math.round((p.x + p.w / 2) / STEP); i++) for (let j = Math.round((p.z - p.d / 2) / STEP); j <= Math.round((p.z + p.d / 2) / STEP); j++) on.add(key(i, j));
  }
  return (x, z) => on.has(key(Math.round(x / STEP), Math.round(z / STEP)));
}

export function* closeUp(town: Town, homes: Home[], floored: (x: number, z: number) => boolean, { x0, z0, x1, z1 }: Cell): Generator<void, Part[]> {
  const out: Part[] = [], rng = seeded(hashText(`${x0},${z0}`)), between = (a: number, b: number) => a + (b - a) * rng();
  const add = (shape: Shape, mat: Part['mat'], use: Use, x: number, z: number, turn: number, w: number, h: number, d: number, up = 0, shade = between(0.9, 1.08)) => out.push({ shape, mat, use, x, z, turn, w, h, d, up, shade, order });
  let order = 0;
  const inside = (x: number, z: number) => x >= x0 && x < x1 && z >= z0 && z < z1;

  if (town.urban) {
    const n = Math.ceil((x1 - x0) / TILE), tile = (x1 - x0) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = x0 + (i + 0.5) * tile, z = z0 + (j + 0.5) * tile;
      if (floored(x, z) && !town.blocked(x, z)) add('floor', GROUND, Use.Ground, x, z, 0, tile * 1.01, FLOOR_FT, tile * 1.01, 0, 0.9 + 0.14 * (Math.sin(x / 310) * Math.cos(z / 270)));
    }
    yield;
    let seen = 0;
    for (const st of town.streets) {
      if (++seen % 12 === 0) yield;
      if (!st.pts.some(([x, z]) => x > x0 - 700 && x < x1 + 700 && z > z0 - 700 && z < z1 + 700)) continue;
      for (const [x, z, turn] of walk(st.pts, () => 32)) if (inside(x, z) && floored(x, z) && !town.blocked(x, z)) {
        if (st.canal) add('strip', WATER, Use.Ground, x, z, turn, 36, WATER_FT, st.width * 0.72, 0, 1);
        else add('strip', PAVING, Use.Ground, x, z, turn, 34, PAVED_FT + (st.width > 30 ? 0.1 : 0), st.width, 0, 0.97);
      }
    }
  }
  yield;

  let n = 0;
  for (const h of homes) {
    if (!inside(h.x, h.z)) continue;
    if (++n % 4 === 0) yield;
    const c = Math.cos(h.turn), s = Math.sin(h.turn), deep = Math.min(h.d, 34), yard = h.d - deep, count = Math.max(1, Math.round(h.w / (h.w > 52 ? between(25, 33) : 60))), plot = h.w / count, tall = h.h / h.storeys;
    const at = (u: number, v: number): [number, number] => [h.x + u * c - v * s, h.z + u * s + v * c];
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * plot - h.w / 2, storeys = Math.max(1, Math.min(4, h.storeys - (count > 1 && rng() < 0.35 ? 1 : 0))), high = tall * storeys * between(0.94, 1.05), shade = h.shade * between(0.88, 1.1);
      const back = count > 1 ? between(0, 3) : 0, [x, z] = at(u, h.d / 2 - deep / 2 - back);
      if (h.kind === 'flat') {
        add('block', h.body, Use.Wall, x, z, h.turn, plot * 0.99, high, deep, 0, shade);
      } else if (h.kind === 'stack') {
        add('stack', h.body, Use.Wall, x, z, h.turn, plot * 0.97, high, deep, 0, shade);
      } else {
        add('body', h.body, Use.Wall, x, z, h.turn, plot * 0.99, high, deep, 0, shade);
        const gableOut = h.kind === 'gable' && count > 1 && rng() < 0.45, rise = h.pitch * (gableOut ? plot * 0.9 : Math.min(plot * 1.2, deep)) * 0.66;
        if (gableOut) add('gable', h.roof, Use.Wall, x, z, h.turn + Math.PI / 2, deep, rise, plot * 0.84, high);
        else add(h.kind === 'cone' ? 'cone' : h.kind === 'hip' ? 'hip' : 'gable', h.roof, Use.Wall, x, z, h.turn, plot * 0.94, rise, deep, high);
        if (h.pitch > 0.4 && rng() < 0.7) { order = DETAIL; const [cx, cz] = at(u + plot * (rng() < 0.5 ? -0.3 : 0.3), h.d / 2 - deep * 0.6 - back); add('block', h.roof === THATCH ? 'stone' : BRICK, Use.Wall, cx, cz, h.turn, 3.4, rise * 0.7 + 5, 3, high + rise * 0.3, 0.9); order = 0; }
      }
      const face = (['front1', 'front2', 'front3', 'front4'] as const)[storeys - 1], [fx, fz] = at(u, h.d / 2 - deep / 2 - back + 0.25);
      add(face, DARK, Use.Wall, fx, fz, h.turn, Math.min(plot, 34), high, deep, 0, between(0.5, 0.75));
      if (yard < 14) { order = 0; continue; }
      order = DETAIL;
      // The plot behind: a wall, a shed, sometimes a tree.
      const mid = -h.d / 2 + yard / 2 - back / 2, [yx, yz] = at(u, mid), green = rng() < 0.6;
      if (green) add('strip', GRASS, Use.Ground, yx, yz, h.turn, plot * 0.97, PAVED_FT + 0.2, yard, 0, between(0.8, 1));
      const [wx, wz] = at(u + plot / 2, mid), [bx, bz] = at(u, -h.d / 2);
      add('block', h.body === 'wood' ? 'wood' : 'stone', Use.Wall, wx, wz, h.turn, 1.2, 5.5, yard, 0, 0.85);
      add('block', h.body === 'wood' ? 'wood' : 'stone', Use.Wall, bx, bz, h.turn, plot, 5.5, 1.2, 0, 0.85);
      if (rng() < 0.45) {
        const w = Math.min(plot * 0.6, 17), [sx, sz] = at(u - plot * 0.16, -h.d / 2 + 8);
        add('body', 'wood', Use.Wall, sx, sz, h.turn, w, 8, 12, 0, 0.9); add('gable', h.roof, Use.Wall, sx, sz, h.turn, w, 5, 12, 8, 0.85);
      } else if (green && rng() < 0.5) {
        const w = between(15, 22), [tx, tz] = at(u, mid);
        add('trunk', 'trunk', Use.Wall, tx, tz, rng() * 6, 1.6, 9, 1.6, 0, 1); add('crown', 'leaf', Use.Wall, tx, tz, rng() * 6, w, w * 0.9, w, 6);
      }
      order = 0;
    }
  }
  // What is left over between the plots is never waste: kitchen gardens, grass for geese, a tree.
  const BED = 34;
  if (town.urban) for (let i = Math.ceil(x0 / BED); i * BED < x1; i++) {
    yield;
    for (let j = Math.ceil(z0 / BED); j * BED < z1; j++) {
      const x = i * BED, z = j * BED;
      if (!floored(x, z) || town.blocked(x, z) || !town.free(x, z, BED, BED, 0)) continue;
      const plot = Math.sin(i * 0.9 + 1.7 * Math.sin(j * 0.5)) + Math.cos(j * 0.7), crop = plot > 0.5 ? CROPS[Math.abs(i * 7 + j * 3) % CROPS.length] : GRASS;
      add('strip', crop, Use.Ground, x, z, 0, BED, PAVED_FT + 0.15, BED, 0, between(0.84, 0.98));
      if (rng() < 0.16) {
        const w = between(18, 30), [tx, tz] = [x + between(-9, 9), z + between(-9, 9)];
        add('trunk', 'trunk', Use.Wall, tx, tz, rng() * 6, w * 0.08, w * 0.45, w * 0.08, 0, 1); add('crown', 'leaf', Use.Wall, tx, tz, rng() * 6, w, w * 0.85, w, w * 0.3);
      }
    }
  }
  return out;
}
