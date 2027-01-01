import { DoubleSide, FrontSide, ShaderMaterial, Vector2, type IUniform, type Material } from 'three';
import { SURFACE_GLSL, type StylePack } from '../contracts';

/** Set once a frame by the app and shared by reference with every shader. */
export const sceneUniforms = {
  uExaggeration: { value: 2 },
  uPropScale: { value: 1 },
  uTime: { value: 0 },
  /** Scene origin in miles, wrapped to 1024. For patterns only. */
  uOrigin: { value: new Vector2() },
};

const HEADER = /* glsl */ `
uniform float uExaggeration, uPropScale, uTime;
uniform vec2 uOrigin;
/** The place last asked for, in miles from uOrigin, which is whole miles. Together they are far sharper than Surface.world. */
vec2 worldPart = vec2(-1e9);
/** Scene position to Surface.world. */
vec2 worldAt(vec3 scenePos) { worldPart = vec2(scenePos.x, -scenePos.z); return mod(uOrigin + worldPart, 1024.0); }
`;

export interface StyledShader {
  style: StylePack;
  /** Which style chunks the shader calls, besides `common` and `haze`. */
  chunks: ('terrain' | 'water' | 'sky')[];
  /** Has worldAt() and the scene uniforms. */
  vertex: string;
  /** Fills Surface, calls the chunks and writes linear colour to gl_FragColor.
   *  Tone mapping and colour space are added after main's body. */
  fragment: { head: string; main: string };
  uniforms?: Record<string, IUniform>;
  transparent?: boolean; depthWrite?: boolean; depthTest?: boolean; doubleSided?: boolean;
}

/** Joins a layer's shader with the style pack's chunks. To restyle, build a new one and dispose the old. */
export function styledMaterial(o: StyledShader): ShaderMaterial {
  const { glsl, uniforms } = o.style;
  return new ShaderMaterial({
    uniforms: { ...sceneUniforms, ...uniforms, ...o.uniforms },
    vertexShader: HEADER + o.vertex,
    fragmentShader: [
      HEADER, SURFACE_GLSL, glsl.common, glsl.haze, ...o.chunks.map((c) => glsl[c]), o.fragment.head,
      `void main() {\n${o.fragment.main}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    ].join('\n'),
    transparent: o.transparent ?? false,
    depthWrite: o.depthWrite ?? true,
    depthTest: o.depthTest ?? true,
    side: o.doubleSided ? DoubleSide : FrontSide,
  });
}

const seatedCopies = new WeakMap<Material, Material>();

/** A copy of a pack's instanced material that applies exaggeration and prop scale on the GPU, so
 *  instance matrices are written once. Each matrix holds: position in miles from the mesh's anchor with
 *  y = elevFt / 6000, plus the object's own turn and size in miles. Put the mesh at its anchor with
 *  Anchors at elevation 0. The pack's shader must keep three's <project_vertex> chunk. */
export function seated(material: Material): Material {
  const known = seatedCopies.get(material);
  if (known) return known;
  const copy = material.clone();
  copy.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, { uExaggeration: sceneUniforms.uExaggeration, uPropScale: sceneUniforms.uPropScale });
    shader.vertexShader = `uniform float uExaggeration, uPropScale;\n${shader.vertexShader}`.replace('#include <project_vertex>', /* glsl */ `
      vec3 seat = instanceMatrix[3].xyz * vec3(1.0, uExaggeration, 1.0);
      vec4 mvPosition = modelViewMatrix * vec4(seat + mat3(instanceMatrix) * transformed * uPropScale, 1.0);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  copy.customProgramCacheKey = () => `seated|${material.customProgramCacheKey()}`;
  seatedCopies.set(material, copy);
  return copy;
}
