import { Color, type DataArrayTexture, type ShaderMaterial } from 'three';
import { TILE_SAMPLES, type StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';
import { TILE_STRIDE } from '../../core/tiles';
import { SKIRT } from './tree';

export interface TerrainUniforms {
  tGround: { value: DataArrayTexture }; tCover: { value: DataArrayTexture };
  /** Camera x, height above ground, z. Distances for level of detail are measured from here. */
  uEye: { value: { x: number; y: number; z: number } };
}

const SHARED = /* glsl */ `
  uniform highp sampler2DArray tGround;
  uniform vec3 uEye;
  /** 0 = this tile's own shape, 1 = its parent's. */
  float towardParent(vec2 xz, float reach, float fade) {
    float d = length(vec3(xz.x - uEye.x, uEye.y, xz.y - uEye.z));
    return max(clamp((d / reach - 0.78) / 0.2, 0.0, 1.0), 1.0 - fade);
  }
  vec4 groundAt(vec2 at, float layer) { return textureLod(tGround, vec3((at + 1.5) / ${TILE_STRIDE}.0, layer), 0.0); }
`;

export function terrainMaterial(style: StylePack, uniforms: TerrainUniforms): ShaderMaterial {
  return styledMaterial({
    style, chunks: ['terrain'],
    uniforms: { ...uniforms, uBiome: { value: Object.values(style.biomeColor).map((c) => new Color(c)) } },
    vertex: /* glsl */ `
      ${SHARED}
      attribute vec4 aPatch; // west, north, miles a cell, reach
      attribute vec4 aOwn;   // samples to the north-west corner, samples a cell, layer
      attribute vec4 aFar;   // the same in the parent
      attribute vec3 aMore;  // base height, the parent's, fade
      attribute vec4 aClip;  // west and east limits, where the seam cuts the patch; samples to the tile, for noise
      varying vec3 vScene; varying float vElev;
      varying vec4 vAt;
      flat varying vec4 vTile; // layer, parent's layer, reach, fade
      flat varying vec2 vStart;
      void main() {
        // Every other vertex slides onto its neighbour, so the grid turns into one of half the density.
        vec2 g = position.xy, nw = aPatch.xy;
        float slide = towardParent(nw + g * aPatch.z, aPatch.w, 1.0);
        g -= mod(g, 2.0) * slide;
        vec2 xz = nw + g * aPatch.z;
        float past = max(aClip.x - xz.x, xz.x - aClip.y);
        xz.x = clamp(xz.x, aClip.x, aClip.y);
        g.x = (xz.x - nw.x) / aPatch.z;
        vec2 own = aOwn.xy + g * aOwn.z, far = aFar.xy + g * aFar.z;
        float m = towardParent(xz, aPatch.w, aMore.z);
        vElev = 0.0;
        if (m < 1.0) vElev += (groundAt(own, aOwn.w).r + aMore.x) * (1.0 - m);
        if (m > 0.0) vElev += (groundAt(far, aFar.w).r + aMore.y) * m;
        float drop = max(position.z, step(2.0 * aPatch.z, past)) * aPatch.z * GRID * ${SKIRT};
        vScene = vec3(xz.x, vElev / 6000.0 * uExaggeration, xz.y);
        vAt = vec4(own, far);
        vStart = aClip.zw;
        vTile = vec4(aOwn.w, aFar.w, aPatch.w, aMore.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(vScene - vec3(0.0, drop, 0.0), 1.0);
      }`,
    fragment: {
      head: /* glsl */ `
        ${SHARED}
        uniform highp sampler2DArray tCover;
        uniform vec3 uBiome[20];
        varying vec3 vScene; varying float vElev;
        varying vec4 vAt;
        flat varying vec4 vTile;
        flat varying vec2 vStart;

        float hashAt(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        /** Bends lines between kinds of ground, so they don't follow the sample grid. */
        vec2 wander(vec2 at) {
          vec2 i = floor(at), f = at - i; f = f * f * (3.0 - 2.0 * f);
          float a = hashAt(i), b = hashAt(i + vec2(1, 0)), c = hashAt(i + vec2(0, 1)), d = hashAt(i + vec2(1, 1));
          vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
          return vec2(dot(w, vec4(a, b, c, d)), dot(w, fract(vec4(a, b, c, d) * 57.31))) - 0.5;
        }
        /** One sample: kind of ground, trees, guess, and 1 where all samples round it are of the same kind. */
        vec4 sampleAt(ivec2 i, float layer) { return texelFetch(tCover, ivec3(i, int(layer + 0.5)), 0); }
        vec2 coverAt(vec2 at, float layer) { return textureLod(tCover, vec3((at + 1.5) / ${TILE_STRIDE}.0, layer), 0.0).gb; }
        float kind[8]; float share[8];
        /** The four samples round a point. */
        void mixAt(vec2 at, float layer, float weight, int k) {
          vec2 p = clamp(at + 1.0, 0.0, ${TILE_SAMPLES + 0.99}), f = fract(p); ivec2 i = ivec2(p);
          kind[k] = sampleAt(i, layer).r; kind[k + 1] = sampleAt(i + ivec2(1, 0), layer).r;
          kind[k + 2] = sampleAt(i + ivec2(0, 1), layer).r; kind[k + 3] = sampleAt(i + ivec2(1, 1), layer).r;
          vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) * weight;
          share[k] = w.x; share[k + 1] = w.y; share[k + 2] = w.z; share[k + 3] = w.w;
        }`,
      main: /* glsl */ `
        float m = towardParent(vScene.xz, vTile.z, vTile.w);
        vec4 ground = vec4(0.0), own = vec4(0.0), far = vec4(0.0); vec2 cover = vec2(0.0);
        if (m < 1.0) {
          ground += groundAt(vAt.xy, vTile.x) * (1.0 - m); cover += coverAt(vAt.xy, vTile.x) * (1.0 - m);
          own = sampleAt(ivec2(vAt.xy + 1.5), vTile.x);
        }
        if (m > 0.0) {
          ground += groundAt(vAt.zw, vTile.y) * m; cover += coverAt(vAt.zw, vTile.y) * m;
          far = sampleAt(ivec2(vAt.zw + 1.5), vTile.y);
        }
        if (m >= 1.0) own = far;
        if (m <= 0.0) far = own;
        float a = own.r, b = a, most = 1.0, next = 0.0;
        if (own.a < 0.5 || far.a < 0.5 || abs(own.r - far.r) > 0.001) {
          // Near a border. Find the two commonest kinds, A always the lower number, so they never swap over midway.
          vec2 bend = wander(vAt.xy + vStart) * 0.9;
          mixAt(vAt.xy + bend, vTile.x, 1.0 - m, 0);
          int count = 4;
          if (m > 0.0) { mixAt(vAt.zw + bend, vTile.y, m, 4); count = 8; }
          a = kind[0]; b = a; most = 0.0;
          for (int i = 0; i < count; i++) {
            float sum = 0.0;
            for (int j = 0; j < count; j++) sum += abs(kind[j] - kind[i]) < 0.001 ? share[j] : 0.0;
            if (abs(kind[i] - a) < 0.001) most = max(most, sum);
            else if (sum > most) { b = a; next = most; a = kind[i]; most = sum; }
            else if (sum > next) { b = kind[i]; next = sum; }
          }
          if (next == 0.0) b = a;
          if (b < a) { float t = a; a = b; b = t; t = most; most = next; next = t; }
        }

        vec3 toEye = vScene - cameraPosition;
        Surface s;
        s.world = worldAt(vScene);
        s.normal = normalize(vec3(-ground.g * uExaggeration, 1.0, -ground.b * uExaggeration));
        s.elevFt = vElev; s.slope = 1.0 - 1.0 / sqrt(1.0 + dot(ground.gb, ground.gb));
        s.shore = ground.a; s.trees = cover.x; s.guess = cover.y;
        s.viewMiles = length(toEye);
        s.biomeA = int(a * 255.0 + 0.5); s.biomeB = int(b * 255.0 + 0.5);
        s.biomeMix = next / max(most + next, 1e-5);
        s.baseColor = mix(uBiome[s.biomeA], uBiome[s.biomeB], s.biomeMix);
        vec4 c = styleTerrain(s);
        gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), c.a);`,
    },
  });
}
