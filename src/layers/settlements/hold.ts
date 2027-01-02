// A hold of the Aiel. Feet from the middle of its canyon.
//
// From The Shadow Rising 49 and 50: Cold Rocks lies in a cluster of sheer buttes, or one huge butte full of fissures. The widest
// fissure, ten or twelve paces across, winds in, dark and cool, and opens into a canyon that is long, wide and almost straight.
// Small roofs of gray stone and yellow clay climb both its walls, stacked nearly on top of one another, with gardens on top and
// paths between. At the far end the wall leans in over a pocket that no sun reaches, and a flat-topped boulder stands before it.
// The clan chief's roof is on the highest level of the west side, with a good hundred paces of rock above it.
// That the canyon runs north and south follows from its west and east walls. All measures are guesses.
//
// Of the other holds the books tell only names. They say that a hold needs a valley or canyon with water (TSR 52), and
// that Smoke Springs is the largest of its clan (TPoD). So the rest have canyons of our own by the same rules, smaller ones.
import aiel from '../../kits/aiel';
import { cliffs, slope, LEVEL, type Slope } from '../../kits/aiel/holds';
import { DUST, ROCK, tone } from '../../kits/aiel/mats';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import { Way } from '../../core/ways';
import { Use, type P2 } from './basics';
import { standing } from './dress';
import { GROUND } from './kits';
import type { Builder, Street } from './plan';
import { seeded } from './random';

interface Canyon { /** Levels of roofs, and sections of SIDE feet on each side. */ levels: number; sections: number; /** Half the width of its floor. */ floor: number; /** Rock above the highest roof. */ above: number; turn: number }
const SIDE = 172, CLEFT = 17, GRAY = tone(ROCK), ROOFS = 4;
function canyonOf(id: string, seed: number): Canyon {
  if (id === 'cold-rocks-hold') return { levels: 11, sections: 13, floor: 125, above: 300, turn: 0 };
  const rng = seeded(seed), large = id === 'smoke-springs-hold' ? 1 : 0;
  return { levels: 5 + large * 3 + Math.floor(rng() * 3), sections: 6 + large + Math.floor(rng() * 2), floor: 70 + 45 * rng(), above: 110 + 130 * rng(), turn: rng() * Math.PI * 2 };
}
const made = (seed: number, make: (r: Raise) => void): Placed[] => { const r = Raise.from(aiel.id, aiel.parts, common, seed); make(r); return r.parts.filter((p) => !(p.shape.endsWith('strip') && p.mat === DUST)).map((p) => (/:rim$/.test(p.shape) ? { ...p, seen: 12 } : p)); };

/** The cleft comes in from the south, and the pocket is at the north end, before all is turned by `turn`. */
export function* hold(b: Builder, id: string, seed: number, limit: number): Generator<void, { stand: P2; streets: Street[] }> {
  const c = canyonOf(id, seed), cos = Math.cos(c.turn), sin = Math.sin(c.turn), at = (x: number, z: number): P2 => [x * cos - z * sin, x * sin + z * cos], rng = seeded(seed + 1), between = (p: number, q: number) => p + (q - p) * rng();
  const put = (parts: readonly Placed[], x: number, z: number, turn = 0) => b.build(parts, ...at(x, z), c.turn + turn);
  const long = c.sections * SIDE, half = long / 2, { depth, rise } = LEVEL, high = (c.levels - 1) * rise + c.above, back = c.floor + 22 + c.levels * depth, out = back + 130;
  const bend = [rng() * 6, 9 + 6 * rng()], middle = (z: number) => bend[1] * Math.sin(z / 420 + bend[0]);
  const shape = { width: SIDE, levels: c.levels, above: c.above, rear: 20 } satisfies Slope;
  const kinds = Array.from({ length: ROOFS }, (_, k) => made(seed + 10 + k, (r) => slope(r, shape)));
  // The chief's section has fewer roofs, and his own stands above those.
  const chief = id === 'cold-rocks-hold' ? 3 : -1, LOW = 3;
  for (const side of [-1, 1]) for (let i = 0, last = -1; i < c.sections; i++) {
    yield;
    const z = -half + (i + 0.5) * SIDE, x = middle(z) + side * c.floor;
    let k = Math.floor(rng() * ROOFS); if (k === last) k = (k + 1) % ROOFS; last = k;
    const face = (side * Math.PI) / 2; // its front looks at the middle
    if (side < 0 && i === chief) {
      put(made(seed + 30, (r) => slope(r, { ...shape, levels: c.levels - LOW, above: 0 })), x, z, face);
      const up = (c.levels - LOW) * rise, in_ = 20 + (c.levels - LOW) * depth;
      put(made(seed + 31, (r) => { r.put('terrace', ROCK, 0, 0, -in_ - 75, { size: [SIDE, up, 150], seen: 0, shade: GRAY }); for (const s of [-1, 1]) r.put('terrace', ROCK, s * 71, 0, -in_ - 75 - 20, { size: [32, up + 13, 110], seen: 0, shade: GRAY * 1.03 }); cliffs(r, SIDE, c.above, up + 13, -in_ - 78); }), x, z, face);
      put(standing('lians-roof').map((p) => ({ ...p, up: p.up + up, z: p.z - in_ - 33 })), x, z, face);
    } else put(kinds[k], x, z, face);
  }
  yield;
  // The rock behind: great blocks with fissures between them, higher than the canyon's own rim here and there.
  const from = -half - 90, to = half + 420, size = (r: Raise, w: number, h: number, d: number): [number, number, number] => [w, h * r.between(0.97, 1.03), d];
  const butte = (x: number, z: number, w: number, h: number, d: number, turn = 0) => void (Math.hypot(x, z) < limit && put(made(Math.floor(rng() * 1e6), (r) => r.put('terrace-butte', ROCK, 0, 0, 0, { size: size(r, w, h, d), seen: 0, shade: GRAY * r.between(0.92, 1.06) })), x, z, turn));
  for (const s of [-1, 1]) {
    for (let z = from; z < half;) { const d = Math.min(between(130, 300), half - z), w = between(170, 225); if (d > 40) butte(s * (back + w / 2 - 14), z + d / 2, w, high * between(1.01, 1.24), d); z += d + between(9, 24); }
    // Ribs of rock on the canyon's wall. They begin over the highest roofs.
    for (let z = -half + between(40, 160); z < half - 60; z += between(120, 330)) { const up = c.levels * rise + 5; put(made(Math.floor(rng() * 1e6), (r) => r.put('terrace-butte', ROCK, 0, up, 0, { size: [r.between(44, 70), (high - up) * r.between(0.8, 1.16), r.between(55, 130)], seen: 0, shade: GRAY * r.between(0.95, 1.05) })), middle(z) + s * (back + 8), z); }
  }
  // The pocket: the wall leans in above it.
  put(made(seed + 40, (r) => {
    const w = c.floor * 1.5, cave = 84, n = 4;
    r.put('terrace', ROCK, 0, 0, -half - 100, { size: [w + 40, cave * 1.5, 20], seen: 0, shade: GRAY * 0.3 }).put('terrace', ROCK, 0, 0, -half - 140, { size: [back * 2, high, 70], seen: 0, shade: GRAY * 0.97 });
    for (const s of [-1, 1]) { const x = (s * (w / 2 + back)) / 2, wide = back - w / 2; r.put('terrace', ROCK, x, 0, -half - 50, { size: [wide, high * 1.03, 90], seen: 0, shade: GRAY * 0.95 }); cliffs(r, wide, high, 0, -half + 4, x); }
    // Strips of it hang down to different heights, lowest at the sides.
    for (let j = 0, m = 5; j < m; j++) {
      const side = Math.abs(j - 2) / 2, x = ((j + 0.5) / m - 0.5) * w, foot = cave * (1.08 - 0.5 * side * side) * r.between(0.86, 1.1), ahead = r.between(-7, 7) + side * 5;
      for (let i = 0; i < n; i++) { const y = foot + ((high - foot) * i) / n, z = -half - 24 + i * 15 + ahead, tall = (high - foot) / n; r.put('terrace', ROCK, x, y, z - 45, { size: [w / m + 1, tall * (i === n - 1 ? r.between(1, 1.25) : 1), 90], seen: 0, shade: GRAY * (0.82 + 0.05 * i) }); cliffs(r, w / m, tall, y, z + 7, x); }
    }
    for (const s of [-1, 1]) {
      for (const [x, k] of [[w * 0.5, 0.42], [w * 0.36, 0.13], [(w / 2 + back) / 2, 0.7], [back * 0.94, 0.95]]) r.put('terrace-butte', ROCK, s * x * r.between(0.97, 1.05), 0, -half + 6, { size: [r.between(46, 78), high * k * r.between(0.85, 1.15), r.between(50, 84)], seen: 0, shade: GRAY * r.between(0.88, 1.02) });
    }
    r.put('boulder', ROCK, 0, 0, -half + 70, { size: [52, 11, 34], seen: 0, shade: GRAY * 1.12 }).put('block', ROCK, 0, 7.6, -half + 70, { size: [34, 3.2, 21], seen: 0, shade: GRAY * 1.18 });
  }), 0, 0);
  // The cleft, cut by cut.
  const CUT = 38, cuts = Math.ceil((to - half) / CUT), sway = [rng() * 6, between(34, 52)], way = (z: number) => middle(half) + sway[1] * (Math.sin((z - half) / 88 + sway[0]) - Math.sin(sway[0])), path: P2[] = [];
  for (let i = 0; i < cuts; i++) {
    const z = half + (i + 0.5) * CUT, x = way(z), tall = high * (0.86 + 0.07 * Math.sin(i * 1.7 + bend[0]) + 0.07 * rng()), wide = CLEFT + between(-3, 1.5);
    path.push([x, z]);
    put(made(seed + 100 + i, (r) => { for (const s of [-1, 1]) { const inner = x + s * wide, w = out - s * inner; r.put('terrace', ROCK, inner + (s * w) / 2, 0, 0, { size: [w, tall, CUT + 1], seen: 0, shade: GRAY * r.between(0.9, 1.02) }); cliffs(r.from(inner, 0, 0, (s * Math.PI) / 2), CUT, tall * 0.96, 0, 5); } }).map((p) => ({ ...p, shade: (p.shade ?? 1) * 0.8 })), 0, z); // little light comes down here
  }
  yield;
  // Higher rock on both sides of the cleft, so that its top is as broken as the rest.
  for (const s of [-1, 1]) for (let z = half + 75; z < to - 40; z += between(110, 170)) for (let x = way(z) * s + between(125, 190); x < out - 60; x += between(150, 250)) butte(s * x, z, between(100, 190), high * between(0.9, 1.24), between(90, 170), between(-0.2, 0.2));
  // The south end beside the cleft, seen from the canyon.
  put(made(seed + 41, (r) => { for (const s of [-1, 1]) { const x0 = way(half) + s * (CLEFT + 4), w = Math.abs(s * back - x0); cliffs(r.from(x0 + (s * w) / 2, 0, 0, Math.PI), w, high * 0.97, 0, 4); } }), 0, half);
  // What one sees from the Waste: sheer buttes of every height, close together, some standing apart, and fallen rock at their feet.
  const clear = (x: number, z: number, r: number) => z < half || Math.abs(x - way(Math.min(z, to))) > r;
  const row = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 150);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n + between(-25, 25), z = az + ((bz - az) * i) / n + between(-25, 25), push = between(-20, 110), w = between(130, 250), d = between(120, 200);
      if (clear(x, z, w / 2 + 40)) butte(x + nx * push, z + nz * push, w, high * between(0.62, 1.1), d, between(-0.25, 0.25));
      for (let k = 0; k < 2; k++) { const e = between(130, 205), fx = x + nx * e + between(-70, 70) * Math.abs(nz), fz = z + nz * e + between(-70, 70) * Math.abs(nx); if (clear(fx, fz, 70)) butte(fx, fz, between(30, 95), between(10, 0.22 * high), between(25, 70), between(0, 3)); }
      if (rng() < 0.55) { const e = between(130, 230), fx = x + nx * e, fz = z + nz * e; if (clear(fx, fz, 150)) butte(fx, fz, between(90, 190), high * between(0.25, 0.7), between(90, 170), between(0, 3)); }
      if (rng() < 0.22) { const e = between(260, 420), fx = x + nx * e, fz = z + nz * e; if (clear(fx, fz, 180)) butte(fx, fz, between(110, 210), high * between(0.35, 0.8), between(90, 180), between(0, 3)); }
    }
  };
  for (const s of [-1, 1]) { row(s * out, from - 40, s * out, to - 60, s, 0); row(s * 190 + way(to), to - 20, s * (out - 30), to - 20, 0, 1); }
  row(-out + 60, from - 90, out - 60, from - 90, 0, -1);
  for (const s of [-1, 1]) for (let z = from; z < to; z += 60) b.ground.take(...at(s * (out - 180), z), 420, 60, c.turn);

  // The floor is trodden hard, and the way in runs along it.
  const line: P2[] = [...Array.from({ length: 12 }, (_, i): P2 => { const z = -half + 90 + ((long - 90) * i) / 11; return [middle(z), z]; }), ...path, [way(to), to + 260]];
  const street: Street = { pts: line.map(([x, z]) => at(x, z)), width: 30, canal: false, way: Way.Trodden };
  for (let i = 0; i < 12; i++) { const [x, z] = line[i]; b.add('strip', GROUND, Use.Ground, ...at(x, z), c.turn, c.floor * 2 + 20, 0.5, long / 11 + 8, 0, 1); }
  return { stand: at(middle(half * 0.55) + 12, half * 0.55), streets: [street] };
}
