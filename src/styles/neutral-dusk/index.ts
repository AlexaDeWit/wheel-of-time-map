// The neutral pack at dusk, with a full-screen pass. It exists to test switching styles and post.
import { dot } from 'three/tsl';
import type { StylePack } from '../../contracts';
import neutral, { shades } from '../neutral';

const dusk: StylePack = {
  ...neutral, id: 'neutral-dusk', name: 'Neutral, dusk',
  shade: {
    ...shades('#c79a86', '#4c4f78'),
    post(uv, color) { const d = uv.sub(0.5); return color(uv).mul(dot(d, d).mul(-0.9).add(1)); },
  },
  css: { ...neutral.css, '--ui-bg': '#2b2a36', '--ui-text': '#f1ebe4', '--ui-muted': '#b9b0b4', '--ui-accent': '#eab08f', '--ui-border': '#565265', '--label-text': '#fff6ec', '--label-halo': '#2b2a36' },
  sun: { ...neutral.sun, color: '#ffc49a', intensity: 1.8, ambient: '#8a86a8' },
};
export default dusk;
