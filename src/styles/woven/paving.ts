// Streets of stone, as the ground's shader draws them: no stone is a model. Each has a place in its course, a tone and a lean of
// its own, joints that lie deeper than its face, and a worn edge that takes the light. What a pixel can't show any more runs into the
// mean of it, stone by stone, so nothing starts or ends at a distance. Feet, along the street and across.
import { If, Loop, abs, dot, float, floor, fract, max, min, mix, mod, select, sign, smoothstep, sqrt, vec2, vec4, clamp } from 'three/tsl';
import type { Paving } from '../../contracts';
import type { F, V2, V3, V4 } from '../../core/shader';
import { COURSES, Cut, Rim, type Course } from '../../core/ways';

/** How deep a course is along the street, how long a stone is across it, the joint and how deep that lies, how unlike the stones
 *  are (0 to 1), and whether a river has rounded them. As in src/kits/streets/paving.ts. */
const KINDS: Record<Course, readonly [deep: number, long: number, joint: number, sunk: number, rough: number, round: 0 | 1]> = {
  cobble: [0.6, 0.67, 0.03, 0.16, 0.8, 1], pebble: [0.4, 0.46, 0.03, 0.1, 0.7, 1], fist: [0.6, 0.73, 0.08, 0.14, 0.75, 0], sett: [0.5, 0.8, 0.05, 0.08, 0.2, 0], lattice: [0.5, 0.73, 0.05, 0.08, 0.2, 0],
  brick: [0.36, 0.8, 0.04, 0.06, 0.12, 0], flag: [2, 2.5, 0.08, 0.1, 0.55, 0], block: [3, 4, 0.07, 0.1, 0.12, 0], broad: [6, 5, 0.12, 0.16, 0.3, 0],
};
/** Feet from one line of the lattice to the next, and how wide it is. */
const LATTICE = 16, LINE = 1.5;
/** Feet: a kerb's width, and the length of its stones. */
const KERB = 0.95, CURB = 3;

const hash = (p: V2): F => { const q = fract(mod(p, 4093).mul(vec2(0.1031, 0.103))).toVar(), r = q.add(dot(q, q.yx.add(33.33))).toVar(); return fract(r.x.add(r.y).mul(r.x)); };

/** The colour of a street of stones. `stone` is the dye of the palest gray, `earth` what lies in the joints, `light` where the light comes from. */
export function cobbled({ at, told, half, way, grain, sight }: Paving, dyes: { gray: V3; white: V3; yellow: V3; earth: V3; grass: V3 }, light: V3): V3 {
  const kind = mod(floor(told.div(64)), 16).toVar(), wear = mod(floor(told.div(16)), 4).div(3).toVar(), cut = mod(floor(told.div(4)), 4).toVar(), rim = mod(told, 4).toVar(), pale = floor(told.div(1024)).div(64).toVar();
  const of = (i: 0 | 1 | 2 | 3 | 4 | 5): F => COURSES.reduceRight<F>((rest, name, n) => select(kind.lessThan(n + 0.5), KINDS[name][i], rest) as unknown as F, float(KINDS.sett[i])).toVar();
  const size = vec2(of(0), of(1)).toVar(), joint = of(2).mul(wear.mul(0.9).add(1)).toVar(), sunk = of(3).toVar(), rough = of(4).toVar(), round = of(5).toVar();
  const p = vec2(at).toVar(), side = half.sub(abs(p.y)).toVar();
  // Kerbs, and the long stones of a drain, lie along the street in a row of their own.
  const kerb = rim.equal(Rim.Kerb).and(side.lessThan(KERB)).toVar(), drain = rim.equal(Rim.Drain).and(abs(p.y).lessThan(KERB)).toVar(), row = kerb.or(drain).toVar();
  If(row, () => { size.assign(vec2(CURB, KERB)); round.assign(0); rough.assign(0.15); sunk.assign(0.08); p.y.assign(select(kerb, side, abs(p.y))); joint.assign(0.06); });

  /** The stone at a point: how far its edges are, along and across, and its number. */
  const stoneAt = (q: V2): V4 => {
    const course = floor(q.x.div(size.x)).toVar(), within = fract(q.x.div(size.x)).toVar(), own = hash(vec2(course, 17)).toVar();
    const v = q.y.div(size.y).add(select(row, 0, mod(course, 2).mul(0.5).add(own.sub(0.5).mul(rough).mul(0.8)))).toVar(), uneven = select(row, 0, rough.mul(0.5)).toVar();
    const edge = (i: F): F => i.add(hash(vec2(i, course.add(71))).sub(0.5).mul(uneven));
    const i = floor(v).toVar(), n = i.add(select(v.lessThan(edge(i)), -1, select(v.greaterThan(edge(i.add(1))), 1, 0))).toVar();
    return vec4(min(within, float(1).sub(within)).mul(size.x), min(v.sub(edge(n)), edge(n.add(1)).sub(v)).mul(size.y), course, n).toVar();
  };
  const WORN = 0.07;
  /** How much of a stone's face stands there, 0 in the joint and 1 on top. `soft` widens its edge. */
  const faceOf = (s: V4, soft: V2): F => {
    const a = smoothstep(joint.mul(0.5).sub(soft.x), joint.mul(0.5).add(WORN).add(soft.x), s.x), b = smoothstep(joint.mul(0.5).sub(soft.y), joint.mul(0.5).add(WORN).add(soft.y), s.y);
    const from = vec2(float(1).sub(s.x.mul(2).div(size.x)), float(1).sub(s.y.mul(2).div(size.y))).toVar(), r = dot(from.mul(from), from.mul(from)).toVar();
    return mix(a.mul(b), sqrt(max(0, float(1).sub(r.mul(0.92)))).mul(smoothstep(0, 0.16, float(1).sub(r).add(max(soft.x, soft.y)))), round) as unknown as F;
  };
  /** 1 where a pixel is much smaller than a stone, 0 where it holds more than half of one. */
  const clear = float(1).sub(smoothstep(0.22, 0.85, max(grain.x.div(size.x), grain.y.div(size.y)))).toVar(), soft = grain.mul(0.5).toVar();

  // From near by one looks down into the joints: step along the line of sight until it meets a stone.
  const deep = float(1).sub(smoothstep(0.02, 0.1, max(grain.x, grain.y))).mul(sunk).toVar(), lean = sight.mul(min(1, float(3).div(max(sqrt(dot(sight, sight)), 0.01)))).mul(deep).toVar();
  If(deep.greaterThan(0.004).and(row.not()), () => {
    const STEPS = 6, down = float(0).toVar(), met = float(0).toVar(), start = vec2(p).toVar();
    Loop(STEPS, () => {
      If(met.lessThan(0.5), () => {
        p.assign(start.sub(lean.mul(down)));
        If(faceOf(stoneAt(p), soft).greaterThanEqual(float(1).sub(down)), () => { met.assign(1); }).Else(() => { down.addAssign(1 / STEPS); });
      });
    });
  });

  const s = stoneAt(p), own = hash(s.zw.add(5)).toVar(), more = hash(s.zw.add(vec2(131, 47))).toVar(), face = faceOf(s, soft).toVar();
  // The worn edge and the lean of each stone take the light. Its slope is towards the nearer edge.
  const middle = p.sub(vec2(s.z.add(0.5).mul(size.x), 0)).x.toVar(), across = stoneAt(p.add(vec2(0, 0.02))).y.sub(s.y).toVar();
  const fall = (d: F, k: F): F => float(1).sub(smoothstep(0, WORN, d.sub(joint.mul(0.5)))).mul(k);
  const flat = vec2(fall(s.x, sign(middle)), fall(s.y, sign(across).negate())), dome = vec2(middle.mul(2).div(size.x), sign(across).negate().mul(float(1).sub(s.y.mul(2).div(size.y))));
  const slope = mix(flat.mul(0.8), dome.mul(0.9), round).add(vec2(own, more).sub(0.5).mul(rough.mul(0.3).add(wear.mul(0.4)).add(0.1))).toVar();
  const sun = vec2(dot(light.xz, way), light.x.mul(way.y).sub(light.z.mul(way.x))), glance = dot(slope, sun).mul(0.55).toVar();
  const tone = own.sub(0.5).mul(rough.mul(0.3).add(0.16)).add(1).toVar();

  const dye = mix(mix(dyes.gray, dyes.white, select(cut.equal(Cut.White), 1, 0)), dyes.yellow, select(cut.equal(Cut.Yellow), 1, 0)).mul(max(pale, 0.02).pow(1 / 2.2)).toVar();
  // A lattice of darker stones, whole stones while one can tell them apart.
  const spot = mix(p, vec2(s.z.add(0.5).mul(size.x), p.y), clear).toVar(), mesh = abs(fract(vec2(spot).div(LATTICE)).sub(0.5)).mul(2).toVar(), off = abs(mesh.x.add(mesh.y).sub(1)).mul(LATTICE / 2).toVar(), blur = max(grain.x, grain.y).toVar();
  const line = float(1).sub(smoothstep(float(LINE / 2).sub(blur), float(LINE / 2).add(blur).add(0.05), off)).mul(min(1, float(LINE * 1.5).div(max(blur, 0.01)))).mul(select(kind.equal(COURSES.indexOf('lattice')).and(row.not()), 1, 0));
  dye.mulAssign(float(1).sub(line.mul(0.3)));
  dye.mulAssign(select(kerb, 1.07, select(drain, 0.86, 1)));
  // Good streets have fine dust and shadow in their joints, and old ones the earth they lie in.
  const gap = mix(mix(dye.mul(0.3), dyes.earth.mul(0.62), wear.mul(0.6).add(0.25)), dyes.grass.mul(0.62), smoothstep(0.7, 1, wear).mul(0.5)).toVar();
  // In the worst streets a stone here and there has sunk out of sight.
  face.mulAssign(float(1).sub(select(more.lessThan(wear.sub(0.6).mul(0.16)), 0.85, 0)));
  const near = mix(gap, dye.mul(tone).mul(clamp(float(1).add(glance), 0.55, 1.35)), face);
  // The same as one sees it where stones are too small: joints darken it by the room they take.
  const taken = clamp(joint.add(WORN).mul(0.55).mul(float(1).div(size.x).add(float(1).div(size.y))).add(round.mul(0.16)), 0, 0.45);
  return mix(mix(dye, gap, taken), near, clear).toVar() as unknown as V3;
}
