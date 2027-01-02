// The ground of a baked world as the map draws it, for whoever lays something on it. It notes what is asked of it: see kept.ts.
import { readFileSync } from 'node:fs';
import { Biome, FEET_PER_MILE, type World, type XY } from '../../src/contracts';
import { noise } from '../../src/core/noise';
import { padsIn } from '../../src/core/pad';
import { padsOf } from '../../src/core/pads';
import { shapedNear, type Shaped } from '../../src/core/reshape';
import { parseTileKey, TILE_STRIDE, tileKey, tilePath, tileSize, type TileId } from '../../src/core/tiles';
import { Channels } from '../../src/layers/terrain/channels';
import { shape, type Grown, type Job } from '../../src/layers/terrain/prepare';
import { ReliefMap } from '../../src/layers/terrain/relief';
import { Course } from '../../src/layers/water/course';
import { hash, type Asked } from './kept';
import { ease, type Land, type Point } from './route';

/** The finest of the depths that roads are laid on: a sample every 375 feet. */
export const HARD = 9;
/** The coarsest of them. Nobody asks for a tile above it, and the rivers beside those are not counted in. */
const FIRST = 7;
/** Tiles kept at hand, of 0.6 MB each. */
const MOST = 1500;
/** Begins a question about the roads that are there already. All others are about a tile. */
const ROADS = '=';

/** The ground of a baked world at any depth, as the map grows it. */
export class Ground implements Asked {
  private readonly made = new Map<string, Grown>();
  /** The tile looked at last, at each depth: most questions are about the same one. */
  private readonly last: { tx: number; ty: number; data: Grown }[] = [];
  private asked?: Set<string>;
  private readonly known = new Map<string, string>();
  private readonly pads; private readonly channels; private readonly relief; private readonly lap: number;
  /** Stretches of river by cell of one mile: both ends and half the width. */
  private readonly rivers = new Map<string, [number, number, number, number, number][]>();
  /** Cells of an eighth of a mile with a road in them, by block of 32 miles. */
  private readonly trodden = new Map<string, Set<string>>();

  constructor(private readonly root: string, private readonly world: World, /** Land that places shape for themselves, at some date in the story. The roads know of none. */ private readonly forms: readonly Shaped[] = []) {
    this.pads = [...padsOf(world).values()];
    this.channels = new Channels(world);
    this.relief = new ReliefMap(world);
    this.lap = world.meta.xMax - world.meta.xMin;
    for (const l of world.lines) if (l.type === 'river' && l.points.length > 1) {
      const c = new Course(l, this.lap, { elevFt: () => 0 }), n = Math.ceil(c.length / 0.25);
      for (let k = 0; k < n; k++) {
        const a = c.place((c.length * k) / n), b = c.place((c.length * (k + 1)) / n);
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
          const key = this.cell(Math.floor(a.x) + i, Math.floor(a.y) + j), list = this.rivers.get(key), one = [a.x, a.y, b.x, b.y, a.halfWidth] as [number, number, number, number, number];
          if (list) list.push(one); else this.rivers.set(key, [one]);
        }
      }
    }
  }
  private cell(i: number, j: number) { return `${((i % this.lap) + this.lap) % this.lap}/${j}`; }

  note(list?: Set<string>) { this.asked = list; this.last.length = 0; }
  answer(question: string): string {
    if (question[0] === ROADS) return hash(...[...this.trodden.get(question.slice(1)) ?? []].sort());
    let a = this.known.get(question);
    if (!a) this.known.set(question, a = this.pieces(parseTileKey(question)).name);
    return a;
  }
  /** All that a tile is grown from, and a hash of it. `near` is the rivers beside it. */
  private pieces(id: TileId): { job: Omit<Job, 'png' | 'parent'>; png?: string; parent?: TileId; name: string } {
    const png = this.world.meta.tiles[tileKey(id)], parent = png ? undefined : { z: id.z - 1, tx: id.tx >> 1, ty: id.ty >> 1 }, s = tileSize(id.z);
    const job = { id, open: 0, plain: false, pads: padsIn(this.pads, id), channels: this.channels.near(id), relief: this.relief.near(id), shaped: shapedNear(this.forms, id) }, near: unknown[] = [];
    if (id.z >= FIRST) for (let i = Math.floor(id.tx * s) - 1; i <= (id.tx + 1) * s + 1; i++) for (let j = Math.floor(id.ty * s) - 1; j <= (id.ty + 1) * s + 1; j++) near.push(this.rivers.get(this.cell(i, j)) ?? 0);
    const { channels: c, relief: r } = job;
    return { job, png, parent, name: hash(tileKey(id), png ?? this.answer(tileKey(parent!)), JSON.stringify([this.lap, job.pads, c?.lakes, r && { ...r, ft: 0 }, near, ...job.shaped]), c?.segments ?? '', r?.ft ?? '') };
  }

  private tile(id: TileId): Grown {
    const key = tileKey(id), old = this.made.get(key);
    if (old) { this.made.delete(key); this.made.set(key, old); return old; } // the one used last goes last
    const { job, png, parent } = this.pieces(id);
    const data = shape({ ...job, png: png ? new Uint8Array(readFileSync(`${this.root}/${tilePath(id, png)}`)) : null, parent: parent ? this.tile(parent) : null });
    if (this.made.size >= MOST) this.made.delete(this.made.keys().next().value!);
    this.made.set(key, data);
    return data;
  }
  /** The tile's arrays and the index of a sample of a depth's grid. */
  private at(z: number, i: number, j: number): [Grown, number] {
    const all = Math.round(this.lap / (tileSize(z) / 256)), first = Math.round(this.world.meta.xMin / (tileSize(z) / 256)), x = ((((i - first) % all) + all) % all) + first;
    const tx = x >> 8, ty = (j - 1) >> 8;
    let t = this.last[z];
    if (t?.tx !== tx || t.ty !== ty) {
      if (z < FIRST) throw new Error(`The ground is not asked at depth ${z}`);
      const id = { z, tx, ty };
      this.asked?.add(tileKey(id));
      this.last[z] = t = { tx, ty, data: this.tile(id) };
    }
    return [t.data, ((ty + 1) * 256 - j + 1) * TILE_STRIDE + x - tx * 256 + 1];
  }
  /** Height at a point on the finest of these depths, or on another. */
  ft([x, y]: XY, z = HARD): number {
    const s = tileSize(z) / 256, i = Math.floor(x / s), j = Math.floor(y / s), u = x / s - i, v = y / s - j;
    const at = (a: number, b: number) => { const [d, n] = this.at(z, i + a, j + b); return d.heightFt[n]; };
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  }
  /** What the ground is at a point. */
  biome([x, y]: XY): Biome {
    const s = tileSize(HARD) / 256, [d, n] = this.at(HARD, Math.round(x / s), Math.round(y / s));
    return d.biome[n];
  }
  /** Sea or a lake, and not just a river. */
  isSea([x, y]: XY): boolean {
    const s = tileSize(HARD) / 256, [d, n] = this.at(HARD, Math.round(x / s), Math.round(y / s)), b = d.biome[n];
    return (b === Biome.Ocean || b === Biome.Shallows || b === Biome.Lake) && this.river(x, y)[0] > 0.3;
  }
  /** Miles from the edge of the nearest river, and that river's width. */
  private river(x: number, y: number): [off: number, width: number] {
    let off = Infinity, width = 0;
    for (const [ax, ay, bx, by, half] of this.rivers.get(this.cell(Math.floor(x), Math.floor(y))) ?? []) {
      const px = x - Math.round((x - ax) / this.lap) * this.lap, dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((px - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - ax - t * dx, y - ay - t * dy) - half;
      if (d < off) { off = d; width = 2 * half; }
    }
    return [off, width];
  }
  /** Later roads like to join this one. */
  tread(line: Point[]) {
    for (const [x, y] of ease(line.map(([x, y]) => [x, y]), 0.06, 0)) {
      const i = Math.round(x * 8), j = Math.round(y * 8), key = this.block(i, j), cells = this.trodden.get(key);
      if (cells) cells.add(this.cell(i, j)); else this.trodden.set(key, new Set([this.cell(i, j)]));
    }
  }
  private block(i: number, j: number) { return `${i >> 8}/${j >> 8}`; }
  private isTrodden(x: number, y: number) {
    const i = Math.round(x * 8), j = Math.round(y * 8), key = this.block(i, j);
    this.asked?.add(ROADS + key);
    return !!this.trodden.get(key)?.has(this.cell(i, j));
  }

  land(z: number): Land {
    const step = tileSize(z) / 256, bank = Math.max(0.13, step);
    return {
      step,
      ft: (i, j) => { const [d, n] = this.at(z, i, j); return d.heightFt[n]; },
      toll: (i, j) => {
        const [d, n] = this.at(z, i, j), b = d.biome[n], x = i * step, y = j * step;
        const [off, width] = this.river(x, y);
        // A bridge or a ferry is worth a few miles' detour, and a road keeps off the bank.
        if (off < bank) return 1 + (2 + 25 * width) / (2 * bank + width);
        if (b === Biome.Ocean || b === Biome.Shallows || b === Biome.Lake) return 60;
        if (this.isTrodden(x, y)) return 0.7;
        const h = d.heightFt, run = 2 * step * FEET_PER_MILE, slope = Math.hypot(h[n + 1] - h[n - 1], h[n + TILE_STRIDE] - h[n - TILE_STRIDE]) / run;
        const soil = b === Biome.Swamp || b === Biome.Drowned ? 2.5 : b === Biome.Snow ? 1.6 : b === Biome.Rock || b === Biome.Jungle ? 1.3 : b === Biome.Forest || b === Biome.Conifer ? 1.1 : 1;
        // Fields, soft ground and old habit: what bends a road where the land is level. Ours, as the books say nothing of it.
        return soil * (off < 1 ? 1.25 : 1) * (1 + 0.5 * slope + 0.5 * (1 + noise(x / 5, y / 5, 977)) + 0.2 * noise(x / 1.6, y / 1.6, 978));
      },
    };
  }
}
