// Woven: the land as a tapestry, a nod to the Pattern, with the Wheel in the sky. Alexandra's pick.
import { Color, type Material } from 'three/webgpu';
import type { Biome, Role, StylePack } from '../../contracts';
import { solidMaterial } from '../../core/shader';
import fontUrl from './almendra.woff2?url';
import { banners, blight, crops, ground, herbs, roles, stock, trees } from './palette';
import { cavern } from './cavern';
import { pit } from './pit';
import { crystal, lightFrom, shades, solid, uniforms } from './shade';
import { sun } from './sun';
import { weather, winter } from './winter';

const materials = new Map<string, Material>();
function material(role: Role, { tint, place, snowy }: NonNullable<Parameters<StylePack['material']>[1]> = {}): Material {
  const key = `${role}|${tint ?? ''}|${snowy ?? ''}`, known = place ? undefined : materials.get(key);
  if (known) return known;
  const { dyes, share } = roles[role], first = new Color(tint ?? dyes[0]), second = tint ? first.clone().multiplyScalar(0.84) : new Color(dyes[1]);
  const m = solidMaterial(role === 'crystal' ? crystal(first) : solid(first, second, share, role === 'glow', snowy), { place, doubleSided: role === 'sail' });
  if (!place) materials.set(key, m);
  return m;
}

const woven: StylePack = {
  id: 'woven', name: 'Woven', sun, uniforms, shade: { ...shades, pit, cavern }, material,
  biomeColor: Object.fromEntries(Object.entries(ground).map(([b, d]) =>
    [b, `#${new Color(d[0]).lerp(new Color(d[1]), 0.4).getHexString()}`])) as Record<Biome, string>,
  trees, crops, herbs, stock, winter, weather, blight, dyes: banners,
  roads: { color: roles.road.dyes[0] },
  css: {
    '--ui-bg': '#26101e', '--ui-text': '#f7e6c6', '--ui-muted': '#cdb194', '--ui-accent': '#e6b354', '--ui-border': '#6b4550',
    '--ui-font': 'system-ui, sans-serif', '--label-text': '#fbeccd', '--label-halo': '#260e1c',
    '--label-water': '#cfe3e0', '--label-region': '#f0c878',
  },
  labelFont: { family: '"Almendra", serif', url: fontUrl },
  update({ altitudeMiles: a }) {
    lightFrom(uniforms.uWheelDir.value);
    uniforms.uWvHazeMiles.value = 110 + a * 14;
    uniforms.uWvHeight.value = Math.min(1, Math.max(0, Math.log10(Math.max(a, 1) / 20) / 2));
  },
};
export default woven;
