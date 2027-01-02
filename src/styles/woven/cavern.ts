// The Eye of the World, under the Green Man's hill (EotW 50). No daylight comes here. The corridor shines softly out of the flecks in its
// white walls, and the crystals light the cavern like a late afternoon. Some of them flicker, slowly, and never so that it flashes.
import { abs, clamp, dot, float, floor, fract, length, max, min, mix, mod, reflect, select, sin, smoothstep, vec2, vec3, vec4 } from 'three/tsl';
import type { CavernFace } from '../../contracts';
import { sceneUniforms, type F, type V3, type V4 } from '../../core/shader';
import { cavern as dyes } from './palette';
import { laid, sheet } from './pit';
import { dyes as listed, hash, haze, lastThread, lin, one, shine } from './shade';

const wall = dyes.wall.map(one), rock = dyes.rock.map(one), pool = dyes.pool.map(one), crystal = [0, 1, 2].map((k) => listed(dyes.crystal.map((c) => c[k]))), flecks = listed(dyes.flecks), { uTime } = sceneUniforms;

export function cavern({ face, at, normal, miles, dir, own, below }: CavernFace): V4 {
  const feet = max(miles.mul(6000), 4).toVar(), n = normal.toVar(), c = vec3(0).toVar() as V3, set = (v: V3) => (c as any).assign(v);
  const q = select(abs(n.y).greaterThan(0.72), at.xz, select(abs(n.x).greaterThan(abs(n.z)), at.zy, at.xy)).toVar(), facing = clamp(dot(n, dir).negate(), 0, 1).toVar();
  shine.assign(1);
  if (face === 'corridor') {
    const { bright } = laid(q, feet.mul(0.0036) as F), floorish = smoothstep(0.75, 0.9, n.y).toVar();
    // Brightest overhead. Towards the floor, and in slow waves along the way, it is a little less.
    const wave = sin(at.z.mul(0.083).add(sin(at.y.mul(0.35)).mul(0.5))).mul(0.06), foot = smoothstep(0, 0.28, own.y).mul(0.3).add(smoothstep(0.3, 1, own.y).mul(0.14)).toVar();
    set(sheet(wall, clamp(own.x.add(foot).add(wave).add(facing.mul(0.2)).sub(0.42), 0, 0.99) as F, 0.2));
    // Flecks, one to a cell at most. Too far to tell apart, they are only the warmth of the white.
    for (const [size, k] of [[0.24, 1], [0.1, 7]] as const) {
      const p = q.div(size).toVar(), cell = mod(floor(p), 512).toVar(), a = hash(cell.add(k)).toVar(), b = hash(cell.add(k + 31)).toVar(), spot = length(fract(p).sub(vec2(a.mul(0.5).add(0.25), b.mul(0.5).add(0.25))));
      const seen = smoothstep(0.03, 0, spot.sub(a.mul(0.12).add(0.08))).mul(smoothstep(0.30, 0.42, hash(cell.add(k + 57)))).mul(smoothstep(size * 420, size * 90, feet));
      set(mix(c, flecks(clamp(floor(hash(cell.add(k + 83)).mul(8)), 0, 7).toInt() as any), seen.mul(0.5)) as V3);
    }
    // The floor is as slick as oiled slate: the walls lie in it, the more so the flatter one looks.
    const grain = sin(at.z.mul(0.31).add(sin(at.x.mul(1.7)).mul(0.6))).mul(0.04).add(1), wet = float(1).sub(facing).pow(3).mul(0.75).add(0.08);
    set(mix(c, mix(one(dyes.slate).mul(grain), one(dyes.sheen), wet), floorish) as V3);
    lastThread.assign(mix(bright, 1, 0.25));
  } else if (face === 'rock') {
    const { bright, middle } = laid(q, feet.mul(0.0056) as F);
    const patch = sin(at.x.mul(0.21).add(sin(at.z.mul(0.34)).mul(1.1))).mul(sin(at.y.mul(0.29).add(at.z.mul(0.18)))).mul(0.045);
    set(sheet(rock, clamp(own.x.mul(0.86).add(facing.mul(0.14)).sub(0.06).add(patch).add(hash(mod(floor(middle.mul(4)), 512)).sub(0.5).mul(0.05)), 0, 0.99) as F, 0.05));
    lastThread.assign(bright);
  } else if (face === 'crystal') {
    const kind = own.z.add(0.5).toInt() as any, s = own.y.toVar(), beat = sin(uTime.mul(s.mul(0.5).add(0.35)).add(s.mul(71))).mul(0.5).add(0.5), dims = select(s.greaterThan(0.999), smoothstep(0.2, 0.75, beat).mul(0.75).add(0.25), 1);
    const much = own.x.mul(dims).toVar(), lean = clamp(dot(n, vec3(0.36, 0.72, 0.59)).mul(0.5).add(0.5), 0, 1).toVar(), deep = facing.mul(0.42).add(smoothstep(0.1, 0.9, lean).mul(0.52)).toVar(); // brightest where one looks into it
    const grown = clamp(much.mul(deep.mul(1.05).add(0.2)), 0, 1).toVar(), lo = crystal[0](kind), mid = crystal[1](kind), hi = crystal[2](kind);
    set(mix(mix(lo.mul(0.72), mid, smoothstep(0.1, 0.5, grown)), hi, smoothstep(0.5, 0.95, grown)) as V3);
    set(mix(one(dyes.dull).mul(lean.mul(0.7).add(0.5)), c, smoothstep(0, 0.12, much)) as V3);
    lastThread.assign(mix(laid(q, feet.mul(0.004) as F).bright, 1, 0.5));
  } else {
    // Clear as a spring, and no bottom to it: the line of its shore comes again and again, smaller and darker, until there is only dark.
    const t = float(0).toVar();
    for (const down of [1.5, 5, 12, 22, 36, 56]) t.addAssign(smoothstep(1.02, 0.9, below(down)));
    set(sheet(pool, clamp(t.div(6.2), 0, 0.99) as F, 0.07));
    // And smooth as glass, so the lights of the ceiling stand in it.
    const back = reflect(dir, vec3(0, 1, 0)).toVar(), high = at.xz.add(back.xz.mul(float(46).div(max(back.y, 0.12)))).div(15).toVar(), cell = mod(floor(high), 512).toVar(), a = hash(cell.add(5)).toVar();
    const spot = length(fract(high).sub(vec2(a.mul(0.4).add(0.3), hash(cell.add(19)).mul(0.4).add(0.3)))), size = hash(cell.add(63)).mul(0.2).add(0.1).toVar(), lamp = smoothstep(size.mul(1.3), 0, spot).mul(smoothstep(0.5, 0.95, hash(cell.add(41)))), glance = float(1).sub(clamp(dir.y.negate(), 0, 1)).pow(4).toVar();
    set(mix(c, one(dyes.rock[2]), min(glance.mul(0.5), 0.45)) as V3);
    set(mix(c, one(dyes.glint), lamp.mul(glance.mul(0.5).add(0.07))) as V3);
    lastThread.assign(mix(laid(at.xz, feet.mul(0.004) as F).bright, 1, 0.75));
  }
  return vec4(haze(lin(c.mul(lastThread)), miles, dir), 1);
}
