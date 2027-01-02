// Plain stand-in pack: lit colour, soft haze, no texture. Real packs replace it.
import { Color, Vector3, type Material } from 'three/webgpu';
import { clamp, dot, exp, float, length, max, mix, renderGroup, select, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { Grows } from '../../core/ways';
import { Biome, type Role, type Shade, type StylePack } from '../../contracts';
import { solidMaterial, type F, type V3 } from '../../core/shader';

const biomeColor: Record<Biome, string> = {
  [Biome.Ocean]: '#3f6078', [Biome.Shallows]: '#5f8b9c', [Biome.Lake]: '#5a8799', [Biome.Beach]: '#cfc4a4',
  [Biome.Farmland]: '#b5b377', [Biome.Grassland]: '#93a56d', [Biome.Forest]: '#5c7a4e', [Biome.Conifer]: '#4a6750',
  [Biome.Jungle]: '#4b7a46', [Biome.Swamp]: '#6d7753', [Biome.Hills]: '#9a9c6e', [Biome.Rock]: '#8d8780',
  [Biome.Snow]: '#eef1f3', [Biome.Desert]: '#cdb07c', [Biome.Steppe]: '#b3a873', [Biome.Blight]: '#6b6246',
  [Biome.BlastedLands]: '#54484a', [Biome.Drowned]: '#5f7466', [Biome.City]: '#b3aaa0', [Biome.Ice]: '#dfe9ee',
};
const dyes: StylePack['dyes'] = { red: '#b03a35', blue: '#3f67a3', navy: '#2c3f6e', sky: '#7fb0d0', green: '#3c7350', pale: '#b3cc9c', gold: '#dcb04a', white: '#f4efe4', silver: '#cfd6dc', black: '#2a272c' };
const roleColor: Record<Role, string> = {
  wall: '#cfc6b6', roof: '#96604c', stone: '#9b9790', whitestone: '#eeece6', wood: '#80664b', metal: '#7d848a',
  glow: '#ffdc9a', trunk: '#66523f', leaf: '#587a4a', road: '#a8977a', sail: '#e6dfcf', blighted: '#5b5340', crystal: '#d3e4ea',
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
    terrain: (s) => {
      const land = mix(s.baseColor, s.baseColor.mul(0.75), s.trees), ways = s.ways?.(vec2(0), float(0)), lie = ways?.lie;
      const c = lie ? land.mul(float(1).sub(dot(lie, vec4(1))).sub(ways!.wet).sub(ways!.stone.x).sub(ways!.garden.x)).add(flat(biomeColor[Biome.Grassland]).mul(ways!.garden.z.mul(0.2).add(0.8).mul(select(ways!.garden.y.greaterThan(Grows.Bare + 0.5), 0.4, 1))).mul(ways!.garden.x)).add(flat(biomeColor[Biome.Shallows]).mul(ways!.wet)).add(flat(biomeColor[Biome.Grassland]).mul(lie.x)).add(flat(biomeColor[Biome.City]).mul(lie.y)).add(flat(roleColor.road).mul(lie.z)).add(flat(roleColor.road).mul(1.08).mul(lie.w)).add(flat(biomeColor[Biome.Ice]).mul(ways!.stone.y)) : land;
      return vec4(c.mul(lit(s.normal)), 1);
    },
    water: (s, depthFt) => vec4(s.baseColor.mul(mix(1.15, 0.85, clamp(depthFt.div(3000), 0, 1))), 1),
    sky: (dir) => mix(flat(hazeColor), flat(skyColor), smoothstep(0, 0.5, dir.y)),
    haze: (color, miles) => mix(flat(hazeColor), color, exp(miles.negate().div(uHazeMiles))),
  };
}
const shade = shades('#c3d2dc', '#6f9abf');

const neutral: StylePack = {
  id: 'neutral', name: 'Neutral', biomeColor, dyes, sun, uniforms: { uHazeMiles }, shade,
  material(role, { tint, place } = {}) {
    const key = `${role}|${tint ?? ''}`, known = place ? undefined : materials.get(key);
    if (known) return known;
    const color = flat(tint ?? roleColor[role]);
    const m = solidMaterial((p) => shade.haze(color.mul(p.tint).mul(p.indoors ? (role === 'glow' ? float(1) : p.indoors.x.add(p.indoors.y)) : lit(p.normal)), length(p.eye), p.eye), { place });
    if (!place) materials.set(key, m);
    return m;
  },
  blight: { blade: '#7f7c4c', sawleaf: '#74583c', leaf: '#686b3e', yellow: '#a9973f', black: '#2c262b', bloom: '#cfc7ab', heart: '#8e4a4c', vine: '#54433e', light: '#a9d16a', blue: '#a9c4de', red: '#cf8272', stone: '#8a8486', gleam: '#4f8d80' },
  trees: {
    oak: ['#587a4a', '#67814a', '#66523f'], leatherleaf: ['#456a48', '#4d7049', '#705643'], pine: ['#4f7055', '#5d7a52', '#80604a'], fir: ['#456352', '#4c6a58', '#5c4a3c'],
    ash: ['#6c8a52', '#7d9355', '#82725f'], paperbark: ['#8c9a5c', '#9ba05f', '#e8e2d4'], sourgum: ['#667f4c', '#8e7a4c', '#5f4a3d'], willow: ['#8a9a62', '#7c9060', '#6a5644'],
    olive: ['#869070', '#788468', '#76685a'], cypress: ['#5f7d5e', '#6b805a', '#7d6858'], fruit: ['#6a8a50', '#7c9452', '#6a5241'], jungle: ['#467a48', '#587f46', '#8c7c68'],
    scrub: ['#8d8b60', '#9a9066', '#66523f'], blighted: ['#857b46', '#736a44', '#4a3d33'], clawing: ['#7c3f42', '#685e40', '#40352f'], 'ancient-oak': ['#4d6e3c', '#4d6e3c', '#66523f'],
  },
  crops: {
    wheat: ['#d3b56c', '#c4a65f'], barley: ['#cfbf80', '#bcae72'], oats: ['#cabf8a', '#b6ab79'], fallow: ['#9b7a60', '#8a6c55'], roots: ['#71935b', '#61824e'], hay: ['#a3ab66', '#929b5a'], pasture: ['#8ea262', '#809457'],
    tabac: ['#64854f', '#557544'], orchard: ['#869758', '#76884e'], olives: ['#a8a374', '#949065'], vines: ['#96805f', '#74895a'], peppers: ['#a8644e', '#6f875a'], flax: ['#8496ad', '#7f9672'],
  },
  herbs: {
    grass: ['#7d8c50', '#6c7c48', '#b09a5c'], tallgrass: ['#9c9356', '#ab9a5a', '#c4b070'], flowers: ['#788a50', '#6e8048', '#ece2c4'], fern: ['#567f50', '#6a8a50', '#5a4c3a'],
    bramble: ['#46664a', '#587048', '#5e4044'], bush: ['#567a4a', '#74804a', '#5f4a3d'], reeds: ['#8a9058', '#9a9058', '#74583e'], leaves: ['#685a42', '#5a6044', '#7e5c40'],
    corn: ['#c8ab68', '#bba56e', '#dcc07c'], tabac: ['#64854f', '#557544', '#d4b0ac'], greens: ['#71935b', '#61824e', '#a5b072'],
    peppers: ['#64825a', '#748c58', '#b25a48'], vine: ['#6a8550', '#7e8c56', '#685040'], flax: ['#84966a', '#788e68', '#8c9fc0'],
  },
  stock: {
    hedge: ['#567048', '#657a4a', '#5f4a3d'], wall: ['#9c978c', '#a69e8e', '#74706a'], rail: ['#8a7052', '#7c6248', '#625040'], haycock: ['#c8ab68', '#b89e62', '#9c8250'],
  },
  roads: { color: roleColor.road },
  css: {
    '--ui-bg': '#f4f3ef', '--ui-text': '#23282c', '--ui-muted': '#5d666d', '--ui-accent': '#2d6487',
    '--ui-border': '#cdd0d0', '--ui-font': 'system-ui, sans-serif', '--label-text': '#1c2125', '--label-halo': '#ffffff',
  },
  labelFont: { family: 'system-ui, sans-serif' },
  update(f) { uHazeMiles.value = 250 + f.altitudeMiles * 6; },
};
export default neutral;
