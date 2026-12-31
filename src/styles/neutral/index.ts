// Plain stand-in pack: lit colour, soft haze, no texture. Real packs replace it.
import { Color, MeshLambertMaterial, Vector3, type Material } from 'three';
import { Biome, type Role, type StylePack } from '../../contracts';

const biomeColor: Record<Biome, string> = {
  [Biome.Ocean]: '#3f6078', [Biome.Shallows]: '#5f8b9c', [Biome.Lake]: '#5a8799', [Biome.Beach]: '#cfc4a4',
  [Biome.Farmland]: '#b5b377', [Biome.Grassland]: '#93a56d', [Biome.Forest]: '#5c7a4e', [Biome.Conifer]: '#4a6750',
  [Biome.Jungle]: '#4b7a46', [Biome.Swamp]: '#6d7753', [Biome.Hills]: '#9a9c6e', [Biome.Rock]: '#8d8780',
  [Biome.Snow]: '#eef1f3', [Biome.Desert]: '#cdb07c', [Biome.Steppe]: '#b3a873', [Biome.Blight]: '#6b6246',
  [Biome.BlastedLands]: '#54484a', [Biome.Drowned]: '#5f7466', [Biome.City]: '#b3aaa0', [Biome.Ice]: '#dfe9ee',
};
const roleColor: Record<Role, string> = {
  wall: '#cfc6b6', roof: '#96604c', stone: '#9b9790', whitestone: '#eeece6', wood: '#80664b', metal: '#7d848a',
  glow: '#ffdc9a', trunk: '#66523f', leaf: '#587a4a', road: '#a8977a', sail: '#e6dfcf', blighted: '#5b5340',
};
const sun: StylePack['sun'] = { dir: [-0.5, 0.65, -0.55], color: '#fff4e2', intensity: 2.4, ambient: '#a9bccb' };
const materials = new Map<string, Material>();

const neutral: StylePack = {
  id: 'neutral', name: 'Neutral', biomeColor, sun,
  uniforms: {
    uSunDir: { value: new Vector3(...sun.dir).normalize() },
    uHazeColor: { value: new Color('#c3d2dc') },
    uSkyColor: { value: new Color('#6f9abf') },
    uHazeMiles: { value: 200 },
  },
  glsl: {
    common: 'uniform vec3 uSunDir, uHazeColor, uSkyColor; uniform float uHazeMiles;',
    terrain: /* glsl */ `vec4 styleTerrain(Surface s) {
      vec3 c = mix(s.baseColor, s.baseColor * 0.75, s.trees);
      return vec4(c * (0.4 + 0.75 * max(dot(s.normal, uSunDir), 0.0)), 1.0);
    }`,
    water: /* glsl */ `vec4 styleWater(Surface s, float depthFt, float flow) {
      return vec4(s.baseColor * mix(1.15, 0.85, clamp(depthFt / 3000.0, 0.0, 1.0)), 1.0);
    }`,
    sky: 'vec3 styleSky(vec3 dir) { return mix(uHazeColor, uSkyColor, smoothstep(0.0, 0.5, dir.y)); }',
    haze: 'vec3 styleHaze(vec3 color, float miles, vec3 dir) { return mix(uHazeColor, color, exp(-miles / uHazeMiles)); }',
  },
  material(role, opts = {}) {
    const key = `${role}|${opts.tint ?? ''}`;
    let m = materials.get(key);
    if (!m) materials.set(key, (m = new MeshLambertMaterial({ color: opts.tint ?? roleColor[role] })));
    return m;
  },
  roads: { color: roleColor.road, minPixels: 1.5 },
  css: {
    '--ui-bg': '#f4f3ef', '--ui-text': '#23282c', '--ui-muted': '#5d666d', '--ui-accent': '#2d6487',
    '--ui-border': '#cdd0d0', '--ui-font': 'system-ui, sans-serif', '--label-text': '#1c2125', '--label-halo': '#ffffff',
  },
  labelFont: { family: 'system-ui, sans-serif' },
  update(f) { neutral.uniforms.uHazeMiles.value = 250 + f.altitudeMiles * 6; },
};
export default neutral;
