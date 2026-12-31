// STUB, owned by the Terrain piece. Loads every tile and draws each one wherever nothing finer exists.
// It has no level of detail and shows cracks where depths meet. Its elevFt() is exact enough to build on.
import { BufferAttribute, BufferGeometry, Color, Mesh, ShaderMaterial, type IUniform } from 'three';
import { FEET_PER_MILE, type Ctx, type ServiceLayer, type StylePack, type Terrain, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { styledMaterial } from '../../core/shader';
import {
  decodeTile, parseTileKey, sampleHeightFt, tileKey, tilePath, tileSize, TILE_STRIDE, type TileData, type TileId,
} from '../../core/tiles';

const STEP = 4; // samples skipped between vertices
const loaded = new Map<string, TileData>();
const watchers = new Set<Parameters<Terrain['onRefine']>[0]>();
const anchors = new Anchors();
const meshes: Mesh[] = [];
let ctx: Ctx | undefined;
let material: ShaderMaterial;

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

function makeMaterial(style: StylePack): ShaderMaterial {
  const uniforms: Record<string, IUniform> = {
    uBiome: { value: Object.values(style.biomeColor).map((c) => new Color(c)) },
  };
  return styledMaterial({
    style, uniforms, chunks: ['terrain'],
    vertex: /* glsl */ `
      attribute vec2 aGrad; attribute vec4 aInfo;
      uniform vec3 uBiome[20];
      varying vec3 vScene, vBase; varying vec2 vGrad; varying vec4 vInfo; varying float vElev;
      flat varying int vBiome;
      void main() {
        vec4 p = modelMatrix * vec4(position.x, 0.0, position.z, 1.0);
        p.y = position.y / 6000.0 * uExaggeration;
        vScene = p.xyz; vElev = position.y; vGrad = aGrad; vInfo = aInfo;
        vBiome = int(aInfo.x + 0.5); vBase = uBiome[vBiome];
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragment: {
      head: /* glsl */ `
        varying vec3 vScene, vBase; varying vec2 vGrad; varying vec4 vInfo; varying float vElev;
        flat varying int vBiome;`,
      main: /* glsl */ `
        vec3 toEye = vScene - cameraPosition;
        Surface s;
        s.world = worldAt(vScene);
        s.normal = normalize(vec3(-vGrad.x * uExaggeration, 1.0, -vGrad.y * uExaggeration));
        s.elevFt = vElev; s.slope = 1.0 - 1.0 / sqrt(1.0 + dot(vGrad, vGrad));
        s.shore = vInfo.z; s.trees = vInfo.y; s.guess = vInfo.w;
        s.viewMiles = length(toEye);
        s.biomeA = vBiome; s.biomeB = vBiome; s.biomeMix = 0.0; s.baseColor = vBase;
        vec4 c = styleTerrain(s);
        gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), c.a);`,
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
      const t = parseTileKey(key), res = await fetch(c.asset(tilePath(t, hash)));
      if (!res.ok) throw new Error(`Tile ${key}: HTTP ${res.status}`);
      const d = decodeTile(new Uint8Array(await res.arrayBuffer()));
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
