// Things stand on elevFt(), so it must be the ground as drawn. These fail when anything would float or sink.
import { readFileSync } from 'node:fs';
import { Mesh } from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Line, World } from '../../contracts';
import { laidOver, milesOutside, stretchesInside } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { MovingSpace } from '../../core/space';
import { sampleHeightFt, tileKey, tilePath, tileSize, type TileId } from '../../core/tiles';
import { buildNow, groundData, seatNow } from '../../landmarks/kit';
import whiteTower from '../../landmarks/white-tower';
import neutral from '../../styles/neutral';
import { Channels } from './channels';
import { grid, GRID } from './index';
import { work } from './keep';
import { prepare } from './prepare';
import { drawnFt, shownFt } from './surface';
import { TileTree, type View } from './tree';

const root = 'public/test-world/';
const test = JSON.parse(readFileSync(`${root}world.json`, 'utf8')) as World;
/** A river that bends as the Erinin does on its way into and out of the water round the island. */
const river: Line = {
  id: 'r', name: 'R', type: 'river', importance: 1, confidence: 'high',
  points: [[-2.4, 11.9], [-1.5, 10], [-1, 8.6], [0.2, 7.5], [0.3, 7], [2.1, 0], [0.7, -6.2], [0.7, -7.3], [1.4, -8.9], [2.3, -10.3]].map(([x, y]) => [x, y, 900, 1.7]),
};
/** The invented test world, with a White Tower set down on its uneven ground. */
const world: World = { ...test, places: [...test.places, { ...test.places[0], id: 'white-tower', landmark: 'white-tower', pos: [0, 0], elevFt: 900 }], lines: [...test.lines, river] };
const pads = [...padsOf(world).values()], channels = new Channels(world);

function load(eye: [number, number], up: number, reach = 1.9) {
  const space = new MovingSpace(test.meta), tree = new TileTree(test.meta, 11), at = space.toScene(eye, 0);
  const view: View = { frame: 0, space, eyeX: at.x, eyeZ: at.z, eyeUp: up, reach, soon: { x: at.x, z: at.z, up }, sees: () => true };
  for (let round = 0; round < 20; round++) {
    view.frame++;
    tree.select(view);
    if (!tree.wants.length) break;
    for (const n of tree.wants) {
      if (n.parent && n.parent.state !== 'ready') continue;
      const png = n.baked ? new Uint8Array(readFileSync(root + tilePath(n.id, test.meta.tiles[n.key]))) : null;
      const { data, range, land, baseFt } = work({ id: n.id, png, parent: n.open || !png ? n.parent!.data : null, open: n.open, plain: false, pads, channels: channels.near(n.id) });
      Object.assign(n, { state: 'ready', data, range, land, baseFt });
    }
  }
  const eyeAt = { x: at.x, y: up, z: at.z };
  const terrainFt = (x: number, y: number) => { const n = tree.finest([x, y])!; return drawnFt(n.id, n.data!, GRID, tree.wrappedX, y); };
  return {
    terrainFt, elevFt: (x: number, y: number) => terrainFt(x, y) + laidOver(pads, x, y),
    shown(x: number, y: number) {
      const p = space.toScene([x, y], 0);
      for (const patch of tree.patches) { const h = shownFt(patch, GRID, reach, eyeAt, p.x, p.z); if (h !== null) return h; }
      return NaN;
    },
  };
}
/** Points spread evenly over a ring round the eye. */
const ring = (from: number, to: number, n = 400) => Array.from({ length: n }, (_, i) => {
  const r = from + (to - from) * ((i * 0.618) % 1), a = i * 2.4;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});

describe('elevFt()', () => {
  it('reads the very triangles that are drawn', () => {
    const id: TileId = { z: 6, tx: 0, ty: 0 }, size = tileSize(6), cell = size / 2 / GRID;
    const { data } = prepare({ id, png: new Uint8Array(readFileSync(root + tilePath(id, test.meta.tiles[tileKey(id)]))), parent: null, open: 0, plain: false });
    const g = grid(GRID), pos = g.getAttribute('position'), index = g.index!;
    let worst = 0, seen = 0;
    for (let i = 0; i < index.count; i += 3) {
      const v = [0, 1, 2].map((k) => index.getX(i + k));
      if (v.some((k) => pos.getZ(k))) continue; // the flap
      const at = v.map((k) => [pos.getX(k) * cell, size - pos.getY(k) * cell]), mean = (f: (p: number[]) => number) => at.reduce((sum, p) => sum + f(p), 0) / 3;
      worst = Math.max(worst, Math.abs(drawnFt(id, data, GRID, mean((p) => p[0]), mean((p) => p[1])) - mean(([x, y]) => sampleHeightFt(id, data, x, y))));
      seen++;
    }
    expect(seen).toBe(GRID * GRID * 2);
    expect(worst).toBeLessThan(0.01);
  });
  it('is the ground on screen near the camera, and close to it far off', () => {
    const eye: [number, number] = [45, -20], { terrainFt, shown } = load(eye, 0.05);
    for (const [from, to, px] of [[0, 3, 0.01], [3, 60, 6]] as const) for (const [dx, dy] of ring(from, to)) {
      const x = eye[0] + dx, y = eye[1] + dy, gap = Math.abs(terrainFt(x, y) - shown(x, y));
      // Twice as tall as real, on a phone that shows 672 pixels a mile from a mile away.
      expect((gap / 6000) * 2 * 672 / Math.hypot(dx, dy, 0.05), `${x}, ${y}`).toBeLessThan(px);
    }
  }, 30_000);
});

describe('the ground under Tar Valon', () => {
  const pad = padsOf(world).get('white-tower')!, { terrainFt, elevFt } = load([0, 0], 0.5);
  const reseated = ([0, 1] as const).map((level) => {
    const out: Mesh[] = [];
    buildNow(whiteTower, level, neutral, false).traverse((o) => {
      if (!groundData(o).reseat) return;
      seatNow(o, { levelFt: pad.floorFt, at: (x, z) => elevFt(x / 6000, -z / 6000) });
      out.push(o as Mesh);
    });
    return out;
  });
  it('is level, and lies just below the city', () => {
    for (const [x, y] of ring(0, 2.3)) {
      expect(elevFt(x, y)).toBeCloseTo(pad.floorFt, 1);
      expect(terrainFt(x, y)).toBeCloseTo(pad.floorFt - pad.dropFt, 1);
    }
  });
  it('is covered by the banks, which come down to meet it', () => {
    for (const meshes of reseated) for (const mesh of meshes) {
      const p = mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const over = p.getY(i) + pad.floorFt - terrainFt(p.getX(i) / 6000, -p.getZ(i) / 6000);
        expect(over).toBeLessThan(pad.dropFt + 0.1);
        const x = p.getX(i) / 6000, y = -p.getZ(i) / 6000, miles = milesOutside(pad.ring, x, y);
        if (miles > 0.3 && miles < 1.5) expect(Math.abs(p.getY(i) + pad.floorFt - elevFt(x, y)), `${x}, ${y}`).toBeLessThan(1.1);
        if (i > p.count - 50) expect(over).toBeLessThan(0); // the outer edge is tucked in
      }
    }
  });
  it('lets the river in and out without a bank across it', () => {
    for (const [i, a] of river.points.entries()) for (let t = 0; t < 1 && i + 1 < river.points.length; t += 0.1) {
      const b = river.points[i + 1], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, miles = milesOutside(pad.ring, x, y);
      if (miles > 0 && miles < 1.8) expect(elevFt(x, y), `${x}, ${y}`).toBeLessThan(900);
    }
  });
  it('stops roads and rivers at the water round the island', () => {
    const [[from, to], ...more] = stretchesInside(pads, 40, (s) => ({ x: s - 20, y: 0 }));
    expect(more).toEqual([]);
    expect(from).toBeCloseTo(20 - 2.45, 0);
    expect(to).toBeCloseTo(20 + 2.8, 0);
  });
});
