// Cloth for buildings, trees and landmarks. It stays a three.js Lambert material on the outside, so that
// layers can place it their own way, and paints itself at the end. Threads follow the object's own axes.
import { Color, DoubleSide, MeshLambertMaterial, type IUniform, type Material } from 'three';
import type { Role } from '../../contracts';
import { sceneUniforms } from '../../core/shader';
import { common, haze } from './glsl';
import { roles } from './palette';

const materials = new Map<string, Material>();

const swap = (source: string, chunk: string, by: string) => {
  const mark = `#include <${chunk}>`;
  if (!source.includes(mark)) throw new Error(`three.js no longer has <${chunk}> in its Lambert shader`);
  return source.replace(mark, by);
};

export function clothMaterial(role: Role, tint: string | undefined, uniforms: Record<string, IUniform>): Material {
  const key = `${role}|${tint ?? ''}`, known = materials.get(key);
  if (known) return known;
  const { dyes, share } = roles[role];
  const first = new Color(tint ?? dyes[0]), second = tint ? first.clone().multiplyScalar(0.84) : new Color(dyes[1]);
  const own: Record<string, IUniform> = {
    ...uniforms, uTime: sceneUniforms.uTime,
    uWvA: { value: first }, uWvB: { value: second }, uWvShare: { value: share }, uWvGlow: { value: role === 'glow' ? 1 : 0 },
  };
  const m = new MeshLambertMaterial({ side: role === 'sail' ? DoubleSide : 0 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own);
    const varyings = 'varying vec3 vWvLocal, vWvFace, vWvEye; varying float vWvSeed;';
    // A layer may replace <project_vertex>, so everything here comes after it and trusts only mvPosition.
    shader.vertexShader = `attribute float aSeed;\n${varyings}\n` + swap(shader.vertexShader, 'clipping_planes_vertex', /* glsl */ `
      vWvLocal = transformed; vWvFace = normal; vWvSeed = 0.0;
      #ifdef USE_INSTANCING
        vWvLocal *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vWvSeed = aSeed > 0.0 ? aSeed : fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23))) * 4375.5);
      #endif
      vWvEye = transpose(mat3(viewMatrix)) * mvPosition.xyz;
      #include <clipping_planes_vertex>`);
    let f = shader.fragmentShader;
    for (const c of ['lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'aomap_fragment']) f = swap(f, c, '');
    f = swap(f, 'common', `#include <common>\n${varyings}\nuniform float uTime, uWvShare, uWvGlow; uniform vec3 uWvA, uWvB;\n${common}\n${haze}`);
    shader.fragmentShader = swap(f, 'opaque_fragment', /* glsl */ `
      float wvMiles = length(vWvEye);
      vec3 wvFace = abs(vWvFace);
      vec2 wvQ = wvFace.y > 0.6 * length(vWvFace) ? vWvLocal.xz : wvFace.x > wvFace.z ? vWvLocal.zy : vWvLocal.xy;
      // Layers grow things with height, each its own way: measure the local unit in miles on screen.
      float wvUnit = length(fwidth(vWvEye)) / max(length(fwidth(vWvLocal)), 1e-12);
      float wvLd = log2(max(wvMiles * 0.0065 / wvUnit, 1e-9)), wvL0 = floor(wvLd), wvS = exp2(wvL0);
      vec2 wvId, wvFar;
      float wvLight = mix(wvCloth(wvQ / wvS, wvId), wvCloth(wvQ / (wvS * 2.0), wvFar), smoothstep(0.3, 1.0, wvLd - wvL0));
      gWvDye = wvHash(mod(wvId, 512.0) + 3.0);
      wvLight *= 0.93 + 0.14 * gWvDye;
      vec2 wvW = fwidth(wvQ) / wvS;
      wvLight = gWvThread = mix(0.86, wvLight, 1.0 - smoothstep(0.45, 1.1, max(wvW.x, wvW.y)));
      vec3 wvN = inverseTransformDirection(normal, viewMatrix);
      vec3 wvC = pow(mix(uWvA, uWvB, step(1.0 - uWvShare, vWvSeed)) * diffuseColor.rgb, vec3(0.4545));
      wvC = mix(wvLit(wvC, max(dot(wvN, uWvSun), 0.0)), wvC * 1.15, uWvGlow) * wvLight * 1.05;
      outgoingLight = styleHaze(wvLin(wvC), wvMiles, vWvEye / wvMiles);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'woven';
  materials.set(key, m);
  return m;
}
