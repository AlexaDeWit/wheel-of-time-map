// Every part of every town lies in one pool on the graphics card (core/picked.ts), in blocks of a few dozen. The
// page decides, a few times a second, how much of each district to show, and brings in the blocks that takes. The
// card decides for each part, every frame: in view or not, and how far it has grown.
import { BufferAttribute, BufferGeometry, Color, Vector2, Vector3, Vector4, type Camera, type EventDispatcher, type Frustum, type Material, type Mesh } from 'three/webgpu';
import { Loop, abs, attribute, clamp, dot, float, floor, fract, int, length, mix, mod, renderGroup, select, smoothstep, uniform, uniformArray, vec2, vec3, vec4 } from 'three/tsl';
import { Biome, type Ctx, type Dye, type Placing, type Role, type StylePack } from '../../contracts';
import { Picked, type Thing } from '../../core/picked';
import { eyed, sceneUniforms, seedOf, turned, warm, type F, type V3 } from '../../core/shader';
import { SEEN as OWN, Use, USES } from './basics';
import { AT, BLOCK, DYED, kindIn, LOST, PAINT, PART, RISES, ROW, STEPS, upTo, useIn, whatOf, WHATS, type Numbers } from './stock';
import { isBrought, nameOf } from './brought';
import { brought, forget, shape, type Shape } from './shapes';
import { skinOf, solidOf, type Skin } from './solid';
import { tended, uHere } from '../../core/season';
import { dyeTrees, grownTree, LUSH, shapesOf, shapeAt, wind } from '../../trees/grow';
import { treeOf, type TreeShape } from './trees';

const FT = 1 / 6000;
/** Stored in place of a height where the ground is water: nothing stands there. */
export const WET = -9;

// ---------- How parts grow ----------
// Nothing in a town may switch on or off where people can see it, so every part grows by itself, by its own
// distance from the eye. What a part is stays fixed once it is placed. What changes is in the row of its block and
// in `uSeen`. look() in index.ts leaves out blocks that come to nothing here, and must use the same numbers.
/** Feet from the eye at which something one foot big begins to show. */
export const uSeen = uniform(300).setGroup(renderGroup);
/** Feet from the eye at which houses have given way to the blocks of a quarter, and those to the blocks of a ward. */
export const uBlocks = uniform(new Vector2(15_000, 50_000)).setGroup(renderGroup);
/** A block has risen by this share of that distance, before the houses inside it begin to sink. */
export const RISEN = 0.8;
/** Height of the camera, in the scene's miles. */
const uEyeY = uniform(0).setGroup(renderGroup);
/** The sides of the view, from the eye. */
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);
/** Kinds there can be at once: a shape and its material each. One that has a plain form takes two. A street of houses from a
 *  kit takes some 60, Emond's Field 234, and a palace up to 250. Each takes a few numbers on the card. */
const KINDS = 1_536;
/** For each kind, how far its plain form differs from it along each side, as a share of that side. Then what stands in
 *  for it: 0 nothing ever does, 1 the next kind, 2 nothing at all, 3 the next three, which are a tree from farther and farther off. */
export const forms = Array.from({ length: KINDS }, () => new Vector4()), uForms = uniformArray(forms, 'vec4').setGroup(renderGroup);
/** How many times further off than it is long something must be to change unseen. */
export const uFine = uniform(1000).setGroup(renderGroup);
/** How near a tree has its leaves, its boughs, and more than an outline, in its own heights and as shares of `uSeen`. So
 *  a busy view takes detail from trees as from houses. */
export const TREES = [0.014, 0.046, 0.092] as const, uTrees = uniform(new Vector3()).setGroup(renderGroup);
/** That many pixels. */
const UNSEEN = { low: 2, mid: 1.4, high: 1 } as const;
/** Parts of the same size start within this share of that distance, each at its own. */
const SPREAD = 0.2;
/** The last part of a town's share that is still growing. */
export const EASE = 0.3;
const ease = (v: F): F => { const t = clamp(v, 0, 1).toVar(); return t.mul(t).mul(float(3).sub(t.mul(2))); };
/** How far something has grown, 0 to 1: nothing where it begins to show, and all of it at half that distance. */
export const grown = (big: F, feet: F, seed: F): F => {
  const from = big.mul(uSeen).mul(float(1).sub(seed.mul(SPREAD)));
  return ease(from.sub(feet).div(from.mul(0.5)));
};
/** What blocks replace sinks into the ground between RISEN and all of a distance, each at its own. */
const sunk = (feet: F, by: F, seed: F): F => ease(feet.div(by).sub(float(RISEN).add(seed.mul(0.1))).div(1 - RISEN - 0.1));
/** And they rise just before. */
const risen = (feet: F, by: F, seed: F): F => ease(feet.div(by).sub(float(RISEN - 0.2).add(seed.mul(0.1))).div(0.1));
/** The same as grown() for one of a town's far parts, which shows while its order is within the share its district draws. */
const within = (order: F, share: F): F => select(share.greaterThan(0), ease(share.mul(1 + EASE).sub(order).div(share.mul(EASE))), 0);

/** Where a part stands from the eye, and what distance has made of it. */
function standing({ own: [ax, more, place, elev, far], slot: [t0, t1, t2] }: Thing) {
  const { uExaggeration } = sceneUniforms, at = vec3(place.x, more.w, place.y), az = vec4(ax.z.mul(more.x).negate(), more.y, ax.x.mul(more.x), more.w).toVar(), lod = far.yzw;
  const whole = int(more.z).toVar() as any, kind = whole.div(WHATS).toVar() as any, use = float(whole.sub(kind.mul(WHATS))).toVar() as F, seed = fract(more.z);
  const dry = elev.x.greaterThan(-5);
  const rest = vec2(floor(elev.w.div(STEPS)), mod(elev.w, STEPS)).div(STEPS).sub(0.5).mul(LOST).toVar(); // added last, as it would be lost in a large number
  const rootAt = (height: F) => vec3(t0.x.add(at.x).add(rest.x), height.mul(uExaggeration).sub(uEyeY), t0.y.add(at.z).add(rest.y));
  const feet = length(rootAt(elev.y)).div(FT).toVar();
  const own = grown(float(OWN), feet, seed).mul(t1.w).toVar() as F; // how far a near part is from standing in for a far one
  const root = rootAt(mix(elev.y, elev.x, own)).toVar() as V3;
  const shows = select(lod.x.equal(0), 1, grown(abs(lod.x), feet, seedOf(at)).mul(t1.w)).toVar();
  const shared = (share: F) => within(place.w, share);
  const come = ease(t1.z.mul(1.6).sub(seed.mul(0.6))).toVar() as F; // a town that has just been laid out comes up house by house
  const size = come.mul(select(use.equal(Use.House), select(t2.x.greaterThan(0), float(1).sub(sunk(feet, uBlocks.x, seed)), 0), select(use.equal(Use.Quarter), risen(feet, uBlocks.x, seed).mul(float(1).sub(sunk(feet, uBlocks.y, seed))), select(use.equal(Use.Ward), risen(feet, uBlocks.y, seed).max(t0.z), select(use.equal(Use.Field), shared(t2.y), select(use.equal(Use.Ground), shows.mul(shared(t2.z)), select(use.equal(Use.Wall), shows.mul(t2.w), shows))))))).toVar() as F;
  // Houses and blocks keep their width, and rise from the ground or sink into it. Grass is too thin for that.
  const stands = use.equal(Use.House).or(use.greaterThan(4.5).and(use.lessThan(6.5))).and(ax.w.greaterThan(4 * FT));
  return { ax, az, first: elev.z, kind, paint: place.z, paintFar: far.x, lod, t1, use, seed, dry, own, root, size, come, stands };
}
/** The card's choice: out of sight or not grown at all, or else its own kind. */
function pick(t: Thing) {
  const { ax, az, kind, lod, root: flat, size, dry, seed } = standing(t), root = eyed(flat).toVar(), seen = size.greaterThan(0.004).and(dry).toVar() as any;
  const wide = length(ax.xz).add(length(az.xz)).mul(0.5), high = ax.w.mul(lod.y.max(1)).add(abs(az.w).max(lod.z)), reach = wide.add(high).toVar();
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(reach.negate()))); });
  const form = (uForms.element(kind) as any).toVar(), apart = form.xyz.mul(vec3(length(ax.xyz), ax.w, length(az.xyz)));
  const tree = form.w.greaterThan(2.5), far = length(flat).div(ax.w);
  const plain = form.w.greaterThan(0).and(length(apart).mul(uFine).mul(float(1).sub(seed.mul(0.2))).lessThan(length(flat)));
  return select(seen, select(tree, kind.add(shapeAt(far, uTrees, seed) as any), select(plain, select(form.w.greaterThan(1.5), int(-1), kind.add(1)), kind)), int(-1)) as any;
}
/** A colour out of the one number that colourSteps() packs it into. */
const unpacked = (packs: F): V3 => { const root = vec3(mod(packs, 256), mod(floor(packs.div(256)), 256), floor(packs.div(65536))).div(127).toVar(); return root.mul(root) as unknown as V3; };
/** Puts a part on the ground. A town covers the same ground from every height. Houses too
 *  small to tell apart give way to blocks in their place. */
const placing = (pool: Picked): Placing => (p0) => {
  const { uExaggeration } = sceneUniforms, band = attribute<'float'>('aBand', 'float');
  const { ax, az, first, paint, paintFar, lod, t1, use, seed, own, root, size, come, stands } = standing(pool.thing());
  const axes: [V3, V3, V3] = [ax.xyz, vec3(0, ax.w, 0), az.xyz];
  const rises = use.equal(RISES); // from just under the ground
  // Doors and windows grow each round its own middle, which shapes.ts packs into the brightness.
  const pane = lod.x.lessThan(0).and(use.equal(Use.Wall)), packed = band.sub(2), middle = vec3(floor(packed).add(0.5).div(64).sub(0.5), fract(packed), p0.z);
  const p = select(pane, mix(middle, p0, size), vec3(p0.x, p0.y, p0.z).mul(select(rises, vec3(1), vec3(select(stands, come, size), size, select(stands, come, size))))) as unknown as V3;

  const level = turned(axes, vec3(p.x, 0, p.z)).mul(vec3(1, uExaggeration, 1)).toVar();
  const up = p.y.mul(ax.w).mul(mix(lod.y, 1, own)).add(mix(lod.z, az.w, own).mul(select(stands, size, come))).sub(select(rises, ax.w.mul(1.05).mul(float(1).sub(size)), 0));
  const local = level.add(vec3(0, up, 0));
  const dyed = mix(unpacked(abs(paintFar)), unpacked(paint), own).toVar(), at = root.add(local).toVar() as V3, wilted = select(paintFar.lessThan(0), uHere.x.mul(float(1).sub(tended(at, at.y.add(uEyeY).div(uExaggeration) as F))), 0);
  return {
    fromEye: at.mul(float(1).sub(t1.x)), axes, seed, first,
    tint: mix(mix(dyed, uTurf.mul(dot(dyed, GREY)), wilted), uSnow.xyz, select(paintFar.lessThan(0), smoothstep(0.14, 0.6, uHere.w).mul(uSnow.w), 0)).mul(select(pane, 1, band)),
  };
};

/** Stands a tree (src/trees) on the ground. It grows from its foot, and its leaves and boughs ease out of it with nearness. */
const planting = (pool: Picked): Placing => (p0) => {
  const { ax, az, paint, root, size, seed } = standing(pool.thing()), axes: [V3, V3, V3] = [ax.xyz, vec3(0, ax.w, 0), az.xyz];
  const far = length(root).div(ax.w).toVar() as F, { at, tint } = grownTree(p0, far, uTrees.y, uTrees.x, seed, undefined, tended(root, root.y.add(uEyeY).div(sceneUniforms.uExaggeration).add(az.w) as F)), blown = wind(at, seed, float(1).sub(smoothstep(uTrees.x, uTrees.y, far)), axes);
  return { fromEye: root.add(turned(axes, at.add(blown)).add(vec3(0, az.w, 0)).mul(size)), axes, seed, tint: tint.mul(unpacked(paint)), local: at };
};

/** Numbers of a town's parts, ready to send. */
export interface Stock extends Numbers {
  /** The materials that its paint names. */
  mats: readonly string[];
  /** For each block of parts: its place on the card, or -1, and whether it has changed since it was sent. */
  slots: Int32Array; stale: Uint8Array;
  /** The blocks that show now. */
  shown: number[];
  /** When each block last showed. */
  used: Float64Array;
  /** The kinds in each block, once each, and where those of a block begin. */
  has: Uint16Array; first: Uint32Array;
  /** The ground under each of its roots, and the `grounds` in index.ts for which that was read. */
  rootFt: Float32Array; read: Int32Array;
  /** What it holds of the pool's kinds, until it is dropped. */
  claim?: Claim;
}
/** Kinds that somebody needs: the pool's number for each of their keys. Another shape may take their place once let go. */
export interface Claim { readonly kinds: number[]; free(): void }
const size = new Vector2();
const blank = new Float32Array(BLOCK * PART), dye = new Color();
/** What a dyed material is dyed with: a banner's dye by its name, or the colour of a kind of land by its number. */
export const tint = (style: StylePack, name: string): string => style.dyes?.[name as Dye] ?? style.biomeColor[Number(name) as Biome];
/** Turf, kitchen gardens with their bare earth, and reeds, which a winter turns brown and snow covers. */
const wilts = new Set([Biome.Grassland, Biome.Farmland, Biome.Swamp, Biome.Steppe, Biome.Hills].map((b) => `leaf|${b}`)), GREY = vec3(0.3, 0.6, 0.1);
/** What dead grass is dyed, for a brightness of 1. */
const uTurf = uniform(new Vector3(1, 1, 1)).setGroup(renderGroup);
/** Snow, and how much of it can lie on turf: none in a style without weather. */
const uSnow = uniform(new Vector4()).setGroup(renderGroup);
function dyeTurf(style: StylePack) {
  const turf = new Color(style.biomeColor[Biome.Grassland]), dead = new Color(style.winter?.grass?.[0] ?? style.biomeColor[Biome.Grassland]);
  const snow = new Color(style.weather?.snow ?? style.biomeColor[Biome.Snow]);
  uSnow.value.set(snow.r, snow.g, snow.b, style.weather ? 0.82 : 0);
  uTurf.value.set(dead.r, dead.g, dead.b).divideScalar(turf.r * 0.3 + turf.g * 0.6 + turf.b * 0.1);
}
/** Colours each part: its own brightness, times its dye if it has one. Dyed parts share one white material. */
export function colour(stock: Stock, style: StylePack) { for (const steps = colourSteps(stock, style); !steps.next().done;); }
export function* colourSteps({ n, data, paint, mats, stale }: Stock, style: StylePack): Generator<false, void> {
  const dyes: Color[] = [];
  const of = (at: number) => {
    const mat = Math.floor(paint[at] / 8), bar = mats[mat].indexOf('|');
    return dye.copy(dyes[mat] ??= bar < 0 ? new Color(1, 1, 1) : new Color(tint(style, mats[mat].slice(bar + 1)))).multiplyScalar(paint[at] % 8);
  };
  const root = (v: number) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 127)), pack = ({ r, g, b }: Color) => (root(b) * 256 + root(g)) * 256 + root(r); // square roots, each in steps of 1/127
  for (let i = 0; i < n; i++) {
    if (i % 512 === 511) yield false;
    const o = i * PART;
    data[o + AT.far] = pack(of(i * PAINT + 1)) * (wilts.has(mats[Math.floor(paint[i * PAINT] / 8)]) ? -1 : 1); // less than nothing: it wilts
    data[o + AT.tint] = pack(of(i * PAINT));
  }
  stale.fill(1);
}
/** Takes in what draft.ts made, a little at a time. `kinds` gives the pool's number for each of its keys. */
export function* stocked(numbers: Numbers, kinds: readonly number[], mats: readonly string[], style: StylePack): Generator<false, Stock> {
  const { n, data } = numbers, blocks = Math.ceil(n / BLOCK);
  const has: number[] = [], first = new Uint32Array(blocks + 1), seen = new Int32Array(KINDS).fill(-1);
  for (let i = 0, o = 0; i < n; i++, o += PART) {
    const b = Math.floor(i / BLOCK), what = data[o + AT.what], known = kinds[kindIn(what)], k = Math.max(0, known);
    if (known < 0) data.fill(0, o, o + AT.up); // there was no room for its shape: it has no size, so that no other shows in its place
    data[o + AT.what] = whatOf(k, useIn(what), what % 1);
    if (seen[k] !== b) { seen[k] = b; has.push(k); }
    first[b + 1] = has.length;
  }
  const s = { ...numbers, mats, has: Uint16Array.from(has), first, rootFt: new Float32Array(numbers.roots.length / 2), read: new Int32Array(numbers.roots.length / 2).fill(-1), slots: new Int32Array(blocks).fill(-1), stale: new Uint8Array(blocks), shown: [], used: new Float64Array(blocks) };
  yield* colourSteps(s, style);
  return s;
}

/** The same in one go. */
export function stockedNow(...of: Parameters<typeof stocked>): Stock { for (const steps = stocked(...of);;) { const step = steps.next(); if (step.done) return step.value; } }

/** How much of a stock to draw, by use. */
export interface Show { houses: number; quarters?: number; wards?: number; walls: number; fields: number; ground: number }
/** Blocks there can be on the card at once: all of a great city, and everything near the camera in full, with some to spare for a
 *  turn of the head. A street in Tar Valon shows 8,500 on low and 15,000 on high, and a full turn there or in Caemlyn needs 37,000 and 44,000.
 *  With less, a desktop would send most of it again at every turn. A phone does. Each takes 2.5 KB, so there is room for START of them until a city needs more. */
const BLOCKS = { low: 20_000, mid: 40_000, high: 45_000 } as const, START = 4_000;
/** Frames with little in sight before the card gives back the room that a city took. */
const CALM = 600;
/** Milliseconds after which a block that does not show may make way before more room is made. */
const PAST = 15_000;
/** Bytes of shapes from kits that the page keeps for towns one may come back to. */
const SPARE = 12e6;
/** Stands where a shape was let go. */
const NONE = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(9), 3)).setAttribute('aBand', new BufferAttribute(new Float32Array(3), 1));

/** Milliseconds after a search for room that found next to none, until it is worth the time to look again. With a city filling all there is,
 *  each of its districts would go through every block of the map for the one or two that had just been left. */
const AGAIN = 250;

/** The blocks of a stock that it takes to show so much of it. */
function blocksOf(s: Stock, show: Show): number[] {
  const out: number[] = [];
  let last = -1;
  for (let use: Use = 0; use < USES; use++) {
    const n = upTo(s, use, use === Use.House ? show.houses : use === Use.Wall ? show.walls : use === Use.Field ? show.fields : use === Use.Ground ? show.ground : use === Use.Quarter ? show.quarters ?? 0 : use === Use.Ward ? show.wards ?? 0 : 1), from = use === 0 ? 0 : s.ends[use - 1];
    if (n) for (let b = Math.max(last + 1, Math.floor(from / BLOCK)); b * BLOCK < from + n; b++) out.push((last = b));
  }
  return out;
}

/** How much there can be on the card. */
export const roomOn = (tier: keyof typeof BLOCKS) => ({ slots: BLOCKS[tier], start: START, perSlot: BLOCK, own: PART / 4, most: KINDS });
export class Pool {
  readonly picked: Picked;
  private readonly kinds = new Map<string, number>();
  /** The key of each kind, how many claims it has, and how many places it takes: 1, 2, or 0 for a plain form. */
  private readonly keys: string[] = [];
  private readonly claims = new Int32Array(KINDS);
  private readonly places = new Uint8Array(KINDS);
  private readonly materials = new Map<string, Material>();
  /** The mesh that each was made ready with. three.js keeps a shader only as long as something that used it, so this one stays. */
  private readonly first = new Map<string, Mesh>();
  /** Those whose shader is still being made. */
  private readonly making = new Set<Material>();
  /** The material of each mesh. */
  private readonly mats: string[] = [];
  /** How many blocks that show hold each kind. */
  private readonly held = new Int32Array(KINDS);
  private readonly stocks = new Set<Stock>();
  private now = 0;
  private some = false;
  /** When to look for room again. */
  private again = 0;
  private calm = 0; private turn = 0;
  /** What `now` was the last time PAST had gone by, and the time before that: what was used no later is some time ago. */
  private marked = 0; private before = -1; private clock = 0;
  /** Kinds that nobody claims any more, whose shapes the card may forget. */
  private readonly loose = new Set<number>();
  /** Shapes from kits that nobody claims, with their bytes in the page, those let go of first at the front. And places whose shape is gone. */
  private readonly past = new Map<string, number>(); private readonly empty = new Set<number>();
  /** Who is told of shapes to let go of, and calls forgot() with those that no town on its way needs. */
  forget: ((names: string[]) => void) | null = null;
  constructor(private readonly ctx: Pick<Ctx, 'renderer' | 'camera' | 'scene' | 'quality'>, private style: StylePack, private readonly mostKinds = KINDS) {
    const { tier } = ctx.quality;
    dyeTrees(style); dyeTurf(style);
    this.picked = new Picked({ ...roomOn(tier), slot: ROW / 4, shapes: [], most: mostKinds, pick });
    this.picked.flush(ctx.renderer); // the buffers are made now, not on the way
  }
  private material(mat: string, mesh: Mesh<BufferGeometry>) {
    let m = this.materials.get(mat);
    if (m) { mesh.material = m; return; }
    const place = mat === 'tree' ? planting(this.picked) : placing(this.picked);
    m = mat === 'tree' ? this.style.material('leaf', { tint: `#${new Color(1, 1, 1).getHexString()}`, place }) : mat === DYED ? this.style.material('wall', { tint: `#${new Color(1, 1, 1).getHexString()}`, place, snowy: true }) : this.style.material(mat as Role, { place, snowy: true });
    this.materials.set(mat, m);
    mesh.material = m;
    const made = m;
    this.first.set(mat, mesh);
    this.making.add(made);
    warm(mesh, this.ctx, () => this.materials.get(mat) === made).finally(() => { this.making.delete(made); }); // other shapes of this material share its shader
  }
  /** The number of a shape and its material, for good. Makes them ready the first time. */
  kind = (key: string): number => { const k = this.ready(key); if (k >= 0) this.claims[k]++; return k; };
  /** The same for some of `names`, until they are let go. */
  claim(names: readonly string[], uses: Iterable<number>): Claim {
    const kinds: number[] = [], mine: number[] = [];
    for (const n of uses) { const k = this.kind(names[n]); kinds[n] = k; if (k >= 0) { mine.push(k); this.past.delete(nameOf(names[n])); } }
    return { kinds, free: () => { for (const k of mine.splice(0)) if (!--this.claims[k]) this.loose.add(k); } };
  }
  private ready(key: string): number {
    const known = this.kinds.get(key);
    if (known !== undefined) return known;
    const [part, mat] = key.split('/') as [Shape, string], tree = treeOf(part), kit = tree ? null : brought(part), all = tree ? shapesOf(tree, LUSH[this.ctx.quality.tier]) : kit ? [kit.fine, ...(kit.plain ? [kit.plain] : [])] : [shape(part as Exclude<Shape, `${string}:${string}` | TreeShape>)];
    const k = this.spare(all.length);
    if (k < 0) { console[this.ctx.quality.tier === 'low' ? 'warn' : 'error'](`No room for ${key}: raise KINDS in settlements/pool.ts`); return -1; } // a phone may go without
    this.kinds.set(key, k); this.keys[k] = key;
    if (kit) forms[k].set(...kit.apart, kit.plain ? 1 : 2); else forms[k].set(0, 0, 0, tree ? 3 : 0);
    all.forEach((g, i) => { const mesh = k + i < this.picked.meshes.length ? this.picked.replace(k + i, g) : this.picked.add(g); this.mats[k + i] = mat; this.material(mat, mesh); this.ctx.scene.add(mesh); });
    return k;
  }
  /** What the camera can't fly through of a kind, or null: see solid.ts. */
  skin = (k: number): Skin | null => {
    const key = this.keys[k];
    let s = this.skins.get(key);
    if (s === undefined) this.skins.set(key, (s = solidOf(key)));
    return skinOf(s);
  };
  private readonly skins = new Map<string, ReturnType<typeof solidOf>>();
  /** Room for a kind: new, or that of one which nobody claims any more. -1 if there is none. */
  private spare(n: number): number {
    for (const k of this.empty) if (this.places[k] === n) { this.empty.delete(k); return k; }
    const end = this.picked.meshes.length;
    if (end + n <= this.mostKinds) { this.places[end] = n; return end; }
    let best = -1;
    for (let k = 0; k < end; k++) if (this.places[k] >= n && !this.claims[k] && (best < 0 || this.places[k] < this.places[best])) best = k;
    if (best >= 0 && !this.empty.delete(best)) this.kinds.delete(this.keys[best]); // the key of an empty place may have another one by now
    return best;
  }
  /** Can these be drawn without a stop to make a shader? */
  made({ kinds }: Claim): boolean { return !this.making.size || kinds.every((k) => k < 0 || !this.making.has(this.picked.meshes[k].material as Material)); }
  /** Shows so much of a stock from now on, or none of it. */
  want(s: Stock, show: Show | null) {
    for (const b of s.shown) { this.hold(s, b, -1); this.picked.rows[s.slots[b] * ROW + 3] = 0; }
    s.shown.length = 0;
    if (!show) return;
    this.now++;
    this.stocks.add(s);
    let full = false; // looking for room again for each block would take long
    for (const b of blocksOf(s, show)) {
      if (s.slots[b] < 0 && !full) { s.slots[b] = this.room(s); s.stale[b] = 1; full = s.slots[b] < 0; }
      if (s.slots[b] >= 0) { s.shown.push(b); s.used[b] = this.now; this.hold(s, b, 1); }
    }
  }
  /** Sends what want() would show, and shows none of it yet: a few blocks at a time, so that no frame has to send a
   *  whole city. Gives how many it sent, which is less than `most` once all that there is room for are there. */
  bring(s: Stock, show: Show, most: number): number {
    let sent = 0;
    this.stocks.add(s);
    this.now++;
    for (const b of blocksOf(s, show)) {
      if (sent === most) break;
      if (s.slots[b] >= 0 && !s.stale[b]) { s.used[b] = this.now; continue; }
      if (s.slots[b] < 0 && (s.slots[b] = this.room(s)) < 0) break;
      s.used[b] = ++this.now;
      this.send(s, b);
      sent++;
    }
    return sent;
  }
  private hold({ has, first }: Stock, b: number, by: number) { for (let i = first[b], end = first[b + 1]; i < end; i++) this.held[has[i]] += by; }
  /** How many blocks show. */
  private showing(): number { let n = 0; for (const s of this.stocks) n += s.shown.length; return n; }
  /** A place for a block. When all are taken, what was left some time ago makes way. Without that there is more room made, up to a limit,
   *  and then what has not shown for longest makes way. */
  private room(mine: Stock): number {
    const slot = this.picked.take();
    if (slot >= 0) return slot;
    const time = performance.now();
    if (time < this.again) return -1;
    // Block by block: the plain houses of a street that is drawn in full can go while the street itself stands.
    const idle: [number, Stock, number][] = [];
    for (const s of this.stocks) {
      if (s === mine) continue;
      const on = new Set(s.shown);
      let held = on.size;
      s.slots.forEach((at, b) => { if (at >= 0 && !on.has(b)) { idle.push([s.used[b], s, b]); held++; } });
      if (!held) this.stocks.delete(s);
    }
    const share = Math.ceil(this.picked.room / 20), past = idle.filter(([used]) => used <= this.before);
    if (past.length < share && this.picked.grow(this.ctx.renderer)) return this.picked.take();
    if (idle.length < share) this.again = time + AGAIN;
    idle.sort((a, b) => a[0] - b[0]);
    for (const [, s, b] of past.length < share ? idle.slice(0, share) : past) { this.picked.give(s.slots[b]); s.slots[b] = -1; }
    return this.picked.take();
  }
  /** Takes a stock off the card for good. */
  drop(s: Stock) {
    this.want(s, null);
    s.slots.forEach((at) => { if (at >= 0) this.picked.give(at); });
    s.slots.fill(-1);
    this.stocks.delete(s);
    s.claim?.free();
    s.claim = undefined;
  }
  /** Sets the rows of what shows of a stock, and sends what has changed in it. Every frame. */
  place(s: Stock, row: Float32Array) {
    const { rows } = this.picked;
    for (const b of s.shown) {
      rows.set(row, s.slots[b] * ROW);
      this.some = true;
      if (s.stale[b]) this.send(s, b);
    }
  }
  private send(s: Stock, b: number) {
    const size = BLOCK * PART, part = s.data.subarray(b * size, (b + 1) * size);
    s.stale[b] = 0;
    if (part.length < size) { // the rest are none
      blank.fill(0); blank.set(part);
      for (let o = part.length; o < size; o += PART) { blank[o + AT.what] = whatOf(0, Use.Field, 0); blank[o + AT.order] = 9; }
    }
    this.picked.send(s.slots[b], part.length < size ? blank : part);
  }
  /** How much the card drew, as a share of `cap` triangles. */
  async fullness(cap: number): Promise<number> {
    await this.picked.counted(this.ctx.renderer);
    return this.picked.triangles / cap;
  }
  /** Asks to let go of the shapes that were left longest ago, once the page keeps more than SPARE of them. */
  private ask() {
    if (this.turn++ % 60) return;
    let left = 0;
    for (const b of this.past.values()) left += b;
    if (left < SPARE) return;
    const names: string[] = [];
    for (const [name, b] of this.past) { if (left < SPARE * 0.7) break; left -= b; names.push(name); }
    this.forget?.(names);
  }
  /** The worker will bring these again when they are named again, so the page lets go of them, but for those in use by now. */
  forgot(names: readonly string[]) {
    const by = new Map<string, [string, number][]>(names.filter((n) => this.past.has(n)).map((n) => [n, []])), first = new Set<object>(this.first.values());
    for (const it of this.kinds) by.get(nameOf(it[0]))?.push(it);
    for (const [name, of] of by) {
      this.past.delete(name);
      if (of.some(([, k]) => this.claims[k] || this.loose.has(k))) continue; // another material of it is in use, or has just been left
      const meshes = of.flatMap(([, k]) => this.picked.meshes.slice(k, k + this.places[k]));
      if (meshes.some((m) => first.has(m))) continue;
      forget(name);
      for (const [key, k] of of) { for (let i = k; i < k + this.places[k]; i++) this.picked.replace(i, NONE); this.kinds.delete(key); this.empty.add(k); }
      for (const m of meshes) (m as unknown as EventDispatcher<{ dispose: object }>).dispatchEvent({ type: 'dispose' }); // or three.js keeps the shape for what it drew
    }
  }
  /** Lets go of what the card holds and no town in sight needs: shapes, and after a while the room that a city took. */
  private tidy() {
    for (const k of this.loose) { // nothing shows them now, and if they are claimed again three.js sends them again
      if (this.held[k] > 0 || this.making.has(this.picked.meshes[k].material as Material)) continue; // three.js would make its shader now
      this.loose.delete(k);
      if (this.claims[k]) continue;
      let bytes = 0;
      for (let i = k; i < k + this.places[k]; i++) { const g = this.picked.meshes[i].geometry; g.dispose(); for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; }
      const name = nameOf(this.keys[k]);
      if (isBrought(name)) { this.past.delete(name); this.past.set(name, bytes); }
    }
    this.ask();
    const time = performance.now();
    if (time > this.clock + PAST) { this.clock = time; this.before = this.marked; this.marked = this.now; }
    if (this.picked.room <= START || this.showing() > START / 8) { this.calm = 0; return; }
    if (++this.calm < CALM) return;
    this.calm = 0;
    for (const s of this.stocks) { const on = new Set(s.shown); if (s.slots.some((at, b) => at >= 0 && !on.has(b) && s.used[b] > this.before)) return; } // sent ahead for a town that is about to show
    const rows = this.picked.rows;
    this.picked.clear(this.ctx.renderer);
    this.again = 0;
    for (const s of this.stocks) {
      const were = s.slots.slice();
      s.slots.fill(-1);
      for (const b of s.shown) { const at = (s.slots[b] = this.picked.take()); this.picked.rows.set(rows.subarray(were[b] * ROW, (were[b] + 1) * ROW), at * ROW); this.send(s, b); }
    }
  }
  /** Lets the card pick. Once a frame, after place(). */
  flush(camera: Camera, view: Frustum) {
    uEyeY.value = camera.position.y;
    uFine.value = (camera.projectionMatrix.elements[5] * this.ctx.renderer.getDrawingBufferSize(size).y) / 2 / UNSEEN[this.ctx.quality.tier]; // pixels to a radian
    uTrees.value.fromArray(TREES).multiplyScalar(uSeen.value);
    view.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    this.tidy();
    if (!this.some) { this.picked.rest(); return; }
    this.some = false;
    this.picked.flush(this.ctx.renderer);
    this.picked.meshes.forEach((m, k) => { m.visible = this.held[k] > 0 || (k > 0 && forms[k - 1].w === 1 && this.held[k - 1] > 0) || [1, 2, 3].some((i) => k >= i && forms[k - i].w === 3 && this.held[k - i] > 0); });
  }
  restyle(style: StylePack) {
    this.style = style;
    dyeTrees(style); dyeTurf(style);
    const old = [...this.materials.values()];
    this.materials.clear();
    this.picked.meshes.forEach((m, k) => this.material(this.mats[k], m));
    for (const m of old) m.dispose();
  }
  dispose() {
    this.picked.dispose(this.ctx.renderer);
    for (const m of this.materials.values()) m.dispose();
  }
}
