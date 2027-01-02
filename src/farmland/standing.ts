// What stands in the fields: crops in rows, and hedges, walls, fences, orchards, haycocks and beasts. Pure functions of
// place, on the very lines that plots.ts cuts and shader.ts paints. world/farming.json gives each land its mix.
import { FEET_PER_MILE, type World } from '../contracts';
import type { Species } from '../trees/species';
import type { Herb } from '../trees/herbs';
import { BEASTS, type Beast, CROPS, EDGES, LAND_CELL, LANDS, landMap, pick, type Crop, type Edge, type Land } from './crops';
import { bend, fenced, isLane, LANE, lot, plotAt, sown, stray, unbend, type Plot } from './plots';
import type { Stock } from './stock';

const FT = 1 / FEET_PER_MILE, TAU = Math.PI * 2;
/** Trees that stand in orchards and hedgerows. */
export const TREES = ['fruit', 'olive', 'oak', 'ash'] as const satisfies readonly Species[];
export type Kind = (typeof TREES)[number] | Stock | Beast;
/** In map miles. `turn` is from east towards north, of what runs or looks along +x. */
export interface Standing { kind: Kind; x: number; y: number; turn: number; size: number; shade: number; seed: number }

/** Feet between trees of an orchard and of an olive grove, and between haycocks. */
const APART = { orchard: 28, olives: 33, hay: 62 } as const;
/** Feet from one piece of a hedge, wall or fence to the next. */
export const PIECE = 12;
/** Feet from nose to tail. */
const LONG: Record<Beast, number> = { sheep: 4.2, cow: 7.6, goat: 3.8, horse: 7.8 };
/** One piece of hedge in so many has a tree in it. */
const HEDGEROW = 22;
/** Feet of grass round a field, where the plough turns. As in the style's ground. */
const BALK = 9;
/** Miles. The same as in `farm` in the style's ground. */
const INWARDS = 0.018;

export type Fields = ReturnType<typeof fieldsOf>;
const made = new WeakMap<object, { land(seed: number, i: number, j: number): Land }>();
/** What each field of a world has. Read once for each world. */
export function fieldsOf(world: Pick<World, 'meta' | 'regions'>) {
  let m = made.get(world);
  if (!m) {
    const { meta, regions } = world, { cols, rows, data } = landMap(meta, regions), lap = meta.xMax - meta.xMin;
    made.set(world, (m = { land(seed, i, j) {
      const [dx, dy] = stray(seed), x = i + 0.5 + dx - meta.xMin, y = j + 0.5 + dy - meta.yMin;
      return LANDS[data[Math.min(rows - 1, Math.max(0, Math.floor(y / LAND_CELL))) * cols + Math.min(cols - 1, Math.floor((((x % lap) + lap) % lap) / LAND_CELL))]];
    } }));
  }
  const { land } = m;
  return {
    land,
    crop: (p: Plot, i: number, j: number): Crop => CROPS[pick(land(p.seed, i, j).crops, sown(p))],
    edge: (seed: number, by: number, i: number, j: number): Edge => EDGES[pick(land(seed, i, j).edges, fenced(seed, by))],
  };
}
/** Is this hay cut, and standing in cocks? */
export const isMown = ({ seed, node }: Plot) => lot(seed, node, 8) < 0.45;

/** From a place a little way towards the middle of its field, as the ground's shader does before it asks how much is tilled
 *  there: the tiles are too coarse to tell two fields apart right at the line between them. */
export function inwards(x: number, y: number): [number, number] {
  const { plot: p, u, v } = plotAt(x, y), dx = p.x0 + p.w / 2 - u, dy = p.y0 + p.h / 2 - v, k = Math.min(1, INWARDS / Math.max(1e-6, Math.hypot(dx, dy)));
  return [x + dx * k, y + dy * k];
}
/** One tuft of what grows in a field. */
export interface Tuft { x: number; y: number; herb: Herb; size: number; /** Does it stand in rows? */ rows?: boolean }
/** Which crop is which herb, how big, how much of the ground it covers, and the feet between its rows: 0 for none. */
const SOWN: Record<Crop, readonly [herb: Herb, size: number, cover: number, rows: number]> = {
  wheat: ['corn', 1, 1, 0], barley: ['corn', 0.85, 1, 0], oats: ['corn', 0.95, 0.95, 0], flax: ['flax', 1, 1, 0], hay: ['grass', 1.6, 0.6, 0],
  roots: ['greens', 0.9, 0.95, 5.5], peppers: ['peppers', 1, 0.9, 5.5], tabac: ['tabac', 1, 1, 5.5], vines: ['vine', 1, 1, 11],
  fallow: ['grass', 0.6, 0.22, 0], pasture: ['grass', 0.55, 0.8, 0], orchard: ['grass', 0.75, 0.8, 0], olives: ['grass', 0.6, 0.45, 0],
};
/** The tuft at a place in worked ground, moved into its row. `r` and `s` are even numbers of its own. Null for bare ground. */
export function tuftAt(f: Fields, x: number, y: number, r: number, s: number): Tuft | null {
  const { i, j, plot, u, v } = plotAt(x, y);
  const sides = [[u - plot.x0, plot.west], [plot.x0 + plot.w - u, plot.east], [v - plot.y0, plot.south], [plot.y0 + plot.h - v, plot.north]] as const;
  let edge = Infinity, lane = false;
  for (const [far, by] of sides) { const ft = far * FEET_PER_MILE - (isLane(by) ? LANE : 0); if (ft < edge) { edge = ft; lane = isLane(by); } }
  // Between the hedges of a lane grass grows at either hand, and wheels keep the middle bare.
  if (edge < BALK) return (edge > 0 ? r < 0.75 : lane && edge > -4 && r < 0.4) ? { x, y, herb: s < 0.14 ? 'flowers' : s < 0.3 ? 'tallgrass' : 'grass', size: 0.8 } : null;
  const crop = f.crop(plot, i, j), cut = crop === 'hay' && isMown(plot), [herb, size, cover, rows] = cut ? (['grass', 0.45, 0.7, 0] as const) : SOWN[crop];
  if (r > cover) return null;
  if (!rows) return { x, y, herb: crop === 'pasture' && s < 0.08 ? 'flowers' : herb, size };
  // Rows run along the longer side, in the furrows that the ground shows.
  const along = plot.w >= plot.h, from = along ? plot.y0 : plot.x0, here = ((along ? v : u) - from) * FEET_PER_MILE, row = from + (Math.floor(here / rows) + 0.5) * rows * FT;
  const [nx, ny] = along ? unbend(i + u, j + row) : unbend(i + row, j + v);
  return { x: nx, y: ny, herb, size, rows: true };
}

/** A field's corners with the lanes beside it taken off, in pattern miles. */
function inner(p: Plot, i: number, j: number) {
  const off = (by: number) => (isLane(by) ? LANE * FT : 0);
  return { x0: i + p.x0 + off(p.west), x1: i + p.x0 + p.w - off(p.east), y0: j + p.y0 + off(p.south), y1: j + p.y0 + p.h - off(p.north) };
}
/** Everything that stands in a field and along its sides. `worked` tells it of any field of this square mile. Between two fields the western or
 *  southern one looks after the line; along a lane each has its own. `tall`: the trees, or else all the rest. */
export function standingIn(f: Fields, p: Plot, i: number, j: number, worked: (p: Plot) => boolean, tall: boolean): Standing[] {
  const out: Standing[] = [], { seed, node } = p, mine = worked(p), box = inner(p, i, j), { x0, x1, y0, y1 } = box;
  let n = 0;
  const own = (salt: number) => lot(seed + Math.imul(node, 7919), ++n, salt);
  const add = (kind: Kind, [x, y]: readonly [number, number], turn: number, size = 1) => { out.push({ kind, x, y, turn, size, shade: 0.86 + 0.28 * own(31), seed: Math.max(1e-4, own(32)) }); };

  const sides = [['west', x0, y0, x0, y1], ['east', x1, y0, x1, y1], ['south', x0, y0, x1, y0], ['north', x0, y1, x1, y1]] as const, lanes = sides.filter(([s]) => isLane(p[s])), ways = lanes.length ? lanes : sides.filter(([s]) => s === 'east' || s === 'north');
  const way = ways[Math.floor(lot(seed, node, 9) * ways.length)][0]; // the side its gate is on
  for (const [side, ax, ay, bx, by] of sides) {
    const cut = p[side], lane = isLane(cut);
    if (lane ? !mine : side === 'west' || side === 'south') continue;
    const edge = f.edge(seed, cut, i, j);
    if (edge === 'none') continue;
    const a = unbend(ax, ay), b = unbend(bx, by), count = Math.max(1, Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) * FEET_PER_MILE) / PIECE)), gate = Math.floor(count * (0.15 + 0.7 * lot(seed, node, 10)));
    const d = 30 * FT, beside = (t: number) => plotAt(...unbend(ax + (bx - ax) * t + (side === 'east' ? d : 0), ay + (by - ay) * t + (side === 'north' ? d : 0))).plot;
    let here: readonly [number, number] = a, next: Plot | undefined, on = mine;
    for (let k = 0; k < count; k++) {
      const t = (k + 1) / count, to = k === count - 1 ? b : unbend(ax + (bx - ax) * t, ay + (by - ay) * t), dx = to[0] - here[0], dy = to[1] - here[1], mid = [here[0] + dx / 2, here[1] + dy / 2] as const;
      if (!mine && !lane) { const q = beside((k + 0.5) / count); if (q.node !== next?.node) { next = q; on = worked(q); } }
      const tree = lot(seed + side.length + Math.imul(node, 31), k, 11) * HEDGEROW < 1 && edge === 'hedge';
      if (on && !(tall && !tree)) {
        if (tall) add(lot(seed, k + node, 12) < 0.6 ? 'oak' : 'ash', mid, own(33) * TAU, 0.34 + 0.2 * own(34));
        else add(side === way && k === gate ? 'rail' : edge === 'hedge' ? 'hedge' : edge, mid, Math.atan2(dy, dx), (Math.hypot(dx, dy) * FEET_PER_MILE) / PIECE);
      }
      here = to;
    }
  }
  if (!mine) return out;
  n = 1000; // what stands inside never hangs on what stands round it
  const crop = f.crop(p, i, j), mown = crop === 'hay' && isMown(p);
  if (tall ? crop === 'orchard' || crop === 'olives' : mown) {
    const apart = APART[crop as keyof typeof APART] * FT, nx = Math.floor((x1 - x0) / apart - 0.6), ny = Math.floor((y1 - y0) / apart - 0.6), sx = (x0 + x1 - (nx - 1) * apart) / 2, sy = (y0 + y1 - (ny - 1) * apart) / 2, loose = mown ? 0.5 : 0.14;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
      const at = unbend(sx + (a + (own(35) - 0.5) * loose) * apart, sy + (b + (own(36) - 0.5) * loose) * apart);
      if (own(37) < 0.05) continue; // one that died
      add(mown ? 'haycock' : crop === 'olives' ? 'olive' : 'fruit', at, own(38) * TAU, 0.8 + 0.3 * own(39));
    }
  } else if (!tall && crop === 'pasture' && lot(seed, node, 13) < 0.5) {
    const kind = BEASTS[pick(f.land(seed, i, j).beasts, lot(seed, node, 14))], few = kind === 'sheep' || kind === 'goat', count = Math.round((few ? 9 : 3) + (few ? 16 : 6) * lot(seed, node, 15)), turn = lot(seed, node, 16) * TAU;
    // A flock keeps together and mostly looks one way. Cattle and horses spread out.
    const wide = few ? 0.16 : 0.3, cx = x0 + (x1 - x0) * (0.3 + 0.4 * lot(seed, node, 17)), cy = y0 + (y1 - y0) * (0.3 + 0.4 * lot(seed, node, 18)), all: [number, number][] = [];
    const room = Math.min(cx - x0, x1 - cx, cy - y0, y1 - cy) - (BALK + 4) * FT;
    for (let k = 0; k < count; k++) {
      const r = Math.min(room, Math.sqrt((k + 0.5) / count) * wide * Math.min(x1 - x0, y1 - y0) * (0.8 + 0.4 * own(40))), a = k * 2.39996 + turn, at = unbend(cx + r * Math.cos(a), cy + r * Math.sin(a)), space = LONG[kind] * 1.15 * FT;
      if (all.some((o) => Math.hypot(o[0] - at[0], o[1] - at[1]) < space)) continue;
      all.push(at);
      add(kind, at, turn + (own(41) - 0.5) * 2.6, 0.84 + 0.24 * own(42));
    }
  }
  return out;
}
/** The square miles of the pattern within `r` miles of a place. */
export function squaresNear(x: number, y: number, r: number): [number, number][] {
  const [u, v] = bend(x, y), far = r * 1.45, out: [number, number][] = [];
  for (let i = Math.floor(u - far); i <= Math.floor(u + far); i++) for (let j = Math.floor(v - far); j <= Math.floor(v + far); j++) out.push([i, j]);
  return out;
}
