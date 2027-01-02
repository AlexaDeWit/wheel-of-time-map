// Trees on the graphics card: their shapes, their colours, and how the detail of one level eases out of the one before.
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three/webgpu';
import { attribute, clamp, cos, float, floor, mix, mod, select, sin, smoothstep, uniformArray, vec3, int } from 'three/tsl';
import type { StylePack } from '../contracts';
import { sceneUniforms, type F, type V3, type V4 } from '../core/shader';
import { CORNER, cutPlain, cutTree, DYES, LEVEL, SPECIES, type Species } from './species';
import { STOCK } from '../farmland/stock';
import { cutHerb, HERBS, type Herb } from './herbs';
import { TAU, type Level, type Packed } from './sheets';

/** Of each species the leaves, the leaves of some of its trees, and the bark. Then the same of herbs: blades, the blades of some, and flowers or stalks. Last of what stands in fields. */
const dyes = Array.from({ length: (SPECIES.length + HERBS.length + STOCK.length) * 3 }, () => new Vector3()), uDyes = uniformArray(dyes, 'vec3'), made = new Color();
/** Takes the colours of trees from a style. */
export function dyeTrees(style: StylePack) { [...SPECIES.map((s) => style.trees[s]), ...HERBS.map((h) => style.herbs[h]), ...STOCK.map((k) => style.stock[k])].forEach((own, i) => own.forEach((hex, k) => { made.set(hex); dyes[i * 3 + k].set(made.r, made.g, made.b); })); }

export function geometry({ at, out, tone, from, dye }: Packed): BufferGeometry {
  return new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('normal', new BufferAttribute(out, 3))
    .setAttribute('aBand', new BufferAttribute(tone, 1)).setAttribute('aFrom', new BufferAttribute(from, 4)).setAttribute('aDye', new BufferAttribute(dye, 1));
}
/** A species at one level, one unit wide and tall. */
export const treeShape = (s: Species, level: Level, lush = 1): BufferGeometry => geometry(cutTree(s, level, lush));
/** The share of its leaves that a tree has near by. */
export const LUSH = { low: 0.5, mid: 0.75, high: 1 } as const;
const cut = new Map<string, Packed>();
/** A species near by, in the middle distance, from afar and in outline. Cut once for all who plant it, as the first takes up to a tenth of a second. */
export function shapesOf(s: Species, lush: number): BufferGeometry[] {
  const once = (name: string, make: () => Packed) => { let p = cut.get(name); if (!p) cut.set(name, (p = make())); return geometry(p); };
  return [once(`${s}/${lush}`, () => cutTree(s, 2, lush)), once(`${s}/1`, () => cutTree(s, 1)), once(`${s}/0`, () => cutTree(s, 0)), once(`${s}/plain`, () => cutPlain(s))];
}
/** A herb near by, in the middle distance and from afar. */
export const herbShapes = (h: Herb, lush: number): BufferGeometry[] => ([2, 1, 0] as const).map((l) => geometry(cutHerb(h, l, lush)));
/** Which of those to draw. `reach` holds how near a tree has its leaves, its boughs, and more than an outline. Each tree
 *  changes at its own distance, so that no line shows. */
export const shapeAt = (away: F, reach: V3, seed: F) => select(away.greaterThan(reach.z.mul(float(0.85).add(seed.mul(0.3)))), int(3), int(2).sub(levelAt(away, reach.y, reach.x, seed) as any));
/** Whose corner of a clump this is, 1 to 4, or 0. */
export const cornerOf = (): F => floor(attribute<'float'>('aDye', 'float').div(CORNER));

/** A tree begins to show its boughs, and then its leaves, this many of its `reach` from the eye, and is whole at half that. */
export const WHOLE = 0.55;
/** What distance has made of a tree's shape at this vertex. `away` and the two distances are in the same unit.
 *  Each tree has its own `seed`, 0 to 1, so that a wood does not change along a line. */
export function grownTree(p: V3, away: F, boughs: F, leaves: F, seed: F): { at: V3; tint: V3 } {
  const from = attribute<'vec4'>('aFrom', 'vec4') as V4, band = attribute<'float'>('aBand', 'float') as F, dye = mod(attribute<'float'>('aDye', 'float'), CORNER).toVar() as F;
  const level = floor(dye.div(LEVEL)).toVar() as F, kind = dye.sub(level.mul(LEVEL)).toVar() as F, bark = mod(kind, DYES), which = floor(kind.div(DYES)).mul(3);
  const reach = select(level.greaterThan(1.5), leaves, boughs).mul(spread(seed)) as F;
  const much = select(level.lessThan(0.5), 1, float(1).sub(smoothstep(WHOLE, 1, away.div(reach)))).toVar() as F;
  const at = mix(from.xyz, p, much).toVar() as V3;
  const colour = (k: F | number) => uDyes.element(int(which.add(k))) as unknown as V3;
  return { at, tint: select(bark.greaterThan(0.5), colour(2), select(seed.greaterThan(0.62), colour(1), colour(0))).mul(mix(from.w, band, much)) as V3 };
}
/** How far its own change is from the usual distance. The card's choice of level must use the same. */
export const spread = (seed: F): F => float(1).sub(seed.mul(0.25));
/** The level to draw: 2 near, 1 farther, or 0. */
export const levelAt = (away: F, boughs: F, leaves: F, seed: F) => { const d = away.div(spread(seed)); return select(d.lessThan(leaves), int(2), select(d.lessThan(boughs), int(1), int(0))); };
/** What the trees of the Blight do by themselves, as shares of their height: they tremble, and now and then one whips back and
 *  forth, bends to the ground and springs back (EotW 49). Each by its own clock. `much`: 1 for a tree that does, 0 for others. */
export const writhe = (at: V3, seed: F, much: F): V3 => {
  const t = sceneUniforms.uTime, up = clamp(at.y, 0, 1).toVar(), high = up.mul(up), shake = t.mul(11).add(seed.mul(90));
  const turn = t.div(seed.mul(34).add(26)).add(seed.mul(17)).toVar(), part = turn.sub(floor(turn)).mul(seed.mul(34).add(26)).div(3.4).toVar(); // one lash of 3.4 seconds every half minute or minute
  const swing = smoothstep(0, 0.25, part).mul(float(1).sub(smoothstep(0.62, 1, part))).toVar(), lash = swing.mul(sin(part.mul(TAU * 2.5)).mul(0.14).add(smoothstep(0.35, 0.6, part).mul(0.3))), way = seed.mul(TAU * 7);
  return vec3(cos(way).mul(lash).add(sin(shake.add(at.z.mul(20))).mul(0.0035)), swing.mul(smoothstep(0.35, 0.6, part)).mul(-0.16), sin(way).mul(lash).add(cos(shake.mul(0.83).add(at.x.mul(20))).mul(0.0035))).mul(high).mul(much) as V3;
};
/** A breath of wind, as a share of the tree's height. Tops move, feet don't, and nothing far off does. */
export const wind = (at: V3, seed: F, near: F): V3 => {
  const t = sceneUniforms.uTime.add(seed.mul(60)), up = clamp(at.y, 0, 1);
  return vec3(sin(t.mul(0.9).add(at.x.mul(3))).mul(0.006), sin(t.mul(1.7).add(at.x.mul(9)).add(at.z.mul(7))).mul(0.0022), cos(t.mul(0.7).add(at.z.mul(3))).mul(0.005)).mul(up.mul(up)).mul(near) as V3;
};
