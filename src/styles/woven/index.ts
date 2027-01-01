// Woven: the land as a tapestry, a nod to the Pattern, with the Wheel in the sky. Alexandra's pick.
import { Color, Vector3, type IUniform } from 'three';
import { Biome, type StylePack } from '../../contracts';
import * as glsl from './glsl';
import fontUrl from './almendra.woff2?url';
import { clothMaterial } from './material';
import { ground, roles, sky, thread } from './palette';

/** A dye as it looks on screen, which is how the shaders mix. */
const dye = (hex: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const dyes = (list: readonly string[]) => ({ value: list.map(dye) });
const biomes = Object.values(ground);

const sun: StylePack['sun'] = { dir: [0.78, 0.52, 0.22], color: '#fff0d6', intensity: 2.2, ambient: '#8f7fa6' };

const uniforms: Record<string, IUniform> = {
  uWvSun: { value: new Vector3(...sun.dir).normalize() },
  uWvLight: dyes(biomes.map((d) => d[0])), uWvDark: dyes(biomes.map((d) => d[1])),
  uWvSky: dyes(sky), uWvPlum: dyes(thread.plum), uWvQuilt: dyes(thread.quilt), uWvSmoke: dyes(thread.smoke),
  uWvGold: { value: dye(thread.gold) }, uWvLinen: { value: dye(thread.linen) }, uWvHaze: { value: dye(thread.haze) },
  uWvShade: { value: dye(thread.shade) }, uWvFoam: { value: dye(thread.foam) }, uWvStar: { value: dye(thread.star) },
  uWvEmber: { value: dye(thread.ember) },
  /** Towards the Wheel. The sky layer hangs it over Dragonmount. */
  uWheelDir: { value: new Vector3(-0.62, 0.34, 0.7).normalize() },
  uWvHazeMiles: { value: 160 },
  /** 0 near the ground, 1 above the whole world. */
  uWvHeight: { value: 0 },
};

const woven: StylePack = {
  id: 'woven', name: 'Woven', sun, uniforms,
  glsl: { common: glsl.common, terrain: glsl.terrain, water: glsl.water, sky: glsl.sky, haze: glsl.haze, smoke: glsl.smoke, cloud: glsl.cloud },
  material: (role, opts = {}) => clothMaterial(role, opts.tint, uniforms),
  biomeColor: Object.fromEntries(Object.entries(ground).map(([b, d]) =>
    [b, `#${new Color(d[0]).lerp(new Color(d[1]), 0.4).getHexString()}`])) as Record<Biome, string>,
  roads: { color: roles.road.dyes[0], minPixels: 2 },
  css: {
    '--ui-bg': '#26101e', '--ui-text': '#f7e6c6', '--ui-muted': '#cdb194', '--ui-accent': '#e6b354', '--ui-border': '#6b4550',
    '--ui-font': 'system-ui, sans-serif', '--label-text': '#fbeccd', '--label-halo': '#260e1c',
    '--label-water': '#cfe3e0', '--label-region': '#f0c878',
  },
  labelFont: { family: '"Almendra", serif', url: fontUrl },
  update({ altitudeMiles: a }) {
    uniforms.uWvHazeMiles.value = 110 + a * 14;
    uniforms.uWvHeight.value = Math.min(1, Math.max(0, Math.log10(Math.max(a, 1) / 20) / 2));
  },
};
export default woven;
