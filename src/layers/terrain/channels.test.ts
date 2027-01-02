// Water runs downhill, inside its banks, on the ground as it is drawn: near by, and in the coarser tiles of far ground.
// Runs on the invented test world, and with BAKE=public/world on the whole real one, which takes about 2 minutes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Biome, type World, type XY } from '../../contracts';
import { isFilled, laidOver, milesOutside } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { TILE_STRIDE as N, tileKey, tilePath, tileSize, type TileId } from '../../core/tiles';
import { Course } from '../water/course';
import { Channels, SEGMENT, carve } from './channels';
import { ReliefMap } from './relief';
import { GRID } from './index';
import { work, type Kept } from './keep';
import { drawnFt } from './surface';

const SPOTS = 3; // a river

/** Points spread over a ring, clear of its shore by more than a triangle. */
function inside(ring: XY[], lap: number): XY[] {
  const at = ring.map(([x, y]): XY => [x - Math.round((x - ring[0][0]) / lap) * lap, y]), out: XY[] = [];
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
    const x = x0 + (w * i) / 8, y = y0 + (h * j) / 8;
    const clear = at.every(([ax, ay], k) => {
      const [bx, by] = at[(k + 1) % at.length], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - ax - t * dx, y - ay - t * dy) > 0.2;
    });
    if (clear && milesOutside(at, x, y) === 0) out.push([x, y]);
  }
  return out;
}

describe.each(['public/test-world', ...(process.env.BAKE ? [process.env.BAKE] : [])])('water in %s', (root) => {
  const world = JSON.parse(readFileSync(`${root}/world.json`, 'utf8')) as World, pads = [...padsOf(world).values()], channels = new Channels(world), relief = new ReliefMap(world);
  const { xMin, xMax, tiles } = world.meta, lap = xMax - xMin, made = new Map<string, Kept>();
  const make = (id: TileId): Kept => {
    const key = tileKey(id), old = made.get(key);
    if (old) return old;
    const png = tiles[key] ? new Uint8Array(readFileSync(`${root}/${tilePath(id, tiles[key])}`)) : null;
    const parent = png ? null : make({ z: id.z - 1, tx: id.tx >> 1, ty: id.ty >> 1 });
    const { data } = work({ id, png, parent, open: 0, plain: false, pads, channels: channels.near(id), relief: relief.near(id) });
    if (made.size > 500) made.clear();
    made.set(key, data);
    return data;
  };
  /** The ground as tiles of one depth draw it, with what landmarks lay on top. */
  const ground = (z: number) => (x: number, y: number) => {
    const s = tileSize(z), wx = x - Math.floor((x - xMin) / lap) * lap, id = { z, tx: Math.floor(wx / s), ty: Math.floor(y / s) };
    return drawnFt(id, make(id), GRID, wx, y) + laidOver(pads, wx, y);
  };
  const rivers = world.lines.filter((l) => l.type === 'river');

  // 11 is the ground beside the camera on a phone, 9 about 30 miles off, 7 over 100.
  it.each([11, 9, 7])('keeps rivers falling between their banks, at depth %i', (z) => {
    const elevFt = ground(z), wrong: string[] = [];
    for (const l of rivers) {
      const c = new Course(l, lap, { elevFt: ([x, y]: XY) => elevFt(x, y) });
      for (let k = 0; k < SPOTS; k++) {
        const s = (c.length * (k + 0.5)) / SPOTS, p = c.place(s), water = c.waterFt(s), where = `${l.id} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`;
        if (isFilled(pads, p.x, p.y)) continue;
        // The recorded heights only ever fall, so water drawn at them does too. Triangles 1.5 miles wide can't
        // show a channel, but they are only drawn so far off that 30 ft is less than a pixel.
        if (Math.abs(water - p.own) > (z > 7 ? 1 : 30)) wrong.push(`${where}: drawn ${(water - p.own).toFixed(1)} ft above its height`);
        const edge = p.halfWidth + Math.min(0.8, tileSize(z) / 32) * 1.5;
        for (const off of [0.1, 0.5, 1, 1.5]) for (const side of [-1, 1]) {
          const bank = elevFt(p.x + p.nx * side * (edge + off), p.y + p.ny * side * (edge + off));
          // Beside a mountain stream, land a mile over may face the next stretch down. In the lowlands that is the same height.
          const lowest = c.place(Math.min(c.length, s + edge + off)).own;
          if (bank < lowest) wrong.push(`${where}: ground ${(lowest - bank).toFixed(1)} ft under the water, ${off} miles from it`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 180_000);

  it('keeps lakes level, in a basin', () => {
    const elevFt = ground(11), wrong: string[] = [];
    for (const r of world.regions) if (r.type === 'lake') r.rings.forEach((ring, k) => {
      const level = r.levelsFt![k];
      // The water is drawn a foot above this, over the whole ring.
      for (const [x, y] of inside(ring, lap)) if (elevFt(x, y) > level + 1) wrong.push(`${r.id}: ground ${(elevFt(x, y) - level).toFixed(1)} ft above the water at ${x}, ${y}`);
      for (let n = 0; n < 12; n++) {
        const i = Math.floor((n * ring.length) / 12), [x, y] = ring[i], [bx, by] = ring[(i + 1) % ring.length], run = Math.hypot(bx - x, by - y) || 1;
        for (const side of [-1, 1]) {
          const h = (off: number) => elevFt((x + bx) / 2 - ((by - y) / run) * side * off, (y + by) / 2 + ((bx - x) / run) * side * off);
          if (h(0) > level + 1) wrong.push(`${r.id}: shore ${(h(0) - level).toFixed(1)} ft above the water at ${x}, ${y}`);
          if (h(0.5) < level - 2) wrong.push(`${r.id}: ground ${(level - h(0.5)).toFixed(1)} ft under the water by ${x}, ${y}`);
        }
      }
    });
    expect(wrong).toEqual([]);
  }, 180_000);

  // The test world's baked tiles draw their lake a little larger than its outline, which takes two depths to mend.
  it.each([7, 9])('paints the whole of a lake as water and nothing beside it, at depth %i', (z) => {
    const size = tileSize(z), step = size / (N - 3), wrong: string[] = [];
    let lake = 0;
    for (const r of world.regions) if (r.type === 'lake') for (const ring of r.rings) {
      const [tx, ty] = [0, 1].map((k) => Math.floor((ring[0][k] + ring[1][k]) / 2 / size)), rings = channels.near({ z, tx, ty })!.lakes.map((l) => l.ring), { biome } = make({ z, tx, ty });
      biome.forEach((b, n) => {
        const x = tx * size + ((n % N) - 1) * step, y = (ty + 1) * size - (Math.floor(n / N) - 1) * step;
        const off = Math.min(...rings.map((l) => milesOutside(l, x, y)));
        if (b === Biome.Lake) { lake++; if (off > 1e-6) wrong.push(`${r.id}: painted at ${x}, ${y}`); } else if (!off) wrong.push(`${r.id}: land at ${x}, ${y}`);
      });
    }
    expect(lake).toBeGreaterThan(0);
    expect(wrong.slice(0, 20)).toEqual([]);
  }, 180_000);
});

it.each([6, 8, 10])('lets the sea into the mouth of a river, but not over its banks, at depth %i', (z) => {
  const size = tileSize(z), step = size / (N - 3), mid = size / 2, half = 0.6, segments = new Float64Array(SEGMENT);
  segments.set([mid, -5, mid, size + 5, half, half, 0, 0]);
  const ft = carve({ z, tx: 0, ty: 0 }, { segments, lakes: [] }, new Uint8Array(N * N).fill(Biome.Grassland), new Float32Array(N * N).fill(40), []);
  const row = Array.from({ length: N }, (_, c) => ({ off: Math.abs((c - 1) * step - mid), h: ft[(N >> 1) * N + c] }));
  expect(Math.min(...row.filter((p) => p.off > half).map((p) => p.h))).toBeGreaterThan(0);
  expect(Math.max(...row.filter((p) => p.off < half / 2).map((p) => p.h))).toBeLessThan(-20);
});
