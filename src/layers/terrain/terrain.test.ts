import { readFileSync } from 'node:fs';
import { DataUtils } from 'three';
import { describe, expect, it } from 'vitest';
import { Biome, type World } from '../../contracts';
import { MovingSpace } from '../../core/space';
import { decodeTile, parseTileKey, tileKey, tilePath, tileSize, TILE_STRIDE as N, type TileData, type TileId } from '../../core/tiles';
import { growTile, prepare, toHalf, type Prepared } from './prepare';
import { TileTree, type Node, type View } from './tree';

const root = 'public/test-world/';
const { meta } = JSON.parse(readFileSync(`${root}world.json`, 'utf8')) as World;
const png = (id: TileId) => new Uint8Array(readFileSync(root + tilePath(id, meta.tiles[tileKey(id)])));
const LAST = N - 2; // the sample on the east or south edge

/** Everything a neighbour's border repeats must be the same on both sides. */
function expectSameEdge(west: TileData, east: TileData, reach: number) {
  let worst = 0;
  for (let r = 1; r <= LAST; r++) for (let k = -reach; k <= reach; k++) {
    const a = r * N + LAST + k, b = r * N + 1 + k;
    worst = Math.max(worst, Math.abs(west.heightFt[a] - east.heightFt[b]));
    if (west.biome[a] !== east.biome[b]) worst = Infinity;
  }
  expect(worst).toBeLessThan(0.01);
}

describe('grown tiles', () => {
  const load = (z: number, tx: number, ty: number) => decodeTile(png({ z, tx, ty }));
  it('agree with each other across an edge, border included', () => {
    const a = growTile({ z: 5, tx: -1, ty: 0 }, load(4, -1, 0)), b = growTile({ z: 5, tx: 0, ty: 0 }, load(4, 0, 0));
    expectSameEdge(a, b, 1);
    const p = load(4, -1, 0);
    expectSameEdge(growTile({ z: 5, tx: -2, ty: 0 }, p), growTile({ z: 5, tx: -1, ty: 0 }, p), 1);
  });
  it('keep a lake level', () => {
    const lakeHeights = (d: TileData) => new Set([...d.heightFt].filter((_, i) => d.biome[i] === Biome.Lake));
    const p = load(4, 0, 0), before = lakeHeights(p), after = lakeHeights(growTile({ z: 5, tx: 0, ty: 0 }, p));
    expect(after.size).toBeGreaterThan(0);
    for (const h of after) expect(before).toContain(h);
  });
  it('meet a baked tile without a step', () => {
    const tree = new TileTree(meta, 0), done = new Map<string, TileData>();
    const made = (id: TileId): TileData => { // baked or grown, parents first, as the layer makes them
      const key = tileKey(id), known = done.get(key);
      if (known) return known;
      const parent = id.z ? made({ z: id.z - 1, tx: id.tx >> 1, ty: id.ty >> 1 }) : null;
      const { baked, open } = tree['node'](id, parent && ({} as Node));
      const { data } = prepare({ id, png: baked ? png(id) : null, parent, open, plain: false });
      done.set(key, data);
      return data;
    };
    let edges = 0;
    for (const key of Object.keys(meta.tiles)) {
      const id = parseTileKey(key), next = { ...id, tx: id.tx + 1 };
      if (id.z < 4 || tileKey(next) in meta.tiles) continue;
      expectSameEdge(made(id), made(next), 0);
      edges++;
    }
    expect(edges).toBeGreaterThan(0);
  });
});

it('packs half floats as three does', () => {
  for (const v of [0, 1, -1, 0.1, -0.0123, 1234.5, -20000, 65000, 3e-5, 1e-9]) {
    expect(Math.abs(DataUtils.fromHalfFloat(toHalf(v)) - v)).toBeLessThanOrEqual(Math.abs(v) / 1024 + 1e-7);
  }
});

describe('tile choice', () => {
  const blank = { data: { heightFt: new Float32Array(N * N) } } as unknown as Prepared;
  /** Loads whatever is wanted until nothing is, as the layer does. */
  function settle(tree: TileTree, view: View) {
    for (let i = 0; i < 40; i++) {
      view.frame++;
      tree.select(view);
      if (!tree.wants.length) return;
      for (const n of tree.wants) if (!n.parent || n.parent.state === 'ready') Object.assign(n, { state: 'ready', data: blank.data, land: 15 });
    }
    throw new Error('never settled');
  }
  const viewAt = (x: number, y: number, up: number): View => {
    const space = new MovingSpace(meta);
    space.origin = [x, y];
    return { frame: 0, space, eyeX: 0, eyeZ: 0, eyeUp: up, reach: 2, sees: () => true };
  };

  it.each([[24, -18, 1], [10_940, 500, 5], [-10_940, 500, 5], [0, 0, 4000]])('covers the world once from %d, %d at %d miles', (x, y, up) => {
    const tree = new TileTree(meta, 10), view = viewAt(x, y, up);
    settle(tree, view);
    const area = tree.patches.reduce((sum, p) => sum + (p.clip1 - p.clip0) * p.size, 0);
    expect(area).toBeCloseTo((meta.xMax - meta.xMin) * tileSize(0) * 2, 0);
    // No two patches overlap near the camera, and the ground right below is as fine as it gets.
    const under = tree.patches.filter((p) => p.clip0 <= 0.01 && p.clip1 > 0.01 && p.z0 <= 0.01 && p.z0 + p.size > 0.01);
    expect(under).toHaveLength(1);
    if (up === 1) expect(under[0].node.id.z).toBe(10);
    if (up === 4000) expect(under[0].node.id.z).toBeLessThan(4);
  });
  it('finds the finest loaded tile on any lap, and nothing before loading', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    expect(tree.finest([24, -18])).toBeNull();
    settle(tree, view);
    expect(tree.finest([24, -18])!.id.z).toBe(10);
    expect(tree.finest([24 - 3 * 21_900, -18])).toBe(tree.finest([24, -18]));
    expect(tree.wrappedX).toBeCloseTo(24);
  });
  it('grows deeper than usual only beside a deeper baked tile', () => {
    const tree = new TileTree(meta, 4), view = viewAt(24, -18, 1);
    settle(tree, view);
    const beside = tree.patches.filter((p) => !p.node.baked && p.node.id.z > 4);
    expect(beside.length).toBeGreaterThan(0);
    for (const { node: { id: { z, tx, ty } } } of beside) {
      expect([-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => tileKey({ z, tx: tx + dx, ty: ty + dy }) in meta.tiles))).toBe(true);
    }
  });
  it('wants the same tiles whichever way the camera looks', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    settle(tree, view);
    const { around } = tree, all = new Set(tree.patches.map((p) => `${p.node.key}:${p.quarter}`));
    for (const ahead of [-1, 1]) {
      view.sees = (_x0, _y0, z0, _x1, _y1, z1) => (ahead < 0 ? z0 < 0 : z1 > 0);
      view.frame++;
      tree.select(view);
      expect(tree.around).toBe(around);
      expect(tree.wants).toHaveLength(0);
      expect(tree.oldest(view.frame, true)).toBeNull();
      expect(tree.patches.length).toBeLessThan(all.size);
      for (const p of tree.patches) expect(all).toContain(`${p.node.key}:${p.quarter}`);
    }
  });
  it('lets go of the longest unused tile, children before parents', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    settle(tree, view);
    expect(tree.oldest(view.frame, true)).toBeNull();
    view.space = viewAt(-4000, -4000, 1).space;
    settle(tree, view);
    for (let old = tree.oldest(view.frame, false); old; old = tree.oldest(view.frame, false)) {
      expect(old.kids.some((k) => k?.state === 'ready')).toBe(false);
      tree.drop(old);
    }
    expect(tree.finest([24, -18])!.id.z).toBeLessThan(4);
  });
});
