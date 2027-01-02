// Roads, streets, paths and the trodden or grassy ground of towns. They are part of the land: the ground's own shader
// asks here what is underfoot at each point, so there is no second surface that could float, sink, flicker or tear.
//
// Layers hand in sheets of plain shapes: stretches with a width. Round the camera two square windows of cells list what
// lies in each: a near one with everything, and a far one with only what is wide enough to see from there. Beyond
// those, country roads are the lines of water/ribbons.ts.
import { Vector2, StorageBufferAttribute } from 'three/webgpu';
import { Discard, If, Loop, abs, dFdx, dFdy, dot, float, floor, int, length, max, min, mix, renderGroup, select, sin, smoothstep, sqrt, storage, uniform, vec2, vec4 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type XY } from '../contracts';
import { worldAt, type F, type V2, type V3, type V4 } from './shader';
import { emptied, fill, GONE, HOLE, laid, LISTS, MADE, N, sheets, Way, WINDOWS, type Filled } from './ways';

const FT = 1 / FEET_PER_MILE, TAU = Math.PI * 2;
/** Time to spend on new windows in a frame. */
const SLICE_MS = 0.8;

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
export function updateWays({ camera, space, world: { meta } }: Pick<Ctx, 'camera' | 'space' | 'world'>, height: number) {
  const lap = meta.xMax - meta.xMin, eye = space.toWorld(camera.position.x, camera.position.z), until = performance.now() + SLICE_MS;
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
/** What lies on the ground at a point of the scene: how much grass, trodden earth, dirt road and paving, how much water,
 *  and how much stone of a known lightness, and how light all of it is together. The land itself is the rest. Ground that roofs a pit over is not `open` to it. `offset` is miles east and north of the point, `rough` -1 to 1 pushes edges out or in by a foot. */
export function waysAt(scene: V3, miles: F, open = true): (offset: V2, rough: F) => { lie: V4; wet: F; stone: V2 } {
  return (offset, rough) => {
    const at = scene.xz.add(vec2(offset.x, offset.y.negate())).toVar(), out = vec4(0).toVar(), wet = float(0).toVar(), stone = vec2(0).toVar();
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
          const within = s.x.sub(select(s.z.greaterThan(0.5), max(side, beyond.add(s.x)), length(vec2(side, max(beyond, 0))))).toVar(); // miles in from the edge
          If(s.y.equal(HOLE), () => { if (open) Discard(within.greaterThan(0)); }).Else(() => {
            const bent = within.add(wander.mul(min(s.x.mul(0.16), 3 * FT))).add(rough.mul(FT));
            const cover = smoothstep(soft.negate(), soft, bent).mul(min(1, s.x.div(soft))).mul(mix(narrow, 1, s.w));
            const is = (way: Way) => select(abs(s.y.sub(way)).lessThan(0.5), 1, 0);
            const light = s.y.fract().mul(2).toVar(), known = select(light.greaterThan(0.005), 1, 0);
            out.assign(mix(out, vec4(is(Way.Grass), is(Way.Trodden), is(Way.Dirt), is(Way.Paved).mul(float(1).sub(known))), cover));
            stone.assign(mix(stone, vec2(known, light), cover));
            wet.assign(mix(wet, is(Way.Water), cover));
          });
        });
      });
    };
    const [near, far] = all();
    If(miles.lessThan(GONE[1]), () => { look(near); }).ElseIf(miles.lessThan(N * FAR.cell * FT * 0.38), () => { look(far); });
    return { lie: out, wet, stone };
  };
}

