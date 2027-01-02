// A piece of a town as it looks from its streets. From afar one big shape stands for a whole terrace. Near by,
// its houses take over, and each gets its own height, front door, windows and chimney, and a walled yard
// behind it, as on the long narrow plots of medieval towns.
// Nothing may switch on while people fly towards it. So the houses start out as exactly the terrace they
// replace (`far`) and ease into their own shape, and every detail (`seen`) grows in by its own size on screen.
// Floors and paving are thin here, so that people could walk on them. Same rules as plan.ts: pure and repeatable.
import { grownTo, kindFor } from './trees';
import { BRICK, CROPS, DARK, GRASS, GROUND, LANE, THATCH, WATER } from './kits';
import { choose, houseOf, raised } from './dress';
import { burnt } from '../../kits/burnt';
import { EAVES, SEEN, THICK, Use, walk, YARD } from './basics';
export { SEEN };
import type { Home, Part, Town } from './plan';
import { hashText, seedAt, seeded } from './random';
import type { Shape } from './shapes';

/** Feet from the town's centre. */
export interface Cell { x0: number; z0: number; x1: number; z1: number }
/** Side of a floor tile: this or a little less, so that whole tiles fill a district. */
const TILE = 200;
/** Height of the trodden ground, the paving and the water above the land, in feet. */
export const FLOOR_FT = 0.5, PAVED_FT = 0.9, WATER_FT = 1.1;
/** What ground that is not there from afar starts out as. */
const trodden = (tile: Part | undefined) => ({ seed: tile && seedAt(tile), on: tile, far: { h: THICK + 0.3, up: 0, mat: tile?.mat ?? GROUND, shade: tile?.shade ?? 1 } });

/** What a town's floor is at a point: a tile, or true where a landmark lays it. */
export type Floored = (x: number, z: number) => Part | boolean | undefined;
/** Finds the floor tile at a point, or within 32 ft of it. Built once for a town. */
export function floorOf(parts: Part[]): (x: number, z: number) => Part | undefined {
  const steps = floorSteps(parts);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
/** The same, a little at a time. */
export function* floorSteps(parts: Part[]): Generator<void, (x: number, z: number) => Part | undefined> {
  const STEP = 64, on = new Map<number, Part[]>(), key = (i: number, j: number) => i * 65536 + j;
  let n = 0;
  for (const p of parts) if (p.shape === 'floor') {
    if (++n % 200 === 0) yield;
    for (let i = Math.round((p.x - p.w / 2) / STEP); i <= Math.round((p.x + p.w / 2) / STEP); i++) for (let j = Math.round((p.z - p.d / 2) / STEP); j <= Math.round((p.z + p.d / 2) / STEP); j++) { const list = on.get(key(i, j)); if (list) list.push(p); else on.set(key(i, j), [p]); }
  }
  return (x, z) => {
    let best: Part | undefined, least = Infinity;
    for (const p of on.get(key(Math.round(x / STEP), Math.round(z / STEP))) ?? []) {
      const off = Math.max(Math.abs(x - p.x) / p.w, Math.abs(z - p.z) / p.d);
      if (off < least) { least = off; best = p; }
    }
    return best;
  };
}

/** `tiles` are the town's floor tiles, or at least those of this piece. */
export function* closeUp(town: Town, homes: Home[], floored: Floored, { x0, z0, x1, z1 }: Cell, tiles = town.parts.filter((p) => p.shape === 'floor')): Generator<void, Part[]> {
  const out: Part[] = [], rng = seeded(hashText(`${x0},${z0}`)), between = (a: number, b: number) => a + (b - a) * rng();
  const add = (shape: Shape, mat: Part['mat'], use: Use, x: number, z: number, turn: number, w: number, h: number, d: number, up = 0, shade = between(0.9, 1.08), more: Pick<Part, 'seen' | 'far' | 'seed' | 'on'> = {}) => out.push({ shape, mat, use, x, z, turn, w, h, d, up, shade, order: 0, ...more });
  const tileAt = (x: number, z: number) => { const t = floored(x, z); return typeof t === 'object' ? t : undefined; };
  const inside = (x: number, z: number) => x >= x0 && x < x1 && z >= z0 && z < z1;

  if (town.urban) {
    // Each tile seen from afar, cut smaller so that it follows the ground. The pieces keep its dye.
    for (const p of tiles) if (inside(p.x, p.z)) {
      const n = Math.ceil(p.w / TILE), size = p.w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = p.x + (i + 0.5) * size - p.w / 2, z = p.z + (j + 0.5) * size - p.d / 2;
        add('floor', p.mat, Use.Ground, x, z, 0, size * 1.005, FLOOR_FT, size * 1.005, 0, 0.9 + 0.14 * (Math.sin(x / 310) * Math.cos(z / 270)), { seed: seedAt(p), on: p, far: { h: p.h, up: p.up, mat: p.mat, shade: p.shade } });
      }
    }
    yield;
    let seen = 0;
    for (const st of town.streets) {
      if (++seen % 12 === 0) yield;
      if (!st.pts.some(([x, z]) => x > x0 - 700 && x < x1 + 700 && z > z0 - 700 && z < z1 + 700)) continue;
      for (const [x, z, turn] of walk(st.pts, () => 48)) if (inside(x, z) && !town.blocked(x, z)) {
        if (!floored(x, z)) continue;
        const tile = tileAt(x, z);
        if (st.canal) add('strip', WATER, Use.Ground, x, z, turn, 53, WATER_FT, st.width * 0.72, 0, 1, { on: tile, far: { h: THICK + 2, up: 0, mat: WATER, shade: 1 } });
        else add('strip', LANE, Use.Ground, x, z, turn, 51, PAVED_FT + (st.width > 30 ? 0.1 : 0), st.width, 0, 0.97, trodden(tile));
      }
    }
  }
  yield;

  let n = 0;
  for (const h of homes) {
    if (!inside(h.x, h.z)) continue;
    if (++n % 4 === 0) yield;
    const c = Math.cos(h.turn), s = Math.sin(h.turn), { deep, count, rise, seed } = h, yard = h.d - deep, plot = h.w / count, tall = h.h / h.storeys;
    const at = (u: number, v: number): [number, number] => [h.x + u * c - v * s, h.z + u * s + v * c], stony = h.body === 'wood' ? 'wood' : 'stone';
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * plot - h.w / 2, [least, most] = h.dress ? houseOf(h.dress, h.house!).storeys : [1, 4], storeys = Math.max(least, Math.min(most, h.storeys - (count > 1 && rng() < 0.35 ? 1 : 0))), high = tall * storeys * between(0.94, 1.05), shade = h.shade * between(0.88, 1.1);
      const v = (h.d - deep) / 2, [x, z] = at(u, v);
      const wall = { seed, far: { h: h.h, up: 0, mat: h.body, shade: h.shade } };
      if (h.was) {
        for (const { foot: _, as: __, ...p } of burnt(raised(h.dress!, houseOf(h.dress!, h.house!), { w: plot, deep, h: h.was.h, rise: h.was.rise, storeys: h.was.storeys, place: 'alone', body: h.was.body, roof: h.was.roof }, Math.floor(seed * 1e9) + i), Math.floor(seed * 1e6) + i)) out.push({ ...p, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + h.turn, root: { x, z }, seed, ...(p.seen ? { seen: p.seen } : { far: { h: h.h, up: 0, mat: h.body, shade: h.shade } }) });
      } else if (h.dress) {
        // The kit's own house. Its walls and roof start out as the terrace's, and the rest grows in on them.
        const like = { storeys, row: count > 1, w: plot, body: h.body, roof: h.roof, kind: h.kind }, first = houseOf(h.dress, h.house!), house = i ? choose(rng, h.dress, like) : first, fits = house.bodies.includes(h.body) && house.roofs.includes(h.roof) ? house : first;
        const place = count === 1 ? 'alone' : i === 0 ? 'left' : i === count - 1 ? 'right' : 'middle', parts = raised(h.dress, fits, { w: plot, deep, h: high, rise, storeys, place, body: h.body, roof: h.roof }, Math.floor(rng() * 1e9));
        const walls = parts.find((p) => p.as === 'walls')!, roof = parts.find((p) => p.as === 'roof' && p.mat === h.roof && !p.shape.endsWith(':gable-wall')), root = { x, z }, from = { x: h.x - v * s, z: h.z + v * c }, k = h.h / high;
        const lit = shade / walls.shade, tone = roof ? between(0.94, 1.06) * h.tone / roof.shade : 1;
        for (const { as, foot: _, ...p } of parts) {
          const big = [p.w, p.h, p.d].sort((a, b) => b - a), on = p.up >= high - 0.1, roofing = as === 'roof';
          out.push({ ...p, x: x + p.x * c - p.z * s, z: z + p.x * s + p.z * c, turn: p.turn + h.turn, root, from, seed, shade: p.shade * (roofing && p.mat === h.roof ? tone : p.mat === h.body ? lit : 1),
            seen: as ? 0 : Math.min(SEEN, p.seen || Math.sqrt(big[0] * big[1])),
            far: as === 'walls' ? wall.far : roofing ? { h: p.h, up: p.up - high + h.h, mat: h.roof, shade: h.tone } : { h: on ? p.h : p.h * k, up: on ? p.up - high + h.h : p.up * k, mat: p.mat, shade: p.shade } });
        }
      } else {
        /** Something on the roof: it stands on the terrace's from afar. */
        const aloft = (big: number, up: number, mat: Part['mat'], of: number, tone: number) => ({ seed, seen: big, far: { h: of, up: up - high + h.h, mat, shade: tone } });
        if (h.kind === 'flat') add('block', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
        else if (h.kind === 'stack') add('stack', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
        else {
          add('body', h.body, Use.Wall, x, z, h.turn, plot, high, deep, 0, shade, wall);
          const tone = between(0.88, 1.1), shape = h.kind === 'cone' ? 'cone' : h.kind === 'hip' && count === 1 ? 'hip' : 'gable';
          add(shape, h.roof, Use.Wall, x, z, h.turn, plot * EAVES, rise, deep, high, tone, { seed, far: { h: rise, up: h.h, mat: h.roof, shade: h.tone } });
          if (shape === 'gable' && count > 1 && rng() < 0.4) { // a gable of its own, looking at the street
            const [gx, gz] = at(u, v + deep * 0.27);
            add('gable', h.roof, Use.Wall, gx, gz, h.turn + Math.PI / 2, deep * 0.5, rise * 0.92, plot * 0.62, high, tone * 0.96, aloft(SEEN, high, h.roof, rise * 0.92, tone));
          }
          if (h.pitch > 0.4 && rng() < 0.7) {
            const [cx, cz] = at(u + plot * (rng() < 0.5 ? -0.3 : 0.3), v - deep * 0.1), tip = rise * 0.7 + 5;
            add('block', h.roof === THATCH ? 'stone' : BRICK, Use.Wall, cx, cz, h.turn, 3.4, tip, 3, high + rise * 0.3, 0.9, aloft(6.5, high + rise * 0.3, h.roof === THATCH ? 'stone' : BRICK, tip, 0.9));
          }
        }
        const face = (['front1', 'front2', 'front3', 'front4'] as const)[storeys - 1], [fx, fz] = at(u, v + 0.25), dark = between(0.5, 0.75);
        add(face, DARK, Use.Wall, fx, fz, h.turn, Math.min(plot, 34), high, deep, 0, dark, { seed, seen: 8, far: { h: h.h, up: 0, mat: DARK, shade: dark } });
        if (yard >= YARD) { const [rx, rz] = at(u, v - 0.25); add(face, DARK, Use.Wall, rx, rz, h.turn + Math.PI, Math.min(plot, 34), high, deep, 0, dark, { seed, seen: 7, far: { h: h.h, up: 0, mat: DARK, shade: dark } }); }
      }
      if (yard < YARD) continue;
      // The plot behind: grass, a kitchen garden or bare earth, with a wall, a shed, sometimes a tree.
      const mid = -h.d / 2 + yard / 2, [yx, yz] = at(u, mid), dice = rng(), ash = !!h.was?.ash, crop = ash ? GROUND : dice < 0.55 ? GRASS : dice < 0.8 ? CROPS[Math.floor(rng() * CROPS.length)] : GROUND;
      add('strip', crop, Use.Ground, yx, yz, h.turn, plot, town.urban ? PAVED_FT + 0.2 : 1.9, yard, 0, between(0.82, 1) * (ash ? 0.3 : 1), { seed, on: tileAt(yx, yz), far: { h: THICK + 0.6, up: 0, mat: ash ? GROUND : GRASS, shade: h.yard } });
      const [wx, wz] = at(u + plot / 2, mid), [bx, bz] = at(u, -h.d / 2);
      add('block', stony, Use.Wall, wx, wz, h.turn, 1.2, 5.5, yard, 0, 0.85, { seen: 5 });
      add('block', stony, Use.Wall, bx, bz, h.turn, plot, 5.5, 1.2, 0, 0.85, { seen: 5 });
      if (rng() < 0.45) {
        const w = Math.min(plot * 0.6, 17), [sx, sz] = at(u - plot * 0.16, -h.d / 2 + 8), own = { seed: rng(), seen: 8 };
        add('body', 'wood', Use.Wall, sx, sz, h.turn, w, 8, 12, 0, 0.9, own); add('gable', h.roof, Use.Wall, sx, sz, h.turn, w, 5, 12, 8, 0.85, own);
      } else if (dice < 0.55 && rng() < 0.5) tree(...at(u, mid), between(15, 22));
    }
  }
  function tree(x: number, z: number, w: number) {
    const kind = kindFor(rng() < 0.6 ? 'fruit' : 'wild', town.trees, rng()), [wide, tall] = grownTo(kind, w * 1.15, rng());
    add(`tree-${kind}`, 'tree', Use.Wall, x, z, rng() * 6, wide, tall, wide, 0, undefined, { seed: rng(), seen: SEEN });
  }
  // What is left over between the plots is never waste: kitchen gardens, grass for geese, a tree.
  const BED = 34;
  if (town.urban) for (let i = Math.ceil(x0 / BED); i * BED < x1; i++) {
    yield;
    for (let j = Math.ceil(z0 / BED); j * BED < z1; j++) {
      const x = i * BED, z = j * BED;
      if (!floored(x, z) || town.blocked(x, z) || !town.free(x, z, BED, BED, 0)) continue;
      const plot = Math.sin(i * 0.9 + 1.7 * Math.sin(j * 0.5)) + Math.cos(j * 0.7), crop = plot > 0.5 ? CROPS[Math.abs(i * 7 + j * 3) % CROPS.length] : GRASS;
      add('strip', crop, Use.Ground, x, z, 0, BED, PAVED_FT + 0.15, BED, 0, between(0.84, 0.98), trodden(tileAt(x, z)));
      if (rng() < 0.16) tree(x + between(-9, 9), z + between(-9, 9), between(18, 30));
    }
  }
  return out;
}
