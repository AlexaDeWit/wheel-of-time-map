import {
  DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, Vector2, WebGLRenderTarget,
  type PerspectiveCamera, type WebGLRenderer,
} from 'three';
import type { Quality, StylePack } from '../contracts';
import { styledMaterial } from './shader';

/** Draws the scene, through the style's full-screen pass when it has one and the device can afford it. */
export class Post {
  private readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1), samples: 4 });
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new Mesh(new PlaneGeometry(2, 2));
  private readonly size = new Vector2();
  private readonly nearFar = { value: new Vector2() };
  private active = false;

  constructor(private readonly renderer: WebGLRenderer) {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  restyle(style: StylePack) {
    if (this.active) (this.quad.material as { dispose(): void }).dispose();
    this.active = !!style.glsl.post;
    if (!style.glsl.post) return;
    this.quad.material = styledMaterial({
      style, chunks: [], depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.target.texture }, tDepth: { value: this.target.depthTexture },
        uResolution: { value: this.size }, uNearFar: this.nearFar,
      },
      vertex: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragment: {
        head: `varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform vec2 uResolution, uNearFar;\n${style.glsl.post}`,
        main: 'gl_FragColor = stylePost(vUv);',
      },
    });
  }

  render(scene: Scene, camera: PerspectiveCamera, quality: Quality) {
    const r = this.renderer;
    if (!this.active || !quality.post) { r.render(scene, camera); return; }
    r.getDrawingBufferSize(this.size);
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y);
    this.nearFar.value.set(camera.near, camera.far);
    r.setRenderTarget(this.target);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
  }
}
