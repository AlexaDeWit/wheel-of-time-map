// The weave. Colours are mixed as they look on screen and turned linear at the end by lin().
import { Color, Vector2, Vector3, type Node } from 'three/webgpu';
import {
  Break, Fn, If, Loop, abs, acos, asin, atan, clamp, cos, dFdx, dFdy, dot, exp2, float, floor, fract, fwidth, int, length, log2, max, min, mix, mod, normalize, pow, property, renderGroup, select, sin, smoothstep, sqrt, step, transpose, uint, uintBitsToFloat,
  uniform, uniformArray, vec2, vec3, vec4,
} from 'three/tsl';
import { Biome, type FogFace, type Plume, type Shade, type Surface } from '../../contracts';
import { sceneUniforms, type F, type Solid, type V2, type V3, type V4 } from '../../core/shader';
import { globe } from '../../core/globe';
import { uHere, weatherAt } from '../../core/season';
import { Grows } from '../../core/ways';
import * as farmland from '../../farmland/shader';
import { between, blasted, crops, fog as fogDyes, ground, hours, moon, nightSky, noonSky, pox, roles, rooms, sky as skyDyes, sparks, storm, thread, through } from './palette';
import { sun } from './sun';
import { coldBetween, coldCrops, coldGround, land, overcast, weather } from './winter';

/** A dye as it looks on screen, which is how the shaders mix. */
const dye = (hex: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const one = (hex: string): V3 => { const d = dye(hex); return vec3(d.x, d.y, d.z); };
export const dyes = (list: readonly string[]) => { const a = uniformArray(list.map(dye), 'vec3'); return (i: Node<'int'> | number): V3 => a.element(typeof i === 'number' ? int(i) : i) as unknown as V3; };
const biomes = Object.values(ground);

const { uTime } = sceneUniforms;
const SUN = (() => { const d = new Vector3(...sun.dir).normalize(); return vec3(d.x, d.y, d.z); })();
/** How the land fares at the thread being drawn: see weatherAt(). Whatever picks a dye goes by these, but a shader function of its own can't see
 *  them and has to be given them. `cold` is how brown the grass is, `bared` how bare the woods, `unsown` the fields, `turning` how far the leaves have turned, and `clung` how much is left of an old snow. */
const cold = property('float', 'wvCold') as F, bared = property('float', 'wvBared') as F, unsown = property('float', 'wvUnsown') as F, turning = property('float', 'wvTurning') as F, clung = property('float', 'wvClung') as F;
/** Dyes of which each has another for the winter. They lie in one list, so that it costs no further binding. */
const seasoned = (warm: readonly string[], bare: readonly string[]) => { const of = dyes([...warm, ...bare]); return (i: Node<'int'> | number, chill = cold): V3 => mix(of(i), of(typeof i === 'number' ? i + warm.length : (i as any).add(warm.length)), chill) as V3; };
const winters = Object.values(coldGround), light = seasoned(biomes.map((d) => d[0]), winters.map((d) => d[0])), dark = seasoned(biomes.map((d) => d[1]), winters.map((d) => d[1]));
const [cropLight, cropDark] = ([0, 1] as const).map((k) => seasoned(Object.values(crops).map((d) => d[k]), Object.values(coldCrops).map((d) => d[k])));
const [balk0, hedge0, wall, rail, earth] = Object.values(between).map(one), balkDye = (chill: F) => mix(balk0, one(coldBetween.balk), chill) as V3, hedgeDye = (chill: F) => mix(hedge0, one(coldBetween.hedge), chill) as V3;
const plum = thread.plum.map(one), puff = thread.smoke.map(one), sheets = skyDyes.map(one), noon = noonSky.map(one), night = nightSky.map(one), flame = one(moon.flame), fang = one(moon.fang), rim = one(moon.rim);
const gold = one(thread.gold), linen = one(thread.linen), hazeDye = one(thread.haze), shade = one(thread.shade), foam = one(thread.foam), star = one(thread.star), ember = one(thread.ember);

const dirt = mix(one(roles.road.dyes[0]), one(roles.road.dyes[1]), 0.5), paved = one(roles.road.dyes[0]);
/** Streets whose stones are known (src/kits/streets). They are dyed like this, and seen from afar have their joints in them. */
const flags = one(ground[Biome.Ice][0]).mul(0.93);
const sick = { yellow: one(pox.yellow), black: one(pox.black), livid: one(pox.livid), bruise: one(pox.bruise), wax: one(pox.wax), crown: one(pox.crown), under: one(pox.under) }, reekDye = one(pox.reek), dust = one(blasted.dust), crack = one(blasted.crack), gloom = storm.sheets.map(one), lidded = overcast.sheets.map(one);
const [snowDye, iceDye, mud] = [land.snow, land.ice, land.mud].map((d) => d.map(one)), autumn = [one(weather.gold), one(weather.rust)];
const veil = { out: fogDyes.billows.map(one), in: fogDyes.glow.map(one), under: one(fogDyes.under), over: one(fogDyes.over), edge: one(fogDyes.edge), white: one(fogDyes.white), rim: one(fogDyes.rim), light: one(fogDyes.light), shade: one(fogDyes.shade), gray: one(fogDyes.gray) };

/** Without a globe to stand on, as in the gallery, the Wheel is a little over the horizon on the light's side. */
const stood = (() => { const to = new Vector3(sun.dir[0], 0.4 * Math.hypot(sun.dir[0], sun.dir[2]), sun.dir[2]).normalize(), right = new Vector3(-to.z, 0, to.x).normalize(); return { to, right, up: right.clone().cross(to) }; })();
export const uniforms = {
  /** Towards the Wheel, and to the right and up from there. The stars and the Wheel's spokes go by these. */
  uWheelDir: uniform(stood.to).setGroup(renderGroup),
  uSkyRight: uniform(stood.right).setGroup(renderGroup), uSkyUp: uniform(stood.up).setGroup(renderGroup),
  /** The same for the moon, and its face: 1 new, 0 half, -1 full, then the side that is light. */
  uMoonDir: uniform(stood.to.clone().negate()).setGroup(renderGroup), uMoonRight: uniform(stood.right.clone().negate()).setGroup(renderGroup), uMoonUp: uniform(stood.up.clone()).setGroup(renderGroup),
  uMoonFace: uniform(new Vector2(-1, 1)).setGroup(renderGroup),
  /** Where the light near the camera comes from. */
  uWvLight: uniform(new Vector3(...sun.dir).normalize()).setGroup(renderGroup),
  uWvHazeMiles: uniform(160).setGroup(renderGroup),
  /** How foul the air is round the camera, 0 to 1: see layers/blight. */
  uFoul: uniform(0).setGroup(renderGroup),
  /** How much of Shayol Ghul's storm hangs over the camera, 0 to 1, and the light of its lightning. */
  uStorm: uniform(0).setGroup(renderGroup), uFlash: uniform(new Vector3()).setGroup(renderGroup),
  /** How thick the fog is round the camera, and how much of the light under its dome there is, 0 to 1: see layers/fog. */
  uBlind: uniform(0).setGroup(renderGroup), uDome: uniform(0).setGroup(renderGroup), /** 1 in a white fog. */ uPale: uniform(0).setGroup(renderGroup),
  /** How much of the sky lies under the clouds of the failing spring, 0 to 1: see layers/season. */
  uGloom: uniform(0).setGroup(renderGroup),
  /** How hard it rains or snows round the camera, 0 to 1. */
  uFall: uniform(0).setGroup(renderGroup),
  /** 0 near the ground, 1 above the whole world. */
  uWvHeight: uniform(0).setGroup(renderGroup),
};

/** Near the ground the light comes from the Wheel while it is up. By night it is the map's own, so that relief still shows. */
const mapLight = new Vector3(...sun.dir).normalize();
export function lightFrom(wheel: Vector3) {
  const t = Math.min(1, Math.max(0, (wheel.y + 0.06) / 0.2)), to = uniforms.uWvLight.value.copy(wheel);
  to.y = Math.max(to.y, 0.35); // a light on the horizon would leave every street and field dark
  to.normalize().lerp(mapLight, 1 - t * t * (3 - 2 * t)).normalize();
}

/** How much of the thread last drawn shines by itself at night: lamps, and the gold along a coast. Set by whatever calls haze(). */
const shine = property('float', 'wvShine') as F;
/** Brightness of the thread last drawn, so that haze keeps the cloth. */
const lastThread = property('float', 'wvThread') as F;

/** A function of its own in the shader. three.js writes its text once and gives that to every material, names of uniforms included,
 *  and another material may give those names to other uniforms. So it may read nothing but what it is given: see typedHere. */
const typed = (fn: (...a: any[]) => Node, args: Record<string, string>, returns: string) => Fn((a: any) => fn(...a), { ...args, return: returns } as any) as any;
/** The same for one that reads uniforms or textures: its text is written anew for each shader. Its name has to stay the same there,
 *  or no two things would share a shader and each would be compiled by itself. */
const typedHere = (name: string, fn: (...a: any[]) => Node, args: Record<string, string>, type: string) => {
  const made = new WeakMap<object, (...a: any[]) => Node>(), inputs = Object.entries(args).map(([name, type]) => ({ name, type }));
  return Fn((a: any, shader: any) => {
    if (!made.has(shader)) made.set(shader, Fn((a: any) => fn(...a), { name, type, inputs, return: type } as any) as any);
    return made.get(shader)!(...a);
  }) as any;
};
export const lin = (c: V3): V3 => c.mul(c.mul(c.mul(0.305306).add(0.682171)).add(0.012523));
const hash = typed((p0: V2) => {
  const p = fract(p0.mul(vec2(0.1031, 0.1030))).toVar();
  p.addAssign(dot(p, p.yx.add(33.33)));
  return fract(p.x.add(p.y).mul(p.x));
}, { p0: 'vec2' }, 'float') as (p: V2) => F;
/** Smooth noise that repeats after `period` cells. */
const noise = typed((i: V2, within: V2, period: F) => { // cell, place within it
  const f = within.mul(within).mul(within.mul(-2).add(3)).toVar(), a = mod(i, period).toVar(), b = mod(i.add(1), period).toVar();
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}, { i: 'vec2', within: 'vec2', period: 'float' }, 'float') as (i: V2, within: V2, period: F) => F;
/** 2 to a whole power. exp2() may be a hair off on phones, and grid() needs it exact. */
const power = (n: F): F => uintBitsToFloat(uint(int(n).add(127)).shiftLeft(uint(23))) as unknown as F;
/** Cells of a grid of this size on the way round 1,024 miles, or 4,096 of them. */
const round = (size: F): F => clamp(float(1024).div(size), 1, 4096);
/** Cells of a grid on the ground, in miles a power of two. whole + part is the place. Splitting it keeps threads an
 *  inch wide exact 1,000 miles out. xy: the cell, zw: 0..1 within it. */
const grid = typed((whole: V2, part: V2, size: F) => {
  const all = round(size).toVar(), a = mod(whole.div(size), all).toVar(), b = fract(a).add(part.div(size)).toVar();
  return vec4(mod(floor(a).add(floor(b)), all), fract(b));
}, { whole: 'vec2', part: 'vec2', size: 'float' }, 'vec4') as (whole: V2, part: V2, size: F) => V4;
/** The brightness of one crossing of warp and weft, and of the place within it. */
const cross = typed((id: V2, within: V2) => {
  const f = within.mul(2).sub(1).toVar(), over = mod(id.x.add(id.y), 2).lessThan(0.5), g = select(over, f, f.yx).toVar();
  const round = float(1).sub(g.x.mul(g.x).mul(0.75)).mul(float(1).sub(g.y.mul(g.y).mul(0.35)));
  return round.mul(0.55).add(0.55).mul(select(over, 1.04, 0.93));
}, { id: 'vec2', within: 'vec2' }, 'float') as (id: V2, within: V2) => F;
/** The same, where c counts threads. Its brightness, then the crossing. */
const cloth = typed((c: V2) => { const id = floor(c).toVar(); return vec3(cross(id, c.sub(id)), id); }, { c: 'vec2' }, 'vec3') as (c: V2) => V3;

/** Cloth laid on the ground, its threads anchored to the world. Threads double in size with distance. */
function weave({ world, part: near0, viewMiles: miles }: Surface) {
  const whole = near0 ? sceneUniforms.uOrigin : vec2(0), part = (near0 ?? world).toVar();
  const ideal = max(miles, 1e-3).mul(0.0065).toVar();         // the width they would have without steps
  const ld = log2(ideal).toVar(), l0 = floor(ld).toVar();
  const size = power(l0).toVar();                            // miles across a thread
  const next = smoothstep(0.3, 1, ld.sub(l0)).toVar();       // 0..1 on the way to threads twice as big
  const cell = grid(whole, part, size).toVar(), id = cell.xy.toVar(), small = mod(id, 512).toVar();
  const own = hash(small.add(3)).toVar();                    // random number of this thread
  const row = hash(vec2(small.y, 7)).toVar();                // and of its row, for hatched borders
  const d = float(0.5).sub(cell.zw).mul(size).toVar(), at = part.add(d).toVar(); // from here to its middle, which is whole + at, in miles
  const dx = dFdx(part).toVar(), dy = dFdy(part).toVar();
  const pixel = max(abs(dx.x).add(abs(dy.x)), abs(dx.y).add(abs(dy.y))).toVar(); // in miles of ground
  const seen = (across: F): F => float(1).sub(smoothstep(0.45, 1.1, pixel.div(across))), ok = seen(size).toVar();
  // Each size of thread fades out by its own width, so the cloth at the end of one size is the start of the next.
  const wide = grid(whole, part, size.mul(2)).toVar(), drawn = (k: F, mine: F, sharp: F): F => mix(0.86, k.mul(mine.mul(0.14).add(0.93)), sharp);
  const bright = mix(drawn(cross(id, cell.zw), own, ok), drawn(cross(wide.xy, wide.zw), hash(mod(wide.xy, 512).add(3)), seen(size.mul(2))), next).toVar();
  const det0 = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)).toVar(), det = select(abs(det0).lessThan(1e-20), float(1e-20), det0).toVar();
  const inv0 = vec2(dy.y, dy.x.negate()).div(det).toVar(), inv1 = vec2(dx.y.negate(), dx.x).div(det).toVar(); // world to screen steps
  const px = select(ok.greaterThan(0.3), clamp(vec2(dot(inv0, d), dot(inv1, d)), -24, 24), vec2(0)).toVar(); // from this pixel to the middle
  lastThread.assign(bright);
  /** A random number of the thread, 0..1, that fades to a half where threads are too small to see and morphs as they double. */
  const hatch = mix(mix(0.5, own, ok), mix(0.5, hash(mod(wide.xy, 512).add(3)), seen(size.mul(2))), next).toVar();
  /** What a smoothly varying value is at the middle of the thread, so each thread has one colour. */
  const mid = <N extends F | V3>(v: N): N => (v as any).add(dFdx(v as any).mul(px.x)).add(dFdy(v as any).mul(px.y)).toVar();
  /** How fast v changes, per mile. */
  const steep = (v: F): F => length(inv0.mul(dFdx(v)).add(inv1.mul(dFdy(v)))).toVar();
  return { size, ideal, next, bright, dye: own, hatch, row, whole, at, id, small, mid, steep, seen, to: d };
}
const TAU = Math.PI * 2;
type Weave = ReturnType<typeof weave>;

/** Slow noise whose swells stay about as many threads wide at any height. It morphs with distance, never jumps. */
function swell(w: Weave, threads: number, drift?: F): F {
  const a = w.size.mul(threads).toVar();
  const of = (size: F) => { // drift: how many of its own cells it has moved, so that no size jumps when threads double
    const g = grid(w.whole, w.at, size).toVar(), at = (drift ? g.zw.add(drift) : g.zw).toVar();
    return noise(g.xy.add(floor(at)) as V2, fract(at) as V2, round(size));
  };
  const n = of(a).toVar();
  return mix(n.mul(0.68).add(of(a.mul(0.5)).mul(0.32)), of(a.mul(2)).mul(0.68).add(n.mul(0.32)), w.next).toVar();
}
/** Smoke and cloud. inside: threads in from the billow's own edge. tier alternates its dyes. warm: light from below. */
const billow = (inside: F, tier: F, warm: F): V3 =>
  select(inside.lessThan(1.2), mix(gold, ember, warm.mul(0.5)), mix(select(mod(tier, 2).lessThan(0.5), puff[0], puff[1]), ember, warm.mul(0.6)));
/** Light falls in four steps, as if dyed in. */
const lit = (c: V3, sunlight: F): V3 => c.mul(mix(shade, vec3(1.10, 1.05, 0.96), mix(floor(clamp(sunlight.mul(1.05).add(0.28), 0, 0.99).mul(4)).div(3), sunlight.mul(0.34).add(0.6), uniforms.uDome))); // under the dome nothing throws a shadow
/** The ground in its light. Heights are drawn at their real size, so the cloth has to show them: folds catch the light
 *  as if they were steeper, a little in a street and more from afar, where a range is a crease in the map. Tones are
 *  finer than elsewhere and hatched thread by thread, so gentle country has them too. */
function sunlit(c: V3, n: V3, miles: F, hatch: F): V3 {
  const slope = n.xz.div(max(n.y, 0.05)).toVar(), more = mix(3, 14, smoothstep(3, 11.5, log2(max(miles, 1)))).toVar(); // from 8 miles to 3,000
  const fold = slope.mul(max(1, more.div(length(slope).mul(more.sub(1)).mul(0.7).add(1)))).toVar(); // cliffs are steep enough as they are
  const from = normalize(mix(uniforms.uWvLight, SUN, smoothstep(3, 8, log2(max(miles, 1))))).toVar(); // high up it is a map, lit as maps are
  const tone = dot(normalize(vec3(fold.x, 1, fold.y)), from).sub(from.y).mul(2).add(1); // 1 on level ground
  return c.mul(mix(shade, vec3(1.10, 1.05, 0.96), floor(clamp(tone, 0, 1.3).mul(8).add(hatch.mul(0.7).add(0.15))).div(8)));
}
const is = (b: Node<'int'>, ...list: Biome[]) => list.slice(1).reduce((a, x) => a.or(b.equal(x)), b.equal(list[0]));
const wooded = (b: Node<'int'>) => is(b, Biome.Forest, Biome.Conifer, Biome.Jungle);

/** Sheets of cloth laid over each other along the land's height, 1,000 ft tall times a power of two. x: which sheet, y: 0..1 up it. */
function layers(elev: F, level: F, drift: F, sway: F): V2 {
  const f = elev.div(exp2(level).mul(1000)).add(sway.mul(drift)).add(64).toVar();
  return vec2(floor(f), fract(f)).toVar();
}
/** Farmland from high up: a quilt that nests in one fixed grid, each level four times finer. A piece has its own crop or
 *  takes its parent's, so coming closer only divides pieces and never moves them. level: their side is 4^level miles. */
const quilt = typedHere('wvQuilt', (whole: V2, p: V2, level: F, tilled: F, chill: F) => {
  const side = power(level.mul(2)).toVar(), cell = grid(whole, p, side).toVar(), seed = mod(cell.xy, 512).toVar(), much = farmland.thresholdOf(hash(seed.add(43))).toVar();
  Loop(6, () => { // whose crop grows here
    If(side.greaterThan(100).or(hash(seed.add(31)).greaterThan(0.5)), () => { Break(); });
    side.mulAssign(4);
    cell.assign(grid(whole, p, side));
    seed.assign(mod(cell.xy, 512));
  });
  const crop = farmland.cropOf(farmland.landAt(p.add(float(0.5).sub(cell.zw).mul(side)) as V2), hash(seed.add(5))).toVar();
  return vec4(strips(crop, mod(floor(select(hash(seed.add(9)).greaterThan(0.5), cell.z, cell.w).mul(4)), 2).mul(0.7) as F, chill), smoothstep(much.sub(0.3), much.add(0.3), tilled));
}, { whole: 'vec2', p: 'vec2', level: 'float', tilled: 'float', chill: 'float' }, 'vec4') as (whole: V2, p: V2, level: F, tilled: F, chill: F) => V4;
const strips = (crop: Node<'int'>, dark: F, chill: F): V3 => mix(cropLight(crop, chill), cropDark(crop, chill), dark);
/** Single fields, as src/farmland/plots.ts cuts them: what grows, in strips and ridges as the plough leaves them, and the
 *  hedge, wall or lane round it. Alpha: is it worked? */
const plot = typedHere('wvPlot', (whole: V2, p: V2, size: F, ideal: F, tilled: F, own: F, chill: F, clings: F) => {
  const all = whole.add(floor(p)).toVar(), within = fract(p).toVar() as V2, cell = mod(all, 1024).toVar() as V2, seed = farmland.seedOf(cell).toVar() as any;
  const f = farmland.plotAt(within, seed, farmland.FIELD), FT = 1 / 6000, out = vec4(0).toVar(), balk = balkDye(chill).toVar(), hedge = hedgeDye(chill).toVar();
  If(tilled.greaterThan(farmland.threshold(seed, f.node, f.parcel)), () => {
    const land = farmland.landAt(floor(p).add(0.5) as V2, seed).toVar() as unknown as Node<'int'>, crop = farmland.cropOf(land, farmland.sown(seed, f.node, f.parcel)).toVar() as unknown as Node<'int'>;
    /** 1 where something so wide is many threads across, 0 where it would be lost between them. */
    const plain = (ft: number): F => float(1).sub(smoothstep(ft * FT * 0.16, ft * FT * 0.42, ideal));
    const across = select(f.along, f.inside.y, f.inside.x).toVar(), ft = across.mul(select(f.along, f.size.y, f.size.x)).mul(6000).toVar();
    const grass = crop.equal(farmland.at('pasture')).or(crop.equal(farmland.at('hay'))).or(crop.equal(farmland.at('orchard'))).or(crop.equal(farmland.at('olives'))).toVar();
    const strip = mod(floor(across.mul(4)), 2).mul(farmland.lot(seed, f.node, 7).mul(0.5).add(0.15));
    const ridge = (wide: number): F => { const r = fract(ft.div(wide)).sub(0.5).toVar(); return r.mul(r).mul(4); };
    const tone = strip.add(ridge(33).mul(plain(33)).mul(0.55)).add(ridge(5.5).mul(plain(5.5)).mul(0.5)).mul(select(grass, 0.35, 1)).add(own.sub(0.5).mul(plain(2)).mul(0.3));
    out.assign(vec4(strips(crop, clamp(tone, 0, 1.25) as F, chill), 1));
    // Round it a strip of grass where the plough turns, and then whatever keeps the beasts in or out.
    const near = f.near.mul(6000).toVar(), lane = (f.by as any).lessThan(uint(1 << farmland.PARCEL)), from = select(lane, farmland.LANE, 0).toVar(), edge = near.sub(from).toVar(), least = size.mul(6000 * 0.55).toVar();
    out.rgb.assign(mix(out.rgb, balk, float(1).sub(smoothstep(8, 11, edge)).mul(plain(20))));
    const kind = farmland.fenced(seed, f.by, land).toVar(), line = select(kind.equal(1), hedge, select(kind.equal(2), wall, rail)), half = select(kind.equal(1), 3.5, select(kind.equal(2), 1.3, 0.4));
    If(kind.greaterThan(0).and(edge.lessThan(max(half, least))), () => { out.rgb.assign(mix(out.rgb, line, select(kind.equal(3), plain(4), float(1).sub(smoothstep(0.012, 0.04, ideal)).mul(0.8)))); });
    If(edge.lessThan(0), () => { out.rgb.assign(mix(balk, earth, smoothstep(0.5, 2.5, from.sub(3).sub(abs(near.sub(0)))).mul(0.85).mul(select(near.lessThan(1.4), 0.55, 1)).mul(plain(20)))); });
    // Old snow lies in a drift along the north side of a hedge or a wall, which keeps the noon sun off, and here and there it has melted through.
    If(clings.greaterThan(0.001).and(kind.equal(1).or(kind.equal(2))), () => {
      const g = grid(whole, p, float(1 / 128)).toVar(), h = grid(whole, p, float(1 / 1024)).toVar(), thick = noise(g.xy as V2, g.zw as V2, round(float(1 / 128))).mul(0.75).add(noise(h.xy as V2, h.zw as V2, round(float(1 / 1024))).mul(0.25)).sub(0.36).mul(34).toVar();
      const north = f.inside.y.mul(f.size.y).mul(6000).sub(from).sub(half).toVar(); // feet from the hedge or wall to the south of it
      out.rgb.assign(mix(out.rgb, mix(snowDye[0], snowDye[1], own.mul(0.6)), smoothstep(-0.5, 1, north).mul(float(1).sub(smoothstep(-1.5, 1.5, north.sub(thick)))).mul(plain(14)).mul(clings).mul(0.92)));
    });
  });
  return out;
}, { whole: 'vec2', p: 'vec2', size: 'float', ideal: 'float', tilled: 'float', own: 'float', chill: 'float', clings: 'float' }, 'vec4') as (whole: V2, p: V2, size: F, ideal: F, tilled: F, own: F, chill: F, clings: F) => V4;
/** A little higher up, the pieces of land that lanes run round, each as one. */
const parcels = typedHere('wvParcels', (p: V2, tilled: F, chill: F) => {
  const seed = farmland.seedOf(mod(farmland.uWhole.add(floor(p)), 1024) as V2).toVar() as any, f = farmland.plotAt(fract(p) as V2, seed, farmland.PARCEL), much = farmland.thresholdOf(farmland.lot(seed, f.parcel, 1));
  const crop = farmland.cropOf(farmland.landAt(floor(p).add(0.5) as V2, seed), farmland.lot(seed, f.parcel, 3)).toVar() as unknown as Node<'int'>;
  return vec4(strips(crop, mod(floor(select(f.along, f.inside.y, f.inside.x).mul(4)), 2).mul(0.6) as F, chill), smoothstep(much.sub(0.3), much.add(0.3), tilled));
}, { p: 'vec2', tilled: 'float', chill: 'float' }, 'vec4') as (p: V2, tilled: F, chill: F) => V4;
/** How much is left of a snow that has nearly gone: most at a tenth, and none once it lies deep. */
const lingering = (snow: F): F => smoothstep(0.02, 0.12, snow).mul(float(1).sub(smoothstep(0.16, 0.45, snow))) as F;
/** Lays the fields over a ground's colour. */
function farm(s: Surface, w: Weave, c: V3, much: F) {
  const here = clamp(w.mid(s.tilled!(float(0), float(0))), 0, 1).toVar();
  If(here.greaterThan(0.01), () => {
    // Fields go by the map's own miles, as what stands in them does. The quilt runs on across the map's seam.
    const p = w.at.add(farmland.bent(farmland.uWhole, w.at)).toVar() as V2, high = w.at.add(farmland.bent(w.whole, w.at)).toVar() as V2, level = clamp(log2(max(s.viewMiles, 0.01).div(20)).div(2), -2, 3).toVar(), k = floor(level).toVar(), t = smoothstep(0.35, 1, level.sub(k)).toVar(), out = vec4(0).toVar();
    const lay = (f: V4, part: F) => { out.addAssign(vec4(f.rgb.mul(f.a), f.a).mul(part)); };
    const at = (k: F, part: F) => { lay(select(k.lessThan(-0.5), parcels(p, here, unsown), quilt(w.whole, high, k, here, unsown)) as unknown as V4, part); };
    If(k.lessThan(-1.5), () => {
      // What holds a little way into the field holds for all of it: see Tilth.raster().
      const f = farmland.plotAt(fract(p) as V2, farmland.seedOf(mod(farmland.uWhole.add(floor(p)), 1024) as V2), farmland.FIELD), to = vec2(0.5).sub(f.inside).mul(f.size).toVar();
      to.mulAssign(min(1, float(0.018).div(max(length(to), 1e-6))));
      lay(plot(farmland.uWhole, p, w.size, w.ideal, s.tilled!(to.x, to.y), w.hatch, unsown, clung), float(1).sub(t));
    }).Else(() => { at(k, float(1).sub(t)); });
    If(t.greaterThan(0), () => { at(k.add(1), t); });
    c.assign(mix(c, out.rgb.div(max(out.a, 1e-4)), out.a.mul(much)));
  });
}
/** A pattern that comes in sizes: drawn at the size for this distance, and fading to the next one so that no ring shows. */
function sized(level: F, from: number, draw: (level: F) => V3): V3 {
  const l = level.toVar(), k = floor(l).toVar(), t = smoothstep(from, 1, l.sub(k)).toVar(), c = draw(k).toVar();
  If(t.greaterThan(0), () => { c.assign(mix(c, draw(k.add(1)), t)); });
  return c;
}
/** A wood: rows of overlapping crowns, eight threads wide. */
function wood(up: V3, down: V3, w: Weave, sheet: F, turns: F): V3 {
  const id = w.small, row = floor(id.y.div(4));
  const c = vec2(mod(id.x.add(mod(row, 2).mul(4)), 8).sub(3.5), mod(id.y, 4)).toVar();
  const top = sqrt(max(0, float(1).sub(c.x.mul(c.x).div(15)))).mul(4).toVar(); // the crown's edge above this thread's column
  const leaf = mix(down, up, select(mod(sheet, 2).lessThan(0.5), 0.25, 0.7)).toVar();
  // Each crown turns by itself.
  const own = hash(mod(vec2(floor(id.x.add(mod(row, 2).mul(4)).div(8)), row), 512).add(29)).toVar();
  leaf.assign(mix(leaf, mix(autumn[0], autumn[1], fract(own.mul(7))).mul(0.8), turns.mul(smoothstep(0.15, 0.6, own)).mul(0.8)));
  return select(c.y.greaterThan(top.sub(0.4)), down.mul(0.86),                  // the shade of the row behind
    select(c.y.greaterThan(top.sub(1.5)), leaf.mul(1.22), leaf));               // its lit rim
}

/** One ground's sheets. */
function layer(b: Node<'int'>, w: Weave, elev: F, level: F, drift: F): V3 {
  const chill = select(wooded(b), bared, cold).toVar() as F, c = vec3(0).toVar(), up = light(b, chill).toVar(), down = dark(b, chill).toVar(), high = is(b, Biome.Rock, Biome.Hills, Biome.Snow).toVar();
  const sheet = layers(elev, level, drift, select(high, 0.5, 2.6) as unknown as F);
  // The sheet above throws a shadow on the one below, as in the sky.
  const fall = float(1).sub(smoothstep(0.80, 1, sheet.y).mul(0.2)).toVar();
  If(wooded(b), () => { c.assign(wood(up, down, w, sheet.x, select(is(b, Biome.Forest), turning, 0) as unknown as F).mul(fall)); })
    .Else(() => {
      If(is(b, Biome.Rock).and(elev.add(drift.sub(0.5).mul(1500)).greaterThan(9000)), () => { up.assign(plum[0]); down.assign(plum[1]); });
      const step3 = mod(sheet.x, 3).toVar(); // three tones by turns, so sheets read apart without shouting
      c.assign(mix(up, down, select(high, mod(sheet.x, 2), select(step3.lessThan(0.5), 0, select(step3.lessThan(1.5), 0.9, 0.45)))).mul(fall));
    });
  return c;
}
/** What ails the Blight, over a ground's own dye. Blotches spread as closed rings, one dye inside the other: livid red, yellow,
 *  black, and a pale swelling in the worst of them. Poisoned veins run between. They swell and sink as one watches (TGS 22),
 *  each by its own clock. No line marks where it begins (TGS 22): `share` is how far the Blight holds a place, and the ground
 *  takes a cast and then a spot or two long before it is lost. Returns how brightly a vein shines by itself at night. */
function fester(c: V3, w: Weave, miles: F, share: F): F {
  const held = smoothstep(0, 0.9, share).toVar(), spare = float(1).sub(held).mul(0.17).toVar();
  const where = swell(w, 64, float(5.5)), breath = sin(uTime.mul(0.35).add(where.mul(40))).mul(0.5).add(0.5).toVar(), worst = where.sub(0.5).mul(0.34).toVar();
  const ill = swell(w, 16).add(w.row.sub(0.5).mul(0.05)).add(breath.mul(0.03)).add(worst).sub(spare).toVar(), fleck = swell(w, 4, float(9.5)).add(worst.mul(0.6)).sub(spare.mul(0.5)).toVar();
  const run = swell(w, 32, float(17.5)).toVar(), vein = abs(run.sub(0.5)).toVar(), pulse = sin(run.mul(9).add(where.mul(60)).sub(uTime.mul(0.8))).mul(0.5).add(0.5);
  const strong = mix(0.8, 0.5, smoothstep(0.5, 12, miles)).toVar(); // from afar it is a cast over the land, more than spots
  c.assign(mix(c, light(Biome.Blight), float(1).sub(held).mul(smoothstep(0, 0.45, share)).mul(0.7)));
  c.assign(mix(c, sick.bruise, smoothstep(0.42, 0.66, ill).mul(0.5)));
  If(vein.lessThan(0.011).and(ill.greaterThan(0.42)), () => { c.assign(mix(c, sick.livid, strong.mul(0.8))); });
  If(ill.greaterThan(0.68), () => {
    c.assign(mix(c, select(ill.lessThan(0.69), sick.livid, select(ill.lessThan(0.745), sick.yellow, select(ill.lessThan(0.87), sick.black, sick.wax))), strong));
  }).ElseIf(fleck.greaterThan(0.83), () => { c.assign(mix(c, select(fleck.greaterThan(0.87), sick.black, sick.yellow), strong)); });
  return float(1).sub(smoothstep(0.003, 0.011, vein)).mul(smoothstep(0.42, 0.52, ill)).mul(pulse.mul(0.5).add(0.1)) as F;
}
/** Nothing lives in the Blasted Lands. Dust lies over bare rock in drifts, and the ground is cracked through. */
function shatter(c: V3, w: Weave) {
  const lie = swell(w, 64, float(9.5)).toVar(), broken = abs(swell(w, 32, float(3.5)).sub(0.5)).toVar(), finer = abs(swell(w, 16, float(21.5)).sub(0.5)).toVar();
  c.assign(mix(c, dust, smoothstep(0.52, 0.56, lie).mul(0.55)));
  If(broken.lessThan(0.018).or(finer.lessThan(0.016).and(lie.lessThan(0.5))), () => { c.assign(crack); });
}
function yarn(b: Node<'int'>, w: Weave, elev: F, base: V3, miles: F, drift: F): V3 {
  const c = vec3(0).toVar();
  If(is(b, Biome.Beach), () => { c.assign(pow(max(base, 0), vec3(0.4545))); }) // sand; roads come this way too
    .Else(() => {
      c.assign(sized(clamp(log2(max(miles, 1).div(14)).div(1.7).add(1), 0, 3), 0.5, (level) => layer(b, w, elev, level, drift)));
    });
  return c;
}

function terrain(s: Surface): V4 {
  const w = weave(s);
  const fares = s.part ? weatherAt(s.part) : { land: vec4(0), more: vec4(0), line: float(1e6), caps: float(0), cool: float(1) }, snow = fares.land.w, parch = fares.more.x, dry = fares.more.z;
  cold.assign(fares.land.x); bared.assign(fares.land.y); unsown.assign(fares.land.z); turning.assign(fares.more.y.mul(float(1).sub(bared.mul(0.4)))); clung.assign(lingering(snow));
  const elev = w.mid(s.elevFt), mixB = clamp(w.mid(s.biomeMix), 0, 1), trees = w.mid(s.trees), shore = w.mid(s.shore), n = normalize(w.mid(s.broad)), steep = w.steep(s.shore);
  const drift = swell(w, 32), ruffle = swell(w, 8).sub(0.5).add(w.row.sub(0.5).mul(0.10)).toVar();
  // Two grounds meet along one soft, stepped edge. The rule looks the same from either side of it.
  const ordered = s.biomeA.lessThan(s.biomeB).toVar(), low = select(ordered, s.biomeA, s.biomeB), high = select(ordered, s.biomeB, s.biomeA);
  const first = select(ordered, float(1).sub(mixB), mixB).greaterThan(ruffle.mul(0.55).add(0.5)).toVar();
  const b = select(first, low, high).toVar() as unknown as Node<'int'>, rest = select(first, high, low).toVar() as unknown as Node<'int'>;
  // From very high up only real forests are worth a shape of their own, and small fields sink into the grass.
  const far = smoothstep(120, 700, s.viewMiles).toVar(), cover = trees.sub(0.35).sub(ruffle.mul(0.25)).sub(far.mul(0.25)).toVar();
  If(cover.lessThan(far.sub(1).mul(0.6)).and(wooded(b)), () => {
    (b as any).assign(select(wooded(rest).or(rest.lessThanEqual(Biome.Beach)), int(Biome.Grassland), rest));
  });
  If(is(b, Biome.Farmland), () => { (b as any).assign(int(Biome.Grassland)); }); // the fields themselves are laid over whatever they were won from
  // Where snow lies on the mountains by the story's date. Its edge is torn by swells of fixed sizes, so that it stays put while one flies, and
  // it reaches lower on slopes that the noon sun never sees. A long winter brings it down, and the drought lays rock bare that the bake drew white.
  const capped = float(0).toVar();
  If(elev.greaterThan(fares.line.mul(0.5)).and(fares.caps.greaterThan(0.001).or(dry.greaterThan(0.001).and(is(b, Biome.Snow)))), () => {
    const torn = (size: number): F => { const g = grid(w.whole, w.at, float(size)).toVar(); return mix(0, noise(g.xy as V2, g.zw as V2, round(float(size))).sub(0.5), float(1).sub(smoothstep(0.25, 0.6, w.ideal.div(size)))) as F; };
    const over = elev.div(fares.line).sub(1).add(torn(8).mul(0.35)).add(torn(2).mul(0.45)).add(torn(0.5).mul(0.35)).add(torn(1 / 16).mul(0.2)).add(n.z.mul(-0.5)).sub(smoothstep(0.1, 0.5, s.slope).mul(0.3)).add(w.hatch.sub(0.5).mul(0.05)).toVar();
    capped.assign(smoothstep(-0.015, 0.025, over).mul(smoothstep(0, 0.2, fares.caps)));
    If(is(b, Biome.Snow).and(over.lessThan(0)).and(dry.greaterThan(fares.caps)), () => { (b as any).assign(int(Biome.Rock)); });
  });
  const c = yarn(b, w, elev, s.baseColor, s.viewMiles, drift);
  // Woods on other ground: closed copses with a dark hem.
  If(wooded(b).or(is(b, Biome.Beach)).not().and(trees.greaterThan(0.12)).and(cover.greaterThan(0)), () => {
    c.assign(select(cover.lessThan(0.03), dark(Biome.Forest, bared).mul(0.8), wood(select(is(b, Biome.Blight), sick.crown, light(Biome.Forest, bared)), select(is(b, Biome.Blight), sick.under, dark(Biome.Forest, bared)), w, floor(drift.mul(5)), select(is(b, Biome.Blight), 0, turning) as unknown as F)));
  });
  if (s.tilled) If(is(b, Biome.Beach).not(), () => { farm(s, w, c, float(1).sub(far.mul(0.5)).mul(select(is(b, Biome.City), float(1).sub(smoothstep(8, 24, s.viewMiles)), 1))); }); // from afar a city is a city, fields within its walls or not
  // What the land wears over its dyes. Towns are swept, and where nothing grows the weather changes little.
  const open = b.greaterThan(Biome.Beach).and(is(b, Biome.Desert, Biome.Blight, Biome.BlastedLands, Biome.Snow, Biome.Ice).not()).toVar();
  If(open.and(b.notEqual(Biome.City)), () => { c.assign(mix(c, c.mul(one(land.parched)).mul(1.06), parch.mul(0.9))); });
  // The last of an old snow (EotW 1, 13, 23), where trees or a slope to the north keep the sun off, and in hollows too small for the land to show.
  // Its patches are of fixed sizes, from drifts of 20 ft to folds a mile wide. Each size gives out where threads grow too wide for it,
  // and the edge softens by as much, so that from high up the same snow is a pale cast over the same ground.
  If(clung.greaterThan(0.001).and(open).and(b.notEqual(Biome.City)), () => {
    const shady = clamp(n.z.negate().mul(3.2), 0, 1).mul(0.2).add(clamp(n.z.mul(3.2), 0, 1).mul(-0.14)).add(smoothstep(0.05, 0.6, trees).mul(0.1)).toVar();
    const lie = float(0).toVar(), lost = float(0.012).toVar();
    for (const [size, share] of [[2, 0.14], [1 / 2, 0.3], [1 / 16, 0.28], [1 / 64, 0.2], [1 / 256, 0.12]]) {
      const part = float(1).sub(smoothstep(0.2, 0.5, w.ideal.div(size))).toVar();
      If(part.greaterThan(0), () => { const g = grid(w.whole, w.at, float(size)).toVar(); lie.addAssign(noise(g.xy as V2, g.zw as V2, round(float(size))).sub(0.5).mul(share).mul(part)); });
      lost.addAssign(float(1).sub(part).mul(share * 0.13));
    }
    // From above, crowns hide some of what lies under them, and evergreens most of it.
    const crowned = mix(1, select(is(b, Biome.Conifer), 0.35, 0.65), smoothstep(0.1, 0.6, s.viewMiles).mul(select(wooded(b), 1, smoothstep(0, 0.1, cover))));
    const lies = smoothstep(lost.negate(), lost, lie.add(shady).add(w.hatch.sub(0.5).mul(0.03)).sub(0.2)).toVar();
    // Here and there a scrap of it is left in the open, 30 to 80 ft across.
    const near = float(1).sub(smoothstep(0.15, 0.4, w.ideal.mul(128))).toVar();
    If(near.greaterThan(0), () => {
      const g = grid(w.whole, w.at, float(1 / 64)).toVar(), h = grid(w.whole, w.at, float(1 / 512)).toVar();
      const scrap = noise(g.xy as V2, g.zw as V2, round(float(1 / 64))).mul(0.78).add(noise(h.xy as V2, h.zw as V2, round(float(1 / 512))).mul(0.22));
      lies.assign(max(lies, smoothstep(0.7, 0.715, scrap.add(shady.mul(0.5))).mul(near)));
    });
    c.assign(mix(c, mix(snowDye[0], snowDye[1], w.hatch.mul(0.5).add(drift.mul(0.3))), lies.mul(clung).mul(0.9).mul(crowned)));
  });
  // A deep winter. Under leafless crowns half of it shows from above, and the wind keeps steep slopes bare. Hollows and furrows come through.
  const deep = max(smoothstep(0.14, 0.6, snow), capped).toVar();
  If(deep.greaterThan(0).and(open.or(is(b, Biome.Snow).and(capped.greaterThan(0)))), () => {
    const lie = swell(w, 16).sub(0.5).mul(0.5).add(w.hatch.sub(0.5).mul(0.25)), woody = max(smoothstep(0, 0.1, cover), select(wooded(b), 1, 0)).toVar();
    const lies = select(is(b, Biome.City), 0.62, mix(0.92, 0.5, woody)).sub(smoothstep(0.35, 0.8, s.slope).mul(0.6)).add(lie.mul(0.5)).toVar();
    const under = clamp(dot(c, vec3(0.3, 0.6, 0.1)).mul(1.1).add(0.52), 0.75, 1.08);
    c.assign(mix(c, mix(snowDye[0], snowDye[1], clamp(drift.add(lie), 0, 1).mul(0.8)).mul(under), clamp(lies, 0, 0.9).mul(deep)));
  });
  const rot = float(0).toVar();
  const blight = select(s.biomeA.equal(Biome.Blight), select(s.biomeB.equal(Biome.Blight), 1, float(1).sub(mixB)), select(s.biomeB.equal(Biome.Blight), mixB, 0)).toVar() as unknown as F;
  If(blight.greaterThan(0.02).and(b.greaterThan(Biome.Beach)).and(b.notEqual(Biome.BlastedLands)), () => { rot.assign(fester(c, w, s.viewMiles, blight)); }).ElseIf(is(b, Biome.BlastedLands), () => { shatter(c, w); });
  shine.assign(select(is(b, Biome.City), mix(0.3, 0.75, smoothstep(1, 30, s.viewMiles)), rot)); // its lamps run together from afar
  // Every eighth row stays undyed linen where the map is a guess.
  If(mod(w.id.y, 8).lessThan(0.5), () => { c.assign(mix(c, linen, s.guess.mul(dot(c, vec3(0.3, 0.6, 0.1)).mul(0.17).add(0.03)))); });
  // A gold thread is couched along every coast.
  If(abs(s.shore).lessThan(7.4).and(steep.greaterThan(0)).and(abs(shore).div(steep).lessThan(w.size.mul(1.3))).and(b.notEqual(Biome.Beach)), () => { c.assign(gold); shine.assign(0.55); });
  if (s.ways) {
    // Near by each thread is of one dye, so that a road frays into the grass. Further off threads are wider than a path, which keeps its own edge.
    const fine = float(1).sub(smoothstep(0.0004, 0.0012, w.size)).toVar(), { lie, wet, stone, garden } = s.ways(w.to.mul(fine), w.hatch.sub(0.5).mul(2).mul(fine)), worn = swell(w, 24).sub(0.5).mul(0.08).add(1).toVar();
    If(dot(lie, vec4(1)).add(wet).add(stone.x).add(garden.x).greaterThan(0.002), () => {
      const soil = select(is(b, Biome.BlastedLands), mix(dust, dirt, 0.2), dirt), fallen = mix(snowDye[0], snowDye[1], 0.4), grass = mix(mix(light(Biome.Grassland), dark(Biome.Grassland), drift.mul(0.5).add(0.15)), fallen, deep.mul(0.84)), trodden = mix(light(Biome.City), dark(Biome.City), 0.35);
      // Where its stones stand, what shows is the earth in their joints.
      const street = mix(flags.mul(pow(stone.y.div(max(stone.x, 0.001)), 1 / 2.2)), dark(Biome.City).mul(0.8), float(0.6).sub(smoothstep(0.008, 0.035, s.viewMiles).mul(0.6)));
      // Small water runs in slow sheets, and is darkest at its banks.
      const sheet = sin(swell(w, 24, uTime.mul(0.03)).mul(22).sub(uTime.mul(0.5))).mul(0.5).add(0.5), stream = mix(dark(Biome.Shallows), light(Biome.Shallows), sheet.mul(0.6).mul(smoothstep(0.5, 1, wet)).add(0.1)).toVar();
      // In the long heat small streams dry out, and in the deep winter they freeze.
      stream.assign(mix(mix(stream, mix(mud[0], mud[1], sheet.mul(0.5)), dry.mul(0.9)), mix(iceDye[0], iceDye[1], sheet), deep.mul(0.85)));
      // At the end of a winter the ice has broken, and a torn rim of it clings to either bank.
      stream.assign(mix(stream, mix(iceDye[0], snowDye[0], w.hatch.mul(0.5)), float(1).sub(smoothstep(0.5, 0.75, wet.add(swell(w, 8).sub(0.5).mul(0.9)))).mul(clung).mul(float(1).sub(blight)).mul(0.85)));
      // Each yard keeps to the dye of what grows in it.
      const row = (n: Grows, of: Biome, rest: V3, more = of) => select(garden.y.lessThan(n + 0.5), mix(light(more), dark(of), drift.mul(0.5).add(0.15)), rest) as unknown as V3;
      const beds = mix(row(Grows.Grass, Biome.Grassland, row(Grows.Crops, Biome.Farmland, row(Grows.Greens, Biome.Forest, row(Grows.Herbs, Biome.Steppe, row(Grows.Roots, Biome.Hills, select(garden.y.lessThan(Grows.Bare + 0.5), trodden.mul(0.9), trodden.mul(0.3)) as unknown as V3)), Biome.Grassland))).mul(garden.z.mul(0.18).add(0.84)), fallen, deep.mul(0.84));
      c.assign(c.mul(max(0, float(1).sub(dot(lie, vec4(1))).sub(wet).sub(stone.x).sub(garden.x))).add(beds.mul(garden.x)).add(stream.mul(wet)).add(grass.mul(lie.x)).add(mix(trodden, snowDye[1], deep.mul(w.hatch.mul(0.3).add(0.45))).mul(lie.y).add(mix(soil, snowDye[1], deep.mul(0.4)).mul(lie.z)).add(paved.mul(lie.w)).add(street.mul(stone.x)).mul(worn)));
    });
  }
  const shown = sunlit(c, n, s.viewMiles, w.hatch).mul(w.bright).toVar();
  if (s.bare) unfinished(s.bare, w, shown);
  return vec4(lin(shown.mul(1.05)), 1);
}
/** Where nothing is known the weft gives out row by row, and leaves the bare warp on the loom. All of it is tied off at the pole. */
function unfinished({ much, round, lap }: NonNullable<Surface['bare']>, w: Weave, c: V3) {
  If(much.greaterThan(0).and(hash(vec2(w.small.y, 19)).lessThan(much.mul(1.02))), () => {
    // A power of two of threads goes round, and fewer towards the pole, where they join in pairs.
    const warp = (size: F): V3 => {
      const count = exp2(clamp(floor(log2(max(lap, 1).div(size))), 3, 16)).toVar(), at = round.mul(count).toVar(), f = fract(at).sub(0.5).mul(2).toVar(), id = floor(at).toVar();
      const line = float(1).sub(smoothstep(0.42, 0.62, abs(f))), own = hash(vec2(mod(id, 512), 23)).mul(0.22).add(0.8);
      return mix(one(skyDyes[5]), select(mod(id, 8).lessThan(0.5), gold, linen).mul(own).mul(float(1).sub(f.mul(f).mul(0.7))), line) as V3;
    };
    shine.assign(0);
    c.assign(mix(warp(w.size.mul(1.6)), warp(w.size.mul(3.2)), w.next));
    If(lap.lessThan(260), () => { c.assign(gold.mul(w.bright)); });
  });
}

function water(s: Surface, depthFt: F, flow: F): V4 {
  const w = weave(s), off = max(0, w.mid(s.shore).negate()).toVar(), run = w.mid(flow), steep = w.steep(s.shore), flows = flow.greaterThan(0).toVar();
  const up = light(s.biomeA).toVar(), down = dark(s.biomeA).toVar(), c = vec3(0).toVar();
  /** Sheets laid over each other, two dyes by turns. r counts them. */
  const laid = (r: F): V3 => {
    const f = fract(r).toVar(), sheet = select(mod(floor(r), 2).lessThan(0.5), 0.1, 0.72) as unknown as F;
    return mix(down, up, sheet).mul(float(1).sub(smoothstep(0.8, 1, f).mul(0.16)).add(float(1).sub(smoothstep(0, 0.14, f)).mul(0.1))); // a lit crest, and the shade of the next sheet
  };
  If(flows, () => {
    /** Lines along the banks, a few threads across, that the current bends. */
    const stream = (wide: F): V3 => {
      const bend = sin(run.div(max(wide, 0.001)).mul(1.1).sub(uTime.mul(0.9))); // miles from the source are only known to a foot
      const f = fract(off.div(wide).add(bend.mul(0.3))).toVar();
      return select(f.lessThan(0.45), down, select(f.lessThan(0.88), up, mix(up, foam, 0.6))) as unknown as V3;
    };
    // Seen edge-on such lines clash with the screen's own rows, in great wavy bands. There the water lies in broad sheets.
    const clear = mix(w.seen(w.size.mul(0.8)), w.seen(w.size.mul(1.6)), w.next);
    c.assign(mix(laid(swell(w, 32, uTime.mul(0.006)).mul(4)), mix(stream(w.size.mul(4)), stream(w.size.mul(8)), w.next), clear));
  }).Else(() => {
    // Broad sheets, as on land. Along a coast they follow it. A few sheets out they no longer count the miles to it: the
    // ground knows those only roughly, and a slip would show as fringes. World-sized views would show the pattern space
    // repeating, so there the open sea lies calm.
    const out = clamp(off.div(w.ideal.mul(9)), 0, 1).toVar(), calm = smoothstep(250, 1100, s.viewMiles).toVar();
    const r = float(1).sub(out).mul(float(1).sub(out)).mul(-1.6).add(swell(w, 32, uTime.mul(0.006)).sub(0.5).mul(float(1).sub(calm)).mul(out.mul(3).add(1))).add(8.5).toVar();
    const rows = (y: F) => select(mod(y, 8).lessThan(1), 1, hash(vec2(mod(y, 512), 7)).mul(0.25)) as unknown as F;
    c.assign(laid(r));
    c.assign(mix(c, mix(down, up, mix(rows(w.id.y), rows(floor(w.id.y.div(2))), w.next)), calm.mul(out)));
  });
  if (s.part) {
    const { land: cover, more, cool } = weatherAt(s.part), cold = cover.w.mul(cool).toVar(), away = off.sub(w.hatch.sub(0.5).mul(w.size)).toVar();
    // A river shrinks between banks of mud (TFoH 49, LoC 1). How wide they are is ours: the farther from its source, the wider.
    // Where the river has been dammed (AMoL 37) the mud reaches nearly to its middle, 0.07 miles from either bank.
    const bank = max(more.z.mul(mix(0.005, 0.045, smoothstep(20, 600, run))), more.w.mul(0.058)).toVar();
    If(flows.and(away.lessThan(bank)), () => { c.assign(mix(mud[0], mud[1], smoothstep(0.1, 1, away.div(bank)))); });
    // At the end of a winter a rim of ragged ice is left along their shores, and in the north along the banks of rivers (EotW 18, 20).
    const rim = lingering(cold).toVar();
    If(rim.greaterThan(0.001).and(s.biomeA.equal(Biome.Lake).or(flows)), () => {
      const g = grid(w.whole, w.at, float(1 / 32)).toVar(), h = grid(w.whole, w.at, float(1 / 256)).toVar(), torn = noise(g.xy as V2, g.zw as V2, round(float(1 / 32))).mul(0.7).add(noise(h.xy as V2, h.zw as V2, round(float(1 / 256))).mul(0.3));
      const reach = torn.sub(0.3).mul(select(flows, 0.014, 0.07)).toVar();
      c.assign(mix(c, mix(iceDye[0], snowDye[0], w.hatch.mul(0.6)), float(1).sub(smoothstep(-0.0008, 0.0008, off.sub(reach))).mul(w.seen(float(0.02))).mul(rim).mul(0.9)));
    });
    // Lakes freeze from their shores (TPoD 17).
    If(s.biomeA.equal(Biome.Lake).and(flows.not()).and(cold.greaterThan(0.14)), () => { c.assign(mix(c, mix(iceDye[0], iceDye[1], w.hatch), smoothstep(0.14, 0.6, cold).mul(float(1).sub(smoothstep(0.4, 1.2, off))).mul(0.9))); });
  }
  shine.assign(0);
  c.mulAssign(float(1).sub(clamp(depthFt.div(9000), 0, 1).mul(0.22)));
  If(flows.not().and(off.lessThan(w.size.mul(1.1))).and(steep.greaterThan(0.2)), () => { c.assign(foam); shine.assign(0.25); });
  return vec4(lin(c.mul(w.bright).mul(1.08)), 1);
}

/** What the hour does to a dye, as a multiplier, where the Wheel stands this high (the sine of its height). From high up night
 *  lies in sheets, but in a street, which has one hour all over, it comes on smoothly. It stays light enough to read the map by. */
function hourDye(high: F): V3 {
  const day = smoothstep(-0.24, 0.1, high).toVar(), low = smoothstep(-0.2, -0.02, high).mul(float(1).sub(smoothstep(0.02, 0.26, high)));
  return mix(one(hours.night), vec3(1), mix(day, floor(day.mul(7).add(0.5)).div(7), uniforms.uWvHeight.mul(0.7))).mul(mix(vec3(1), one(hours.low), low.mul(0.75))).mul(mix(vec3(1), one(storm.light), uniforms.uStorm)).mul(mix(vec3(1), one(overcast.light), uniforms.uGloom)).add(uniforms.uFlash.mul(0.5)) as V3;
}
/** How high the Wheel stands over a place seen from the camera, as a sine. */
function wheelOver(miles: F, dir: V3): F {
  return globe ? dot(normalize(dir.mul(miles).add(vec3(0, globe.uniforms.uAt.z.add(globe.radius), 0))), uniforms.uWheelDir) : float(1);
}
function haze(color: V3, miles: F, dir: V3): V3 {
  const far = miles.div(uniforms.uWvHazeMiles).toVar(), f = smoothstep(0.12, 1, far).mul(0.82).add(smoothstep(1, 2.2, far).mul(0.18)).toVar();
  const high = wheelOver(miles, dir).toVar(), hour = lin(mix(hourDye(high), veil.light, uniforms.uDome) as V3).toVar(), lamps = shine.mul(float(1).sub(smoothstep(-0.16, 0.04, high)));
  const seen = mix(color.mul(mix(hour, vec3(1), lamps)), lin(hazeDye.mul(lastThread)).mul(hour), mix(f, floor(f.mul(7).add(0.5)).div(7), 0.7)).toVar(); // it thickens sheet by sheet
  // The Blight's air is hot, damp and heavy (EotW 48). That it hides things within a few miles is ours.
  // Rain and snow hide what is miles off, as the clouded sky does behind it.
  const wet = float(1).sub(exp2(miles.mul(-0.4))).mul(uniforms.uFall).toVar();
  seen.assign(mix(seen, lin(one(overcast.sheets[0]).mul(lastThread)).mul(hour), mix(wet, floor(wet.mul(6).add(0.5)).div(6), 0.7).mul(0.75)));
  const reek = float(1).sub(exp2(miles.mul(-0.42))).mul(uniforms.uFoul).toVar();
  const foul = mix(seen, lin(reekDye.mul(lastThread)).mul(hour), mix(reek, floor(reek.mul(6).add(0.5)).div(6), 0.7).mul(0.62));
  return mix(foul, lin(thick()).mul(hour), uniforms.uBlind.mul(float(1).sub(exp2(miles.mul(-700))))) as V3; // in the thick of a fog an arm's length is all there is
}

const S = 0.0085, WHEEL = 1.35, MOON = 0.115; // radians across a thread of the sky, how large the Wheel is, and from the moon's middle to its edge
/** A thread of a cloth that closes round the sky, by angles round its pole and up from its middle: how bright, a random
 *  number of its own, its middle and its place in the weave. */
function skyCloth(az: F, el: F) {
  // Each row holds a whole number of threads, so the cloth closes on itself and doesn't pinch overhead.
  const row = floor(el.div(S)), across = float(TAU).div(max(6, floor(cos(row.add(0.5).mul(S)).mul(Math.PI / S)).mul(2))).toVar();
  const k = cloth(vec2(fract(az.div(TAU)).mul(TAU).div(across), el.div(S))).toVar(), id = k.yz, small = mod(id, 512).toVar(), own = hash(small.add(3)).toVar();
  return { bright: k.x.mul(own.mul(0.14).add(0.93)).toVar(), own, at: id.add(0.5).mul(vec2(across, S)).toVar(), small };
}
/** The sky is two cloths. The glow lies round the edge of the world, in the colours of the hour there. The stars, the Wheel
 *  and the moon are woven into the other, which turns behind it by the clock alone. */
function sky(dir: V3): V3 {
  const { uWheelDir: to, uSkyRight: right, uSkyUp: top, uWvHeight } = uniforms, turned = globe ? globe.uniforms.uTurned : float(0), dip = globe ? globe.uniforms.uDip : float(0);
  const low = skyCloth(atan(dir.x, dir.z.negate()).sub(turned), asin(clamp(dir.y, -1, 1))), bright = low.bright.toVar(), c = vec3(0).toVar();
  const over = low.at.y.add(dip); // above the horizon, which sinks as one climbs away from a globe
  const az = low.at.x.add(turned), level = vec3(sin(az), 0, cos(az).negate()).toVar();
  // How high the Wheel stands over the edge of the world on that side. Near the ground the whole sky shares one hour, but the Wheel's side is ahead.
  const edgeHigh = to.y.mul(cos(dip)).add(dot(level, to).mul(sin(dip))).toVar();
  const ahead = dot(level, to).mul(min(1, cos(low.at.y).mul(4))).mul(float(1).sub(uWvHeight)).mul(0.13), high = edgeHigh.add(ahead).toVar();
  const dusk = smoothstep(-0.34, -0.06, high).toVar(), full = smoothstep(0.2, 0.42, high).mul(float(1).sub(uWvHeight)).toVar(), dark = float(1).sub(dusk).toVar();
  const clear = (i: number): V3 => mix(mix(night[i], sheets[i], i > 3 ? max(dusk, uWvHeight) : dusk), noon[i], full) as V3; // out in space the sky has no hour
  const storming = uniforms.uStorm, clouded = uniforms.uGloom, hued = (i: number): V3 => mix(mix(clear(i), lidded[i].mul(mix(0.42, 1, dusk)), clouded.mul(0.94)), gloom[i].mul(mix(0.6, 1, dusk)), storming.mul(0.94)) as V3;
  c.assign(hued(0));
  const reek = uniforms.uFoul.mul(float(1).sub(smoothstep(-0.05, 0.42, over))).mul(0.62).toVar(); // foul air lies low: overhead the sky stays clean (EotW 49)
  If(over.lessThan(0), () => { c.assign(hazeDye.mul(hourDye(edgeHigh))); }).Else(() => {
    // Hills of cloud, one sheet of cloth over the next. From high up they sink towards the horizon. They go by where round the
    // world they are, so that they change little by little on the way round it.
    const by = (globe ? transpose(globe.uniforms.uAxes as any).mul(level) : level).toVar() as V3;
    const drift = uTime.mul(0.004), height = uWvHeight.mul(1.6).add(1), wave = (x: number, y: number, z: number, t: F | number) => sin(dot(by, vec3(x, y, z)).add(t));
    const b = over.mul(height).add(wave(8, 5, 7, drift).mul(0.035)).add(wave(17, -14, 21, drift.mul(-2)).mul(0.02)).add(wave(-4, 6, 3, 2).mul(0.012))
      // Over Shayol Ghul the clouds roil, like a sea turned over.
      .add(sin(dot(by, vec3(13, 9, -11)).add(over.mul(9)).add(uTime.mul(0.11))).mul(0.06).add(sin(dot(by, vec3(-23, 6, 19)).sub(over.mul(17)).sub(uTime.mul(0.17))).mul(0.035)).mul(storming).mul(smoothstep(0, 0.2, over))).toVar(), edge = float(-1).toVar();
    [0.035, 0.10, 0.21, 0.36, 0.62].forEach((from, i) => If(b.greaterThan(from), () => { c.assign(hued(i + 1)); edge.assign(from); }));
    If(edge.greaterThan(0), () => { c.mulAssign(mix(0.72, 1, smoothstep(0, 0.035, b.sub(edge)))); }); // the shadow of the sheet in front
    const lid = c.toVar(), weft = bright.toVar();
    const x = dot(dir, right), y = dot(dir, top), z = dot(dir, to), far = skyCloth(atan(x, z), asin(clamp(y, -1, 1)));
    If(b.greaterThan(0.62), () => { bright.assign(far.bright); });
    const chance = hash(far.small.add(11)).toVar(), lit = select(chance.greaterThan(0.9975), float(1).sub(full), dark).toVar(); // more of them by night
    If(chance.greaterThan(0.9945).and(b.greaterThan(mix(0.38, 0.16, dark))), () => { c.assign(mix(c, star.mul(sin(uTime.add(far.own.mul(40))).mul(0.2).add(0.8)), lit)); bright.assign(far.bright); });
    // The Wheel: seven spokes, turning.
    const mid = vec3(cos(far.at.y).mul(sin(far.at.x)), sin(far.at.y), cos(far.at.y).mul(cos(far.at.x))).toVar(), v = mid.xy.div(max(length(mid.xy), 1e-6)).mul(acos(clamp(mid.z, -1, 1))).div(WHEEL).toVar(), R = length(v).toVar();
    If(R.lessThan(0.2), () => {
      const spoke = abs(fract(atan(v.y, v.x).add(uTime.mul(0.012)).mul(7 / TAU)).sub(0.5)).mul(TAU / 7).mul(R), hub = R.lessThan(0.026);
      const made = abs(R.sub(0.135)).lessThan(0.0125).or(hub).or(R.lessThan(0.13).and(spoke.lessThan(0.0068))).or(abs(R.sub(0.17)).lessThan(0.0045)).toVar();
      c.assign(select(made, gold.mul(select(R.lessThan(0.011), 0.6, 1)), c.mul(mix(0.86, 1.3, full))));
      If(made, () => { bright.assign(far.bright); });
    });
    drawMoon(mid.x.mul(right).add(mid.y.mul(top)).add(mid.z.mul(to)), c, bright, far.bright, full);
    c.assign(mix(c, lid, max(storming.mul(0.9), clouded.mul(0.93)))); bright.assign(mix(bright, weft, max(storming, clouded))); // the lid hides all but a trace of them
  });
  c.addAssign(uniforms.uFlash.mul(float(1).sub(smoothstep(-0.1, 0.9, over)).mul(0.5).add(0.15)));
  c.assign(mix(c, reekDye.mul(hourDye(edgeHigh)), mix(reek, floor(reek.mul(9).add(0.5)).div(9), 0.7)));
  return mix(lin(c.mul(bright)), lin(thick().mul(mix(hourDye(edgeHigh), veil.light, uniforms.uDome))), uniforms.uBlind) as V3;
}
/** The moon is the ancient sign of the Aes Sedai: the white Flame and the black Fang, curled together. Full, it is all Flame, new, all
 *  Fang. In between, the line between them is the moon's own, and bends into the curl as it comes to the middle. */
function drawMoon(at: V3, c: V3, bright: F, thread: F, full: F) {
  const { uMoonDir: to, uMoonRight: right, uMoonUp: up, uMoonFace: face } = uniforms;
  If(dot(at, to).greaterThan(Math.cos(MOON * 1.1)), () => {
    const v = vec2(dot(at, right), dot(at, up)).div(MOON).mul(vec2(face.y, 1)).toVar(), r = length(v).toVar(), side = select(v.y.greaterThan(0), 1, -1) as unknown as F, tall = min(abs(v.y), 1).toVar(); // the light side is now to the right, and the Flame points up either way
    const curl = sqrt(max(0, tall.mul(float(1).sub(tall)))).mul(side), line = face.x.mul(sqrt(float(1).sub(tall.mul(tall)))).add(float(1).sub(face.x.mul(face.x)).mul(curl));
    If(r.lessThan(1.08), () => {
      const made = select(r.greaterThan(0.97), rim, select(v.x.greaterThan(line), flame, fang));
      (c as any).assign(mix(c, made, mix(1, 0.6, full))); // pale by day
      (bright as any).assign(thread);
    });
  });
}

/** A flat piece of cloth held up to the eye: its brightness there, and the middle of the thread. */
function held(at: V2, size: F) {
  const k = cloth(at.div(size)).toVar();
  return { bright: k.x.mul(hash(mod(k.yz, 512).add(3)).mul(0.14).add(0.93)).toVar(), middle: k.yz.add(0.5).mul(size).toVar() };
}
/** Thread size there, for a size that is wanted. Doubling all threads at once would jump, so as the wanted size grows,
 *  one patch of two by two after another turns into a single thread of twice the size. */
function threadSize(at: V2, wanted: F): F {
  const level = log2(wanted).toVar(), S = exp2(floor(level)).toVar();
  return select(hash(mod(floor(at.div(S.mul(2))), 512).add(11)).lessThan(fract(level)), S.mul(2), S).toVar();
}
/** A wavy round edge. */
const wavy = (d: V2, seed: F, by: number): F => sin(atan(d.y, d.x).mul(5).add(seed.mul(1.7))).mul(by).add(1);

/** One shape, cut from one piece of cloth: every thread of a plume is the same size. */
function smoke(p: V2, miles: F, { count, puff: puffAt, age, ventMiles }: Plume): V4 {
  const wanted = miles.mul(0.0045).div(ventMiles).toVar(), S = threadSize(p, wanted), { bright, middle } = held(p, S);
  const rim = float(-1).toVar(), any = float(-1).toVar(), tier = float(0).toVar(), warm = float(0).toVar();
  Loop(count, ({ i }: { i: Node<'int'> }) => {
    const one = puffAt(i).toVar(), r = one.z, seed = select(r.greaterThan(0), age.z.sub(float(i)), 0).toVar(); // each puff keeps its own shape as it ages
    const d = middle.sub(one.xy).toVar(), inside = r.mul(wavy(d, seed, 0.13)).sub(length(d)).div(S).toVar();
    any.assign(max(any, inside));
    // Too few threads for every edge (by the size wanted, which is one for the whole plume): then only each third puff is drawn, so that shapes stay clear.
    const drawn = r.greaterThan(wanted.mul(9)).or(r.greaterThan(wanted.mul(3)).and(mod(seed, 3).lessThan(0.5)));
    If(drawn.and(rim.lessThan(0)).and(inside.greaterThan(0)), () => { // the youngest puff here lies on top
      rim.assign(inside); tier.assign(seed);
      warm.assign(float(1).sub(smoothstep(0, 0.2, age.x.add(float(i).mul(age.y)))));
    });
  });
  lastThread.assign(bright);
  shine.assign(warm.mul(0.8));
  return vec4(lin(billow(select(rim.lessThan(0), any, min(rim, any)), tier, warm).mul(bright)), step(1e-6, any));
}
/** One billow of a cloud bank. All billows of a bank share one plane and one thread size, so they make one cloth. */
function cloud(at: V2, from: V2, radius: F, seed: F, miles: F, dark = false): V4 {
  const S = threadSize(at, max(miles, 1e-3).mul(0.0055)), { bright, middle } = held(at, S), d = middle.sub(from).toVar();
  const inside = radius.mul(wavy(d, seed, 0.1)).sub(length(d)).div(S).toVar(), c = billow(inside, seed, float(0)).toVar();
  if (dark) c.assign(mix(c, one(storm.cloud), 0.8)); else If(inside.greaterThanEqual(1.2), () => { c.assign(mix(c, light(Biome.Ice), 0.72)); });
  lastThread.assign(bright);
  shine.assign(0);
  return vec4(lin(c.mul(bright)), step(1e-6, inside));
}

/** The dye of the air inside a fog. */
function thick(): V3 { return mix(veil.gray, veil.white.mul(0.9), uniforms.uPale) as V3; }
/** The face of a bank of fog: billow over billow, each round and on its own slow breath, so that it boils without going anywhere. */
function fog({ at, along, normal, miles, inside, gone, white }: FogFace): V4 {
  const S = threadSize(along, max(miles.mul(6000), 20).mul(0.0055)), { bright } = held(along, S), size = max(S.mul(inside ? 11 : 12), inside ? 190 : 170).toVar(); // enough threads to a billow for it to be round
  const q = at.add(vec3(uTime.mul(0.7), uTime.mul(inside ? 1.1 : -2.2), uTime.mul(-0.5))).add(sin(at.zxy.mul(0.004).add(uTime.mul(0.05))).mul(30)).div(size).toVar();
  // Each is a cluster of lesser ones, so that none is a plain ball.
  q.addAssign(sin(q.yzx.mul(5.3).add(uTime.mul(0.07))).mul(0.085).add(sin(q.zxy.mul(9.7).sub(uTime.mul(0.11))).mul(0.05)));
  const from = floor(q.sub(0.5)).toVar();
  const best = float(-1).toVar(), edge = float(0).toVar(), turn = vec3(0).toVar(), seed = float(0).toVar(), part = float(1).sub(gone.mul(1.15)).toVar();
  for (let i = 0; i < 8; i++) {
    const cell = from.add(vec3(i & 1, (i >> 1) & 1, i >> 2)).toVar(), flat = vec2(mod(cell.x.add(cell.y.mul(37)), 512), mod(cell.z.add(cell.y.mul(91)), 512)).toVar(), a = hash(flat.add(1)).toVar(), b = hash(flat.add(vec2(57, 13))).toVar();
    const d = q.sub(cell.add(0.5)).sub(vec3(a, b, fract(a.add(b).mul(7))).sub(0.5).mul(0.44)).toVar(), r = sin(uTime.mul(a.mul(0.25).add(0.14)).add(b.mul(TAU))).mul(0.06).add(0.7).mul(part).toVar(), into = r.sub(length(d)).toVar();
    If(into.greaterThan(0).and(b.greaterThan(best)), () => { best.assign(b); edge.assign(into.mul(size).div(S)); turn.assign(d.div(r)); seed.assign(a); }); // whichever lies on top hides the others
  }
  const list = inside ? veil.in : veil.out, tone = floor(seed.mul(3.99)).toVar(), c = vec3(0).toVar();
  c.assign(select(tone.lessThan(1), list[0], select(tone.lessThan(2), list[1], select(tone.lessThan(3), list[2], list[3]))));
  if (white) c.assign(mix(c, veil.white, 0.72));
  const bare = best.lessThan(0), n = normalize(mix(normal, turn, 0.5)).toVar(), plainer = smoothstep(0.5, 6, miles).toVar(); // from afar it is one pale mass
  c.assign(select(edge.lessThan(1.1), mix(c, inside ? veil.rim : veil.edge, mix(0.5, 0.1, plainer)), c));
  c.assign(select(bare, inside ? veil.over : veil.under, c));
  // Outside the sun falls on it. Within, each billow is brightest where it hangs lowest.
  const catching = inside ? float(0.9).sub(length(turn).mul(0.75)).add(turn.x.mul(0.25)) : dot(n, uniforms.uWvLight).mul(0.75).add(0.3), step5 = floor(clamp(catching, 0, 0.99).mul(5)).div(4).toVar();
  if (inside) c.mulAssign(select(bare, 1, step5.mul(0.2).add(0.9)));
  else c.mulAssign(mix(veil.shade, vec3(1.07, 1.04, 1), mix(step5, catching.clamp(0, 1), plainer.mul(0.6))).mul(select(bare, 0.95, 1)));
  lastThread.assign(bright);
  shine.assign(0);
  return vec4(lin(c.mul(bright)), select(bare, step(gone.mul(4), hash(mod(floor(along.div(S)), 512).add(5))), 1));
}

/** For shades that stand in files of their own. */
export { haze, hash, held, lastThread, one, shine, threadSize };

export const shades: Shade = { terrain, water, sky, haze, smoke, cloud, fog };

/** The threads of a solid thing, along its own axes. Sets their brightness, and gives which one is drawn and how well it can be seen. */
function threadsOn(p: Solid, miles: F): { id: V2; clear: F } {
  const face = abs(p.face).toVar();
  const q = select(face.y.greaterThan(length(p.face).mul(0.6)), p.local.xz, select(face.x.greaterThan(face.z), p.local.zy, p.local.xy)).toVar();
  // Layers grow things with height, each its own way: measure the local unit in miles on screen.
  const unit = length(fwidth(p.eye)).div(max(length(fwidth(p.local)), 1e-12));
  const ld = log2(max(miles.mul(0.0065).div(unit), 1e-9)).toVar(), l0 = floor(ld).toVar(), size = exp2(l0).toVar();
  const near = cloth(q.div(size)).toVar(), wide = fwidth(q).div(size).toVar();
  const far = cloth(q.div(size.mul(2))).toVar(), seen = (across: F): F => float(1).sub(smoothstep(0.45, 1.1, across));
  const drawn = (k: V3, sharp: F): F => mix(0.86, k.x.mul(hash(mod(k.yz, 512).add(3)).mul(0.14).add(0.93)), sharp), most = max(wide.x, wide.y).toVar(), clear = seen(most).toVar();
  lastThread.assign(mix(drawn(near, clear), drawn(far, seen(most.mul(0.5))), smoothstep(0.3, 1, ld.sub(l0))));
  return { id: near.yz, clear };
}

const indoorDay = one(rooms.day), indoorLamp = one(rooms.lamp);
/** The light in a room, as a multiplier on screen. It falls in steps as it does outside, but softly, or each would show as a ring round a lamp. */
function roomLight({ x: day, y: lamp }: { x: F; y: F }, high: F, id: V2): V3 {
  const light = lin(hourDye(high)).mul(lin(indoorDay)).mul(day).add(lin(indoorLamp).mul(lamp)).mul(1.55).toVar() as V3, most = max(light.x, max(light.y, light.z)).toVar();
  const seen = pow(most.div(most.mul(0.16).add(1)), 0.52).toVar() as F; // eyes grow used to a dark room
  const sheet = floor(seen.mul(14).add(hash(mod(id, 512).add(23)).mul(0.8).add(0.1))).div(14);
  return pow(light.div(max(most, 1e-4)), vec3(0.4545)).mul(mix(seen, sheet, 0.6)) as V3;
}
/** Patches of old snow to a mile of roof: they are some four feet across. */
const ROOFED = 1400;
/** Cloth for buildings, trees and landmarks. Threads follow the object's own axes. */
export function solid(first: Color, second: Color, share: number, glow: boolean, snowy = false) {
  // As uniforms, so that every dye shares one shader.
  const a = uniform(new Vector3(first.r, first.g, first.b)), b = uniform(new Vector3(second.r, second.g, second.b)), from = uniform(1 - share);
  return (p: Solid): V3 => {
    const miles = length(p.eye).toVar();
    const { id } = threadsOn(p, miles);
    const c = pow(mix(a, b, step(from, p.seed)).mul(p.tint), vec3(0.4545)).toVar();
    // Snow lies on what slopes. Flat things are floors, steps and streets, and those are swept.
    if (snowy) c.assign(mix(c, snowDye[0], smoothstep(0.14, 0.6, uHere.w).mul(smoothstep(0.3, 0.5, p.normal.y)).mul(float(1).sub(smoothstep(0.985, 0.998, p.normal.y))).mul(hash(mod(id, 512).add(41)).mul(0.25).add(0.72))));
    // The last of it lies in torn patches where a roof faces north.
    if (snowy) c.assign(mix(c, snowDye[0], lingering(uHere.w).mul(smoothstep(0.3, 0.45, p.normal.y)).mul(smoothstep(-0.05, 0.25, p.normal.z.negate())).mul(smoothstep(0.46, 0.5, noise(floor(p.local.mul(ROOFED).xz.add(p.seed.mul(97))) as V2, fract(p.local.mul(ROOFED).xz.add(p.seed.mul(97))) as V2, float(256)))).mul(0.88)));
    if (p.indoors) return lin(c.mul(glow ? vec3(1.15) : roomLight(p.indoors as unknown as { x: F; y: F }, wheelOver(miles, p.eye.div(miles)), id)).mul(lastThread).mul(1.05)) as V3;
    shine.assign(glow ? 1 : 0);
    return haze(lin((glow ? c.mul(1.15) : lit(c, max(dot(p.normal, uniforms.uWvLight), 0))).mul(lastThread).mul(1.05)), miles, p.eye.div(miles));
  };
}

const clearDyes = through.map(one), glint = one(sparks.glint), heart = one(sparks.heart), edge = one(sparks.rim);
/** What lies in a direction, as crystal shows it: a few sheets of cloth from the ground up to the top of the sky. */
function inCrystal(y: F): V3 {
  const c = (clearDyes[0] as any).toVar() as V3, soft = max(fwidth(y), 0.012).toVar();
  [-0.5, -0.1, 0.05, 0.28, 0.62].forEach((from, i) => { (c as any).assign(mix(c, clearDyes[i + 1], smoothstep(soft.negate(), soft, y.sub(from)))); });
  return c;
}
/** Crystal and glass. Nothing behind it is drawn through it, which would cost a second picture and a sorting of all parts.
 *  It shows a world of its own instead, bent and upside down as in a glass ball, and its faces differ because each bends it another way. */
export function crystal(tint: Color) {
  const own = uniform(new Vector3(tint.r, tint.g, tint.b));
  return (p: Solid): V3 => {
    const miles = length(p.eye).toVar(), to = p.eye.div(miles).toVar(), n = p.normal.toVar(), { id, clear } = threadsOn(p, miles);
    const facing = clamp(dot(n, to).negate(), 0, 1).toVar(), rim = pow(float(1).sub(facing), 3).toVar();
    const bent = normalize(to.sub(n.mul(1.1))).toVar(), back = to.add(n.mul(facing.mul(2))).toVar(), sun = uniforms.uWvLight;
    const full = p.tint.mul(own).toVar(), most = max(full.x, max(full.y, full.z)).toVar(), power = smoothstep(1.2, 3, most).toVar();
    const dyed = pow(full.div(max(most, 1)), vec3(0.4545)), c = inCrystal(bent.y).mul(dyed).toVar() as V3;
    c.assign(mix(c, inCrystal(back.y), rim.mul(0.75).add(0.05)));
    // Light gathers where it leaves the far side, and breaks into sparks that come and go as one moves.
    c.assign(mix(c, glint, smoothstep(0.72, 0.98, dot(bent, sun)).mul(0.55).add(smoothstep(0.975, 0.992, dot(back, sun))).min(1)));
    const spark = hash(mod(id, 512).add(floor(dot(bent, vec3(9, 7, 11)).mul(3)))).greaterThan(0.994);
    c.assign(mix(c, glint, select(spark, clear.mul(0.85), 0)));
    c.assign(mix(c, edge, smoothstep(0.62, 0.9, float(1).sub(facing)).mul(0.5)));
    c.assign(mix(c, heart.mul(mix(vec3(1), dyed, 0.5)).mul(mix(1.15, 0.95, rim)), power.mul(0.92)));
    shine.assign(max(power, select(spark, 0.5, 0.12)));
    return haze(lin(c.mul(mix(lastThread, 1, 0.35)).mul(1.05)), miles, to);
  };
}
