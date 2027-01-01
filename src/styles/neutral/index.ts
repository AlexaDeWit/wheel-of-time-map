// Plain stand-in pack: lit colour, soft haze, no texture. Real packs replace it.
import { Color, Vector3, type Material } from 'three/webgpu';
import { clamp, dot, exp, length, max, mix, renderGroup, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import { Biome, type Role, type Shade, type StylePack } from '../../contracts';
import { solidMaterial, type F, type V3 } from '../../core/shader';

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

const flat = (hex: string): V3 => { const c = new Color(hex); return vec3(c.r, c.g, c.b); };
const toSun = (() => { const d = new Vector3(...sun.dir).normalize(); return vec3(d.x, d.y, d.z); })();
const uHazeMiles = uniform(200).setGroup(renderGroup);
const lit = (n: V3): F => max(dot(n, toSun), 0).mul(0.75).add(0.4);

/** The pack's shading with its own haze and sky colours. */
export function shades(hazeColor: string, skyColor: string): Shade {
  return {
    terrain: (s) => vec4(mix(s.baseColor, s.baseColor.mul(0.75), s.trees).mul(lit(s.normal)), 1),
    water: (s, depthFt) => vec4(s.baseColor.mul(mix(1.15, 0.85, clamp(depthFt.div(3000), 0, 1))), 1),
    sky: (dir) => mix(flat(hazeColor), flat(skyColor), smoothstep(0, 0.5, dir.y)),
    haze: (color, miles) => mix(flat(hazeColor), color, exp(miles.negate().div(uHazeMiles))),
  };
}
const shade = shades('#c3d2dc', '#6f9abf');

const neutral: StylePack = {
  id: 'neutral', name: 'Neutral', biomeColor, sun, uniforms: { uHazeMiles }, shade,
  material(role, { tint, place } = {}) {
    const key = `${role}|${tint ?? ''}`, known = place ? undefined : materials.get(key);
    if (known) return known;
    const color = flat(tint ?? roleColor[role]);
    const m = solidMaterial((p) => shade.haze(color.mul(p.tint).mul(lit(p.normal)), length(p.eye), p.eye), { place });
    if (!place) materials.set(key, m);
    return m;
  },
  roads: { color: roleColor.road, minPixels: 1.5 },
  css: {
    '--ui-bg': '#f4f3ef', '--ui-text': '#23282c', '--ui-muted': '#5d666d', '--ui-accent': '#2d6487',
    '--ui-border': '#cdd0d0', '--ui-font': 'system-ui, sans-serif', '--label-text': '#1c2125', '--label-halo': '#ffffff',
  },
  labelFont: { family: 'system-ui, sans-serif' },
  update(f) { uHazeMiles.value = 250 + f.altitudeMiles * 6; },
};
export default neutral;
