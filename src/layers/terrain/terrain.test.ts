import { readFileSync } from 'node:fs';
import { DataUtils } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { Biome, type World } from '../../contracts';
import { MovingSpace } from '../../core/space';
import { decodeTile, parseTileKey, tileKey, tilePath, tileSize, TILE_STRIDE as N, type TileData, type TileId } from '../../core/tiles';
import { pack, sample, unpack } from './keep';
import { growTile, prepare, toHalf, type Prepared } from './prepare';
import { ReliefMap, reliefAt, type Relief } from './relief';
import { TileTree, type Node, type View } from './tree';

const root = 'public/test-world/';
const world = JSON.parse(readFileSync(`${root}world.json`, 'utf8')) as World, { meta } = world;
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
  it('roll in low country, and stay flat where the books say so', () => {
    /** Feet between the lowest and highest sample of 4 miles, once all sizes of hill have grown, on farmland that swells by `ft` every 24 miles. */
    const range = (ft: number, told: number, towns?: Relief['towns']) => {
      const relief = { x: -100, y: -100, cell: 1000, cols: 2, ft: new Float32Array(4).fill(told), towns };
      const flat = () => new Uint8Array(N * N), heightFt = Float32Array.from({ length: N * N }, (_, i) => 800 + (ft / 2) * Math.sin(((i % N) * 2 * Math.PI) / 12));
      let d: TileData = { heightFt, biome: flat().fill(Biome.Farmland), trees: flat(), shore: flat().fill(255), guess: flat() };
      for (const z of [5, 6, 7, 8, 9, 10]) d = growTile({ z, tx: 0, ty: 0 }, d, false, relief);
      const h = [...d.heightFt].sort((a, b) => a - b); // without the rarest tenth
      return h[Math.floor(h.length * 0.95)] - h[Math.floor(h.length * 0.05)];
    };
    const flat = range(30, 25), farms = range(0, 300), hills = range(300, 500), town = range(300, 500, [{ x: 2, y: 2, r: 4, out: 12 }]);
    expect(flat).toBeLessThan(40);
    expect(farms).toBeGreaterThan(50); // even where the baked ground is level
    expect(hills).toBeGreaterThan(200);
    expect(hills).toBeLessThan(1.3 * 500);
    expect(town).toBeLessThan(hills / 2);
  });
  it('keep hills low across a great city, where the bake says it stands', () => {
    const data = btoa(String.fromCharCode(...new Uint8Array(500 * 10).fill(100))), place = { ...world.places[0], id: 'great', type: 'city', pos: [0, 0] as [number, number] };
    const map = new ReliefMap({ ...world, places: [place], meta: { ...meta, relief: { cell: (meta.xMax - meta.xMin) / 500, cols: 500, unitFt: 4, data, cities: { great: [3, 0, 5] } } } });
    const at = (x: number) => reliefAt(map.near({ z: 9, tx: Math.floor(x / 16), ty: 0 }), x, 0);
    expect(at(7.9)).toBeCloseTo(80);
    expect(at(-1.9)).toBeCloseTo(80);
    expect(at(9.6)).toBeCloseTo(400);
    expect(at(8.75)).toBeGreaterThan(100);
  });
  it('keep a lake level', () => {
    const lakeHeights = (d: TileData) => new Set([...d.heightFt].filter((_, i) => d.biome[i] === Biome.Lake));
    const p = load(4, 0, 0), before = lakeHeights(p), after = lakeHeights(growTile({ z: 5, tx: 0, ty: 0 }, p));
    expect(after.size).toBeGreaterThan(0);
    for (const h of after) expect(before).toContain(h);
  });
  it('follow the shore of a lake, and agree about it across an edge', () => {
    // One lake across the edge between two tiles of depth 4, which have it wherever a sample lies in the ring, as the bake does.
    const ring: [number, number][] = [[-31, 200], [-3, 231], [9, 212], [40, 219], [22, 190], [3, 199], [1, 180]], water = { segments: new Float64Array(0), lakes: [{ ring, levelFt: 90 }] };
    const wet = (x: number, y: number) => ring.reduce((odd, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd; }, false);
    const at = (id: TileId, n: number) => { const s = tileSize(id.z), step = s / (N - 3); return [id.tx * s + ((n % N) - 1) * step, (id.ty + 1) * s - (Math.floor(n / N) - 1) * step] as const; };
    const baked = (tx: number): TileData => {
      const blank = () => new Uint8Array(N * N), biome = blank().map((_, n) => { const [x, y] = at({ z: 4, tx, ty: 0 }, n); return wet(x, y) ? Biome.Lake : x + y > 205 ? Biome.Forest : Biome.Steppe; });
      return { heightFt: new Float32Array(N * N).fill(100), biome, trees: blank(), shore: blank().fill(255), guess: blank() };
    };
    let west = baked(-1), east = baked(0);
    for (const [z, ty] of [[5, 0], [6, 1], [7, 3]]) {
      const ids = [{ z, tx: -1, ty }, { z, tx: 0, ty }] as const;
      west = growTile(ids[0], west, false, undefined, water); east = growTile(ids[1], east, false, undefined, water);
      expectSameEdge(west, east, 1);
      const counts = [west, east].map(({ biome }, k) => biome.reduce((sum, b, n) => (b !== Biome.Lake ? sum : [sum[0] + 1, sum[1] + (wet(...at(ids[k], n)) ? 0 : 1)]), [0, 0]));
      for (const [all, astray] of counts) { expect(all).toBeGreaterThan(0); expect(astray).toBeLessThan(3); } // at most the tip of land between two bays, thinner than the samples
    }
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
    return { frame: 0, space, eyeX: 0, eyeZ: 0, eyeUp: up, reach: 2, soon: { x: 0, z: 0, up }, sees: () => true };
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
  it('has the ground ready where the camera is heading, and draws nothing differently meanwhile', () => {
    const drawn = (t: TileTree) => t.patches.map((p) => `${p.node.key}/${p.quarter}`).sort();
    const tree = new TileTree(meta, 10), still = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    settle(still, view);
    const before = drawn(still), { around } = still;
    settle(tree, Object.assign(view, { soon: { x: 20, z: 0, up: 0.5 } }));
    expect(drawn(tree)).toEqual(before);
    expect(tree.around).toBe(around);
    const there = { ...view, eyeX: 20, eyeUp: 0.5, soon: { x: 20, z: 0, up: 0.5 } };
    still.select({ ...there, frame: ++there.frame });
    expect(still.missing).toBeGreaterThan(0);
    tree.select(there);
    expect(tree.missing).toBe(0);
  });
  it('finds the finest loaded tile on any lap, and nothing before loading', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    expect(tree.finest([24, -18])).toBeNull();
    settle(tree, view);
    expect(tree.finest([24, -18])!.id.z).toBe(10);
    expect(tree.finest([24 - 3 * 21_900, -18])).toBe(tree.finest([24, -18]));
    expect(tree.wrappedX).toBeCloseTo(24);
  });
  it('finds the same tile wherever it looked before, also while tiles come and go', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    settle(tree, view);
    const plain = (x: number, y: number) => { // from the root down, remembering nothing
      let n = tree.roots.find(({ id, size }) => id.tx === Math.floor(x / size) && id.ty === Math.floor(y / size)) ?? null;
      if (n?.state !== 'ready') return null;
      for (let at: Node = n; ;) {
        const s: number = at.size / 2, k: Node | null = at.kids[(Math.floor(x / s) & 1) + (Math.floor(y / s) & 1) * 2];
        if (k?.state !== 'ready') return at;
        at = k;
      }
    };
    const look = () => {
      for (let i = 0; i < 400; i++) { // some on tile edges, some far away
        const far = 4000 / 4 ** (i % 7), x = 24 + Math.sin(i * 7.1) * far, y = -18 + Math.cos(i * 3.3) * far;
        for (const [a, b] of [[x, y], [Math.round(x / 8) * 8, Math.round(y / 8) * 8]]) expect(tree.finest([a, b])).toBe(plain(a, b));
      }
    };
    look();
    view.space = viewAt(-4000, -4000, 1).space;
    settle(tree, view);
    look();
    for (let old = tree.oldest(view.frame, false), i = 0; old; old = tree.oldest(view.frame, false)) {
      tree.finest([(old.id.tx + 0.5) * old.size, (old.id.ty + 0.5) * old.size]); // the last answer is the one let go
      tree.drop(old);
      if (i++ % 20 === 0) look();
    }
    look();
  });
  it('keeps a tile when one it replaced is dropped late', () => {
    const tree = new TileTree(meta, 10), view = viewAt(24, -18, 1);
    settle(tree, view);
    const now = tree.finest([24, -18])!, q = tree.quarterOf(now), late: Node = { ...now, kids: [null, null, null, null] };
    tree.drop(late);
    expect(now.parent!.kids[q]).toBe(now);
    expect(tree.finest([24, -18])).toBe(now);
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

it('keeps heights in two bytes without moving the ground', () => {
  const key = Object.keys(meta.tiles).find((k) => k.startsWith('4/'))!, tile = decodeTile(png(parseTileKey(key))), kept = pack(tile), back = unpack(kept);
  expect(kept.steps.BYTES_PER_ELEMENT).toBe(2);
  let worst = 0;
  for (let i = 0; i < N * N; i++) worst = Math.max(worst, Math.abs(back.heightFt[i] - tile.heightFt[i]));
  expect(worst).toBeLessThan(0.51 * kept.stepFt + 0.01);
  expect(back.biome).toBe(tile.biome);
});

it('keeps once what is the same all over a tile, and both heights where a river was cut', () => {
  const key = Object.keys(meta.tiles).find((k) => k.startsWith('4/'))!, tile = decodeTile(png(parseTileKey(key)));
  const cut = tile.heightFt.map((h, i) => (i % N > 40 && i % N < 47 ? h - 900 : h)), kept = pack({ ...tile, heightFt: cut, rawFt: tile.heightFt, shore: new Uint8Array(N * N).fill(200) }), back = unpack(kept);
  expect(kept.shore.length).toBe(1);
  expect(sample(kept.shore, 1234)).toBe(200);
  expect(back.shore).toEqual(new Uint8Array(N * N).fill(200));
  expect(kept.raw!.steps.length).toBe(6 * N);
  const worst = (a: Float32Array, b: Float32Array) => a.reduce((w, v, i) => Math.max(w, Math.abs(v - b[i])), 0), most = 0.51 * kept.stepFt + 0.01;
  expect(worst(back.heightFt, cut)).toBeLessThan(most);
  expect(worst(back.rawFt!, tile.heightFt)).toBeLessThan(most);
  // A hill made level for a city: the height before it is far above anything that is drawn.
  const flat = new Float32Array(N * N).fill(100), hill = flat.map((_, i) => 100 + (i % N) * 40), level = pack({ ...tile, heightFt: flat, rawFt: hill });
  expect(worst(unpack(level).rawFt!, hill)).toBeLessThan(0.51 * level.stepFt + 0.01);
});
