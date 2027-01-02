import { DepthTexture, FloatType, HalfFloatType, NodeMaterial, QuadMesh, RenderTarget, Vector2, type PerspectiveCamera, type Scene, type WebGPURenderer } from 'three/webgpu';
import { sRGBTransferEOTF, texture, uv, vec4 } from 'three/tsl';
import type { Quality, StylePack } from '../contracts';
import { styledMaterial, type V3 } from './shader';

/** Draws the scene, through the style's full-screen pass when it has one and the device can afford it. */
export class Post {
  private target?: RenderTarget;
  private readonly quad = new QuadMesh(undefined as unknown as NodeMaterial);
  private readonly size = new Vector2();
  private active = false;

  constructor(private readonly renderer: WebGPURenderer) {}

  restyle({ shade }: StylePack) {
    if (this.active) (this.quad.material as NodeMaterial).dispose();
    this.active = !!shade.post;
    if (!shade.post) return;
    const { texture: picture, depthTexture } = (this.target ??= new RenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1, FloatType), samples: 4 }));
    const m = styledMaterial({
      clip: vec4(0), depthTest: false, depthWrite: false, // the clip position is QuadMesh's own, below
      color: () => vec4(shade.post!(uv(), (at) => sRGBTransferEOTF(texture(picture, at).rgb) as V3, (at) => texture(depthTexture!, at).r.oneMinus()), 1),
    });
    m.vertexNode = null;
    this.quad.material = m;
  }

  render(scene: Scene, camera: PerspectiveCamera, quality: Quality) {
    const r = this.renderer;
    if (!this.active || !quality.post) { r.render(scene, camera); return; }
    r.getDrawingBufferSize(this.size);
    const target = this.target!;
    if (target.width !== this.size.x || target.height !== this.size.y) target.setSize(this.size.x, this.size.y);
    r.setRenderTarget(target);
    r.render(scene, camera);
    r.setRenderTarget(null);
    this.quad.render(r);
  }
}
