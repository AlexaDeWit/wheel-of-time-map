// The weave. Colours are mixed as they look on screen and turned linear at the end by lin().
import { Color, Vector3, type Node } from 'three/webgpu';
import {
  Fn, If, abs, asin, atan, clamp, cos, dFdx, dFdy, dot, exp2, float, floor, fract, fwidth, int, length, log2, max, min, mix, mod, normalize, pow, property, renderGroup, select, sin, smoothstep, step,
  uniform, uniformArray, vec2, vec3, vec4,
} from 'three/tsl';
import { Biome, type Shade, type Surface } from '../../contracts';
import { sceneUniforms, type F, type Solid, type V2, type V3, type V4 } from '../../core/shader';
import { ground, sky as skyDyes, thread } from './palette';
import { sun } from './sun';

/** A dye as it looks on screen, which is how the shaders mix. */
const dye = (hex: string) => new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const one = (hex: string): V3 => { const d = dye(hex); return vec3(d.x, d.y, d.z); };
const dyes = (list: readonly string[]) => { const a = uniformArray(list.map(dye), 'vec3'); return (i: Node<'int'> | number): V3 => a.element(typeof i === 'number' ? int(i) : i) as unknown as V3; };
const biomes = Object.values(ground);

const { uTime } = sceneUniforms;
const SUN = (() => { const d = new Vector3(...sun.dir).normalize(); return vec3(d.x, d.y, d.z); })();
const light = dyes(biomes.map((d) => d[0])), dark = dyes(biomes.map((d) => d[1])), quilt = dyes(thread.quilt);
const plum = thread.plum.map(one), puff = thread.smoke.map(one), sheets = skyDyes.map(one);
const gold = one(thread.gold), linen = one(thread.linen), hazeDye = one(thread.haze), shade = one(thread.shade), foam = one(thread.foam), star = one(thread.star), ember = one(thread.ember);

export const uniforms = {
  /** Towards the Wheel. The sky layer hangs it over Dragonmount. */
  uWheelDir: uniform(new Vector3(-0.62, 0.34, 0.7).normalize()).setGroup(renderGroup),
  uWvHazeMiles: uniform(160).setGroup(renderGroup),
  /** 0 near the ground, 1 above the whole world. */
  uWvHeight: uniform(0).setGroup(renderGroup),
};

// Written by whatever drew last, so that haze keeps the cloth: the thread's brightness and its own random number.
const lastThread = property('float', 'wvThread') as F, lastDye = property('float', 'wvDye') as F;

const typed = (fn: (...a: any[]) => Node, args: Record<string, string>, returns: string) => Fn((a: any) => fn(...a), { ...args, return: returns } as any) as any;
export const lin = (c: V3): V3 => c.mul(c.mul(c.mul(0.305306).add(0.682171)).add(0.012523));
const hash = typed((p0: V2) => {
  const p = fract(p0.mul(vec2(0.1031, 0.1030))).toVar();
  p.addAssign(dot(p, p.yx.add(33.33)));
  return fract(p.x.add(p.y).mul(p.x));
}, { p0: 'vec2' }, 'float') as (p: V2) => F;
/** Smooth noise that repeats after `period` cells. */
const noise = typed((p: V2, period: F) => {
  const i = floor(p).toVar(), f0 = p.sub(i), f = f0.mul(f0).mul(f0.mul(-2).add(3)).toVar(), a = mod(i, period).toVar(), b = mod(i.add(1), period).toVar();
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}, { p: 'vec2', period: 'float' }, 'float') as (p: V2, period: F) => F;
/** One crossing of warp and weft: c counts threads. Its brightness, then the crossing. */
const cloth = typed((c: V2) => {
  const id = floor(c).toVar(), f = c.sub(id).mul(2).sub(1).toVar(), over = mod(id.x.add(id.y), 2).lessThan(0.5), g = select(over, f, f.yx).toVar();
  const round = float(1).sub(g.x.mul(g.x).mul(0.75)).mul(float(1).sub(g.y.mul(g.y).mul(0.35)));
  return vec3(round.mul(0.55).add(0.55).mul(select(over, 1.04, 0.93)), id);
}, { c: 'vec2' }, 'vec3') as (c: V2) => V3;

const miles1024 = (d: V2): V2 => d.sub(floor(d.div(1024).add(0.5)).mul(1024)); // the pattern space jumps by 1024 where it wraps

/** Cloth laid on the ground, its threads anchored to the world. Threads double in size with distance. */
function weave(world: V2, miles: F) {
  const ld = log2(max(miles, 1e-3).mul(0.0065)).toVar(), l0 = floor(ld).toVar();
  const size = exp2(l0).toVar();                             // miles across a thread
  const next = smoothstep(0.3, 1, ld.sub(l0)).toVar();       // 0..1 on the way to threads twice as big
  const near = cloth(world.div(size)).toVar(), id = near.yz.toVar(), small = mod(id, 512).toVar();
  const own = hash(small.add(3)).toVar();                    // random number of this thread
  const row = hash(vec2(small.y, 7)).toVar();                // and of its row, for hatched borders
  const at = id.add(0.5).mul(size).toVar();                  // its middle, in miles
  const dx = miles1024(dFdx(world)).toVar(), dy = miles1024(dFdy(world)).toVar();
  const ok = float(1).sub(smoothstep(0.45, 1.1, max(abs(dx.x).add(abs(dy.x)), abs(dx.y).add(abs(dy.y))).div(size))).toVar();
  const bright = mix(0.86, mix(near.x, cloth(world.div(size.mul(2))).x, next).mul(own.mul(0.14).add(0.93)), ok).toVar();
  const det0 = dx.x.mul(dy.y).sub(dx.y.mul(dy.x)).toVar(), det = select(abs(det0).lessThan(1e-20), float(1e-20), det0).toVar();
  const inv0 = vec2(dy.y, dy.x.negate()).div(det).toVar(), inv1 = vec2(dx.y.negate(), dx.x).div(det).toVar(); // world to screen steps
  const d = at.sub(world).toVar();
  const px = select(ok.greaterThan(0.3), clamp(vec2(dot(inv0, d), dot(inv1, d)), -24, 24), vec2(0)).toVar(); // from this pixel to the middle
  lastThread.assign(bright); lastDye.assign(own);
  /** What a smoothly varying value is at the middle of the thread, so each thread has one colour. */
  const mid = <N extends F | V3>(v: N): N => (v as any).add(dFdx(v as any).mul(px.x)).add(dFdy(v as any).mul(px.y)).toVar();
  /** How fast v changes, per mile. */
  const steep = (v: F): F => length(inv0.mul(dFdx(v)).add(inv1.mul(dFdy(v)))).toVar();
  return { size, next, bright, dye: own, row, at, id, small, mid, steep };
}
type Weave = ReturnType<typeof weave>;

/** Light falls in four steps, as if dyed in. */
const lit = (c: V3, sunlight: F): V3 => c.mul(mix(shade, vec3(1.10, 1.05, 0.96), floor(clamp(sunlight.mul(1.15).add(0.18), 0, 0.99).mul(4)).div(3)));
const is = (b: Node<'int'>, ...list: Biome[]) => list.slice(1).reduce((a, x) => a.or(b.equal(x)), b.equal(list[0]));

function yarn(b: Node<'int'>, w: Weave, elev: F, base: V3, miles: F): V3 {
  const c = vec3(0).toVar(), id = w.small;
  If(is(b, Biome.Beach), () => { // sand; roads come this way too
    c.assign(pow(max(base, 0), vec3(0.4545)).mul(select(w.dye.greaterThan(0.6), 0.93, 1)));
  }).ElseIf(is(b, Biome.Farmland), () => { // a quilt of fields, in bigger patches from higher up
    const far = max(-1, floor(log2(max(miles, 1).div(26)).div(2).add(w.dye.sub(0.5).mul(0.15)).add(1)));
    const size = exp2(far.mul(2)).toVar();
    // Furlongs: square blocks, each ploughed in long strips one way or the other.
    const f = w.at.div(size).toVar();
    f.addAssign(vec2(sin(f.y.mul(0.7854)), sin(f.x.mul(0.7854))).mul(0.35)); // no hedge runs straight for long
    f.x.addAssign(mod(floor(f.y), 2).mul(0.37));
    const block = floor(f).toVar(), within = f.sub(block).toVar(), seed = mod(block, 512).toVar();
    const turned = hash(seed.add(9)).greaterThan(0.5).toVar(), strips = floor(hash(seed.add(21)).mul(3)).add(2);
    const edge = min(within, float(1).sub(within)).mul(size).toVar(); // miles in from the hedge
    const pick = hash(seed.add(vec2(floor(select(turned, within.x, within.y).mul(strips)).mul(7), 5))).toVar();
    const which = select(pick.lessThan(0.34), int(0), select(pick.lessThan(0.66), int(1), select(pick.lessThan(0.86), int(3), int(2))));
    const field = quilt(which as unknown as Node<'int'>).mul(select(mod(select(turned, id.x, id.y), 2).greaterThan(0.5), 0.92, 1));
    c.assign(select(min(edge.x, edge.y).lessThan(w.size.mul(0.6)).and(w.size.lessThan(size.mul(0.05))), dark(Biome.Forest), field));
  }).Else(() => {
    const up = light(b).toVar(), down = dark(b).toVar();
    // Drifts of light and dark about as wide on screen at any height.
    const near = w.size.mul(16).mul(select(fract(w.dye.mul(23)).lessThan(w.next), 2, 1)).toVar();
    const drift = noise(w.at.div(near), max(1, float(1024).div(near))).toVar();
    If(is(b, Biome.Forest, Biome.Conifer, Biome.Jungle), () => { // crowns: a lit top, a dark foot
      const crown = mod(id, 4).toVar(), middle = w.id.sub(crown).add(2).mul(w.size); // one tree: four threads by four
      const wood = noise(middle.div(w.size.mul(16)), max(1, float(64).div(w.size)));
      const top = hash(id.sub(crown)).lessThan(wood.mul(0.9).add(0.1));
      const leaf = select(crown.y.greaterThan(2.5).and(crown.x.greaterThan(0.5)), up.mul(1.3), select(crown.y.lessThan(0.5), down.mul(0.9), mix(up, down, 0.4)));
      c.assign(select(top, leaf, down.mul(drift.mul(0.16).add(0.92))));
    }).Else(() => {
      // Bands of height, as in a layered cloth. They widen with distance.
      const wide = exp2(clamp(floor(log2(max(miles, 1).div(60)).add(w.dye.sub(0.5).mul(0.4))), 0, 3)).mul(700);
      const mist = noise(w.at.div(16), float(64)).toVar(), band = mod(floor(elev.div(wide).add(mist.mul(0.8))), 2).greaterThan(0.5).toVar();
      If(is(b, Biome.Rock).and(elev.add(mist.sub(0.5).mul(2500)).greaterThan(9000)), () => { up.assign(plum[0]); down.assign(plum[1]); });
      If(is(b, Biome.Blight).and(w.dye.greaterThan(0.93)), () => { // sick flowers in the rot
        c.assign(ember.mul(0.62));
      }).ElseIf(is(b, Biome.Desert, Biome.Snow, Biome.Ice), () => { // wind has combed it into ripples
        const comb = fract(drift.mul(3.5).add(mist.mul(1.5)).add(elev.div(900))).toVar();
        c.assign(mix(up, down, select(comb.lessThan(0.14), 1.25, select(comb.lessThan(0.5), 0.6, 0))));
      }).Else(() => {
        c.assign(mix(select(band, up, down), select(band, down, up), step(float(0.85).sub(drift.mul(0.75)), w.dye.mul(0.6)).mul(0.55)));
      });
    });
  });
  return c;
}

function terrain(s: Surface): V4 {
  const w = weave(s.world, s.viewMiles);
  const elev = w.mid(s.elevFt), mixB = w.mid(s.biomeMix), trees = w.mid(s.trees), shore = w.mid(s.shore), n = normalize(w.mid(s.normal)), steep = w.steep(s.shore);
  // Two grounds meet in interlocking rows, as a weaver would join them.
  const b = select(mixB.greaterThan(mix(w.dye, w.row, 0.55).mul(0.9).add(0.05)), s.biomeB, s.biomeA).toVar() as unknown as Node<'int'>;
  const c = yarn(b, w, elev, s.baseColor, s.viewMiles);
  If(is(b, Biome.Forest, Biome.Conifer, Biome.Jungle, Biome.Beach).not().and(w.dye.lessThan(trees.mul(0.9).sub(0.08))), () => {
    c.assign(select(is(b, Biome.Blight), plum[1].mul(0.8), select(mod(w.id.x, 2).greaterThan(0.5), light(Biome.Forest), dark(Biome.Forest))));
  });
  // Undyed linen shows where the map is a guess.
  If(fract(w.dye.mul(17)).lessThan(s.guess.mul(0.10)), () => { c.assign(mix(c, linen, dot(c, vec3(0.3, 0.6, 0.1)).mul(0.42).add(0.08))); }); // quieter on dark ground
  // A gold thread is couched along every coast.
  If(abs(s.shore).lessThan(7.4).and(steep.greaterThan(0)).and(abs(shore).div(steep).lessThan(w.size.mul(1.3))).and(b.notEqual(Biome.Beach)), () => { c.assign(gold); });
  return vec4(lin(lit(c, max(dot(n, SUN), 0).add(w.dye.sub(0.5).mul(0.06))).mul(w.bright).mul(1.05)), 1);
}

function water(s: Surface, depthFt: F, flow: F): V4 {
  const w = weave(s.world, s.viewMiles);
  const wide = w.size.mul(4).mul(select(fract(w.dye.mul(13)).lessThan(w.next), 2, 1)).toVar(); // stripes stay a few threads across
  const off = max(0, w.mid(s.shore).negate()).toVar(), run = w.mid(flow), steep = w.steep(s.shore), flows = flow.greaterThan(0).toVar();
  // World-sized views would show the pattern space repeating, so there the open sea lies calm.
  const swirl = float(1).sub(smoothstep(250, 1100, s.viewMiles.add(w.dye.sub(0.5).mul(200)))).toVar();
  const r = float(0).toVar();
  If(flows, () => { r.assign(off.div(wide).add(sin(run.div(wide).mul(1.1).sub(uTime.mul(0.9))).mul(0.3))); }).Else(() => {
    const cells = max(1, float(256).div(wide)).toVar(), p = w.at.div(float(1024).div(cells));
    r.assign(off.div(wide).mul(0.6).add(swirl.mul(3.6).mul(noise(p.add(vec2(uTime.mul(0.012), uTime.mul(0.007))), cells))));
  });
  const up = light(s.biomeA).toVar(), down = dark(s.biomeA).toVar(), f = fract(r).toVar(), c = vec3(0).toVar();
  If(flows.not().and(off.div(wide).greaterThan(5).or(steep.lessThan(0.2))).and(swirl.lessThan(w.dye.mul(0.3).add(0.35))), () => {
    c.assign(select(mod(w.id.y, 8).lessThan(1), up, mix(down, up, w.row.mul(0.25))));
  }).Else(() => { c.assign(select(f.lessThan(0.45), down, select(f.lessThan(0.88), up, mix(up, foam, 0.6)))); });
  c.mulAssign(float(1).sub(clamp(depthFt.div(9000), 0, 1).mul(0.22)));
  If(flows.not().and(off.lessThan(w.size.mul(1.1))).and(steep.greaterThan(0.2)), () => { c.assign(foam); });
  return vec4(lin(c.mul(w.bright).mul(1.08)), 1);
}

function haze(color: V3, miles: F): V3 {
  const far = miles.div(uniforms.uWvHazeMiles).toVar(), f = smoothstep(0.12, 1, far).mul(0.82).add(smoothstep(1, 2.2, far).mul(0.18)).toVar();
  return mix(color, lin(hazeDye.mul(lastThread)), mix(f, floor(f.mul(6).add(lastDye)).div(6), 0.6)); // it thickens in folds
}

const TAU = Math.PI * 2;
function sky(dir: V3): V3 {
  const S = 0.0085; // radians across a thread
  const el = asin(clamp(dir.y, -1, 1)).toVar(), az = atan(dir.x, dir.z.negate()), row = floor(el.div(S));
  // Each row holds a whole number of threads, so the cloth closes on itself and doesn't pinch overhead.
  const across = float(TAU).div(max(6, floor(cos(row.add(0.5).mul(S)).mul(Math.PI / S)).mul(2))).toVar();
  const k = cloth(vec2(az.div(across), el.div(S))).toVar(), id = k.yz, r = id.add(0.5).mul(vec2(across, S)).toVar(), small = mod(id, 512).toVar();
  const own = hash(small.add(3)).toVar(), bright = k.x.mul(own.mul(0.14).add(0.93)).toVar(), c = sheets[0].toVar();
  If(r.y.lessThan(0), () => { c.assign(hazeDye); }).Else(() => {
    // Hills of cloud, one sheet of cloth over the next. From high up they sink towards the horizon.
    const drift = uTime.mul(0.004), height = uniforms.uWvHeight.mul(1.6).add(1);
    const b = r.y.mul(height).add(sin(r.x.mul(9).add(drift)).mul(0.035)).add(sin(r.x.mul(23).sub(drift.mul(2))).mul(0.02)).add(sin(r.x.mul(5).add(2)).mul(0.012)).toVar(), edge = float(-1).toVar();
    [0.035, 0.10, 0.21, 0.36, 0.62].forEach((from, i) => If(b.greaterThan(from), () => { c.assign(sheets[i + 1]); edge.assign(from); }));
    If(edge.greaterThan(0), () => { c.mulAssign(mix(0.72, 1, smoothstep(0, 0.035, b.sub(edge)))); }); // the shadow of the sheet in front
    If(hash(small.add(11)).greaterThan(0.9975).and(b.greaterThan(0.38)), () => { c.assign(star.mul(sin(uTime.add(own.mul(40))).mul(0.2).add(0.8))); });
    // The Wheel: seven spokes, turning.
    const to = uniforms.uWheelDir, da0 = r.x.sub(atan(to.x, to.z.negate())), da = da0.sub(floor(da0.div(TAU).add(0.5)).mul(TAU));
    const v = vec2(da.mul(cos(r.y)), r.y.sub(asin(clamp(to.y, -1, 1)))).toVar(), R = length(v).toVar();
    If(R.lessThan(0.2), () => {
      const spoke = abs(fract(atan(v.y, v.x).add(uTime.mul(0.012)).mul(7 / TAU)).sub(0.5)).mul(TAU / 7).mul(R), hub = R.lessThan(0.026);
      const made = abs(R.sub(0.135)).lessThan(0.0125).or(hub).or(R.lessThan(0.13).and(spoke.lessThan(0.0068))).or(abs(R.sub(0.17)).lessThan(0.0045));
      c.assign(select(made, gold.mul(select(R.lessThan(0.011), 0.6, 1)), c.mul(0.86)));
    });
  });
  return lin(c.mul(bright));
}

/** One puff of smoke: q runs -1..1 across it, age 0..1. Alpha is 0 or 1. */
function smoke(q: V2, age: F, seed: F): V4 {
  const px = fwidth(q).toVar(), S = exp2(max(0, floor(log2(max(px.x, px.y).mul(4 / 0.075)).negate()).negate())).mul(0.075).toVar(); // fewer, thicker threads when far
  const k = cloth(q.div(S)).toVar(), g = k.yz.add(0.5).mul(S).toVar(), R = length(g).add(sin(atan(g.y, g.x).mul(5).add(seed)).mul(0.12)).toVar();
  lastThread.assign(k.x); lastDye.assign(hash(mod(k.yz, 512).add(seed)));
  const c = select(R.greaterThan(0.6), gold, select(fract(R.mul(3.4)).lessThan(0.5), puff[0], puff[1]));
  const hot = mix(c, ember, float(1).sub(smoothstep(0, 0.16, age)).mul(0.7)); // lit from below as it leaves the vent
  const worn = smoothstep(0.72, 0.98, age); // old puffs unravel
  return vec4(lin(hot.mul(k.x)), select(R.lessThan(0.72).and(lastDye.greaterThan(worn.mul(1.1))), 1, 0));
}

export const shades: Shade = { terrain, water, sky, haze, smoke };

/** Cloth for buildings, trees and landmarks. Threads follow the object's own axes. */
export function solid(first: Color, second: Color, share: number, glow: boolean) {
  const a = vec3(first.r, first.g, first.b), b = vec3(second.r, second.g, second.b);
  return (p: Solid): V3 => {
    const miles = length(p.eye).toVar(), face = abs(p.face).toVar();
    const q = select(face.y.greaterThan(length(p.face).mul(0.6)), p.local.xz, select(face.x.greaterThan(face.z), p.local.zy, p.local.xy)).toVar();
    // Layers grow things with height, each its own way: measure the local unit in miles on screen.
    const unit = length(fwidth(p.eye)).div(max(length(fwidth(p.local)), 1e-12));
    const ld = log2(max(miles.mul(0.0065).div(unit), 1e-9)).toVar(), l0 = floor(ld).toVar(), size = exp2(l0).toVar();
    const near = cloth(q.div(size)).toVar(), wide = fwidth(q).div(size).toVar();
    lastDye.assign(hash(mod(near.yz, 512).add(3)));
    const bright = mix(near.x, cloth(q.div(size.mul(2))).x, smoothstep(0.3, 1, ld.sub(l0))).mul(lastDye.mul(0.14).add(0.93));
    lastThread.assign(mix(0.86, bright, float(1).sub(smoothstep(0.45, 1.1, max(wide.x, wide.y)))));
    const c = pow(mix(a, b, step(1 - share, p.seed)).mul(p.tint), vec3(0.4545)).toVar();
    return haze(lin((glow ? c.mul(1.15) : lit(c, max(dot(p.normal, SUN), 0))).mul(lastThread).mul(1.05)), miles);
  };
}
