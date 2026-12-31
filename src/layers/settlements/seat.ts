// Puts a style pack's instanced material on the ground with our own placing code. Like seated() in
// core/shader.ts, but a town grows as one thing round its centre when the camera climbs.
import type { IUniform, Material } from 'three';
import { sceneUniforms } from '../../core/shader';

/** `project` replaces three's <project_vertex>. It must define mvPosition and set gl_Position. */
export function placed(material: Material, name: string, uniforms: Record<string, IUniform>, head: string, project: string): Material {
  const copy = material.clone();
  copy.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer);
    Object.assign(shader.uniforms, { uExaggeration: sceneUniforms.uExaggeration }, uniforms);
    shader.vertexShader = `uniform float uExaggeration;\n${head}\n${shader.vertexShader}`.replace('#include <project_vertex>', project);
  };
  copy.customProgramCacheKey = () => `${name}|${material.customProgramCacheKey()}`;
  return copy;
}
