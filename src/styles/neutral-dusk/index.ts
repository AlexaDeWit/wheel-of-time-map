// The neutral pack at dusk, with a full-screen pass. It exists to test switching styles and post.
import { Color } from 'three';
import type { StylePack } from '../../contracts';
import neutral from '../neutral';

const dusk: StylePack = {
  ...neutral, id: 'neutral-dusk', name: 'Neutral, dusk',
  uniforms: { ...neutral.uniforms, uHazeColor: { value: new Color('#c79a86') }, uSkyColor: { value: new Color('#4c4f78') } },
  glsl: {
    ...neutral.glsl,
    post: 'vec4 stylePost(vec2 uv) { vec2 d = uv - 0.5; return vec4(texture2D(tColor, uv).rgb * (1.0 - 0.9 * dot(d, d)), 1.0); }',
  },
  css: { ...neutral.css, '--ui-bg': '#2b2a36', '--ui-text': '#f1ebe4', '--ui-muted': '#b9b0b4', '--ui-accent': '#eab08f', '--ui-border': '#565265', '--label-text': '#fff6ec', '--label-halo': '#2b2a36' },
  sun: { ...neutral.sun, color: '#ffc49a', intensity: 1.8, ambient: '#8a86a8' },
};
export default dusk;
