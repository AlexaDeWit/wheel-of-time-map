// Roads, streets, paths and the trodden or grassy ground of towns. They are part of the land: the ground's own shader
// asks here what is underfoot at each point, so there is no second surface that could float, sink, flicker or tear.
//
// Layers hand in sheets of plain shapes: stretches with a width. Round the camera two square windows of cells list what
// lies in each: a near one with everything, and a far one with only what is wide enough to see from there. Beyond
// those, country roads are the lines of water/ribbons.ts.
import { Vector2, StorageBufferAttribute } from 'three/webgpu';
import { Discard, If, cameraPosition, Loop, abs, clamp, cos, dFdx, dFdy, dot, float, floor, int, length, max, min, mix, mod, renderGroup, select, sin, smoothstep, sqrt, storage, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type Paving, type XY } from '../contracts';
import { deadline } from './motion';
import { worldAt, type F, type V2, type V3, type V4 } from './shader';
import { AHEAD, BARE, emptied, fill, GONE, Grows, HOLE, laid, LAWN, LISTS, MADE, N, Rim, sheets, TOLD, Way, WINDOWS, type Filled } from './ways';

const FT = 1 / FEET_PER_MILE, TAU = Math.PI * 2;
/** Time to spend on new windows in a frame. A device with few frames a second takes longer, as the other layers do, or a city's streets would stay bare. */
const SLICE_MS = 1.2;

const FAR = WINDOWS[1];

interface Window { spec: (typeof WINDOWS)[number]; made: Filled; corner: XY; laid: number; draft: Generator<void, void> | null; to: XY; toLaid: number; at: { value: Vector2 } & V2; lists: StorageBufferAttribute; shapes: StorageBufferAttribute }
let windows: Window[] | undefined;
/** Made when a shader first asks. They stay for good, as shaders hold on to them. */
const all = (): Window[] => (windows ??= WINDOWS.map((spec) => {
  const made = emptied(spec);
  return { spec, made, corner: [Infinity, 0], laid: -1, draft: null, to: [0, 0], toLaid: 0, at: uniform(new Vector2(1e6, 1e6)).setGroup(renderGroup) as unknown as Window['at'],
    lists: new StorageBufferAttribute(made.lists, 1), shapes: new StorageBufferAttribute(made.shapes, 4) };
}));

/** Once a frame: moves the windows along with the camera. */
export function updateWays({ camera, space, world: { meta } }: Pick<Ctx, 'camera' | 'space' | 'world'>, height: number, dt = 0) {
  const lap = meta.xMax - meta.xMin, eye = space.toWorld(camera.position.x, camera.position.z), until = dt > 0.05 ? performance.now() + dt * 40 : deadline(SLICE_MS);
  for (const [i, w] of all().entries()) {
    const side = N * w.spec.cell * FT, snap = side / 32;
    const off = (c: XY) => { let dx = eye[0] - c[0] - side / 2; dx -= Math.round(dx / lap) * lap; return Math.max(Math.abs(dx), Math.abs(c[1] - side / 2 - eye[1])); };
    const aloft = height > (i ? side * 0.45 : GONE[1]), lost = !(off(w.corner) < side * 0.08);
    if (!aloft && (lost || w.laid !== laid.times) && !(w.draft && off(w.to) < side * 0.08)) {
      w.to = [Math.round((eye[0] - side / 2) / snap) * snap, Math.round((eye[1] + side / 2) / snap) * snap];
      w.toLaid = laid.times;
      w.draft = fill(w.made, w.to, w.spec, [...sheets], lap);
    }
    if (w.draft) {
      let done = false;
      do done = !!w.draft.next().done; while (!done && (performance.now() < until || (lost && height < 0.2))); // after a jump to the ground there is nothing to keep on screen
      if (done) {
        w.draft = null; w.corner = w.to; w.laid = w.toLaid;
        for (const [a, n] of [[w.lists, LISTS + w.made.refs], [w.shapes, w.made.n * MADE]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(MADE, n)); a.needsUpdate = true; }
      }
    }
    if (Number.isFinite(w.corner[0])) {
      const [x, z] = [w.corner[0] - space.origin[0], space.origin[1] - w.corner[1]];
      w.at.value.set(x - Math.round(x / lap) * lap, z);
    }
  }
}

// ---------- The shader ----------
const grows = (v: F, dice: F): F => select(v.lessThan(LAWN), Grows.Grass, select(v.lessThan(BARE), mod(dice, 4).add(Grows.Crops), Grows.Bare)) as unknown as F;
/** Feet across a bed: a whole number of them to a mile. */
const BED = 30;
/** Feet from a street to the nearest bed. */
const VERGE = 12;
/** Miles over which the green of a town gives out from above, where its blocks are all one sees. */
const PALE = [10, 15.5] as const;

/** What lies on the ground at a point of the scene: how much grass, trodden earth, dirt road and paving, how much water,
 *  and how much stone of a known lightness, and how light all of it is together. `garden` is how much garden, what grows there (Grows) and how light it is. The land itself is the rest. Ground that `roofs` a pit over shows nothing of it. `offset` is miles east and north of the point, `rough` -1 to 1 pushes edges out or in by a foot. */
export function waysAt(scene: V3, miles: F, roofs = false): (offset: V2, rough: F) => { lie: V4; wet: F; stone: V2; paving: Paving; garden: V3 } {
  return (offset, rough) => {
    const at = scene.xz.add(vec2(offset.x, offset.y.negate())).toVar(), out = vec4(0).toVar(), wet = float(0).toVar(), stone = vec2(0).toVar(), garden = vec3(0).toVar();
    const laid = vec4(0).toVar(), way = vec2(1, 0).toVar(); // of the paving on top: feet along and across, what it is, half its width
    /** How much of a town's own ground shows with beds near by, and how much of it is green from afar. */
    const open = vec2(0).toVar(), street = float(-1).toVar();
    const pixel = sqrt(length(dFdx(scene.xz)).mul(length(dFdy(scene.xz)))).toVar(), soft = max(pixel.mul(0.7), 1.3 * FT).toVar();
    // People don't walk along a ruler: edges wander. The waves fit a whole mile, so that the pattern never jumps.
    const turn = worldAt(scene).fract().mul(TAU).toVar(), wave = (x: number, y: number) => sin(turn.x.mul(x).add(turn.y.mul(y)));
    const wander = wave(61, 23).add(wave(-37, 71)).add(wave(151, -97).mul(0.7)).add(wave(83, 211).mul(0.5)).div(3.2).toVar();
    const narrow = float(1).sub(smoothstep(GONE[0], GONE[1], miles)).toVar();
    const look = ({ spec, at: corner, lists, shapes }: Window) => {
      const p = at.sub(corner).toVar(), c = floor(p.div(spec.cell * FT)).toVar();
      If(c.x.greaterThanEqual(0).and(c.y.greaterThanEqual(0)).and(c.x.lessThan(N)).and(c.y.lessThan(N)), () => {
        const list = storage(lists, 'uint', LISTS + spec.refs).toReadOnly() as any, shape = storage(shapes, 'vec4', spec.room * 2).toReadOnly() as any;
        const cell = int(c.y).mul(N).add(int(c.x)).mul(2).toVar(), first = int(list.element(cell)).toVar(), many = int(list.element(cell.add(1))).toVar();
        Loop({ start: int(0), end: many, type: 'int', condition: '<' } as any, ({ i }: any) => {
          const k = int(list.element(first.add(i))).mul(2).toVar(), e = shape.element(k).toVar() as V4, s = shape.element(k.add(1)).toVar() as V4;
          const along = e.zw.sub(e.xy).toVar(), len = max(length(along), 1e-7).toVar(), u = along.div(len).toVar(), q = p.sub(e.xy).toVar(), t = dot(q, u).toVar(), side = abs(q.x.mul(u.y).sub(q.y.mul(u.x))).toVar();
          const beyond = max(t.negate(), t.sub(len)).toVar();
          const within = s.x.sub(select(s.z.greaterThan(0), max(side, beyond.add(s.x)), length(vec2(side, max(beyond, 0))))).toVar(); // miles in from the edge
          If(s.y.equal(HOLE), () => { if (!roofs) Discard(within.greaterThan(0)); }).Else(() => {
            const is = (way: Way) => select(abs(s.y.sub(way)).lessThan(0.5), 1, 0);
            const more = s.y.fract().toVar(), paved = is(Way.Paved).toVar(), told = floor(more.mul(TOLD).add(0.5)).mul(paved).toVar(), light = floor(told.div(1024)).div(64).toVar(), known = select(light.greaterThan(0.005), 1, 0).toVar(), rim = mod(told, 4).toVar();
            // Stones have an edge of their own, and a kerb a straight one.
            const loose = select(known.lessThan(0.5), 1, select(rim.equal(Rim.Kerb).or(rim.equal(Rim.Field)), 0, 0.3)).toVar(), edge = mix(max(pixel.mul(0.7), 0.12 * FT), soft, loose).toVar();
            const bent = within.add(wander.mul(min(s.x.mul(0.16), 3 * FT)).mul(loose)).add(rough.mul(FT).mul(loose));
            const cover = smoothstep(edge.negate(), edge, bent).mul(min(1, s.x.div(edge))).mul(mix(narrow, 1, select(s.w.greaterThan(0), 1, 0)));
            const trodden = is(Way.Trodden).toVar();
            const green = is(Way.Green).toVar(), plots = is(Way.Plots).toVar(), over = cover.mul(float(1).sub(green)).toVar();
            out.assign(mix(out, vec4(is(Way.Grass), trodden, is(Way.Dirt), paved.mul(float(1).sub(known))), over));
            stone.assign(mix(stone, vec2(known, light), over));
            If(known.mul(over).greaterThan(0.5), () => {
              const from = q.sub(vec2(offset.x, offset.y.negate())).div(FT).toVar();
              laid.assign(vec4(dot(from, u).add(abs(s.z)).sub(AHEAD), from.x.mul(u.y).sub(from.y.mul(u.x)).add(abs(s.w)).sub(AHEAD), told, s.x.div(FT)));
              way.assign(u);
            });
            wet.assign(mix(wet, is(Way.Water), over));
            // Green only says how much of what lies under it is garden.
            open.assign(mix(open, vec2(select(trodden.mul(more).greaterThan(0.1), 1, 0), 0), over));
            open.y.assign(mix(open.y, more.mul(2), cover.mul(green)));
            street.assign(max(street, select(trodden.add(green).add(plots).greaterThan(0.5), -1, within)));
            garden.x.assign(mix(garden.x, plots, over));
            // Where two yards meet, each has its half. Where one runs out into something else, it stays what it is to the last.
            If(plots.mul(over).greaterThan(max(garden.x.mul(0.5), 0.001)), () => {
              const told = floor(more.mul(16384).add(0.5)).toVar(), count = floor(told.div(256)).toVar(), nth = clamp(floor(t.div(len).mul(count)), 0, max(count.sub(1), 0)).toVar();
              const dice = mod(mod(told, 256).mul(37).add(nth.mul(101)).add(nth.mul(nth).mul(29)), 251).toVar();
              garden.yz.assign(vec2(select(count.lessThan(0.5), Grows.Ash, grows(dice.div(251), dice)), mod(dice.mul(7), 17).div(16)));
            });
          });
        });
      });
    };
    const [near, far] = all();
    If(miles.lessThan(GONE[1]), () => { look(near); }).ElseIf(miles.lessThan(N * FAR.cell * FT * 0.38), () => { look(far); });
    // Between the yards and the streets of a town nothing is waste: beds near by, and from afar its share of green.
    const pale = open.y.mul(float(1).sub(narrow)).mul(float(1).sub(smoothstep(PALE[0], PALE[1], miles))).toVar(), beds = open.x.mul(narrow).mul(smoothstep(0, soft, street.add(VERGE * FT).negate())).toVar();
    If(beds.add(pale).greaterThan(0.002), () => {
      const bed = floor(worldAt(vec3(at.x, 0, at.y)).fract().mul(6000 / BED)).toVar(), swell = sin(bed.x.mul(0.9).add(sin(bed.y.mul(0.5)).mul(1.7))).add(cos(bed.y.mul(0.7))).toVar(), dice = mod(bed.x.mul(7).add(bed.y.mul(3)), 251).toVar();
      If(garden.x.lessThan(beds.add(pale)), () => { garden.yz.assign(vec2(select(pale.greaterThan(beds).or(swell.lessThan(0.5)), Grows.Grass, mod(dice, 4).add(Grows.Crops)), mod(dice.mul(7), 17).div(16))); });
      const much = beds.add(pale).min(1).toVar();
      out.assign(out.mul(float(1).sub(much))); garden.x.assign(mix(garden.x, 1, much));
    });
    /** A direction on the ground, along the paving and across. */
    const turned = (v: V2): V2 => vec2(dot(v, way), v.x.mul(way.y).sub(v.y.mul(way.x))), down = cameraPosition.sub(scene).toVar();
    const grain = abs(turned(dFdx(scene.xz))).add(abs(turned(dFdy(scene.xz)))).div(FT);
    return { lie: out, wet, stone, garden, paving: { at: laid.xy, told: laid.z, half: laid.w, way, grain, sight: turned(down.xz).div(max(down.y, 0.3 * FT)) } };
  };
}

