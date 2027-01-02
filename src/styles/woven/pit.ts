// The Pit of Doom. No daylight comes here: the rock has a pale light of its own, and below it the molten lake lights everything red.
// Its sky is streaked red, yellow and black, and races (LoC prologue, ACoS 25). It flows and never flickers.
import { abs, atan, clamp, dot, float, floor, fract, fwidth, length, log, max, mix, mod, select, sin, smoothstep, vec2, vec3, vec4 } from 'three/tsl';
import type { PitFace } from '../../contracts';
import { sceneUniforms, type F, type V2, type V3, type V4 } from '../../core/shader';
import { pit as dyes } from './palette';
import { hash, haze, held, lastThread, lin, one, shine, threadSize } from './shade';

const rock = dyes.rock.map(one), lake = dyes.lake.map(one), streaks = dyes.sky.map(one), { uTime } = sceneUniforms;
/** One of a list of dyes, in sheets with an edge between them, by a number from 0 to 1. */
export function sheet(list: V3[], v: F, soft = 0.03): V3 {
  const c = (list[0] as any).toVar() as V3;
  for (let i = 1; i < list.length; i++) (c as any).assign(mix(c, list[i], smoothstep(-soft, soft, v.sub(i / list.length))));
  return c;
}
/** The same piece of cloth, with its threads melting together where they are too fine for the picture, as on a floor seen along itself. */
export function laid(q: V2, size: F) { const S = threadSize(q, size), wide = fwidth(q).div(S), { bright, middle } = held(q, S); return { bright: mix(bright, 0.9, smoothstep(0.35, 0.9, max(wide.x, wide.y))) as F, middle }; }
const BOTTOM = -600; // about where the lake lies, in feet from the mouth

export function pit({ face, at, normal, miles, dir, up, cold }: PitFace): V4 {
  const feet = max(miles.mul(6000), 5).toVar(), c = vec3(0).toVar() as V3, set = (v: V3) => (c as any).assign(v);
  shine.assign(1);
  if (face === 'rock') {
    const n = normal.toVar(), q = select(abs(n.y).greaterThan(0.62), at.xz, select(abs(n.x).greaterThan(abs(n.z)), at.zy, at.xy)).toVar(), { bright, middle } = laid(q, feet.mul(0.0058) as F);
    // The light comes from the stone, in patches, and whatever turns away from the eye falls dark.
    const patch = sin(at.x.mul(0.043).add(sin(at.z.mul(0.09)).mul(1.3))).mul(sin(at.y.mul(0.07).add(at.z.mul(0.05)).add(sin(at.y.mul(0.19)).mul(0.9)))).mul(0.11);
    const facing = clamp(dot(n, dir).negate(), 0, 1), tone = facing.mul(0.5).add(0.37).add(patch).sub(smoothstep(60, 700, feet).mul(0.12)).add(hash(mod(floor(middle.mul(3)), 512)).sub(0.5).mul(0.06)).toVar() as F;
    set(sheet(rock, clamp(tone, 0, 0.99) as F, 0.012));
    const layer = fract(at.y.add(sin(at.x.mul(0.05)).mul(1.5)).add(sin(at.z.mul(0.11)).mul(0.8)).div(5.5)); // the seams between its beds
    set(mix(c, one(dyes.seam), smoothstep(0.045, 0.02, abs(layer.sub(0.5))).mul(0.45).mul(float(1).sub(smoothstep(0.6, 0.9, abs(n.y))))) as V3);
    // Red from the lake: on what looks down at it, and less the higher up and the further back in the tunnel.
    const over = max(at.y.sub(BOTTOM), 0), near = cold ? float(0) : smoothstep(-1_480, -1_720, at.x).mul(float(1).sub(smoothstep(40, 900, over).mul(0.72))).toVar();
    const red = near.mul(mix(0.24, 0.95, smoothstep(0.35, -0.6, n.y))).mul(sin(uTime.mul(0.31).add(at.z.mul(0.01))).mul(0.06).add(0.94)).toVar();
    set(mix(c, mix(c.mul(one(dyes.heat)).mul(1.7), one(dyes.heat), 0.4), floor(red.mul(8).add(0.5)).div(8).mul(0.8)) as V3);
    lastThread.assign(bright);
  } else if (face === 'lake') {
    const { bright, middle: m } = laid(at.xz, feet.mul(0.0062) as F), t = uTime, p = m.div(27).toVar();
    p.addAssign(vec2(sin(p.y.mul(1.3).add(t.mul(0.07))), sin(p.x.mul(1.1).sub(t.mul(0.05)))).mul(0.9));
    const crust = sin(p.x.mul(1.7).add(sin(p.y.mul(2.3)).mul(0.8))).add(sin(p.y.mul(1.9).add(sin(p.x.mul(2.9).add(t.mul(0.06))).mul(0.6)))).add(sin(p.x.mul(4.1).add(p.y.mul(3.3))).mul(0.35)).toVar(); // plates, and the cracks between them
    const crack = float(1).sub(smoothstep(0, 1.15, abs(crust.sub(0.25)))), swell = sin(t.mul(0.23).add(m.x.mul(0.017)).add(sin(m.y.mul(0.021)).mul(2))).mul(0.07);
    set(sheet(lake, clamp(crack.mul(crack).mul(0.72).add(swell).add(0.19).add(sin(p.x.mul(0.9).add(p.y.mul(2.1))).mul(sin(p.y.mul(1.3).sub(p.x.mul(1.7)))).mul(0.1)), 0, 0.99) as F, 0.02));
    lastThread.assign(bright);
  } else if (face === 'flame') {
    const { bright } = held(vec2(at.x.add(at.z), at.y), threadSize(at.xy, feet.mul(0.0058)));
    set(sheet([lake[5], lake[4], lake[3], lake[2]], clamp(up.add(sin(at.y.mul(1.7).add(uTime.mul(1.6))).mul(0.07)), 0, 0.99) as F, 0.03));
    lastThread.assign(bright);
  } else if (face === 'sky') {
    // By direction and not by place, so that it seems far away. One looks almost straight up at it.
    const p = dir.xz.div(max(dir.y, 0.05)).mul(vec2(1, 1)).toVar(), { bright, middle } = held(p, float(0.0078)), along = middle.x.mul(0.86).add(middle.y.mul(0.5)).toVar(), over = middle.y.mul(0.86).sub(middle.x.mul(0.5)).toVar(), t = uTime;
    const bent = over.mul(17).add(sin(along.mul(3.1).add(t.mul(0.13))).mul(0.9)).add(sin(along.mul(7.3).sub(t.mul(0.21)).add(over.mul(9))).mul(0.34)).add(40).toVar(), band = floor(bent).toVar(), within = fract(bent).toVar();
    const streak = (i: F): V3 => { const a = hash(vec2(i, 3)).toVar(), k = hash(vec2(i, 11)), s = sin(along.mul(a.mul(5).add(4)).sub(t.mul(a.mul(0.6).add(0.5))).add(k.mul(40))).mul(0.5).add(0.5); return mix(streaks[0], sheet(streaks as V3[], fract(a.add(k)) as F, 0.01), smoothstep(0.12, 0.6, s)) as V3; };
    set(mix(streak(band), streak(band.add(1) as F), smoothstep(0.72, 0.98, within)) as V3);
    lastThread.assign(bright);
  } else { // threads run together into it, and thin out to nothing
    const p = vec2(at.z, at.y.add(BOTTOM * -0.93)).toVar(), r = length(p).toVar(), turn = atan(p.y, p.x).add(log(max(r, 1)).mul(0.9)).add(uTime.mul(0.03)).mul(44 / (2 * Math.PI)).toVar(), own = hash(vec2(mod(floor(turn), 44), 5)).toVar();
    const seen = smoothstep(0.3, 0.12, abs(fract(turn).sub(0.5))).mul(smoothstep(own.mul(12).add(2), 42, r)).mul(select(own.greaterThan(0.36), 1, 0));
    const run = sin(log(max(r, 1)).mul(5).add(uTime.mul(0.6)).add(own.mul(30))).mul(0.25).add(0.75);
    set(mix(one(dyes.dark), one(dyes.thread), seen.mul(run)) as V3);
    lastThread.assign(1);
  }
  return vec4(haze(lin(c.mul(lastThread)), miles, dir), 1);
}
