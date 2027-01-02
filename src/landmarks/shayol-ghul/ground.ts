// The two stretches of Shayol Ghul that are drawn closely: the slope with its path, and the pass. What stands on them asks their sheets
// for the height, so that nothing floats or sinks.
import { Group } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE, type StylePack } from '../../contracts';
import { codeOf, PIT, SHAPE, Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import { at, Kit, noise, patch, riding, smooth, type Part, type Steps } from '../kit';
import { bend, FOOT, half, LEDGE, meetFt, mouth, PASS, passFt, path, PATH_FT, Sheet, SLOPE, slopeFt, spaced } from './shape';
import { DEEP, HALL, middle } from './hollow';
import { netOf } from './pit';

const sheets = new Map<string, Sheet>();
/** Made once, as its heights take long. */
function* kept(name: string, make: () => Steps<Sheet>): Steps<Sheet> {
  const known = sheets.get(name) ?? (yield* make());
  sheets.set(name, known);
  return known;
}
/** With a hem round it, which slopes down into the mountain. One more row lies just outside the last,
 *  so that the light on the ground inside doesn't know of it. */
const HEM = 600, rimmed = (v: number[]) => { const k = Math.sign(v[1] - v[0]) * HEM, e = k / 150; return [v[0] - k, v[0] - e, ...v, v[v.length - 1] + e, v[v.length - 1] + k]; };
/** Where the face stands open for the cave: half as wide, and as far back. */
const OPEN = { n: 9, e: 4.5 };
export const slopeSheet = (rich: boolean) => kept(`slope ${rich}`, function* () {
  const m = mouth(), x = m.x * MILE, z = m.z * MILE, { x0, x1, z0, z1 } = SLOPE, k = rich ? 1 : 2.2;
  const east = spaced(x + 6, x1 * MILE, x + 6, x + 2_900, 14 * k, 1.13, 190 * k).slice(1), west = spaced(x0 * MILE, x - 15, x - 90, x - 15, 7 * k, 1.16, 190 * k);
  const xs = [...west, ...[-13, -11, -9, -7, -4.5, -3, -1.5, 0].map((e) => x + e), x + 3, x + 6, ...east.filter((v) => v > x + 8)];
  const south = spaced(z + 9, z1 * MILE, z + 9, z + 1_160, 13 * k, 1.13, 170 * k).slice(1), north = spaced(z0 * MILE, z - 9, z - 220, z - 9, 11 * k, 1.13, 170 * k);
  const zs = [...[...south].reverse().filter((v) => v > z + 10), z + 9, z + 3, z - 3, ...[...north].reverse()];
  return yield* new Sheet(rimmed(xs), rimmed(zs)).fill((x, z) => slopeFt(x, z) + meetFt(x, z, rich));
});
export const passSheet = (rich: boolean) => kept(`pass ${rich}`, function* () {
  const { x0, x1, z0, z1 } = PASS, k = rich ? 1 : 1.8, xs = spaced(x0 * MILE, x1 * MILE, x0 * MILE, x1 * MILE, 105 * k, 1, 105 * k), zs = spaced(z0 * MILE, z1 * MILE, -290, 290, 13 * k, 1.16, 210 * k);
  return yield* new Sheet(rimmed(xs), rimmed(zs.reverse()), (x) => bend(x / MILE) * MILE).fill(passFt);
});

/** A sheet as ground. Its rim goes down into the mountain, so that no gap shows round it. */
function* laid(style: StylePack, sheet: Sheet, from: readonly [number, number], cover: (x: number, z: number, slope: number) => { a: Biome; b: Biome; mix: number }, hole?: (x: number, z: number) => boolean) {
  const rings = sheet.zs.length - 1, segments = sheet.xs.length - 1, w = segments + 1;
  let n = 0;
  const { xs, zs } = sheet, hem = (x: number, z: number) => x < xs[1] - 1 || x > xs[w - 2] + 1 || Math.abs(z - (zs[1] + zs[rings - 1]) / 2) > (zs[1] - zs[rings - 1]) / 2 + 1;
  return yield* patch(style, {
    rings, segments, open: true, roofs: true,
    hole: hole && ((r, s) => hole((sheet.xs[s] + sheet.xs[s + 1]) / 2, (sheet.zs[r] + sheet.zs[r + 1]) / 2)),
    point(r, turn) { const [x, z] = sheet.point(r, Math.round(turn * segments)); return [x - from[0], z - from[1]]; },
    height(_x, _z, _ground, r) {
      if (n >= (rings + 1) * w) n = 0;
      const s = n++ % w;
      return FOOT + sheet.high[r * w + s] + (r && s && r < rings && s < segments ? 5 : -HEM / 2);
    },
    // What covers the ground there goes by the mountain, and not by how the hem leans.
    cover: (x, z, _h, slope) => cover((x + from[0]) / MILE, (z + from[1]) / MILE, hem(x + from[0], z + from[1]) ? Math.min(slope, 0.3) : slope),
  });
}
const pale = (x: number, z: number, slope: number) => 0.3 * smooth(0.55, 0.75, noise(x * 0.9, z * 3)) * smooth(0.9, 0.3, slope);
const nothing = { a: Biome.BlastedLands, b: Biome.Rock };
/** Grass on all but the steep rock, once the valley has bloomed. It thins out up the slope. */
const green = (x: number, z: number, slope: number) => ({ a: slope < 0.55 && noise(x * 7 + 3, z * 7) < 0.1 + 1.3 * smooth(4.15, 4.62, x) ? Biome.Grassland : Biome.BlastedLands, b: Biome.Rock, mix: slope < 0.55 ? 0 : 0.3 });
const bloomed = (now?: When) => stateOf('thakandar-war', now) === 'bloom';

const SLOPE_AT = [4.72 * MILE, -0.17 * MILE] as const, PASS_AT = [14.2 * MILE, bend(14.2) * MILE] as const;
const slope: Part = {
  id: 'shayol-slope', at: SLOPE_AT, sizeFt: 7.2 * MILE, dated: ['thakandar-war'],
  *build(level, style, rich = false, now) {
    const out = new Group();
    if (level) return out;
    const sheet = yield* slopeSheet(rich), m = mouth(), x0 = m.x * MILE, z0 = m.z * MILE, much = bloomed(now), [cx, cz] = SLOPE_AT;
    out.add(yield* laid(style, sheet, SLOPE_AT, (x, z, lean) => (much ? green(x, z, lean) : { ...nothing, mix: pale(x, z, lean) }), (x, z) => x < x0 && x > x0 - OPEN.e && Math.abs(z - z0) < OPEN.n));
    // Boulders: along the outside of the path, at the rim of the flat place, and one beside the cave to sit on (AMoL 44).
    const kit = new Kit(), stones: ReturnType<typeof at>[] = [], put = (x: number, z: number, r: number, i: number) => stones.push(at(x - cx, sheet.at(x, z) + 5 - r * 0.25, z - cz, i * 2.4, r, r * (0.62 + 0.3 * noise(i, 4)), r * (0.8 + 0.5 * noise(i, 9))));
    const pts = path();
    for (let i = 3; i < pts.length - 6; i += rich ? 1 : 3) {
      const p = pts[i], q = pts[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), side = dx * 0 + dz > 0 ? 1 : -1; // downhill is east
      for (let k = 0; k < 2; k++) { const off = (PATH_FT / 2 + 3 + 16 * noise(i * 1.7, k * 5)) * (k ? -side : side), r = 1 + 3.6 * noise(i * 2.3, k * 7 + 1) ** 3; if (noise(i * 3.1, k) > 0.36) put(p.x * MILE + (dz / l) * off, p.z * MILE - (dx / l) * off, r, i * 2 + k); }
    }
    for (let i = 0; i < 26; i++) { const a = -1.5 + (i / 25) * 3, r = LEDGE.wide + 4 + 10 * noise(i, 31); put(x0 + Math.cos(a) * (LEDGE.deep - 4) + 6, z0 + Math.sin(a) * r + (Math.abs(a) < 0.35 ? 60 : 0), 1.2 + 3 * noise(i, 32) ** 2, i + 900); }
    for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1; put(x0 + 3 + 9 * noise(i, 41), z0 + s * (17 + 58 * noise(i, 42)), 1 + 3.4 * noise(i, 43) ** 2, i + 700); }
    put(x0 + 11, z0 + 16, 3.1, 1);
    kit.crowd('stone', boulder(), stones);
    return out.add(riding(yield* dyed(kit, style), () => FOOT));
  },
};
/** A kit in the dead gray of this valley. */
export function* dyed(kit: Kit, style: StylePack) {
  return yield* kit.build({ ...style, material: (role, o) => style.material(role, { ...o, tint: o?.tint ?? (role === 'stone' ? style.blight.stone : role === 'wood' ? style.blight.vine : undefined) }) });
}
/** A rough stone a foot in radius. */
export const boulder = () => netOf([1, 0.55, -0.05, -0.6].map((y, r) => Array.from({ length: 8 }, (_, c) => { const a = -((c % 7) / 7) * 2 * Math.PI, k = [0.28, 0.86, 1.06, 0.8][r] * (0.8 + 0.4 * noise((c % 7) * 3.7, r * 2.3)); return [k * Math.cos(a), y * (0.85 + 0.3 * noise(c % 7, r + 5)), k * Math.sin(a)] as [number, number, number]; })).reverse());

const pass: Part = {
  id: 'thakandar-pass', at: PASS_AT, sizeFt: 10 * MILE, dated: ['thakandar-war'],
  *build(level, style, rich = false, now) {
    const out = new Group();
    if (level) return out;
    const much = bloomed(now);
    return out.add(yield* laid(style, yield* passSheet(rich), PASS_AT, (x, z, lean) => (much ? green(x, z, lean) : { ...nothing, mix: Math.abs(z - bend(x)) < half(x) ? 0.25 : pale(x, z, lean) })));
  },
};
export const grounds: readonly Part[] = [slope, pass];

/** The path and the flat place before the cave, as shapes for the ground to paint, in feet from the peak. */
export function pathShapes(): Float32Array {
  const pts = path(), m = mouth(), out: number[] = [], way = codeOf(Way.Dirt);
  for (let i = 1; i < pts.length; i++) out.push(pts[i - 1].x * MILE, pts[i - 1].z * MILE, pts[i].x * MILE, pts[i].z * MILE, PATH_FT / 2 * (0.82 + 0.36 * noise(i * 0.7, 3)), way);
  out.push(pts[pts.length - 1].x * MILE, m.z * MILE, m.x * MILE + 13, m.z * MILE, PATH_FT * 0.62, way);
  const [a, b] = [pts[0], pts[1]], d = Math.hypot(b.x - a.x, b.z - a.z);
  out.push(a.x * MILE, a.z * MILE, a.x * MILE - ((b.x - a.x) / d) * 700 + 260, a.z * MILE + 420, PATH_FT * 0.45, way); // on towards the forge
  // The land under the mountain rises through the cave, so it is left out there, and so is the mountain as it is drawn in large steps.
  for (let d = -20; d < DEEP; d += 20) out.push(m.x * MILE - d, m.z * MILE + middle(d), m.x * MILE - d - 20, m.z * MILE + middle(d + 20), 24, PIT);
  out.push(m.x * MILE - DEEP - HALL.radius, m.z * MILE, m.x * MILE - DEEP - HALL.radius - 0.1, m.z * MILE, HALL.radius + 25, PIT);
  if (out.length % SHAPE) throw new Error('uneven');
  return new Float32Array(out);
}
