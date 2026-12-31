import { DoubleSide, FrontSide, ShaderMaterial, Vector2, type IUniform } from 'three';
import { SURFACE_GLSL, type StylePack } from '../contracts';

/** Set once a frame by the app and shared by reference with every shader. */
export const sceneUniforms = {
  uExaggeration: { value: 2 },
  uPropScale: { value: 1 },
  uTime: { value: 0 },
  /** Scene origin in world miles, wrapped to 1024. */
  uOrigin: { value: new Vector2() },
};

const HEADER = /* glsl */ `
uniform float uExaggeration, uPropScale, uTime;
uniform vec2 uOrigin;
/** Scene position to Surface.world. */
vec2 worldAt(vec3 scenePos) { return mod(uOrigin + vec2(scenePos.x, -scenePos.z), 1024.0); }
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
