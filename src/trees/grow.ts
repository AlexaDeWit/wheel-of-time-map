// Trees on the graphics card: their shapes, their colours, and how the detail of one level eases out of the one before.
import { BufferAttribute, BufferGeometry, Color, Vector3, Vector4 } from 'three/webgpu';
import { attribute, clamp, cos, dot, float, floor, fract, length, max, mix, mod, select, sin, smoothstep, uniform, uniformArray, vec3, vertexIndex, int } from 'three/tsl';
import type { StylePack } from '../contracts';
import { cappedAt, uHere, uHereToo } from '../core/season';
import { sceneUniforms, type F, type V3, type V4 } from '../core/shader';
import { CORNER, cutPlain, cutTree, DYES, LEVEL, SPECIES, type Species } from './species';
import { STOCK } from '../farmland/stock';
import { cutHerb, HERBS, type Herb } from './herbs';
import { LEAF, TAU, type Level, type Packed } from './sheets';

/** All that wears dyes, in this order on the graphics card. */
const GROWN = [...SPECIES, ...HERBS, ...STOCK] as const, ALL = GROWN.length * 3;
/** What a late winter does beside its dyes: 1 these drop their leaves, 2 these aren't sown yet. Oaks are bare too in the winter of the
 *  opening: the woods north of the Taren are bare but for pine, fir, leatherleaf, spicewood and laurel (EotW 13), though later
 *  books count oak among the evergreens (TPoD 23). */
const WEARS: Partial<Record<(typeof GROWN)[number], 1 | 2>> = { oak: 1, 'ancient-oak': 1, ash: 1, paperbark: 1, sourgum: 1, willow: 1, fruit: 1, corn: 2, tabac: 2, greens: 2, peppers: 2, flax: 2 };
/** Of each species the leaves, the leaves of some of its trees, and the bark. Then the same of herbs: blades, the blades of some, and flowers or stalks. Then of what
 *  stands in fields. After them all of it again as winter has it. The fourth number is from WEARS. */
const dyes = Array.from({ length: ALL * 2 }, (_, i) => new Vector4(0, 0, 0, WEARS[GROWN[Math.floor(i / 3) % GROWN.length]] ?? 0)), uDyes = uniformArray(dyes, 'vec4'), made = new Color();
/** What the weather dyes them: snow, two dyes of autumn leaves, and evergreens that a drought has scorched. */
const WORN = ['snow', 'gold', 'rust', 'sere'] as const, [uSnow, uGold, uRust, uSere] = WORN.map(() => uniform(new Vector3())), /** 0 for a style that has none. */ uWorn = uniform(0);
/** Takes the colours of trees from a style. */
export function dyeTrees(style: StylePack) {
  const own = { ...style.trees, ...style.herbs, ...style.stock }, cold = { ...own, ...style.winter };
  const worn = style.weather;
  uWorn.value = worn ? 1 : 0;
  if (worn) WORN.forEach((k, i) => { made.set(worn[k]); [uSnow, uGold, uRust, uSere][i].value.set(made.r, made.g, made.b); });
  [own, cold].forEach((set, w) => GROWN.forEach((name, i) => set[name].forEach((hex, k) => { made.set(hex); const d = dyes[w * ALL + i * 3 + k]; d.set(made.r, made.g, made.b, d.w); })));
}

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
/** What distance has made of a tree's shape at this vertex. `footFt` is the height of the ground it stands on, if that may be a mountain. `away` and the two distances are in the same unit.
 *  The weather does nothing to one that is `spared`. Each tree has its own `seed`, 0 to 1, so that a wood does not change along a line. */
export function grownTree(p: V3, away: F, boughs: F, leaves: F, seed: F, footFt?: F, spared: F = float(0) as F): { at: V3; tint: V3 } {
  const from = attribute<'vec4'>('aFrom', 'vec4') as V4, band = attribute<'float'>('aBand', 'float') as F, dye = mod(attribute<'float'>('aDye', 'float'), CORNER).toVar() as F;
  const level = floor(dye.div(LEVEL)).toVar() as F, kind = dye.sub(level.mul(LEVEL)).toVar() as F, bark = mod(kind, DYES), which = floor(kind.div(DYES)).mul(3);
  const reach = select(level.greaterThan(1.5), leaves, boughs).mul(spread(seed)) as F;
  const much = select(level.lessThan(0.5), 1, float(1).sub(smoothstep(WHOLE, 1, away.div(reach)))).toVar() as F;
  const wears = (uDyes.element(int(which)) as unknown as V4).w.toVar() as F, leafy = bark.lessThan(0.5);
  const worn = float(1).sub(spared).toVar() as F;
  // Trees go by how bare the woods are, crops by the fields, and the rest by the grass. Each has its own day. Here and there a tuft stays fresh (EotW 1).
  const due = select(wears.greaterThan(1.5), uHere.z, select(wears.greaterThan(0.5), uHere.y, uHere.x)).mul(worn);
  // The great old oaks hold half their leaves when the woods round them are bare (EotW 53), and hardly turn.
  const old = which.equal(SPECIES.indexOf('ancient-oak') * 3).toVar();
  const late = select(old, 1.07, fract(seed.mul(7.31))).toVar() as F, cold = smoothstep(late.mul(0.7), late.mul(0.7).add(0.3), due).mul(select(wears.lessThan(0.5).and(late.greaterThan(0.94)), 0.35, 1)).toVar() as F;
  const grown = mix(from.xyz, p, much).toVar() as V3;
  // A bare tree has the same triangles. Of each, one corner stays where the leaves were and two draw back to the trunk, lower
  // down, so that it is a branch. From afar they draw back less, or thin branches would be lost between two pixels. Under
  // one's eyes those of the cloth thin out to nothing, and each leaf is a twig instead.
  const leaf = fract(kind).greaterThan(LEAF / 2), tip = int(vertexIndex).mod(int(3)).equal(int(0)), home = select(leaf, from.xyz, grown).toVar() as V3;
  const thick = smoothstep(leaves, boughs.mul(1.6), away), thin = smoothstep(WHOLE * 0.5, 1, away.div(leaves.mul(spread(seed))));
  const foot = home.sub(vec3(0, 0.55, 0)).mul(mix(vec3(0.03, 0.07, 0.03).mul(thin), vec3(0.5, 0.6, 0.5), thick)).add(vec3(0, 0.38, 0));
  const fork = select(leaf, mix(vec3(home.x.mul(0.1), home.y.mul(0.6).add(0.12), home.z.mul(0.1)), home, 0.55).add(grown.sub(home).mul(0.14)), foot);
  const bare = mix(grown, select(tip, grown, fork), cold);
  const at = select(wears.greaterThan(1.5), grown.mul(float(1).sub(cold)), select(wears.greaterThan(0.5).and(leafy), bare, grown)).toVar() as V3;
  const colour = (k: F | number) => { const i = int(which.add(k)).toVar(); return mix((uDyes.element(i) as unknown as V4).xyz, (uDyes.element(i.add(ALL)) as unknown as V4).xyz, cold) as unknown as V3; };
  const drops = wears.greaterThan(0.5).and(wears.lessThan(1.5)), herb = which.greaterThan(SPECIES.length * 3 - 0.5), plain = select(leafy.not(), colour(2), select(seed.greaterThan(0.62), colour(1), colour(0)));
  const turned = uHereToo.y.mul(worn).mul(uWorn).mul(select(old, 0.15, 1)).mul(smoothstep(0.1, 0.5, fract(seed.mul(3.7)))).mul(float(1).sub(cold));
  const leaved = mix(plain, mix(uGold, uRust, fract(seed.mul(13.1))), select(drops.and(leafy), turned.mul(0.85), 0));
  const dried = mix(leaved, uSere, select(leafy, uHereToo.x.mul(worn).mul(uWorn).mul(late.mul(0.4).add(select(drops, 0.45, 0.25))), 0));
  // Snow lies on boughs and hides most of the grass. On a bare tree it is a trace.
  const fallen = smoothstep(0.14, 0.6, uHere.w), deep = (footFt ? max(fallen, cappedAt(footFt, seed)) : fallen).mul(uWorn).toVar(), lies = select(herb, 0.5, select(leafy, select(drops, 0.3, smoothstep(0.2, 0.9, from.w).mul(0.35).add(0.35)), 0.08));
  const tint = mix(dried, uSnow, deep.mul(lies)), low = vec3(1, select(herb, float(1).sub(deep.mul(0.6)), 1), 1);
  return { at: at.mul(low) as V3, tint: tint.mul(mix(from.w, band, much)) as V3 };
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
/** A breath of wind, as a share of the tree's height. Tops move, feet don't, and nothing far off does. A gale off the southern sea shakes them
 *  harder and bends them all inland, whichever way each was turned: `axes` are the plant's own, and `flutter` is how much more than a tree it stirs. */
export const wind = (at: V3, seed: F, near: F, [ax, ay, az]: readonly [V3, V3, V3], flutter = vec3(1)): V3 => {
  const t = sceneUniforms.uTime.add(seed.mul(60)), up = clamp(at.y, 0, 1), gale = uHereToo.z, inland = vec3(-0.012, 0, -0.032), tall = length(ay).mul(gale);
  const lean = vec3(dot(ax, inland).mul(tall).div(dot(ax, ax)), 0, dot(az, inland).mul(tall).div(dot(az, az)));
  return vec3(sin(t.mul(0.9).add(at.x.mul(3))).mul(0.006), sin(t.mul(1.7).add(at.x.mul(9)).add(at.z.mul(7))).mul(0.0022), cos(t.mul(0.7).add(at.z.mul(3))).mul(0.005)).mul(gale.mul(2.6).add(1)).mul(flutter).add(lean).mul(up.mul(up)).mul(near) as V3;
};
