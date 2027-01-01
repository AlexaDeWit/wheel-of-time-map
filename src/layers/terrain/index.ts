// STUB, owned by the Terrain piece. Loads every tile and draws each one wherever nothing finer exists.
// It has no level of detail and shows cracks where depths meet. Its elevFt() is exact enough to build on.
import { BufferAttribute, BufferGeometry, Color, Mesh, type Node, type NodeMaterial } from 'three/webgpu';
import { attribute, dot, float, int, positionGeometry, sqrt, uniformArray, varying, vec3, vec4 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type ServiceLayer, type StylePack, type Terrain, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { modelAt, sceneUniforms, sight, styledMaterial, surface, tilted, toClip, type V3 } from '../../core/shader';
import {
  decodeTile, parseTileKey, fetchTile, sampleHeightFt, tileKey, tileSize, tileSource, TILE_STRIDE, type TileData, type TileId,
} from '../../core/tiles';

const STEP = 4; // samples skipped between vertices
const loaded = new Map<string, TileData>();
const watchers = new Set<Parameters<Terrain['onRefine']>[0]>();
const anchors = new Anchors();
const meshes: Mesh[] = [];
let ctx: Ctx | undefined;
let material: NodeMaterial;

const service: Terrain = {
  elevFt([anyX, y]: XY) {
    if (!ctx) return 0;
    const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin, x = anyX - Math.floor((anyX - xMin) / lap) * lap;
    for (let z = ctx.world.meta.maxZoom; z >= 0; z--) {
      const s = tileSize(z), id = { z, tx: Math.floor(x / s), ty: Math.floor(y / s) }, d = loaded.get(tileKey(id));
      if (d) return sampleHeightFt(id, d, x, y);
    }
    return 0;
  },
  onRefine(cb) { watchers.add(cb); return () => { watchers.delete(cb); }; },
};

function build(t: TileId, d: TileData, has: (key: string) => boolean, xMin: number, xMax: number, midX: number): BufferGeometry | null {
  const pos: number[] = [], grad: number[] = [], info: number[] = [], index: number[] = [];
  const size = tileSize(t.z), step = size / 256, half = 128 / STEP;
  for (const qx of [0, 1]) for (const qy of [0, 1]) {
    if (has(tileKey({ z: t.z + 1, tx: t.tx * 2 + qx, ty: t.ty * 2 + qy }))) continue;
    const base = pos.length / 3;
    for (let r = 0; r <= half; r++) for (let c = 0; c <= half; c++) {
      const col = qx * 128 + c * STEP + 1, row = (1 - qy) * 128 + r * STEP + 1, i = row * TILE_STRIDE + col, h = d.heightFt;
      pos.push(t.tx * size + (col - 1) * step - midX, h[i], (row - 1) * step - size / 2);
      const run = 2 * step * FEET_PER_MILE;
      grad.push((h[i + 1] - h[i - 1]) / run, (h[i + TILE_STRIDE] - h[i - TILE_STRIDE]) / run);
      info.push(d.biome[i], d.trees[i] / 255, (d.shore[i] - 128) / 16, d.guess[i] / 255);
      const x = t.tx * size + (col - 1) * step;
      if (r < half && c < half && x >= xMin - STEP * step && x < xMax) { // past the seam, the far side's tiles take over
        const a = base + r * (half + 1) + c, b = a + half + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  if (!index.length) return null;
  return new BufferGeometry().setIndex(index)
    .setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    .setAttribute('aGrad', new BufferAttribute(new Float32Array(grad), 2))
    .setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 4));
}

function makeMaterial(style: StylePack): NodeMaterial {
  const colours = uniformArray(Object.values(style.biomeColor).map((c) => new Color(c)), 'color');
  const grad = attribute<'vec2'>('aGrad', 'vec2'), info = attribute<'vec4'>('aInfo', 'vec4'), elev = positionGeometry.y;
  const at = modelAt(vec3(positionGeometry.x, 0, positionGeometry.z)), scene = vec3(at.x, elev.div(6000).mul(sceneUniforms.uExaggeration), at.z);
  const biome = int(info.x.add(0.5)), vScene = varying(scene), vGrad = varying(grad), vInfo = varying(info), vElev = varying(elev), vBase = varying(colours.element(biome) as unknown as V3);
  const vBiome = varying(biome) as unknown as Node<'int'>;
  (vBiome as any).setInterpolation('flat', 'first');
  return styledMaterial({
    clip: toClip(scene),
    color: () => {
      const { miles, dir } = sight(vScene);
      const c = style.shade.terrain(surface(vScene, miles, {
        normal: tilted(vGrad.x, vGrad.y), elevFt: vElev, slope: float(1).sub(float(1).div(sqrt(dot(vGrad, vGrad).add(1)))),
        shore: vInfo.z, trees: vInfo.y, guess: vInfo.w, biomeA: vBiome, baseColor: vBase,
      })).toVar();
      return vec4(style.shade.haze(c.rgb, miles, dir), c.a);
    },
  });
}

const terrain: ServiceLayer<Terrain> = {
  name: 'terrain', service,
  async init(c) {
    ctx = c;
    const { tiles } = c.world.meta;
    material = makeMaterial(c.style);
    await Promise.all(Object.entries(tiles).map(async ([key, hash]) => {
      const t = parseTileKey(key), source = tileSource(t, hash);
      const d = decodeTile(await fetchTile(c.asset(source.path), source));
      loaded.set(key, d);
      const { xMin, xMax } = c.world.meta, s = tileSize(t.z);
      // Anchor on the middle of the part inside the lap, or a tile reaching past the seam lands on the wrong side.
      const midX = (Math.max(xMin, t.tx * s) + Math.min(xMax, (t.tx + 1) * s)) / 2;
      const geometry = build(t, d, (k) => k in tiles, xMin, xMax, midX);
      if (geometry) {
        const mesh = new Mesh(geometry, material);
        mesh.frustumCulled = false; // heights are applied in the shader
        meshes.push(mesh);
        anchors.add(mesh, [midX, (t.ty + 0.5) * s], () => 0, false);
        c.scene.add(mesh);
      }
      for (const cb of watchers) cb(t.tx * s, t.ty * s, (t.tx + 1) * s, (t.ty + 1) * s);
    }));
  },
  update() { anchors.update(ctx!.space); },
  restyle(style) {
    material.dispose();
    material = makeMaterial(style);
    for (const m of meshes) m.material = material;
  },
  dispose() {
    for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
    material.dispose();
    anchors.clear();
    loaded.clear();
  },
};
export default terrain;
